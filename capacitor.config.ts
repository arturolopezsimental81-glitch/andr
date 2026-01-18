import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.lovable.e0932360e8ad4490a5c36636eb6084f6',
  appName: 'Bodestat',
  webDir: 'dist',
  bundledWebRuntime: false,
  server: {
    // For development: connects to Lovable preview for hot-reload
    // Comment out for production builds
    url: 'https://e0932360-e8ad-4490-a5c3-6636eb6084f6.lovableproject.com?forceHideBadge=true',
    cleartext: true
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_icon',
      iconColor: '#22C55E',
      sound: 'default'
    },
    SplashScreen: {
      launchShowDuration: 2000,
      backgroundColor: '#0A0A0A',
      showSpinner: false
    }
  }
};

export default config;
