import { expect, test, type Page } from '@playwright/test';

// Resolution is measured only while the player uses the screen, and a lost 3D surface reloads
// the game instead of leaving a dead screen.
test.use({ locale: 'nb-NO' });
const js = <T = unknown>(page: Page, code: string) => page.evaluate((c) => new Function(c)(), code) as Promise<T>;
async function boot(page: Page) {
  await page.waitForFunction(() => (window as any).GLBuild && typeof (window as any).gl27Enter === 'function', null, { timeout: 90_000 });
  await page.waitForTimeout(1500);
  for (let i = 0; i < 8 && (await page.locator('#glWelcomeV3[open]').count()); i++) { await page.locator('#glWelcomeV3[open] button:visible').last().click(); await page.waitForTimeout(600); }
}
test('spaced frames do not lower the resolution, and a lost surface reloads', async ({ page }) => {
  test.setTimeout(300_000);
  await page.setViewportSize({ width: 412, height: 892 });
  await page.goto('./');
  await boot(page);

  // 30 frames a second for three seconds on a fresh meter: with the governor resting, no change
  const sample = (paced: boolean) => js<number[]>(page, `window.glFramePaced=()=>${paced};const r={};gl9Rates.set(r,gl9NewRate(2.5));let t=1000;for(let i=0;i<90;i++){t+=33.3;gl9Rendered(r,t,'home');}const q=gl9Rate(r);gl9Rates.delete(r);delete window.glFramePaced;return [q.ratio,q.changes.length]`);
  expect(await sample(true)).toEqual([2.5, 0]);
  // the same frames while the player is touching are a slow phone, as before
  const touched = await sample(false);
  expect(touched[0]).toBeLessThan(2.5);

  // the phone takes the 3D surface: the game saves and reloads by itself
  await js(page, "const e=gl27E();G13.book(e,'geometry36:139:ctx',77,'geometry36','test');write35();");
  const balance = await js<number>(page, 'return gl27E().balance');
  const reloaded = page.waitForEvent('load', { timeout: 30_000 });
  await js(page, "renderer.getContext().getExtension('WEBGL_lose_context').loseContext()");
  await reloaded;
  await boot(page);
  expect(await js<number>(page, 'return gl27E().balance')).toBe(balance);
  // a second loss within a minute does not reload again
  let again = false;
  page.once('load', () => (again = true));
  await js(page, "renderer.getContext().getExtension('WEBGL_lose_context').loseContext()");
  await page.waitForTimeout(3000);
  expect(again).toBe(false);
});
