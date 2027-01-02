import { expect, test, type Page } from '@playwright/test';

// T0.1 and T0.2: the About screen shows version, commit and build, and a long press on the value
// opens the measurement view, which records a board and can be turned off again.
test.use({ locale: 'nb-NO' });
const js = <T = unknown>(page: Page, code: string) => page.evaluate((c) => new Function(c)(), code) as Promise<T>;
async function boot(page: Page) {
  await page.waitForFunction(() => (window as any).GLBuild && typeof (window as any).gl27Enter === 'function', null, { timeout: 90_000 });
  await page.waitForTimeout(1500);
  for (let i = 0; i < 8 && (await page.locator('#glWelcomeV3[open]').count()); i++) {
    await page.locator('#glWelcomeV3[open] button:visible').last().click();
    await page.waitForTimeout(600);
  }
}

test('version line, long press and a measured board', async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 412, height: 892 });
  await page.goto('./');
  await boot(page);

  const about = await js<{ version: string; sha: string; revision: string }>(page, 'return window.GLBuild.about');
  expect(about.version).toMatch(/^\d+\.\d+\.\d+/);
  expect(about.sha).toMatch(/^([0-9a-f]{7}|lokal)$/);
  expect(await js<number | null>(page, "return JSON.parse(localStorage.getItem('Glasslight.Diagnostics')||'{}').startMs ?? null")).toBeGreaterThan(0);

  await js(page, 'glP33About()');
  const value = page.locator('.glP33InfoRow strong').first();
  await expect(value).toHaveText(about.version + ' (' + about.revision + ')');
  await expect(value).not.toContainText('·');

  // a short tap does not open the view, a long press does
  await value.click();
  await page.waitForTimeout(900);
  await expect(page.locator('#glDiag')).toHaveCount(0);
  const box = (await value.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(900);
  await page.mouse.up();
  const sheet = page.locator('#glDiag[open]');
  // Android's long press arrives as contextmenu, and the value cannot be selected as text
  await expect(sheet).toBeVisible();
  await js(page, "document.getElementById('glDiag').close()");
  await expect(page.locator('#glDiag')).toHaveCount(0);
  expect(await value.evaluate((e) => getComputedStyle(e).userSelect)).toBe('none');
  await value.dispatchEvent('contextmenu');
  await expect(sheet).toBeVisible();
  await expect(sheet).toContainText('Måling er av.');
  await expect(sheet.locator('pre')).toContainText('Commit: ' + about.sha);
  await expect(sheet.locator('pre')).toContainText('Start til meny:');
  expect(await sheet.locator('.gl-primary').count()).toBe(1);

  await sheet.locator('.gl-primary').click();
  await expect(sheet).toContainText('Måling er på.');
  await sheet.locator('.glDiag-icon[aria-label="Tilbake"]').click({ force: true });
  await expect(page.locator('#glDiag')).toHaveCount(0);

  // play a board for a few seconds, then go back: the board is a measured segment
  const key = await js<string>(page, 'return GL27_DATA.chapters.find(c=>c.family===0&&c.chapter===1).keys[0]');
  await js(page, "window.dispatchEvent(new PointerEvent('pointerup',{isPrimary:true}))");
  await js(page, `gl27Enter(${JSON.stringify(key)})`);
  await page.waitForFunction(() => (window as any).glDiag.where().playing, null, { timeout: 30_000 });
  await page.waitForTimeout(3000);
  await js(page, 'openHome35()');
  await page.waitForTimeout(800);
  const rows = await js<{ label: string; frames: number; fps: number | null; readyMs: number | null }[]>(page, "return JSON.parse(localStorage.getItem('Glasslight.Diagnostics')).rows");
  const board = rows.find((r) => r.label.includes(key));
  expect(board, JSON.stringify(rows)).toBeTruthy();
  expect(board!.frames).toBeGreaterThan(10);
  expect(board!.fps).toBeGreaterThan(0);
  expect(board!.readyMs).not.toBeNull();
  expect(await js<string>(page, 'return glDiag.report()')).toContain(key);

  // measuring off puts the browser's scheduler back
  await js(page, 'glDiag.setMeasuring(false)');
  expect(await js<boolean>(page, "return localStorage.getItem('Glasslight.Diagnostics.On')==='0'")).toBe(true);
  expect(await js<boolean>(page, 'return /native code/.test(String(window.requestAnimationFrame))')).toBe(true);
});
