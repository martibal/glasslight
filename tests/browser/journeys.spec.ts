import { test, expect, type Page } from '@playwright/test';

const V1 = {
  unlocked: 4, cv: 4, hints: 3, sound: true, music: true, intro: true, seenHow: true, seen: {}, daily: {}, openCh: null, saves: {},
  done: { l001: { clear: true }, l002: { clear: true }, l003: { clear: true, noHint: true } },
};

async function seedV1(page: Page) {
  await page.addInitScript(v1 => {
    if (!localStorage.getItem('glasslys-lanterns-v1') && !localStorage.getItem('glasslys-save-v2')) localStorage.setItem('glasslys-lanterns-v1', JSON.stringify(v1));
  }, V1);
}
const save = (page: Page) => page.evaluate(() => {
  const raw = localStorage.getItem('glasslys-save-v2');
  return raw ? JSON.parse(JSON.parse(raw).data) : null;
});
const metrics = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('glasslys-metrics-v1') || '{}'));
const T = (page: Page, code: string) => page.evaluate(code);

test('an existing v1 save is migrated without loss and the v1 copy stays untouched', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await seedV1(page);
  await page.goto('/?test');
  await expect(page.locator('#wsub')).toContainText('3 of 300');
  const data = await save(page);
  expect(data).toMatchObject({ unlocked: 4, done: V1.done });
  expect(await page.evaluate(() => localStorage.getItem('glasslys-lanterns-v1'))).toBe(JSON.stringify(V1));
  await page.reload();
  await expect(page.locator('#wsub')).toContainText('3 of 300');
  expect(errors).toEqual([]);
});

test('interrupt and resume: a half-played board comes back after a reload and after the app is backgrounded', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await seedV1(page);
  await page.goto('/?test');
  await page.locator('#bContinue').click();
  await expect(page.locator('#bBack')).toBeVisible();
  const id = await page.evaluate(() => (window as any).__t.state().id);
  const cell = await page.evaluate(() => { const t = (window as any).__t; const c = t.state().cells; return t.sol().find((x: number) => c[x] !== 3); });
  await T(page, `__t.tap(${cell})`);
  const before = await page.evaluate(() => (window as any).__t.state().cells);
  expect(before[cell]).toBe(3);

  // The app goes to the background: counted as an interruption, play state untouched.
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  expect((await metrics(page)).engage[id].interruptions).toBe(1);
  expect((await metrics(page)).engage[id].firstActionCount).toBe(1);

  await page.reload();
  await page.locator('#bContinue').click();
  await expect(page.locator('#bBack')).toBeVisible();
  const after = await page.evaluate(() => (window as any).__t.state());
  expect(after.id).toBe(id);
  expect(after.cells).toEqual(before);
  expect(errors).toEqual([]);
});

test('navigate away and back keeps progress and counts the unsolved board as left', async ({ page }) => {
  await seedV1(page);
  await page.goto('/?test');
  await page.locator('#bContinue').click();
  const id = await page.evaluate(() => (window as any).__t.state().id);
  const cell = await page.evaluate(() => { const t = (window as any).__t; const c = t.state().cells; return t.sol().find((x: number) => c[x] !== 3); });
  await T(page, `__t.tap(${cell})`);
  await page.locator('#bBack').click();
  await expect(page.locator('#shelf')).toBeVisible();
  expect((await metrics(page)).engage[id].abandons).toBe(1);
  await page.locator('#bContinue').click();
  expect((await page.evaluate(() => (window as any).__t.state().cells))[cell]).toBe(3);
  // Navigation never changes campaign progress.
  expect((await save(page)).unlocked).toBe(4);
});

test('a damaged live save is repaired from the backup and nothing is lost', async ({ page }) => {
  await seedV1(page);
  await page.goto('/?test');
  await page.locator('#bContinue').click();
  const sol = await page.evaluate(() => (window as any).__t.sol());
  await T(page, `__t.tap(${sol[0]})`);
  await T(page, `__t.tap(${sol[1]})`);
  expect(await page.evaluate(() => localStorage.getItem('glasslys-save-v2.bak'))).not.toBeNull();
  await page.evaluate(() => { const raw = localStorage.getItem('glasslys-save-v2')!; localStorage.setItem('glasslys-save-v2', raw.slice(0, raw.length - 7)); });
  await page.reload();
  await expect(page.locator('#wsub')).toContainText('3 of 300');
  expect((await save(page))).toMatchObject({ unlocked: 4 });
});

test('hint: asks the engine for the next step, spends one hint, and never errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await seedV1(page);
  await page.goto('/?test');
  await page.locator('#bContinue').click();
  const start = (await save(page)).hints;
  await page.locator('#hint').click();
  await expect.poll(async () => (await save(page)).hints, { timeout: 8000 }).toBe(start - 1);
  expect(errors).toEqual([]);
});

test('a save from a newer version is reported, blocks play and writes, and is never changed', async ({ page }) => {
  const newer = JSON.stringify({ v: 99, savedAt: 1, check: 'x', data: '{"unlocked":250}' });
  await page.addInitScript(raw => {
    if (!localStorage.getItem('glasslys-save-v2')) localStorage.setItem('glasslys-save-v2', raw);
  }, newer);
  await page.goto('/?test');
  await expect(page.locator('#saveLock')).toContainText('Update needed');
  await page.evaluate(() => (document.getElementById('reset') as HTMLElement).click());
  await page.evaluate(() => (document.getElementById('reset') as HTMLElement).click());
  await page.reload();
  await expect(page.locator('#saveLock')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('glasslys-save-v2'))).toBe(newer);
  expect(await page.evaluate(() => localStorage.getItem('glasslys-save-v2.bak'))).toBeNull();
});
