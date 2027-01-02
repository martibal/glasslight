import { expect, test } from '@playwright/test';

test.use({ locale: 'nb-NO' });

// A player in chapter 2 of Klassisk: a locked board asks to be bought (above the explore screen),
// an open board starts, and back from the board returns to the same family and chapter.
test('explore: locked board, play, and back from the board', async ({ page }) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewportSize({ width: 412, height: 892 });
  await page.goto('./');
  await page.waitForFunction(() => typeof (window as any).chapters35 === 'function' && (window as any).GLBuild, null, { timeout: 90_000 });
  await page.waitForTimeout(2500);
  // close the welcome the way a player does, so the game's back handling is as on the phone
  for (let i = 0; i < 6; i++) {
    const b = page.locator('#glWelcomeV3[open] button').filter({ hasText: /Start|Begynn|Spill|Fortsett|Hopp|OK|Kom i gang|Tenn/i }).first();
    if (!(await b.isVisible().catch(() => false))) break;
    await b.click();
    await page.waitForTimeout(800);
  }
  await page.evaluate(() => {
    const e = new Function('return gl27E()')();
    const cs = new Function('return GL27_DATA.chapters.filter(c=>c.family===0)')();
    for (const k of cs[0].keys) e.ranks[k] = 3;
    for (const k of cs[1].keys.slice(0, 6)) e.ranks[k] = 3;
    e.played[cs[1].keys[6]] = true;
    e.lastBoard = cs[1].keys[6];
    e.menu25.resume = { key: cs[1].keys[6], mode: 'normal', day: null };
    (window as any).chapters35();
  });
  const ex = page.locator('#glExplore');
  await ex.locator('.glEx-card').first().click();
  await expect(ex.locator('.glEx-chip[aria-selected="true"]')).toHaveText('2', { timeout: 60_000 });

  // board 8 is locked: the purchase sheet shows above explore
  await ex.locator('.glEx-board').nth(7).click();
  await expect(page.locator('#gl19Dialog')).toBeVisible();
  await page.locator('#gl19Dialog button:visible').last().click({ timeout: 15_000 });
  await expect(page.locator('#gl19Dialog')).toBeHidden();

  // board 7 starts
  await ex.locator('.glEx-board').nth(6).click();
  await expect.poll(() => page.evaluate(() => new Function('return screen35')()), { timeout: 60_000 }).toBe('game');

  // back from the board: the same family and chapter, not the old chapter view
  await page.evaluate(() => new Function('gl12BackAction()')());
  await expect(page.locator('#glExplore h2')).toHaveText('Klassiske brett', { timeout: 60_000 });
  await expect(page.locator('#glExplore .glEx-chip[aria-selected="true"]')).toHaveText('2');

  // chapter 5 opens with lumen, together with the locked chapters before it
  await page.evaluate(() => (new Function('return gl27E()')().balance = 100000));
  await page.locator('#glExplore .glEx-chip').nth(4).click();
  const buy = page.locator('#glExplore .glEx-go');
  await expect(buy).toContainText('Åpne kapittel 3 til 5 for');
  await buy.click();
  await page.locator('#gl19Primary').click();
  await expect(page.locator('#glExplore .glEx-chip[aria-selected="true"]')).toHaveText('5', { timeout: 30_000 });
  await expect(page.locator('#glExplore .glEx-status')).toContainText('0 av 10 brett løst');
  expect(errors).toEqual([]);
});
