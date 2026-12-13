import { describe, expect, it } from 'vitest';
import { ANGELS_72, angelRankAt, angelWindow } from '../src/data/angels';
import { MIRROR_HOURS, mirrorHour } from '../src/data/mirror-hours';

describe('les 72 anges', () => {
  it('sont 72, dans l’ordre traditionnel', () => {
    expect(ANGELS_72).toHaveLength(72);
    expect(ANGELS_72[0]).toBe('Vehuiah');
    expect(ANGELS_72[36]).toBe('Aniel');
    expect(ANGELS_72[60]).toBe('Umabel');
    expect(ANGELS_72[71]).toBe('Mumiah');
  });

  it('chacun veille 20 minutes à partir de minuit', () => {
    expect(angelRankAt(0, 0)).toBe(1);
    expect(angelRankAt(0, 19)).toBe(1);
    expect(angelRankAt(0, 20)).toBe(2);
    expect(angelRankAt(12, 12)).toBe(37);
    expect(angelRankAt(23, 59)).toBe(72);
    expect(angelWindow(37)).toEqual({ from: '12h00', to: '12h20' });
    expect(angelWindow(72)).toEqual({ from: '23h40', to: '00h00' });
  });
});

describe('les 24 heures miroirs', () => {
  it('couvrent 00h00 → 23h23', () => {
    expect(MIRROR_HOURS).toHaveLength(24);
    MIRROR_HOURS.forEach((m, h) => {
      const hh = String(h).padStart(2, '0');
      expect(m.hour).toBe(h);
      expect(m.label).toBe(`${hh}:${hh}`);
      expect(m.spoken).toBe(`${hh}h${hh}`);
    });
    expect(mirrorHour(24).hour).toBe(0);
    expect(mirrorHour(-1).hour).toBe(23);
  });

  it('associent le bon ange à chaque heure', () => {
    const expected: Record<number, string> = {
      0: 'Vehuiah', 1: 'Elemiah', 2: 'Achaiah', 3: 'Aladiah', 4: 'Iezalel', 5: 'Hekamiah', 6: 'Leuviah',
      7: 'Ieiaiel', 8: 'Nith-Haiah', 9: 'Seheiah', 10: 'Lecabel', 11: 'Lehahiah', 12: 'Aniel', 13: 'Ieiazel',
      14: 'Veuliah', 15: 'Ariel', 16: 'Vehuel', 17: 'Imamiah', 18: 'Mebahiah', 19: 'Ieialel', 20: 'Umabel',
      21: 'Damabiah', 22: 'Habuhiah', 23: 'Haiaiel',
    };
    for (const m of MIRROR_HOURS) {
      expect(m.angel.name, m.spoken).toBe(expected[m.hour]);
      expect(ANGELS_72[m.angel.rank - 1]).toBe(m.angel.name);
      if (m.hour !== 20) expect(m.angel.rank).toBe(angelRankAt(m.hour, m.hour));
      expect(m.angel.domains.length).toBeGreaterThan(0);
    }
  });

  it('signalent les relèves de minuit et de 20h20', () => {
    expect(mirrorHour(0).secondAngel?.name).toBe('Mumiah');
    expect(mirrorHour(20).secondAngel?.name).toBe('Iah-Hel');
    expect(MIRROR_HOURS.filter((m) => m.secondAngel)).toHaveLength(2);
  });

  it('ont un verset miroir dont le chapitre et le verset reprennent l’heure', () => {
    for (const m of MIRROR_HOURS) {
      expect(m.verse.text.length, m.spoken).toBeGreaterThan(20);
      if (m.hour === 0) expect(m.verse.ref).toBe('Apocalypse 21:5');
      else expect(m.verse.ref.endsWith(` ${m.hour}:${m.hour}`), m.verse.ref).toBe(true);
    }
  });

  it('ont un titre, un message, une prière et « le nombre dans la Bible »', () => {
    for (const m of MIRROR_HOURS) {
      for (const field of [m.title, m.message, m.prayer, m.bible]) {
        expect(field.trim().length, m.spoken).toBeGreaterThan(5);
        expect(field).toBe(field.trim());
      }
    }
  });
});
