import { readJSON, writeJSON } from './storage';
import { createStore, useStore } from './store';

export interface Settings {
  onboarded: boolean;
  firstName: string;
  mirrorEnabled: boolean;
  /** Heures miroirs notifiées (0 = 00h00 … 23 = 23h23). */
  mirrorHours: number[];
  versesEnabled: boolean;
  /** Heures des rappels de versets, « HH:MM ». */
  verseTimes: string[];
  /** Thèmes choisis pour les rappels ([] = tous). */
  verseThemes: string[];
  favorites: string[];
  scene3d: boolean;
  liveReveal: boolean;
  haptics: boolean;
  /** Sons religieux (cloche, harpe) pour les notifications et la révélation. */
  sound: boolean;
}

export const DAY_HOURS = Array.from({ length: 17 }, (_, i) => i + 7); // 07h07 → 23h23
export const ALL_HOURS = Array.from({ length: 24 }, (_, i) => i);
export const MAX_VERSE_TIMES = 6;

export const DEFAULT_SETTINGS: Settings = {
  onboarded: false,
  firstName: '',
  mirrorEnabled: true,
  mirrorHours: DAY_HOURS,
  versesEnabled: true,
  verseTimes: ['07:30', '12:45', '21:45'],
  verseThemes: [],
  favorites: [],
  scene3d: true,
  liveReveal: true,
  haptics: true,
  sound: true,
};

export const settingsStore = createStore<Settings>(DEFAULT_SETTINGS);

export function loadSettings(): void {
  const saved = readJSON<Partial<Settings>>('settings', {});
  settingsStore.set({ ...DEFAULT_SETTINGS, ...saved });
}

export function updateSettings(patch: Partial<Settings> | ((s: Settings) => Partial<Settings>)): void {
  settingsStore.set((prev) => {
    const next = { ...prev, ...(typeof patch === 'function' ? patch(prev) : patch) };
    writeJSON('settings', next);
    return next;
  });
}

export const useSettings = () => useStore(settingsStore);

export function toggleFavorite(id: string): boolean {
  let added = false;
  updateSettings((s) => {
    added = !s.favorites.includes(id);
    return { favorites: added ? [id, ...s.favorites] : s.favorites.filter((f) => f !== id) };
  });
  return added;
}

/** « 7:5 » → « 07:05 » ; renvoie null si invalide. */
export function normalizeTime(t: string): string | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}
