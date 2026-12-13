import { useEffect, useState } from 'react';
import { Icon, type IconName } from '../components/Icon';
import { StatusDot, Switch } from '../components/ui';
import { PageHead } from '../components/PageHead';
import { EmblemAnchor } from '../components/Scene3D';
import { runFix, useHealth } from '../components/Health';
import { DEFAULT_SETTINGS, updateSettings, useSettings } from '../lib/settings';
import { buildReport, clearErrors, useErrors } from '../lib/errors';
import { ensureScheduled, refreshStatus, useNotify } from '../lib/notify';
import { APP_VERSION, BUILD_DATE, isNative, platform, platformLabel } from '../lib/platform';
import { clearAll } from '../lib/storage';
import { BIBLE_SOURCE } from '../lib/verses';
import { playSound, SOUND_NAMES } from '../lib/sound';
import { copyText, navigate, toast } from '../lib/ui';

function Row({ icon, title, sub, right, onClick }: { icon: IconName; title: string; sub?: string; right?: React.ReactNode; onClick?: () => void }) {
  const content = (
    <>
      <span className="row-icon">
        <Icon name={icon} size={19} />
      </span>
      <span className="row-main">
        <span className="row-title" style={{ display: 'block' }}>
          {title}
        </span>
        {sub && (
          <span className="row-sub" style={{ display: 'block' }}>
            {sub}
          </span>
        )}
      </span>
      {right ?? (onClick && <Icon className="chev" name="chevron" size={18} />)}
    </>
  );
  return onClick ? (
    <button className="row" onClick={onClick}>
      {content}
    </button>
  ) : (
    <div className="row">{content}</div>
  );
}

export function Settings({ sub }: { sub: string | null }) {
  if (sub === 'diagnostic') return <Diagnostic />;
  if (sub === 'a-propos') return <About />;
  return <SettingsHome />;
}

