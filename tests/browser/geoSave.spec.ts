import { expect, test, type Page } from '@playwright/test';

// Fase 2a: geometry progress lives in the main save. The old store moves in once, the save
// brings it back after the old store is lost, a medal and its lumen are written together, a
// missing payout is paid once, and a broken book never stops a save from loading.
test.use({ locale: 'nb-NO' });

const js = <T>(page: Page, code: string, arg?: unknown): Promise<T> => page.evaluate(([c, a]) => new Function('a', c)(a), [code, arg] as const) as Promise<T>;

async function start(page: Page): Promise<void> {
  await page.goto('./');
  await page.waitForFunction(() => (window as any).GLBuild && (window as any).glGeoBook && typeof (window as any).gl35award === 'function', null, { timeout: 90_000 });
  await page.waitForTimeout(1500);
}
const saved = (page: Page) => js<{ geo: any; tx: string[] }>(page, 'const s=GLP36Storage.decode(localStorage.getItem(SAVE35)).state;return {geo:s.geo36??null,tx:s.g13.tx.map(t=>t.id)}');

test('geometry moves into the save, comes back from it, and pays a missing medal once', async ({ page }) => {
  test.setTimeout(300_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await start(page);

  // an install from before: medals only in the old store, never paid
  await js(page, "delete save35.geo36;write35();localStorage.setItem('Glasslight.Geo36',JSON.stringify({idx:0,saves:{},medals:{0:3},history:[]}))");
  const before = await js<number>(page, 'return gl27E().balance');
  await start(page);
  let s = await saved(page);
  // fase 5B: board 0 of the old bank now lies at the place of its permanent id "0"
  const p0 = await js<number>(page, "return glGeoIds().indexOf('0')");
  const pay = await js<number>(page, 'return geo36.entry(a).pay', p0);
  expect(s.geo?.medals).toEqual({ [p0]: 3 });
  expect(s.geo?.bankRevision).toBe(2);
  expect(s.tx.filter((id) => id.startsWith('geometry36:0:'))).toEqual(['geometry36:0:3']);
  expect(await js<number>(page, 'return gl27E().balance')).toBe(before + pay);

  // once: a second start pays nothing more
  await start(page);
  expect((await saved(page)).tx.filter((id) => id.startsWith('geometry36:0:')).length).toBe(1);
  expect(await js<number>(page, 'return gl27E().balance')).toBe(before + pay);

  // the old store lost: the save brings it back
  await page.goto('./media/window/landscape.webp');
  await js(page, "localStorage.removeItem('Glasslight.Geo36')");
  await start(page);
  expect(await js<any>(page, "return JSON.parse(localStorage.getItem('Glasslight.Geo36')).medals")).toEqual({ [p0]: 3 });
  expect(await js<any>(page, 'return geo36.chapterData(0,0).medals')).toEqual({ [p0]: 3 });

  // a medal staged before its payout: both land in the same committed record
  const pay5 = await js<number>(page, 'return geo36.entry(5).pay');
  await js(page, "const b=JSON.parse(JSON.stringify(save35.geo36));b.medals[5]=2;glGeoBook.stage('Glasslight.Geo36',b);gl35award(5,2,a)", pay5);
  s = await saved(page);
  expect(s.geo.medals[5]).toBe(2);
  expect(s.tx).toContain('geometry36:' + (await js<string>(page, 'return glGeoIdOf(5)')) + ':2');

  // a broken book is dropped, the rest of the save still loads
  const r = await js<{ has: boolean; ranks: number }>(
    page,
    "const v=JSON.parse(JSON.stringify(save35));v.geo36={idx:-1,saves:{},medals:{}};const o=validSave35(v);return {has:'geo36' in o,ranks:Object.keys(o.g13.ranks).length}"
  );
  expect(r.has).toBe(false);
  expect(errors).toEqual([]);
});

// Fase 5B: a bought two-light chapter 5 or 6 left the campaign; the lumen paid comes back once
test('a bought two-light chapter 5 is refunded once, a moved board is not paid again', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await start(page);
  await js(
    page,
    "const e=gl27E();G13.book(e,'test:fund',2000,'test_purchase','');G13.book(e,'geo_chapter:2:1:5',-320,'geo_chapter','2:1:5');G13.book(e,'geometry36:0:3',15,'geometry36','0');write35();delete save35.geo36;write35();localStorage.setItem('Glasslight.Geo36',JSON.stringify({idx:0,saves:{},medals:{0:3},history:[]}))"
  );
  const before = await js<number>(page, 'return gl27E().balance');
  await start(page);
  let s = await saved(page);
  expect(s.tx.filter((id) => id.startsWith('geo_refund:'))).toEqual(['geo_refund:2:1:5']);
  expect(await js<number>(page, 'return gl27E().balance')).toBe(before + 320);
  // the moved board (id 0) was paid before: nothing more
  expect(s.tx.filter((id) => id.startsWith('geometry36:0:'))).toEqual(['geometry36:0:3']);
  await start(page);
  s = await saved(page);
  expect(s.tx.filter((id) => id.startsWith('geo_refund:')).length).toBe(1);
  expect(await js<number>(page, 'return gl27E().balance')).toBe(before + 320);
  expect(errors).toEqual([]);
});
