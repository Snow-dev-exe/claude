import { useMemo, useState } from 'react';
import type { Verse } from '../data/types';
import { Icon } from '../components/Icon';
import { PageHead } from '../components/PageHead';
import { Sheet } from '../components/ui';
import { FavButton, ShareButton, VerseCard } from '../components/VerseCard';
import { useSettings } from '../lib/settings';
import { BIBLE_SOURCE, THEMES, VERSES, randomVerse, themeName, verseById, verseOfDay } from '../lib/verses';
import { navigate, tap } from '../lib/ui';

type Filter = 'all' | 'fav' | string;

export function Verses({ open }: { open: string | null }) {
  const s = useSettings();
  const [filter, setFilter] = useState<Filter>('all');
  const [drawn, setDrawn] = useState<Verse | null>(null);
  const [flipped, setFlipped] = useState(false);
  const today = verseOfDay();

  const list = useMemo(() => {
    if (filter === 'fav') return s.favorites.map((id) => verseById(id)).filter((v): v is Verse => !!v);
    if (filter === 'all') return VERSES;
    return VERSES.filter((v) => v.theme === filter);
  }, [filter, s.favorites]);

  const draw = () => {
    tap('medium');
    if (flipped) {
      setFlipped(false);
      window.setTimeout(() => {
        setDrawn(randomVerse(drawn?.id));
        setFlipped(true);
      }, 520);
    } else {
      setDrawn(randomVerse(drawn?.id));
      setFlipped(true);
    }
  };

  const openVerse = open ? verseById(open) : undefined;

  return (
    <div className="screen">
      <PageHead
        eyebrow="La Parole"
        title={
          <>
            Une lampe <span className="gold shimmer">à tes pieds</span>
          </>
        }
        subtitle="« Ta parole est une lampe à mes pieds, et une lumière sur mon sentier. » — Psaume 119:105"
      />

      <div className="grid-2 stagger">
        <VerseCard verse={today} label="Verset du jour" warm />

        <div className={`flip ${flipped ? 'is-flipped' : ''}`}>
          <div className="flip-inner">
            <button className="card flip-face flip-front" onClick={draw} aria-label="Tirer un verset">
              <img src="./icons/emblem.png" alt="" />
              <span className="hint gold">Recevoir une parole</span>
              <small>Touche la carte</small>
            </button>
            <div className="card flip-face flip-back card--warm">
              {drawn && (
                <>
                  <div>
                    <div className="card-label">
                      <Icon name="sparkle" size={15} /> Une parole pour toi
                    </div>
                    <p className="verse" style={{ fontSize: drawn.text.length > 220 ? 19 : undefined }}>
                      {drawn.text}
                    </p>
                  </div>
                  <div>
                    <div className="ref">{drawn.ref}</div>
                    <div className="actions" style={{ marginTop: 12 }}>
                      <FavButton id={drawn.id} />
                      <ShareButton verse={drawn} />
                      <span className="spacer" />
                      <button className="btn btn--sm" onClick={draw}>
                        <Icon name="shuffle" size={17} /> Une autre
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="section-title">
        <span>Par thème</span>
        <span style={{ letterSpacing: '0.04em', textTransform: 'none' }}>{list.length} versets</span>
      </div>
      <div className="scroll-x" role="tablist">
        <button className={`chip ${filter === 'all' ? 'is-on' : ''}`} onClick={() => setFilter('all')}>
          Tous
        </button>
        <button className={`chip ${filter === 'fav' ? 'is-on' : ''}`} onClick={() => setFilter('fav')}>
          <Icon name="heart" size={15} /> Favoris {s.favorites.length > 0 && `(${s.favorites.length})`}
        </button>
        {THEMES.map((t) => (
          <button key={t.id} className={`chip ${filter === t.id ? 'is-on' : ''}`} onClick={() => setFilter(t.id)}>
            {t.name}
          </button>
        ))}
      </div>

      <div className="verse-list grid-2" style={{ marginTop: 14 }}>
        {list.length === 0 && (
          <div className="card">
            <p className="prose" style={{ margin: 0 }}>
              Aucun favori pour l’instant. Touche le ♥ d’un verset pour le garder ici.
            </p>
          </div>
        )}
        {list.map((v) => (
          <div className="card" key={v.id} style={{ margin: 0 }}>
            <p className="verse">{v.text}</p>
            <div className="meta">
              <div className="ref">
                {v.ref} {v.theme && <small>· {themeName(v.theme)}</small>}
              </div>
              <FavButton id={v.id} />
              <ShareButton verse={v} />
            </div>
          </div>
        ))}
      </div>

      <p className="note">Textes : {BIBLE_SOURCE}. Chaque verset est reproduit mot pour mot.</p>

      {openVerse && (
        <Sheet onClose={() => navigate('/parole')} label={openVerse.ref}>
          <div className="eyebrow">Ta parole</div>
          <p className="verse verse--lg" style={{ marginTop: 18 }}>
            {openVerse.text}
          </p>
          <div className="ref">{openVerse.ref}</div>
          <div className="actions">
            <FavButton id={openVerse.id} />
            <ShareButton verse={openVerse} />
          </div>
        </Sheet>
      )}
    </div>
  );
}
