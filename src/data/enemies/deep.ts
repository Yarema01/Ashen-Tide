import type { EnemyDef, HazardDef, ProjectileDef } from '../types';

/** Vael, the Sunken City: a choir that kept singing. Much of what they do comes in rhythm. */
export const DEEP_ENEMIES: EnemyDef[] = [
  {
    id: 'acolyte', name: 'Drowned Cantor', model: 'acolyte', hp: 150, poise: 20, speed: 2.9, radius: 0.48, height: 1.85, mass: 0.9,
    xp: 78, gold: [14, 24], drops: [{ id: 'blackpearl', chance: 0.35 }, { id: 'sailcloth', chance: 0.6, n: 2 }],
    sight: 15, leash: 26, ai: 'ranged', hold: [6, 9.5], pace: [1, 1.9],
    moves: [
      { id: 'verse', min: 3, max: 15, cooldown: 2.8, weight: 3, recovery: 0.7,
        beats: [
          { windup: 0.7, active: 0.12, gap: 0.12, anim: 'raise', track: 6, spawn: [{ t: 'projectile', id: 'note' }] },
          { windup: 0.4, active: 0.12, anim: 'raise', track: 6, spawn: [{ t: 'projectile', id: 'note', count: 2, spread: 46 }] },
        ] },
      { id: 'refrain', min: 3, max: 13, cooldown: 6, weight: 2.4, recovery: 0.8,
        beats: [{ windup: 0.8, active: 0.12, anim: 'raise', track: 6, spawn: [{ t: 'hazard', id: 'toll', pattern: 'target', count: 3, stagger: 0.45 }] }] },
      { id: 'hush', min: 0, max: 3, cooldown: 4.5, weight: 5, recovery: 0.6,
        beats: [{ windup: 0.6, active: 0.14, anim: 'bash', shape: { t: 'circle', r: 2.5 }, dmg: 28, knock: 9, move: { kind: 'back', dist: 3.8 } }] },
    ],
  },
  {
    id: 'choirguard', name: 'Choir Guard', model: 'choirguard', hp: 235, armor: 0.12, poise: 50, speed: 2.8, radius: 0.56, height: 1.98, mass: 1.9,
    xp: 84, gold: [16, 26], drops: [{ id: 'blackpearl', chance: 0.3 }, { id: 'shadesteel', chance: 0.5 }],
    sight: 11, leash: 24, ai: 'melee', hold: [2.6, 4], pace: [0.7, 1.5], shield: { hp: 130, angle: 130 },
    moves: [
      { id: 'measure', min: 0, max: 3, cooldown: 1.5, weight: 3, recovery: 0.8,
        beats: [
          { windup: 0.55, active: 0.12, gap: 0.1, anim: 'swipeR', track: 5, shape: { t: 'arc', range: 2.7, angle: 115 }, dmg: 33, knock: 4, move: { kind: 'step', dist: 0.8 } },
          { windup: 0.4, active: 0.12, gap: 0.1, anim: 'swipeL', track: 4.5, shape: { t: 'arc', range: 2.7, angle: 115 }, dmg: 33, knock: 4, move: { kind: 'step', dist: 0.8 } },
          { windup: 0.55, active: 0.12, anim: 'chop', track: 4, shape: { t: 'line', len: 3.3, width: 1.2 }, dmg: 42, knock: 7, move: { kind: 'step', dist: 0.9 } },
        ] },
      { id: 'bash', min: 2.2, max: 6, cooldown: 5, weight: 2.6, recovery: 1,
        beats: [{ windup: 0.64, active: 0.34, anim: 'bash', track: 4, shape: { t: 'line', len: 5, width: 1.5 }, dmg: 32, knock: 10, move: { kind: 'charge', dist: 4 } }] },
    ],
  },
  {
    id: 'jelly', name: 'Lantern Jelly', model: 'jelly', hp: 125, poise: 12, speed: 2.6, radius: 0.5, height: 1.7, mass: 0.6,
    xp: 64, gold: [10, 18], drops: [{ id: 'blackpearl', chance: 0.28 }, { id: 'lampglass', chance: 0.3 }],
    sight: 13, leash: 24, ai: 'ranged', hold: [3, 6], pace: [1, 1.9], resist: { lightning: 0.8 },
    moves: [
      { id: 'pulse', min: 0, max: 3.6, cooldown: 3, weight: 4, recovery: 0.8,
        beats: [{ windup: 0.7, active: 0.16, anim: 'burst', shape: { t: 'circle', r: 2.8 }, dmg: 30, knock: 7 }] },
      { id: 'drift', min: 2.5, max: 12, cooldown: 3.6, weight: 3, recovery: 0.6,
        beats: [{ windup: 0.75, active: 0.12, anim: 'cast', track: 6, spawn: [{ t: 'projectile', id: 'sting', count: 3, spread: 60 }] }] },
    ],
  },
  {
    id: 'templar', name: 'Bell Templar', model: 'templar', hp: 840, armor: 0.14, poise: 125, speed: 2.7, radius: 0.85, height: 2.7, mass: 5,
    xp: 290, gold: [65, 95], drops: [{ id: 'blackpearl', chance: 1, n: 2 }, { id: 'ashsteel', chance: 1, n: 2 }],
    sight: 12, leash: 24, ai: 'melee', hold: [2.8, 4.6], pace: [0.7, 1.4],
    moves: [
      { id: 'swing', min: 0, max: 4, cooldown: 1.7, weight: 3, recovery: 1,
        beats: [
          { windup: 0.72, active: 0.16, gap: 0.14, anim: 'greatL', track: 3.6, shape: { t: 'arc', range: 4, angle: 150 }, dmg: 42, knock: 8, move: { kind: 'step', dist: 1.1 } },
          { windup: 0.7, active: 0.14, anim: 'slam', track: 3, shape: { t: 'circle', r: 2.2, ahead: 2 }, dmg: 50, knock: 9, shake: 0.4 },
        ] },
      { id: 'peal', min: 0, max: 14, cooldown: 7, weight: 2.4, recovery: 1.1, armored: true,
        beats: [
          { windup: 0.9, active: 0.14, gap: 0.5, anim: 'slam', shape: { t: 'circle', r: 2.4 }, dmg: 46, knock: 9, unblockable: true, shake: 0.4, spawn: [{ t: 'hazard', id: 'peal', pattern: 'self' }] },
          { windup: 0.6, active: 0.14, anim: 'slam', shape: { t: 'circle', r: 2.4 }, dmg: 46, knock: 9, unblockable: true, shake: 0.4, spawn: [{ t: 'hazard', id: 'peal', pattern: 'self' }] },
        ] },
      { id: 'leap', min: 4.5, max: 10, cooldown: 7, weight: 2.4, recovery: 1.2, armored: true,
        beats: [{ windup: 0.82, active: 0.5, anim: 'slam', track: 4, shape: { t: 'circle', r: 2.8 }, dmg: 48, knock: 10, move: { kind: 'leap', dist: 9 }, shake: 0.5 }] },
    ],
  },
  {
    id: 'ilvane', name: 'Ilvane', model: 'ilvane', hp: 13200, armor: 0.07, poise: 200, speed: 3.9, radius: 0.7, height: 2.6, mass: 60,
    xp: 3400, gold: [640, 780], drops: [{ id: 'choirbell', chance: 1 }, { id: 'blackpearl', chance: 1, n: 8 }, { id: 'ashsteel', chance: 1, n: 5 }],
    sight: 60, leash: 99, ai: 'boss', hold: [3, 6.5], pace: [0.45, 1.05],
    boss: {
      title: 'Ilvane, Queen of the Drowned Choir', intro: 'You are late. We have been holding this note for you.', outro: 'For the first time in an age, Vael is quiet.',
      phases: [
        { at: 1, moves: ['bow', 'glide', 'notes', 'tolling', 'encore'] },
        { at: 0.66, moves: ['bow', 'glide', 'scale', 'rings', 'choir', 'tolling'], speed: 1.08, opener: 'choir', line: 'Again, from the beginning. Everyone, this time.' },
        { at: 0.33, moves: ['finale', 'glide', 'scale', 'beams', 'rings'], speed: 1.18, opener: 'beams', dark: true, line: 'If we stop, they will know they are dead. So we do not stop.' },
      ],
    },
    moves: [
      { id: 'bow', min: 0, max: 3.8, cooldown: 1.5, weight: 4, recovery: 0.85,
        beats: [
          { windup: 0.55, active: 0.13, gap: 0.14, anim: 'slashR', track: 5, shape: { t: 'arc', range: 3.6, angle: 130 }, dmg: 40, knock: 4, move: { kind: 'step', dist: 1.1 } },
          { windup: 0.4, active: 0.13, gap: 0.14, anim: 'slashL', track: 5, shape: { t: 'arc', range: 3.6, angle: 130 }, dmg: 40, knock: 4, move: { kind: 'step', dist: 1.1 } },
          { windup: 0.4, active: 0.2, anim: 'spin', track: 3, shape: { t: 'circle', r: 3.8 }, dmg: 50, knock: 9, shake: 0.3 },
        ] },
      { id: 'glide', min: 3.6, max: 12, cooldown: 3.8, weight: 3, recovery: 0.85,
        beats: [
          { windup: 0.62, active: 0.28, gap: 0.1, anim: 'thrust', track: 5, shape: { t: 'line', len: 8.5, width: 1.4 }, dmg: 42, knock: 5, move: { kind: 'charge', dist: 7 } },
          { windup: 0.5, active: 0.26, anim: 'slashR', track: 7, shape: { t: 'arc', range: 3.6, angle: 160 }, dmg: 42, knock: 7, move: { kind: 'step', dist: 1.4 } },
        ] },
      { id: 'notes', min: 3, max: 16, cooldown: 4.2, weight: 3, recovery: 0.7,
        beats: [{ windup: 0.7, active: 0.12, anim: 'raise', track: 6, spawn: [{ t: 'projectile', id: 'note', count: 5, spread: 90 }] }] },
      { id: 'scale', min: 3, max: 16, cooldown: 5.4, weight: 3, recovery: 0.8,
        beats: [
          { windup: 0.66, active: 0.12, gap: 0.08, anim: 'slashR', track: 6, spawn: [{ t: 'projectile', id: 'queenwave' }] },
          { windup: 0.4, active: 0.12, gap: 0.08, anim: 'slashL', track: 6, spawn: [{ t: 'projectile', id: 'queenwave' }] },
          { windup: 0.4, active: 0.12, gap: 0.08, anim: 'slashR', track: 6, spawn: [{ t: 'projectile', id: 'queenwave' }] },
          { windup: 0.6, active: 0.12, anim: 'raise', spawn: [{ t: 'projectile', id: 'note', count: 10, ring: true }] },
        ] },
      { id: 'tolling', min: 0, max: 40, cooldown: 9, weight: 2.4, recovery: 0.9, armored: true,
        beats: [{ windup: 0.85, active: 0.3, gap: 1.2, anim: 'raise', spawn: [{ t: 'hazard', id: 'toll', pattern: 'target', count: 5, stagger: 0.45 }, { t: 'hazard', id: 'toll', pattern: 'ring', count: 8, radius: 7 }], sound: 'shadow' }] },
      { id: 'encore', min: 0, max: 4, cooldown: 7, weight: 2.2, recovery: 1, armored: true,
        beats: [{ windup: 0.8, active: 0.24, anim: 'spin', shape: { t: 'circle', r: 4 }, dmg: 46, knock: 10, unblockable: true, shake: 0.35, spawn: [{ t: 'hazard', id: 'peal', pattern: 'self' }] }] },
      { id: 'rings', min: 0, max: 40, cooldown: 11, weight: 2.8, recovery: 0.9, armored: true,
        beats: [
          { windup: 0.85, active: 0.14, gap: 0.55, anim: 'raise', spawn: [{ t: 'hazard', id: 'peal', pattern: 'self' }], sound: 'light' },
          { windup: 0.5, active: 0.14, gap: 0.55, anim: 'raise', spawn: [{ t: 'hazard', id: 'peal', pattern: 'self' }], sound: 'light' },
          { windup: 0.5, active: 0.14, gap: 0.4, anim: 'raise', spawn: [{ t: 'hazard', id: 'peal', pattern: 'self' }], sound: 'light' },
        ] },
      { id: 'choir', min: 0, max: 40, cooldown: 28, weight: 1.6, recovery: 0.8, armored: true,
        beats: [{ windup: 0.95, active: 0.3, anim: 'raise', spawn: [{ t: 'summon', enemy: 'acolyte', count: 2, max: 2, radius: 8 }], sound: 'light' }] },
      { id: 'beams', min: 0, max: 40, cooldown: 18, weight: 3.6, recovery: 0.6, armored: true,
        beats: [{ windup: 1, active: 0.3, anim: 'raise', spawn: [{ t: 'hazard', id: 'songbeam', pattern: 'centre', count: 3 }], sound: 'light' }] },
      { id: 'finale', min: 0, max: 4, cooldown: 1.8, weight: 4, recovery: 1.05,
        beats: [
          { windup: 0.5, active: 0.12, gap: 0.1, anim: 'slashR', track: 5, shape: { t: 'arc', range: 3.6, angle: 130 }, dmg: 38, knock: 3, move: { kind: 'step', dist: 1.1 } },
          { windup: 0.32, active: 0.12, gap: 0.1, anim: 'slashL', track: 5, shape: { t: 'arc', range: 3.6, angle: 130 }, dmg: 38, knock: 3, move: { kind: 'step', dist: 1.1 } },
          { windup: 0.32, active: 0.12, gap: 0.1, anim: 'overhead', track: 5, shape: { t: 'line', len: 4.8, width: 1.6 }, dmg: 44, knock: 4, move: { kind: 'step', dist: 1.1 } },
          { windup: 0.74, active: 0.24, anim: 'spin', track: 2, shape: { t: 'circle', r: 4 }, dmg: 54, knock: 10, shake: 0.4, spawn: [{ t: 'hazard', id: 'peal', pattern: 'self' }] },
        ] },
    ],
  },
];

