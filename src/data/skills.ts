import type { SkillDef, TreeId } from './types';

export const TREES: Record<TreeId, { name: string; motto: string; color: string }> = {
  blade: { name: 'Blade', motto: 'End it quickly.', color: '#e0634a' },
  guard: { name: 'Guard', motto: 'Let them come.', color: '#d9b25a' },
  tide: { name: 'Tide', motto: 'Move like the water that spared you.', color: '#4fc0b8' },
  hunt: { name: 'Hunt', motto: 'Patience, then the throw.', color: '#9ab7e8' },
};

/** `tier` is the number of points that must already be in the tree. */
export const SKILLS: Record<string, SkillDef> = {
  // ---------------------------------------------------------------- Blade
  keenEdge: { id: 'keenEdge', tree: 'blade', name: 'Keen Edge', desc: 'Raises critical hit chance.', ranks: ['+4% crit chance', '+8% crit chance', '+12% crit chance'], tier: 0, col: 0 },
  flowingCombo: { id: 'flowingCombo', tree: 'blade', name: 'Flowing Combo', desc: 'Adds a spinning finisher to the end of the light combo.', ranks: ['Unlocks the finisher'], tier: 0, col: 2 },
  whirlwind: { id: 'whirlwind', tree: 'blade', name: 'Whirlwind', desc: 'Spin through the crowd, striking everything around you while you move.', ranks: ['7 hits, 60% damage each', '75% damage each', '90% damage each and pulls enemies in'], tier: 2, col: 1, active: { cooldown: 11, stamina: 25 } },
  cruelStrike: { id: 'cruelStrike', tree: 'blade', name: 'Cruel Strike', desc: 'Critical hits do more damage.', ranks: ['+15% crit damage', '+30% crit damage', '+45% crit damage'], requires: 'keenEdge', tier: 3, col: 0 },
  momentum: { id: 'momentum', tree: 'blade', name: 'Momentum', desc: 'Each hit in a row raises damage, up to five times. Taking a hit resets it.', ranks: ['+4% per hit', '+8% per hit'], requires: 'flowingCombo', tier: 3, col: 2 },
  executioner: { id: 'executioner', tree: 'blade', name: 'Executioner', desc: 'Finish what you started.', ranks: ['+35% damage to enemies below 30% health'], tier: 6, col: 1 },
  // ---------------------------------------------------------------- Guard
  steadyHands: { id: 'steadyHands', tree: 'guard', name: 'Steady Hands', desc: 'Widens the parry window.', ranks: ['+0.025 s', '+0.05 s', '+0.075 s'], tier: 0, col: 0 },
  ironStance: { id: 'ironStance', tree: 'guard', name: 'Iron Stance', desc: 'Blocking costs less stamina.', ranks: ['-13% block cost', '-26% block cost', '-39% block cost'], tier: 0, col: 2 },
  mendingCounter: { id: 'mendingCounter', tree: 'guard', name: 'Mending Counter', desc: 'Landing a counter after a parry restores health.', ranks: ['Heal 5% of max health', 'Heal 10%', 'Heal 15%'], requires: 'steadyHands', tier: 2, col: 0 },
  wardShell: { id: 'wardShell', tree: 'guard', name: 'Ward Shell', desc: 'A shell of hard light soaks up damage, then bursts and staggers those nearby.', ranks: ['Absorbs 30% of max health for 6 s', 'Absorbs 45%', 'Absorbs 60%'], tier: 2, col: 1, active: { cooldown: 18, stamina: 15 } },
  unbroken: { id: 'unbroken', tree: 'guard', name: 'Unbroken', desc: 'Raises maximum health.', ranks: ['+8% health', '+16% health', '+24% health'], requires: 'ironStance', tier: 3, col: 2 },
  shockParry: { id: 'shockParry', tree: 'guard', name: 'Breakwater', desc: 'A parry sends out a shockwave that staggers everyone near you.', ranks: ['Shockwave on parry'], requires: 'mendingCounter', tier: 5, col: 0 },
  secondWind: { id: 'secondWind', tree: 'guard', name: 'Second Wind', desc: 'Survive a killing blow with 30% health. Returns when you rest at a lamp.', ranks: ['Once per rest'], tier: 6, col: 1 },
  // ---------------------------------------------------------------- Tide
  waterDash: { id: 'waterDash', tree: 'tide', name: 'Water Dash', desc: 'Dash through enemies as water, cutting and chilling them. You cannot be hurt during it.', ranks: ['150% damage', '200% damage', '250% damage and 2 charges of chill'], tier: 0, col: 0, active: { cooldown: 7, stamina: 15 } },
  deepBreath: { id: 'deepBreath', tree: 'tide', name: 'Deep Breath', desc: 'More stamina, and it returns faster.', ranks: ['+8 stamina, +8% recovery', '+16, +16%', '+24, +24%'], tier: 0, col: 2 },
  waveSlash: { id: 'waveSlash', tree: 'tide', name: 'Wave Slash', desc: 'Throw a crescent of water that passes through enemies.', ranks: ['190% damage', '240% damage', '290% damage and a wider wave'], tier: 2, col: 1, active: { cooldown: 6, stamina: 18 } },
  undertow: { id: 'undertow', tree: 'tide', name: 'Undertow', desc: 'Dodging costs less stamina.', ranks: ['-12% dodge cost', '-24% dodge cost'], requires: 'waterDash', tier: 3, col: 0 },
  slackTide: { id: 'slackTide', tree: 'tide', name: 'Slack Tide', desc: 'Dodging at the last moment slows time around you and restores stamina.', ranks: ['1 s of slowed time'], requires: 'deepBreath', tier: 3, col: 2 },
  timeSlow: { id: 'timeSlow', tree: 'tide', name: 'Still Water', desc: 'Time slows for everything except you.', ranks: ['4 seconds', '5 seconds', '6 seconds'], requires: 'waveSlash', tier: 5, col: 1, active: { cooldown: 24, stamina: 20 } },
  // ---------------------------------------------------------------- Hunt
  opportunist: { id: 'opportunist', tree: 'hunt', name: 'Opportunist', desc: 'Blows from behind do more damage.', ranks: ['+8% from behind', '+16% from behind', '+24% from behind'], tier: 0, col: 0 },
  packBond: { id: 'packBond', tree: 'hunt', name: 'First Blood', desc: 'The first blow against an unhurt enemy does more damage.', ranks: ['+40% on the first blow', '+80% on the first blow'], tier: 0, col: 2 },
  tideHook: { id: 'tideHook', tree: 'hunt', name: 'Tide Hook', desc: 'Throw a hooked line. Whoever it catches is dragged to your feet.', ranks: ['120% damage', '170% damage', '220% damage'], tier: 2, col: 1, active: { cooldown: 8, stamina: 14 } },
  adrenaline: { id: 'adrenaline', tree: 'hunt', name: 'Adrenaline', desc: 'Putting an enemy to rest gives back stamina.', ranks: ['+12 stamina', '+24 stamina'], requires: 'opportunist', tier: 3, col: 0 },
  scavenger: { id: 'scavenger', tree: 'hunt', name: 'Scavenger', desc: 'You find more on the fallen.', ranks: ['+20% gold, +15% to find materials', '+40% gold, +30% to find materials'], requires: 'packBond', tier: 3, col: 2 },
  bladeFan: { id: 'bladeFan', tree: 'hunt', name: 'Blade Fan', desc: 'Throw a fan of knives. Up close all of them hit the same enemy.', ranks: ['5 knives, 50% damage each', '65% damage each', '7 knives, 75% damage each'], requires: 'tideHook', tier: 5, col: 1, active: { cooldown: 10, stamina: 20 } },
  tempest: { id: 'tempest', tree: 'hunt', name: 'Tempest', desc: 'Lightning walks beside you and strikes one enemy after another.', ranks: ['6 strikes, 90% damage each', '7 strikes, 110% damage each', '8 strikes, 135% damage each'], tier: 6, col: 0, active: { cooldown: 22, stamina: 25 } },
};

