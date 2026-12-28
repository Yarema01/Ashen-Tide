// Opens the built game straight from disk, the way a double-click does, and checks that a save survives a restart.
// Usage: node tools/file-check.mjs   (after npm run build)
import { chromium } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const url = pathToFileURL(resolve('dist/index.html')).href;
const profile = mkdtempSync(join(tmpdir(), 'ashen-check-'));
const problems = [];
const outside = [];
const start = async () => {
  const ctx = await chromium.launchPersistentContext(profile, { channel: 'chrome', args: ['--mute-audio'] });
  const page = ctx.pages()[0] ?? (await ctx.newPage());
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) problems.push(m.text()); });
  page.on('pageerror', (e) => problems.push(String(e)));
  page.on('request', (r) => { if (/^(https?|wss?):/.test(r.url())) outside.push(r.url()); });
  await page.goto(url);
  await page.waitForFunction(() => window.ashen?.mode === 'title' && window.ashen.screens.open);
  return { ctx, page };
};
let failed = false;
try {
  let { ctx, page } = await start();
  await page.evaluate(async () => { const g = window.ashen; g.screens.clear(); await g.travel('shore', 'start', { quiet: true }); g.profile.gold = 321; g.save(); });
  await page.waitForTimeout(800);
  await ctx.close();
  ({ ctx, page } = await start());
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.waitForFunction(() => window.ashen.mode === 'play');
  const gold = await page.evaluate(() => window.ashen.profile.gold);
  await ctx.close();
  failed = gold !== 321 || problems.length > 0 || outside.length > 0;
  console.log(JSON.stringify({ url: 'file://.../dist/index.html', goldAfterRestart: gold, problems, networkRequests: outside }));
} finally {
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
process.exit(failed ? 1 : 0);
