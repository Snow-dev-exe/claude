import { mirrorHour } from '../data/mirror-hours';
import { Icon } from '../components/Icon';
import { Ring, useNow } from '../components/ui';
import { VerseCard } from '../components/VerseCard';
import { HealthBanner } from '../components/Health';
import { EmblemAnchor } from '../components/Scene3D';
import { useSettings } from '../lib/settings';
import { countdown, currentMirror, greeting, longDate, nextMirror, pad } from '../lib/time';
import { verseOfDay } from '../lib/verses';
import { navigate, revealStore } from '../lib/ui';

export function Home() {
  const now = useNow(1000);
  const s = useSettings();
  const live = currentMirror(now);
  const next = nextMirror(now);
  const nm = mirrorHour(next.hour);
  const msLeft = next.at.getTime() - now.getTime();
  const verse = verseOfDay(now);
  const name = s.firstName.trim();

  return (
    <div className="screen">
      <div className="home">
        <div className="home-left">
          <div className="home-top">
            <div>
              <div className="brand">Kairos</div>
              <h1 className="hello">
                {greeting(now)}
                {name ? `, ${name}` : ''}
              </h1>
              <div className="date">{longDate(now)}</div>
            </div>
          </div>
          <div className="hero">
            <EmblemAnchor kind="home" />
            <div className="clock gold shimmer" aria-label={`Il est ${now.getHours()} heures ${now.getMinutes()}`}>
              {pad(now.getHours())}:{pad(now.getMinutes())}
              <span className="sec">{pad(now.getSeconds())}</span>
            </div>
            <div className="clock-sub">{live != null ? '✦ Heure miroir en ce moment ✦' : 'Voici maintenant le temps favorable'}</div>
          </div>
        </div>

        <div className="home-right stagger">
          <HealthBanner />

          {live != null ? (
            <button className="card card--warm" style={{ textAlign: 'left', width: '100%' }} onClick={() => revealStore.set({ hour: live, live: true })}>
              <div className="card-label">
                <Icon name="sparkle" size={15} /> Heure miroir maintenant
              </div>
              <div className="next-mirror" style={{ marginTop: 12 }}>
                <div className="next-time gold">{mirrorHour(live).label}</div>
                <div className="next-info">
                  <div className="next-title">{mirrorHour(live).title}</div>
                  <div className="next-meta">Ange {mirrorHour(live).angel.name} · Touche pour recevoir le message</div>
                </div>
              </div>
            </button>
          ) : (
            <button className="card" style={{ textAlign: 'left', width: '100%' }} onClick={() => navigate(`/miroirs/${next.hour}`)}>
              <div className="card-label">
                <Icon name="clock" size={15} /> Prochaine heure miroir
              </div>
              <div className="next-mirror" style={{ marginTop: 12 }}>
                <div className="next-time gold">{nm.label}</div>
                <div className="next-info">
                  <div className="next-title">{nm.title}</div>
                  <div className="next-meta">
                    Ange {nm.angel.name} · {countdown(msLeft)}
                  </div>
                </div>
                <Ring progress={1 - msLeft / (61 * 60_000)} label={msLeft < 3_600_000 ? `${Math.ceil(msLeft / 60_000)}′` : `${Math.floor(msLeft / 3_600_000)}h`} />
              </div>
            </button>
          )}

          <VerseCard
            verse={verse}
            label="Verset du jour"
            large
            warm
            extra={
              <button className="btn btn--ghost btn--sm" onClick={() => navigate('/parole')}>
                Plus de Parole <Icon name="chevron" size={16} />
              </button>
            }
          />

          <div className="made-by">
            Créée avec ♥ par <b className="gold">Mylan</b>
          </div>
        </div>
      </div>
    </div>
  );
}
