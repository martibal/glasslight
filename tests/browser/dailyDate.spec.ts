import { expect, test, type Page } from '@playwright/test';

// Fase 1: Dagens follows the calendar forward, a daily attempt belongs to the day it was started
// on, the reward is paid once, and the save stays valid whatever order things happen in.
test.use({ locale: 'nb-NO', timezoneId: 'Europe/Oslo' });

const js = <T,>(page: Page, code: string, arg?: unknown): Promise<T> => page.evaluate(([c, a]) => new Function('a', c)(a), [code, arg] as const) as Promise<T>;

async function start(page: Page): Promise<void> {
  await page.goto('./');
  await page.waitForFunction(() => (window as any).GLBuild && typeof (window as any).gl27Enter === 'function' && (window as any).glDayChange, null, { timeout: 90_000 });
  await page.waitForTimeout(1500);
  await intros(page);
}
async function intros(page: Page): Promise<void> {
  for (let i = 0; i < 8 && (await page.locator('#glWelcomeV3[open]').count()); i++) {
    await page.locator('#glWelcomeV3[open] button:visible').last().click();
    await page.waitForTimeout(700);
  }
}
const valid = (page: Page) => js<string>(page, "try{validSave35(JSON.parse(JSON.stringify(save35)));return 'ok'}catch(e){return String(e.message||e)}");
const state = (page: Page) =>
  js<{ lastDay: string; balance: number; daily: Record<string, unknown>; streak: number; lastDaily: string | null; ids: string[] }>(
    page,
    'const e=gl27E();return JSON.parse(JSON.stringify({lastDay:e.lastDay,balance:e.balance,daily:e.daily,streak:e.streak,lastDaily:e.lastDaily,ids:e.tx.map(t=>t.id)}))',
  );
/** Lights cells of the solution; all of them, or only the first n. */
const light = (page: Page, n = Infinity) =>
  js<boolean>(
    page,
    `const k=boardKey,L=LANTERN_LIBRARY[k],B=BOARD_LIBRARY[k],n=a;let i=0;
     const flat=b=>b.solutionIds||b.proof||b.solution?.map((c,r)=>r*b.n+c);
     const go=ids=>{for(const id of ids){if(i>=n)return;if(selectedIds().includes(id))continue;const c=cells[id];if(choose(c,true)){commit(c);i++;}}};
     if(L)L.faces.forEach((f,j)=>{focusFace(j);go(flat(f));});else go(flat(B));
     return finishLatched;`,
    n,
  );

test('the day jumps forward, never back, and the save stays valid', async ({ page }) => {
  test.setTimeout(240_000);
  await page.clock.setFixedTime(new Date('2026-12-20T10:00:00+01:00'));
  await start(page);
  expect((await state(page)).lastDay).toBe('2026-12-20');
  // seven days away: the next start shows today
  await page.clock.setFixedTime(new Date('2026-12-27T10:00:00+01:00'));
  await start(page);
  expect((await state(page)).lastDay).toBe('2026-12-27');
  // the clock set back a day: no new day
  await page.clock.setFixedTime(new Date('2026-12-26T10:00:00+01:00'));
  await start(page);
  expect((await state(page)).lastDay).toBe('2026-12-27');
  expect(await valid(page)).toBe('ok');
  // the rule itself: a week away, the clock set back, thirty days away, the same day, a broken date
  const r = await js<string[]>(page, "const e=G13.fresh('2026-12-20');const out=[];for(const d of ['2026-12-27','2026-12-25','2027-01-26','2027-01-26','not a day'])out.push(G13.dayState(e,d));return out");
  expect(r).toEqual(['2026-12-27', '2026-12-27', '2027-01-26', '2027-01-26', '2027-01-26']);
});

