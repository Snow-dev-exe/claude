import { readJSON, writeJSON } from './storage';
import { createStore, useStore } from './store';
import { APP_VERSION, platform } from './platform';

export interface ErrorEntry {
  id: string;
  time: number;
  message: string;
  where: string;
  stack?: string;
  severity: 'error' | 'warning';
}

const MAX = 60;
export const errorStore = createStore<ErrorEntry[]>([]);
export const useErrors = () => useStore(errorStore);

type Listener = (e: ErrorEntry) => void;
const listeners = new Set<Listener>();
/** Écoute des nouveaux soucis (pour afficher une alerte à l'écran). */
export function onNewError(l: Listener) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function loadErrors(): void {
  errorStore.set(readJSON<ErrorEntry[]>('errors', []));
}

let lastKey = '';
let lastAt = 0;

function describe(err: unknown): { message: string; stack?: string } {
  if (err instanceof Error) return { message: err.message || err.name, stack: err.stack };
  if (typeof err === 'string') return { message: err };
  try {
    return { message: JSON.stringify(err) };
  } catch {
    return { message: String(err) };
  }
}

/**
 * Enregistre un souci dans le journal et prévient l'interface.
 * `where` décrit l'endroit (ex. « Notifications · planification »).
 */
export function reportError(err: unknown, where: string, severity: ErrorEntry['severity'] = 'error'): ErrorEntry {
  const { message, stack } = describe(err);
  const entry: ErrorEntry = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    time: Date.now(),
    message,
    where,
    stack: stack?.split('\n').slice(0, 8).join('\n'),
    severity,
  };
  const key = `${where}|${message}`;
  const now = Date.now();
  const duplicate = key === lastKey && now - lastAt < 10_000;
  lastKey = key;
  lastAt = now;
  if (!duplicate) {
    const next = [entry, ...errorStore.get()].slice(0, MAX);
    errorStore.set(next);
    writeJSON('errors', next);
    listeners.forEach((l) => l(entry));
  }
  console[severity === 'error' ? 'error' : 'warn'](`[Kairos] ${where}:`, err);
  return entry;
}

export function clearErrors(): void {
  errorStore.set([]);
  writeJSON('errors', []);
}

export function installGlobalErrorHandlers(): void {
  window.addEventListener('error', (ev) => {
    // Erreurs de chargement de ressources (image, police…) : simple avertissement.
    if (!(ev.error instanceof Error) && ev.target && ev.target !== window) {
      reportError(`Ressource introuvable : ${(ev.target as HTMLElement).outerHTML?.slice(0, 120)}`, 'Chargement', 'warning');
      return;
    }
    reportError(ev.error ?? ev.message, 'Application');
  }, true);
  window.addEventListener('unhandledrejection', (ev) => {
    reportError(ev.reason, 'Application · tâche asynchrone');
  });
}

export function buildReport(extra: Record<string, string> = {}): string {
  const lines = [
    `Rapport Kairos — ${new Date().toLocaleString('fr-FR')}`,
    `Version ${APP_VERSION} · ${platform()} · ${navigator.userAgent}`,
    ...Object.entries(extra).map(([k, v]) => `${k} : ${v}`),
    '',
    ...errorStore.get().map(
      (e) =>
        `[${new Date(e.time).toLocaleString('fr-FR')}] ${e.severity === 'error' ? 'ERREUR' : 'Avertissement'} · ${e.where}\n  ${e.message}${e.stack ? `\n  ${e.stack.replace(/\n/g, '\n  ')}` : ''}`,
    ),
  ];
  return lines.join('\n');
}
