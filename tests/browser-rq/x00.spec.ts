import {test, expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {boot, choose} from './helpers';

const qa = JSON.parse(readFileSync(new URL('../rq/qa-bank.json', import.meta.url), 'utf8'));
// X00 runs on the unchanged native 0.6.0 engine; this plays each native board with real taps.
for (const id of ['X00-01', 'X00-02', 'X00-03', 'X00-04']) {
  test(`${id}: native board played to the end on the 0.6.0 engine`, async ({page}) => {
    test.setTimeout(150000);
    const {errors, external} = await boot(page);
    await choose(page, id);
    const meta = qa[id].meta, given = new Set<number>(meta.campaignBoard.given ?? []), n = meta.campaignBoard.n;
    const cells: number[] = meta.solutionCells.filter((c: number) => !given.has(c));
    for (const c of cells) {
      const face = Math.floor(c / (n * n));
      await page.evaluate(f => (window as any).__rqx00.turnTo(f), face); await page.waitForTimeout(120);
      const [x, y] = await page.evaluate(i => (window as any).__rqx00.screenOf(i), c);
      await page.mouse.click(x, y); await page.waitForTimeout(80);
    }
    const st = await page.evaluate(() => (window as any).__rqx00.state());
    expect(st.solved).toBe(true);
    await expect(page.locator('#win .card')).toContainText('Lantern lit', {timeout: 8000});
    await expect(page.locator('#rqList')).toBeVisible();
    expect(errors).toEqual([]); expect(external).toEqual([]);
  });
}
test('X00 hint and undo/reset are the native ones and are counted for the evaluation', async ({page}) => {
  await boot(page); await choose(page, 'X00-01');
  const [x, y] = await page.evaluate(() => (window as any).__rqx00.screenOf(0));
  await page.mouse.click(x, y);
  await expect(page.locator('#bUndo')).toBeEnabled();
  await page.locator('#bUndo').click();
  await page.locator('#hint').click();
  expect((await page.evaluate(() => (window as any).__rqx00.state())).hints).toBe(1);
  await page.locator('#bBack').click();
  await expect(page.locator('#rqHome')).toBeVisible();
  const rec = await page.evaluate(() => JSON.parse(localStorage.getItem('glasslight-rq-x01-v1')!));
  expect(rec.tasks['X00-01'].hints[0]).toBe(1);
  expect(rec.tasks['X00-01'].undos).toBe(1);
});
