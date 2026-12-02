import {expect, type Page} from '@playwright/test';

export const FAMILY_OF = (id: string) => id.slice(0, 3);
export async function boot(page: Page) {
  const errors: string[] = [], external: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', r => { const u = r.url(); if (!u.startsWith('http://127.0.0.1') && !u.startsWith('data:') && !u.startsWith('blob:')) external.push(u); });
  await page.goto('/');
  await expect(page.locator('#rqHome')).toBeVisible();
  return {errors, external};
}
export async function choose(page: Page, id: string) {
  await page.locator(`[data-task="${id}"]`).scrollIntoViewIfNeeded();
  await page.locator(`[data-task="${id}"]`).click();
  const go = page.locator('#rqGo');
  if (await go.isVisible().catch(() => false)) await go.click();
  await expect(page.locator('#rqHome')).toBeHidden();
}
const press = async (page: Page, [x, y]: number[], hold = false) => {
  await page.mouse.move(x, y); await page.mouse.down(); if (hold) await page.waitForTimeout(470); await page.mouse.up(); await page.waitForTimeout(60);
};
/** Performs one engine action with real pointer or button input (the same paths a player uses). */
export async function perform(page: Page, family: string, a: {type: string; id: number; value?: number}) {
  const pt = (kind: string, id: number) => page.evaluate(([k, i]) => (window as any).__rq.stage.probe.screenOf(k, i), [kind, id] as [string, number]);
  if (family === 'X05') {
    if (a.type === 'lock') { await page.locator(`[data-ring="${a.id}"][data-lock]`).click(); return; }
    const dir = Math.sign(a.value ?? 1);
    for (let i = 0; i < Math.abs(a.value ?? 1); i++) { await page.locator(`[data-ring="${a.id}"][data-dir="${dir}"]`).click(); await page.waitForTimeout(40); }
    return;
  }
  if (family === 'X06') {
    const dims: number[] = await page.evaluate(() => (window as any).__rq.current().model.dims);
    const z = a.id % dims[2];
    if ((await page.locator('[data-axis="2"]').getAttribute('aria-pressed')) !== 'true') await page.locator('[data-axis="2"]').click();
    const cur = await page.locator('.rq-slicectl b').textContent();
    let at = Number(/Layer (\d+)/.exec(cur ?? '')![1]) - 1;
    while (at !== z) { await page.locator(`[data-layer="${at < z ? 1 : -1}"]`).click(); at += at < z ? 1 : -1; }
    const [x, y] = await page.evaluate(i => (window as any).__rq.stage.probe.sliceClient(i), a.id);
    await press(page, [x, y], a.type === 'mark'); return;
  }
  const kind = family === 'X02' ? 'tile' : family === 'X04' ? 'edge' : 'cell';
  if (family === 'X03') { const n = await page.evaluate(() => (window as any).__rq.current().model.n); await page.evaluate(f => (window as any).__rq.stage.probe.turnTo(f), Math.floor(a.id / (n * n))); await page.waitForTimeout(60); }
  const p = await pt(kind, a.id);
  await press(page, p, a.type === 'mark' || a.type === 'lock');
}
/** Follows the game's own level-3 hints from the current board until the lantern is lit. Returns the number of moves. */
export async function solveWithHints(page: Page, family: string, max = 80) {
  let moves = 0;
  for (let step = 0; step < max; step++) {
    if (await page.evaluate(() => (window as any).__rq.engine()?.solved)) break;
    for (let l = 0; l < 3; l++) await page.locator('#hint').click();
    const h = await page.evaluate(() => { const x = (window as any).__rq.stage.probe.lastHint(); return x && {kind: x.kind, realize: x.realize ?? [], text: x.text}; });
    expect(h, 'a hint exists').toBeTruthy();
    if (h.kind === 'done') break;
    expect(h.kind, `hint kind at move ${step}: ${h.text}`).toBe('deduce');
    expect(h.realize.length).toBeGreaterThan(0);
    for (const a of h.realize) { await perform(page, family, a); moves++; }
  }
  return moves;
}