export const SKILL_NUMBERS = {
  whirlwind: { dmg: [0.6, 0.75, 0.9], hits: 7, time: 1.15, r: 2.9, move: 0.62, pull: 3 },
  wardShell: { absorb: [0.3, 0.45, 0.6], time: 6, burst: 4 },
  waterDash: { dmg: [1.5, 2, 2.5], chill: [1, 1, 2], dist: 6.8, time: 0.26, r: 1.3 },
  waveSlash: { dmg: [1.9, 2.4, 2.9], width: [1.5, 1.5, 2.2], speed: 17, life: 0.75 },
  timeSlow: { time: [4, 5, 6], scale: 0.28 },
  slackTide: { time: 1, scale: 0.35, stamina: 25 },
  opportunist: 0.08,
  /** First Blood. It keeps the id of an older skill, so points already spent stay spent. */
  packBond: 0.4,
  adrenaline: 12,
  scavenger: { gold: 0.2, drop: 0.15 },
  tideHook: { dmg: [1.2, 1.7, 2.2], width: 0.7, pull: 15 },
  bladeFan: { dmg: [0.5, 0.65, 0.75], count: [5, 5, 7], spread: 0.95, width: 0.3 },
  tempest: { dmg: [0.9, 1.1, 1.35], hits: [6, 7, 8], every: 0.38, r: 9 },
};
