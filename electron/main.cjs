/**
 * Kairos — version ordinateur (Windows, macOS, Linux).
 * Créée par Mylan.
 *
 * Le processus principal garde la liste des rappels et affiche lui-même les notifications :
 * elles arrivent même quand la fenêtre est fermée (Kairos reste dans la barre des tâches / la barre des menus)
 * et reprennent toutes seules après un redémarrage (lancement automatique à l'ouverture de session).
 */
'use strict';

const { app, BrowserWindow, Menu, Notification, Tray, ipcMain, nativeImage, powerMonitor, session, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const APP_ID = 'fr.mylan.kairos';
const DEV_URL = process.env.KAIROS_DEV_URL || '';
// Images lues aussi par le système (notifications Windows) : rangées hors de l'archive app.asar.
const ASSETS = path.join(__dirname, 'assets').replace(`app.asar${path.sep}`, `app.asar.unpacked${path.sep}`);
/** Une notification manquée de plus de 10 minutes (ordinateur en veille) n'est plus affichée. */
const STALE_MS = 10 * 60 * 1000;
/** Le minuteur se recale au moins toutes les 30 s (veille, changement d'heure…). */
const MAX_WAIT_MS = 30 * 1000;

let win = null;
let tray = null;
let quitting = false;

// ---------------------------------------------------------------------------
// Fichiers de l'application (dossier utilisateur)
// ---------------------------------------------------------------------------
const dataDir = () => app.getPath('userData');
const file = (name) => path.join(dataDir(), name);

function readJson(name, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file(name), 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJson(name, value) {
  try {
    fs.mkdirSync(dataDir(), { recursive: true });
    const tmp = file(`${name}.tmp`);
    fs.writeFileSync(tmp, JSON.stringify(value));
    fs.renameSync(tmp, file(name));
  } catch (e) {
    logError(`Écriture de ${name} impossible : ${e && e.message}`);
  }
}

// ---------------------------------------------------------------------------
// Journal des soucis : écrit sur le disque et transmis à l'interface (Réglages › Diagnostic)
// ---------------------------------------------------------------------------
const recentErrors = [];

function logError(message) {
  const line = `[${new Date().toISOString()}] ${message}`;
  recentErrors.push(line);
  if (recentErrors.length > 20) recentErrors.shift();
  try {
    fs.mkdirSync(dataDir(), { recursive: true });
    const logFile = file('kairos.log');
    if (fs.existsSync(logFile) && fs.statSync(logFile).size > 512 * 1024) fs.renameSync(logFile, file('kairos.old.log'));
    fs.appendFileSync(logFile, `${line}\n`);
  } catch {
    /* le journal ne doit jamais faire planter l'app */
  }
  if (win && !win.isDestroyed()) win.webContents.send('kairos:main-error', message);
}

process.on('uncaughtException', (e) => logError(`Erreur interne : ${(e && e.stack) || e}`));
process.on('unhandledRejection', (e) => logError(`Promesse rejetée : ${(e && e.stack) || e}`));

// ---------------------------------------------------------------------------
// Planificateur de notifications
// ---------------------------------------------------------------------------
let plan = [];
/** File d'attente triée : { item, fireAt } */
let queue = [];
let timer = null;
/** Références gardées pour que les notifications restent cliquables. */
const live = new Set();

function validItem(it) {
  if (!it || typeof it !== 'object') return false;
  if (!Number.isFinite(it.id) || typeof it.title !== 'string' || typeof it.body !== 'string') return false;
  if (typeof it.route !== 'string' || !it.route.startsWith('/')) return false;
  if (typeof it.at === 'number') return Number.isFinite(it.at);
  const d = it.daily;
  return !!d && Number.isInteger(d.hour) && Number.isInteger(d.minute) && d.hour >= 0 && d.hour < 24 && d.minute >= 0 && d.minute < 60;
}

/** Prochaine occurrence strictement après `after` (null si aucune). */
function nextOccurrence(item, after) {
  if (typeof item.at === 'number') return item.at > after ? item.at : null;
  const base = new Date(after);
  for (let i = 0; i < 3; i++) {
    const c = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i, item.daily.hour, item.daily.minute, 0, 0);
    // Heure inexistante (passage à l'heure d'été) : on saute ce jour-là.
    if (c.getHours() !== item.daily.hour || c.getMinutes() !== item.daily.minute) continue;
    if (c.getTime() > after) return c.getTime();
  }
  return null;
}

function insert(entry) {
  let i = queue.length;
  while (i > 0 && queue[i - 1].fireAt > entry.fireAt) i--;
  queue.splice(i, 0, entry);
}

function rebuildQueue() {
  const now = Date.now();
  queue = [];
  for (const item of plan) {
    const fireAt = nextOccurrence(item, now);
    if (fireAt != null) insert({ item, fireAt });
  }
  arm();
}

function arm() {
  clearTimeout(timer);
  timer = null;
  if (queue.length) {
    const wait = Math.max(0, Math.min(queue[0].fireAt - Date.now(), MAX_WAIT_MS));
    timer = setTimeout(tick, wait);
  }
  updateTrayMenu();
}

function tick() {
  const now = Date.now();
  while (queue.length && queue[0].fireAt <= now + 300) {
    const { item, fireAt } = queue.shift();
    if (now - fireAt <= STALE_MS) showNotification(item);
    const next = nextOccurrence(item, Math.max(fireAt, now - STALE_MS) + 1000);
    if (next != null) insert({ item, fireAt: next });
  }
  arm();
}

function showNotification(item) {
  if (!Notification.isSupported()) {
    logError('Les notifications ne sont pas prises en charge par ce système.');
    return false;
  }
  try {
    // Le son Kairos (cloche, harpe) est joué par l'interface ; sinon, le son du système.
    const kairosSound = item.sound === true && (item.channel === 'mirror' || item.channel === 'verse');
    const n = new Notification({
      title: item.title,
      body: item.body,
      icon: path.join(ASSETS, 'notification.png'),
      silent: kairosSound || item.sound === false,
    });
    live.add(n);
    const release = () => setTimeout(() => live.delete(n), 60 * 60 * 1000);
    n.on('click', () => {
      showWindow();
      if (win && !win.isDestroyed()) win.webContents.send('kairos:navigate', item.route);
      live.delete(n);
    });
    n.on('close', release);
    n.on('failed', (_e, error) => {
      logError(`Une notification n'a pas pu s'afficher : ${error}`);
      live.delete(n);
    });
    n.show();
    if (kairosSound && win && !win.isDestroyed()) win.webContents.send('kairos:sound', item.channel);
    release();
    return true;
  } catch (e) {
    logError(`Notification impossible : ${e && e.message}`);
    return false;
  }
}

function setPlan(items) {
  if (!Array.isArray(items)) throw new Error('Liste de rappels invalide.');
  const clean = items.filter(validItem).slice(0, 1500);
  if (clean.length !== items.length) logError(`${items.length - clean.length} rappel(s) ignoré(s) car invalides.`);
  plan = clean;
  writeJson('plan.json', plan);
  rebuildQueue();
  return queue.length;
}

// ---------------------------------------------------------------------------
// Lancement automatique à l'ouverture de session
// ---------------------------------------------------------------------------
function linuxAutostartFile() {
  return path.join(app.getPath('home'), '.config', 'autostart', 'kairos.desktop');
}

const LOGIN_ARGS = ['--hidden'];

function getAutoLaunch() {
  if (process.platform === 'linux') return fs.existsSync(linuxAutostartFile());
  return app.getLoginItemSettings(process.platform === 'win32' ? { args: LOGIN_ARGS } : undefined).openAtLogin;
}

function setAutoLaunch(enabled) {
  try {
    if (process.platform === 'linux') {
      const target = linuxAutostartFile();
      if (enabled) {
        const exec = process.env.APPIMAGE || process.execPath;
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.writeFileSync(
          target,
          `[Desktop Entry]\nType=Application\nName=Kairos\nComment=Versets et heures miroirs\nExec="${exec}" --hidden\nX-GNOME-Autostart-enabled=true\n`,
        );
      } else if (fs.existsSync(target)) {
        fs.unlinkSync(target);
      }
    } else {
      app.setLoginItemSettings({ openAtLogin: enabled, args: LOGIN_ARGS });
    }
  } catch (e) {
    logError(`Lancement automatique : ${e && e.message}`);
  }
  updateTrayMenu();
  return getAutoLaunch();
}

// ---------------------------------------------------------------------------
// Fenêtre et icône de la barre des tâches
// ---------------------------------------------------------------------------
function showWindow() {
  if (!win || win.isDestroyed()) createWindow(true);
  else {
    if (win.isMinimized()) win.restore();
    win.show();
    win.focus();
  }
}

function createWindow(show) {
  win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 380,
    minHeight: 620,
    show: false,
    title: 'Kairos',
    backgroundColor: '#1a0907',
    icon: path.join(ASSETS, 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      // Les rappels et l'heure miroir en direct continuent même fenêtre cachée.
      backgroundThrottling: false,
      // Le son des rappels peut être joué sans clic préalable.
      autoplayPolicy: 'no-user-gesture-required',
      additionalArguments: [`--kairos-version=${app.getVersion()}`],
    },
  });

  if (DEV_URL) win.loadURL(DEV_URL);
  else win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));

  win.once('ready-to-show', () => {
    if (show) {
      win.show();
      win.focus();
    }
  });

  // Arrêt ou redémarrage de Windows : on laisse la fenêtre se fermer.
  win.on('session-end', () => {
    quitting = true;
  });
  win.on('close', (e) => {
    if (quitting) return;
    e.preventDefault();
    win.hide();
    const state = readJson('state.json', {});
    if (!state.hintShown) {
      writeJson('state.json', { ...state, hintShown: true });
      showNotification({
        title: 'Kairos veille sur tes rappels ✦',
        body:
          process.platform === 'darwin'
            ? 'La fenêtre est fermée, mais tes rappels arriveront. Pour quitter : Kairos › Quitter.'
            : 'La fenêtre est fermée, mais tes rappels arriveront. Kairos reste près de l’horloge, en bas de l’écran.',
        route: '/',
      });
    }
  });

  // Liens externes : dans le navigateur, jamais dans la fenêtre de l'app.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//.test(url)) void shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (DEV_URL && url.startsWith(DEV_URL)) return;
    if (!url.startsWith('file://')) {
      e.preventDefault();
      if (/^https:\/\//.test(url)) void shell.openExternal(url);
    }
  });

  win.webContents.on('render-process-gone', (_e, details) => {
    logError(`L'affichage s'est arrêté (${details.reason}).`);
    if (details.reason !== 'clean-exit' && !quitting) setTimeout(() => win && !win.isDestroyed() && win.reload(), 1500);
  });
  win.webContents.on('did-fail-load', (_e, code, description) => {
    if (code !== -3) logError(`Chargement de l'interface impossible : ${description} (${code}).`);
  });
}

