import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { Share } from '@capacitor/share';
import { isNative } from './platform';
import { settingsStore } from './settings';
import { createStore, useStore } from './store';
import type { Verse } from '../data/types';

/* ---------- Retour haptique (iPhone / Android) ---------- */
export function tap(kind: 'light' | 'medium' | 'success' = 'light') {
  if (!isNative() || !settingsStore.get().haptics) return;
  const run =
    kind === 'success'
      ? Haptics.notification({ type: NotificationType.Success })
      : Haptics.impact({ style: kind === 'medium' ? ImpactStyle.Medium : ImpactStyle.Light });
  void run.catch(() => {});
}

/* ---------- Petites notifications à l'écran ---------- */
export interface Toast {
  id: number;
  text: string;
  tone: 'ok' | 'info' | 'error';
  action?: { label: string; run: () => void };
}
export const toastStore = createStore<Toast[]>([]);
export const useToasts = () => useStore(toastStore);
let toastId = 0;

export function toast(text: string, tone: Toast['tone'] = 'ok', action?: Toast['action'], ms = 3400) {
  const id = ++toastId;
  toastStore.set((l) => [...l.slice(-2), { id, text, tone, action }]);
  window.setTimeout(() => dismissToast(id), tone === 'error' ? ms + 2600 : ms);
}
export const dismissToast = (id: number) => toastStore.set((l) => l.filter((t) => t.id !== id));

/* ---------- Partage d'un verset ---------- */
export async function shareVerse(v: Verse): Promise<void> {
  const text = `« ${v.text} »\n— ${v.ref} (Louis Segond)\n\nPartagé avec Kairos ✦`;
  try {
    if (isNative()) {
      await Share.share({ title: v.ref, text, dialogTitle: 'Partager ce verset' });
      return;
    }
    if (navigator.share) {
      await navigator.share({ title: v.ref, text });
      return;
    }
    await navigator.clipboard.writeText(text);
    toast('Verset copié ✓');
  } catch (e) {
    if ((e as Error)?.name === 'AbortError' || /cancel/i.test(String((e as Error)?.message))) return;
    try {
      await navigator.clipboard.writeText(text);
      toast('Verset copié ✓');
    } catch {
      toast('Impossible de partager ce verset', 'error');
    }
  }
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

/* ---------- Navigation (hash) ---------- */
export const routeStore = createStore<string>(typeof location !== 'undefined' ? location.hash.slice(1) || '/' : '/');
window.addEventListener?.('hashchange', () => routeStore.set(location.hash.slice(1) || '/'));
export const useRoute = () => useStore(routeStore);
export function navigate(route: string) {
  if (location.hash.slice(1) !== route) location.hash = route;
  else routeStore.set(route);
}

/* ---------- Révélation plein écran d'une heure miroir ---------- */
export const revealStore = createStore<{ hour: number; live: boolean } | null>(null);
export const useReveal = () => useStore(revealStore);
