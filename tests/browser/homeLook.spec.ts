import { expect, test } from '@playwright/test';

// The home screen in the LumiLit design: the wordmark, the board as one touch area with the
// action, Dagens brett as one row, Profil in the navigation, and a board that stops drawing.
test.use({ locale: 'nb-NO' });

test('home: layout, touch areas and a board at rest', async ({ page }) => {
  test.setTimeout(180_000);
  await page.addInitScript(() => {
    (window as any).__heroDraws = 0;
    for (const C of [WebGLRenderingContext, WebGL2RenderingContext]) {
      for (const f of ['drawElements', 'drawArrays']) {
        const o = (C.prototype as any)[f];
        (C.prototype as any)[f] = function (...a: unknown[]) {
          if (this.canvas?.classList?.contains('glEHeroCanvas')) (window as any).__heroDraws++;
          return o.apply(this, a);
        };
      }
    }
  });
  await page.setViewportSize({ width: 384, height: 832 });
  await page.goto('./');
  await page.waitForFunction(() => (window as any).GLBuild && typeof (window as any).chapters35 === 'function', null, { timeout: 90_000 });
  await page.waitForTimeout(1500);
  await page.locator('#glWelcomeV3 button', { hasText: 'Jeg kan spillet fra før' }).click();
  for (let i = 0; i < 8 && (await page.locator('#glWelcomeV3[open]').count()); i++) {
    await page.locator('#glWelcomeV3[open] button:visible').last().click();
    await page.waitForTimeout(600);
  }
  await page.evaluate(() => (window as any).openHome35());
  const screen = page.locator('#home35 .a4-screen.llHome');
  await expect(screen).toBeVisible();
  await expect(screen.locator('.a4-logo .llMark')).toBeVisible();
  await expect(screen.locator('.a4-nav #a4Profile')).toBeVisible();
  await expect(screen.locator('#a4Level')).not.toContainText('·');
  // everything fits on one screen, above the navigation
  const [daily, nav] = await Promise.all([screen.locator('.a4-daily').boundingBox(), screen.locator('.a4-nav').boundingBox()]);
  expect(daily!.y + daily!.height).toBeLessThanOrEqual(nav!.y + 1);
  // the board settles and is not drawn again while nothing changes
  await page.waitForTimeout(5000);
  const before = await page.evaluate(() => (window as any).__heroDraws);
  await page.waitForTimeout(2500);
  expect(await page.evaluate(() => (window as any).__heroDraws)).toBe(before);
  if (before > 0) {
    // a new size draws it again
    await page.setViewportSize({ width: 360, height: 700 });
    await page.waitForTimeout(800);
    expect(await page.evaluate(() => (window as any).__heroDraws)).toBeGreaterThan(before);
  }
  // the name under the board is a way into the journey, like the board and the action
  await screen.locator('#a4Name').click();
  await expect.poll(() => page.evaluate(() => new Function('return screen35')())).toBe('game');
});