function trayImage() {
  if (process.platform === 'darwin') {
    const img = nativeImage.createFromPath(path.join(ASSETS, 'trayTemplate.png'));
    img.setTemplateImage(true);
    return img;
  }
  return nativeImage.createFromPath(path.join(ASSETS, 'tray.png'));
}

function formatNext(ts) {
  const d = new Date(ts);
  const time = `${String(d.getHours()).padStart(2, '0')}h${String(d.getMinutes()).padStart(2, '0')}`;
  const today = new Date();
  if (d.toDateString() === today.toDateString()) return `aujourd’hui à ${time}`;
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  if (d.toDateString() === tomorrow.toDateString()) return `demain à ${time}`;
  return `${d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} à ${time}`;
}

function updateTrayMenu() {
  if (!tray || tray.isDestroyed()) return;
  const next = queue[0];
  tray.setToolTip(next ? `Kairos — prochain rappel ${formatNext(next.fireAt)}` : 'Kairos');
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: 'Ouvrir Kairos', click: showWindow },
      { label: next ? `Prochain rappel : ${formatNext(next.fireAt)}` : 'Aucun rappel planifié', enabled: false },
      { type: 'separator' },
      { label: 'Lancer à l’ouverture de session', type: 'checkbox', checked: getAutoLaunch(), click: (mi) => setAutoLaunch(mi.checked) },
      { type: 'separator' },
      {
        label: 'Quitter Kairos',
        click: () => {
          quitting = true;
          app.quit();
        },
      },
    ]),
  );
}