function SettingsHome() {
  const s = useSettings();
  const checks = useHealth();
  const problems = checks.filter((c) => c.status === 'error' || (c.status === 'warn' && c.id !== 'background')).length;
  const p = platform();
  const [autoLaunch, setAutoLaunch] = useState<boolean | null>(null);

  useEffect(() => {
    if (p === 'desktop') void window.kairosDesktop!.status().then((st) => setAutoLaunch(st.autoLaunch));
  }, [p]);

  return (
    <div className="screen">
      <PageHead
        eyebrow="Réglages"
        title={
          <>
            Ton <span className="gold shimmer">Kairos</span>
          </>
        }
      />

      <div className="stagger">
        <div className="card rows" style={{ padding: 0 }}>
          <Row
            icon="pulse"
            title="Diagnostic"
            sub={problems ? `${problems} point${problems > 1 ? 's' : ''} à vérifier` : 'Tout fonctionne correctement'}
            right={
              <>
                <StatusDot status={problems ? 'warn' : 'ok'} />
                <Icon className="chev" name="chevron" size={18} />
              </>
            }
            onClick={() => navigate('/reglages/diagnostic')}
          />
          <Row icon="bell" title="Rappels et notifications" sub="Heures miroirs, versets, essai" onClick={() => navigate('/rappels')} />
        </div>

        <div className="section-title">Personnalisation</div>
        <div className="card rows" style={{ padding: 0 }}>
          <div className="row">
            <span className="row-icon">
              <Icon name="heart" size={19} />
            </span>
            <span className="row-main">
              <span className="row-title" style={{ display: 'block' }}>
                Ton prénom
              </span>
              <input
                value={s.firstName}
                maxLength={24}
                placeholder="Pour te saluer sur l’accueil"
                onChange={(e) => updateSettings({ firstName: e.target.value })}
                style={{
                  width: '100%',
                  marginTop: 6,
                  padding: '9px 12px',
                  borderRadius: 12,
                  border: '1px solid var(--line-2)',
                  background: 'rgba(255,236,214,.06)',
                }}
                aria-label="Ton prénom"
              />
            </span>
          </div>
          <Row
            icon="sparkle"
            title="Révélation des heures miroirs"
            sub="Une animation plein écran quand l’heure miroir arrive et que Kairos est ouvert"
            right={<Switch label="Révélation des heures miroirs" on={s.liveReveal} onChange={(v) => updateSettings({ liveReveal: v })} />}
          />
          <div className="row">
            <span className="row-icon">
              <Icon name="music" size={19} />
            </span>
            <span className="row-main">
              <span className="row-title" style={{ display: 'block' }}>
                Sons religieux
              </span>
              <span className="row-sub" style={{ display: 'block' }}>
                Cloche pour les heures miroirs, harpe pour les versets
              </span>
              <span className="chips" style={{ marginTop: 10 }}>
                {(['mirror', 'verse'] as const).map((k) => (
                  <button key={k} className="chip" onClick={() => playSound(k, true)}>
                    <Icon name="play" size={13} /> {SOUND_NAMES[k]}
                  </button>
                ))}
              </span>
            </span>
            <Switch label="Sons religieux" on={s.sound} onChange={(v) => updateSettings({ sound: v })} />
          </div>
          <Row
            icon="sun"
            title="Emblème 3D animé"
            sub="Désactive-le pour économiser la batterie"
            right={<Switch label="Emblème 3D animé" on={s.scene3d} onChange={(v) => updateSettings({ scene3d: v })} />}
          />
          {isNative() && (
            <Row
              icon="pulse"
              title="Vibrations"
              sub="Petits retours tactiles"
              right={<Switch label="Vibrations" on={s.haptics} onChange={(v) => updateSettings({ haptics: v })} />}
            />
          )}
          {p === 'desktop' && autoLaunch != null && (
            <Row
              icon="monitor"
              title="Lancer au démarrage de l’ordinateur"
              sub="Pour ne manquer aucun rappel"
              right={
                <Switch
                  label="Lancer au démarrage"
                  on={autoLaunch}
                  onChange={async (v) => setAutoLaunch(await window.kairosDesktop!.setAutoLaunch(v))}
                />
              }
            />
          )}
        </div>

        <div className="section-title">Kairos</div>
        <div className="card rows" style={{ padding: 0 }}>
          <Row icon="info" title="À propos" sub={`Version ${APP_VERSION} · créée par Mylan`} onClick={() => navigate('/reglages/a-propos')} />
          <Row
            icon="trash"
            title="Réinitialiser"
            sub="Efface réglages et favoris, puis relance la présentation"
            onClick={async () => {
              if (!window.confirm('Effacer tous tes réglages et favoris ?')) return;
              await clearAll();
              updateSettings({ ...DEFAULT_SETTINGS });
              location.hash = '/';
              location.reload();
            }}
          />
        </div>
        <div className="made-by">
          Kairos pour {platformLabel(p)} · Créée avec ♥ par <b className="gold">Mylan</b>
        </div>
      </div>
    </div>
  );
}

