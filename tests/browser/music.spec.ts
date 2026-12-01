import { test, expect } from '@playwright/test';

const music = (page: any) => page.evaluate(() => (window as any).__t.music());

test('background music: starts on first tap, toggles, persists, separate from sound effects', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error: Error) => errors.push(error.message));
  await page.goto('/?test');
  await expect(page.locator('#shelf')).toBeVisible();
  await expect(page.locator('#tMusic')).toBeVisible();

  expect((await music(page)).playing).toBe(false);
  await page.locator('#wsub').click();
  await expect.poll(async () => (await music(page)).playing).toBe(true);
  await expect.poll(async () => (await music(page)).ctx).toBe('running');

  await page.locator('#tMusic').click();
  await expect(page.locator('#tMusic')).toHaveAttribute('aria-pressed', 'false');
  expect((await music(page)).playing).toBe(false);

  await page.reload();
  await page.locator('#wsub').click();
  await page.waitForTimeout(300);
  expect(await music(page)).toMatchObject({ playing: false, on: false });

  await page.locator('#tMusic').click();
  await expect.poll(async () => (await music(page)).playing).toBe(true);

  await page.locator('#tSound').click();
  await expect(page.locator('#tSound')).toHaveAttribute('aria-pressed', 'false');
  expect((await music(page)).playing).toBe(true);
  const saved = await page.evaluate(() => JSON.parse(JSON.parse(localStorage.getItem('glasslys-save-v2') || '{"data":"{}"}').data));
  expect(saved).toMatchObject({ sound: false, music: true });

  await page.locator('#bContinue').click();
  await expect(page.locator('#bBack')).toBeVisible();
  expect((await music(page)).playing).toBe(true);
  expect(errors).toEqual([]);
});
