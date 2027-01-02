import { expect, test } from '@playwright/test';

// A fake Google Play: two products, purchases succeed, consumed tokens are recorded.
const fakePlay = () => {
  const state = { consumed: [] as string[], n: 0, owned: [] as object[] };
  (window as any).__fakePlay = state;
  (window as any).__GL_FAKE_BILLING__ = {
    products: async () => ({
      products: [
        { id: 'lumen_small', title: 'Small', price: 'NOK 29,00' },
        { id: 'lumen_medium', title: 'Medium', price: 'NOK 79,00' },
        { id: 'lumen_large', title: 'Large', price: 'NOK 179,00' },
      ],
    }),
    buy: async ({ id }: { id: string }) => {
      state.n++;
      return { purchases: [{ orderId: 'GPA.test-' + state.n, token: 'token-' + state.n, products: [id], state: 'purchased' }] };
    },
    owned: async () => ({ purchases: state.owned }),
    consume: async ({ token }: { token: string }) => void state.consumed.push(token),
    acknowledge: async ({ token }: { token: string }) => void state.consumed.push('ack:' + token),
    addListener: async () => ({ remove: async () => {} }),
  };
};

const balance = (page: import('@playwright/test').Page) => page.evaluate(() => new Function('return gl27E().balance')() as number);

test('a Play purchase books lumen once, survives a reload and is consumed', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(fakePlay);
  await page.goto('./');
  await page.waitForFunction(() => (window as any).GLPlayBilling, null, { timeout: 90_000 });
  await page.evaluate(() => {
    const w = document.getElementById('glWelcomeV3') as HTMLDialogElement | null;
    w?.close?.();
    w?.remove();
  });
  const before = await balance(page);

  await page.evaluate(() => new Function('gl27Store()')());
  const buttons = page.locator('.glPlayPacks button');
  await expect(buttons).toHaveCount(3);
  const medium = buttons.nth(1);
  await expect(medium).toHaveText('NOK 79,00');
  await page.screenshot({ path: 'test-results/store-play.png' });
  await medium.click(); // first tap asks to confirm
  await medium.click();
  await expect.poll(() => balance(page)).toBe(before + 3000);
  expect(await page.evaluate(() => (window as any).__fakePlay.consumed)).toEqual(['token-1']);

  // Play reports the same purchase again on the next start: no second grant, consumed again.
  await page.reload();
  await page.waitForFunction(() => (window as any).GLPlayBilling, null, { timeout: 90_000 });
  expect(await balance(page)).toBe(before + 3000);
  const replay = await page.evaluate(async () => {
    (window as any).__fakePlay.owned = [{ orderId: 'GPA.test-1', token: 'token-1', products: ['lumen_medium'], state: 'purchased' }];
    await (window as any).GLPlayBilling.refresh();
    return { balance: new Function('return gl27E().balance')(), consumed: (window as any).__fakePlay.consumed };
  });
  expect(replay.balance).toBe(before + 3000);
  expect(replay.consumed).toEqual(['token-1']);
  expect(errors).toEqual([]);
});

test('remove ads is kept, and a store without Play says so (T6.8)', async ({ page }) => {
  await page.addInitScript(() => {
    const state = { consumed: [] as string[] };
    (window as any).__fakePlay = state;
    (window as any).__GL_FAKE_BILLING__ = {
      products: async () => ({ products: [{ id: 'remove_ads', title: 'Remove ads', price: 'NOK 69,00' }] }),
      buy: async ({ id }: { id: string }) => ({ purchases: [{ orderId: 'GPA.ra', token: 'token-ra', products: [id], state: 'purchased' }] }),
      owned: async () => ({ purchases: [] }),
      consume: async ({ token }: { token: string }) => void state.consumed.push(token),
      acknowledge: async ({ token }: { token: string }) => void state.consumed.push('ack:' + token),
      addListener: async () => ({ remove: async () => {} }),
    };
  });
  await page.goto('./');
  await page.waitForFunction(() => (window as any).GLPlayBilling, null, { timeout: 90_000 });
  await page.evaluate(() => {
    const w = document.getElementById('glWelcomeV3') as HTMLDialogElement | null;
    w?.close?.();
    w?.remove();
  });
  await page.evaluate(() => new Function('gl27Store()')());
  const b = page.locator('.glPlayPacks button');
  await expect(b).toHaveText('NOK 69,00');
  await b.click();
  await b.click();
  await expect.poll(() => page.evaluate(() => new Function('return gl27E().entitlements.remove_ads')())).toBe(true);
  expect(await page.evaluate(() => (window as any).__fakePlay.consumed)).toEqual(['ack:token-ra']);
});

test('a store whose products cannot be fetched shows that it is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    (window as any).__GL_FAKE_BILLING__ = {
      products: async () => {
        throw new Error('offline');
      },
      buy: async () => ({ purchases: [] }),
      owned: async () => ({ purchases: [] }),
      consume: async () => {},
      acknowledge: async () => {},
      addListener: async () => ({ remove: async () => {} }),
    };
  });
  await page.goto('./');
  await page.waitForFunction(() => (window as any).GLPlayBilling, null, { timeout: 90_000 });
  await page.waitForTimeout(300);
  await page.evaluate(() => new Function('gl27Store()')());
  await expect(page.locator('.glPlayPacks')).toContainText(/Butikken er ikke tilgjengelig|The store is not available/);
});
