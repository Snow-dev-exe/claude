import { Preferences } from '@capacitor/preferences';
import { isNative } from './platform';

/**
 * Stockage clé/valeur synchrone en mémoire, persisté :
 * - sur iPhone/Android dans les Préférences natives (jamais purgées par le système),
 * - ailleurs dans localStorage.
 */
const PREFIX = 'kairos.';
const cache = new Map<string, string>();
let ready = false;

export async function initStorage(): Promise<void> {
  if (ready) return;
  if (isNative()) {
    const { keys } = await Preferences.keys();
    await Promise.all(
      keys
        .filter((k) => k.startsWith(PREFIX))
        .map(async (k) => {
          const { value } = await Preferences.get({ key: k });
          if (value != null) cache.set(k, value);
        }),
    );
  } else {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith(PREFIX)) cache.set(k, localStorage.getItem(k) ?? '');
    }
  }
  ready = true;
}

export function readJSON<T>(key: string, fallback: T): T {
  const raw = cache.get(PREFIX + key);
  if (raw == null) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeJSON(key: string, value: unknown): void {
  const k = PREFIX + key;
  const raw = JSON.stringify(value);
  cache.set(k, raw);
  if (isNative()) {
    void Preferences.set({ key: k, value: raw });
  } else {
    try {
      localStorage.setItem(k, raw);
    } catch (e) {
      // Stockage plein ou interdit (navigation privée) : on garde la valeur en mémoire.
      console.warn('Stockage indisponible', e);
    }
  }
}

export function removeKey(key: string): void {
  const k = PREFIX + key;
  cache.delete(k);
  if (isNative()) void Preferences.remove({ key: k });
  else localStorage.removeItem(k);
}

export async function clearAll(): Promise<void> {
  const keys = [...cache.keys()];
  cache.clear();
  if (isNative()) await Promise.all(keys.map((key) => Preferences.remove({ key })));
  else keys.forEach((k) => localStorage.removeItem(k));
}

/** Test d'écriture/lecture pour le diagnostic. */
export async function storageSelfTest(): Promise<boolean> {
  const probe = String(Date.now());
  try {
    if (isNative()) {
      await Preferences.set({ key: PREFIX + 'probe', value: probe });
      const { value } = await Preferences.get({ key: PREFIX + 'probe' });
      await Preferences.remove({ key: PREFIX + 'probe' });
      return value === probe;
    }
    localStorage.setItem(PREFIX + 'probe', probe);
    const ok = localStorage.getItem(PREFIX + 'probe') === probe;
    localStorage.removeItem(PREFIX + 'probe');
    return ok;
  } catch {
    return false;
  }
}
