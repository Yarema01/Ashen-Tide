// Runs a script in the desktop window with a save of its own and takes screenshots.
// Usage: npx vite build && node tools/window.mjs <script.mjs> [outDir]
import { _electron } from '@playwright/test';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [script, out = 'shots'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const data = mkdtempSync(join(tmpdir(), 'ashen-window-'));
const problems = [];
const app = await _electron.launch({ args: ['desktop/main.mjs', '--mute-audio'], env: { ...process.env, ASHEN_TIDE_DATA: data }, timeout: 30_000 });
// A stuck window must not stay open.
const limit = setTimeout(() => { console.log('TIME LIMIT'); app.process().kill(); process.exit(2); }, Number(process.env.LIMIT ?? 100) * 1000);
try {
  const page = await app.firstWindow();
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) problems.push(m.text().slice(0, 500)); });
  page.on('pageerror', (e) => problems.push(String(e.stack ?? e).slice(0, 800)));
  await app.evaluate(({ BrowserWindow }) => {
    const w = BrowserWindow.getAllWindows()[0];
    w.setFullScreen(false);
    w.unmaximize();
    w.setContentSize(1600, 900);
  });
  await page.waitForFunction(() => window.ashen?.mode === 'title' && window.ashen.screens.open, null, { timeout: 15_000 });
  await page.evaluate(() => { window.ashen.auto = true; });
  const shot = (name, clip) => page.screenshot({ path: `${out}/${name}.png`, clip });
  const sleep = (ms) => page.waitForTimeout(ms);
  /** Jumps to a level, optionally with the gear expected for a region. */
  const go = async (level, at = 'start', region = 0) => {
    await page.evaluate(async ([l, a, r]) => {
      const g = window.ashen;
      g.screens.clear();
      if (r) g.outfit(r);
      await g.travel(l, a, { quiet: true });
    }, [level, at, region]);
  };
  await (await import(pathToFileURL(resolve(script)).href)).default({ page, shot, sleep, go });
} catch (e) {
  console.log('FAILED', String(e).slice(0, 600));
  process.exitCode = 1;
} finally {
  clearTimeout(limit);
  await app.close().catch(() => {});
  try { rmSync(data, { recursive: true, force: true }); } catch { /* the window may still hold a file */ }
  console.log(problems.length ? [...new Set(problems)].slice(0, 8).join('\n') : 'no problems reported');
}
