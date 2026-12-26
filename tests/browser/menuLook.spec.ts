import { expect, test, type Page } from '@playwright/test';

// Daily and the sound lists in the calm menu style (docs/design/menus.md): no filled buttons
// in lists, one primary at most, the purchase still goes through the game's own checks.
test.use({ locale: 'nb-NO' });
const js = <T = unknown>(page: Page, code: string) => page.evaluate((c) => new Function(c)(), code) as Promise<T>;
test('daily and sound lists follow the menu rules', async ({ page }) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  await page.waitForFunction(() => (window as any).GLBuild && typeof (window as any).gl27Enter === 'function', null, { timeout: 90_000 });
  await page.waitForTimeout(1500);
  for (let i = 0; i < 8 && (await page.locator('#glWelcomeV3[open]').count()); i++) { await page.locator('#glWelcomeV3[open] button:visible').last().click(); await page.waitForTimeout(600); }
  await js(page, "const e=gl27E();G13.book(e,'geometry36:139:t',981,'geometry36','t');e.daily[G13.date(e.lastDay,-1)]='x';write35();");

  // Daily
  await js(page, 'gl12Daily()');
  const d = page.locator('#browseContent35[data-glui-route="daily"]');
  await expect(d.locator('.glUIBFlame[data-gl-lantern]')).toHaveCount(1);
  await expect(d.locator('.glUIBDayMark[data-state="done"]')).toHaveCount(1);
  await expect(d.locator('.glDl-freeze .gl-link')).toHaveText(/^Kjøp for 100/);
  const yesterday = await js<string>(page, 'return G13.date(gl27E().lastDay,-1)');
  await expect(d.locator(`.glUIBCalendarGrid button[data-day="${yesterday}"]`)).toHaveAttribute('data-state', 'done');
  const today = await js<string>(page, 'return gl27E().lastDay');
  await expect(d.locator(`.glUIBCalendarGrid button[data-day="${today}"]`)).toHaveAttribute('data-today', '1');
  // no "—" left in the archive: every action is a label and a value
  await expect(d.locator('.glUIBCalendarActions button')).not.toHaveCount(0);
  expect(await d.locator('.glUIBCalendarActions button:not(.glDl-row)').count()).toBe(0);
  expect(await js<string>(page, "return document.querySelector('.glUIBCalendar').textContent")).not.toContain('—');
  // the month arrows never cover the month
  const [l, m] = await Promise.all([d.locator('.glUIBCalendarHeader button').first().boundingBox(), d.locator('.glUIBCalendarHeader strong').boundingBox()]);
  expect(l!.x + l!.width).toBeLessThanOrEqual(m!.x + 1);

  // Sound: music list
  await js(page, 'openSoundCustomize115()');
  await page.locator('#browseContent35 .customTile115').first().click();
  const pop = page.locator('#glSoundPopup');
  await expect(pop.locator('.gsp-row[data-kind="locked"]').first()).toBeVisible();
  // the row ends are text, not filled buttons
  const bg = await js<string>(page, "return getComputedStyle(document.querySelector('#glSoundPopup .gsp-row[data-kind=locked] .gsp-action')).backgroundColor");
  expect(bg).toBe('rgba(0, 0, 0, 0)');
  expect(await pop.locator('.gsp-detail').allTextContents()).not.toContain(expect.stringContaining('Lås opp'));
  await expect(pop.locator('.glSd-primary')).toHaveCount(0);
  // a tap on a locked row picks it, and buys nothing
  const before = await js<number>(page, 'return gl27E().balance');
  const row = pop.locator('.gsp-row[data-kind="locked"]').first();
  const name = (await row.locator('.gsp-name').textContent())!;
  await row.locator('.gsp-action').click();
  expect(await js<number>(page, 'return gl27E().balance')).toBe(before);
  await expect(pop.locator('.glSd-primary')).toHaveText(`Lås opp ${name} for 500`);
  // the primary buys it through the game's own purchase
  await pop.locator('.glSd-primary').click();
  await expect.poll(() => js<number>(page, 'return gl27E().balance')).toBe(before - 500);
  await expect(pop.locator('.gsp-row').filter({ has: page.locator('.gsp-name', { hasText: new RegExp(`^${name}$`) }) })).toHaveAttribute('data-kind', 'on');
  await expect(pop.locator('.glSd-primary')).toHaveCount(0);
  expect(errors).toEqual([]);
});
