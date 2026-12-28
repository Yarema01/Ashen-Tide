import type { EnemyDef, HazardDef, ProjectileDef } from '../types';

/** The White Reach and the Icehold: heavy, slow to start, and cold. */
export const ICE_ENEMIES: EnemyDef[] = [
  {
    id: 'rimecrab', name: 'Rime Crab', model: 'rimecrab', hp: 190, armor: 0.2, poise: 44, speed: 3, radius: 0.72, height: 1, mass: 1.7,
    xp: 72, gold: [12, 20], drops: [{ id: 'rimeiron', chance: 0.35 }, { id: 'chitin', chance: 0.6, n: 2 }],
    sight: 10, leash: 22, ai: 'melee', hold: [1.8, 3], pace: [0.7, 1.5], resist: { frost: 0.7 },
    moves: [
      { id: 'pinch', min: 0, max: 2.4, cooldown: 1.4, weight: 3, recovery: 0.75,
        beats: [
          { windup: 0.52, active: 0.12, gap: 0.08, anim: 'pinchR', track: 5, shape: { t: 'arc', range: 2.2, angle: 100 }, dmg: 30, knock: 4, move: { kind: 'step', dist: 0.7 } },
          { windup: 0.38, active: 0.12, anim: 'pinchL', track: 4, shape: { t: 'arc', range: 2.2, angle: 100 }, dmg: 30, knock: 5, move: { kind: 'step', dist: 0.7 } },
        ] },
      { id: 'quake', min: 0, max: 4, cooldown: 5, weight: 2.4, recovery: 1.1, armored: true,
        beats: [{ windup: 0.85, active: 0.14, anim: 'slam', shape: { t: 'circle', r: 2.5 }, dmg: 38, knock: 8, unblockable: true, shake: 0.3, spawn: [{ t: 'hazard', id: 'icespike', pattern: 'ring', count: 7, radius: 3.6, delay: 0.1 }] }] },
    ],
  },
  {
    id: 'whaleman', name: 'Frozen Whaler', model: 'whaleman', hp: 180, armor: 0.06, poise: 34, speed: 3.1, radius: 0.5, height: 1.9, mass: 1.3,
    xp: 74, gold: [14, 24], drops: [{ id: 'whalebone', chance: 0.6 }, { id: 'rimeiron', chance: 0.25 }],
    sight: 14, leash: 26, ai: 'melee', hold: [3.6, 7], pace: [0.8, 1.7], resist: { frost: 0.5 },
    moves: [
      { id: 'jab', min: 0, max: 3.8, cooldown: 1.5, weight: 3, recovery: 0.7,
        beats: [
          { windup: 0.52, active: 0.1, gap: 0.08, anim: 'spearStab', track: 6, shape: { t: 'line', len: 3.8, width: 0.85 }, dmg: 29, knock: 4 },
          { windup: 0.4, active: 0.16, anim: 'spearSweep', track: 5, shape: { t: 'arc', range: 3.1, angle: 150 }, dmg: 31, knock: 6 },
        ] },
      { id: 'throw', min: 4, max: 13, cooldown: 3.6, weight: 3, recovery: 0.8,
        beats: [{ windup: 0.75, active: 0.1, anim: 'throw', track: 5, spawn: [{ t: 'projectile', id: 'icelance' }] }] },
    ],
  },
  {
    id: 'icehound', name: 'Ice Hound', model: 'icehound', hp: 135, poise: 18, speed: 6.4, radius: 0.5, height: 1.15, mass: 0.9,
    xp: 60, gold: [8, 14], drops: [{ id: 'fang', chance: 0.6, n: 2 }, { id: 'rimeiron', chance: 0.12 }],
    sight: 15, leash: 32, ai: 'pack', hold: [4, 6.4], pace: [0.7, 1.6], resist: { frost: 0.6 },
    moves: [
      { id: 'bite', min: 0, max: 2.2, cooldown: 1.4, weight: 3, recovery: 0.6,
        beats: [{ windup: 0.48, active: 0.12, anim: 'bite', track: 6, shape: { t: 'arc', range: 2, angle: 90 }, dmg: 27, knock: 3, move: { kind: 'step', dist: 0.9 }, status: { id: 'chill', stacks: 1 } }] },
      { id: 'pounce', min: 3, max: 7.5, cooldown: 3.4, weight: 3.4, recovery: 0.85,
        beats: [{ windup: 0.6, active: 0.36, anim: 'pounce', track: 6, shape: { t: 'circle', r: 1.3 }, dmg: 32, knock: 6, move: { kind: 'leap', dist: 7 }, status: { id: 'chill', stacks: 1 } }] },
    ],
  },
  {
    id: 'wight', name: 'Frost Wight', model: 'wight', hp: 720, armor: 0.12, poise: 110, speed: 2.8, radius: 0.8, height: 2.6, mass: 4.5,
    xp: 250, gold: [55, 85], drops: [{ id: 'rimeiron', chance: 1, n: 2 }, { id: 'whalebone', chance: 1, n: 2 }],
    sight: 12, leash: 24, ai: 'melee', hold: [2.6, 4.4], pace: [0.7, 1.4], resist: { frost: 0.8 },
    moves: [
      { id: 'hew', min: 0, max: 3.8, cooldown: 1.7, weight: 3, recovery: 0.95,
        beats: [
          { windup: 0.72, active: 0.16, gap: 0.12, anim: 'greatR', track: 3.6, shape: { t: 'arc', range: 3.8, angle: 150 }, dmg: 40, knock: 8, move: { kind: 'step', dist: 1.1 } },
          { windup: 0.55, active: 0.16, anim: 'greatL', track: 3.2, shape: { t: 'arc', range: 3.8, angle: 150 }, dmg: 42, knock: 8, move: { kind: 'step', dist: 1.1 } },
        ] },
      { id: 'glacier', min: 1.5, max: 11, cooldown: 5.4, weight: 2.8, recovery: 1.2, armored: true,
        beats: [{ windup: 0.95, active: 0.14, anim: 'slam', track: 3, shape: { t: 'circle', r: 2.4, ahead: 2 }, dmg: 48, knock: 10, unblockable: true, shake: 0.5, spawn: [{ t: 'hazard', id: 'icespike', pattern: 'line', count: 7, stagger: 0.09, dist: 1.7 }] }] },
      { id: 'breath', min: 0, max: 6, cooldown: 8, weight: 2, recovery: 1,
        beats: [{ windup: 0.85, active: 0.2, anim: 'raise', spawn: [{ t: 'hazard', id: 'rimepool', pattern: 'target', count: 3, stagger: 0.3 }], sound: 'shadow' }] },
    ],
  },
  {
    id: 'yrsa', name: 'Yrsa', model: 'yrsa', hp: 10800, armor: 0.06, poise: 180, speed: 4.2, radius: 0.68, height: 2.5, mass: 60,
    xp: 2600, gold: [520, 640], drops: [{ id: 'rimeheart', chance: 1 }, { id: 'rimeiron', chance: 1, n: 7 }, { id: 'whalebone', chance: 1, n: 5 }],
    sight: 60, leash: 99, ai: 'boss', hold: [3.4, 6], pace: [0.5, 1.1], resist: { frost: 0.7 },
    boss: {
      title: 'Yrsa, the White Harpooner', intro: 'Hush. You are standing on my crew.', outro: 'The line goes slack at last.',
      phases: [
        { at: 1, moves: ['stabs', 'sweep', 'cast', 'run', 'hail'] },
        { at: 0.62, moves: ['stabs', 'sweep', 'volley', 'breach', 'hounds', 'hail'], speed: 1.1, opener: 'hounds', line: 'Up, my good ones. Something warm has come in.' },
        { at: 0.3, moves: ['frenzy', 'volley', 'breach', 'run', 'whiteout'], speed: 1.2, opener: 'whiteout', line: 'I followed it under the ice. I would follow it again.' },
      ],
    },
    moves: [
      { id: 'stabs', min: 0, max: 4.4, cooldown: 1.5, weight: 4, recovery: 0.85,
        beats: [
          { windup: 0.55, active: 0.11, gap: 0.06, anim: 'spearStab', track: 5.5, shape: { t: 'line', len: 4.9, width: 1.1 }, dmg: 38, knock: 3, move: { kind: 'step', dist: 0.8 } },
          { windup: 0.34, active: 0.11, gap: 0.12, anim: 'spearStab2', track: 5, shape: { t: 'line', len: 4.9, width: 1.1 }, dmg: 38, knock: 3, move: { kind: 'step', dist: 0.8 } },
          { windup: 0.58, active: 0.18, anim: 'spearSweep', track: 4, shape: { t: 'arc', range: 4.2, angle: 190 }, dmg: 46, knock: 8, shake: 0.25 },
        ] },
      { id: 'sweep', min: 0, max: 3.4, cooldown: 4.6, weight: 2.6, recovery: 0.8,
        beats: [
          { windup: 0.6, active: 0.22, gap: 0.08, anim: 'spin', shape: { t: 'circle', r: 4 }, dmg: 42, knock: 9, shake: 0.3 },
          { windup: 0.5, active: 0.1, anim: 'throw', track: 7, move: { kind: 'back', dist: 4 }, spawn: [{ t: 'projectile', id: 'yrsalance' }] },
        ] },
      { id: 'cast', min: 4, max: 16, cooldown: 3.8, weight: 3.4, recovery: 0.75,
        beats: [{ windup: 0.72, active: 0.1, anim: 'throw', track: 6, spawn: [{ t: 'projectile', id: 'yrsalance' }] }] },
      { id: 'volley', min: 3.5, max: 16, cooldown: 5, weight: 3.2, recovery: 0.85,
        beats: [
          { windup: 0.66, active: 0.1, gap: 0.06, anim: 'throw', track: 6, spawn: [{ t: 'projectile', id: 'yrsalance' }] },
          { windup: 0.42, active: 0.1, gap: 0.06, anim: 'throw', track: 7, spawn: [{ t: 'projectile', id: 'yrsalance' }] },
          { windup: 0.6, active: 0.1, anim: 'throw', track: 7, spawn: [{ t: 'projectile', id: 'yrsalance', count: 3, spread: 44 }] },
        ] },
      { id: 'run', min: 4, max: 12, cooldown: 4.4, weight: 3, recovery: 1,
        beats: [{ windup: 0.72, active: 0.32, anim: 'thrust', track: 4.6, shape: { t: 'line', len: 10, width: 1.4 }, dmg: 46, knock: 8, move: { kind: 'charge', dist: 8.6 }, shake: 0.25 }] },
      { id: 'breach', min: 3, max: 13, cooldown: 6.5, weight: 3, recovery: 1.2, armored: true,
        beats: [{ windup: 0.88, active: 0.55, anim: 'slam', track: 4, shape: { t: 'circle', r: 3 }, dmg: 54, knock: 10, unblockable: true, move: { kind: 'leap', dist: 12 }, shake: 0.6, spawn: [{ t: 'hazard', id: 'icering', pattern: 'self' }] }] },
      { id: 'hail', min: 0, max: 40, cooldown: 9, weight: 2.4, recovery: 0.8, armored: true,
        beats: [{ windup: 0.85, active: 0.3, gap: 1, anim: 'raise', spawn: [{ t: 'hazard', id: 'icefall', pattern: 'target', count: 4, stagger: 0.42 }, { t: 'hazard', id: 'icefall', pattern: 'scatter', count: 6, stagger: 0.18, dist: 11 }], sound: 'light' }] },
      { id: 'hounds', min: 0, max: 40, cooldown: 26, weight: 1.6, recovery: 0.8, armored: true,
        beats: [{ windup: 0.9, active: 0.3, anim: 'raise', spawn: [{ t: 'summon', enemy: 'icehound', count: 2, max: 2, radius: 6 }], sound: 'light' }] },
      { id: 'whiteout', min: 0, max: 40, cooldown: 15, weight: 3, recovery: 0.9, armored: true,
        beats: [
          { windup: 0.95, active: 0.2, gap: 0.75, anim: 'slam', shape: { t: 'circle', r: 3 }, dmg: 48, knock: 9, unblockable: true, shake: 0.5, spawn: [{ t: 'hazard', id: 'icering', pattern: 'self' }] },
          { windup: 0.6, active: 0.2, gap: 0.6, anim: 'slam', shape: { t: 'circle', r: 3 }, dmg: 48, knock: 9, unblockable: true, shake: 0.5, spawn: [{ t: 'hazard', id: 'icering', pattern: 'self' }, { t: 'hazard', id: 'icefall', pattern: 'scatter', count: 7, stagger: 0.12, dist: 11 }] },
        ] },
      { id: 'frenzy', min: 0, max: 4.6, cooldown: 1.7, weight: 4, recovery: 1,
        beats: [
          { windup: 0.5, active: 0.1, gap: 0.04, anim: 'spearStab', track: 5.5, shape: { t: 'line', len: 4.9, width: 1.1 }, dmg: 34, knock: 2, move: { kind: 'step', dist: 0.8 } },
          { windup: 0.3, active: 0.1, gap: 0.04, anim: 'spearStab2', track: 5.5, shape: { t: 'line', len: 4.9, width: 1.1 }, dmg: 34, knock: 2, move: { kind: 'step', dist: 0.8 } },
          { windup: 0.3, active: 0.1, gap: 0.12, anim: 'spearStab', track: 5.5, shape: { t: 'line', len: 4.9, width: 1.1 }, dmg: 34, knock: 2, move: { kind: 'step', dist: 0.8 } },
          { windup: 0.68, active: 0.24, anim: 'spin', track: 3, shape: { t: 'circle', r: 4.2 }, dmg: 52, knock: 10, shake: 0.4 },
        ] },
    ],
  },
];

