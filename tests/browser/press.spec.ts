import { expect, test } from '@playwright/test';

// A touch on a cell answers at once: the cell sinks and a tick sounds before the finger lifts.
test('a cell answers the touch before release', async ({ page }) => {
  await page.goto('./');
  await page.waitForFunction(() => (window as any).GLBuild && (window as any).GLPressTick, null, { timeout: 90_000 });
  await page.evaluate(() => {
    const w = document.getElementById('glWelcomeV3') as any;
    w?.close?.();
    w?.remove();
    (window as any).__ticks = 0;
    const t = (window as any).GLPressTick;
    (window as any).GLPressTick = () => {
      (window as any).__ticks++;
      t();
    };
    const e = new Function('return gl27E()')();
    for (const k of new Function('return GL27_DATA.chapters.find(c=>c.family===0&&c.chapter===1).keys')()) e.ranks[k] = 3;
    new Function("browse35('x');gl27Enter(GL27_DATA.chapters.find(c=>c.family===0&&c.chapter===2).keys[0])")();
  });
  await expect.poll(() => page.evaluate(() => new Function('return screen35')()), { timeout: 60_000 }).toBe('game');
  await page.waitForTimeout(1500);
  const pt = await page.evaluate(() => {
    const c = new Function('return cells.find(c=>!c.missing)')();
    const st = document.getElementById('stage')!;
    const p = new Function('c', 'w', 'h', 'return s4Project(c,w,h)')(c, st.clientWidth, st.clientHeight);
    const r = st.getBoundingClientRect();
    return { x: r.left + p.x, y: r.top + p.y };
  });
  await page.mouse.move(pt.x, pt.y);
  await page.evaluate(() => { (window as any).__ev = []; const cv = new Function('return canvas')(); for (const n of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture','gotpointercapture']) cv.addEventListener(n, () => (window as any).__ev.push(n + ':' + !!new Function('return s4Press')())); document.addEventListener('pointerdown', () => (window as any).__ev.push('doc:' + !!new Function('return s4Press')())); });
  await page.mouse.down();
  await page.waitForTimeout(120);
  await page.mouse.up();
  // right after the touch, before release: the cell is pressed and the tick has sounded
  const ev: string[] = await page.evaluate(() => (window as any).__ev);
  expect(ev[ev.indexOf('doc:true') - 1]).toBe('pointerdown:true');
  expect(ev.indexOf('doc:true')).toBeLessThan(ev.indexOf('pointerup:false'));
  expect(await page.evaluate(() => (window as any).__ticks)).toBe(1);
});
