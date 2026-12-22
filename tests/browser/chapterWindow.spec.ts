import { expect, test } from '@playwright/test';

test.use({ locale: 'nb-NO' });

// Explore lists the families with their board shapes; a family shows its chapters and the
// boards straight away. The window is a picture of progress: on request, and when a chapter is lit.
test('explore: families, chapters and boards', async ({ page }) => {
  test.setTimeout(360_000); // board pictures are drawn by the game's renderer: slow without a GPU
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
    for (const k of cs[2].keys.slice(0, 9)) e.ranks[k] = 2;
    e.lastBoard = cs[2].keys[8];
    (window as any).chapters35();
  });
  const ex = page.locator('#glExplore');
  await expect(ex.locator('.glEx-card')).toHaveCount(12);

  // family: straight to the boards of the current chapter
  await ex.locator('.glEx-card').first().click();
  await expect(ex.locator('h2')).toHaveText('Klassiske brett', { timeout: 60_000 });
  await expect(ex.locator('.glEx-chip[aria-selected="true"]')).toHaveText('3');
  await expect(ex.locator('.glEx-board')).toHaveCount(10);
  await expect(ex.locator('.glEx-go')).toHaveText('Fortsett med brett 10');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'test-results/explore-family.png' });

  // the window on request
  await ex.locator('.glEx-see').click();
  await expect(ex.locator('.glEx-windowView')).toBeVisible();
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'test-results/explore-window.png' });
  await ex.locator('.glEx-windowView .glEx-go').click();
  await expect(ex.locator('.glEx-windowView')).toHaveCount(0);

  // the last board of chapter 3: back from it, the window lights the chapter
  await ex.locator('.glEx-board.next').click();
  await expect(page.locator('#glExplore')).toHaveCount(0);
  await page.evaluate(() => {
    const e = new Function('return gl27E()')();
    const c = new Function('return GL27_DATA.chapters.filter(c=>c.family===0)')()[2];
    e.ranks[c.keys[9]] = 3;
    new Function('glA4MenuReturn()')();
  });
  await expect(page.locator('#glExplore .glEx-windowView h2')).toHaveText('Kapittel 3 er tent', { timeout: 60_000 });
  await page.waitForTimeout(3500);
  await page.screenshot({ path: 'test-results/explore-lit.png' });
  expect(errors).toEqual([]);
});

test('Formbrett has its own window with nine panes', async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 412, height: 892 });
  await page.goto('./');
  await page.waitForFunction(() => typeof (window as any).chapters35 === 'function' && (window as any).GLBuild, null, { timeout: 90_000 });
  await page.evaluate(() => {
    const w = document.getElementById('glWelcomeV3') as HTMLDialogElement | null;
    w?.close?.();
    w?.remove();
    (window as any).chapters35();
  });
  const ex = page.locator('#glExplore');
  await ex.locator('.glEx-card').nth(1).click();
  await expect(ex.locator('h2')).toHaveText('Formede brett', { timeout: 60_000 });
  await ex.locator('.glEx-see').click();
  const view = ex.locator('.glEx-windowView');
  await expect(view).toBeVisible();
  await expect(view.locator('.glCw-pane')).toHaveCount(9);
  await expect(view.locator('img.glCw-base')).toHaveAttribute('src', /media\/window\/formbrett\/s0\.webp/);
  await page.waitForTimeout(800);
  await page.screenshot({ path: 'test-results/formbrett-window.png' });
});
