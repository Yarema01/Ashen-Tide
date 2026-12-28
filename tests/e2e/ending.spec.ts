import { expect, test } from '@playwright/test';
import { jump, open } from './helpers';

for (const [kind, button, title] of [['light', 'Take his place', 'The Keeper’s Light'], ['dark', 'Break the lens', 'The Unlit Shore']] as const) {
  test(`beating the Keeper and choosing "${button}" reaches its own ending`, async ({ page }) => {
    const problems = await open(page);
    await page.evaluate(() => window.ashen.profile.flags.push('trig:stair:keeper'));
    await jump(page, 'stair', 'boss');
    await page.evaluate(() => {
      const w = window.ashen.world!;
      w.god = true;
      w.player.x = w.player.px = 42;
    });
    await page.waitForFunction(() => window.ashen.world?.boss?.state === 'fighting');
    await page.evaluate(() => {
      const e = window.ashen.world!.boss!.enemy;
      e.phase = 2;
      e.state = 'chase';
      e.invulnerable = false;
      e.hp = 1;
      e.status = { poison: { n: 5, t: 5, tick: 0.45, power: 60 } };
    });
    await page.waitForFunction(() => window.ashen.mode === 'scene', null, { timeout: 10000 });
    const choice = page.getByRole('button', { name: button });
    await expect(async () => {
      await page.keyboard.press('Space');
      await expect(choice).toBeVisible({ timeout: 250 });
    }).toPass({ timeout: 12000 });
    await choice.click();
    const heading = page.getByRole('heading', { name: title });
    await expect(async () => {
      if (!(await heading.isVisible())) await page.keyboard.press('Space');
      await expect(heading).toBeVisible({ timeout: 250 });
    }).toPass({ timeout: 20000 });
    await page.getByRole('button', { name: 'Walk the isles' }).click();
    await page.waitForFunction(() => window.ashen.mode === 'play' && window.ashen.world?.level.def.id === 'village');
    const flags = await page.evaluate(() => window.ashen.profile.flags.filter((f) => f.startsWith('ending:')));
    expect(flags).toEqual([`ending:${kind}`]);
    expect(problems).toEqual([]);
  });
}

test('a player who left before choosing finds the choice waiting at the lens', async ({ page }) => {
  const problems = await open(page);
  await page.evaluate(() => window.ashen.profile.flags.push('trig:stair:keeper', 'keeper'));
  await jump(page, 'stair', 'boss');
  await page.evaluate(() => {
    const p = window.ashen.world!.player;
    p.x = p.px = 33;
    p.z = p.pz = 33.6;
  });
  const later = page.getByRole('button', { name: 'Step back' });
  await expect(async () => {
    if (!(await later.isVisible())) await page.keyboard.press('Space');
    await expect(later).toBeVisible({ timeout: 250 });
  }).toPass({ timeout: 8000 });
  await later.click();
  await expect.poll(() => page.evaluate(() => window.ashen.mode)).toBe('play');
  const after = await page.evaluate(() => ({ target: window.ashen.view.rig.target, endings: window.ashen.profile.flags.filter((f) => f.startsWith('ending:')) }));
  expect(after).toEqual({ target: null, endings: [] });
  expect(problems).toEqual([]);
});
