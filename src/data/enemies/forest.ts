import type { EnemyDef, HazardDef, ProjectileDef } from '../types';

export const FOREST_ENEMIES: EnemyDef[] = [
  {
    id: 'wolf', name: 'Whisper Wolf', model: 'wolf', hp: 105, poise: 22, speed: 5.1, radius: 0.5, height: 1.15, mass: 0.9,
    xp: 34, gold: [6, 12], drops: [{ id: 'fang', chance: 0.7 }, { id: 'rootsilver', chance: 0.14 }],
    sight: 13, leash: 30, ai: 'pack', hold: [3.2, 5], pace: [0.8, 1.9],
    moves: [
      { id: 'bite', min: 0, max: 2.4, cooldown: 1.2, weight: 3, recovery: 0.6,
        beats: [{ windup: 0.5, active: 0.12, anim: 'bite', track: 6, shape: { t: 'arc', range: 2.1, angle: 75 }, dmg: 24, knock: 3, move: { kind: 'step', dist: 0.9 } }] },
      { id: 'pounce', min: 2.6, max: 6.5, cooldown: 3.6, weight: 3, recovery: 0.95,
        beats: [{ windup: 0.68, active: 0.42, anim: 'pounce', track: 5, shape: { t: 'circle', r: 1.45 }, dmg: 31, knock: 6, move: { kind: 'leap', dist: 6 } }] },
    ],
  },
  {
    id: 'archer', name: 'Thorn Archer', model: 'archer', hp: 95, poise: 20, speed: 3.4, radius: 0.45, height: 1.85, mass: 1,
    xp: 40, gold: [9, 16], drops: [{ id: 'thornwood', chance: 0.65 }, { id: 'rootsilver', chance: 0.2 }],
    sight: 15, leash: 26, ai: 'ranged', hold: [7, 11], pace: [1.1, 2],
    moves: [
      { id: 'shot', min: 4, max: 15, cooldown: 1.8, weight: 3, recovery: 0.6,
        beats: [{ windup: 0.9, active: 0.1, anim: 'shoot', track: 4.5, shape: { t: 'line', len: 15, width: 0.45 }, spawn: [{ t: 'projectile', id: 'thorn' }] }] },
      { id: 'volley', min: 3, max: 12, cooldown: 6, weight: 2, recovery: 0.9,
        beats: [{ windup: 1.05, active: 0.1, anim: 'shoot', track: 4, shape: { t: 'arc', range: 11, angle: 40 }, spawn: [{ t: 'projectile', id: 'thorn', count: 3, spread: 36 }] }] },
      { id: 'hop', min: 0, max: 3.6, cooldown: 3.4, weight: 5, recovery: 0.5,
        beats: [{ windup: 0.5, active: 0.1, anim: 'shoot', track: 8, shape: { t: 'line', len: 11, width: 0.45 }, spawn: [{ t: 'projectile', id: 'thorn' }], move: { kind: 'back', dist: 3.2 } }] },
    ],
  },
  {
    id: 'thornling', name: 'Thornling', model: 'thornling', hp: 70, poise: 14, speed: 3.6, radius: 0.42, height: 0.95, mass: 0.7,
    xp: 24, gold: [4, 9], drops: [{ id: 'thornwood', chance: 0.45 }, { id: 'rootsilver', chance: 0.1 }],
    sight: 10, leash: 22, ai: 'melee', hold: [2, 4], pace: [0.8, 1.7],
    resist: { poison: 1, fire: -0.5 },
    moves: [
      { id: 'snap', min: 0, max: 2, cooldown: 1.1, weight: 3, recovery: 0.55,
        beats: [{ windup: 0.5, active: 0.12, anim: 'snap', track: 6, shape: { t: 'arc', range: 1.8, angle: 90 }, dmg: 19, knock: 3, move: { kind: 'step', dist: 0.7 } }] },
      { id: 'spit', min: 3, max: 9, cooldown: 4.5, weight: 2, recovery: 0.8,
        beats: [{ windup: 0.75, active: 0.12, anim: 'spit', track: 4, shape: { t: 'line', len: 8, width: 0.5 }, spawn: [{ t: 'projectile', id: 'spore' }] }] },
    ],
  },
  {
    id: 'brute', name: 'Bark Brute', model: 'brute', hp: 420, armor: 0.12, poise: 95, speed: 2.5, radius: 0.9, height: 2.8, mass: 5,
    xp: 130, gold: [34, 52], drops: [{ id: 'thornwood', chance: 1, n: 2 }, { id: 'rootsilver', chance: 1, n: 2 }],
    sight: 11, leash: 22, ai: 'melee', hold: [2.6, 4.2], pace: [0.8, 1.6],
    resist: { poison: 0.6, fire: -0.4 },
    moves: [
      { id: 'sweep', min: 0, max: 3.4, cooldown: 1.6, weight: 3, recovery: 0.8,
        beats: [
          { windup: 0.72, active: 0.16, gap: 0.1, anim: 'greatR', track: 3.6, shape: { t: 'arc', range: 3.4, angle: 130 }, dmg: 33, knock: 8, move: { kind: 'step', dist: 0.9 } },
          { windup: 0.5, active: 0.16, anim: 'greatL', track: 3, shape: { t: 'arc', range: 3.4, angle: 130 }, dmg: 33, knock: 8, move: { kind: 'step', dist: 0.9 } },
        ] },
      { id: 'pound', min: 1, max: 9, cooldown: 5, weight: 2.5, recovery: 1.15, armored: true,
        beats: [{ windup: 0.95, active: 0.14, anim: 'slam', track: 3, shape: { t: 'circle', r: 2.2, ahead: 1.6 }, dmg: 42, knock: 9, unblockable: true, shake: 0.45, spawn: [{ t: 'hazard', id: 'rootspike', pattern: 'line', count: 6, stagger: 0.11, dist: 1.5 }] }] },
      { id: 'trample', min: 4, max: 9, cooldown: 7, weight: 2, recovery: 1.2, armored: true,
        beats: [{ windup: 0.85, active: 0.6, anim: 'bash', track: 3.4, shape: { t: 'line', len: 8, width: 2 }, dmg: 35, knock: 10, move: { kind: 'charge', dist: 7 }, shake: 0.25 }] },
    ],
  },
  {
    id: 'mother', name: 'Mother of Thorns', model: 'mother', hp: 5000, armor: 0.05, poise: 170, speed: 2.8, radius: 1.35, height: 4.2, mass: 80,
    xp: 900, gold: [280, 340], drops: [{ id: 'heartwood', chance: 1 }, { id: 'rootsilver', chance: 1, n: 5 }, { id: 'thornwood', chance: 1, n: 5 }, { id: 'ashsteel', chance: 1, n: 2 }],
    sight: 40, leash: 99, ai: 'boss', hold: [3, 5], pace: [0.6, 1.2],
    resist: { poison: 0.8, fire: -0.25 },
    boss: {
      title: 'Root of the Wood', intro: 'So warm. So loud. Come closer, little lamp.', outro: 'The thorns let go of the lighthouse road.', again: 'bramble',
      phases: [
        { at: 1, walk: 0, moves: ['lash', 'vine', 'roots', 'rootfan', 'seeds', 'brood'] },
        { at: 0.58, moves: ['lashwalk', 'stampede', 'roots', 'pollen', 'seedstorm', 'quake', 'brood'], speed: 1.1, opener: 'pollen', line: 'You cut my roots. Then I will walk.' },
        { at: 0.25, moves: ['lashwalk', 'stampede', 'roots', 'pollen', 'seedstorm', 'quake'], speed: 1.24, opener: 'seedstorm', line: 'I was only keeping it dark. I was only keeping it quiet.' },
      ],
    },
    moves: [
      { id: 'lash', min: 0, max: 4.6, cooldown: 1.8, weight: 4, recovery: 0.9,
        beats: [
          { windup: 0.75, active: 0.18, gap: 0.12, anim: 'lashR', track: 2.6, shape: { t: 'arc', range: 5.2, angle: 125 }, dmg: 33, knock: 6 },
          { windup: 0.55, active: 0.18, anim: 'lashL', track: 2.6, shape: { t: 'arc', range: 5.2, angle: 125 }, dmg: 33, knock: 6 },
        ] },
      { id: 'vine', min: 2, max: 11, cooldown: 4, weight: 3, recovery: 1,
        beats: [{ windup: 0.9, active: 0.16, anim: 'vine', track: 2.6, shape: { t: 'line', len: 11, width: 1.7 }, dmg: 40, knock: 7, shake: 0.35 }] },
      { id: 'roots', min: 0, max: 30, cooldown: 7, weight: 3, recovery: 0.8,
        beats: [{ windup: 0.7, active: 0.2, gap: 1.5, anim: 'call', spawn: [{ t: 'hazard', id: 'root', pattern: 'target', count: 5, stagger: 0.36 }], sound: 'rumble' }] },
      { id: 'rootfan', min: 3, max: 30, cooldown: 8, weight: 3, recovery: 0.9,
        beats: [{ windup: 0.85, active: 0.2, gap: 0.9, anim: 'call', track: 3, spawn: [{ t: 'hazard', id: 'root', pattern: 'fan', count: 6, stagger: 0.12, dist: 2.1 }], sound: 'rumble' }] },
      { id: 'seeds', min: 4, max: 30, cooldown: 6, weight: 2.5, recovery: 0.8,
        beats: [
          { windup: 0.8, active: 0.12, gap: 0.2, anim: 'spit', track: 3, spawn: [{ t: 'projectile', id: 'seed', count: 12, ring: true }] },
          { windup: 0.5, active: 0.12, anim: 'spit', track: 6, spawn: [{ t: 'projectile', id: 'seed', count: 12, ring: true }] },
        ] },
      { id: 'brood', min: 0, max: 30, cooldown: 24, weight: 3, recovery: 0.8,
        beats: [{ windup: 0.8, active: 0.2, anim: 'call', spawn: [{ t: 'summon', enemy: 'thornling', count: 3, max: 3, radius: 5 }], sound: 'rumble' }] },
      { id: 'lashwalk', min: 0, max: 4.4, cooldown: 1.6, weight: 4, recovery: 0.9,
        beats: [
          { windup: 0.62, active: 0.16, gap: 0.1, anim: 'lashR', track: 3.4, shape: { t: 'arc', range: 4.8, angle: 125 }, dmg: 33, knock: 5, move: { kind: 'step', dist: 0.9 } },
          { windup: 0.42, active: 0.16, gap: 0.14, anim: 'lashL', track: 3.4, shape: { t: 'arc', range: 4.8, angle: 125 }, dmg: 33, knock: 5, move: { kind: 'step', dist: 0.9 } },
          { windup: 0.72, active: 0.16, anim: 'vine', track: 2.8, shape: { t: 'line', len: 7, width: 2 }, dmg: 45, knock: 8, shake: 0.4 },
        ] },
      { id: 'stampede', min: 5, max: 14, cooldown: 7, weight: 3, recovery: 1.3, armored: true,
        beats: [{ windup: 0.95, active: 0.75, anim: 'stampede', track: 3, shape: { t: 'line', len: 11.5, width: 2.8 }, dmg: 45, knock: 11, unblockable: true, move: { kind: 'charge', dist: 10.5 }, shake: 0.4 }] },
      { id: 'pollen', min: 0, max: 30, cooldown: 13, weight: 2.5, recovery: 0.8,
        beats: [{ windup: 0.85, active: 0.25, anim: 'spit', spawn: [{ t: 'hazard', id: 'sporepool', pattern: 'scatter', count: 7, stagger: 0.09, dist: 12 }], sound: 'gurgle' }] },
      { id: 'seedstorm', min: 3, max: 30, cooldown: 11, weight: 2.5, recovery: 1.2,
        beats: [
          { windup: 0.85, active: 0.1, gap: 0.12, anim: 'spit', track: 2, spawn: [{ t: 'projectile', id: 'seed', count: 10, ring: true }] },
          { windup: 0.4, active: 0.1, gap: 0.12, anim: 'spit', track: 5, spawn: [{ t: 'projectile', id: 'seed', count: 10, ring: true }] },
          { windup: 0.4, active: 0.1, gap: 0.12, anim: 'spit', track: 5, spawn: [{ t: 'projectile', id: 'seed', count: 10, ring: true }] },
          { windup: 0.4, active: 0.1, anim: 'spit', track: 5, spawn: [{ t: 'projectile', id: 'seed', count: 10, ring: true }] },
        ] },
      { id: 'bramble', min: 0, max: 30, cooldown: 14, weight: 3, recovery: 1.1, armored: true,
        beats: [{ windup: 1, active: 0.2, gap: 1.2, anim: 'pound', spawn: [{ t: 'hazard', id: 'root', pattern: 'ring', count: 10, stagger: 0.07, dist: 4.4 }, { t: 'hazard', id: 'root', pattern: 'ring', count: 14, stagger: 0.05, dist: 8, delay: 0.7 }], shake: 0.5, sound: 'rumble' }] },
      { id: 'quake', min: 0, max: 9, cooldown: 9, weight: 2.5, recovery: 1.2, armored: true,
        beats: [{ windup: 1, active: 0.16, anim: 'pound', shape: { t: 'circle', r: 3.4 }, dmg: 42, knock: 9, unblockable: true, shake: 0.6, spawn: [{ t: 'hazard', id: 'rootring', pattern: 'self' }] }] },
    ],
  },
];

