// Runs the packed Ashen Tide.exe with a save of its own and checks the window, sound, quitting and saving.
// Usage: node tools/desktop-check.mjs   (after npm run desktop:build)
import { _electron } from '@playwright/test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const exe = resolve('release/Ashen Tide-win32-x64/Ashen Tide.exe');
const data = mkdtempSync(join(tmpdir(), 'ashen-exe-'));
const problems = [];
const start = async () => {
  const app = await _electron.launch({ executablePath: exe, args: ['--mute-audio'], env: { ...process.env, ASHEN_TIDE_DATA: data }, timeout: 30_000 });
  const page = await app.firstWindow();
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) problems.push(m.text()); });
  page.on('pageerror', (e) => problems.push(String(e)));
  await page.waitForFunction(() => window.ashen?.mode === 'title' && window.ashen.screens.open);
  return { app, page };
};
const full = (app) => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isFullScreen());
const quit = async ({ app, page }) => {
  const gone = app.waitForEvent('close', { timeout: 15_000 });
  await page.evaluate(() => { setTimeout(() => window.desktop.quit(), 50); });
  await gone;
};
const r = {};
let run;
try {
  run = await start();
  r.startsFullscreen = await full(run.app);
  r.soundBeforeAnyKey = await run.page.evaluate(() => window.ashen.audio.ctx?.state === 'running');
  r.quitButton = await run.page.getByRole('button', { name: 'Quit game' }).isVisible();
  r.gpu = await run.page.evaluate(() => { const c = document.createElement('canvas').getContext('webgl2'); const e = c.getExtension('WEBGL_debug_renderer_info'); return c.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : c.RENDERER); });
  await run.page.evaluate(() => window.ashen.toggleFullscreen());
  await run.page.waitForTimeout(1500);
  r.leavesFullscreen = !(await full(run.app));
  await run.page.evaluate(async () => { const g = window.ashen; g.auto = true; g.screens.clear(); await g.travel('shore', 'start', { quiet: true }); g.profile.gold = 321; g.frames.length = 0; });
  await run.page.waitForTimeout(4000);
  r.medianFrameMs = await run.page.evaluate(() => { const f = [...window.ashen.frames].sort((a, b) => a - b); return f.length ? +f[f.length >> 1].toFixed(2) : null; });
  if (process.argv[2]) await run.page.screenshot({ path: process.argv[2] });
  // No explicit save: closing the window has to do it.
  await quit(run);
  run = await start();
  r.remembersWindowed = !(await full(run.app));
  await run.page.getByRole('button', { name: 'Continue' }).click();
  await run.page.waitForFunction(() => window.ashen.mode === 'play');
  r.goldAfterRestart = await run.page.evaluate(() => window.ashen.profile.gold);
  await quit(run);
  run = null;
} finally {
  await run?.app.close();
  rmSync(data, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
}
const ok = r.startsFullscreen && r.soundBeforeAnyKey && r.quitButton && r.leavesFullscreen && r.remembersWindowed && r.goldAfterRestart === 321 && !problems.length;
console.log(JSON.stringify({ ok, ...r, problems }, null, 1));
process.exit(ok ? 0 : 1);
