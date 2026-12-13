import { useState } from 'react';
import { MIRROR_HOURS } from '../data/mirror-hours';
import { Icon } from '../components/Icon';
import { PageHead } from '../components/PageHead';
import { StatusDot, Switch } from '../components/ui';
import { runFix } from '../components/Health';
import { ALL_HOURS, DAY_HOURS, MAX_VERSE_TIMES, normalizeTime, updateSettings, useSettings } from '../lib/settings';
import { sendTest, useNotify } from '../lib/notify';
import { isEmbedded, platform, platformLabel, unblockHelp } from '../lib/platform';
import { nearbyMirror, partOfDay, shortDate, spokenTime } from '../lib/time';
import { THEMES } from '../lib/verses';
import { reportError } from '../lib/errors';
import { tap, toast } from '../lib/ui';

const sameSet = (a: number[], b: number[]) => a.length === b.length && b.every((x) => a.includes(x));

export function Reminders() {
  const s = useSettings();
  const n = useNotify();
  const p = platform();
  const [newTime, setNewTime] = useState('08:30');
  const [testing, setTesting] = useState(false);

  const wantsAny = (s.mirrorEnabled && s.mirrorHours.length > 0) || (s.versesEnabled && s.verseTimes.length > 0);
  const granted = n.permission === 'granted';

  let status: 'ok' | 'warn' | 'error' | 'info' = 'ok';
  let statusText = '';
  if (!wantsAny) {
    status = 'info';
    statusText = 'Tous les rappels sont désactivés.';
  } else if (n.permission === 'unsupported' && isEmbedded()) {
    status = 'info';
    statusText = 'Aperçu dans une page : les rappels et notifications fonctionnent dans l’application installée (iPhone, Android ou ordinateur).';
  } else if (n.permission === 'unsupported') {
    status = 'error';
    statusText = 'Les notifications ne sont pas disponibles ici.';
  } else if (!granted) {
    status = 'error';
    statusText = n.permission === 'denied' ? `Notifications bloquées. ${unblockHelp()}` : 'Autorise les notifications pour recevoir tes rappels.';
  } else if (n.error) {
    status = 'error';
    statusText = n.error;
  } else if (n.busy) {
    status = 'info';
    statusText = 'Planification en cours…';
  } else {
    status = n.warning ? 'warn' : 'ok';
    statusText = `${n.pending} notification${n.pending > 1 ? 's' : ''} prête${n.pending > 1 ? 's' : ''}${
      n.until && p !== 'desktop' && p !== 'web' ? ` · jusqu’au ${shortDate(new Date(n.until - 1))}` : ''
    }`;
  }

  const preset = sameSet(s.mirrorHours, ALL_HOURS) ? 'all' : sameSet(s.mirrorHours, DAY_HOURS) ? 'day' : s.mirrorHours.length === 0 ? 'none' : 'custom';

  const addTime = () => {
    const t = normalizeTime(newTime);
    if (!t) return toast('Heure invalide', 'error');
    if (s.verseTimes.includes(t)) return toast(`Un rappel existe déjà à ${spokenTime(t)}`, 'info');
    if (s.verseTimes.length >= MAX_VERSE_TIMES) return toast(`${MAX_VERSE_TIMES} rappels par jour au maximum`, 'info');
    tap('success');
    updateSettings((prev) => ({ versesEnabled: true, verseTimes: [...prev.verseTimes, t].sort() }));
    toast(`Rappel ajouté à ${spokenTime(t)} ✓`);
  };

  const test = async () => {
    setTesting(true);
    try {
      if (!granted) await runFix('permission');
      await sendTest(4000);
      toast(
        n.background ? 'Notification d’essai dans 4 secondes — tu peux fermer l’app pour voir.' : 'Notification d’essai dans 4 secondes.',
        'info',
      );
    } catch (e) {
      reportError(e, 'Notifications · essai');
      toast('La notification d’essai a échoué. Détails dans le diagnostic.', 'error');
    } finally {
      window.setTimeout(() => setTesting(false), 4000);
    }
  };

  return (
    <div className="screen">
      <PageHead
        eyebrow="Rappels"
        title={
          <>
            Au <span className="gold shimmer">bon moment</span>
          </>
        }
        subtitle="Choisis tes heures miroirs et les moments où tu veux recevoir une parole."
      />

      <div className="stagger">
        <div className="card card--warm">
          <div className="status-line">
            <StatusDot status={status} />
            <span style={{ flex: 1 }}>{statusText}</span>
          </div>
          {n.warning && granted && <p className="note" style={{ color: 'var(--warn)' }}>{n.warning}</p>}
          <div className="actions">
            {!granted && n.permission !== 'unsupported' && n.permission !== 'denied' && (
              <button className="btn" onClick={() => void runFix('permission')}>
                <Icon name="bell" size={18} /> Autoriser les notifications
              </button>
            )}
            {p === 'android' && n.exactAlarms === 'denied' && (
              <button className="btn" onClick={() => void runFix('exact')}>
                <Icon name="clock" size={18} /> Précision à la minute
              </button>
            )}
            <button className="btn btn--ghost" onClick={() => void test()} disabled={testing || n.permission === 'unsupported'}>
              <Icon name="sparkle" size={18} /> {testing ? 'Envoi…' : 'Tester une notification'}
            </button>
          </div>
          <p className="note">
            {p === 'web'
              ? 'Dans un navigateur, les rappels n’arrivent que si Kairos reste ouvert. Installe l’app sur ton téléphone ou ton PC pour les recevoir à tout moment.'
              : p === 'desktop'
                ? 'Sur ordinateur, Kairos reste discrètement dans la barre des tâches pour t’envoyer tes rappels.'
                : `Sur ${platformLabel(p)}, les rappels arrivent même quand l’application est fermée. Ouvre Kairos de temps en temps : la planification se prolonge automatiquement.`}
          </p>
        </div>

        <div className="section-title">Heures miroirs</div>
        <div className="card">
          <div className="row" style={{ padding: 0, border: 0 }}>
            <div className="row-icon">
              <Icon name="mirror" size={19} />
            </div>
            <div className="row-main">
              <div className="row-title">Notifications d’heures miroirs</div>
              <div className="row-sub">
                {s.mirrorEnabled ? `${s.mirrorHours.length} heure${s.mirrorHours.length > 1 ? 's' : ''} par jour` : 'Désactivées'}
              </div>
            </div>
            <Switch label="Notifications d’heures miroirs" on={s.mirrorEnabled} onChange={(v) => updateSettings({ mirrorEnabled: v })} />
          </div>
          {s.mirrorEnabled && (
            <>
              <div className="chips" style={{ marginTop: 16 }}>
                <button className={`chip ${preset === 'day' ? 'is-on' : ''}`} onClick={() => updateSettings({ mirrorHours: DAY_HOURS })}>
                  <Icon name="sun" size={15} /> Journée · 07h07 → 23h23
                </button>
                <button className={`chip ${preset === 'all' ? 'is-on' : ''}`} onClick={() => updateSettings({ mirrorHours: ALL_HOURS })}>
                  <Icon name="moon" size={15} /> Les 24
                </button>
                <button className={`chip ${preset === 'none' ? 'is-on' : ''}`} onClick={() => updateSettings({ mirrorHours: [] })}>
                  Aucune
                </button>
              </div>
              <div className="hours-grid">
                {MIRROR_HOURS.map((m) => {
                  const on = s.mirrorHours.includes(m.hour);
                  return (
                    <button
                      key={m.hour}
                      className={`hour-chip ${on ? 'is-on' : ''}`}
                      aria-pressed={on}
                      aria-label={`${m.spoken}${on ? ', activée' : ''}`}
                      onClick={() => {
                        tap();
                        updateSettings((prev) => ({
                          mirrorHours: on ? prev.mirrorHours.filter((h) => h !== m.hour) : [...prev.mirrorHours, m.hour].sort((a, b) => a - b),
                        }));
                      }}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>

        <div className="section-title">Versets</div>
        <div className="card">
          <div className="row" style={{ padding: 0, border: 0 }}>
            <div className="row-icon">
              <Icon name="book" size={19} />
            </div>
            <div className="row-main">
              <div className="row-title">Rappels de versets</div>
              <div className="row-sub">{s.versesEnabled ? `${s.verseTimes.length} par jour, un verset différent à chaque fois` : 'Désactivés'}</div>
            </div>
            <Switch label="Rappels de versets" on={s.versesEnabled} onChange={(v) => updateSettings({ versesEnabled: v })} />
          </div>

          {s.versesEnabled && (
            <>
              <div className="time-list">
                {s.verseTimes.map((t) => {
                  const near = s.mirrorEnabled ? nearbyMirror(t, s.mirrorHours) : null;
                  return (
                    <div className="time-row" key={t}>
                      <span className="t gold">{spokenTime(t)}</span>
                      <span className="l">
                        Parole {partOfDay(Number(t.slice(0, 2)))}
                        {near != null && (
                          <span className="warn">
                            <br />
                            Proche de {MIRROR_HOURS[near].spoken} : décale d’au moins 10 min pour qu’Android n’en retarde aucune.
                          </span>
                        )}
                      </span>
                      <button
                        className="btn-icon"
                        aria-label={`Supprimer le rappel de ${spokenTime(t)}`}
                        onClick={() => updateSettings((prev) => ({ verseTimes: prev.verseTimes.filter((x) => x !== t) }))}
                      >
                        <Icon name="trash" size={18} />
                      </button>
                    </div>
                  );
                })}
              </div>
              {s.verseTimes.length < MAX_VERSE_TIMES && (
                <div className="actions">
                  <input
                    className="time-input"
                    type="time"
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                    aria-label="Heure du nouveau rappel"
                  />
                  <button className="btn btn--ghost" onClick={addTime}>
                    <Icon name="plus" size={18} /> Ajouter
                  </button>
                </div>
              )}

              <div className="section-title" style={{ margin: '22px 0 10px' }}>
                Thèmes des rappels
              </div>
              <div className="chips">
                <button className={`chip ${s.verseThemes.length === 0 ? 'is-on' : ''}`} onClick={() => updateSettings({ verseThemes: [] })}>
                  Tous
                </button>
                {THEMES.map((t) => {
                  const on = s.verseThemes.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      className={`chip ${on ? 'is-on' : ''}`}
                      onClick={() =>
                        updateSettings((prev) => ({
                          verseThemes: on ? prev.verseThemes.filter((x) => x !== t.id) : [...prev.verseThemes, t.id],
                        }))
                      }
                    >
                      {t.name}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
