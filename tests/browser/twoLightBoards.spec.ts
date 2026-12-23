import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

// The generated Klassisk two-light boards (scripts/legacy/two-light-klassisk.json) load in the
// game with their new layout, and lighting their solution finishes the board.
type Plan = { family: number; kind: 'flat' | 'cube'; boards: Record<string, { map?: number[]; regions?: number[]; solution: number[] }>; chapters: string[][] };
const plans = ['two-light-klassisk.json', 'two-light-kuber.json', 'two-light-sylindre.json', 'two-light-sfaerer.json', 'two-light-formbrett.json'].map((f) => JSON.parse(readFileSync('scripts/legacy/' + f, 'utf8')) as Plan);

test('generated two-light boards play to the end', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./');
  await page.waitForFunction(() => (window as any).GLBuild && typeof (window as any).chapters35 === 'function', null, { timeout: 90_000 });
  for (const plan of plans) {
    const chapters = await page.evaluate((f) => new Function('f', 'return GL27_DATA.chapters.filter(c=>c.family===f).map(c=>c.keys)')(f), plan.family);
    expect(chapters).toEqual(plan.chapters);
    for (const [key, b] of Object.entries(plan.boards)) {
      const r = await page.evaluate(
        ([key, sol]) => {
          const g = (code: string, ...a: unknown[]) => new Function('a', code)(a);
          if (!g('return switchBoard(a[0])', key)) return { ok: false, finished: false, regions: [] as number[] };
          // a cube has six faces of 16 cells; global ids are face*16+cell
          const faces = (g('return lantern?lantern.faces.length:1') as number) || 1;
          const regions: number[] = [];
          for (let f = 0; f < faces; f++) {
            if (faces > 1) g('focusFace(a[0])', f);
            regions.push(...(g('return cells.map(c=>c.region)') as number[]));
            for (const id of sol as number[]) if (Math.floor(id / (faces > 1 ? 16 : 1e9)) === f) g('const c=cells[a[0]];if(choose(c,true))commit(c)', faces > 1 ? id - 16 * f : id);
          }
          return { ok: true, finished: g('return finishLatched') as boolean, regions };
        },
        [key, b.solution] as const,
      );
      expect(r.ok, key).toBe(true);
      expect(r.finished, key).toBe(true);
      // the board drawn is the new layout (region ids may be renumbered by the game, so compare the partition)
      const m = (b.map ?? b.regions)!;
      const same = (a: number[]) => a.length === m.length && a.every((v, i) => a.every((w, j) => (v === w) === (m[i] === m[j])));
      expect(same(r.regions), key).toBe(true);
    }
  }
  expect(errors).toEqual([]);
});

test('Ett lys chapters use the rising order', async ({ page }) => {
  const plan = JSON.parse(readFileSync('scripts/legacy/one-light-order.json', 'utf8')).families as Record<string, string[][]>;
  await page.goto('./');
  await page.waitForFunction(() => (window as any).GLBuild, null, { timeout: 90_000 });
  const got = await page.evaluate(() => new Function('return GL27_DATA.chapters.filter(c=>c.family<8).map(c=>[c.family,c.chapter,c.keys])')());
  for (const [f, c, keys] of got as [number, number, string[]][]) expect(keys, f + ':' + c).toEqual(plan[String(f)][c - 1]);
});
