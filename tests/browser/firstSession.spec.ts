import { expect, test, type Page } from '@playwright/test';

// T5.6: a new installation, from the welcome to the first useful use of lumen, the way a new player
// meets it: the welcome, the 4x4 with one rule at a time, the overview, Home's recommended next
// board, the first board of Klassisk solved by tapping, the first lumen, and a reveal paid with them.

const js = <T>(page: Page, code: string): Promise<T> => page.evaluate((c) => new Function(c)(), code) as Promise<T>;

test('a new player goes from the welcome to the first purchase with lumen', async ({ page }) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  await page.waitForFunction(() => (window as any).GLBuild && typeof (window as any).gl27Enter === 'function', null, { timeout: 90_000 });
  const welcome = page.locator('#glWelcomeV3[open]');
  await expect(welcome).toBeVisible({ timeout: 30_000 });

  // the welcome offers the guided way first
  await welcome.locator('button:visible', { hasText: /Show me how|Vis meg/ }).click();

  // the 4x4: one rule at a time, each step its own message
  const sol = [8, 14, 1, 7];
  const seen: string[] = [];
  for (const id of sol) {
    seen.push(((await welcome.locator('h2').first().textContent()) || '').trim());
    const label = new RegExp('^(Row|Rad) ' + (Math.floor(id / 4) + 1) + ', (column|kolonne) ' + ((id % 4) + 1) + ',');
    await welcome
      .locator('button')
      .filter({ has: page.locator(':scope') })
      .and(page.getByRole('button', { name: label }))
      .first()
      .click();
    await page.waitForTimeout(700);
  }
  expect(new Set(seen).size, 'a new message for each step').toBe(sol.length);
  await welcome.locator('button:visible', { hasText: /Continue|Fortsett/ }).click();
  await welcome.locator('button:visible', { hasText: /Start playing|Begynn å spille|Start/ }).click();
  await expect(welcome).toHaveCount(0);

  // Home: one clear next step, and it leads to the first board of the first family
  const next = page
    .locator('button:visible, a:visible')
    .filter({ hasText: /Continue your journey|Fortsett reisen/ })
    .first();
  await expect(next).toBeVisible();
  await next.click();
  await page.waitForFunction("typeof screen35!=='undefined'&&screen35==='game'", null, { timeout: 30_000 });
  const first = await js<{ key: string; family: number; chapter: string }>(
    page,
    'const c=G13.D.chapters.find(c=>c.family===0&&c.chapter===1);return {key:boardKey,family:G13.at.get(boardKey)?.family??-1,first:c.keys[0]}'
  );
  expect(first.key, 'the recommended board is board 1 of Klassisk chapter 1').toBe(await js<string>(page, 'return G13.D.chapters.find(c=>c.family===0&&c.chapter===1).keys[0]'));

  // solve it by tapping the cells of its solution
  const before = await js<number>(page, 'return gl27E().balance');
  const ids = await js<number[]>(page, 'return glRevealSolution()');
  expect(ids.length).toBeGreaterThan(0);
  for (const id of ids) await js(page, `const c=cells[${id}];if(choose(c,true))commit(c)`);
  await page.waitForFunction("typeof finishLatched!=='undefined'&&finishLatched===true", null, { timeout: 30_000 });
  const after = await js<number>(page, 'return gl27E().balance');
  expect(after, 'the first board pays lumen').toBeGreaterThan(before);

  // the first useful use: a reveal on the next board, paid with what was earned
  const price = await js<number>(page, 'return GLEconomy.reveal');
  expect(after, 'the first board pays at least one reveal').toBeGreaterThanOrEqual(price);
  await js(page, "const c=G13.D.chapters.find(c=>c.family===0&&c.chapter===1);gl27Enter(c.keys[1],'normal')");
  await page.waitForFunction("typeof screen35!=='undefined'&&screen35==='game'", null, { timeout: 30_000 });
  const lit = await js<number>(page, 'return selectedIds().length');
  await js(page, 'glRevealPurchase()');
  const confirm = page
    .locator('dialog[open] button:visible')
    .filter({ hasText: /Reveal|Avslør|Yes|Ja/ })
    .first();
  if (await confirm.count()) await confirm.click();
  await page.waitForTimeout(1500);
  const r = await js<{ balance: number; lit: number }>(page, 'return {balance:gl27E().balance,lit:selectedIds().length}');
  expect(r.balance, 'the reveal costs its price').toBe(after - price);
  expect(r.lit, 'and a light is on').toBeGreaterThan(lit);
  expect(errors).toEqual([]);
});
