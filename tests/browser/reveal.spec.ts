import { expect, test, type Page } from '@playwright/test';

// "Start på nytt" clears the board, revealed lights too. The reveal still counts: the attempt
// keeps it, across a restart and an app restart, so the medal stays at Silver at best.
test.use({ locale: 'nb-NO' });
const js = <T = unknown>(page: Page, code: string, a?: unknown) => page.evaluate(([c, a]) => new Function('a', c as string)(a), [code, a] as const) as Promise<T>;
async function boot(page: Page) {
  await page.waitForFunction(() => (window as any).GLBuild && typeof (window as any).gl27Enter === 'function', null, { timeout: 90_000 });
  await page.waitForTimeout(1500);
  for (let i = 0; i < 8 && (await page.locator('#glWelcomeV3[open]').count()); i++) { await page.locator('#glWelcomeV3[open] button:visible').last().click(); await page.waitForTimeout(600); }
}
test('restart clears revealed lights and keeps the reveal counted', async ({ page }) => {
  test.setTimeout(400_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewportSize({ width: 412, height: 892 });
  await page.goto('./');
  await boot(page);
  const k = 'bank43_classic_001';
  await js(page, "const e=gl27E();G13.book(e,'geometry36:139:test',500,'geometry36','test');write35();");
  await js(page, "gl27Enter(a,'normal',null)", k);
  await page.waitForTimeout(1200);
  for (let i = 0; i < 8 && (await page.locator('#glWelcomeV3[open]').count()); i++) { await page.locator('#glWelcomeV3[open] button:visible').last().click(); await page.waitForTimeout(600); }
  expect(await js(page, 'return boardKey')).toBe(k);
  expect(await js(page, 'return glRevealPurchase()')).toBe(true);
  expect(await js(page, 'return [selectedIds().length,glRevealLocks.length]')).toEqual([1, 1]);

  await js(page, "$('#clear').click()");
  await page.waitForTimeout(800);
  expect(await js(page, 'return [selectedIds().length,glRevealLocks.length,glRevealSpent]')).toEqual([0, 0, 1]);
  const grade = "const t=table51(boardKey,save35.medals45?.[boardKey]);return s45Grade(t,{presses:0,hints:0,reveals:glRevealLocks.length+glRevealSpent})";
  expect(await js(page, grade)).toBe('Silver');

  // the count survives an app restart
  await page.waitForTimeout(2000);
  await page.reload();
  await boot(page);
  await js(page, "gl27Enter(a,'normal',null)", k);
  await page.waitForTimeout(1200);
  expect(await js(page, 'return [boardKey,selectedIds().length,glRevealSpent]')).toEqual([k, 0, 1]);

  // solving now gives Silver at best
  const reveals = await js(page, `const B=BOARD_LIBRARY[boardKey],ids=B.solutionIds||B.proof||B.solution.map((c,r)=>r*B.n+c);for(const id of ids){const c=cells[id];if(choose(c,true))commit(c);}return finishLatched?resultSnapshot.reveals:-1`);
  expect(reveals).toBe(1);
  expect(errors).toEqual([]);
});
