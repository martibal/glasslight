import { expect, test } from '@playwright/test';

test('the game boots without errors and reads the economy engine', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.push(m.text());
  });
  const missing: string[] = [];
  page.on('response', (r) => {
    if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) missing.push(r.status() + ' ' + r.url());
  });

  await page.goto('./');
  await page.waitForFunction(() => (window as any).GLBuild, null, { timeout: 90_000 });

  // The legacy globals are top-level consts in classic scripts, so they are read by name, not from window.
  const state = await page.evaluate(() => {
    const w = window as any;
    const g = (name: string) => new Function('return typeof ' + name + "==='undefined'?undefined:" + name)();
    return {
      legacy: w.GLEconomy?.version,
      engine: w.GLBuild?.economy,
      freeze: w.GLEconomy?.freeze,
      balance: typeof g('gl27E')?.().balance,
      prices: Object.keys(g('GL27_DATA')?.prices ?? {}).length,
      pack: g('G13')?.archivePackQuote(g('gl27E')(), 'archive', 'week')?.days.length,
    };
  });
  expect(state.pack).toBe(7);
  expect(state.legacy).toBe(state.engine);
  expect(state.freeze).toBe(100);
  expect(state.balance).toBe('number');
  expect(state.prices).toBeGreaterThan(50);
  expect(missing).toEqual([]);
  expect(errors).toEqual([]);
});

test('fonts and images load from files, not inline data', async ({ page }) => {
  await page.goto('./');
  await page.waitForFunction(() => (window as any).GLBuild, null, { timeout: 90_000 });
  await page.evaluate(() => document.fonts.ready);
  const fonts = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').length);
  expect(fonts).toBeGreaterThan(0);
  const html = await page.content();
  expect(html.length).toBeLessThan(5_000_000);
});

test('a geometry board opens and renders its cells', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./');
  await page.waitForFunction(() => (window as any).GLBuild && (window as any).openRosette31, null, { timeout: 90_000 });
  await page.evaluate(() => {
    const w = document.getElementById('glWelcomeV3') as HTMLDialogElement | null;
    w?.close?.();
    w?.remove();
    (window as any).openRosette31(1, 0, true);
  });
  await expect(page.locator('#ring31 [data-cell]')).toHaveCount(49, { timeout: 30_000 });
  expect(errors).toEqual([]);
});
