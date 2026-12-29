import { expect, test } from '@playwright/test';

// Spheres get an inner surface under the tiles and a light from below; cylinders and flat boards
// neither.
test('spheres get their inner surface and their light from below, cylinders and flat boards neither', async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./');
  await page.waitForFunction(() => (window as any).GLBuild && typeof (window as any).chapters35 === 'function', null, { timeout: 90_000 });
  const look = (family: number) =>
    page.evaluate(
      (f) =>
        new Function(
          'f',
          `const k=GL27_DATA.chapters.find(c=>c.family===f&&c.chapter===1).keys[0];switchBoard(k);
           const fill=scene.children.find(o=>o.name==='glBottomFill'),view=scene.children.find(o=>o.name==='glViewFill');
           return {shell:!!root.children.find(o=>o.name==='glCurvedShell'),fill:(fill?fill.intensity:0)+(view?view.intensity:0)};`,
        )(f),
      family,
    );
  expect(await look(7)).toEqual({ shell: true, fill: expect.any(Number) });
  expect((await look(7)).fill).toBeGreaterThan(0);
  expect(await look(3)).toEqual({ shell: false, fill: 0 });
  expect(await look(0)).toEqual({ shell: false, fill: 0 });
  expect(errors).toEqual([]);
});
