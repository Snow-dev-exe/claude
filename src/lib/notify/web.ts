import type { PlanItem } from '../planner';
import { reportError } from '../errors';
import type { NotifyDriver, Permission } from './types';
import { playSound } from '../sound';
import { isEmbedded } from '../platform';

/**
 * Navigateur : notifications tant que la page (ou l'app installée) est ouverte.
 * Un navigateur ne peut pas réveiller une page fermée sans serveur : c'est indiqué dans le diagnostic.
 */
export function createWebDriver(): NotifyDriver {
  let plan: PlanItem[] = [];
  let timer: number | undefined;
  let lastTick = Date.now();
  let openRoute: (route: string) => void = () => {};
  const fired = new Set<string>();

  // Dans un cadre (aperçu intégré), les navigateurs refusent les demandes d'autorisation.
  const supported = typeof window !== 'undefined' && 'Notification' in window && !isEmbedded();

  async function show(item: Pick<PlanItem, 'title' | 'body' | 'route'> & { id?: number }) {
    if (!supported || Notification.permission !== 'granted') return;
    const options: NotificationOptions = {
      body: item.body,
      icon: './icons/icon-192.png',
      badge: './icons/badge-96.png',
      tag: `kairos-${item.id ?? 'test'}`,
      data: { route: item.route },
    };
    try {
      const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
      if (reg) {
        await reg.showNotification(item.title, options);
        return;
      }
    } catch {
      /* on retombe sur l'API simple */
    }
    const n = new Notification(item.title, options);
    n.onclick = () => {
      window.focus();
      openRoute(item.route);
      n.close();
    };
  }

  function tick() {
    const now = Date.now();
    const d = new Date(now);
    for (const item of plan) {
      let due = false;
      let key = '';
      if (item.at != null) {
        due = item.at > lastTick - 1000 && item.at <= now && now - item.at < 120_000;
        key = `${item.id}@${item.at}`;
      } else if (item.daily) {
        due = d.getHours() === item.daily.hour && d.getMinutes() === item.daily.minute;
        key = `${item.id}@${d.toDateString()}`;
      }
      if (due && !fired.has(key)) {
        fired.add(key);
        void show(item).catch((e) => reportError(e, 'Notifications · affichage'));
        if (item.sound) playSound(item.channel);
      }
    }
    lastTick = now;
  }

  return {
    kind: 'web',
    background: false,
    async init(onOpen) {
      openRoute = onOpen;
      navigator.serviceWorker?.addEventListener('message', (ev) => {
        if (ev.data?.type === 'navigate' && typeof ev.data.route === 'string') onOpen(ev.data.route);
      });
    },
    async permission(): Promise<Permission> {
      if (!supported) return 'unsupported';
      return Notification.permission === 'default' ? 'prompt' : (Notification.permission as Permission);
    },
    async requestPermission(): Promise<Permission> {
      if (!supported) return 'unsupported';
      const p = await Notification.requestPermission();
      return p === 'default' ? 'prompt' : (p as Permission);
    },
    async pending() {
      const now = Date.now();
      return plan.filter((i) => i.daily || (i.at != null && i.at > now)).length;
    },
    async apply(items) {
      plan = items;
      lastTick = Date.now();
      if (timer) window.clearInterval(timer);
      timer = window.setInterval(tick, 10_000);
      return { scheduled: items.length, pending: await this.pending() };
    },
    async test(item, delayMs) {
      await new Promise((r) => setTimeout(r, delayMs));
      await show(item);
      playSound('mirror');
    },
  };
}
