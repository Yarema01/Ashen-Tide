import type { EnemyDef, HazardDef, ProjectileDef } from '../types';

export const TOWER_ENEMIES: EnemyDef[] = [
  {
    id: 'shade', name: 'Shadow Knight', model: 'shade', hp: 210, armor: 0.1, poise: 46, speed: 2.7, radius: 0.55, height: 1.95, mass: 1.8,
    xp: 74, gold: [14, 24], drops: [{ id: 'shadesteel', chance: 0.6 }, { id: 'ashsteel', chance: 0.18 }],
    sight: 11, leash: 24, ai: 'melee', hold: [2.4, 3.8], pace: [0.7, 1.6],
    shield: { hp: 110, angle: 130 },
    moves: [
      { id: 'cuts', min: 0, max: 2.8, cooldown: 1.4, weight: 3, recovery: 0.7,
        beats: [
          { windup: 0.55, active: 0.12, gap: 0.08, anim: 'swipeR', track: 5, shape: { t: 'arc', range: 2.6, angle: 110 }, dmg: 32, knock: 4, move: { kind: 'step', dist: 0.8 } },
          { windup: 0.4, active: 0.12, anim: 'swipeL', track: 4, shape: { t: 'arc', range: 2.6, angle: 110 }, dmg: 32, knock: 5, move: { kind: 'step', dist: 0.8 } },
        ] },
      { id: 'chop', min: 0, max: 3, cooldown: 3, weight: 2, recovery: 0.85,
        beats: [{ windup: 0.72, active: 0.12, anim: 'chop', track: 4, shape: { t: 'line', len: 3.2, width: 1.2 }, dmg: 42, knock: 6, move: { kind: 'step', dist: 0.9 } }] },
      { id: 'bash', min: 2, max: 5.5, cooldown: 5, weight: 2.5, recovery: 1,
        beats: [{ windup: 0.62, active: 0.34, anim: 'bash', track: 4, shape: { t: 'line', len: 4.6, width: 1.5 }, dmg: 30, knock: 10, move: { kind: 'charge', dist: 3.6 } }] },
    ],
  },
  {
    id: 'lancer', name: 'Shadow Lancer', model: 'lancer', hp: 185, armor: 0.05, poise: 36, speed: 3.3, radius: 0.5, height: 2, mass: 1.4,
    xp: 78, gold: [14, 24], drops: [{ id: 'shadesteel', chance: 0.6 }, { id: 'lampglass', chance: 0.22 }],
    sight: 14, leash: 28, ai: 'melee', hold: [4.2, 6.5], pace: [0.9, 1.8],
    moves: [
      { id: 'jab', min: 0, max: 3.8, cooldown: 1.5, weight: 3, recovery: 0.7,
        beats: [
          { windup: 0.52, active: 0.1, gap: 0.06, anim: 'thrust', track: 6, shape: { t: 'line', len: 3.9, width: 0.8 }, dmg: 29, knock: 4 },
          { windup: 0.36, active: 0.1, anim: 'thrust', track: 5, shape: { t: 'line', len: 4.2, width: 0.8 }, dmg: 33, knock: 5, move: { kind: 'step', dist: 0.9 } },
        ] },
      { id: 'charge', min: 4, max: 10, cooldown: 4.6, weight: 3.5, recovery: 1.15, armored: true,
        beats: [{ windup: 0.88, active: 0.48, anim: 'thrust', track: 3.6, shape: { t: 'line', len: 9, width: 1.3 }, dmg: 44, knock: 9, move: { kind: 'charge', dist: 7.8 }, shake: 0.2 }] },
      { id: 'sweep', min: 0, max: 3.2, cooldown: 4, weight: 2, recovery: 0.85,
        beats: [{ windup: 0.66, active: 0.18, anim: 'greatR', track: 4, shape: { t: 'arc', range: 3.3, angle: 180 }, dmg: 32, knock: 7 }] },
    ],
  },
  {
    id: 'wisp', name: 'Lamp Wisp', model: 'wisp', hp: 115, poise: 16, speed: 3.1, radius: 0.45, height: 1.7, mass: 0.6,
    xp: 62, gold: [10, 18], drops: [{ id: 'lampglass', chance: 0.6 }, { id: 'ashsteel', chance: 0.12 }],
    sight: 15, leash: 26, ai: 'ranged', hold: [6, 9.5], pace: [1.1, 2],
    resist: { fire: 0.6 },
    moves: [
      { id: 'gloom', min: 3, max: 15, cooldown: 2.6, weight: 3, recovery: 0.6,
        beats: [{ windup: 0.8, active: 0.12, anim: 'cast', track: 6, spawn: [{ t: 'projectile', id: 'gloom', count: 2, spread: 50 }] }] },
      { id: 'mark', min: 3, max: 14, cooldown: 6, weight: 2.5, recovery: 0.8,
        beats: [{ windup: 0.75, active: 0.12, anim: 'cast', track: 6, spawn: [{ t: 'hazard', id: 'shadowburst', pattern: 'target', count: 3, stagger: 0.42 }] }] },
      { id: 'burst', min: 0, max: 3.4, cooldown: 4.5, weight: 5, recovery: 0.6,
        beats: [{ windup: 0.62, active: 0.14, anim: 'burst', shape: { t: 'circle', r: 2.6 }, dmg: 26, knock: 9, move: { kind: 'back', dist: 3.6 } }] },
    ],
  },
  {
    id: 'sentinel', name: 'Lightless Sentinel', model: 'sentinel', hp: 760, armor: 0.14, poise: 120, speed: 2.7, radius: 0.85, height: 2.7, mass: 5,
    xp: 260, gold: [60, 90], drops: [{ id: 'shadesteel', chance: 1, n: 3 }, { id: 'lampglass', chance: 1, n: 2 }, { id: 'ashsteel', chance: 1, n: 2 }],
    sight: 12, leash: 24, ai: 'melee', hold: [2.8, 4.4], pace: [0.7, 1.4],
    moves: [
      { id: 'reap', min: 0, max: 4, cooldown: 1.7, weight: 3, recovery: 0.9,
        beats: [
          { windup: 0.7, active: 0.16, gap: 0.1, anim: 'greatR', track: 3.6, shape: { t: 'arc', range: 4, angle: 140 }, dmg: 42, knock: 8, move: { kind: 'step', dist: 1.1 } },
          { windup: 0.5, active: 0.16, gap: 0.1, anim: 'greatL', track: 3.2, shape: { t: 'arc', range: 4, angle: 140 }, dmg: 42, knock: 8, move: { kind: 'step', dist: 1.1 } },
          { windup: 0.66, active: 0.22, anim: 'greatSpin', track: 2, shape: { t: 'circle', r: 3.9 }, dmg: 46, knock: 10, shake: 0.3 },
        ] },
      { id: 'fell', min: 1, max: 10, cooldown: 5, weight: 2.6, recovery: 1.2, armored: true,
        beats: [{ windup: 0.95, active: 0.14, anim: 'slam', track: 3, shape: { t: 'circle', r: 2.4, ahead: 2.1 }, dmg: 52, knock: 10, unblockable: true, shake: 0.5, spawn: [{ t: 'hazard', id: 'shadowline', pattern: 'fan', count: 5, stagger: 0.11, dist: 1.8 }] }] },
      { id: 'leap', min: 4.5, max: 10, cooldown: 7, weight: 2.4, recovery: 1.2, armored: true,
        beats: [{ windup: 0.8, active: 0.5, anim: 'slam', track: 4, shape: { t: 'circle', r: 2.8 }, dmg: 48, knock: 10, move: { kind: 'leap', dist: 9 }, shake: 0.5 }] },
    ],
  },
  {
    id: 'keeper', name: 'The Keeper', model: 'keeper', hp: 11500, armor: 0.06, poise: 190, speed: 4, radius: 0.7, height: 2.5, mass: 60,
    xp: 2200, gold: [500, 600], drops: [{ id: 'lampglass', chance: 1, n: 6 }, { id: 'ashsteel', chance: 1, n: 6 }],
    sight: 60, leash: 99, ai: 'boss', hold: [2.8, 4.6], pace: [0.45, 1.05],
    boss: {
      title: 'Halden Marr, Who Lit the Lamp', intro: 'Show me what they send, these days.', outro: 'His watch is over.', again: 'eclipse',
      phases: [
        { at: 1, moves: ['form', 'lunge', 'turn', 'crescent', 'whirl'] },
        { at: 0.64, moves: ['form', 'fall', 'burningrush', 'sunfall', 'crescents', 'whirl'], speed: 1.1, opener: 'sunfall', line: 'There. Now you see it. This is what the lamp does to you.' },
        { at: 0.3, moves: ['laststand', 'fall', 'lunge', 'darkfall', 'beams', 'crescents'], speed: 1.2, opener: 'beams', dark: true, line: 'I am the only light there is. Do you understand? I am the only one.' },
      ],
    },
    moves: [
      // His own longsword form: the same cuts the player knows.
      { id: 'form', min: 0, max: 3.6, cooldown: 1.5, weight: 4, recovery: 0.85,
        beats: [
          { windup: 0.55, active: 0.13, gap: 0.06, anim: 'slashR', track: 5, shape: { t: 'arc', range: 3.4, angle: 125 }, dmg: 38, knock: 4, move: { kind: 'step', dist: 1.1 } },
          { windup: 0.36, active: 0.13, gap: 0.1, anim: 'slashL', track: 4.5, shape: { t: 'arc', range: 3.4, angle: 125 }, dmg: 38, knock: 4, move: { kind: 'step', dist: 1.1 } },
          { windup: 0.62, active: 0.14, anim: 'overhead', track: 4, shape: { t: 'line', len: 4.4, width: 1.6 }, dmg: 50, knock: 8, move: { kind: 'step', dist: 1.3 }, shake: 0.35 },
        ] },
      { id: 'lunge', min: 3.6, max: 11, cooldown: 3.6, weight: 3, recovery: 0.9,
        beats: [{ windup: 0.66, active: 0.26, anim: 'thrust', track: 5, shape: { t: 'line', len: 9, width: 1.3 }, dmg: 44, knock: 7, move: { kind: 'charge', dist: 7.4 }, shake: 0.2 }] },
      { id: 'turn', min: 0, max: 3, cooldown: 5, weight: 2.4, recovery: 0.7,
        beats: [
          { windup: 0.5, active: 0.14, gap: 0.05, anim: 'swipeL', track: 6, shape: { t: 'arc', range: 3.1, angle: 120 }, dmg: 34, knock: 4, move: { kind: 'back', dist: 3.4 } },
          { windup: 0.5, active: 0.24, anim: 'thrust', track: 7, shape: { t: 'line', len: 7, width: 1.3 }, dmg: 42, knock: 7, move: { kind: 'charge', dist: 5.6 } },
        ] },
      { id: 'crescent', min: 3.5, max: 14, cooldown: 4.4, weight: 2.6, recovery: 0.7,
        beats: [{ windup: 0.68, active: 0.12, anim: 'slashR', track: 5, spawn: [{ t: 'projectile', id: 'crescent' }], shape: { t: 'line', len: 12, width: 2 } }] },
      { id: 'whirl', min: 0, max: 4, cooldown: 7, weight: 2.4, recovery: 1.05, armored: true,
        beats: [{ windup: 0.8, active: 0.24, anim: 'spin', shape: { t: 'circle', r: 4 }, dmg: 44, knock: 10, unblockable: true, shake: 0.35, spawn: [{ t: 'hazard', id: 'lightring', pattern: 'self' }] }] },
      { id: 'crescents', min: 3, max: 14, cooldown: 6, weight: 2.6, recovery: 0.8,
        beats: [
          { windup: 0.62, active: 0.12, gap: 0.05, anim: 'slashR', track: 5, spawn: [{ t: 'projectile', id: 'crescent' }] },
          { windup: 0.36, active: 0.12, gap: 0.05, anim: 'slashL', track: 6, spawn: [{ t: 'projectile', id: 'crescent' }] },
          { windup: 0.6, active: 0.12, anim: 'overhead', track: 6, spawn: [{ t: 'projectile', id: 'crescent', count: 3, spread: 56 }] },
        ] },
      { id: 'fall', min: 3, max: 12, cooldown: 6, weight: 2.8, recovery: 1.15, armored: true,
        beats: [{ windup: 0.85, active: 0.52, anim: 'slam', track: 4, shape: { t: 'circle', r: 2.9 }, dmg: 54, knock: 10, unblockable: true, move: { kind: 'leap', dist: 11 }, shake: 0.6, spawn: [{ t: 'hazard', id: 'lightring', pattern: 'self' }] }] },
      { id: 'burningrush', min: 3, max: 12, cooldown: 7.5, weight: 2.6, recovery: 1.1,
        beats: [{ windup: 0.78, active: 0.36, anim: 'thrust', track: 4, shape: { t: 'line', len: 10, width: 1.5 }, dmg: 44, knock: 8, status: { id: 'burn', stacks: 1 }, move: { kind: 'charge', dist: 8.6 }, spawn: [{ t: 'hazard', id: 'flamepool', pattern: 'line', count: 5, stagger: 0.05, dist: 1.8 }], shake: 0.25 }] },
      { id: 'sunfall', min: 0, max: 40, cooldown: 11, weight: 2.4, recovery: 0.9, armored: true,
        beats: [{ windup: 0.9, active: 0.3, gap: 1.6, anim: 'raise', spawn: [{ t: 'hazard', id: 'sunburst', pattern: 'target', count: 5, stagger: 0.42 }, { t: 'hazard', id: 'sunburst', pattern: 'scatter', count: 7, stagger: 0.16, dist: 11 }], sound: 'light' }] },
      { id: 'beams', min: 0, max: 40, cooldown: 17, weight: 4, recovery: 0.6, armored: true,
        beats: [{ windup: 1, active: 0.3, anim: 'raise', spawn: [{ t: 'hazard', id: 'lampbeam', pattern: 'centre', count: 2 }], sound: 'light' }] },
      { id: 'eclipse', min: 0, max: 40, cooldown: 13, weight: 3, recovery: 1, armored: true,
        beats: [
          { windup: 0.95, active: 0.14, gap: 0.3, anim: 'spin', spawn: [{ t: 'projectile', id: 'crescent', count: 6, ring: true }], sound: 'light' },
          { windup: 0.55, active: 0.14, anim: 'spin', track: 6, spawn: [{ t: 'projectile', id: 'crescent', count: 6, ring: true }], sound: 'light' },
        ] },
      { id: 'darkfall', min: 0, max: 40, cooldown: 9, weight: 2.4, recovery: 0.8,
        beats: [{ windup: 0.75, active: 0.2, gap: 1, anim: 'raise', spawn: [{ t: 'hazard', id: 'shadowburst', pattern: 'target', count: 5, stagger: 0.32 }], sound: 'shadow' }] },
      { id: 'laststand', min: 0, max: 3.8, cooldown: 1.7, weight: 4, recovery: 1,
        beats: [
          { windup: 0.5, active: 0.12, gap: 0.05, anim: 'slashR', track: 5, shape: { t: 'arc', range: 3.4, angle: 125 }, dmg: 36, knock: 3, move: { kind: 'step', dist: 1.1 } },
          { windup: 0.32, active: 0.12, gap: 0.05, anim: 'slashL', track: 5, shape: { t: 'arc', range: 3.4, angle: 125 }, dmg: 36, knock: 3, move: { kind: 'step', dist: 1.1 } },
          { windup: 0.32, active: 0.12, gap: 0.12, anim: 'slashR', track: 5, shape: { t: 'arc', range: 3.4, angle: 125 }, dmg: 36, knock: 3, move: { kind: 'step', dist: 1.1 } },
          { windup: 0.72, active: 0.24, anim: 'spin', track: 3, shape: { t: 'circle', r: 3.8 }, dmg: 52, knock: 10, shake: 0.4 },
        ] },
    ],
  },
];

