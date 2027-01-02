import { expect, test } from '@playwright/test';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

// T2.11: every puzzle has a permanent id and a fingerprint of what makes it the puzzle: size and
// shape, regions, faces and how their edges join, the number of lights and the rule set. Colours,
// materials, texts and difficulty scores are not in it. A puzzle changed under the same id stops
// the build: give it a new revision (optimize.mjs step 24, glBoardId) and a migration instead.
// Run with GL_WRITE_BOARD_IDS=1 to write tests/fixtures/board-ids.json after a deliberate change.
const FILE = 'tests/fixtures/board-ids.json';

test('no puzzle changes under its id', async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto('./');
  await page.waitForFunction("typeof G13!=='undefined'&&typeof glBoardId==='function'&&!!window.geo36?.entry", null, { timeout: 90_000 });
  const now = await page.evaluate(() => {
    const g = (n: string) => new Function('return ' + n)();
    const G = g('G13'), BL = g('BOARD_LIBRARY'), LL = g('LANTERN_LIBRARY'), SP = g("typeof GLCP13_SPECS!=='undefined'?GLCP13_SPECS:{}"), id = g('glBoardId');
    const hash = (s: string) => {
      let a = 0x811c9dc5, b = 0x01000193;
      for (let i = 0; i < s.length; i++) {
        const c = s.charCodeAt(i);
        a = Math.imul(a ^ c, 0x01000193);
        b = Math.imul(b ^ c, 0x85ebca6b) ^ (b >>> 13);
      }
      return (a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0');
    };
    const pick = (o: any, keys: string[]) => (o ? Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]])) : null);
    const out: Record<string, string> = {};
    for (const k of [...G.B.keys()].sort()) {
      const m = G.B.get(k);
      const body = {
        meta: pick(m, ['family', 'faces', 'rows', 'columns', 'special', 'lights']),
        flat: pick(BL[k], ['n', 'map', 'missing', 'shape', 'wrap']),
        lantern: LL[k] ? { faces: LL[k].faces.map((f: any) => pick(f, ['n', 'map', 'missing', 'wrap'])), ...pick(LL[k], ['links', 'edges', 'shared', 'loops', 'mode']) } : null,
        two: pick(SP[k], ['n', 'regions', 'missing', 'k']),
      };
      out[id(k)] = hash(JSON.stringify(body));
    }
    for (let i = 0; ; i++) {
      const b = (window as any).geo36.entry(i);
      if (!b) break;
      out['geo:' + i] = hash(JSON.stringify(pick(b, ['f', 'k', 'n', 'reg', 'kind'])));
    }
    return out;
  });
  expect(Object.keys(now).length).toBeGreaterThan(3000);
  if (process.env.GL_WRITE_BOARD_IDS || !existsSync(FILE)) {
    writeFileSync(FILE, JSON.stringify(now, null, 0).replace(/,"/g, ',\n"') + '\n');
    return;
  }
  const before = JSON.parse(readFileSync(FILE, 'utf8')) as Record<string, string>;
  const changed = Object.keys(now).filter((k) => before[k] && before[k] !== now[k]);
  const added = Object.keys(now).filter((k) => !before[k]);
  expect(changed, 'puzzles changed under the same id: give them a new revision').toEqual([]);
  expect(added, 'new puzzles: run with GL_WRITE_BOARD_IDS=1 to record them').toEqual([]);
});
