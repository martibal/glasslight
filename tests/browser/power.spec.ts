import { expect, test, type Page } from '@playwright/test';

// Power (optimize.mjs steps 34 to 36, src/game/glassWave.ts): nothing is drawn that the player would
// not see change. Every WebGL draw call is counted per canvas, so all renderers are covered: the
// board, the atmosphere and the geometry boards' own renderer and sky.
test.use({ reducedMotion: 'no-preference', locale: 'nb-NO' });

const counting = () => {
  const w = window as unknown as { __draws: Record<string, number> };
  w.__draws = {};
  const tag = (c: WebGLRenderingContext) => {
    const el = c.canvas as HTMLCanvasElement;
    return el.id || el.className || (el.closest?.('dialog')?.id ? el.closest('dialog')!.id + ' canvas' : 'other');
  };
  for (const P of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype] as unknown as Record<string, (...a: unknown[]) => unknown>[])
    for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
      const o = P[k];
      if (!o) continue;
      P[k] = function (this: WebGLRenderingContext, ...a: unknown[]) {
        const t = tag(this);
        w.__draws[t] = (w.__draws[t] || 0) + 1;
        return o.apply(this, a);
      };
    }
};
const js = <T>(page: Page, code: string, a?: unknown) => page.evaluate(([c, x]) => new Function('a', c)(x), [code, a] as const) as Promise<T>;
/** draw calls per canvas during ms */
const draws = async (page: Page, ms: number) => {
  await js(page, 'for(const k in window.__draws)delete window.__draws[k]');
  await page.waitForTimeout(ms);
  return js<Record<string, number>>(page, 'return {...window.__draws}');
};
/** Waits until a canvas comes to rest: 1.5 s without a draw. On a CI runner, drawing in software at
 *  a few frames a second, easings measured in frames take longer to settle than on a phone; what
 *  matters is that the board stops, and stays stopped. */
async function rest(page: Page, canvas: (d: Record<string, number>) => number, timeout = 45_000) {
  const end = Date.now() + timeout;
  let d: Record<string, number> = {};
  while (Date.now() < end) {
    d = await draws(page, 1500);
    if (canvas(d) === 0) return { rested: true, d };
  }
  return { rested: false, d };
}
const main = (d: Record<string, number>) => d.glMainCanvas || 0;
async function start(page: Page) {
  if (process.env.PW_SLOW) await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.PW_SLOW) });
  await page.addInitScript(counting);
  await page.goto('./');
  await page.waitForFunction(() => (window as any).GLBuild && (window as any).GLPressTick && (window as any).GLWave, null, { timeout: 90_000 });
  await js(page, "const w=document.getElementById('glWelcomeV3');w?.close?.();w?.remove();const e=gl27E();for(const k of GL27_DATA.chapters.flatMap(c=>c.keys))e.ranks[k]=3;browse35('x')");
}
async function open(page: Page, key: string) {
  await js(page, 'gl27Enter(a)', key);
  await expect.poll(() => js(page, 'return screen35'), { timeout: 60_000 }).toBe('game');
  await page.waitForTimeout(3500); // the board settles: opening, first frames, compile
}
const first = (page: Page, family: number) => js<string>(page, 'return GL27_DATA.chapters.find(c=>c.family===a&&c.chapter===1)?.keys[0]||""', family);
async function tap(page: Page) {
  const pt = await js<{ x: number; y: number } | null>(
    page,
    "const st=document.getElementById('stage'),r=st.getBoundingClientRect();for(const c of cells.filter(c=>!c.missing)){const q=s4Project(c,st.clientWidth,st.clientHeight);if(q&&q.x>20&&q.y>20&&q.x<st.clientWidth-20&&q.y<st.clientHeight-20)return {x:r.left+q.x,y:r.top+q.y};}return null",
  );
  expect(pt).not.toBeNull();
  await page.mouse.click(pt!.x, pt!.y);
}

test('a still board is not drawn again, in every family', async ({ page }) => {
  test.setTimeout(600_000);
  await start(page);
  const families = await js<number[]>(page, 'return [...new Set(GL27_DATA.chapters.map(c=>c.family))]');
  expect(families.length).toBeGreaterThan(8);
  for (const f of families) {
    const key = await first(page, f);
    await open(page, key);
    const r = await rest(page, main);
    expect(r.rested, `family ${f} ${key}: ${JSON.stringify(r.d)}`).toBe(true);
    // and it stays at rest
    const d = await draws(page, 2000);
    expect(main(d), `family ${f} ${key}, after rest: ${JSON.stringify(d)}`).toBe(0);
    // the atmosphere at most 15 a second during play (some slack for timer jitter)
    expect(d.glAtm11Canvas || 0, `family ${f}`).toBeLessThanOrEqual(34);
    await js(page, 'openHome35()');
    await page.waitForTimeout(800);
  }
});

