import { readFileSync } from 'node:fs';
import type { CapacitorConfig } from '@capacitor/cli';

const app = JSON.parse(readFileSync(new URL('./app.config.json', import.meta.url), 'utf8')) as { appId: string; appName: string };

const config: CapacitorConfig = {
  appId: app.appId,
  appName: app.appName,
  webDir: 'dist',
  android: {
    // The game is fully offline. Mixed content and remote debugging stay off in release builds.
    allowMixedContent: false,
    webContentsDebuggingEnabled: false,
    backgroundColor: '#070b16',
  },
  plugins: {
    // src/native/shell.ts hides the splash once the game has booted. 20 s is only a safety net.
    SplashScreen: { launchShowDuration: 20000, launchAutoHide: true, backgroundColor: '#070b16', showSpinner: false },
    // Light system bar icons on the dark game. The page draws behind the bars and uses env(safe-area-inset-*).
    SystemBars: { style: 'DARK' },
  },
};

export default config;
