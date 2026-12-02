import {defineConfig} from '@playwright/test';

// RQ-X01 browser tests run against the built playtest bundle (`npm run build:rq` first).
const baseURL = 'http://127.0.0.1:4175';
export default defineConfig({
  testDir: './tests/browser-rq',
  timeout: 120000,
  workers: 1,
  use: {
    baseURL, browserName: 'chromium', viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true,
    launchOptions: {args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']},
  },
  webServer: {command: 'npx vite preview --mode rqx01 --outDir dist-rq --host 127.0.0.1 --port 4175 --strictPort', url: baseURL, reuseExistingServer: !process.env.CI, timeout: 60000},
});
