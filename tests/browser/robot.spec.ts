import { expect, test, type Page } from '@playwright/test';

// The robot plays the game the way a new player does, over two days, through the game's own
// entry points: a fresh install, the first chapter of Klassisk, a replay, the daily board, a
// chapter opened with lumen, a restart, the next day's daily, and a board with two lights.
// After every step it checks the rules the ledger must always keep:
//   the balance is never negative and always equals the opening plus every booked amount,
//   no booking id appears twice (each reward is given once),
//   every board reward has the stars it was paid for,
//   and nothing throws in the page.
test.use({ locale: 'nb-NO' });

const DAY1 = new Date('2026-12-23T10:00:00');
const DAY2 = new Date('2026-12-24T10:00:00');

type Ledger = { balance: number; opening: number; tx: { id: string; amount: number; kind: string }[]; ranks: Record<string, number> };

const js = <T,>(page: Page, code: string, arg?: unknown): Promise<T> => page.evaluate(([c, a]) => new Function('a', c)(a), [code, arg] as const) as Promise<T>;
const ledger = (page: Page) => js<Ledger>(page, 'const e=gl27E();return JSON.parse(JSON.stringify({balance:e.balance,opening:e.opening,tx:e.tx,ranks:e.ranks}))');

async function check(page: Page, where: string): Promise<Ledger> {
  const e = await ledger(page);
  expect(e.balance, where + ': balance').toBeGreaterThanOrEqual(0);
  expect(e.balance, where + ': balance equals the ledger').toBe(e.opening + e.tx.reduce((s, t) => s + t.amount, 0));
  const ids = e.tx.map((t) => t.id);
  expect(new Set(ids).size, where + ': a booking id twice').toBe(ids.length);
  for (const t of e.tx) {
    // a board with a new puzzle under its key books as <key>@<revision> (optimize.mjs step 24)
    const m = /^board:(.+?)(?:@\d+)?:(\d)$/.exec(t.id);
    if (m) expect(e.ranks[m[1]!] ?? 0, where + ': stars for ' + t.id).toBeGreaterThanOrEqual(Number(m[2]));
  }
  // every booking is earned, bought or spent (T3.10): no kind without a decision
  const unknown = await js<string[]>(page, 'return [...new Set(gl27E().tx.map(t=>t.kind))].filter(k=>!GLEconomy.engine.origin(k))');
  expect(unknown, where + ': booking kinds without an origin').toEqual([]);
  return e;
}

async function start(page: Page): Promise<void> {
  await page.goto('./');
  await page.waitForFunction(() => (window as any).GLBuild && typeof (window as any).chapters35 === 'function', null, { timeout: 90_000 });
  await page.waitForTimeout(1500);
}

/** Welcome and family introductions are modal: a player answers them before anything else. */
async function answerIntros(page: Page): Promise<void> {
  for (let i = 0; i < 8 && (await page.locator('#glWelcomeV3[open]').count()); i++) {
    const buttons = page.locator('#glWelcomeV3[open] button:visible');
    await buttons.last().click();
    await page.waitForTimeout(700);
  }
}

/** Opens a board the way the menus do and lights its solution, face by face on a lantern. */
async function solve(page: Page, key: string, mode = 'normal', day: string | null = null): Promise<boolean> {
  await answerIntros(page);
  if (mode !== 'normal') {
    // the daily starts from home, as on the home screen
    await js(page, 'openHome35()');
    await page.waitForTimeout(800);
  }
  await js(page, 'gl27Enter(a[0],a[1],a[2])', [key, mode, day]);
  await page.waitForTimeout(800);
  await answerIntros(page);
  const done = await js<boolean>(page, `
    const k=a;
    if(boardKey!==k){console.log('robot: wanted '+k+' got '+boardKey);return false;}
    const L=LANTERN_LIBRARY[k],B=BOARD_LIBRARY[k];
    const flat=b=>{const ids=b.solutionIds||b.proof||b.solution?.map((c,r)=>r*b.n+c);if(!ids)throw Error('no solution for '+k+': '+Object.keys(b).join());return ids;};
    if(L){L.faces.forEach((f,i)=>{focusFace(i);for(const id of flat(f)){const c=cells[id];if(choose(c,true))commit(c);}});}
    else for(const id of flat(B)){const c=cells[id];if(choose(c,true))commit(c);}
    return finishLatched;`, key);
  await page.waitForTimeout(2500);
  await js(page, 'try{gl12BackAction()}catch{}');
  await page.waitForTimeout(800);
  return done;
}

