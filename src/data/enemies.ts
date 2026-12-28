import type { EnemyDef, HazardDef, ProjectileDef } from './types';

export const ENEMIES: Record<string, EnemyDef> = {
  dummy: {
    id: 'dummy', name: 'Training Post', model: 'dummy', hp: 400, poise: 9999, speed: 0, radius: 0.5, height: 1.9, mass: 99,
    xp: 0, gold: [0, 0], drops: [], sight: 0, leash: 0, ai: 'dummy', hold: [0, 0], pace: [1, 1], moves: [],
  },

  // ------------------------------------------------------------ Driftwood Shore
  crab: {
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
  sailor: {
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
};

export const PROJECTILES: Record<string, ProjectileDef> = {
  /** The player's Wave Slash. Damage is set when it is thrown. */
  waveSlash: { id: 'waveSlash', speed: 17, radius: 0.5, life: 0.75, dmg: 0, knock: 5, model: 'wave', color: 0x6fe3dc },
};

export const HAZARDS: Record<string, HazardDef> = {
  /** Left by the Lampbearer's charged slam. `dmg` multiplies the player's damage here. */
  emberRing: { id: 'emberRing', kind: 'pool', delay: 0, life: 3.5, r: 3, dmg: 0.22, tick: 0.5, look: 'fire', color: 0xff8a3c },
};
