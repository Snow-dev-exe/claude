import { useEffect } from 'react';
import { mirrorHour } from '../data/mirror-hours';
import { Icon } from './Icon';
import { revealStore, navigate, tap, useReveal } from '../lib/ui';
import { EmblemAnchor, sceneApi } from './Scene3D';
import { FavButton, ShareButton } from './VerseCard';
import { playSound } from '../lib/sound';
import { settingsStore } from '../lib/settings';

/** Révélation plein écran quand une heure miroir arrive pendant que Kairos est ouvert. */
export function MirrorReveal() {
  const reveal = useReveal();

  useEffect(() => {
    if (!reveal) return;
    tap('success');
    // La cloche sonne, sauf si la notification de cette heure vient déjà de la faire sonner.
    const s = settingsStore.get();
    const notified = reveal.live && s.mirrorEnabled && s.mirrorHours.includes(reveal.hour);
    if (!notified) playSound('mirror');
    const t = window.setTimeout(() => sceneApi.celebrate(), 150);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && revealStore.set(null);
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [reveal]);

  if (!reveal) return null;
  const m = mirrorHour(reveal.hour);
  const close = () => revealStore.set(null);

  return (
    <>
    <div className="reveal-bg" aria-hidden="true" />
    <div className="reveal" role="dialog" aria-modal="true" aria-label={`Heure miroir ${m.spoken}`}>
      <div className="reveal-space">
        <EmblemAnchor kind="reveal" />
      </div>
      <div className="reveal-kicker">{reveal.live ? 'C’est l’heure miroir' : 'Heure miroir'}</div>
      <div className="reveal-time gold shimmer">{m.label}</div>
      <div className="reveal-body">
        <div className="detail-title">{m.title}</div>
        <div className="chips" style={{ justifyContent: 'center', marginTop: 10 }}>
          <span className="chip chip--static">Ange {m.angel.name}</span>
          {m.secondAngel && <span className="chip chip--static">et {m.secondAngel.name}</span>}
        </div>
        <div className="card card--warm">
          <div className="card-label">
            <Icon name="sparkle" size={15} /> Verset miroir
          </div>
          <p className="verse">{m.verse.text}</p>
          <div className="ref">{m.verse.ref}</div>
          <p className="prose">{m.message}</p>
          <div className="actions">
            <FavButton id={m.verse.id} />
            <ShareButton verse={m.verse} />
            <span className="spacer" />
            <button
              className="btn btn--ghost btn--sm"
              onClick={() => {
                close();
                navigate(`/miroirs/${m.hour}`);
              }}
            >
              Tout lire
            </button>
          </div>
        </div>
        <button className="btn btn--block" style={{ marginTop: 18 }} onClick={close}>
          Amen ✦
        </button>
      </div>
    </div>
    </>
  );
}
