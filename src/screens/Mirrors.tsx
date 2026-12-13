import { MIRROR_HOURS, mirrorHour, type MirrorHour } from '../data/mirror-hours';
import { Icon } from '../components/Icon';
import { PageHead } from '../components/PageHead';
import { Sheet, Switch, useNow } from '../components/ui';
import { FavButton, ShareButton } from '../components/VerseCard';
import { updateSettings, useSettings } from '../lib/settings';
import { countdown, currentMirror, nextMirror } from '../lib/time';
import { navigate, revealStore, tap } from '../lib/ui';

export function Mirrors({ open }: { open: number | null }) {
  const now = useNow(1000);
  const s = useSettings();
  const live = currentMirror(now);
  const next = nextMirror(now);

  return (
    <div className="screen">
      <PageHead
        eyebrow="Heures miroirs"
        title={
          <>
            Quand l’heure <span className="gold shimmer">se reflète</span>
          </>
        }
        subtitle="Chaque heure double porte un message, l’ange qui veille à cette minute selon la tradition, et un « verset miroir » dont le chapitre et le verset reprennent l’heure."
      />

      <div className="tiles stagger">
        {MIRROR_HOURS.map((m) => {
          const isNow = live === m.hour;
          const isNext = !isNow && live == null && next.hour === m.hour;
          const notified = s.mirrorEnabled && s.mirrorHours.includes(m.hour);
          return (
            <button
              key={m.hour}
              className={`tile ${isNow ? 'is-now' : ''} ${isNext ? 'is-next' : ''} ${notified ? '' : 'is-off'}`}
              onClick={() => {
                tap();
                navigate(`/miroirs/${m.hour}`);
              }}
              aria-label={`${m.spoken}, ${m.title}`}
            >
              <Icon className="bell" name="bell" size={15} />
              <span className={`tile-time ${isNow || isNext ? 'gold' : ''}`}>{m.label}</span>
              <span className="tile-title">{m.title}</span>
              <span className="tile-angel">{isNow ? 'Maintenant' : isNext ? countdown(next.at.getTime() - now.getTime()) : m.angel.name}</span>
            </button>
          );
        })}
      </div>

      <p className="note">
        Les heures miroirs et leurs anges viennent d’une tradition populaire inspirée de la Kabbale (les 72 anges, chacun
        veillant 20 minutes depuis minuit). Ce n’est pas un enseignement biblique : Kairos les accompagne toujours de la
        Parole de Dieu, citée mot pour mot (Louis Segond 1910).
      </p>

      {open != null && <MirrorDetail m={mirrorHour(open)} onClose={() => navigate('/miroirs')} />}
    </div>
  );
}

function MirrorDetail({ m, onClose }: { m: MirrorHour; onClose: () => void }) {
  const s = useSettings();
  const notified = s.mirrorHours.includes(m.hour);
  return (
    <Sheet onClose={onClose} label={`Heure miroir ${m.spoken}`}>
      <div className="eyebrow">Heure miroir</div>
      <div className="detail-time gold shimmer">{m.label}</div>
      <h2 className="detail-title">{m.title}</h2>

      <div className="card" style={{ marginTop: 18 }}>
        <div className="angel">
          <div className="angel-mark">{m.angel.name.charAt(0)}</div>
          <div>
            <div className="angel-name">{m.angel.name}</div>
            <div className="angel-meta">
              Ange n°{m.angel.rank} · veille de {m.angel.window}
            </div>
          </div>
        </div>
        {m.secondAngel && (
          <div className="angel" style={{ marginTop: 12 }}>
            <div className="angel-mark angel-mark--small">{m.secondAngel.name.charAt(0)}</div>
            <div>
              <div className="angel-name" style={{ fontSize: 22 }}>{m.secondAngel.name}</div>
              <div className="angel-meta">
                Ange n°{m.secondAngel.rank} · {m.secondAngel.note.toLowerCase()} ({m.secondAngel.window})
              </div>
            </div>
          </div>
        )}
        <div className="chips" style={{ marginTop: 14 }}>
          {[...m.angel.domains, ...(m.secondAngel?.domains ?? [])].map((d, i) => (
            <span key={`${d}-${i}`} className="chip chip--static">
              {d}
            </span>
          ))}
        </div>
        <p className="prose">{m.message}</p>
      </div>

      <div className="card card--warm">
        <div className="card-label">
          <Icon name="sparkle" size={15} /> Verset miroir
        </div>
        <p className="verse verse--lg">{m.verse.text}</p>
        <div className="ref">{m.verse.ref}</div>
        <div className="actions">
          <FavButton id={m.verse.id} />
          <ShareButton verse={m.verse} />
        </div>
      </div>

      <div className="card">
        <div className="card-label">
          <Icon name="book" size={15} /> Le nombre dans la Bible
        </div>
        <p className="prose">{m.bible}</p>
      </div>

      <div className="card">
        <div className="card-label">
          <Icon name="heart" size={15} /> Prière
        </div>
        <p className="prayer">{m.prayer}</p>
      </div>

      <div className="card">
        <div className="row" style={{ padding: 0, border: 0 }}>
          <div className="row-icon">
            <Icon name="bell" size={19} />
          </div>
          <div className="row-main">
            <div className="row-title">Me prévenir à {m.spoken}</div>
            <div className="row-sub">{s.mirrorEnabled ? 'Notification chaque jour' : 'Les notifications d’heures miroirs sont désactivées'}</div>
          </div>
          <Switch
            label={`Notification à ${m.spoken}`}
            on={s.mirrorEnabled && notified}
            onChange={(v) =>
              updateSettings((p) => ({
                mirrorEnabled: v ? true : p.mirrorEnabled,
                mirrorHours: v ? [...new Set([...p.mirrorHours, m.hour])] : p.mirrorHours.filter((h) => h !== m.hour),
              }))
            }
          />
        </div>
      </div>

      <button className="btn btn--block" style={{ marginTop: 18 }} onClick={() => revealStore.set({ hour: m.hour, live: false })}>
        <Icon name="sparkle" size={18} /> Vivre le moment
      </button>
    </Sheet>
  );
}
