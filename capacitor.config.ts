import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'si.ceyo.app',
  appName: 'Ceyo',
  webDir: 'native-shell',
  // Test builds (CEYO_ANDROID_TRY=1) load the published Lovable app; store builds stay on the production host.
  server: { url: process.env.CEYO_ANDROID_TRY === '1' ? 'https://starlight-momentum-compass.lovable.app' : 'https://app.ceyo.si', cleartext: false },
  android: { allowMixedContent: false, backgroundColor: '#000000' },
};
export default config;