export const TOWER_PROJECTILES: ProjectileDef[] = [
  { id: 'gloom', speed: 5.6, radius: 0.3, life: 3.4, dmg: 28, knock: 3, model: 'orb', color: 0xb094ff, homing: 1.5 },
  { id: 'crescent', speed: 13, radius: 0.85, life: 1.1, dmg: 36, knock: 5, model: 'wave', color: 0xffc66a },
];

export const TOWER_HAZARDS: HazardDef[] = [
  { id: 'shadowburst', kind: 'burst', delay: 0.85, life: 0.16, r: 1.6, dmg: 34, knock: 6, look: 'shadow', color: 0xa58cff, shake: 0.12, unblockable: true },
  { id: 'shadowline', kind: 'burst', delay: 0.4, life: 0.16, r: 1.15, dmg: 34, knock: 5, look: 'shadow', color: 0xa58cff, shake: 0.06, unblockable: true },
  { id: 'sunburst', kind: 'burst', delay: 1, life: 0.18, r: 1.8, dmg: 40, knock: 6, look: 'light', color: 0xffd98a, shake: 0.16, unblockable: true },
  { id: 'lightring', kind: 'ring', delay: 0.08, life: 1.7, r: 15, dmg: 32, knock: 6, speed: 9.5, thick: 0.9, look: 'light', color: 0xffd070, unblockable: true },
  { id: 'flamepool', kind: 'pool', delay: 0.45, life: 3.6, r: 1.25, dmg: 9, tick: 0.5, look: 'fire', color: 0xff8a3a, status: { id: 'burn', stacks: 1 } },
  { id: 'lampbeam', kind: 'beam', delay: 1.5, life: 8, r: 15, dmg: 38, knock: 6, speed: 0.55, thick: 0.6, look: 'light', color: 0xffe2a0, shake: 0.3, unblockable: true },
];
