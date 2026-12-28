// Drives the dev build in a real browser and takes screenshots.
// Usage: node tools/play.mjs <script.mjs> [outDir]   (dev server on :5173 must be running)
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const [script, out = 'shots'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
// A stuck page must not hang the run.
const limit = setTimeout(() => { console.log('TIME LIMIT'); process.exit(2); }, Number(process.env.LIMIT ?? 75) * 1000);
const browser = await chromium.launch({ channel: 'chrome', headless: process.env.HEADED !== '1', args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--mute-audio', '--autoplay-policy=no-user-gesture-required', ...(process.env.UNCAP ? ['--disable-frame-rate-limit', '--disable-gpu-vsync'] : [])] });
const page = await browser.newPage({ viewport: { width: Number(process.env.W ?? 1600), height: Number(process.env.H ?? 900) } });
const problems = [];
page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) problems.push(`${m.type()}: ${m.text()}`.slice(0, 600)); });
page.on('pageerror', (e) => problems.push(`pageerror: ${e.stack ?? e}`.slice(0, 900)));
const t0 = Date.now();
await page.goto(process.env.URL ?? 'http://localhost:5173/');
await page.waitForFunction(() => window.ashen && window.ashen.mode === 'title' && window.ashen.screens.open, null, { timeout: 12000 }).catch(async () => {
  console.log('GAME NEVER BECAME READY', problems.join('\n'));
  await browser.close();
  process.exit(1);
});
await page.evaluate(() => { window.ashen.auto = true; }).catch(() => {});
console.log('ready after', Date.now() - t0, 'ms');
const shot = (name) => page.screenshot({ path: `${out}/${name}.png` });
const sleep = (ms) => page.waitForTimeout(ms);
/** Jumps to a level, optionally with the gear expected for a region. */
const go = async (level, at = 'start', region = 0) => {
  await page.evaluate(async ([l, a, r]) => {
    const g = window.ashen;
    g.screens.clear();
    while (g.mode === 'loading') await new Promise((x) => setTimeout(x, 50));
    if (r) g.outfit(r);
    await g.travel(l, a, { quiet: true });
    g.hud.clear();
  }, [level, at, region]);
};
try {
  const mod = await import(pathToFileURL(resolve(script)).href);
  await mod.default({ page, shot, sleep, go, browser });
} catch (e) {
  console.log('SCRIPT FAILED', e.stack ?? e);
}
console.log(problems.length ? `PROBLEMS\n${[...new Set(problems)].join('\n')}` : 'no console problems');
clearTimeout(limit);
await browser.close();