test('a daily started before midnight pays for its own day, once, and today stays open', async ({ page }) => {
  test.setTimeout(300_000);
  await page.clock.setFixedTime(new Date('2026-12-23T23:58:00+01:00'));
  await start(page);
  const day = '2026-12-23';
  const key = await js<string>(page, 'return gl27DailyKey(gl27E().lastDay)');
  const before = await state(page);
  await js(page, 'openHome35()');
  await page.waitForTimeout(500);
  await js(page, "gl27Enter(a,'daily')", key);
  await page.waitForTimeout(1200);
  await intros(page);
  await light(page, 1);

  // midnight while the board is open
  await page.clock.setFixedTime(new Date('2026-12-24T00:03:00+01:00'));
  expect(await js<boolean>(page, 'return glDayChange.refreshDay()')).toBe(true);
  expect(await js<string>(page, 'return boardKey')).toBe(key);
  expect(await light(page)).toBe(true);
  await page.waitForTimeout(2500);

  let s = await state(page);
  expect(s.lastDay).toBe('2026-12-24');
  expect(s.daily[day]).toBeTruthy();
  expect(s.daily['2026-12-24']).toBeFalsy();
  expect(s.balance).toBeGreaterThan(before.balance);
  expect(s.ids.filter((id) => id.includes(day)).length).toBeGreaterThan(0);
  expect(await valid(page)).toBe('ok');

  // the same attempt settled again pays nothing
  const paid = s.balance;
  const again = await js<number>(page, "return G13.settle(gl27E(),a[0],3,'daily',a[1]).earned", [key, day]);
  expect(again).toBe(0);
  expect((await state(page)).balance).toBe(paid);

  // today's daily is still there and pays
  await js(page, 'try{gl12BackAction()}catch{}');
  await page.waitForTimeout(800);
  const today = await js<string>(page, 'return gl27DailyKey(gl27E().lastDay)');
  await js(page, 'openHome35()');
  await page.waitForTimeout(500);
  await js(page, "gl27Enter(a,'daily')", today);
  await page.waitForTimeout(1200);
  await intros(page);
  expect(await light(page)).toBe(true);
  await page.waitForTimeout(2500);
  s = await state(page);
  expect(s.daily['2026-12-24']).toBeTruthy();
  expect(s.balance).toBeGreaterThan(paid);
  expect(s.streak).toBe(2);
  expect(await valid(page)).toBe('ok');
});

test('yesterday finished after today keeps the streak and the save valid', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('./');
  await page.waitForFunction("typeof G13!=='undefined'&&typeof GL27_DATA!=='undefined'", null, { timeout: 90_000 });
  const r = await js<{ a: number; b: number; streak: number; last: string; valid: string }>(
    page,
    `const e=G13.fresh('2026-12-22');
     const k=d=>GL27_DATA.daily[((G13.dayNumber(d)-G13.dayNumber('2026-12-08'))%GL27_DATA.daily.length+GL27_DATA.daily.length)%GL27_DATA.daily.length];
     G13.settle(e,k('2026-12-22'),3,'daily','2026-12-22');
     G13.dayState(e,'2026-12-24');
     const pa=G13.settle(e,k('2026-12-24'),3,'daily','2026-12-24').earned;
     const pb=G13.settle(e,k('2026-12-23'),3,'daily','2026-12-23').earned;
     let valid='ok';try{G13.normalize(JSON.parse(JSON.stringify(e)))}catch(x){valid=String(x.message||x)}
     return {a:pa,b:pb,streak:e.streak,last:e.lastDaily,valid};`,
  );
  expect(r.a).toBeGreaterThan(0);
  expect(r.b).toBeGreaterThan(0);
  expect(r.last).toBe('2026-12-24');
  expect(r.streak).toBe(3);
  expect(r.valid).toBe('ok');
});

