import { expect, test, type Page } from '@playwright/test';
import { jump, open } from './helpers';

/** Texts on show that have no translation. */
const missing = (page: Page): Promise<string[]> => page.evaluate(() => [...window.ashen.untranslated]);

/** Clicks through every row and rune slot of the open tab without buying or learning anything. */
async function look(page: Page): Promise<void> {
  const ids = await page.locator('.screen:not(.under) .page .btn[data-id]').evaluateAll((l) => l.map((b) => (b as HTMLElement).dataset.id!));
  for (const id of ids.filter((i) => /^(w|a|t|m|r|s|c|g)[a-zA-Z0-9]+$/.test(i) && !['wear', 'charge'].includes(i))) {
    await page.evaluate((i) => {
      const b = document.querySelector<HTMLElement>(`.screen:not(.under) .page .btn[data-id="${i}"]:not([disabled])`);
      if (b && !b.closest('.single')) b.click();
    }, id);
  }
}

/** Buttons and tags whose words do not fit. */
const spills = (page: Page): Promise<string[]> =>
  page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.screen:not(.under) :is(.btn, .tag, .tab, h2, h3)')].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 3 && e.clientWidth > 0 && getComputedStyle(e).display !== 'inline').map((e) => e.textContent ?? ''));

test('the language can be changed, is kept, and leaves nothing in English', async ({ page }) => {
  const problems = await open(page);
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Українська' }).click();
  await expect(page.getByRole('heading', { name: 'Налаштування' })).toBeVisible();
  expect(await spills(page)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Нова подорож' })).toBeVisible();
  await page.reload();
  await page.waitForFunction(() => window.ashen?.mode === 'title' && window.ashen.screens.open);
  await page.evaluate(() => { window.ashen.auto = true; });
  await expect(page.getByRole('button', { name: 'Як грати' })).toBeVisible();
  await page.getByRole('button', { name: 'Як грати' }).click();
  expect(await spills(page)).toEqual([]);
  await page.keyboard.press('Escape');

  await jump(page, 'village', 'start', 2);
  await page.evaluate(() => {
    const p = window.ashen.profile;
    p.points = 4;
    p.gold = 5000;
    p.runes = { fire1: 3, frost2: 1, poison3: 1, lightning1: 2 };
    p.items = { fury: 2, ironskin: 1, galewater: 1, bitterroot: 1 };
    for (const m of ['tideiron', 'rootsilver', 'chitin', 'sailcloth', 'fang', 'thornwood', 'brineheart', 'heartwood']) p.materials[m] = 4;
    p.flags.push('metWarden', 'captain', 'sealGiven', 'mother', 'motherTold', 'quest:buttons', 'quest:handle');
    p.notes = ['shore/hatch', 'village/names'];
  });
  for (const tab of ['gear', 'skills', 'map', 'journal']) {
    await page.evaluate((t) => window.ashen.openPack(t), tab);
    await page.waitForTimeout(100);
    if (tab !== 'journal') await look(page);
    expect(await spills(page), tab).toEqual([]);
    await page.evaluate(() => window.ashen.screens.clear());
  }
  for (const npc of ['smith', 'alchemist', 'trainer']) {
    // A finished introduction and an open quest come first, so the shop is opened directly.
    await page.evaluate((n) => window.ashen['shop'](n), npc);
    const tabs = await page.locator('.screen:not(.under) .tab').count();
    for (let i = 0; i < Math.max(1, tabs); i++) {
      if (tabs) await page.locator('.screen:not(.under) .tab').nth(i).click();
      await look(page);
      expect(await spills(page), npc).toEqual([]);
    }
    await page.evaluate(() => window.ashen.screens.clear());
  }
  await page.evaluate(() => { window.ashen.world!.interactions.restAt('square'); window.ashen.world!.interactions.restAt('square'); });
  await expect(page.getByText('Мандрувати світлом ламп')).toBeVisible();
  expect(await missing(page)).toEqual([]);

  // Changing it in the middle of the game rewrites the overlay too.
  await page.evaluate(() => window.ashen.screens.clear());
  await expect(page.locator('.hud .weapon')).toContainText(/[а-яіїєґ]/);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Налаштування' }).click();
  await page.getByRole('button', { name: 'English' }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.hud .weapon')).not.toContainText(/[а-яіїєґ]/);
  expect(problems).toEqual([]);
});

test('every level can be entered and its people heard in Ukrainian', async ({ page }) => {
  const problems = await open(page);
  await page.evaluate(() => { window.ashen.settings.lang = 'uk'; window.ashen.applySettings(); });
  for (const level of ['shore', 'village', 'galleon', 'forest', 'hollow', 'lighthouse', 'stair']) {
    await jump(page, level, 'start', 1);
    // Stands next to everything that can be used, so that each prompt is written once.
    await page.evaluate(() => {
      const w = window.ashen.world!;
      w.god = true;
      const d = w.level.def;
      for (const o of [...d.lamps, ...d.chests, ...d.notes, ...d.npcs, ...w.level.doors.map((x) => x.def)]) {
        w.player.x = o.x + 0.8;
        w.player.z = o.z + 0.8;
        window.ashen.advance(0.05);
      }
    });
  }
  expect(await missing(page)).toEqual([]);
  expect(problems).toEqual([]);
});
