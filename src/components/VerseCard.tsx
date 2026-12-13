import type { ReactNode } from 'react';
import type { Verse } from '../data/types';
import { Icon } from './Icon';
import { TiltCard } from './ui';
import { toggleFavorite, useSettings } from '../lib/settings';
import { shareVerse, tap, toast } from '../lib/ui';
import { themeName } from '../lib/verses';

export function FavButton({ id }: { id: string }) {
  const { favorites } = useSettings();
  const on = favorites.includes(id);
  return (
    <button
      className={`btn-icon ${on ? 'is-on' : ''}`}
      aria-label={on ? 'Retirer des favoris' : 'Ajouter aux favoris'}
      aria-pressed={on}
      onClick={() => {
        const added = toggleFavorite(id);
        tap(added ? 'success' : 'light');
        if (added) toast('Ajouté à tes favoris ♥');
      }}
    >
      <Icon name="heart" size={20} />
    </button>
  );
}

export function ShareButton({ verse }: { verse: Verse }) {
  return (
    <button className="btn-icon" aria-label="Partager" onClick={() => void shareVerse(verse)}>
      <Icon name="share" size={20} />
    </button>
  );
}

export function VerseCard({
  verse,
  label,
  large,
  extra,
  warm,
}: {
  verse: Verse;
  label: ReactNode;
  large?: boolean;
  extra?: ReactNode;
  warm?: boolean;
}) {
  return (
    <TiltCard className={warm ? 'card--warm' : ''}>
      <div className="card-label">
        <Icon name="sparkle" size={15} /> {label}
      </div>
      <p className={`verse ${large ? 'verse--lg' : ''}`}>{verse.text}</p>
      <div className="ref">
        {verse.ref} {verse.theme && <small>· {themeName(verse.theme)}</small>}
      </div>
      <div className="actions">
        <FavButton id={verse.id} />
        <ShareButton verse={verse} />
        <span className="spacer" />
        {extra}
      </div>
    </TiltCard>
  );
}
