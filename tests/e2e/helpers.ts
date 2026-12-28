import { expect, type Page } from '@playwright/test';
import type { Game } from '../../src/game';

declare global {
  interface Window {
    ashen: Game;
  }
}

/** Opens the game and collects anything the browser complains about. */
export async function open(page: Page): Promise<string[]> {
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') problems.push(m.text());
  });
  await page.goto('/');
  await page.waitForFunction(() => window.ashen?.mode === 'title' && window.ashen.screens.open);
  await page.evaluate(() => {
    window.ashen.auto = true;
  });
  return problems;
}

export async function jump(page: Page, level: string, at = 'start', region = 0): Promise<void> {
  await page.evaluate(
    async ([l, a, r]) => {
      const g = window.ashen;
      g.screens.clear();
      if (r) g.outfit(r as number);
      await g.travel(l as string, a as string, { quiet: true });
    },
    [level, at, region],
  );
  await expect.poll(() => page.evaluate(() => window.ashen.mode)).toBe('play');
}
