import { expect, test } from '@playwright/test';

// The geometry families open step by step: board after board, chapter after chapter (or with
// lumen), To lys after chapter 3. A purchase stays after a restart. Medals already earned count.
test.use({ locale: 'nb-NO' });
test('geometry families open step by step', async ({ page }) => {
  test.setTimeout(400_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewportSize({ width: 412, height: 892 });
  await page.goto('./');
  await page.waitForFunction(() => (window as any).GLBuild && typeof (window as any).chapters35 === 'function', null, { timeout: 90_000 });
  await page.waitForTimeout(1500);
  const run = (c: string, a?: unknown) => page.evaluate(([c, a]) => new Function('a', c)(a), [c, a] as const);
  await page.locator('#glWelcomeV3 button', { hasText: 'Jeg kan spillet fra før' }).click();
  for (let i = 0; i < 8 && (await page.locator('#glWelcomeV3[open]').count()); i++) { await page.locator('#glWelcomeV3[open] button:visible').last().click(); await page.waitForTimeout(600); }

  // Explore: Rosett chapter 1 board 1 is open, board 2 is not, chapter 2 is sold
  await run('chapters35()');
  const ex = page.locator('#glExplore');
  await ex.locator('.glEx-card', { hasText: 'Rosett' }).first().click();
  await expect(ex.locator('.glEx-board').first()).not.toHaveClass(/locked/, { timeout: 60_000 });
  await expect(ex.locator('.glEx-board').nth(1)).toHaveClass(/locked/);
  await run("const e=gl27E();G13.book(e,'geometry36:139:test',5000,'geometry36','test');write35();");
  await ex.locator('.glEx-chip').nth(1).click();
  const buy = ex.locator('.glEx-go');
  await expect(buy).toContainText('Åpne kapitlet for');
  await buy.click();
  await page.locator('#gl19Primary').click();
  await expect(ex.locator('.glEx-status').first()).toContainText('0 av 10 brett løst', { timeout: 30_000 });
  await expect(ex.locator('.glEx-board').first()).not.toHaveClass(/locked/);

  // the purchase survives a restart
  await page.waitForTimeout(2500);
  await page.reload();
  await page.waitForFunction(() => (window as any).GLBuild && typeof (window as any).glGeoAccess === 'object', null, { timeout: 90_000 });
  await page.waitForTimeout(1500);
  expect(await run("return gl27E().tx.some(t=>t.id==='geo_chapter:0:0:2')")).toBe(true);
  expect(await run('return glGeoAccess.board(10)')).toBe(true);
  expect(await run('return glGeoAccess.board(20)')).toBe(false);

  // inside the geometry screen: a locked board does not load, and the list marks it
  await run('openRosette31(0,0,true,5)');
  await expect(page.locator('#ring31')).toContainText('Løs brett 5 først', { timeout: 30_000 });
  expect(await run("return document.querySelectorAll('#ring31 article button.geoLocked').length")).toBe(9);
  await run("document.getElementById('ring31')?.close()");
  await page.waitForFunction(() => !document.getElementById('ring31'), null, { timeout: 30_000 });
  await run('openRosette31(0,1,true,80)');
  await expect(page.locator('#ring31')).toContainText('To lys åpnes', { timeout: 30_000 });
  await run("document.getElementById('ring31')?.close()");
  await page.waitForFunction(() => !document.getElementById('ring31'), null, { timeout: 30_000 });

  // medals a player already has count: chapter 3 solved opens To lys
  expect(await run("const m={};for(let i=0;i<30;i++)m[i]=1;return glGeoAccess.board(80,{medals:m,saves:{}})")).toBe(true);
  expect(await run("return glGeoAccess.board(80,{medals:{90:2},saves:{}})")).toBe(true);
  expect(errors).toEqual([]);
});
