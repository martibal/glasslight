import { expect, test, type Page } from '@playwright/test';

// Shared menu rules, step 1: prices the player reads come from the economy, and the Appearance
// tabs keep the side margin.
test.use({ locale: 'nb-NO' });
const js = <T = unknown>(page: Page, code: string) => page.evaluate((c) => new Function(c)(), code) as Promise<T>;
test('prices come from the economy and tabs keep the margin', async ({ page }) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  await page.waitForFunction(() => (window as any).GLBuild && typeof (window as any).gl27Enter === 'function', null, { timeout: 90_000 });
  await page.waitForTimeout(1500);
  for (let i = 0; i < 8 && (await page.locator('#glWelcomeV3[open]').count()); i++) { await page.locator('#glWelcomeV3[open] button:visible').last().click(); await page.waitForTimeout(600); }

  // "Lumen brukes til"
  await js(page, 'glP32BPriceSheet()');
  const rows = await js<string[][]>(page, "return [...document.querySelectorAll('#glP32BPrices .glP32BPriceRow')].map(r=>[...r.children].map(c=>c.textContent.trim()))");
  const eco = await js<{ reveal: number; freeze: number }>(page, 'return {reveal:GLEconomy.reveal,freeze:GLEconomy.freeze}');
  const num = (n: number) => js<string>(page, `return gl12Num(${n})`);
  expect(rows[0]).toEqual(['Avslør et lys', (await num(eco.reveal)) + ' lumen']);
  expect(rows[1]).toEqual(['Lås opp kapittel', 'Står på kapitlet']);
  expect(rows[2]).toEqual(['Spill arkivbrett', '90 % av gull']);
  expect(rows[3]).toEqual(['Rekkefrys', (await num(eco.freeze)) + ' lumen']);
  // the Mesterprøve continue price comes from config.json too (T3.2)
  expect(rows[4]).toEqual(['Fortsett i Mesterprøve', (await num(await js<number>(page, 'return GLEconomy.masterContinue'))) + ' lumen']);
  await js(page, "document.getElementById('glP32BPrices')?.close()");

  // the store row for board packs shows the real range
  await js(page, 'gl27Store()');
  await page.waitForTimeout(800);
  const range = await js<string>(page, "const v=Object.values(GLEconomy.packs);return GL34.number(Math.min(...v))+'–'+GL34.number(Math.max(...v))+' lumen'");
  await expect(page.locator('#browse35')).toContainText(range);
  await expect(page.locator('#browse35')).not.toContainText('300–500');

  // Appearance tabs: the last one ends at the side margin
  await js(page, 'openVisualCustomize115()');
  await page.waitForTimeout(1500);
  const right = await js<number>(page, "const b=[...document.querySelectorAll('#adTabs button')].pop().getBoundingClientRect();return Math.round(innerWidth-b.right)");
  expect(right).toBe(24);
  expect(errors).toEqual([]);
});
