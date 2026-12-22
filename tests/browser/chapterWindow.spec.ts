import { expect, test } from '@playwright/test';

test.use({ locale: 'nb-NO' });

// Explore lists the families with their board shapes. A family shows its chapters large; a
// chapter opens its boards in a sheet. Continue starts the next board straight away.
test('explore: families, chapters and boards', async ({ page }) => {
  // board pictures are drawn by the game's renderer; without a GPU (CI) that is slow
  test.setTimeout(360_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewportSize({ width: 412, height: 892 });
  await page.goto('./');
  await page.waitForFunction(() => typeof (window as any).chapters35 === 'function' && (window as any).GLBuild, null, { timeout: 90_000 });
  await page.evaluate(() => {
    const w = document.getElementById('glWelcomeV3') as HTMLDialogElement | null;
    w?.close?.();
    w?.remove();
    const e = new Function('return gl27E()')();
    const cs = new Function('return GL27_DATA.chapters.filter(c=>c.family===0)')();
    for (const c of cs.slice(0, 2)) for (const k of c.keys) e.ranks[k] = 3;
    for (const k of cs[2].keys.slice(0, 4)) e.ranks[k] = 2;
    e.lastBoard = cs[2].keys[3];
    (window as any).chapters35();
  });
  const ex = page.locator('#glExplore');
  await expect(ex.locator('h2')).toHaveText('Utforsk');
  await expect(ex.locator('.glEx-card')).toHaveCount(12);

  await ex.locator('.glEx-card').first().click();
  await expect(ex.locator('h2')).toHaveText('Klassiske brett', { timeout: 60_000 });
  await expect(ex.locator('.glEx-under .glEx-status')).toContainText('2 av 7 kapitler fullført');
  await expect(ex.locator('.glEx-under .glEx-go')).toHaveText('Fortsett: kapittel 3, brett 5');
  await expect(ex.locator('.glEx-sheet')).toBeHidden();
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'test-results/explore-family.png' });

  // a pane opens the chapter's boards
  await ex.locator('.glCw-pane[data-i="2"]').click({ force: true });
  await expect(ex.locator('.glEx-sheet h3')).toHaveText('Kapittel 3');
  await expect(ex.locator('.glEx-board')).toHaveCount(10);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'test-results/explore-sheet.png' });
  // back closes the sheet first
  await ex.locator('.glEx-back').evaluate((b: HTMLButtonElement) => b.click());
  await expect(ex.locator('.glEx-sheet')).toBeHidden();

  // another family: chapters as numerals under its picture
  await ex.locator('.glEx-back').evaluate((b: HTMLButtonElement) => b.click());
  await ex.locator('.glEx-card').nth(1).click();
  await expect(ex.locator('h2')).toHaveText('Formede brett', { timeout: 60_000 });
  await page.screenshot({ path: 'test-results/explore-other.png' });
  await ex.locator('.glEx-chip').first().click();
  await ex.locator('.glEx-board.next').click();
  await expect(page.locator('#glExplore')).toHaveCount(0);
  await page.evaluate(() => new Function('glA4MenuReturn()')());
  await expect(page.locator('#glExplore .glEx-sheet h3')).toHaveText('Kapittel 1', { timeout: 60_000 });
  expect(errors).toEqual([]);
});
