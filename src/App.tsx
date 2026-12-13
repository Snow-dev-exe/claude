import { useEffect, useRef } from 'react';
import { Scene3D, type SceneMode } from './components/Scene3D';
import { TabBar } from './components/TabBar';
import { Toasts, useNow } from './components/ui';
import { MirrorReveal } from './components/MirrorReveal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { useHealth } from './components/Health';
import { Home } from './screens/Home';
import { Mirrors } from './screens/Mirrors';
import { Verses } from './screens/Verses';
import { Reminders } from './screens/Reminders';
import { Settings } from './screens/Settings';
import { Onboarding } from './screens/Onboarding';
import { useSettings } from './lib/settings';
import { currentMirror } from './lib/time';
import { revealStore, useReveal, useRoute } from './lib/ui';
import { readJSON, writeJSON } from './lib/storage';

function parseRoute(route: string) {
  const [, section = '', param = null] = route.split('/');
  return { section, param };
}

export function App() {
  const route = useRoute();
  const s = useSettings();
  const reveal = useReveal();
  const checks = useHealth();
  const now = useNow(1000);
  const lastLive = useRef<string>(readJSON('lastReveal', ''));
  const { section, param } = parseRoute(route);

  // Révélation automatique quand une heure miroir commence et que l'app est ouverte.
  useEffect(() => {
    const live = currentMirror(now);
    if (live == null || !s.liveReveal || !s.onboarded || document.hidden) return;
    const key = `${now.toDateString()}-${live}`;
    if (lastLive.current === key) return;
    lastLive.current = key;
    writeJSON('lastReveal', key);
    revealStore.set({ hour: live, live: true });
  }, [now, s.liveReveal, s.onboarded]);

  // Remonte en haut à chaque changement d'écran principal.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [section]);

  const mode: SceneMode = !s.onboarded ? 'onboarding' : reveal ? 'reveal' : section === '' ? 'home' : 'page';
  const alert = checks.some((c) => c.status === 'error');

  let screen;
  switch (section) {
    case 'miroirs': {
      const h = param != null ? Number(param) : NaN;
      screen = <Mirrors open={Number.isInteger(h) && h >= 0 && h < 24 ? h : null} />;
      break;
    }
    case 'parole':
      screen = <Verses open={param ? decodeURIComponent(param) : null} />;
      break;
    case 'rappels':
      screen = <Reminders />;
      break;
    case 'reglages':
      screen = <Settings sub={param} />;
      break;
    default:
      screen = <Home />;
  }

  return (
    <div className="app">
      <Scene3D mode={mode} enabled={s.scene3d} />
      {s.onboarded ? (
        <>
          <ErrorBoundary key={section}>{screen}</ErrorBoundary>
          <TabBar route={route} alert={alert} />
        </>
      ) : (
        <Onboarding />
      )}
      <MirrorReveal />
      <Toasts />
    </div>
  );
}
