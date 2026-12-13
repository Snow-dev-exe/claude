import { LocalNotifications, type LocalNotificationSchema } from '@capacitor/local-notifications';
import { Capacitor } from '@capacitor/core';
import type { PlanItem } from '../planner';
import { reportError } from '../errors';
import type { ApplyResult, NotifyDriver, Permission } from './types';
import { SOUND_FILES } from '../sound';

/**
 * Canaux Android : le son d'un canal est fixé à sa création, d'où un canal par son
 * (cloche, harpe) et un canal sans son quand les sons sont coupés dans Kairos.
 */
const CHANNELS = {
  mirror: 'kairos-cloche',
  verse: 'kairos-harpe',
  silent: 'kairos-discret',
} as const;

const ACCENT = '#E8A33D';

function toNative(item: PlanItem): LocalNotificationSchema {
  const base: LocalNotificationSchema = {
    id: item.id,
    title: item.title,
    body: item.body,
    largeBody: item.largeBody,
    summaryText: item.kind === 'mirror' ? 'Heure miroir' : 'Parole',
    channelId: item.sound ? CHANNELS[item.channel] : CHANNELS.silent,
    // iPhone : son joué avec la notification (absent = notification silencieuse)
    sound: item.sound ? SOUND_FILES[item.channel] : undefined,
    smallIcon: 'ic_stat_kairos',
    iconColor: ACCENT,
    threadIdentifier: item.channel,
    autoCancel: true,
    extra: { route: item.route, kind: item.kind },
  };
  if (item.daily) {
    base.schedule = { on: { hour: item.daily.hour, minute: item.daily.minute }, allowWhileIdle: true };
  } else if (item.at != null) {
    base.schedule = { at: new Date(item.at), allowWhileIdle: true };
  }
  return base;
}

function mapPermission(p: string): Permission {
  if (p === 'granted') return 'granted';
  if (p === 'denied') return 'denied';
  return 'prompt';
}

export function createNativeDriver(): NotifyDriver {
  const isAndroid = Capacitor.getPlatform() === 'android';

  return {
    kind: isAndroid ? 'android' : 'ios',
    background: true,

    async init(onOpen) {
      if (isAndroid) {
        await LocalNotifications.createChannel({
          id: CHANNELS.mirror,
          name: 'Heures miroirs',
          description: 'Une notification à chaque heure miroir choisie (12h12, 13h13…), avec le son de cloche',
          importance: 4,
          visibility: 1,
          sound: SOUND_FILES.mirror,
          vibration: true,
          lights: true,
          lightColor: ACCENT,
        });
        await LocalNotifications.createChannel({
          id: CHANNELS.verse,
          name: 'Versets',
          description: 'Tes rappels quotidiens de la Parole, avec le son de harpe',
          importance: 4,
          visibility: 1,
          sound: SOUND_FILES.verse,
          vibration: true,
          lights: true,
          lightColor: ACCENT,
        });
        await LocalNotifications.createChannel({
          id: CHANNELS.silent,
          name: 'Rappels discrets',
          description: 'Utilisé quand les sons sont coupés dans Kairos (sans son)',
          importance: 2, // « faible » : aucun son, pas de bannière
          visibility: 1,
          vibration: true,
          lights: true,
          lightColor: ACCENT,
        });
      }
      await LocalNotifications.addListener('localNotificationActionPerformed', (action) => {
        const route = action.notification?.extra?.route;
        if (typeof route === 'string') onOpen(route);
      });
    },

    async permission() {
      const { display } = await LocalNotifications.checkPermissions();
      return mapPermission(display);
    },

    async requestPermission() {
      const { display } = await LocalNotifications.requestPermissions();
      return mapPermission(display);
    },

    async pending() {
      const { notifications } = await LocalNotifications.getPending();
      return notifications.length;
    },

    async apply(items): Promise<ApplyResult> {
      // 1. On retire tout ce qui était prévu (planification idempotente).
      const { notifications: old } = await LocalNotifications.getPending();
      if (old.length) {
        await LocalNotifications.cancel({ notifications: old.map((n) => ({ id: n.id })) });
      }
      // 2. On programme par paquets.
      let warning: string | undefined;
      const natives = items.map(toNative);
      for (let i = 0; i < natives.length; i += 60) {
        const res = (await LocalNotifications.schedule({ notifications: natives.slice(i, i + 60) })) as {
          warning?: { message?: string };
        };
        if (res?.warning) {
          warning =
            'Les alarmes exactes ne sont pas autorisées : les notifications peuvent arriver avec quelques minutes de retard.';
        }
      }
      // 3. Vérification : ce qui est réellement en attente côté système.
      const pending = await this.pending();
      if (pending < items.length) {
        reportError(
          `Seulement ${pending} notifications sur ${items.length} sont enregistrées par le système.`,
          'Notifications · vérification',
          'warning',
        );
      }
      return { scheduled: items.length, pending, warning };
    },

    async test(item, delayMs) {
      await LocalNotifications.schedule({
        notifications: [
          {
            id: 7_777,
            title: item.title,
            body: item.body,
            channelId: CHANNELS.mirror,
            sound: SOUND_FILES.mirror,
            smallIcon: 'ic_stat_kairos',
            iconColor: ACCENT,
            extra: { route: item.route, kind: 'test' },
            schedule: { at: new Date(Date.now() + delayMs), allowWhileIdle: true },
          },
        ],
      });
    },

    async exactAlarms() {
      if (!isAndroid) return 'granted';
      const { exact_alarm } = await LocalNotifications.checkExactNotificationSetting();
      return exact_alarm === 'granted' ? 'granted' : 'denied';
    },

    async openExactAlarmSettings() {
      if (isAndroid) await LocalNotifications.changeExactNotificationSetting();
    },
  };
}
