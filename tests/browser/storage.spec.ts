import { expect, test, type Page } from '@playwright/test';

// Progress survives broken storage. The game keeps three checked copies in localStorage (main,
// mirror, previous); src/native/saveMirror.ts keeps one more in the app's files. Each case
// breaks more of them and expects the same progress back after a restart.
test.use({ locale: 'nb-NO' });

const js = <T,>(page: Page, code: string, arg?: unknown): Promise<T> => page.evaluate(([c, a]) => new Function('a', c)(a), [code, arg] as const) as Promise<T>;

async function boot(page: Page): Promise<void> {
  await page.waitForFunction(() => (window as any).GLBuild && typeof (window as any).chapters35 === 'function', null, { timeout: 90_000 });
  await page.waitForTimeout(1500);
}

const progress = (page: Page) =>
  js<{ ranks: Record<string, number>; balance: number; sum: number; locked: boolean; message: string }>(
    page,
    'const e=gl27E();return {ranks:{...e.ranks},balance:e.balance,sum:e.opening+e.tx.reduce((s,t)=>s+t.amount,0),locked:gl5StorageLocked,message:storageMessage35||""}',
  );

test('progress comes back from each kind of broken storage', async ({ page }) => {
  test.setTimeout(400_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./');
  await boot(page);
  await page.locator('#glWelcomeV3 button', { hasText: 'Jeg kan spillet fra før' }).click();
  for (let i = 0; i < 8 && (await page.locator('#glWelcomeV3[open]').count()); i++) {
    await page.locator('#glWelcomeV3[open] button:visible').last().click();
    await page.waitForTimeout(700);
  }

  // some progress: two boards of Klassisk, solved through the game
  for (const i of [0, 1]) {
    await js(page, 'const k=GL27_DATA.chapters.find(c=>c.family===0&&c.chapter===1).keys[a];gl27Enter(k)', i);
    await page.waitForTimeout(800);
    await js(page, 'const b=BOARD_LIBRARY[boardKey];for(const id of b.solutionIds||b.solution.map((c,r)=>r*b.n+c)){const c=cells[id];if(choose(c,true))commit(c);}');
    await page.waitForTimeout(2500);
  }
  const saved = await progress(page);
  expect(Object.keys(saved.ranks).length).toBe(2);
  await page.waitForTimeout(2500); // the file copy follows a moment after the save

  const key = await js<string>(page, 'return SAVE35');
  const breakAndRestart = async (keys: string[] | 'all') => {
    // the game saves as it closes, so the storage is broken from another page of the same origin
    await page.goto('./media/window/landscape.webp');
    await js(page, 'if(a==="all")localStorage.clear();else for(const k of a)localStorage.setItem(k,"{broken")', keys === 'all' ? 'all' : keys);
    await page.goto('./');
    await boot(page);
    await page.waitForFunction((n) => Object.keys((new Function('return gl27E()')() as { ranks: object }).ranks).length === n, Object.keys(saved.ranks).length, { timeout: 90_000 });
    const p = await progress(page);
    expect(p.ranks).toEqual(saved.ranks);
    expect(p.balance).toBe(saved.balance);
    expect(p.balance).toBe(p.sum);
    expect(p.locked).toBe(false);
    return p;
  };

  // the main copy broken: the game reads its mirror copy
  await breakAndRestart([key]);
  // main and mirror broken: the previous copy
  await breakAndRestart([key, key + '.mirror']);
  // every copy in localStorage broken: the game cannot read any, the file copy comes back
  await breakAndRestart([key, key + '.mirror', key + '.previous']);
  await expect(page.locator('#gl19Dialog')).toContainText('Fremgangen er hentet tilbake');
  await expect(page.locator('#glWelcomeV3[open]')).toHaveCount(0);
  await page.getByRole('dialog', { name: 'Fremgangen er hentet tilbake' }).getByRole('button', { name: 'OK' }).click();
  // later, in a new app session, localStorage wiped: the file copy comes back
  await page.evaluate(() => sessionStorage.clear());
  await breakAndRestart('all');
  expect(errors).toEqual([]);
});
