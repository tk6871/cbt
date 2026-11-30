/* Android WebView에서 사용할 CBT 웹 진입점과 화면 설정을 연결한다. */

import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.tk6871.cbt',
  appName: '산업기사 통합 CBT',
  webDir: '.android-web',
  backgroundColor: '#0d1622',
  android: {
    backgroundColor: '#0d1622',
  },
  server: {
    url: 'https://tk6871.github.io/cbt/',
    cleartext: false,
    allowNavigation: ['tk6871.github.io'],
    errorPath: 'index.html',
  },
  plugins: {
    StatusBar: {
      overlaysWebView: true,
      style: 'LIGHT',
      backgroundColor: '#00000000',
    },
  },
};

export default config;
