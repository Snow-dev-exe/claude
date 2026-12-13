import { useMemo } from 'react';
import { Icon } from './Icon';
import { currentChecks, topProblem, type FixAction, type HealthCheck } from '../lib/health';
import { ensureScheduled, openExactAlarmSettings, requestPermission, useNotify } from '../lib/notify';
import { useSettings } from '../lib/settings';
import { useErrors } from '../lib/errors';
import { navigate, toast } from '../lib/ui';

export function useHealth(): HealthCheck[] {
  const n = useNotify();
  const s = useSettings();
  const e = useErrors();
  return useMemo(() => currentChecks(), [n, s, e]); // eslint-disable-line react-hooks/exhaustive-deps
}

export async function runFix(action: FixAction): Promise<void> {
  if (action === 'permission') {
    const p = await requestPermission();
    if (p === 'granted') {
      await ensureScheduled(true);
      toast('Notifications activées ✓');
    } else {
      toast('Autorisation refusée : active les notifications dans les réglages du téléphone.', 'error');
    }
  } else if (action === 'exact') {
    await openExactAlarmSettings();
    await ensureScheduled(true);
  } else if (action === 'reschedule') {
    await ensureScheduled(true);
    toast('Rappels replanifiés ✓');
  } else {
    navigate('/reglages/diagnostic');
  }
}

/** Bandeau d'alerte sur l'accueil quand quelque chose empêche Kairos de bien fonctionner. */
export function HealthBanner() {
  const checks = useHealth();
  const problem = topProblem(checks);
  if (!problem) return null;
  return (
    <button
      className={`banner ${problem.status === 'warn' ? 'is-warn' : ''}`}
      onClick={() => (problem.fix ? void runFix(problem.fix.action) : navigate('/reglages/diagnostic'))}
    >
      <span className="banner-icon">
        <Icon name="alert" size={18} />
      </span>
      <span className="banner-text">
        <b>{problem.label}</b>
        {problem.detail}
      </span>
      <span className="btn btn--sm">{problem.fix?.label ?? 'Voir'}</span>
    </button>
  );
}
