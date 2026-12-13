/** Utilitaires d'heure (toujours en heure locale de l'appareil). */

export const pad = (n: number) => String(n).padStart(2, '0');

/** Heure miroir en cours (hh == mm) ou null. */
export function currentMirror(now: Date): number | null {
  return now.getHours() === now.getMinutes() ? now.getHours() : null;
}

/** Prochaine heure miroir strictement après la minute en cours, parmi `hours` (toutes par défaut). */
export function nextMirror(now: Date, hours?: number[]): { hour: number; at: Date } {
  const allowed = hours && hours.length ? new Set(hours) : null;
  for (let step = 0; step < 49; step++) {
    const day = Math.floor((now.getHours() + step) / 24);
    const hour = (now.getHours() + step) % 24;
    if (allowed && !allowed.has(hour)) continue;
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + day, hour, hour, 0, 0);
    // at.getHours() !== hour : l'heure n'existe pas ce jour-là (passage à l'heure d'été).
    if (at.getHours() === hour && at.getTime() > now.getTime()) return { hour, at };
  }
  // Ne devrait pas arriver : retombe sur l'heure suivante.
  const hour = (now.getHours() + 1) % 24;
  return { hour, at: new Date(now.getFullYear(), now.getMonth(), now.getDate() + (hour === 0 ? 1 : 0), hour, hour) };
}

/** « dans 42 min », « dans 1 h 05 », « dans 30 s ». */
export function countdown(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `dans ${s} s`;
  const m = Math.ceil(s / 60);
  if (m < 60) return `dans ${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `dans ${h} h ${pad(r)}` : `dans ${h} h`;
}

export function greeting(now: Date): string {
  const h = now.getHours();
  if (h >= 5 && h < 12) return 'Bonjour';
  if (h >= 12 && h < 18) return 'Bel après-midi';
  if (h >= 18 && h < 23) return 'Bonsoir';
  return 'Douce nuit';
}

const dateFmt = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
export function longDate(d: Date): string {
  const s = dateFmt.format(d);
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const shortFmt = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' });
export const shortDate = (d: Date) => shortFmt.format(d);

/** « 07:30 » → minutes depuis minuit. */
export function minutesOf(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

export function spokenTime(t: string): string {
  const [h, m] = t.split(':');
  return `${h}h${m}`;
}

/** Heure miroir trop proche (< 10 min) d'un rappel : Android peut retarder l'une des deux en veille. */
export function nearbyMirror(time: string, hours: number[]): number | null {
  const t = minutesOf(time);
  for (const h of hours) {
    const m = h * 60 + h;
    const diff = Math.min(Math.abs(t - m), 1440 - Math.abs(t - m));
    if (diff < 10) return h;
  }
  return null;
}

export function partOfDay(hour: number): string {
  if (hour >= 4 && hour < 11) return 'du matin';
  if (hour >= 11 && hour < 14) return 'du midi';
  if (hour >= 14 && hour < 18) return 'de l’après-midi';
  return 'du soir';
}
