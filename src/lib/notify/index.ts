import { buildPlan, mirrorContent, type Plan } from '../planner';
import { platform } from '../platform';
import { settingsStore, type Settings } from '../settings';
import { readJSON, writeJSON } from '../storage';
import { createStore, useStore } from '../store';
import { reportError } from '../errors';
import { createNativeDriver } from './native';
import { createDesktopDriver } from './desktop';
import { createWebDriver } from './web';
import type { NotifyDriver, Permission } from './types';

export interface NotifyState {
  ready: boolean;
  background: boolean;
  permission: Permission;
  exactAlarms: 'granted' | 'denied' | 'n/a';
  /** Notifications réellement en attente côté système. */
  pending: number;
  /** Notifications prévues par la dernière planification. */
  planned: number;
  until: number | null;
  lastApplied: number | null;
  busy: boolean;
  warning?: string;
  error?: string;
}

export const notifyStore = createStore<NotifyState>({
  ready: false,
  background: false,
  permission: 'prompt',
  exactAlarms: 'n/a',
  pending: 0,
  planned: 0,
  until: null,
  lastApplied: null,
  busy: false,
});
export const useNotify = () => useStore(notifyStore);

let driver: NotifyDriver | null = null;

function makeDriver(): NotifyDriver {
  const p = platform();
  if (p === 'ios' || p === 'android') return createNativeDriver();
  if (p === 'desktop') return createDesktopDriver();
  return createWebDriver();
}

interface LastApply {
  sig: string;
  time: number;
  until: number;
  /** Instants des notifications ponctuelles (null = quotidienne). */
  ats: (number | null)[];
}

const settingsSig = (s: Settings) =>
  JSON.stringify([s.mirrorEnabled, [...s.mirrorHours].sort(), s.versesEnabled, [...s.verseTimes].sort(), [...s.verseThemes].sort(), s.sound]);

const patch = (p: Partial<NotifyState>) => notifyStore.set((s) => ({ ...s, ...p }));

export async function initNotifications(onOpen: (route: string) => void): Promise<void> {
  try {
    driver = makeDriver();
    await driver.init(onOpen);
    const permission = await driver.permission();
    const exactAlarms = driver.exactAlarms ? await driver.exactAlarms() : 'n/a';
    const last = readJSON<LastApply | null>('lastApply', null);
    patch({
      ready: true,
      background: driver.background,
      permission,
      exactAlarms,
      until: last?.until ?? null,
      lastApplied: last?.time ?? null,
    });
  } catch (e) {
    reportError(e, 'Notifications · démarrage');
    patch({ ready: true, error: 'Les notifications n’ont pas pu démarrer.' });
  }
}

export async function refreshStatus(): Promise<void> {
  if (!driver) return;
  try {
    const [permission, pending, exactAlarms] = await Promise.all([
      driver.permission(),
      driver.pending(),
      driver.exactAlarms ? driver.exactAlarms() : Promise.resolve('n/a' as const),
    ]);
    patch({ permission, pending, exactAlarms });
  } catch (e) {
    reportError(e, 'Notifications · état');
  }
}

export async function requestPermission(): Promise<Permission> {
  if (!driver) return 'unsupported';
  try {
    const p = await driver.requestPermission();
    patch({ permission: p });
    return p;
  } catch (e) {
    reportError(e, 'Notifications · autorisation');
    return 'denied';
  }
}

let running: Promise<void> | null = null;

/**
 * Planifie toutes les notifications selon les réglages.
 * Sans `force`, ne refait rien si tout est déjà en place (même réglages, planification récente, rien de perdu).
 */
export function ensureScheduled(force = false): Promise<void> {
  if (running) return running.then(() => ensureScheduled(force));
  running = doSchedule(force).finally(() => {
    running = null;
  });
  return running;
}

async function doSchedule(force: boolean): Promise<void> {
  if (!driver) return;
  const s = settingsStore.get();
  const now = new Date();
  const sig = settingsSig(s);
  const last = readJSON<LastApply | null>('lastApply', null);
  const permission = await driver.permission();
  patch({ permission });

  const wantsAny = (s.mirrorEnabled && s.mirrorHours.length > 0) || (s.versesEnabled && s.verseTimes.length > 0);
  if (permission !== 'granted') {
    // Rien à planifier sans autorisation ; le diagnostic l'affichera.
    patch({ planned: 0, pending: 0 });
    return;
  }

  if (!force && last && last.sig === sig && now.getTime() - last.time < 20 * 3600_000 && driver.kind !== 'web') {
    const remaining = last.ats.filter((a) => a == null || a > now.getTime()).length;
    const pending = await driver.pending();
    if (pending >= remaining) {
      patch({ pending, planned: remaining, until: last.until, lastApplied: last.time });
      return;
    }
    reportError(
      `${remaining - pending} notification(s) prévue(s) ont disparu du système : nouvelle planification.`,
      'Notifications · vérification',
      'warning',
    );
  }

  patch({ busy: true, error: undefined });
  let plan: Plan;
  try {
    plan = buildPlan(s, now, driver.kind);
    if (!wantsAny) plan = { ...plan, items: [] };
    const res = await driver.apply(plan.items);
    const record: LastApply = { sig, time: now.getTime(), until: plan.until, ats: plan.items.map((i) => i.at ?? null) };
    writeJSON('lastApply', record);
    patch({
      busy: false,
      planned: plan.items.length,
      pending: res.pending,
      until: plan.until,
      lastApplied: record.time,
      warning: res.warning,
    });
    if (res.warning) reportError(res.warning, 'Notifications · précision', 'warning');
  } catch (e) {
    patch({ busy: false, error: 'La planification des notifications a échoué.' });
    reportError(e, 'Notifications · planification');
  }
}

/** Envoie une notification d'essai (après quelques secondes, pour pouvoir fermer l'app). */
export async function sendTest(delayMs = 4000): Promise<void> {
  if (!driver) throw new Error('Notifications non initialisées');
  const now = new Date();
  const h = (now.getHours() + 1) % 24;
  const c = mirrorContent(h);
  await driver.test({ title: `${c.title}`, body: `Notification d’essai — ${c.body}`, route: c.route }, delayMs);
}

export async function openExactAlarmSettings(): Promise<void> {
  await driver?.openExactAlarmSettings?.();
  await refreshStatus();
}

export function driverKind() {
  return driver?.kind ?? platform();
}
