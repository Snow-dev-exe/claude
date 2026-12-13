import { Component, type ReactNode } from 'react';
import { buildReport, reportError } from '../lib/errors';
import { copyText } from '../lib/ui';

interface State {
  error: Error | null;
  copied: boolean;
}

/** Si un écran plante, Kairos l'explique au lieu d'afficher une page blanche. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null, copied: false };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  componentDidCatch(error: Error, info: { componentStack?: string | null }) {
    const e = new Error(error.message);
    e.stack = `${error.stack ?? ''}\n${info.componentStack ?? ''}`;
    reportError(e, 'Affichage d’un écran');
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="crash">
        <div className="card card--warm">
          <div className="card-label">Un souci est survenu</div>
          <h2 style={{ fontFamily: 'var(--serif)', fontSize: 30, margin: '10px 0 6px' }}>Désolé, cet écran a rencontré un problème.</h2>
          <p className="prose">
            Le souci a été enregistré dans le journal de diagnostic. Tu peux recharger l’application ; si cela se reproduit,
            copie le rapport ci-dessous pour Mylan.
          </p>
          <pre>{this.state.error.message}</pre>
          <div className="actions">
            <button className="btn" onClick={() => location.reload()}>
              Recharger
            </button>
            <button
              className="btn btn--ghost"
              onClick={async () => {
                await copyText(buildReport());
                this.setState({ copied: true });
              }}
            >
              {this.state.copied ? 'Rapport copié ✓' : 'Copier le rapport'}
            </button>
            <button
              className="btn btn--ghost"
              onClick={() => {
                this.setState({ error: null });
                location.hash = '/';
              }}
            >
              Accueil
            </button>
          </div>
        </div>
      </div>
    );
  }
}
