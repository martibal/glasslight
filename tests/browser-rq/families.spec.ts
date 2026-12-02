import {test, expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {boot, choose, solveWithHints} from './helpers';

const bank = JSON.parse(readFileSync(new URL('../../src/rq/data/bank.json', import.meta.url), 'utf8'));
const playable: any[] = bank.tasks.filter((t: any) => t.family !== 'X00');
for (const t of playable) {
  test(`${t.id} ${t.title}: choose, play with real input, light the lantern`, async ({page}) => {
    test.setTimeout(t.family === 'X06' ? 420000 : 180000);
    const {errors, external} = await boot(page);
    await choose(page, t.id);
    await expect(page.locator('#title')).toHaveText(t.title);
    await expect(page.locator('#ruleSummary')).toContainText(t.goal);
    const moves = await solveWithHints(page, t.family);
    expect(moves).toBeGreaterThan(0);
    await expect(page.locator('#win .card')).toContainText('Lantern lit', {timeout: 8000});
    await expect(page.locator('#win .card')).toContainText(t.title);
    expect(errors).toEqual([]);
    expect(external).toEqual([]);
  });
}
