import { expect, test } from '@playwright/test';

test.use({ locale: 'nb-NO' });

// Explore: one screen per family. Klassisk shows its window, a pane picks the chapter and the
// boards sit right under it; swiping changes family.
test('explore: family, chapter and board on one screen', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewportSize({ width: 412, height: 892 });
  await page.goto('./');
  await page.waitForFunction(() => typeof (window as any).chapters35 === 'function' && (window as any).GLBuild, null, { timeout: 90_000 });
  await page.evaluate(() => {
    const w = document.getElementById('glWelcomeV3') as HTMLDialogElement | null;
    w?.close?.();
    w?.remove();
    // a player in chapter 3 of Klassisk: two chapters solved, four boards of the third
    const e = new Function('return gl27E()')();
    const cs = new Function('return GL27_DATA.chapters.filter(c=>c.family===0)')();
    for (const c of cs.slice(0, 2)) for (const k of c.keys) e.ranks[k] = 3;
    for (const k of cs[2].keys.slice(0, 4)) e.ranks[k] = 2;
    e.lastBoard = cs[2].keys[3];
    (window as any).chapters35();
  });
  const ex = page.locator('#glExplore');
  await expect(ex).toBeVisible();
  await expect(ex.locator('h2')).toHaveText('Klassiske brett');
  await expect(ex.locator('h3')).toHaveText('Kapittel 3');
  await expect(ex.locator('.glEx-board')).toHaveCount(10);
  await expect(ex.locator('.glEx-board.next')).toHaveText('5');
  await expect(ex.locator('.glEx-go')).toHaveText('Fortsett med brett 5');
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'test-results/explore-klassisk.png' });

  // a pane changes the chapter and its boards
  await ex.locator('.glCw-pane[data-i="0"]').click({ force: true });
  await expect(ex.locator('h3')).toHaveText('Kapittel 1');
  await expect(ex.locator('.glEx-board.solved')).toHaveCount(10);

  // swipe to the next family
  await ex.locator('.glEx-next').click();
  await expect(ex.locator('h2')).not.toHaveText('Klassiske brett');
  await expect(ex.locator('.glEx-ch').first()).toBeVisible();
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'test-results/explore-other.png' });

  // two lights
  await ex.locator('.glEx-modes button').nth(1).click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'test-results/explore-two.png' });

  // a board starts the game in one tap, and leaving the game comes back here
  await ex.locator('.glEx-modes button').nth(0).click();
  await ex.locator('.glEx-prev').click();
  await expect(ex.locator('h3')).toHaveText('Kapittel 1'); // the chapter is remembered
  await ex.locator('.glCw-pane[data-i="2"]').click({ force: true });
  await ex.locator('.glEx-board.next').click();
  await expect(page.locator('#glExplore')).toHaveCount(0);
  expect(await page.evaluate(() => typeof new Function('return glA4MenuReturn')())).toBe('function');
  await page.evaluate(() => new Function('glA4MenuReturn()')());
  await expect(page.locator('#glExplore')).toBeVisible();
  await expect(page.locator('#glExplore h2')).toHaveText('Klassiske brett');
  expect(errors).toEqual([]);
});
