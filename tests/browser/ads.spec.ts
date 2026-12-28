import { expect, test, type Page } from '@playwright/test';

// B8 format B through the game's own rules: a fake AdMob in window.__GL_FAKE_ADS__.
const fakeAds = () => {
  const calls: string[] = [];
  (window as any).__adCalls = calls;
  (window as any).__GL_FAKE_ADS__ = {
    start: async () => (calls.push('start'), true),
    load: async (k: string) => (calls.push('load:' + k), true),
    show: async (k: string) => (calls.push('show:' + k), true),
    privacyOptions: async () => true,
    hasPrivacyOptions: () => true,
    consent: async () => true,
  };
};
const js = <T>(page: Page, code: string): Promise<T> => page.evaluate((c) => new Function(c)(), code) as Promise<T>;

test('ads follow the approved limits, pay once and stop with remove ads', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(fakeAds);
  await page.goto('./');
  await page.waitForFunction("typeof G13!=='undefined'&&typeof gl27Ad==='function'", null, { timeout: 90_000 });
  await page.waitForTimeout(1500);
  // a new player: no consent form and no ad request during the intro
  expect(await page.evaluate(() => (window as any).__adCalls)).toEqual([]);
  // three boards solved, then the app is opened again
  const key = await js<string>(
    page,
    `const e=gl27E(),ks=G13.D.chapters.find(c=>c.family===0&&c.chapter===1).keys.slice(0,3);for(const k of ks)G13.settle(e,k,3,'normal',e.lastDay);write35();return ks[2];`,
  );
  await page.reload();
  await page.waitForFunction(() => (window as any).GLAds?.available('double'), null, { timeout: 90_000 });
  expect(await page.evaluate(() => (window as any).__adCalls.slice(0, 1))).toEqual(['start']);

  const r = await js<any>(
    page,
    `return (async()=>{const e=gl27E(),s=gl27Session,out={};
      out.interEarly=G13.canAd(e,s,'inter','normal');
      s.active=599;s.boards=5;out.inter599=G13.canAd(e,s,'inter','normal');
      s.active=600;out.inter600=G13.canAd(e,s,'inter','normal');
      out.interDaily=G13.canAd(e,s,'inter','daily');
      out.shown=await gl27Ad('inter');
      s.active=899;s.boards=10;out.interGap=G13.canAd(e,s,'inter','normal');
      s.active=900;s.boards=9;out.interBoards=G13.canAd(e,s,'inter','normal');
      s.boards=10;out.interAgain=G13.canAd(e,s,'inter','normal');
      e.results['${key}']={day:e.lastDay,amount:30,doubled:false};const amount=e.results['${key}'].amount,b=e.balance;out.res=JSON.stringify(e.results['${key}'])+' '+e.lastDay+' '+JSON.stringify(e.adDays)+' s='+s.seconds+' a='+s.active+' av='+window.GLAds.available('double');
      out.double=await gl27Ad('double','${key}');out.paid=e.balance-b;out.amount=amount;
      await new Promise(r=>setTimeout(r,20));
      out.doubleAgain=await gl27Ad('double','${key}');out.paidAgain=e.balance-b;
      e.entitlements.remove_ads=true;out.interRemoved=G13.canAd(e,s,'inter','normal');
      out.hintRemoved=G13.canAd(e,s,'hint','normal');
      return out;})()`,
  );
  expect(r.interEarly).toBe(false);
  expect(r.inter599).toBe(false);
  expect(r.inter600).toBe(true);
  expect(r.interDaily).toBe(false);
  expect(r.shown).toBe(true);
  expect(r.interGap).toBe(false);
  expect(r.interBoards).toBe(false);
  expect(r.interAgain).toBe(true);
  expect(r.double, r.res).toBe(true);
  expect(r.amount).toBeGreaterThan(0);
  expect(r.paid).toBe(r.amount);
  expect(r.doubleAgain).toBe(false);
  expect(r.paidAgain).toBe(r.amount);
  expect(r.interRemoved).toBe(false);
  expect(r.hintRemoved).toBe(true); // optional ads stay available after remove ads
  // the privacy choices are reachable from Settings
  await js(page, 'settings35()');
  await expect(page.locator('.glAdPrivacy')).toHaveCount(1);
  expect(errors).toEqual([]);
});