test('a new player over two days keeps a sound ledger', async ({ page }) => {
  test.setTimeout(900_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.text().startsWith('robot:')) console.log(m.text()); });
  await page.clock.setFixedTime(DAY1);
  await start(page);

  // fresh install: the welcome, an empty ledger
  await expect(page.locator('#glWelcomeV3')).toBeVisible();
  let e = await check(page, 'fresh');
  expect(e.tx).toEqual([]);
  await page.locator('#glWelcomeV3 button', { hasText: 'Jeg kan spillet fra før' }).click();
  for (let i = 0; i < 6 && (await page.locator('#glWelcomeV3[open]').count()); i++) {
    const b = page.locator('#glWelcomeV3[open] button').last();
    if (await b.isVisible()) await b.click();
    await page.waitForTimeout(600);
  }

  // the first chapter of Klassisk, board by board
  const ch = await js<string[][]>(page, 'return GL27_DATA.chapters.filter(c=>c.family===0).sort((x,y)=>x.chapter-y.chapter).map(c=>c.keys)');
  for (const [i, k] of ch[0]!.entries()) {
    const before = (await ledger(page)).balance;
    expect(await solve(page, k), 'solved ' + k).toBe(true);
    e = await check(page, 'board ' + (i + 1));
    expect(e.ranks[k], 'stars for board ' + (i + 1)).toBe(3);
    expect(e.balance, 'board ' + (i + 1) + ' pays').toBeGreaterThan(before);
  }
  expect(e.tx.some((t) => t.id === 'chapter:0:1'), 'chapter milestone').toBe(true);
  expect(await js<boolean>(page, 'const e=gl27E();return G13.open(e,GL27_DATA.chapters.find(c=>c.family===0&&c.chapter===2))'), 'chapter 2 open').toBe(true);

  // a replay with the same stars pays nothing
  let bal = e.balance;
  expect(await solve(page, ch[0]![0]!)).toBe(true);
  e = await check(page, 'replay');
  expect(e.balance, 'replay pays nothing').toBe(bal);

  // the daily board pays once
  const daily = await js<{ day: string; key: string }>(page, 'const d=gl27E().lastDay;return {day:d,key:gl27DailyKey(d)}');
  bal = e.balance;
  expect(await solve(page, daily.key, 'daily', daily.day), 'daily solved').toBe(true);
  e = await check(page, 'daily');
  expect(e.balance, 'daily pays').toBeGreaterThan(bal);
  bal = e.balance;
  await solve(page, daily.key, 'daily', daily.day);
  e = await check(page, 'daily again');
  expect(e.balance, 'the daily pays once').toBe(bal);

  // a chapter opened with lumen: chapter 2 to earn enough, then the first locked chapter
  for (const k of ch[1]!) await solve(page, k);
  e = await check(page, 'chapter 2');
  const buy = await js<{ price: number; can: boolean; ok: boolean; balance: number; open: boolean } | null>(page, `
    const e=gl27E(),c=GL27_DATA.chapters.filter(c=>c.family===0).sort((x,y)=>x.chapter-y.chapter).find(c=>!G13.open(e,c));
    if(!c)return null;
    const price=G13.unlockPrice(c),can=!!G13.canUnlock(e,c);
    const ok=can&&GLP36Purchase.run(e,()=>!!G13.unlock(e,c),write35)==='committed';
    return {price,can,ok,balance:e.balance,open:G13.open(e,c)};`);
  expect(buy, 'a locked chapter').not.toBeNull();
  if (buy!.can) {
    expect(buy!.ok, 'the purchase commits').toBe(true);
    expect(buy!.open, 'the bought chapter is open').toBe(true);
    expect(buy!.balance, 'the price is taken').toBe(e.balance - buy!.price);
  } else expect(e.balance, 'too little lumen is why it cannot be bought').toBeLessThan(buy!.price);
  e = await check(page, 'purchase');

  // a restart keeps everything
  const saved = e;
  await start(page);
  await expect(page.locator('#glWelcomeV3[open]')).toHaveCount(0);
  e = await check(page, 'restart');
  expect(e.balance).toBe(saved.balance);
  expect(e.tx.length).toBe(saved.tx.length);
  expect(e.ranks).toEqual(saved.ranks);

  // the next day: a new daily, and a board with two lights
  await page.clock.setFixedTime(DAY2);
  await start(page);
  const daily2 = await js<{ day: string; key: string }>(page, 'const d=gl27E().lastDay;return {day:d,key:gl27DailyKey(d)}');
  expect(daily2.day).not.toBe(daily.day);
  bal = (await check(page, 'day 2')).balance;
  expect(await solve(page, daily2.key, 'daily', daily2.day), 'day 2 daily').toBe(true);
  e = await check(page, 'day 2 daily');
  expect(e.balance, 'day 2 daily pays').toBeGreaterThan(bal);
  const two = await js<string>(page, 'return GL27_DATA.chapters.find(c=>c.family===8&&c.chapter===1).keys[0]');
  const twoOpen = await js<boolean>(page, 'return G13.accessible(gl27E(),a)', two);
  if (twoOpen) {
    expect(await solve(page, two), 'two lights solved').toBe(true);
    e = await check(page, 'two lights');
    expect(e.ranks[two]).toBeGreaterThan(0);
  }
  console.log('robot: balance ' + e.balance + ', bookings ' + e.tx.length + ', boards ' + Object.keys(e.ranks).length + ', two lights ' + (twoOpen ? 'played' : 'locked') + ', purchase ' + (buy!.can ? 'made' : 'not affordable'));
  expect(errors).toEqual([]);
});
