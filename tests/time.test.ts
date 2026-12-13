import { describe, expect, it } from 'vitest';
import { countdown, currentMirror, minutesOf, nearbyMirror, nextMirror, partOfDay } from '../src/lib/time';

const at = (h: number, m: number, s = 0, day = 15) => new Date(2026, 5, day, h, m, s);

describe('heures miroirs en cours et à venir', () => {
  it('reconnaît une heure miroir', () => {
    expect(currentMirror(at(12, 12))).toBe(12);
    expect(currentMirror(at(0, 0))).toBe(0);
    expect(currentMirror(at(12, 13))).toBeNull();
    expect(currentMirror(at(13, 12))).toBeNull();
  });

  it('trouve la prochaine', () => {
    expect(nextMirror(at(12, 13)).hour).toBe(13);
    expect(nextMirror(at(12, 13)).at).toEqual(at(13, 13));
    expect(nextMirror(at(12, 11, 59)).at).toEqual(at(12, 12));
    // pendant l'heure miroir, la suivante est l'heure d'après
    expect(nextMirror(at(12, 12, 30)).hour).toBe(13);
    // après 23h23 → 00h00 le lendemain
    const n = nextMirror(at(23, 30));
    expect(n.hour).toBe(0);
    expect(n.at).toEqual(new Date(2026, 5, 16, 0, 0));
  });

  it('respecte les heures choisies', () => {
    const n = nextMirror(at(8, 0), [7]);
    expect(n.hour).toBe(7);
    expect(n.at).toEqual(new Date(2026, 5, 16, 7, 7));
  });
});

describe('utilitaires', () => {
  it('compte à rebours lisible', () => {
    expect(countdown(42 * 60_000)).toBe('dans 42 min');
    expect(countdown(65 * 60_000)).toBe('dans 1 h 05');
    expect(countdown(120 * 60_000)).toBe('dans 2 h');
    expect(countdown(30_000)).toBe('dans 30 s');
  });

  it('repère un rappel trop proche d’une heure miroir', () => {
    expect(minutesOf('07:30')).toBe(450);
    expect(nearbyMirror('12:05', [12])).toBe(12);
    expect(nearbyMirror('12:30', [12])).toBeNull();
    expect(nearbyMirror('23:58', [0])).toBe(0);
  });

  it('nomme les moments de la journée', () => {
    expect(partOfDay(7)).toBe('du matin');
    expect(partOfDay(12)).toBe('du midi');
    expect(partOfDay(15)).toBe('de l’après-midi');
    expect(partOfDay(21)).toBe('du soir');
  });
});