export const ICE_PROJECTILES: ProjectileDef[] = [
  { id: 'icelance', speed: 14.5, radius: 0.32, life: 1.1, dmg: 32, knock: 5, model: 'harpoon', color: 0xa9e4ff, status: { id: 'chill', stacks: 1 } },
  { id: 'yrsalance', speed: 17, radius: 0.42, life: 1.3, dmg: 40, knock: 6, model: 'harpoon', color: 0xc9f0ff, status: { id: 'chill', stacks: 1 } },
];

export const ICE_HAZARDS: HazardDef[] = [
  { id: 'icespike', kind: 'burst', delay: 0.5, life: 0.18, r: 1.1, dmg: 32, knock: 5, look: 'ice', color: 0xa9e4ff, shake: 0.06, unblockable: true, status: { id: 'chill', stacks: 1 } },
  { id: 'icefall', kind: 'burst', delay: 0.95, life: 0.18, r: 1.7, dmg: 38, knock: 6, look: 'ice', color: 0xc9f0ff, shake: 0.14, unblockable: true, status: { id: 'chill', stacks: 1 } },
  { id: 'rimepool', kind: 'pool', delay: 0.7, life: 5, r: 1.8, dmg: 7, tick: 0.5, look: 'ice', color: 0x9fd8f0, status: { id: 'chill', stacks: 1 } },
  { id: 'icering', kind: 'ring', delay: 0.08, life: 1.7, r: 15, dmg: 32, knock: 6, speed: 9.2, thick: 0.9, look: 'ice', color: 0xa9e4ff, unblockable: true },
];
