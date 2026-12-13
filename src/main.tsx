import { createRoot } from 'react-dom/client';
import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource/cormorant-garamond/latin-600.css';
import '@fontsource/cormorant-garamond/latin-500-italic.css';
import '@fontsource-variable/manrope/wght.css';
import './styles/app.css';
import { App } from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { initStorage, storageSelfTest } from './lib/storage';
import { loadSettings, settingsStore } from './lib/settings';
import { installGlobalErrorHandlers, loadErrors, onNewError, reportError } from './lib/errors';
import { ensureScheduled, initNotifications, refreshStatus } from './lib/notify';
import { healthEnv } from './lib/health';
import { isEmbedded, isNative, platform } from './lib/platform';
import { navigate, toast } from './lib/ui';

async function boot() {
  installGlobalErrorHandlers();
  await initStorage();
  loadSettings();
  loadErrors();

  // Tout nouveau souci est signalé à l'écran, avec un accès direct au diagnostic.
  onNewError((e) => {
    if (e.severity !== 'error') return;
    toast(`Un souci est survenu : ${e.where}`, 'error', { label: 'Voir', run: () => navigate('/reglages/diagnostic') });
  });

  createRoot(document.getElementById('root')!).render(
    <ErrorBoundary>
      <App />
    </ErrorBoundary>,
  );
  hideBoot();

  healthEnv.storage = await storageSelfTest();
  await initNotifications((route) => navigate(route));
  if (settingsStore.get().onboarded) await ensureScheduled();

  // Les réglages changent → nouvelle planification (après une courte pause).
  let timer: number | undefined;
  let prev = settingsStore.get();
  settingsStore.subscribe(() => {
    const cur = settingsStore.get();
    const relevant =
      cur.onboarded &&
      (cur.mirrorEnabled !== prev.mirrorEnabled ||
        cur.mirrorHours !== prev.mirrorHours ||
        cur.versesEnabled !== prev.versesEnabled ||
        cur.verseTimes !== prev.verseTimes ||
        cur.verseThemes !== prev.verseThemes);
    prev = cur;
    if (!relevant) return;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      void ensureScheduled().then(() => toast('Rappels mis à jour ✓'));
    }, 900);
  });

  // Retour au premier plan : on vérifie et on prolonge la planification.
  const onResume = () => {
    void refreshStatus().then(() => {
      if (settingsStore.get().onboarded) return ensureScheduled();
    });
  };
  document.addEventListener('visibilitychange', () => !document.hidden && onResume());
  if (isNative()) {
    const { App: CapApp } = await import('@capacitor/app');
    await CapApp.addListener('resume', onResume);
    const { SplashScreen } = await import('@capacitor/splash-screen');
    await SplashScreen.hide().catch(() => {});
    if (platform() === 'ios' || platform() === 'android') {
      const { StatusBar, Style } = await import('@capacitor/status-bar');
      await StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
    }
  } else if (platform() === 'web' && !isEmbedded() && 'serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch((e) => reportError(e, 'Mode hors ligne', 'warning'));
  }

  // Replanification quotidienne pour les appareils qui restent ouverts (PC).
  window.setInterval(() => {
    if (settingsStore.get().onboarded) void ensureScheduled();
  }, 3 * 3600_000);
}

function hideBoot() {
  const el = document.getElementById('boot');
  if (!el) return;
  window.setTimeout(() => {
    el.classList.add('gone');
    window.setTimeout(() => el.remove(), 900);
  }, 650);
}

boot().catch((e) => {
  reportError(e, 'Démarrage');
  hideBoot();
});
