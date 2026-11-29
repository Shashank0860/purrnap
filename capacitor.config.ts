/// <reference types="@capacitor/app" />
/// <reference types="@capacitor/local-notifications" />
/// <reference types="@capacitor/splash-screen" />
import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.purrnap.app',
  appName: 'Purrnap',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    App: {
      disableBackButtonHandler: false,
    },
    SystemBars: {
      insetsHandling: 'css',
      initialViewportFitValueHint: 'cover',
      style: 'DEFAULT',
      hidden: false,
      animation: 'NONE',
    },
    SplashScreen: {
      launchShowDuration: 300,
      launchAutoHide: true,
      showSpinner: false,
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_purrnap',
      iconColor: '#FFA94D',
    },
  },
}

export default config
