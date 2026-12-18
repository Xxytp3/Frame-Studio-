import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.omphavisuals.framestudio',
  appName: 'Frame Studio',
  webDir: 'dist',
  backgroundColor: '#0B0B0D',
  android: {
    backgroundColor: '#0B0B0D',
    allowMixedContent: false,
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