export const DEEP_PROJECTILES: ProjectileDef[] = [
  { id: 'note', speed: 6.4, radius: 0.3, life: 3, dmg: 29, knock: 3, model: 'orb', color: 0xc7a0ff, homing: 0.9 },
  { id: 'sting', speed: 5.2, radius: 0.28, life: 2.6, dmg: 24, knock: 2, model: 'orb', color: 0x7fe6f0 },
  { id: 'queenwave', speed: 12.5, radius: 0.85, life: 1.2, dmg: 38, knock: 5, model: 'wave', color: 0xc7a0ff },
];

export const DEEP_HAZARDS: HazardDef[] = [
  { id: 'toll', kind: 'burst', delay: 0.9, life: 0.16, r: 1.65, dmg: 36, knock: 6, look: 'shadow', color: 0xc7a0ff, shake: 0.12, unblockable: true },
  { id: 'peal', kind: 'ring', delay: 0.08, life: 1.8, r: 15, dmg: 32, knock: 6, speed: 8.8, thick: 0.85, look: 'light', color: 0xc7a0ff, unblockable: true },
  { id: 'songbeam', kind: 'beam', delay: 1.5, life: 8, r: 15, dmg: 38, knock: 6, speed: 0.5, thick: 0.55, look: 'light', color: 0xd9c0ff, shake: 0.3, unblockable: true },
];
