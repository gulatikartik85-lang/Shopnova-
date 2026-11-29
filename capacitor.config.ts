// Capacitor Configuration for ALLBUY Android APK & Google Play Publishing
// Build steps:
//   npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor-community/admob
//   npm run build
//   npx cap add android
//   npx cap sync android
//   npx cap open android

const config = {
  appId: 'com.allbuy.app',
  appName: 'ALLBUY',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    AdMob: {
      initializeForTesting: true,
    },
  },
};

export default config;
