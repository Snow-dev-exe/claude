import { describe, expect, it } from 'vitest';
import data from '../src/data/verses.json';
import { THEMES, VERSES, verseById, verseForReminder, verseOfDay, versesForThemes } from '../src/lib/verses';

describe('les versets (Louis Segond 1910)', () => {
  it('sont nombreux, uniques et propres', () => {
    expect(VERSES.length).toBeGreaterThanOrEqual(120);
    expect(new Set(VERSES.map((v) => v.id)).size).toBe(VERSES.length);
    for (const v of VERSES) {
      expect(v.text, v.ref).toBe(v.text.trim());
      expect(v.text.length, v.ref).toBeGreaterThan(15);
      expect(v.text, v.ref).not.toMatch(/Pause\b|\s{2,}/);
      expect(v.ref, v.id).toMatch(/^[1-3]?\s?[A-ZÉ][\p{L}’' ]+ \d+:\d+(-\d+)?$/u);
    }
  });

  it('chaque thème a au moins 9 versets', () => {
    expect(THEMES.length).toBe(12);
    for (const t of THEMES) expect(versesForThemes([t.id]).length, t.name).toBeGreaterThanOrEqual(9);
    expect(versesForThemes([]).length).toBe(VERSES.length);
  });

  it('les 24 versets miroirs sont retrouvables', () => {
    const mirror = data.mirror as Record<string, { id: string }>;
    expect(Object.keys(mirror)).toHaveLength(24);
    for (const v of Object.values(mirror)) expect(verseById(v.id)).toBeDefined();
  });
});

describe('le choix des versets', () => {
  it('le verset du jour est stable dans la journée et varie d’un jour à l’autre', () => {
    const morning = verseOfDay(new Date(2026, 2, 10, 7, 0));
    const evening = verseOfDay(new Date(2026, 2, 10, 22, 0));
    expect(evening.id).toBe(morning.id);
    const month = new Set(Array.from({ length: 30 }, (_, d) => verseOfDay(new Date(2026, 2, 1 + d)).id));
    expect(month.size).toBeGreaterThanOrEqual(25);
  });

  it('les rappels d’une même journée sont tous différents', () => {
    const day = new Date(2026, 2, 10);
    const ids = [0, 1, 2, 3, 4, 5].map((slot) => verseForReminder(day, slot, 6, []).id);
    expect(new Set(ids).size).toBe(6);
  });

  it('les rappels respectent les thèmes choisis', () => {
    const day = new Date(2026, 2, 10);
    for (let slot = 0; slot < 3; slot++) expect(verseForReminder(day, slot, 3, ['paix']).theme).toBe('paix');
  });
});
