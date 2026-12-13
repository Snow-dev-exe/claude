import { mirrorHour } from '../data/mirror-hours';
import type { Settings } from './settings';
import { verseForReminder } from './verses';
import { minutesOf, partOfDay } from './time';
import type { PlatformKind } from './platform';

export interface PlanItem {
  id: number;
  kind: 'mirror' | 'verse' | 'nudge';
  channel: 'mirror' | 'verse';
  title: string;
  body: string;
  largeBody?: string;
  /** Joue le son Kairos (cloche pour les heures miroirs, harpe pour les versets). */
  sound: boolean;
  /** Notification unique (timestamp ms). */
  at?: number;
  /** Notification répétée chaque jour. */
  daily?: { hour: number; minute: number };
  route: string;
}

export interface Plan {
  items: PlanItem[];
  /** Jours couverts par les notifications ponctuelles. */
  horizonDays: number;
  /** Fin de la couverture (ms) : l'app replanifie à chaque ouverture. */
  until: number;
  createdAt: number;
}

/** iOS n'accepte que 64 notifications en attente par application. */
export const IOS_LIMIT = 64;
/** Android : au-delà de 500 alarmes, le système refuse ; on reste large. */
export const ANDROID_BUDGET = 440;
export const MAX_HORIZON = 14;

export const NUDGE_ID = 999;
export const mirrorDailyId = (h: number) => 100 + h;
export const mirrorOnceId = (day: number, h: number) => 10_000 + day * 100 + h;
export const verseId = (day: number, slot: number) => 20_000 + day * 10 + slot;

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const sp = cut.lastIndexOf(' ');
  return `${cut.slice(0, sp > max * 0.6 ? sp : max).replace(/[\s,;:.]+$/, '')}…`;
}

export function mirrorContent(h: number): Pick<PlanItem, 'title' | 'body' | 'largeBody' | 'route'> {
  const m = mirrorHour(h);
  const verse = `« ${m.verse.text} » ${m.verse.ref}`;
  return {
    title: `✦ ${m.spoken} · ${m.title}`,
    body: `${m.angel.name} · « ${truncate(m.verse.text, 110)} » ${m.verse.ref}`,
    largeBody: `${verse}\n\n${m.angel.name} — ${m.message}`,
    route: `/miroirs/${h}`,
  };
}

/** Planning ponctuel d'un jour donné à une heure donnée (null si l'heure n'existe pas ce jour-là). */
function at(base: Date, day: number, minutes: number): number | null {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + day, h, m, 0, 0);
  return d.getHours() === h && d.getMinutes() === m ? d.getTime() : null;
}

export function horizonFor(platform: PlatformKind, mirrorCount: number, versesPerDay: number): number {
  if (platform === 'ios') {
    // Heures miroirs = répétitions quotidiennes (illimitées dans le temps) ; reste du budget = versets.
    const budget = IOS_LIMIT - 1 /* rappel d'ouverture */ - mirrorCount;
    if (versesPerDay === 0) return MAX_HORIZON;
    return Math.max(1, Math.min(MAX_HORIZON, Math.floor(budget / versesPerDay)));
  }
  if (platform === 'android') {
    // Tout est ponctuel et exact (les répétitions natives perdent le réveil en veille profonde).
    const perDay = mirrorCount + versesPerDay;
    if (perDay === 0) return MAX_HORIZON;
    return Math.max(1, Math.min(MAX_HORIZON, Math.floor((ANDROID_BUDGET - 1) / perDay)));
  }
  return MAX_HORIZON;
}

export function buildPlan(s: Settings, now: Date, platform: PlatformKind): Plan {
  const items: PlanItem[] = [];
  const mirrorHours = s.mirrorEnabled ? [...new Set(s.mirrorHours)].sort((a, b) => a - b) : [];
  const times = s.versesEnabled ? [...new Set(s.verseTimes)].sort().slice(0, 6) : [];
  const horizon = horizonFor(platform, mirrorHours.length, times.length);
  const minFuture = now.getTime() + 5_000;
  const oneShotMirrors = platform === 'android';

  for (const h of mirrorHours) {
    if (oneShotMirrors) continue;
    items.push({ id: mirrorDailyId(h), kind: 'mirror', channel: 'mirror', sound: s.sound, daily: { hour: h, minute: h }, ...mirrorContent(h) });
  }

  for (let day = 0; day < horizon; day++) {
    if (oneShotMirrors) {
      for (const h of mirrorHours) {
        const t = at(now, day, h * 60 + h);
        if (t == null || t < minFuture) continue;
        items.push({ id: mirrorOnceId(day, h), kind: 'mirror', channel: 'mirror', sound: s.sound, at: t, ...mirrorContent(h) });
      }
    }
    times.forEach((time, slot) => {
      const t = at(now, day, minutesOf(time));
      if (t == null || t < minFuture) return;
      const date = new Date(t);
      const v = verseForReminder(date, slot, times.length, s.verseThemes);
      items.push({
        id: verseId(day, slot),
        kind: 'verse',
        channel: 'verse',
        sound: s.sound,
        at: t,
        title: `Parole ${partOfDay(date.getHours())}`,
        body: `« ${truncate(v.text, 150)} » ${v.ref}`,
        largeBody: `« ${v.text} »\n— ${v.ref}`,
        route: `/parole/${v.id}`,
      });
    });
  }

  const until = new Date(now.getFullYear(), now.getMonth(), now.getDate() + horizon, 0, 0, 0, 0).getTime();

  // Sur mobile, un rappel discret si l'app n'a pas été ouverte de toute la période planifiée.
  if ((platform === 'ios' || platform === 'android') && (times.length || oneShotMirrors) && mirrorHours.length + times.length > 0) {
    const nudgeAt = at(now, Math.max(0, horizon - 1), 19 * 60 + 41);
    if (nudgeAt != null && nudgeAt > minFuture) {
      items.push({
        id: NUDGE_ID,
        kind: 'nudge',
        channel: 'verse',
        sound: false,
        at: nudgeAt,
        title: 'Kairos t’attend ✦',
        body: 'Ouvre l’application pour prolonger tes rappels de versets et d’heures miroirs.',
        route: '/',
      });
    }
  }

  return { items, horizonDays: horizon, until, createdAt: now.getTime() };
}

/** Nombre de notifications attendues en attente juste après la planification. */
export const expectedPending = (plan: Plan) => plan.items.length;
