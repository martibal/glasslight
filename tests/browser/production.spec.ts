import { test, expect } from '@playwright/test';

// Runs against the built production bundle (vite preview), not the dev server.
const PROD = 'http://127.0.0.1:4173';

test('production bundle runs and exposes no developer or Master functions', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem('glasslys-lanterns-v1', JSON.stringify({ unlocked: 1, cv: 4, done: {}, saves: {}, hints: 3, sound: true, music: true, intro: true, seenHow: true, seen: {}, daily: {}, openCh: null })));

  // Every developer switch the dev build understands, plus the Master mode flag.
  await page.goto(`${PROD}/?test&stats&perf&master`);
  await expect(page.locator('#pathView .stop')).toHaveCount(300);
  await page.waitForTimeout(1500);

  const found = await page.evaluate(() => ({
    hooks: ['__t', '__perf'].filter(k => k in window),
    master: document.querySelectorAll('#masterLab,#masterTools,#masterHome,[id^="master"]').length,
    stats: document.querySelectorAll('.stats').length,
    text: ['MASTER · Sandbox', 'DEVELOPMENT SANDBOX', 'Browse all boards', 'Show solution'].filter(t => document.documentElement.textContent!.includes(t)),
  }));
  expect(found).toEqual({ hooks: [], master: 0, stats: 0, text: [] });

  // The hidden stats gesture (five quick taps on the title) does nothing either.
  for (let i = 0; i < 5; i++) await page.locator('#shelf h1').click({ delay: 10 });
  await expect(page.locator('.stats')).toHaveCount(0);

  // The game itself works.
  await page.locator('#bContinue').click();
  await expect(page.locator('#bBack')).toBeVisible();
  await page.locator('#bBack').click();
  await expect(page.locator('#shelf')).toBeVisible();
  expect(errors).toEqual([]);
});
