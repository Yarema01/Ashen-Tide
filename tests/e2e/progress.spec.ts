import { expect, test } from '@playwright/test';
import { jump, open } from './helpers';

test('forging, skills and runes made in the menus survive a reload', async ({ page }) => {
  const problems = await open(page);
  await jump(page, 'village');
  await page.evaluate(() => {
    const g = window.ashen;
    const p = g.profile;
    p.gold = 500;
    p.points = 1;
    p.materials = { tideiron: 5, chitin: 5 };
    p.runes = { fire1: 1 };
    p.flags.push('metWarden');
    // The first use lights the lamp, the next one rests and opens the menu.
    g.world!.interactions.restAt('square');
    g.world!.interactions.restAt('square');
  });
  await expect(page.getByRole('heading', { name: 'Saltmere', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');

  await page.evaluate(() => {
    const w = window.ashen.world!;
    const smith = w.level.def.npcs.find((n) => n.id === 'smith')!;
    w.player.x = smith.x + 1;
    w.player.z = smith.z + 1;
  });
  await page.waitForTimeout(1000);
  await page.keyboard.press('KeyF');
  await page.getByRole('button', { name: 'Forge to +1', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Tidewarden Longsword +1' })).toBeVisible();
  await page.keyboard.press('Escape');

  await page.keyboard.press('KeyI');
  await page.getByRole('button', { name: /Empty slot/ }).click();
  await page.getByRole('button', { name: /Ember Rune I x1/ }).click();
  // The blade glows in the colour of its rune right away.
  expect(JSON.parse(await page.evaluate(() => window.ashen.view.heroLook)).glow).toBe(0xff7a2e);
  await page.keyboard.press('KeyE');
  await page.getByRole('button', { name: 'Water Dash' }).click();
  await page.getByRole('button', { name: 'Learn', exact: true }).click();
  await page.keyboard.press('Escape');

  await page.reload();
  await page.waitForFunction(() => window.ashen?.mode === 'title' && window.ashen.screens.open);
  await page.evaluate(() => { window.ashen.auto = true; });
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect.poll(() => page.evaluate(() => window.ashen.mode)).toBe('play');
  const p = await page.evaluate(() => ({ at: window.ashen.world!.level.def.id, ...window.ashen.profile }));
  expect(p.at).toBe('village');
  expect(p.weapons[0]).toEqual({ id: 'longsword', level: 1, runes: ['fire1'] });
  expect(p.gold).toBe(470);
  expect(p.skills).toEqual({ waterDash: 1 });
  expect(p.slots[0]).toBe('waterDash');
  expect(problems).toEqual([]);
});

test('"Save and quit to title" keeps the voyage for Continue', async ({ page }) => {
  const problems = await open(page);
  await jump(page, 'village');
  await page.evaluate(() => {
    window.ashen.profile.gold = 321;
    // Continue starts at the last Tidelamp rested at.
    window.ashen.profile.home = { level: 'village', lamp: 'square' };
  });
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Save and quit to title' }).click();
  await page.waitForFunction(() => window.ashen.mode === 'title' && window.ashen.screens.open);
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect.poll(() => page.evaluate(() => window.ashen.mode)).toBe('play');
  const p = await page.evaluate(() => ({ at: window.ashen.world!.level.def.id, gold: window.ashen.profile.gold }));
  expect(p).toEqual({ at: 'village', gold: 321 });
  expect(problems).toEqual([]);
});

test('dying drops the gold, and it can be picked up again', async ({ page }) => {
  const problems = await open(page);
  await jump(page, 'shore');
  await page.evaluate(() => {
    const w = window.ashen.world!;
    window.ashen.profile.gold = 120;
    w.enemies = [];
    w.player.hp = 1;
    w.level.def.traps.length = 0;
    // Well away from where the player wakes up, or the gold would be picked up at once.
    const far = w.level.def.lamps.find((l) => l.id === 'hulk')!;
    w.player.x = far.x + 2;
    w.player.z = far.z + 2;
    // A real blow from a real enemy.
    const e = w.spawnEnemy('sailor', w.player.x + 1.4, w.player.z);
    e.facing = Math.atan2(w.player.x - e.x, w.player.z - e.z);
  });
  await expect.poll(() => page.evaluate(() => window.ashen.mode), { timeout: 15000 }).toBe('dead');
  expect(await page.evaluate(() => window.ashen.profile.gold)).toBe(0);
  await expect.poll(() => page.evaluate(() => window.ashen.mode), { timeout: 15000 }).toBe('play');
  await page.evaluate(() => {
    const w = window.ashen.world!;
    const lost = window.ashen.profile.lost!;
    if (lost.gold !== 120) throw new Error(`lost ${lost.gold}`);
    w.god = true;
    w.player.x = lost.x + 0.4;
    w.player.z = lost.z;
  });
  await expect.poll(() => page.evaluate(() => window.ashen.profile.gold)).toBe(120);
  expect(await page.evaluate(() => window.ashen.profile.lost)).toBeNull();
  expect(problems).toEqual([]);
});
