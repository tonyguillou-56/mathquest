import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'fr.mathquest.cinquieme',
  appName: 'MathQuest 5ème',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#f8fafc',
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      backgroundColor: '#4f46e5',
      showSpinner: false,
    },
  },
};

export default config;
