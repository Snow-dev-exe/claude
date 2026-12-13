import type { ReactNode } from 'react';
import { EmblemAnchor } from './Scene3D';
import { Icon } from './Icon';
import { navigate } from '../lib/ui';

/** En-tête de page : surtitre, titre, emblème 3D à droite, sous-titre en dessous. */
export function PageHead({
  eyebrow,
  title,
  subtitle,
  back,
}: {
  eyebrow: string;
  title: ReactNode;
  subtitle?: ReactNode;
  back?: { label: string; to: string };
}) {
  return (
    <header className="page-head">
      {back && (
        <button className="btn btn--ghost btn--sm page-back" onClick={() => navigate(back.to)}>
          <Icon name="back" size={16} /> {back.label}
        </button>
      )}
      <div className="page-head-text">
        <div className="eyebrow">{eyebrow}</div>
        <h1 className="title">{title}</h1>
      </div>
      <EmblemAnchor kind="page" />
      {subtitle && <p className="subtitle">{subtitle}</p>}
    </header>
  );
}
