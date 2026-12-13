import data from '../data/verses.json';
import type { Theme, Verse } from '../data/types';

export const THEMES: Theme[] = data.themes;
export const VERSES: Verse[] = data.verses;
export const BIBLE_SOURCE: string = data.source;

const byId = new Map<string, Verse>();
for (const v of VERSES) byId.set(v.id, v);
for (const v of Object.values(data.mirror as Record<string, Verse>)) if (!byId.has(v.id)) byId.set(v.id, v);

export function verseById(id: string): Verse | undefined {
  return byId.get(id);
}

export function themeName(id: string | undefined): string {
  return THEMES.find((t) => t.id === id)?.name ?? '';
}

export function versesForThemes(themeIds: string[]): Verse[] {
  if (!themeIds.length) return VERSES;
  const list = VERSES.filter((v) => v.theme && themeIds.includes(v.theme));
  return list.length ? list : VERSES;
}

/** Numéro du jour local (indépendant du fuseau pour une même date affichée). */
export function dayNumber(date: Date): number {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
}

/** Générateur pseudo-aléatoire déterministe. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const permCache = new Map<string, number[]>();
/** Permutation stable d'une liste : on parcourt tous les versets avant d'en répéter un. */
function permutation(n: number, seed: number): number[] {
  const key = `${n}:${seed}`;
  const cached = permCache.get(key);
  if (cached) return cached;
  const rand = mulberry32(seed);
  const p = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  permCache.set(key, p);
  return p;
}

/** Verset du jour : le même toute la journée, différent chaque jour. */
export function verseOfDay(date: Date = new Date()): Verse {
  const p = permutation(VERSES.length, 20101910);
  return VERSES[p[dayNumber(date) % VERSES.length]];
}

/**
 * Verset d'un rappel (jour + créneau) parmi les thèmes choisis.
 * Les créneaux s'enchaînent dans une permutation : pas de répétition avant d'avoir tout parcouru.
 */
export function verseForReminder(date: Date, slot: number, slotsPerDay: number, themeIds: string[]): Verse {
  const list = versesForThemes(themeIds);
  const seed = 7919 + themeIds.slice().sort().join(',').length * 131 + list.length;
  const p = permutation(list.length, seed);
  const k = dayNumber(date) * Math.max(1, slotsPerDay) + slot;
  return list[p[((k % list.length) + list.length) % list.length]];
}

export function randomVerse(exclude?: string, themeIds: string[] = []): Verse {
  const list = versesForThemes(themeIds);
  if (list.length === 1) return list[0];
  let v: Verse;
  do {
    v = list[Math.floor(Math.random() * list.length)];
  } while (v.id === exclude);
  return v;
}
