import { Capacitor } from '@capacitor/core';

export type PlatformKind = 'ios' | 'android' | 'desktop' | 'web';

export interface DesktopBridge {
  version: string;
  platform: string;
  schedule(plan: unknown): Promise<{ ok: boolean; count: number; error?: string }>;
  status(): Promise<{ notifications?: boolean; scheduled: number; nextAt: number | null; autoLaunch: boolean; errors: string[] }>;
  test(payload: { title: string; body: string; route: string; sound?: boolean }): Promise<{ ok: boolean; error?: string }>;
  setAutoLaunch(enabled: boolean): Promise<boolean>;
  onNavigate(cb: (route: string) => void): void;
  onMainError(cb: (message: string) => void): void;
  onSound?(cb: (kind: 'mirror' | 'verse') => void): void;
  openExternal(url: string): Promise<void>;
}

declare global {
  interface Window {
    kairosDesktop?: DesktopBridge;
  }
}

export function platform(): PlatformKind {
  if (Capacitor.isNativePlatform()) {
    return Capacitor.getPlatform() === 'ios' ? 'ios' : 'android';
  }
  if (typeof window !== 'undefined' && window.kairosDesktop) return 'desktop';
  return 'web';
}

export const isNative = () => Capacitor.isNativePlatform();

/** Page affichée dans un cadre (aperçu intégré) : les navigateurs y bloquent notifications et mode hors ligne. */
export function isEmbedded(): boolean {
  try {
    return typeof window !== 'undefined' && window.self !== window.top;
  } catch {
    return true;
  }
}

/** Où réactiver les notifications quand elles ont été refusées, selon l'appareil. */
export function unblockHelp(p: PlatformKind = platform()): string {
  switch (p) {
    case 'ios':
      return 'Active-les dans Réglages › Notifications › Kairos (Autoriser les notifications).';
    case 'android':
      return 'Active-les dans Paramètres › Applications › Kairos › Notifications.';
    case 'desktop': {
      const os = typeof window !== 'undefined' ? window.kairosDesktop?.platform : '';
      if (os === 'darwin') return 'Active-les dans Réglages Système › Notifications › Kairos.';
      if (os === 'win32') return 'Active-les dans Paramètres Windows › Système › Notifications › Kairos.';
      return 'Active-les dans les réglages de notifications de ton ordinateur.';
    }
    default:
      return 'Autorise-les pour ce site : clique sur l’icône à gauche de l’adresse, puis Notifications › Autoriser.';
  }
}

export function platformLabel(p: PlatformKind = platform()): string {
  return { ios: 'iPhone', android: 'Android', desktop: 'Ordinateur', web: 'Navigateur' }[p];
}

export const APP_VERSION = __APP_VERSION__;
export const BUILD_DATE = __BUILD_DATE__;
