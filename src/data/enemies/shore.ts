import type { EnemyDef, HazardDef, ProjectileDef } from '../types';

export const SHORE_ENEMIES: EnemyDef[] = [
  {
    id: 'crab', name: 'Reef Crab', model: 'crab', hp: 46, armor: 0.1, poise: 20, speed: 3.3, radius: 0.62, height: 0.9, mass: 1,
    xp: 12, gold: [3, 7], drops: [{ id: 'chitin', chance: 0.6 }, { id: 'tideiron', chance: 0.2 }],
    sight: 9, leash: 22, ai: 'melee', hold: [1.8, 3.2], pace: [0.9, 1.8],
    moves: [
      { id: 'snap', min: 0, max: 2.4, cooldown: 1.2, weight: 3, recovery: 0.6,
        beats: [{ windup: 0.55, active: 0.12, anim: 'clawSnap', track: 5, shape: { t: 'arc', range: 2.1, angle: 80 }, dmg: 12, knock: 4, move: { kind: 'step', dist: 0.6 } }] },
      { id: 'scuttle', min: 3, max: 7, cooldown: 5, weight: 2, recovery: 0.9,
        beats: [{ windup: 0.75, active: 0.5, anim: 'clawRush', track: 4, shape: { t: 'line', len: 5.5, width: 1.3 }, dmg: 15, knock: 7, move: { kind: 'charge', dist: 5.5 } }] },
    ],
  },
  {
    id: 'reefking', name: 'Old Barnacle', model: 'reefking', hp: 330, armor: 0.15, poise: 70, speed: 2.7, radius: 1.25, height: 1.9, mass: 6,
    xp: 90, gold: [40, 60], drops: [{ id: 'chitin', chance: 1, n: 4 }, { id: 'tideiron', chance: 1, n: 2 }],
    sight: 10, leash: 16, ai: 'melee', hold: [2.4, 4], pace: [0.7, 1.4],
    moves: [
      { id: 'snap', min: 0, max: 3.4, cooldown: 1.5, weight: 3, recovery: 0.7,
        beats: [
          { windup: 0.7, active: 0.14, gap: 0.1, anim: 'clawSnap', track: 4, shape: { t: 'arc', range: 3.3, angle: 100 }, dmg: 20, knock: 7, move: { kind: 'step', dist: 0.8 } },
          { windup: 0.45, active: 0.14, anim: 'clawSnap', track: 3, shape: { t: 'arc', range: 3.3, angle: 100 }, dmg: 20, knock: 7, move: { kind: 'step', dist: 0.8 } },
        ] },
      { id: 'crush', min: 2.5, max: 8, cooldown: 6, weight: 2, recovery: 1.2, armored: true,
        beats: [{ windup: 0.85, active: 0.55, anim: 'clawRush', shape: { t: 'circle', r: 2.7 }, dmg: 30, knock: 9, unblockable: true, move: { kind: 'leap', dist: 7 }, shake: 0.4 }] },
    ],
  },
  {
    id: 'sailor', name: 'Drowned Sailor', model: 'sailor', hp: 72, poise: 27, speed: 2.9, radius: 0.45, height: 1.8, mass: 1.1,
    xp: 18, gold: [5, 11], drops: [{ id: 'sailcloth', chance: 0.5 }, { id: 'tideiron', chance: 0.3 }],
    sight: 11, leash: 24, ai: 'melee', hold: [2.2, 3.8], pace: [0.9, 2],
    moves: [
      { id: 'chop', min: 0, max: 2.5, cooldown: 1.4, weight: 3, recovery: 0.65,
        beats: [{ windup: 0.6, active: 0.13, anim: 'chop', track: 4.5, shape: { t: 'arc', range: 2.3, angle: 90 }, dmg: 15, knock: 5, move: { kind: 'step', dist: 0.8 } }] },
      { id: 'combo', min: 0, max: 2.6, cooldown: 4, weight: 2, recovery: 0.9,
        beats: [
          { windup: 0.55, active: 0.12, gap: 0.12, anim: 'swipeR', track: 4.5, shape: { t: 'arc', range: 2.3, angle: 120 }, dmg: 12, knock: 3, move: { kind: 'step', dist: 0.7 } },
          { windup: 0.34, active: 0.12, anim: 'swipeL', track: 3.5, shape: { t: 'arc', range: 2.3, angle: 120 }, dmg: 14, knock: 5, move: { kind: 'step', dist: 0.8 } },
        ] },
      { id: 'lunge', min: 3, max: 5.2, cooldown: 5, weight: 1.6, recovery: 1,
        beats: [{ windup: 0.7, active: 0.24, anim: 'thrust', track: 4, shape: { t: 'line', len: 4.2, width: 1 }, dmg: 17, knock: 6, move: { kind: 'charge', dist: 3.4 } }] },
    ],
  },
  {
    id: 'harpooner', name: 'Drowned Harpooner', model: 'harpooner', hp: 58, poise: 18, speed: 3, radius: 0.45, height: 1.8, mass: 1,
    xp: 22, gold: [6, 13], drops: [{ id: 'sailcloth', chance: 0.6 }, { id: 'tideiron', chance: 0.35 }],
    sight: 14, leash: 24, ai: 'ranged', hold: [6.5, 10], pace: [1.2, 2.2],
    moves: [
      { id: 'throw', min: 3.5, max: 13, cooldown: 2.4, weight: 3, recovery: 0.8,
        beats: [{ windup: 0.95, active: 0.12, anim: 'throw', track: 4, shape: { t: 'line', len: 13, width: 0.5 }, spawn: [{ t: 'projectile', id: 'harpoon' }] }] },
      { id: 'jab', min: 0, max: 3, cooldown: 1.8, weight: 4, recovery: 0.7,
        beats: [{ windup: 0.55, active: 0.14, anim: 'thrust', track: 4, shape: { t: 'line', len: 3, width: 0.9 }, dmg: 13, knock: 8, move: { kind: 'step', dist: 0.6 } }] },
    ],
  },
  {
    id: 'bosun', name: 'Drowned Bosun', model: 'bosun', hp: 150, armor: 0.1, poise: 50, speed: 2.4, radius: 0.58, height: 2.1, mass: 2.4,
    xp: 45, gold: [16, 26], drops: [{ id: 'tideiron', chance: 1, n: 2 }, { id: 'sailcloth', chance: 0.6 }],
    sight: 11, leash: 24, ai: 'melee', hold: [2.2, 3.4], pace: [0.9, 1.7], shield: { hp: 60, angle: 130 },
    moves: [
      { id: 'club', min: 0, max: 2.9, cooldown: 1.6, weight: 3, recovery: 0.9,
        beats: [{ windup: 0.75, active: 0.15, anim: 'chop', track: 3.5, shape: { t: 'arc', range: 2.8, angle: 80 }, dmg: 24, knock: 7, move: { kind: 'step', dist: 0.9 }, shake: 0.2 }] },
      { id: 'bash', min: 0, max: 4.5, cooldown: 4, weight: 2, recovery: 0.8,
        beats: [
          { windup: 0.6, active: 0.22, gap: 0.08, anim: 'bash', track: 4, shape: { t: 'line', len: 3.6, width: 1.7 }, dmg: 14, knock: 10, move: { kind: 'charge', dist: 2.8 } },
          { windup: 0.5, active: 0.14, anim: 'swipeR', track: 3, shape: { t: 'arc', range: 2.7, angle: 120 }, dmg: 18, knock: 6, move: { kind: 'step', dist: 0.7 } },
        ] },
    ],
  },
  {
    id: 'captain', name: 'Captain Merrow', model: 'captain', hp: 1800, armor: 0.05, poise: 120, speed: 3.4, radius: 0.75, height: 2.7, mass: 12,
    xp: 320, gold: [150, 190], drops: [{ id: 'brineheart', chance: 1 }, { id: 'tideiron', chance: 1, n: 5 }, { id: 'rootsilver', chance: 1, n: 2 }],
    sight: 40, leash: 99, ai: 'boss', hold: [2.6, 4.6], pace: [0.5, 1.1],
    boss: {
      title: 'the Drowned', intro: 'Who boards my ship without a word?', outro: 'The Tide Seal is yours.', again: 'grapeshot',
      phases: [
        { at: 1, moves: ['cutlass', 'rush', 'pistol', 'anchor'] },
        { at: 0.55, moves: ['cutlass', 'rush', 'pistol', 'anchorRing', 'tide', 'crew', 'broadside'], speed: 1.12, opener: 'tide', line: 'Then drown with the rest of my crew!' },
      ],
    },
    moves: [
      { id: 'cutlass', min: 0, max: 3.6, cooldown: 1.6, weight: 4, recovery: 0.85,
        beats: [
          { windup: 0.6, active: 0.14, gap: 0.08, anim: 'swipeR', track: 4.5, shape: { t: 'arc', range: 3.3, angle: 130 }, dmg: 18, knock: 4, move: { kind: 'step', dist: 1.1 } },
          { windup: 0.36, active: 0.14, gap: 0.12, anim: 'swipeL', track: 4, shape: { t: 'arc', range: 3.3, angle: 130 }, dmg: 18, knock: 4, move: { kind: 'step', dist: 1.1 } },
          { windup: 0.6, active: 0.15, anim: 'chop', track: 3.5, shape: { t: 'arc', range: 3.8, angle: 70 }, dmg: 28, knock: 8, move: { kind: 'step', dist: 1.3 }, shake: 0.25 },
        ] },
      { id: 'rush', min: 4, max: 9, cooldown: 5, weight: 3, recovery: 1,
        beats: [{ windup: 0.75, active: 0.32, anim: 'thrust', track: 4, shape: { t: 'line', len: 8, width: 1.5 }, dmg: 26, knock: 8, move: { kind: 'charge', dist: 7 } }] },
      { id: 'pistol', min: 4, max: 16, cooldown: 5.5, weight: 2.5, recovery: 0.7,
        beats: [
          { windup: 0.9, active: 0.1, gap: 0.05, anim: 'pistol', track: 4, shape: { t: 'line', len: 16, width: 0.6 }, spawn: [{ t: 'projectile', id: 'shot' }], shake: 0.15 },
          { windup: 0.5, active: 0.1, anim: 'pistol', track: 5, shape: { t: 'line', len: 16, width: 0.6 }, spawn: [{ t: 'projectile', id: 'shot' }], shake: 0.15 },
        ] },
      { id: 'anchor', min: 3, max: 10, cooldown: 7, weight: 2.5, recovery: 1.3, armored: true,
        beats: [{ windup: 0.9, active: 0.5, anim: 'slam', shape: { t: 'circle', r: 3 }, dmg: 34, knock: 9, unblockable: true, move: { kind: 'leap', dist: 9 }, shake: 0.55 }] },
      { id: 'anchorRing', min: 2, max: 11, cooldown: 7.5, weight: 2.5, recovery: 1.3, armored: true,
        beats: [{ windup: 0.9, active: 0.5, anim: 'slam', shape: { t: 'circle', r: 3 }, dmg: 34, knock: 9, unblockable: true, move: { kind: 'leap', dist: 10 }, shake: 0.6, spawn: [{ t: 'hazard', id: 'surge', pattern: 'self' }] }] },
      { id: 'tide', min: 0, max: 20, cooldown: 12, weight: 2, recovery: 1.1, armored: true,
        beats: [
          { windup: 0.95, active: 0.2, gap: 0.35, anim: 'raise', track: 4, spawn: [{ t: 'hazard', id: 'bigwave', pattern: 'self' }], sound: 'splash' },
          { windup: 0.6, active: 0.2, anim: 'raise', track: 6, spawn: [{ t: 'hazard', id: 'bigwave', pattern: 'self' }], sound: 'splash' },
        ] },
      { id: 'broadside', min: 3, max: 20, cooldown: 14, weight: 2, recovery: 1.2,
        beats: [{ windup: 0.8, active: 0.2, gap: 1.6, anim: 'raise', spawn: [{ t: 'hazard', id: 'cannonball', pattern: 'target', count: 7, stagger: 0.32 }, { t: 'hazard', id: 'cannonball', pattern: 'scatter', count: 7, stagger: 0.3, dist: 10 }], sound: 'gun' }] },
      { id: 'grapeshot', min: 3, max: 14, cooldown: 9, weight: 3, recovery: 1,
        beats: [
          { windup: 0.95, active: 0.1, gap: 0.1, anim: 'pistol', track: 4, spawn: [{ t: 'projectile', id: 'shot', count: 5, spread: 64 }], shake: 0.25 },
          { windup: 0.6, active: 0.1, anim: 'pistol', track: 5, spawn: [{ t: 'projectile', id: 'shot', count: 4, spread: 44 }], shake: 0.25 },
        ] },
      { id: 'crew', min: 0, max: 20, cooldown: 22, weight: 3, recovery: 0.9,
        beats: [{ windup: 0.9, active: 0.2, anim: 'raise', spawn: [{ t: 'summon', enemy: 'sailor', count: 2, max: 2, radius: 4 }], sound: 'gurgle' }] },
    ],
  },
];

export const SHORE_PROJECTILES: ProjectileDef[] = [
  { id: 'harpoon', speed: 15, radius: 0.24, life: 1.1, dmg: 16, knock: 5, model: 'harpoon', color: 0xb9c7c4 },
  { id: 'shot', speed: 24, radius: 0.24, life: 0.9, dmg: 18, knock: 5, model: 'bullet', color: 0xffc27a },
];

export const SHORE_HAZARDS: HazardDef[] = [
  { id: 'surge', kind: 'ring', delay: 0.1, life: 1.3, r: 11, dmg: 20, knock: 6, speed: 9.5, thick: 0.9, look: 'water', color: 0x6fe0da, shake: 0.1, unblockable: true },
  { id: 'bigwave', kind: 'wave', delay: 0.35, life: 1.8, r: 2.6, dmg: 24, knock: 9, speed: 10.5, thick: 1, look: 'water', color: 0x6fe0da, unblockable: true },
  { id: 'cannonball', kind: 'burst', delay: 1.05, life: 0.15, r: 1.9, dmg: 24, knock: 7, look: 'fire', color: 0xffa050, shake: 0.22 },
];
