// Pre-renders the board previews the explore screen shows: one picture per chapter with its
// boards side by side (160x120 each), drawn by the game's own preview renderer.
//   npm run build && node tools/menu/thumbs.mjs [from] [to]
// Writes public/media/thumbs/<family>-<chapter>.webp and skips chapters that exist.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

const OUT = 'public/media/thumbs';
mkdirSync(OUT, { recursive: true });
const server = spawn('npx', ['vite', 'preview', '--host', '127.0.0.1', '--port', '4180', '--strictPort'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 480, height: 800 } });
  await page.goto('http://127.0.0.1:4180/');
  await page.waitForFunction(() => window.GLBuild && typeof window.chapters35 === 'function', null, { timeout: 120000 });
  await page.evaluate(() => {
    const w = document.getElementById('glWelcomeV3');
    w?.close?.();
    w?.remove();
    new Function("browse35('thumbs')")();
  });
  const chapters = await page.evaluate(() => new Function('return GL27_DATA.chapters.map(c=>[c.family,c.chapter])')());
  const [from = 0, to = chapters.length] = process.argv.slice(2).map(Number);
  for (const [f, ch] of chapters.slice(from, to)) {
    const file = `${OUT}/${f}-${ch}.webp`;
    if (existsSync(file)) continue;
    const t = Date.now();
    const url = await page.evaluate(
      ([f, ch]) => {
        const c = new Function('f', 'ch', 'return GL27_DATA.chapters.find(x=>x.family===f&&x.chapter===ch)')(f, ch);
        const render = new Function('return glR4ArtRenderer')();
        const W = 160, H = 120;
        const cv = document.createElement('canvas');
        cv.width = W * c.keys.length;
        cv.height = H;
        const g = cv.getContext('2d');
        return (async () => {
          for (let i = 0; i < c.keys.length; i++) {
            const u = render(f % 8, c.keys[i], '');
            if (!u) continue;
            const im = new Image();
            im.src = u;
            await im.decode();
            g.drawImage(im, i * W, 0, W, H);
          }
          return cv.toDataURL('image/webp', 0.82);
        })();
      },
      [f, ch],
    );
    writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
    console.log(file, Date.now() - t, 'ms');
  }
} finally {
  await browser.close();
  server.kill();
}
