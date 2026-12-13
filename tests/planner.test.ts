import { describe, expect, it } from 'vitest';
import { ANDROID_BUDGET, IOS_LIMIT, NUDGE_ID, buildPlan } from '../src/lib/planner';
import { ALL_HOURS, DEFAULT_SETTINGS, MAX_VERSE_TIMES, type Settings } from '../src/lib/settings';
import { verseById } from '../src/lib/verses';

const NOW = new Date(2026, 5, 15, 10, 30, 0);
const settings = (patch: Partial<Settings> = {}): Settings => ({ ...DEFAULT_SETTINGS, onboarded: true, ...patch });
const SIX = ['06:40', '09:30', '12:45', '15:40', '18:50', '21:45'].slice(0, MAX_VERSE_TIMES);

function checkCommon(items: ReturnType<typeof buildPlan>['items']) {
  expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
  for (const i of items) {
    expect(i.title.length).toBeGreaterThan(3);
    expect(i.body.length).toBeGreaterThan(3);
    expect(i.route.startsWith('/')).toBe(true);
    if (i.at != null) expect(i.at).toBeGreaterThan(NOW.getTime());
    expect(i.at != null || i.daily != null).toBe(true);
  }
}

describe('planification iPhone (64 notifications max)', () => {
  it('réglages par défaut', () => {
    const plan = buildPlan(settings(), NOW, 'ios');
    checkCommon(plan.items);
    expect(plan.items.length).toBeLessThanOrEqual(IOS_LIMIT);
    const daily = plan.items.filter((i) => i.daily);
    expect(daily.map((i) => i.daily!.hour)).toEqual(DEFAULT_SETTINGS.mirrorHours);
    for (const i of daily) expect(i.daily!.minute).toBe(i.daily!.hour);
    expect(plan.items.some((i) => i.id === NUDGE_ID)).toBe(true);
  });

  it('cas extrême : 24 heures miroirs + 6 rappels', () => {
    const plan = buildPlan(settings({ mirrorHours: ALL_HOURS, verseTimes: SIX }), NOW, 'ios');
    checkCommon(plan.items);
    expect(plan.items.length).toBeLessThanOrEqual(IOS_LIMIT);
    expect(plan.horizonDays).toBeGreaterThanOrEqual(1);
  });
});

describe('planification Android (alarmes exactes, ponctuelles)', () => {
  it('tout est ponctuel, à la minute miroir exacte', () => {
    const plan = buildPlan(settings(), NOW, 'android');
    checkCommon(plan.items);
    expect(plan.items.length).toBeLessThanOrEqual(ANDROID_BUDGET);
    expect(plan.items.every((i) => i.at != null && i.daily == null)).toBe(true);
    for (const i of plan.items.filter((x) => x.kind === 'mirror')) {
      const d = new Date(i.at!);
      expect(d.getMinutes()).toBe(d.getHours());
      expect(d.getSeconds()).toBe(0);
    }
    expect(plan.horizonDays).toBe(14);
  });

  it('cas extrême : reste sous la limite du système', () => {
    const plan = buildPlan(settings({ mirrorHours: ALL_HOURS, verseTimes: SIX }), NOW, 'android');
    checkCommon(plan.items);
    expect(plan.items.length).toBeLessThanOrEqual(ANDROID_BUDGET);
  });
});

describe('planification ordinateur et réglages', () => {
  it('ordinateur : heures miroirs quotidiennes + 14 jours de versets, sans rappel d’ouverture', () => {
    const plan = buildPlan(settings(), NOW, 'desktop');
    checkCommon(plan.items);
    expect(plan.items.filter((i) => i.daily)).toHaveLength(DEFAULT_SETTINGS.mirrorHours.length);
    expect(plan.items.some((i) => i.kind === 'nudge')).toBe(false);
    expect(plan.items.filter((i) => i.kind === 'verse').length).toBeGreaterThanOrEqual(13 * 3);
  });

  it('rien n’est prévu quand tout est coupé', () => {
    const plan = buildPlan(settings({ mirrorEnabled: false, versesEnabled: false }), NOW, 'android');
    expect(plan.items).toHaveLength(0);
  });

  it('le réglage « sons » est transmis à chaque rappel', () => {
    const on = buildPlan(settings({ sound: true }), NOW, 'ios').items.filter((i) => i.kind !== 'nudge');
    const off = buildPlan(settings({ sound: false }), NOW, 'ios').items;
    expect(on.every((i) => i.sound)).toBe(true);
    expect(off.every((i) => !i.sound)).toBe(true);
  });

  it('les versets d’un rappel pointent vers une parole existante', () => {
    const plan = buildPlan(settings(), NOW, 'desktop');
    for (const i of plan.items.filter((x) => x.kind === 'verse')) {
      expect(i.route.startsWith('/parole/')).toBe(true);
      expect(verseById(i.route.slice('/parole/'.length)), i.route).toBeDefined();
    }
    for (const i of plan.items.filter((x) => x.kind === 'mirror')) expect(i.route).toMatch(/^\/miroirs\/\d{1,2}$/);
  });
});
