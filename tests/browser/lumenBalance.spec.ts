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
  // on the home screen (homeLook.ts): level with the wordmark, at the right margin
  const [l, p] = await Promise.all([lumen.boundingBox(), page.locator('#home35 .a4-logo').boundingBox()]);
  expect(Math.abs(l!.y + l!.height / 2 - (p!.y + p!.height / 2))).toBeLessThan(2);
  expect(Math.abs(412 - (l!.x + l!.width) - 24)).toBeLessThan(2);
  expect(l!.x).toBeGreaterThan(p!.x + p!.width);
  await run('chapters35()');
  await expect(page.locator('#glExplore')).toBeVisible();
  await expect(lumen).toBeVisible();
  await expect(lumen).toHaveText('45');
  // one balance per screen: no screen shows its own next to the shared one
  const others = () =>
    run(`const n=gl12Num(gl27E().balance).replace(/\\s/g,'');const out=[];for(const el of document.querySelectorAll('body *')){if(el.closest('#glLumen'))continue;const t=(el.textContent||'').replace(/\\s/g,'');if(!t.includes(n)||t.length>n.length+30)continue;if([...el.children].some(c=>(c.textContent||'').replace(/\\s/g,'').includes(n)))continue;const box=el.parentElement||el;if(!/lumen/i.test(box.textContent||'')&&!box.querySelector('svg'))continue;const b=el.getBoundingClientRect();if(b.width&&b.height&&b.top<120&&getComputedStyle(el).visibility!=='hidden')out.push(el.id||el.tagName)}return out`);
  for (const sc of ['openHome35()', 'chapters35()', 'openAtelierRoot67()', 'openVisualCustomize115()', 'openSoundCustomize115()', 'gl27Store()', 'gl27Packs()', 'gl12Daily()']) {
    await run(sc);
    await page.waitForTimeout(900);
    await expect(lumen, sc).toBeVisible();
    expect(await others(), sc).toEqual([]);
  }
  // the daily screen says what a streak freeze does
  await run('gl12Daily()');
  await expect(page.locator('#browse35 .glUIBFreezeNote')).toContainText('Står du over en dag');
  await run('openHome35()');
  // on a board it stands left of the timer, in its row
  await run("gl27Enter(GL27_DATA.chapters.find(c=>c.family===0&&c.chapter===1).keys[0])");
  await expect(lumen).toBeVisible();
  await expect(lumen).toHaveText('45');
  // the balance follows the clock every 250 ms, so give a slow machine a moment after the board loads
  await expect
    .poll(async () => {
      const [a, b] = await Promise.all([lumen.boundingBox(), page.locator('#attemptClock').boundingBox()]);
      return Math.abs(a!.y + a!.height / 2 - (b!.y + b!.height / 2));
    }, { timeout: 10_000 })
    .toBeLessThan(2);
  const [g, t] = await Promise.all([lumen.boundingBox(), page.locator('#attemptClock').boundingBox()]);
  expect(g!.x + g!.width).toBeLessThanOrEqual(t!.x);
});
