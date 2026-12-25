import { expect, test } from '@playwright/test';

// "Fortsett reisen" continues the board left last: an unfinished geometry board, then a board in
// another family opened after it.
test.use({ locale: 'nb-NO' });
test('continue goes to the board left last', async ({ page }) => {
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
  const intros = async () => { for (let i = 0; i < 6 && (await page.locator('#glWelcomeV3[open]').count()); i++) { await page.locator('#glWelcomeV3[open] button:visible').last().click(); await page.waitForTimeout(600); } };
  // some progress: 10 Klassisk boards solved
  await run("const e=gl27E();for(const k of GL27_DATA.chapters.find(c=>c.family===0&&c.chapter===1).keys)e.ranks[k]=3;write35();");
  // open a Rosett board and leave it unfinished
  await run('geo36.open(0)'); await page.waitForTimeout(2500); await intros();
  expect(await run("return !!document.querySelector('#ring31[open]')")).toBe(true);
  await run("openHome35()"); await page.waitForTimeout(1500);
  const card = () => run("return document.getElementById('a4Name').textContent+' | '+document.getElementById('a4Level').textContent");
  expect(await card()).toMatch(/^Rosett/);
  // play a Sfærer board, place one light, leave
  const k = await run("return GL27_DATA.chapters.find(c=>c.family===7&&c.chapter===1).keys[0]") as string;
  await run('gl27Enter(a)', k); await page.waitForTimeout(2500); await intros();
  await run("const c=cells.find(c=>!c.missing);if(choose(c,true))commit(c)"); await page.waitForTimeout(800);
  await run("openHome35()"); await page.waitForTimeout(1500);
  expect(await card()).toMatch(/^Sfærer/);
  await page.locator('#continue35').click(); await page.waitForTimeout(2500);
  expect(await run("return document.querySelector('#ring31[open]')?'Rosett':(screen35+' '+boardKey)")).toBe('game ' + k);
  expect(errors).toEqual([]);
});
