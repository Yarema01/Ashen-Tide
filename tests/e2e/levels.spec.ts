import { expect, test } from '@playwright/test';
import { LEVELS } from '../../src/data/levels';
import { jump, open } from './helpers';

test('every level loads, draws and runs without a console problem', async ({ page }) => {
  const problems = await open(page);
  for (const l of Object.values(LEVELS)) {
    await jump(page, l.id, 'start', l.region);
    await page.waitForTimeout(500);
    const seen = await page.evaluate(() => {
      const g = window.ashen;
      return { id: g.world!.level.def.id, calls: g.view.gl.info.render.calls, hud: g.hud.root.textContent };
    });
    expect(seen.id).toBe(l.id);
    expect(seen.calls, `${l.id} draw calls`).toBeGreaterThan(10);
    expect(problems, l.id).toEqual([]);
  }
});

test('leaving through an exit arrives in the next level', async ({ page }) => {
  const problems = await open(page);
  await jump(page, 'shore');
  await page.evaluate(() => {
    const w = window.ashen.world!;
    w.god = true;
    const x = w.level.def.exits.find((e) => e.to === 'village')!;
    w.player.x = x.x;
    w.player.z = x.z;
  });
  await expect.poll(() => page.evaluate(() => (window.ashen.mode === 'play' ? window.ashen.world!.level.def.id : '')), { timeout: 8000 }).toBe('village');
  expect(problems).toEqual([]);
});
