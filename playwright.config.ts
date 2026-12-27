import { defineConfig, devices } from '@playwright/test';

// Smoke tests run against the production build (npm run build first).
// Set PW_CHANNEL=chrome to use an installed Chrome instead of Playwright's Chromium.
export default defineConfig({
  testDir: 'tests/browser',
  timeout: 120_000,
  retries: process.env.CI ? 1 : 0,
  // A CI runner has two cores and no GPU: two tests at once drawing in software starve each other
  // (a reload in the Atelier test once took over five minutes). One at a time, in five parts.
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    ...devices['Pixel 7'],
    channel: process.env.PW_CHANNEL || undefined,
    launchOptions: { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
    trace: 'retain-on-failure',
    // CI runners have no GPU, so the start screen's aurora and embers are drawn in software and
    // compete with the game for CPU. The tests run with reduced motion, which keeps those still.
    reducedMotion: 'reduce',
  },
  webServer: {
    command: 'npx vite preview --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
