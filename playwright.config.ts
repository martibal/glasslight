import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:5173';
export default defineConfig({
  testDir: './tests/browser',
  timeout: 60000,
  // SwiftShader is CPU-bound; deterministic serial browser verification on CI and local machines.
  workers: 1,
  use: {
    baseURL,
    browserName: 'chromium',
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    launchOptions: { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  },
  webServer: [
    {
      command: 'npm run dev -- --port 5173 --strictPort',
      url: baseURL,
      reuseExistingServer: !process.env.CI,
      timeout: 60000,
    },
    {
      // The real production bundle (needs `npm run build` first; CI and `npm run verify` build before browser tests).
      command: 'npx vite preview --host 127.0.0.1 --port 4173 --strictPort',
      url: 'http://127.0.0.1:4173',
      reuseExistingServer: !process.env.CI,
      timeout: 60000,
    },
  ],
});
