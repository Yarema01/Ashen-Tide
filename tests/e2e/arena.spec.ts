import { expect, test } from '@playwright/test';
import { jump, open } from './helpers';

test('walking, attacking and dodging respond to real keys and mouse', async ({ page }) => {
  const problems = await open(page);
  await jump(page, 'arena');
  await page.evaluate(() => {
    const w = window.ashen.world!;
    w.enemies = w.enemies.filter((e) => e.def.ai === 'dummy');
    w.player.x = 24;
    w.player.z = 30;
  });

  const at = (): Promise<{ x: number; z: number }> => page.evaluate(() => ({ x: window.ashen.world!.player.x, z: window.ashen.world!.player.z }));
  const a = await at();
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(400);
  await page.keyboard.up('KeyW');
  const b = await at();
  // Up on the screen is towards -x, -z under the fixed camera.
  expect(b.x).toBeLessThan(a.x - 0.8);
  expect(b.z).toBeLessThan(a.z - 0.8);

  await page.evaluate(() => {
    const w = window.ashen.world!;
    w.player.x = 24;
    w.player.z = 27.6;
  });
  await page.waitForTimeout(700);
  const spot = await page.evaluate(() => window.ashen.view.project(24, 0.6, 26));
  await page.mouse.move(spot.x * 1600, spot.y * 900);
  const before = await page.evaluate(() => window.ashen.world!.enemies[0].hp);
  for (let i = 0; i < 3; i++) {
    await page.mouse.click(spot.x * 1600, spot.y * 900);
    await page.waitForTimeout(260);
  }
  expect(await page.evaluate(() => window.ashen.world!.enemies[0].hp)).toBeLessThan(before);

  await page.keyboard.press('Space');
  await expect.poll(() => page.evaluate(() => window.ashen.world!.player.state)).not.toBe('attack');
  expect(problems).toEqual([]);
});