test("yesterday's unfinished attempt can be finished after a restart", async ({ page }) => {
  test.setTimeout(600_000);
  await page.clock.setFixedTime(new Date('2026-12-23T23:50:00+01:00'));
  await start(page);
  const day = '2026-12-23';
  const key = await js<string>(page, 'return gl27DailyKey(gl27E().lastDay)');
  await js(page, 'openHome35()');
  await page.waitForTimeout(500);
  await js(page, "gl27Enter(a,'daily')", key);
  await page.waitForTimeout(1200);
  await intros(page);
  await light(page, 1);
  await js(page, 'openHome35()');
  await page.waitForTimeout(800);
  expect(await js<boolean>(page, 'return !!gl27E().modeAttempts["daily:"+a[1]+":"+a[0]]', [key, day])).toBe(true);

  await page.clock.setFixedTime(new Date('2026-12-24T10:00:00+01:00'));
  await start(page);
  expect(await js<string | null>(page, 'return glDailyResumable(a)', day)).toBe(key);
  await js(page, 'gl12Daily()');
  const link = page.locator('.glDc-resume button');
  await expect(link).toHaveText('Fullfør gårsdagens brett');
  await link.click();
  await page.waitForTimeout(1200);
  await intros(page);
  expect(await js<string>(page, 'return boardKey')).toBe(key);
  expect(await js<number>(page, 'return lightPresses')).toBeGreaterThan(0);
  const before = (await state(page)).balance;
  expect(await light(page)).toBe(true);
  await page.waitForTimeout(2500);
  const s = await state(page);
  expect(s.daily[day]).toBeTruthy();
  expect(s.balance).toBeGreaterThan(before);
  expect(await valid(page)).toBe('ok');
  // done: no link any more
  expect(await js<string | null>(page, 'return glDailyResumable(a)', day)).toBeNull();
});

test('a clock that was set ahead can be moved back, without paying twice', async ({ page }) => {
  // five starts of the game; a CI runner draws in software and needs about three times as long
  test.setTimeout(720_000);
  // the clock set three days ahead, and the daily played there
  await page.clock.setFixedTime(new Date('2026-12-30T10:00:00+01:00'));
  await start(page);
  const ahead = await js<string>(page, 'return gl27DailyKey(gl27E().lastDay)');
  await js(page, 'openHome35()');
  await page.waitForTimeout(500);
  await js(page, "gl27Enter(a,'daily')", ahead);
  await page.waitForTimeout(1200);
  await intros(page);
  expect(await light(page)).toBe(true);
  await page.waitForTimeout(2500);
  await js(page, 'try{gl12BackAction()}catch{}');

  // back to the right date: the game stays ahead until the player chooses
  await page.clock.setFixedTime(new Date('2026-12-27T10:00:00+01:00'));
  await start(page);
  let s = await state(page);
  expect(s.lastDay).toBe('2026-12-30');
  const paid = s.balance;
  // an archive day bought after the phone's date blocks the move
  expect(await js<boolean>(page, "const e=gl27E();e.archive['2026-12-29']='x';const b=glClockBackState('2026-12-27').blocked;delete e.archive['2026-12-29'];return b")).toBe(true);
  await js(page, 'gl12Daily()');
  await expect(page.locator('.glDc-clock p').first()).toContainText('Telefonens dato');
  await page.locator('.glDc-clock button').click();
  await page.waitForTimeout(800);
  s = await state(page);
  expect(s.lastDay).toBe('2026-12-27');
  expect(s.balance).toBe(paid);
  expect(s.daily['2026-12-30']).toBeTruthy();
  expect(await valid(page)).toBe('ok');
  expect(await page.locator('.glDc-clock').count()).toBe(0);
  const backup = await js<string>(page, "try{GLP36Backup.parse(localStorage.getItem(SAVE35),GLP36Storage.decode,validSave35,glP36BoardFor);return 'ok'}catch(x){return String(x.message||x)}");
  expect(backup).toBe('ok');

  // today's daily pays
  const today = await js<string>(page, 'return gl27DailyKey(gl27E().lastDay)');
  await js(page, 'openHome35()');
  await page.waitForTimeout(500);
  await js(page, "gl27Enter(a,'daily')", today);
  await page.waitForTimeout(1200);
  await intros(page);
  expect(await light(page)).toBe(true);
  await page.waitForTimeout(2500);
  s = await state(page);
  expect(s.balance).toBeGreaterThan(paid);
  expect(await valid(page)).toBe('ok');

  // when the date ahead really comes, its daily does not pay again
  await page.clock.setFixedTime(new Date('2026-12-30T10:00:00+01:00'));
  await start(page);
  expect((await state(page)).lastDay).toBe('2026-12-30');
  expect(await js<number>(page, "return G13.settle(gl27E(),a,3,'daily','2026-12-30').earned", ahead)).toBe(0);
  expect(await valid(page)).toBe('ok');
});