function createTray() {
  try {
    tray = new Tray(trayImage());
    tray.on('click', showWindow);
    updateTrayMenu();
  } catch (e) {
    logError(`Icône de la barre des tâches indisponible : ${e && e.message}`);
  }
}

// ---------------------------------------------------------------------------
// Échanges avec l'interface
// ---------------------------------------------------------------------------
function registerIpc() {
  ipcMain.handle('kairos:schedule', (_e, items) => {
    try {
      return { ok: true, count: setPlan(items) };
    } catch (e) {
      logError(`Planification : ${e && e.message}`);
      return { ok: false, count: queue.length, error: (e && e.message) || 'Erreur inconnue' };
    }
  });
  ipcMain.handle('kairos:status', () => ({
    notifications: Notification.isSupported(),
    scheduled: queue.length,
    nextAt: queue.length ? queue[0].fireAt : null,
    autoLaunch: getAutoLaunch(),
    errors: recentErrors.slice(-10),
  }));
  ipcMain.handle('kairos:test', (_e, payload) => {
    const ok = showNotification({
      title: String((payload && payload.title) || 'Kairos'),
      body: String((payload && payload.body) || ''),
      route: typeof (payload && payload.route) === 'string' && payload.route.startsWith('/') ? payload.route : '/',
      channel: 'mirror',
      sound: !!(payload && payload.sound),
    });
    return ok ? { ok: true } : { ok: false, error: 'La notification n’a pas pu s’afficher. Vérifie les réglages de notifications de l’ordinateur.' };
  });
  ipcMain.handle('kairos:set-auto-launch', (_e, enabled) => setAutoLaunch(!!enabled));
  ipcMain.handle('kairos:open-external', (_e, url) => {
    if (typeof url === 'string' && /^https:\/\//.test(url)) return shell.openExternal(url);
    return undefined;
  });
}

// ---------------------------------------------------------------------------
// Démarrage
// ---------------------------------------------------------------------------
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  if (process.platform === 'win32') app.setAppUserModelId(APP_ID);

  app.on('second-instance', () => showWindow());
  app.on('before-quit', () => {
    quitting = true;
  });
  app.on('activate', () => showWindow());
  // Kairos reste actif sans fenêtre : les rappels continuent.
  app.on('window-all-closed', () => {});

  app.whenReady().then(() => {
    if (process.platform !== 'darwin') Menu.setApplicationMenu(null);
    // Aucune connexion extérieure : sans cela, Electron télécharge des dictionnaires d'orthographe chez Google.
    session.defaultSession.setSpellCheckerEnabled(false);
    session.defaultSession.setSpellCheckerLanguages([]);
    registerIpc();

    // Rappels repris immédiatement, avant même l'ouverture de l'interface.
    plan = readJson('plan.json', []).filter(validItem);
    rebuildQueue();

    // Premier lancement : démarrage automatique activé pour que les rappels survivent au redémarrage.
    const state = readJson('state.json', {});
    if (!state.autoLaunchSet) {
      setAutoLaunch(true);
      writeJson('state.json', { ...readJson('state.json', {}), autoLaunchSet: true });
    }

    const openedAtLogin =
      process.argv.includes('--hidden') || (process.platform === 'darwin' && app.getLoginItemSettings().wasOpenedAtLogin);
    createTray();
    createWindow(!openedAtLogin);

    // Sortie de veille / changement d'heure : on recale la file sans rejouer les rappels trop anciens.
    powerMonitor.on('resume', () => {
      tick();
      rebuildQueue();
    });
    powerMonitor.on('unlock-screen', () => tick());
    powerMonitor.on('shutdown', () => {
      quitting = true;
      app.quit();
    });
    setInterval(rebuildQueue, 60 * 60 * 1000);
  });
}
