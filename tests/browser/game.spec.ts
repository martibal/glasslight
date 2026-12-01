import { test, expect } from '@playwright/test';

test('WebGL startup and campaign completion', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));

  await page.goto('/?test');
  await expect(page.locator('#shelf')).toBeVisible();
  await expect(page.locator('#pathView .stop.current')).toBeVisible();
  await expect(page.locator('#pathView .stop')).toHaveCount(300);
  expect(errors).toEqual([]);

  await page.locator('#bContinue').click();
  // #game contains fixed-position descendants and has no layout box itself.
  // Verify the actual mode and controls, not the container's dimensions.
  await expect(page.locator('#game')).not.toHaveAttribute('hidden', '');
  await expect(page.locator('#shelf')).toBeHidden();
  await expect(page.locator('#bBack')).toBeVisible();

  for (let i = 0; i < 12; i++) {
    const next = page.locator('#cNext');
    if (!await next.isVisible()) break;
    await next.click();
  }
  await expect(page.locator('#win')).toBeHidden();
  await expect(page.locator('#title')).toHaveText('Amber Light', {ignoreCase: true});
  expect(errors).toEqual([]);

  // Check WebGL initialization and the actual game state before solving.
  const started = await page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('#gl');
    const gl = canvas?.getContext('webgl2');
    const t = (window as any).__t;
    return { webgl: !!gl && !gl.isContextLost(), state: t.state() };
  });
  expect(started.webgl).toBe(true);
  expect(started.state.id).toBe('l001');
  expect(started.state.faces).toBe(1);
  expect(started.state.solved).toBe(false);

  await page.evaluate(() => {
    const t = (window as any).__t;
    for (const cell of t.sol()) t.tap(cell);
  });
  expect(await page.evaluate(() => (window as any).__t.state().solved)).toBe(true);
  await expect(page.locator('#wStay')).toBeVisible({timeout: 15000});
  await page.locator('#wStay').click();
  await page.locator('#bBack').click();
  await expect(page.locator('#wsub')).toContainText('1 of 300');
  await page.reload();
  await expect(page.locator('#wsub')).toContainText('1 of 300');
  await expect(page.locator('#bContinue')).toContainText('Tide Glow');
  expect(errors).toEqual([]);
});
