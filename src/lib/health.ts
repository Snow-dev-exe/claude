import { notifyStore, type NotifyState } from './notify';
import { settingsStore, type Settings } from './settings';
import { errorStore } from './errors';
import { isEmbedded, platform, unblockHelp, type PlatformKind } from './platform';
import { shortDate } from './time';

export type CheckStatus = 'ok' | 'warn' | 'error' | 'info';
export type FixAction = 'permission' | 'exact' | 'reschedule' | 'settings';

export interface HealthCheck {
  id: string;
  label: string;
  status: CheckStatus;
  detail: string;
  fix?: { label: string; action: FixAction };
}

export interface HealthInput {
  n: NotifyState;
  s: Settings;
  p: PlatformKind;
  errors24h: number;
  webgl: boolean | null;
  storage: boolean | null;
  now: number;
}

export function runChecks({ n, s, p, errors24h, webgl, storage, now }: HealthInput): HealthCheck[] {
  const checks: HealthCheck[] = [];
  const wantsAny = (s.mirrorEnabled && s.mirrorHours.length > 0) || (s.versesEnabled && s.verseTimes.length > 0);

  if (!wantsAny) {
    checks.push({ id: 'notif', label: 'Notifications', status: 'info', detail: 'Tous les rappels sont désactivés.' });
  } else if (n.permission === 'unsupported' && p === 'web' && isEmbedded()) {
    checks.push({ id: 'notif', label: 'Notifications', status: 'info', detail: 'Aperçu dans une page : les rappels et notifications fonctionnent dans l’application installée (iPhone, Android ou ordinateur).' });
  } else if (n.permission === 'unsupported') {
    checks.push({
      id: 'notif',
      label: 'Notifications',
      status: 'error',
      detail:
        p === 'desktop'
          ? 'Ce système n’affiche pas les notifications (aucun service de notifications actif).'
          : 'Ce navigateur ne gère pas les notifications. Installe Kairos sur ton téléphone ou ton ordinateur.',
    });
  } else if (n.permission !== 'granted') {
    checks.push({
      id: 'notif',
      label: 'Autorisation des notifications',
      status: 'error',
      detail:
        n.permission === 'denied'
          ? `Les notifications sont bloquées. ${unblockHelp(p)}`
          : 'Kairos n’a pas encore la permission de t’envoyer des notifications.',
      fix: n.permission === 'prompt' ? { label: 'Autoriser', action: 'permission' } : undefined,
    });
  } else {
    checks.push({ id: 'notif', label: 'Autorisation des notifications', status: 'ok', detail: 'Accordée.' });

    if (n.error) {
      checks.push({ id: 'plan', label: 'Planification', status: 'error', detail: n.error, fix: { label: 'Réessayer', action: 'reschedule' } });
    } else if (n.planned > 0 && n.pending < n.planned) {
      checks.push({
        id: 'plan',
        label: 'Planification',
        status: 'warn',
        detail: `${n.pending} notification(s) en attente sur ${n.planned} prévues.`,
        fix: { label: 'Replanifier', action: 'reschedule' },
      });
    } else if (n.until && n.until - now < 2 * 86_400_000 && p !== 'desktop' && p !== 'web') {
      checks.push({
        id: 'plan',
        label: 'Planification',
        status: 'warn',
        detail: 'La planification arrive à son terme.',
        fix: { label: 'Prolonger', action: 'reschedule' },
      });
    } else {
      checks.push({
        id: 'plan',
        label: 'Planification',
        status: 'ok',
        detail: n.until
          ? `${n.pending} notification(s) prêtes, jusqu’au ${shortDate(new Date(n.until - 1))}.`
          : `${n.pending} notification(s) prêtes.`,
      });
    }

    if (p === 'android') {
      checks.push(
        n.exactAlarms === 'granted'
          ? { id: 'exact', label: 'Précision à la minute', status: 'ok', detail: 'Alarmes exactes autorisées.' }
          : {
              id: 'exact',
              label: 'Précision à la minute',
              status: 'warn',
              detail: 'Sans l’autorisation « Alarmes et rappels », Android peut retarder les heures miroirs.',
              fix: { label: 'Autoriser', action: 'exact' },
            },
      );
    }
  }

  if (p === 'web') {
    checks.push({
      id: 'background',
      label: 'Notifications en arrière-plan',
      status: 'warn',
      detail: 'Dans un navigateur, les notifications n’arrivent que si Kairos reste ouvert. Utilise l’app iPhone, Android ou PC.',
    });
  }
  if (p === 'desktop') {
    checks.push({
      id: 'background',
      label: 'Notifications en arrière-plan',
      status: 'info',
      detail: 'Kairos reste actif dans la barre des tâches : ne le quitte pas depuis l’icône si tu veux tes rappels.',
    });
  }

  if (storage === false) {
    checks.push({ id: 'storage', label: 'Sauvegarde', status: 'error', detail: 'Tes réglages ne peuvent pas être enregistrés sur cet appareil.' });
  } else if (storage) {
    checks.push({ id: 'storage', label: 'Sauvegarde', status: 'ok', detail: 'Réglages et favoris enregistrés sur l’appareil.' });
  }

  if (webgl === false) {
    checks.push({ id: 'webgl', label: 'Affichage 3D', status: 'info', detail: 'La 3D n’est pas disponible ici : une version 2D la remplace.' });
  } else if (webgl) {
    checks.push({ id: 'webgl', label: 'Affichage 3D', status: 'ok', detail: 'Accélération graphique active.' });
  }

  checks.push(
    errors24h === 0
      ? { id: 'errors', label: 'Erreurs récentes', status: 'ok', detail: 'Aucun souci dans les dernières 24 h.' }
      : { id: 'errors', label: 'Erreurs récentes', status: 'warn', detail: `${errors24h} souci(s) enregistré(s) dans les dernières 24 h (voir le journal ci-dessous).` },
  );
  return checks;
}

export const healthEnv = { webgl: null as boolean | null, storage: null as boolean | null };

export function currentChecks(): HealthCheck[] {
  const now = Date.now();
  const errors24h = errorStore.get().filter((e) => e.severity === 'error' && now - e.time < 86_400_000).length;
  return runChecks({
    n: notifyStore.get(),
    s: settingsStore.get(),
    p: platform(),
    errors24h,
    webgl: healthEnv.webgl,
    storage: healthEnv.storage,
    now,
  });
}

/** Problème le plus important à signaler sur l'accueil (ou null si tout va bien). */
export function topProblem(checks: HealthCheck[]): HealthCheck | null {
  return checks.find((c) => c.status === 'error') ?? checks.find((c) => c.status === 'warn' && c.id !== 'background' && c.id !== 'errors') ?? null;
}
