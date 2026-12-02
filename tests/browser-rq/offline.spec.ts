import {test, expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

// The deliverable is one HTML file that must work from a file:// URL with the network switched off.
const FILE = resolve(process.cwd(), 'dist-rq/index.html');
test('single-file build: opens from file://, offline, plays a task, makes no external request', async ({browser}) => {
  const ctx = await browser.newContext({offline: true, viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true});
  const page = await ctx.newPage();
  const external: string[] = [], errors: string[] = [];
  page.on('request', r => { const u = r.url(); if (!u.startsWith('file:') && !u.startsWith('data:') && !u.startsWith('blob:')) external.push(u); });
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(pathToFileURL(FILE).href);
  await expect(page.locator('#rqHome')).toBeVisible();
  await expect(page.locator('[data-task]')).toHaveCount(28);
  await page.locator('[data-task="X02-01"]').click(); await page.locator('#rqGo').click();
  await page.locator('#hint').click();
  await expect(page.locator('#ruleNotice')).not.toBeEmpty();
  await page.reload(); // storage works from file:// (or degrades quietly)
  await expect(page.locator('#rqHome')).toBeVisible();
  expect(external).toEqual([]); expect(errors).toEqual([]);
  await ctx.close();
});
test('the html file references no remote resource', () => {
  const html = readFileSync(FILE, 'utf8');
  expect(html).not.toMatch(/<script[^>]+src=/i);
  expect(html).not.toMatch(/<link[^>]+href=["']https?:/i);
  expect(html).not.toMatch(/\bfetch\(\s*["']https?:/);
  expect(html).not.toMatch(/\bXMLHttpRequest\b/);
  expect(html).not.toMatch(/new WebSocket|navigator\.sendBeacon/);
  const remote = [...html.matchAll(/https?:\/\/[^\s"'`)<>]+/g)].map(m => m[0]).filter(u => !/w3\.org|threejs\.org|github\.com\/mrdoob/.test(u));
  expect(remote).toEqual([]);
});
