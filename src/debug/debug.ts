import { ARMORS, ITEMS, MATERIALS, RUNES } from '../data/items';
import { LEVELS } from '../data/levels';
import { SKILLS } from '../data/skills';
import { WEAPONS } from '../data/weapons';
import type { Game } from '../game';
import { hurtEnemy } from '../sim/combat';
import { addCount, gainXp, xpForLevel } from '../sim/profile';
import { fitSlots, newWeapon } from '../sim/trade';
import { h } from '../ui/dom';
import type { Screen } from '../ui/screens';

/** Level, weapon and armor a player usually has when they reach a region. */
const KIT: Record<number, { level: number; plus: number; armor: string; flags: string[]; flask: number }> = {
  1: { level: 3, plus: 1, armor: 'castaway', flags: ['trig:shore:wake', 'metWarden'], flask: 3 },
  2: { level: 9, plus: 4, armor: 'wardenmail', flags: ['trig:shore:wake', 'metWarden', 'captain', 'sealGiven'], flask: 4 },
  3: { level: 15, plus: 7, armor: 'wardenmail', flags: ['trig:shore:wake', 'metWarden', 'captain', 'sealGiven', 'mother', 'motherTold'], flask: 7 },
};

/** Brings a profile up to the expected strength for a region. Never lowers anything. */
export function outfit(g: Game, region: number): void {
  const p = g.profile;
  const k = KIT[region];
  while (p.level < k.level) gainXp(p, xpForLevel(p.level) - p.xp);
  for (const w of p.weapons) {
    w.level = Math.max(w.level, k.plus);
    fitSlots(w);
  }
  if (!p.armors.includes(k.armor)) p.armors.push(k.armor);
  if (p.armor === 'castaway') p.armor = k.armor;
  for (const f of k.flags) if (!p.flags.includes(f)) p.flags.push(f);
  p.flask.max = Math.max(p.flask.max, k.flask);
  p.flask.charges = p.flask.max;
}

export function giveAll(g: Game): void {
  const p = g.profile;
  for (const id of Object.keys(WEAPONS)) if (!p.weapons.some((w) => w.id === id)) p.weapons.push(newWeapon(id));
  if (p.equipped[1] === null) p.equipped[1] = 1;
  for (const id of Object.keys(ARMORS)) if (!p.armors.includes(id)) p.armors.push(id);
  for (const id of Object.keys(MATERIALS)) addCount(p.materials, id, 40);
  for (const id of Object.keys(RUNES)) addCount(p.runes, id, 2);
  for (const id of Object.keys(ITEMS)) addCount(p.items, id, 5);
  p.tonic ??= 'fury';
  p.gold += 5000;
}

export function learnAll(g: Game): void {
  const p = g.profile;
  for (const s of Object.values(SKILLS)) p.skills[s.id] = s.ranks.length;
  p.slots = ['whirlwind', 'waveSlash', 'timeSlow'];
}

export function debugScreen(g: Game): Screen {
  const act = (label: string, run: () => void, close = false): HTMLElement =>
    h('button.btn.solid', { onclick: () => { run(); if (close) g.screens.clear(); else draw(); } }, label);
  const body = h('div');
  const draw = (): void => {
    const w = g.world;
    const names = Object.values(LEVELS);
    body.replaceChildren(
      h('h3', 'Go to'),
      h('div.grid', names.map((l) => act(l.name, () => { outfit(g, l.region); void g.travel(l.id, 'start'); }, true))),
      h('h3', 'Go to boss'),
      h('div.grid', names.filter((l) => l.boss).map((l) => act(l.name, () => {
        outfit(g, l.region);
        g.profile.flags = g.profile.flags.filter((f) => f !== l.boss!.flag && !f.startsWith('ending:'));
        void g.travel(l.id, l.lamps[l.lamps.length - 1].id);
      }, true))),
      h('h3', 'Player'),
      h('div.grid',
        act(`Cannot die: ${w?.god ? 'on' : 'off'}`, () => { g.god = !g.god; if (w) w.god = g.god; }),
        act('Full health', () => { if (w) { w.heal(9999); w.profile.flask.charges = w.profile.flask.max; } }),
        act('Level up', () => { gainXp(g.profile, xpForLevel(g.profile.level) - g.profile.xp); w?.refreshStats(); }),
        act('All items', () => { giveAll(g); w?.refreshStats(); }),
        act('All skills', () => { learnAll(g); w?.refreshStats(); }),
        act(`Play by itself: ${g.autoplay ? 'on' : 'off'}`, () => { g.autoplay = !g.autoplay; }),
        act('500 gold', () => { g.profile.gold += 500; }),
      ),
      h('h3', 'World'),
      h('div.grid',
        act('Defeat nearby enemies', () => { if (w) for (const e of [...w.enemies]) if (!e.def.boss && e.def.ai !== 'dummy' && Math.hypot(e.x - w.player.x, e.z - w.player.z) < 20) hurtEnemy(w, e, 99999); }),
        act('Boss to next phase', () => { const b = w?.boss; if (w && b?.state === 'fighting') { const next = b.enemy.def.boss!.phases[b.enemy.phase + 1]; b.enemy.hp = Math.max(1, Math.min(b.enemy.hp, b.enemy.maxHp * (next ? next.at + 0.01 : 0.02))); } }),
        act('Reveal map', () => g.map?.explored.reveal(0, 0, 999)),
        act('Reload area', () => { if (w) void g.travel(w.level.def.id, 'start'); }, true),
        act('Ending: the lamp', () => void g.scene('endLight'), true),
        act('Ending: the lens', () => void g.scene('endDark'), true),
      ),
    );
    g.screens.focusFirst();
  };
  draw();
  return { el: h('div.screen.debug', h('div.panel', h('h2', 'Debug'), body)) };
}