export const FOREST_PROJECTILES: ProjectileDef[] = [
  { id: 'thorn', speed: 17, radius: 0.22, life: 1, dmg: 26, knock: 3, model: 'arrow', color: 0xe07a9a },
  { id: 'spore', speed: 9, radius: 0.28, life: 1.1, dmg: 17, knock: 2, model: 'orb', color: 0xb6e04a, status: { id: 'poison', stacks: 1 }, land: 'sporespot' },
  { id: 'seed', speed: 6.6, radius: 0.27, life: 3, dmg: 24, knock: 3, model: 'orb', color: 0xe25a7e },
];

export const FOREST_HAZARDS: HazardDef[] = [
  { id: 'rootspike', kind: 'burst', delay: 0.42, life: 0.16, r: 1.05, dmg: 28, knock: 5, look: 'root', color: 0x8a6a40, shake: 0.06, unblockable: true },
  { id: 'root', kind: 'burst', delay: 0.85, life: 0.16, r: 1.55, dmg: 35, knock: 6, look: 'root', color: 0x8a6a40, shake: 0.12, unblockable: true },
  { id: 'rootring', kind: 'ring', delay: 0.1, life: 1.6, r: 14, dmg: 31, knock: 6, speed: 9, thick: 0.9, look: 'root', color: 0xc6e85a, unblockable: true },
  { id: 'sporespot', kind: 'pool', delay: 0.4, life: 2.6, r: 1.3, dmg: 5, tick: 0.6, look: 'spore', color: 0xa8d84a, status: { id: 'poison', stacks: 1 } },
  { id: 'sporepool', kind: 'pool', delay: 1.1, life: 6.5, r: 2.4, dmg: 7, tick: 0.6, look: 'spore', color: 0xa8d84a, status: { id: 'poison', stacks: 1 } },
];
