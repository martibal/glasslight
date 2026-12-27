import { expect, test, type Page } from '@playwright/test';

// Fase 3 in the game itself: the medal limits every family shows come from the one formula, a
// revealed light holds the medal at silver in every family and mode, Mesterprøve has no reveal,
// and a geometry board pays what the engine says.
test.use({ locale: 'nb-NO' });
const js = <T,>(page: Page, code: string, arg?: unknown): Promise<T> => page.evaluate(([c, a]) => new Function('a', c)(a), [code, arg] as const) as Promise<T>;

test('medals, reveals and geometry payouts follow one rule everywhere', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./');
  await page.waitForFunction("typeof G13!=='undefined'&&typeof s45Grade==='function'&&typeof gl35award==='function'&&!!window.geo36?.entry", null, { timeout: 90_000 });
  await page.waitForTimeout(1500);

  const rows = await js<{ f: number; k: string; n: number; limits: boolean; matrix: Record<string, string[]> }[]>(
    page,
    `const out=[];
     for(let f=0;f<16;f++){
       const c=GL27_DATA.chapters.find(c=>c.family===f&&c.chapter===1);if(!c)continue;const k=c.keys[0];
       const t=s45Table(k,null,false);if(!t)continue;
       const n=G13.B.get(k).lights*1||Number(G13.B.get(k).lights);const l=GLEconomy.engine.pressLimits(t[5]);
       const matrix={};
       for(const daily of [false,true]){const tt=s45Table(k,null,daily);
         matrix[daily?'daily':'normal']=[s45Grade(tt,{presses:tt[5],hints:0,reveals:0}),s45Grade(tt,{presses:tt[5],hints:0,reveals:1}),s45Grade(tt,{presses:tt[5],hints:0,reveals:3})];}
       out.push({f,k,n,limits:t[0]===l.gold&&t[4]===l.silver,matrix});
     }
     return out;`,
  );
  expect(rows.length).toBeGreaterThanOrEqual(12);
  for (const r of rows) {
    expect(r.limits, 'press limits of family ' + r.f).toBe(true);
    for (const [mode, g] of Object.entries(r.matrix)) {
      expect(g[0], `family ${r.f} ${mode}: no reveal is gold`).toMatch(/gold|gull/i);
      expect(g[1], `family ${r.f} ${mode}: a reveal holds silver`).not.toMatch(/gold|gull/i);
      expect(g[2], `family ${r.f} ${mode}: more reveals still silver`).not.toMatch(/gold|gull/i);
    }
  }

  // Mesterprøve has no reveal
  expect(await js<boolean>(page, "const was=gl27Mode;gl27Mode='master';try{return glRevealPurchase()}finally{gl27Mode=was}")).toBe(false);

  // a geometry board pays what the engine says, for each medal, once
  const pays = await js<{ want: number[]; got: number[] }>(
    page,
    `const i=7,pay=geo36.entry(i).pay,r=GLEconomy.engine.rewardsFromGold(pay);
     const got=[gl35award(i,1,pay),gl35award(i,2,pay),gl35award(i,3,pay),gl35award(i,3,pay)];
     return {want:[r[1],r[2]-r[1],r[3]-r[2],0],got};`,
  );
  expect(pays.got).toEqual(pays.want);
  expect(errors).toEqual([]);
});
