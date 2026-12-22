import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

// The generated Klassisk two-light boards (scripts/legacy/two-light-klassisk.json) load in the
// game with their new layout, and lighting their solution finishes the board.
const plan = JSON.parse(readFileSync('scripts/legacy/two-light-klassisk.json', 'utf8')) as {
  boards: Record<string, { map: number[]; solution: number[] }>;
  chapters: string[][];
};

test('generated two-light boards play to the end', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./');
  await page.waitForFunction(() => (window as any).GLBuild && typeof (window as any).chapters35 === 'function', null, { timeout: 90_000 });
  const chapters = await page.evaluate(() => new Function('return GL27_DATA.chapters.filter(c=>c.family===8).map(c=>c.keys)')());
  expect(chapters).toEqual(plan.chapters);
  for (const [key, b] of Object.entries(plan.boards)) {
    const r = await page.evaluate(
      ([key, sol]) => {
        const g = (code: string, ...a: unknown[]) => new Function('a', code)(a);
        if (!g('return switchBoard(a[0])', key)) return { ok: false, why: 'switch' };
        const regions = g('return cells.map(c=>c.region)') as number[];
        for (const id of sol as number[]) g('const c=cells[a[0]];if(choose(c,true))commit(c)', id);
        return { ok: true, finished: g('return finishLatched') as boolean, regions };
      },
      [key, b.solution] as const,
    );
    expect(r.ok, key).toBe(true);
    expect(r.finished, key).toBe(true);
    // the board drawn is the new layout (region ids may be renumbered by the game, so compare the partition)
    const same = (a: number[], m: number[]) => a.every((v, i) => a.every((w, j) => (v === w) === (m[i] === m[j])));
    expect(same(r.regions!, b.map), key).toBe(true);
  }
  expect(errors).toEqual([]);
});
