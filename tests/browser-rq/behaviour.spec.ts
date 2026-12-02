import {test, expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {boot, choose, perform, solveWithHints} from './helpers';

const bank = JSON.parse(readFileSync(new URL('../../src/rq/data/bank.json', import.meta.url), 'utf8'));
const KEY = 'glasslight-rq-x01-v1';
const state = (page: any) => page.evaluate(() => JSON.parse(JSON.stringify((window as any).__rq.engine().state)));

test('chooser: 28 tasks in 7 families, direct choice of every task, filters, no horizontal overflow', async ({page}) => {
  const {errors} = await boot(page);
  await expect(page.locator('[data-task]')).toHaveCount(28);
  await expect(page.locator('.rq-fam')).toHaveCount(7);
  for (const f of ['X00', 'X01', 'X02', 'X03', 'X04', 'X05', 'X06']) await expect(page.locator(`[data-task^="${f}-"]`)).toHaveCount(4);
  await expect(page.locator('.rq-count')).toHaveText('0 of 28 lit');
  await page.locator('[data-f="X04"]').click();
  await expect(page.locator('[data-task]')).toHaveCount(4);
  await page.locator('[data-f="all"]').click();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  // touch targets on the chooser are at least 44 px
  const small = await page.locator('.rq-card, .rq-filter button, .rq-how').evaluateAll(els => els.filter(e => { const r = e.getBoundingClientRect(); return r.height < 44 || r.width < 44; }).length);
  expect(small).toBe(0);
  expect(errors).toEqual([]);
});

test('every one of the 28 tasks can be chosen directly and shows its own title', async ({page}) => {
  test.setTimeout(240000);
  const {errors} = await boot(page);
  for (const t of bank.tasks) {
    await page.evaluate(() => (window as any).__rq.home());
    await expect(page.locator('#rqHome')).toBeVisible();
    await choose(page, t.id);
    await expect(page.locator('#title')).toHaveText(t.title);
    const closeIntro = page.locator('#rqGo'); if (await closeIntro.isVisible().catch(() => false)) await closeIntro.click();
  }
  expect(errors).toEqual([]);
});

test('intro card per family explains the rules in plain English and the help button reopens it', async ({page}) => {
  await boot(page);
  await page.locator('[data-task="X02-01"]').click();
  await expect(page.locator('#win .rq-intro')).toContainText('Glass weave');
  await expect(page.locator('#win .rq-intro')).toContainText('Rules.');
  await page.locator('#rqGo').click();
  await expect(page.locator('#win')).toBeHidden();
  await page.locator('#bHelp').click();
  await expect(page.locator('#win .rq-intro')).toBeVisible();
});

test('undo, reset, hold-to-mark and persistence work on the real glass (X01-02)', async ({page}) => {
  await boot(page); await choose(page, 'X01-02');
  const init = await state(page);
  await expect(page.locator('#bUndo')).toBeDisabled();
  await perform(page, 'X01', {type: 'tap', id: 0});
  expect((await state(page)).c[0]).toBe(1);
  await expect(page.locator('#bUndo')).toBeEnabled();
  await perform(page, 'X01', {type: 'mark', id: 1});
  expect((await state(page)).c[1]).toBe(2);
  await page.locator('#bUndo').click();
  expect((await state(page)).c[1]).toBe(0);
  // a wrong light is flagged in words, not colour alone
  // persistence: reload and re-open the same task
  await page.reload(); await expect(page.locator('#rqHome')).toBeVisible();
  await expect(page.locator('[data-task="X01-02"]')).toContainText('In progress');
  await choose(page, 'X01-02');
  expect((await state(page)).c[0]).toBe(1);
  await page.locator('#bReset').click();
  expect(await state(page)).toEqual(init);
  await expect(page.locator('#bUndo')).toBeDisabled();
});

test('hints come from the current board, grow in three levels and never move a piece', async ({page}) => {
  await boot(page); await choose(page, 'X02-02');
  const before = await state(page);
  await page.locator('#hint').click();
  const t1 = await page.locator('#ruleNotice').textContent();
  expect(t1!.length).toBeGreaterThan(10);
  await page.locator('#hint').click();
  await page.locator('#hint').click();
  const h = await page.evaluate(() => { const x = (window as any).__rq.stage.probe.lastHint(); return {level: x.level, kind: x.kind, targets: x.targets.length}; });
  expect(h.level).toBe(3);
  expect(h.targets).toBeGreaterThan(0);
  expect(await state(page)).toEqual(before);
  const rec = await page.evaluate(k => JSON.parse(localStorage.getItem(k)!), KEY);
  expect(rec.tasks['X02-02'].state).toBeTruthy();
});

test('wrong move is explained as a conflict, in words (X03-01)', async ({page}) => {
  await boot(page); await choose(page, 'X03-01');
  // light two panes of the same row: always a rule break
  await perform(page, 'X03', {type: 'tap', id: 0}); await perform(page, 'X03', {type: 'tap', id: 1});
  await expect(page.locator('#ruleNotice')).toContainText('conflict');
  await page.locator('#hint').click();
  await expect(page.locator('#ruleNotice')).toContainText(/does not fit|Reconsider|conflict|touch|row|column|channel/i);
});

test('win card: next task and task list, solved state persists, results export has a row', async ({page}) => {
  test.setTimeout(150000);
  await boot(page); await choose(page, 'X01-01');
  await solveWithHints(page, 'X01');
  await expect(page.locator('#win .card')).toContainText('Lantern lit', {timeout: 8000});
  await expect(page.locator('#rqNext')).toContainText('Across the wall');
  await page.locator('#rqList').click();
  await expect(page.locator('#rqHome')).toBeVisible();
  await expect(page.locator('[data-task="X01-01"]')).toContainText('Lit');
  await expect(page.locator('.rq-count')).toHaveText('1 of 28 lit');
  await page.reload();
  await expect(page.locator('.rq-count')).toHaveText('1 of 28 lit');
  const csv = await page.evaluate(() => (window as any).__rq.csv());
  expect(csv.split('\n')[0]).toContain('participant_id,experience_stratum,family_order,task_id');
  expect(csv).toMatch(/X01-01/);
  // isolation: only the RQ key is written
  const keys = await page.evaluate(() => Object.keys(localStorage));
  expect(keys).toEqual([KEY]);
});

test('reduced motion: tasks stay playable and the win card follows quickly', async ({page}) => {
  test.setTimeout(150000);
  await page.emulateMedia({reducedMotion: 'reduce'});
  const {errors} = await boot(page); await choose(page, 'X04-01');
  await solveWithHints(page, 'X04');
  await expect(page.locator('#win .card')).toContainText('Lantern lit', {timeout: 3000});
  expect(errors).toEqual([]);
});

test('mobile layout: HUD buttons are at least 44 px and nothing overflows (X05 and X06 controls included)', async ({page}) => {
  await boot(page);
  for (const id of ['X05-04', 'X06-02']) {
    await page.evaluate(() => (window as any).__rq.home()); await choose(page, id);
    const small = await page.locator('#bBack, #bHelp, #bReset, #bUndo, #hint, .rq-ring button, .rq-slicectl button').evaluateAll(els => els.filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.height < 44 || r.width < 44); }).map(e => e.id || e.className));
    expect(small, id).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    // controls must not sit on top of the rules bar
    const rules = await page.locator('#liveRules').boundingBox();
    const ctl = await page.locator('.rq-rings, .rq-slicectl').first().boundingBox();
    expect(ctl!.y + ctl!.height).toBeLessThanOrEqual(rules!.y + 1);
  }
});

