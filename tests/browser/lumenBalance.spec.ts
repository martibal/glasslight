import { expect, test } from '@playwright/test';

// The lumen balance shows in the top row of the home screen and the menus, follows the ledger,
// and stands left of the timer on a board.
test.use({ locale: 'nb-NO' });

test('the lumen balance is in the top row of every menu', async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 412, height: 892 });
  await page.goto('./');
  await page.waitForFunction(() => (window as any).GLBuild && typeof (window as any).chapters35 === 'function', null, { timeout: 90_000 });
  await page.waitForTimeout(1500);
  const lumen = page.locator('#glLumen');
  // the welcome comes first
  await expect(lumen).toBeHidden();
  await page.locator('#glWelcomeV3 button', { hasText: 'Jeg kan spillet fra før' }).click();
  for (let i = 0; i < 8 && (await page.locator('#glWelcomeV3[open]').count()); i++) {
    await page.locator('#glWelcomeV3[open] button:visible').last().click();
    await page.waitForTimeout(600);
  }
  const run = (c: string) => page.evaluate((c) => new Function(c)(), c);
  await run('openHome35()');
  await expect(lumen).toBeVisible();
  await expect(lumen).toHaveText('0');
  // the ledger changes, the number follows
  await run("const e=gl27E();G13.book(e,'test:lumen',45,'test','balance');");
  await expect(lumen).toHaveText('45');
  // beside the home screen's profile button, in its row
  const [l, p] = await Promise.all([lumen.boundingBox(), page.locator('#a4Profile').boundingBox()]);
  expect(Math.abs(l!.y + l!.height / 2 - (p!.y + p!.height / 2))).toBeLessThan(2);
  expect(l!.x + l!.width).toBeLessThanOrEqual(p!.x);
  await run('chapters35()');
  await expect(page.locator('#glExplore')).toBeVisible();
  await expect(lumen).toBeVisible();
  await expect(lumen).toHaveText('45');
  // on a board it stands left of the timer, in its row
  await run("gl27Enter(GL27_DATA.chapters.find(c=>c.family===0&&c.chapter===1).keys[0])");
  await expect(lumen).toBeVisible();
  await expect(lumen).toHaveText('45');
  const [g, t] = await Promise.all([lumen.boundingBox(), page.locator('#attemptClock').boundingBox()]);
  expect(Math.abs(g!.y + g!.height / 2 - (t!.y + t!.height / 2))).toBeLessThan(2);
  expect(g!.x + g!.width).toBeLessThanOrEqual(t!.x);
});
