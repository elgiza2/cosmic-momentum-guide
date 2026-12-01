import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'si.ceyo.app',
  appName: 'Ceyo',
  webDir: 'native-shell',
  // Isolated trials and Play-compatible test builds use the current published host.
  server: { url: process.env['CEYO_ANDROID_TRY'] === '1' || process.env['CEYO_ANDROID_PLAY_TEST'] === '1' ? 'https://cosmic-momentum-guide.lovable.app' : 'https://app.ceyo.si', cleartext: false },
  android: { allowMixedContent: false, backgroundColor: '#000000' },
};
export default config;
