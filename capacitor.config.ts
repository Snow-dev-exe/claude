import type { CapacitorConfig } from '@capacitor/cli';

/** Kairos sur iPhone et Android (Capacitor). Créée par Mylan. */
const config: CapacitorConfig = {
  appId: 'fr.mylan.kairos',
  appName: 'Kairos',
  webDir: 'dist',
  backgroundColor: '#1a0907',
  android: {
    backgroundColor: '#1a0907',
  },
  ios: {
    backgroundColor: '#1a0907',
    contentInset: 'never',
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_kairos',
      iconColor: '#E8A33D',
      // Application ouverte : la notification s'affiche quand même (bannière + son).
      presentationOptions: ['badge', 'sound', 'banner', 'list'],
    },
    SplashScreen: {
      launchShowDuration: 1200,
      launchAutoHide: false,
      backgroundColor: '#1a0907',
      showSpinner: false,
      androidScaleType: 'CENTER_CROP',
      splashFullScreen: true,
      splashImmersive: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#1a0907',
      overlaysWebView: true,
    },
  },
};

export default config;
