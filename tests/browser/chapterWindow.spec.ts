import { expect, test } from '@playwright/test';

test.use({ locale: 'nb-NO' });

// Klassisk opens on the chapter window; a pane chooses the chapter; back leads to the family list.
test('Klassisk opens on the chapter window', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewportSize({ width: 412, height: 892 });
  await page.goto('./');
  await page.waitForFunction(() => typeof (window as any).levels35 === 'function' && (window as any).GLBuild, null, { timeout: 90_000 });
  await page.evaluate(() => {
    const w = document.getElementById('glWelcomeV3') as HTMLDialogElement | null;
    w?.close?.();
    w?.remove();
    // a player in chapter 3: two chapters solved, four boards of the third
    const e = new Function('return gl27E()')();
    const cs = new Function('return GL27_DATA.chapters.filter(c=>c.family===0)')();
    for (const c of cs.slice(0, 2)) for (const k of c.keys) e.ranks[k] = 3;
    for (const k of cs[2].keys.slice(0, 4)) e.ranks[k] = 2;
    (window as any).levels35(0);
  });
  // the family intro may come first: let it through
  for (let i = 0; i < 6 && !(await page.locator('#glChapterWindow').isVisible()); i++) {
    const intro = page.locator('dialog[open] button').filter({ hasText: /Start|Begynn|Fortsett|Continue|OK|Spill|Play/i }).first();
    if (await intro.isVisible().catch(() => false)) await intro.click();
    await page.waitForTimeout(400);
  }
  const win = page.locator('#glChapterWindow');
  await expect(win).toBeVisible();
  await expect(win.locator('h2')).toHaveText('Klassiske brett');
  await expect(win.locator('.glCw-sub')).toHaveText('2 av 7 kapitler tent');
  await expect(win.locator('h3')).toHaveText('Kapittel 3');
  await expect(win.locator('.glCw-go')).toHaveText('Fortsett med brett 5');
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'test-results/chapter-window.png' });

  // tap chapter 1: lit
  await win.locator('.glCw-pane[data-i="0"]').click({ force: true });
  await expect(win.locator('h3')).toHaveText('Kapittel 1');
  await expect(win.locator('.glCw-l2')).toHaveText('Kapitlet er tent');
  await expect(win.locator('.glCw-hint')).toBeHidden();
  // tap chapter 5: locked
  await win.locator('.glCw-pane[data-i="4"]').click({ force: true });
  await expect(win.locator('.glCw-l1')).toHaveText('Ikke åpnet ennå');
  await page.screenshot({ path: 'test-results/chapter-window-locked.png' });

  // all boards of chapter 3: the chapter view, whose back returns to the window
  await win.locator('.glCw-pane[data-i="2"]').click({ force: true });
  await win.locator('.glCw-more').click();
  await expect(win).toHaveCount(0);
  await expect(page.locator('#u3-main')).toBeVisible();
  await page.locator('.u3-back').evaluate((b: HTMLButtonElement) => b.click());
  await expect(page.locator('#glChapterWindow')).toBeVisible();
  // and the window's back leaves for the family list
  await page.locator('#glChapterWindow .glCw-back').evaluate((b: HTMLButtonElement) => b.click());
  await expect(page.locator('#glChapterWindow')).toHaveCount(0);
  expect(errors).toEqual([]);
});
