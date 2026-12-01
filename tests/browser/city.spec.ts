import { test, expect } from '@playwright/test';

const T = (page: any, js: string) => page.evaluate(js);

test('the living Quay: earn shards, restore a building, play a workshop lantern', async ({ page }) => {
  // A long journey (two lanterns, two restorations, a forged workshop lantern): give slow CI runners room.
  test.setTimeout(180000);
  const errors: string[] = [];
  page.on('pageerror', (e: Error) => errors.push(e.message));
  await page.goto('/?test');
  await page.locator('#tabCity').click();
  await expect(page.locator('#harbourCanvas')).toBeVisible();
  await expect(page.locator('#wallet')).toContainText('0');
  await expect(page.locator('[data-building]')).toHaveCount(3);

  // A locked restoration explains what is missing.
  await page.locator('[data-building="inn"]').click();
  await expect(page.locator('#bsheet')).toBeVisible();
  await expect(page.locator('#bRestore')).toBeDisabled();
  await expect(page.locator('#bRestore')).toContainText('more shards');
  await page.locator('#bsheetClose').click();

  // Light the first lantern: rewards are shown and paid into the wallet.
  await page.locator('#bContinue').click();
  for (let i = 0; i < 12; i++) { const n = page.locator('#cNext'); if (!await n.isVisible()) break; await n.click(); }
  await T(page, 'for (const c of __t.sol()) __t.tap(c)');
  await expect(page.locator('#win .reward')).toBeVisible({ timeout: 15000 });
  await expect(page.locator('#win .reward')).toContainText('Lantern lit');
  const earned = (await T(page, '__t.city()')).wallet.shards;
  expect(earned).toBeGreaterThan(0);
  expect(earned).toBeLessThan(20); // a small pane pays a small reward
  await page.locator('#wHang').click();
  await expect(page.locator('#shelf')).toBeVisible();
  await page.locator('#tabCity').click();
  await expect(page.locator('#wallet')).toContainText(String(earned));
  await T(page, `__t.give(${40 - earned})`);

  // Restore the inn: tier 2, wallet spent, persists after reload.
  await page.locator('[data-building="inn"]').click();
  await expect(page.locator('#bRestore')).toBeEnabled();
  await page.locator('#bRestore').click();
  await expect(page.locator('.restored')).toContainText('Open inn', { timeout: 5000 });
  expect((await T(page, '__t.city()')).tiers.inn).toBe(2);
  await page.reload();
  await page.locator('#tabCity').click();
  expect((await T(page, '__t.city()'))).toMatchObject({ tiers: { inn: 2 }, wallet: { shards: 0 } });

  // The glassworks unlocks workshop lanterns, which open as playable lanterns.
  await T(page, '__t.give(60)');
  await page.locator('[data-building="glassworks"]').click();
  await page.locator('#bRestore').click();
  // Wait for the restoration itself (state), not a fixed delay, so slow runners stay stable.
  await expect.poll(async () => (await T(page, '__t.city()')).tiers.glassworks, { timeout: 15000 }).toBe(2);
  await page.locator('[data-building="glassworks"]').click();
  await expect(page.locator('[data-ws]')).toHaveCount(3);
  await page.locator('[data-ws="ws-1"]').click();
  await expect(page.locator('#title')).toHaveText('Kiln Spark', { ignoreCase: true, timeout: 10000 });
  for (let i = 0; i < 12; i++) { const n = page.locator('#cNext'); if (!await n.isVisible()) break; await n.click(); }
  await T(page, 'for (const c of __t.sol()) __t.tap(c)');
  await expect(page.locator('#win .reward')).toContainText('Workshop lantern', { timeout: 15000 });
  await page.locator('#wShelf').click();
  await expect(page.locator('#shelf')).toBeVisible();
  expect(errors).toEqual([]);
});