test('a tap draws until its animations end, a wave cut short leaves nothing running', async ({ page }) => {
  test.setTimeout(300_000);
  await start(page);
  const a = await first(page, 0),
    b = await js<string>(page, 'return GL27_DATA.chapters.find(c=>c.family===0&&c.chapter===2).keys[0]');
  await open(page, a);
  await tap(page);
  expect((await draws(page, 400)).glMainCanvas || 0).toBeGreaterThan(0);
  expect((await rest(page, main)).rested).toBe(true);

  // a new light, and another board before its wave is over
  await tap(page);
  await js(page, 'openHome35()');
  await open(page, b);
  expect(await js(page, 'return GLWave.st.pulse')).toBeNull();
  expect((await rest(page, main)).rested).toBe(true);
});

test('a completed side does not keep the board busy after its transition', async ({ page }) => {
  test.setTimeout(300_000);
  await start(page);
  const key = await js<string>(page, 'return GL27_DATA.chapters.flatMap(c=>c.keys).find(k=>LANTERN_LIBRARY[k]&&LANTERN_LIBRARY[k].faces.length>1)');
  await open(page, key);
  // a side completed long ago: its transition is over, so only the board's own state may count
  const busy = await js<boolean>(
    page,
    'const f=lantern.faces[0];f.glDTransition={target:true,from:1,at:performance.now()-5000,level:1,cross:0,crossFrom:0,phase:-2};return gl30LogicBusy(performance.now())',
  );
  expect(busy).toBe(false);
  expect((await rest(page, main)).rested).toBe(true);
});

test('switching boards gathers no graphics and no frame loops', async ({ page }) => {
  test.setTimeout(400_000);
  await start(page);
  const keys = [await first(page, 0), await first(page, 6)];
  await js(page, "window.__raf=0;const r=window.requestAnimationFrame;window.requestAnimationFrame=cb=>{window.__raf++;return r(cb)}");
  const sample = async () => {
    await js(page, 'window.__raf=0');
    await page.waitForTimeout(1000);
    return js<{ geo: number; tex: number; raf: number }>(page, 'return {geo:renderer.info.memory.geometries,tex:renderer.info.memory.textures,raf:window.__raf}');
  };
  let early = { geo: 0, tex: 0, raf: 0 };
  for (let i = 0; i < 6; i++) {
    await open(page, keys[i % 2]!);
    if (i === 1) early = await sample();
  }
  await open(page, keys[1]!);
  const late = await sample();
  expect(late.geo, JSON.stringify({ early, late })).toBeLessThanOrEqual(early.geo + 2);
  expect(late.tex).toBeLessThanOrEqual(early.tex + 1);
  // the same loops run, not one more per board
  expect(late.raf).toBeLessThanOrEqual(early.raf * 1.3 + 5);
});

test('nothing is drawn while the app is hidden, and a tap draws again after', async ({ page }) => {
  test.setTimeout(300_000);
  await start(page);
  await open(page, await first(page, 0));
  await js(page, "Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'))");
  // a frame already under way may still finish; after that, nothing
  const all = (d: Record<string, number>) => Object.values(d).reduce((n, v) => n + v, 0);
  expect((await rest(page, all, 10_000)).rested).toBe(true);
  expect(all(await draws(page, 2000))).toBe(0);
  await js(page, "Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});document.dispatchEvent(new Event('visibilitychange'))");
  await page.waitForTimeout(500);
  await tap(page);
  expect((await draws(page, 400)).glMainCanvas || 0).toBeGreaterThan(0);
});

test('a still geometry board is not drawn, and the atmosphere behind it rests', async ({ page }) => {
  test.setTimeout(400_000);
  await page.addInitScript(counting);
  await page.goto('./');
  await page.waitForFunction(() => (window as any).GLBuild && typeof (window as any).chapters35 === 'function', null, { timeout: 90_000 });
  await page.waitForTimeout(1500);
  await page.locator('#glWelcomeV3 button', { hasText: 'Jeg kan spillet fra før' }).click();
  for (let i = 0; i < 8 && (await page.locator('#glWelcomeV3[open]').count()); i++) {
    await page.locator('#glWelcomeV3[open] button:visible').last().click();
    await page.waitForTimeout(600);
  }
  for (const name of ['Rosett', 'Torus']) {
    await js(page, 'chapters35()');
    const ex = page.locator('#glExplore');
    await ex.locator('.glEx-card', { hasText: name }).first().click();
    await ex.locator('.glEx-board').first().click();
    await expect(page.locator('#ring31[open]')).toBeVisible({ timeout: 60_000 });
    await page.waitForTimeout(8000); // past the old self-turning point (6 s)
    // the board itself, whatever its canvas is called: everything but the two skies
    const board = (d: Record<string, number>) => Object.entries(d).filter(([k]) => k !== 'glAtm11Canvas' && k !== 'sky38').reduce((n, [, v]) => n + v, 0);
    expect((await rest(page, board)).rested, name).toBe(true);
    const d = await draws(page, 2000);
    expect(board(d), `${name}: ${JSON.stringify(d)}`).toBe(0);
    expect(d.glAtm11Canvas || 0, name).toBe(0);
    expect(d.sky38 || 0, name).toBeLessThanOrEqual(34);
    await js(page, "document.getElementById('ring31')?.close();openHome35()");
    await page.waitForTimeout(1000);
  }
});
