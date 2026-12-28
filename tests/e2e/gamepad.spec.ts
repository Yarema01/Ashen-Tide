import { expect, test, type Page } from '@playwright/test';
import { open } from './helpers';

/** Puts a pretend standard gamepad in front of the game. Everything after that is the game's own code. */
async function plugIn(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const pad = { connected: true, mapping: 'standard', id: 'test pad', index: 0, timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) };
    (window as unknown as { testPad: typeof pad }).testPad = pad;
    navigator.getGamepads = () => [pad as unknown as Gamepad, null, null, null];
  });
}
const button = (page: Page, i: number, down: boolean): Promise<void> => page.evaluate(([n, d]) => {
  const b = (window as unknown as { testPad: { buttons: { pressed: boolean; value: number }[] } }).testPad.buttons[n as number];
  b.pressed = d as boolean;
  b.value = d ? 1 : 0;
}, [i, down]);
const stick = (page: Page, axes: number[]): Promise<void> => page.evaluate((a) => {
  (window as unknown as { testPad: { axes: number[] } }).testPad.axes = a;
}, axes);
const tap = async (page: Page, i: number): Promise<void> => {
  await button(page, i, true);
  await page.waitForTimeout(70);
  await button(page, i, false);
  await page.waitForTimeout(70);
};
const hero = (page: Page): Promise<{ x: number; z: number; state: string; facing: number }> => page.evaluate(() => {
  const p = window.ashen.world!.player;
  return { x: p.x, z: p.z, state: p.state, facing: p.facing };
});

test('a gamepad alone can start the game, walk, aim, fight and use the menus', async ({ page }) => {
  await plugIn(page);
  const problems = await open(page);
  await tap(page, 0); // A on "New voyage"
  // The opening story.
  await expect(async () => {
    if ((await page.evaluate(() => window.ashen.mode)) !== 'play') await tap(page, 0);
    expect(await page.evaluate(() => window.ashen.mode)).toBe('play');
  }).toPass({ timeout: 30000, intervals: [200] });
  await expect(page.locator('body')).toHaveClass(/pad/);

  // Left stick up walks towards the top of the screen, which is -x and -z.
  const a = await hero(page);
  await stick(page, [0, -1, 0, 0]);
  await page.waitForTimeout(500);
  await stick(page, [0, 0, 0, 0]);
  const b = await hero(page);
  expect(b.x + b.z).toBeLessThan(a.x + a.z - 1);

  // Right stick to the right aims the sword at +x and -z.
  await stick(page, [0, 0, 1, 0]);
  await page.waitForTimeout(250);
  await button(page, 2, true);
  await expect.poll(async () => (await hero(page)).state, { intervals: [15] }).toBe('attack');
  await button(page, 2, false);
  const c = await hero(page);
  expect(Math.sin(c.facing)).toBeGreaterThan(0.5);
  expect(Math.cos(c.facing)).toBeLessThan(-0.5);
  await stick(page, [0, 0, 0, 0]);
  await expect.poll(async () => (await hero(page)).state).toBe('free');

  await button(page, 4, true);
  await expect.poll(async () => (await hero(page)).state, { intervals: [15] }).toBe('block');
  await button(page, 4, false);
  await expect.poll(async () => (await hero(page)).state).toBe('free');

  await button(page, 0, true);
  await expect.poll(async () => (await hero(page)).state, { intervals: [15] }).toBe('dodge');
  await button(page, 0, false);
  await expect.poll(async () => (await hero(page)).state).toBe('free');

  // Menu, down to the second entry, open it, and back out.
  await tap(page, 9);
  await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible();
  await tap(page, 13);
  await expect(page.locator('.btn.focus')).toHaveText('Pack');
  await tap(page, 0);
  await expect(page.getByRole('heading', { name: 'Paused' })).toBeHidden();
  await tap(page, 1);
  await tap(page, 1);
  await expect.poll(() => page.evaluate(() => window.ashen.screens.open)).toBe(false);
  expect(problems).toEqual([]);
});
