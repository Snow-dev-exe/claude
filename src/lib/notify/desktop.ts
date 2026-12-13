import type { NotifyDriver } from './types';
import { reportError } from '../errors';
import { playSound } from '../sound';
import { settingsStore } from '../settings';

/** Ordinateur (Electron) : le processus principal planifie et affiche les notifications, même fenêtre fermée. */
export function createDesktopDriver(): NotifyDriver {
  const bridge = window.kairosDesktop!;
  return {
    kind: 'desktop',
    background: true,
    async init(onOpen) {
      bridge.onNavigate(onOpen);
      bridge.onSound?.((kind) => playSound(kind));
      // Soucis du processus principal (planificateur, notifications) → Diagnostic + message à l'écran.
      bridge.onMainError((message) => reportError(message, 'Ordinateur'));
      try {
        const st = await bridge.status();
        st.errors.forEach((line) => reportError(line.replace(/^\[[^\]]+\]\s*/, ''), 'Ordinateur', 'warning'));
      } catch {
        /* statut indisponible : signalé par la vérification suivante */
      }
    },
    async permission() {
      // Les notifications d'une application de bureau ne demandent pas d'autorisation,
      // mais le système doit savoir les afficher (service de notifications présent).
      return (await bridge.status()).notifications === false ? 'unsupported' : 'granted';
    },
    async requestPermission() {
      return this.permission();
    },
    async pending() {
      return (await bridge.status()).scheduled;
    },
    async apply(items) {
      const res = await bridge.schedule(items);
      if (!res.ok) throw new Error(res.error ?? 'La planification des notifications a échoué.');
      return { scheduled: items.length, pending: res.count };
    },
    async test(item, delayMs) {
      await new Promise((r) => setTimeout(r, delayMs));
      const res = await bridge.test({ ...item, sound: settingsStore.get().sound });
      if (!res.ok) throw new Error(res.error ?? 'La notification de test n’a pas pu s’afficher.');
    },
  };
}
