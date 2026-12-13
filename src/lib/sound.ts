import { settingsStore } from './settings';

export type SoundKind = 'mirror' | 'verse';

/** Sons originaux de Kairos (tools/make-sounds.py) : cloche d'église et harpe. */
export const SOUND_FILES: Record<SoundKind, string> = {
  mirror: 'kairos_cloche.wav',
  verse: 'kairos_harpe.wav',
};

export const SOUND_NAMES: Record<SoundKind, string> = {
  mirror: 'Cloche',
  verse: 'Harpe',
};

const cache = new Map<SoundKind, HTMLAudioElement>();

/** Joue un son dans l'app (révélation, ordinateur, navigateur). `force` : aperçu même si les sons sont coupés. */
export function playSound(kind: SoundKind, force = false): void {
  if (!force && !settingsStore.get().sound) return;
  try {
    let a = cache.get(kind);
    if (!a) {
      a = new Audio(`./${SOUND_FILES[kind]}`);
      a.preload = 'auto';
      cache.set(kind, a);
    }
    a.pause();
    a.currentTime = 0;
    a.volume = 0.85;
    // Un navigateur peut refuser le son tant qu'on n'a pas touché la page : on reste silencieux.
    void a.play().catch(() => {});
  } catch {
    /* pas d'audio disponible */
  }
}