function Diagnostic() {
  const checks = useHealth();
  const errors = useErrors();
  const n = useNotify();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    void refreshStatus();
  }, []);

  const report = () =>
    buildReport({
      Vérifications: checks.map((c) => `${c.status.toUpperCase()} ${c.label} — ${c.detail}`).join(' | '),
      Notifications: `autorisation=${n.permission}, en attente=${n.pending}, prévues=${n.planned}, alarmes exactes=${n.exactAlarms}`,
    });

  return (
    <div className="screen">
      <PageHead
        back={{ label: 'Réglages', to: '/reglages' }}
        eyebrow="Diagnostic"
        title={
          <>
            Santé de <span className="gold shimmer">l’app</span>
          </>
        }
        subtitle="Kairos vérifie en continu que tout fonctionne et te prévient dès qu’un souci apparaît."
      />

      <div className="stagger">
        <div className="card" style={{ padding: 0 }}>
          {checks.map((c) => (
            <div className="check" key={c.id}>
              <StatusDot status={c.status} />
              <div className="check-main">
                <div className="check-label">{c.label}</div>
                <div className="check-detail">{c.detail}</div>
              </div>
              {c.fix && (
                <button className="btn btn--sm" onClick={() => void runFix(c.fix!.action)}>
                  {c.fix.label}
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="actions">
          <button
            className="btn btn--ghost btn--sm"
            onClick={async () => {
              await ensureScheduled(true);
              toast('Rappels replanifiés ✓');
            }}
          >
            <Icon name="shuffle" size={16} /> Replanifier
          </button>
          <button
            className="btn btn--ghost btn--sm"
            onClick={async () => {
              setCopied(await copyText(report()));
            }}
          >
            <Icon name="copy" size={16} /> {copied ? 'Rapport copié ✓' : 'Copier le rapport'}
          </button>
        </div>

        <div className="section-title">
          <span>Journal</span>
          {errors.length > 0 && (
            <button className="btn btn--ghost btn--sm" onClick={clearErrors}>
              Effacer
            </button>
          )}
        </div>
        <div className="log">
          {errors.length === 0 && (
            <div className="card">
              <p className="prose" style={{ margin: 0 }}>
                Aucun souci enregistré. ✦
              </p>
            </div>
          )}
          {errors.map((e) => (
            <div key={e.id} className={`log-entry is-${e.severity}`}>
              <div className="when">{new Date(e.time).toLocaleString('fr-FR')}</div>
              <div className="what">
                {e.severity === 'error' ? 'Erreur' : 'Avertissement'} · {e.where}
              </div>
              <div>{e.message}</div>
              {e.stack && <pre>{e.stack}</pre>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function About() {
  return (
    <div className="screen">
      <button className="btn btn--ghost btn--sm" onClick={() => navigate('/reglages')}>
        <Icon name="back" size={16} /> Réglages
      </button>
      <EmblemAnchor kind="page" glow={0.95} className="about-emblem" />
      <div className="stagger">
        <div className="card card--warm about">
          <h2 className="gold shimmer">Kairos</h2>
          <p className="tagline">« Voici maintenant le temps favorable »</p>
          <div className="ref" style={{ marginTop: 6 }}>
            2 Corinthiens 6:2
          </div>
          <div className="signature">
            <span>Créée par</span>
            <b className="gold">Mylan</b>
          </div>
        </div>

        <div className="card">
          <div className="card-label">Pourquoi « Kairos » ?</div>
          <p className="prose">
            En grec, <i>kairos</i> désigne le moment favorable, l’instant choisi par Dieu — celui que Paul appelle « le temps
            favorable » (2 Corinthiens 6:2). Kairos t’offre des rendez-vous avec la Parole au fil de la journée, et donne un sens
            aux heures miroirs.
          </p>
        </div>

        <div className="card">
          <div className="card-label">Sources</div>
          <p className="prose">
            <b>Bible :</b> {BIBLE_SOURCE}. Chaque verset est reproduit mot pour mot depuis le texte original ; seuls les titres de
            Psaumes (« De David. ») et la mention « Pause » sont retirés à l’affichage.
          </p>
          <p className="prose">
            <b>Heures miroirs :</b> la tradition populaire associe chaque heure à l’un des 72 anges de la Kabbale (chacun veille 20
            minutes à partir de minuit). Ce n’est pas un enseignement biblique ; les messages sont une lecture spirituelle, toujours
            accompagnée d’un verset réel.
          </p>
          <p className="prose">
            <b>Le nombre dans la Bible :</b> chaque fait cité (douze tribus, cinq pains, quinze années d’Ézéchias…) a été vérifié
            dans le texte.
          </p>
        </div>

        <p className="note" style={{ textAlign: 'center' }}>
          Version {APP_VERSION} · {new Date(BUILD_DATE).toLocaleDateString('fr-FR')} · Application privée
        </p>
      </div>
    </div>
  );
}
