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

test('music and sound effects load from files and decode', async ({ page }) => {
  await page.goto('./');
  await page.waitForFunction(() => (window as any).GLBuild, null, { timeout: 90_000 });
  const r = await page.evaluate(async () => {
    const g = (name: string) => new Function('return ' + name)();
    const samples = g('GL20_SAMPLES') as Record<string, string[]>;
    const decode = g('gl20Decode') as (id: string, i: number) => Promise<AudioBuffer | null>;
    const jobs = Object.keys(samples).flatMap((id) => samples[id].map((_, i) => decode(id, i)));
    const buffers = await Promise.all(jobs);
    const music = g('MUSIC107') as { src: string; opus?: string }[];
    const ok = await Promise.all(music.map((m) => fetch(m.src).then((x) => x.ok)));
    return {
      total: buffers.length,
      decoded: buffers.filter((b) => b && b.duration > 0).length,
      tracks: music.length,
      fetched: ok.filter(Boolean).length,
      inline: music.filter((m) => m.opus).length,
    };
  });
  expect(r.total).toBeGreaterThan(20);
  expect(r.decoded).toBe(r.total);
  expect(r.tracks).toBeGreaterThan(5);
  expect(r.fetched).toBe(r.tracks);
  expect(r.inline).toBe(0);
});

test('hint models load after start and on demand', async ({ page }) => {
  await page.goto('./');
  await page.waitForFunction(() => (window as any).GLBuild, null, { timeout: 90_000 });
  const r = await page.evaluate(async () => {
    const g = (name: string) => new Function('return ' + name)();
    const models = g('HINT_MODELS32') as Record<string, any>;
    const keys = Object.keys(models);
    // First read may happen before the background fetch finishes; it must still return data.
    const first = g('model32')(keys[0]);
    await (window as any).glHintModelsWarm();
    const last = g('model32')(keys[keys.length - 1]);
    return {
      boards: keys.length,
      first: [first.groups.length > 0, Object.keys(first.conflicts).length === first.size * first.faces, typeof first.full],
      last: [last.groups.length > 0, typeof last.groups[0].mask],
    };
  });
  expect(r.boards).toBeGreaterThan(2000);
  expect(r.first).toEqual([true, true, 'bigint']);
  expect(r.last).toEqual([true, 'bigint']);
});

test('the start screen shows the lantern and hands over to the game', async ({ page }) => {
  const missing: string[] = [];
  page.on('response', (r) => {
    if (r.status() >= 400 && r.url().includes('/splash')) missing.push(r.status() + ' ' + r.url());
  });
  await page.goto('./');
  await expect(page.locator('#glIntroSplash .gs-tiles img')).toHaveCount(60);
  await page.waitForFunction(() => (window as any).GLBuild, null, { timeout: 90_000 });
  await page.waitForFunction(() => (document.getElementById('glIntroSplash') as HTMLElement | null)?.hidden === true, null, { timeout: 20_000 });
  expect(await page.evaluate(() => typeof (window as any).glSplash?.finish)).toBe('function');
  expect(missing).toEqual([]);
});

test('the lumen sheet opens once, after the first board that paid lumen', async ({ page }) => {
  await page.goto('./');
  await page.waitForFunction(() => (window as any).GLBuild, null, { timeout: 90_000 });
  await page.waitForFunction(() => (document.getElementById('glIntroSplash') as HTMLElement | null)?.hidden === true, null, { timeout: 20_000 });
  const leaveResult = () =>
    page.evaluate(() => {
      const g = (n: string) => new Function('return ' + n)();
      const e = g('gl27E')();
      g('G13').book(e, 'board:test:' + e.tx.length, 35, 'board', 'test');
      const o = document.getElementById('resultOverlay') as HTMLElement;
      o.hidden = false;
      return new Promise((r) => setTimeout(() => {
        o.hidden = true;
        r(null);
      }, 50));
    });
  await leaveResult();
  const sheet = page.locator('dialog#glLumenIntro[open]');
  await expect(sheet).toBeVisible({ timeout: 5_000 });
  await expect(sheet.locator('h2')).toHaveText(/lumen/);
  await sheet.locator('.glLiOk').click();
  await expect(page.locator('#glLumenIntro')).toHaveCount(0);
  await leaveResult();
  await page.waitForTimeout(800);
  await expect(page.locator('#glLumenIntro')).toHaveCount(0);
});

test('a solve reports its bonuses, and the receipt lists them', async ({ page }) => {
  await page.goto('./');
  await page.waitForFunction(() => (window as any).GLBuild, null, { timeout: 90_000 });
  const r = await page.evaluate(() => {
    const g = (n: string) => new Function('return ' + n)();
    const G = g('G13'), e = G.fresh(G.date('2026-12-21', 0));
    const key = G.D.chapters[0].keys[0];
    const x = G.settle(e, key, 3, 'normal', e.lastDay);
    const rc = (window as any).GLReceipt.build({ base: x.baseEarned, rank: 3, mode: 'normal', awards: x.awards });
    return { base: x.baseEarned, earned: x.earned, kinds: x.awards.map((a: any) => a.kind), lines: rc?.el.querySelectorAll('.glRcLine').length ?? -1 };
  });
  expect(r.kinds).toContain('early');
  expect(r.earned).toBeGreaterThanOrEqual(r.base + 20);
  expect(r.lines).toBe(r.kinds.length);
});
