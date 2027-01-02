import { expect, test } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';

// The touching cells of every board shape, as the game rules them (T4.6). For one board of each
// shape (kind, size, faces) a light is put on every cell in turn, and every cell the game blocks
// because it touches (diagonally, or across a corner or seam; with two lights the game says
// "cannot touch" for every touching cell) is noted. Rows, columns and regions
// are left out: they are the board's own groups. tools/validate/boards.py reads the result
// (tools/validate/geometry.json) to work out which turns and mirror images each shape allows.
// GL_WRITE_GEOMETRY=1 writes the file; otherwise the game must still match it.

const KIND: Record<number, string> = {
  0: 'flat',
  1: 'flat',
  2: 'lantern',
  3: 'cylinder',
  4: 'lantern',
  5: 'lantern',
  6: 'cube',
  7: 'sphere',
};

test('the touching cells of every board shape match tools/validate/geometry.json', async ({ page }) => {
  test.setTimeout(900_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./');
  await page.waitForFunction(() => (window as any).GLBuild && typeof (window as any).chapters35 === 'function', null, { timeout: 90_000 });
  // one board per shape, chosen from the light hint model (scripts are cheaper than the page here)
  const light = readFileSync('public/legacy/data/HINT_MODELS32.js', 'utf8');
  const head = "const light=JSON.parse('";
  const L = JSON.parse(light.slice(light.indexOf(head) + head.length, light.indexOf("')", light.indexOf(head)))) as Record<string, [string, number, number, number]>;
  const D = await page.evaluate(() => new Function('return GL27_DATA.boards.map(b=>[b.id,b.family])')() as [string, number][]);
  const pick = new Map<string, { id: string; rank: number; size: number; faces: number; others: string[] }>();
  for (const [id, family] of D) {
    const [full, size, cols, faces] = L[id]!;
    const key = [KIND[family], size, cols, faces].join('-');
    // most cells, so a shaped board's holes hide nothing; a lantern with linked edges knows its seams
    const rank =
      (BigInt('0x' + full)
        .toString(2)
        .split('1').length -
        1) *
        10 +
      (family === 4 || family === 5 ? 1 : 0);
    const p = pick.get(key);
    if (!p) pick.set(key, { id, rank, size, faces, others: [] });
    else if (rank > p.rank) pick.set(key, { id, rank, size, faces, others: [p.id, ...p.others] });
    else p.others.push(id);
  }
  const got: Record<string, { board: string; touch: number[][] }> = {};
  for (const [key, p] of [...pick].sort()) {
    // a fresh page for each shape: a lantern turned hundreds of times holds on to a lot of memory
    await page.goto('./');
    await page.waitForFunction(() => (window as any).GLBuild && typeof (window as any).chapters35 === 'function', null, { timeout: 90_000 });
    let touch: number[][] = [];
    let board = '';
    // a board that does not open (or lights nothing) says nothing: take the next one of the shape
    for (const id of [p.id, ...p.others].slice(0, 4)) {
      board = id;
      touch = await page.evaluate(
        ([id, size, faces]) => {
          const g = (code: string, ...a: unknown[]) => new Function('a', code)(a);
          const n = size * faces;
          const touch: number[][] = Array.from({ length: n }, () => []);
          g('switchBoard(a[0])', id);
          for (let a = 0; a < n; a++) {
            const fa = Math.floor(a / size);
            if (faces > 1) g('focusFace(a[0])', fa);
            // restore lights a cell without sound, effects or history; thousands of taps would not fit in memory
            if (!g('const c=cells[a[0]];if(!c||c.missing)return false;restore({ids:[a[0]],marks:[]});return selectedIds().includes(a[0])', a % size)) continue;
            for (let f = 0; f < faces; f++) {
              if (faces > 1) g('focusFace(a[0])', f);
              const r = g('return cells.map(c=>c.missing?null:invalidReason(c))') as (string | null)[];
              r.forEach((x, i) => {
                if (x && /diagonal|corner|touch/.test(x) && f * size + i !== a) touch[a]!.push(f * size + i);
              });
            }
            // the only light is on face fa: clear it there
            if (faces > 1) g('focusFace(a[0])', fa);
            g('restore({ids:[],marks:[]})');
          }
          return touch;
        },
        [id, p.size, p.faces] as const
      );
      if (touch.some((r) => r.length)) break;
    }
    expect(
      touch.some((r) => r.length),
      key
    ).toBe(true);
    got[key] = { board, touch };
    if (process.env.GL_WRITE_GEOMETRY) console.log('geometry', key);
  }
  const file = 'tools/validate/geometry.json';
  if (process.env.GL_WRITE_GEOMETRY) writeFileSync(file, JSON.stringify(got) + '\n');
  const want = JSON.parse(readFileSync(file, 'utf8'));
  expect(Object.keys(got).sort()).toEqual(Object.keys(want).sort());
  for (const k of Object.keys(want)) expect(got[k]!.touch, k).toEqual(want[k].touch);
  expect(errors).toEqual([]);
});