test('ring input: drag to turn, buttons to turn and lock (X05-02)', async ({page}) => {
  await boot(page); await choose(page, 'X05-02');
  const o0 = (await state(page)).o.slice();
  const free = await page.evaluate(() => { const m = (window as any).__rq.current().model; return [...Array(m.rings).keys()].filter(i => !m.fixed.includes(i)); });
  const r = free[0];
  await page.locator(`[data-ring="${r}"][data-dir="1"]`).click();
  expect((await state(page)).o[r]).not.toBe(o0[r]);
  await page.locator(`[data-ring="${r}"][data-lock]`).click();
  const locked = (await state(page)).o[r];
  await page.locator(`[data-ring="${r}"][data-dir="1"]`).click();
  expect((await state(page)).o[r]).toBe(locked);
  await expect(page.locator(`[data-ring="${r}"][data-lock]`)).toHaveAttribute('aria-pressed', 'true');
  await page.locator(`[data-ring="${r}"][data-lock]`).click();
  // physical drag on the ring
  const [x, y] = await page.evaluate(i => (window as any).__rq.stage.probe.screenOf('ring', i), r);
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 60, y, {steps: 6}); await page.mouse.move(x - 130, y, {steps: 6}); await page.mouse.up();
  await page.waitForTimeout(200);
  expect((await state(page)).o[r]).not.toBe(locked);
});
