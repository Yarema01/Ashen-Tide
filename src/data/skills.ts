import type { SkillDef, TreeId } from './types';

export const TREES: Record<TreeId, { name: string; motto: string; color: string }> = {
  blade: { name: 'Blade', motto: 'End it quickly.', color: '#e0634a' },
  guard: { name: 'Guard', motto: 'Let them come.', color: '#d9b25a' },
  tide: { name: 'Tide', motto: 'Move like the water that spared you.', color: '#4fc0b8' },
  hunt: { name: 'Hunt', motto: 'Patience, then the throw.', color: '#9ab7e8' },
  // One tree per weapon type. Its skills work only while that weapon is in your hand.
  longsword: { name: 'Duelist', motto: 'Answer every blow.', color: '#c8d4dc' },
  twin: { name: 'Gale', motto: 'Never stand still.', color: '#8fd08a' },
  great: { name: 'Anchor', motto: 'One swing is enough.', color: '#e0904a' },
  harpoon: { name: 'Whaler', motto: 'Nothing gets away.', color: '#6fb4e0' },
  spear: { name: 'Pike', motto: 'Keep them at the point.', color: '#d68fc8' },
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
  // ---------------------------------------------------------------- Longsword
  cleanCuts: { id: 'cleanCuts', tree: 'longsword', name: 'Clean Cuts', desc: 'The light combo cuts deeper.', ranks: ['+8% light damage', '+16% light damage', '+24% light damage'], tier: 0, col: 0, icon: 'keenEdge', mod: { moves: ['light', 'finisher'], dmg: 0.08 } },
  duelGuard: { id: 'duelGuard', tree: 'longsword', name: 'Duelist Guard', desc: 'Widens the parry window further.', ranks: ['+0.02 s', '+0.04 s'], tier: 0, col: 2, icon: 'steadyHands', mod: { parry: 0.02 } },
  riposte: { id: 'riposte', tree: 'longsword', name: 'Riposte', desc: 'The counter after a parry hits harder.', ranks: ['+15% counter damage', '+30% counter damage', '+45% counter damage'], tier: 2, col: 1, icon: 'shockParry', mod: { moves: ['counter'], dmg: 0.15 } },
  longThrust: { id: 'longThrust', tree: 'longsword', name: 'Long Thrust', desc: 'The heavy thrust reaches further and hits harder.', ranks: ['+12% reach and damage', '+24% reach and damage'], requires: 'riposte', tier: 5, col: 1, icon: 'momentum', mod: { moves: ['heavy'], dmg: 0.12, reach: 0.12 } },
  // ---------------------------------------------------------------- Twin blades
  lightFeet: { id: 'lightFeet', tree: 'twin', name: 'Light Feet', desc: 'Walk faster.', ranks: ['+4% walking speed', '+8% walking speed', '+12% walking speed'], tier: 0, col: 0, icon: 'undertow', mod: { speed: 0.04 } },
  serrated: { id: 'serrated', tree: 'twin', name: 'Serrated Edges', desc: 'Every light cut opens a wound that bleeds.', ranks: ['Light cuts add bleeding'], tier: 0, col: 2, icon: 'cruelStrike', mod: { moves: ['light'], bleed: 1 } },
  longFlurry: { id: 'longFlurry', tree: 'twin', name: 'Endless Flurry', desc: 'The heavy flurry lands more cuts.', ranks: ['+2 cuts', '+4 cuts'], tier: 2, col: 1, icon: 'whirlwind', mod: { moves: ['heavy'], hits: 2 } },
  redHarvest: { id: 'redHarvest', tree: 'twin', name: 'Red Harvest', desc: 'Part of the damage you do comes back as health.', ranks: ['3% of damage heals you', '6% of damage heals you'], requires: 'longFlurry', tier: 5, col: 1, icon: 'mendingCounter', mod: { leech: 0.03 } },
  // ---------------------------------------------------------------- Greatsword
  heavyHands: { id: 'heavyHands', tree: 'great', name: 'Heavy Hands', desc: 'Every swing breaks balance faster.', ranks: ['+12% balance damage', '+24% balance damage', '+36% balance damage'], tier: 0, col: 0, icon: 'ironStance', mod: { moves: ['light', 'finisher', 'heavy', 'charged', 'counter'], poise: 0.12 } },
  quickRaise: { id: 'quickRaise', tree: 'great', name: 'Quick Raise', desc: 'The great slam charges sooner.', ranks: ['-12% charge time', '-24% charge time', '-36% charge time'], tier: 0, col: 2, icon: 'slackTide', mod: { charge: 0.12 } },
  wideArc: { id: 'wideArc', tree: 'great', name: 'Wide Arc', desc: 'Every swing and slam reaches further.', ranks: ['+8% reach', '+16% reach'], tier: 2, col: 1, icon: 'waveSlash', mod: { moves: ['light', 'finisher', 'heavy', 'charged', 'counter'], reach: 0.08 } },
  unstoppable: { id: 'unstoppable', tree: 'great', name: 'Unstoppable', desc: 'Blows do not knock you out of any swing, and swings hurt more.', ranks: ['Cannot be interrupted, +10% damage'], requires: 'wideArc', tier: 5, col: 1, icon: 'unbroken', mod: { moves: ['light', 'finisher', 'heavy', 'charged', 'counter'], dmg: 0.1, superArmor: true } },
  // ---------------------------------------------------------------- Harpoon
  longLine: { id: 'longLine', tree: 'harpoon', name: 'Long Haft', desc: 'Stabs and sweeps reach further.', ranks: ['+8% reach', '+16% reach', '+24% reach'], tier: 0, col: 0, icon: 'tideHook', mod: { moves: ['light', 'finisher', 'counter'], reach: 0.08 } },
  barbedHead: { id: 'barbedHead', tree: 'harpoon', name: 'Barbed Head', desc: 'The throw does more damage.', ranks: ['+15% throw damage', '+30% throw damage', '+45% throw damage'], tier: 0, col: 2, icon: 'executioner', mod: { moves: ['heavy'], dmg: 0.15 } },
  strongRope: { id: 'strongRope', tree: 'harpoon', name: 'Strong Rope', desc: 'The line drags those you hit much closer.', ranks: ['Drags harder', 'Drags much harder'], tier: 2, col: 1, icon: 'flowingCombo', mod: { moves: ['heavy'], pull: 3 } },
  gutting: { id: 'gutting', tree: 'harpoon', name: 'Gutting Hooks', desc: 'Stabs and sweeps leave wounds that bleed.', ranks: ['Melee hits add bleeding'], requires: 'strongRope', tier: 5, col: 1, icon: 'bladeFan', mod: { moves: ['light', 'finisher', 'counter'], bleed: 1 } },
  // ---------------------------------------------------------------- Spear
  sharpPoint: { id: 'sharpPoint', tree: 'spear', name: 'Sharp Point', desc: 'Raises critical hit chance.', ranks: ['+4% crit chance', '+8% crit chance', '+12% crit chance'], tier: 0, col: 0, icon: 'opportunist', mod: { crit: 0.04 } },
  quickJabs: { id: 'quickJabs', tree: 'spear', name: 'Quick Jabs', desc: 'Less of a pause between jabs.', ranks: ['10% shorter pause', '20% shorter pause', '30% shorter pause'], tier: 0, col: 2, icon: 'adrenaline', mod: { moves: ['light'], quicker: 0.1 } },
  longCharge: { id: 'longCharge', tree: 'spear', name: 'Running Charge', desc: 'The charged heavy attack carries you further and hits harder.', ranks: ['+20% charge damage and reach', '+40% charge damage and reach'], tier: 2, col: 1, icon: 'waterDash', mod: { moves: ['charged'], dmg: 0.2, reach: 0.2 } },
  skewer: { id: 'skewer', tree: 'spear', name: 'Skewer', desc: 'Critical hits do much more damage.', ranks: ['+25% crit damage', '+50% crit damage'], requires: 'longCharge', tier: 5, col: 1, icon: 'packBond', mod: { critDamage: 0.25 } },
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
