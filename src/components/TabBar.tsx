import { Icon, type IconName } from './Icon';
import { navigate, tap } from '../lib/ui';

const TABS: { route: string; label: string; icon: IconName }[] = [
  { route: '/', label: 'Accueil', icon: 'home' },
  { route: '/miroirs', label: 'Miroirs', icon: 'mirror' },
  { route: '/parole', label: 'Parole', icon: 'book' },
  { route: '/rappels', label: 'Rappels', icon: 'bell' },
  { route: '/reglages', label: 'Réglages', icon: 'settings' },
];

export function TabBar({ route, alert }: { route: string; alert: boolean }) {
  const active = TABS.slice()
    .reverse()
    .find((t) => (t.route === '/' ? route === '/' : route.startsWith(t.route)))?.route;
  return (
    <nav className="tabbar" aria-label="Navigation principale">
      {TABS.map((t) => (
        <button
          key={t.route}
          className={`tab ${active === t.route ? 'is-active' : ''}`}
          aria-current={active === t.route ? 'page' : undefined}
          onClick={() => {
            tap();
            navigate(t.route);
          }}
        >
          <Icon name={t.icon} size={23} />
          {t.label}
          {alert && t.route === '/reglages' && <span className="dot" aria-label="Un souci à vérifier" />}
        </button>
      ))}
    </nav>
  );
}
