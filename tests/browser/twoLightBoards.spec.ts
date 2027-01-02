import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

// The generated Klassisk two-light boards (scripts/legacy/two-light-klassisk.json) load in the
// game with their new layout, and lighting their solution finishes the board.
type Plan = {
  family: number;
  kind: 'flat' | 'cube';
  boards: Record<string, { map?: number[]; regions?: number[]; solution: number[] }>;
  chapters: string[][];
};
const plans = ['two-light-klassisk.json', 'two-light-kuber.json', 'two-light-sylindre.json', 'two-light-sfaerer.json', 'two-light-formbrett.json'].map(
  (f) => JSON.parse(readFileSync('scripts/legacy/' + f, 'utf8')) as Plan
);

test('generated two-light boards play to the end', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./');
  await page.waitForFunction(() => (window as any).GLBuild && typeof (window as any).chapters35 === 'function', null, { timeout: 90_000 });
  for (const plan of plans) {
    const chapters = await page.evaluate((f) => new Function('f', 'return GL27_DATA.chapters.filter(c=>c.family===f).map(c=>c.keys)')(f), plan.family);
    expect(chapters).toEqual(plan.chapters);
    // a Dagens board in a plan (fase 4) is not opened from a chapter; the daily tests play it
    const inChapters = new Set(chapters.flat());
    for (const [key, b] of Object.entries(plan.boards).filter(([k]) => inChapters.has(k))) {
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
          return {
            ok: true,
            finished: g('return finishLatched') as boolean,
            regions,
          };
        },
        [key, b.solution] as const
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
  await page.waitForFunction(() => (window as any).GLBuild, null, {
    timeout: 90_000,
  });
  const got = await page.evaluate(() => new Function('return GL27_DATA.chapters.filter(c=>c.family<8).map(c=>[c.family,c.chapter,c.keys])')());
  for (const [f, c, keys] of got as [number, number, string[]][]) expect(keys, f + ':' + c).toEqual(plan[String(f)][c - 1]);
});

test('Dagens To lys has a year of boards, and the new ones play to the end', async ({ page }) => {
  test.setTimeout(600_000);
  const extra = JSON.parse(readFileSync('scripts/legacy/daily-two-extra.json', 'utf8')).boards as { key: string; map: number[]; solution: number[] }[];
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./');
  await page.waitForFunction(() => (window as any).GLBuild && typeof (window as any).chapters35 === 'function', null, { timeout: 90_000 });
  const list = await page.evaluate(() => new Function('return {list:GL27_DATA.dailyTwo,start:GL27_DATA.dailyTwoStart}')());
  expect(list.list.length).toBe(365);
  expect(list.list.slice(90)).toEqual(extra.map((b) => b.key));
  // day 100 after the start gets the eleventh new board
  const day100 = await page.evaluate(
    (start) => new Function('s', "const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+100);const x=d.toISOString().slice(0,10);return G13.dailyTwoKey(x)")(start),
    list.start
  );
  expect(day100).toBe(extra[10]!.key);
  const bad: string[] = [];
  // the Dagens board replaced in fase 4 (B3) plays its new layout too
  const fase4 = Object.entries(plans[0]!.boards)
    .filter(([k]) => list.list.includes(k))
    .map(([key, b]) => ({ key, map: b.map!, solution: b.solution }));
  expect(fase4.map((b) => b.key)).toEqual(['R4daily2_classic_10_a1c6d4d0243395c8']);
  for (const b of [...extra, ...fase4]) {
    const r = await page.evaluate(
      ([key, sol]) => {
        const g = (code: string, ...a: unknown[]) => new Function('a', code)(a);
        if (!g('return switchBoard(a[0])', key)) return { ok: false, finished: false, regions: [] as number[] };
        const regions = g('return cells.map(c=>c.region)') as number[];
        for (const id of sol as number[]) g('const c=cells[a[0]];if(choose(c,true))commit(c)', id);
        return {
          ok: true,
          finished: g('return finishLatched') as boolean,
          regions,
        };
      },
      [b.key, b.solution] as const
    );
    const m = b.map;
    const same = r.regions.length === m.length && r.regions.every((v, i) => r.regions.every((w, j) => (v === w) === (m[i] === m[j])));
    if (!r.ok || !r.finished || !same) bad.push(b.key + ' ' + JSON.stringify({ ok: r.ok, finished: r.finished, same }));
  }
  expect(bad).toEqual([]);
  expect(errors).toEqual([]);
});

test('a new Dagens To lys board is played and paid through the daily flow', async ({ page }) => {
  test.setTimeout(240_000);
  const extra = JSON.parse(readFileSync('scripts/legacy/daily-two-extra.json', 'utf8')).boards as { key: string; solution: number[] }[];
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.clock.setFixedTime(new Date('2027-04-11T10:00:00')); // 120 days after the start: a new board
  await page.goto('./');
  await page.waitForFunction(() => (window as any).GLBuild && typeof (window as any).chapters35 === 'function', null, { timeout: 90_000 });
  await page.waitForTimeout(1500);
  const r = await page.evaluate(() =>
    new Function(`
      const e=gl27E();
      // the daily opens after chapter 3 of a family
      for(const c of GL27_DATA.chapters.filter(c=>c.family===0&&c.chapter<=3))for(const k of c.keys)e.ranks[k]=3;
      const d=e.lastDay,k=G13.dailyTwoKey(d),before=e.balance;
      gl27Enter(k,'daily2',d);
      if(boardKey!==k)return {k,d,opened:false};
      const B=BOARD_LIBRARY[k];for(const id of B.solutionIds){const c=cells[id];if(choose(c,true))commit(c);}
      return {k,d,opened:true,finished:finishLatched,before};`)()
  );
  expect(r.opened, JSON.stringify(r)).toBe(true);
  expect(extra.map((b) => b.key)).toContain(r.k);
  expect(r.finished).toBe(true);
  await page.waitForTimeout(3000);
  const after = await page.evaluate((d) => new Function('d', 'const e=gl27E();return {balance:e.balance,daily2:e.daily2[d]||null,sum:e.opening+e.tx.reduce((s,t)=>s+t.amount,0)}')(d), r.d);
  expect(after.daily2).not.toBeNull();
  expect(after.balance).toBeGreaterThan(r.before as number);
  expect(after.balance).toBe(after.sum);
  expect(errors).toEqual([]);
});
