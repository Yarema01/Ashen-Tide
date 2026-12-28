import type { EnemyDef, HazardDef, ProjectileDef } from '../types';
import { FOREST_ENEMIES, FOREST_HAZARDS, FOREST_PROJECTILES } from './forest';
import { TOWER_ENEMIES, TOWER_HAZARDS, TOWER_PROJECTILES } from './tower';
import { SHORE_ENEMIES, SHORE_HAZARDS, SHORE_PROJECTILES } from './shore';

const byId = <T extends { id: string }>(list: T[]): Record<string, T> => Object.fromEntries(list.map((d) => [d.id, d]));

export const ENEMIES: Record<string, EnemyDef> = byId<EnemyDef>([
  {
    id: 'dummy', name: 'Training Post', model: 'dummy', hp: 400, poise: 9999, speed: 0, radius: 0.5, height: 1.9, mass: 99,
    xp: 0, gold: [0, 0], drops: [], sight: 0, leash: 0, ai: 'dummy', hold: [0, 0], pace: [1, 1], moves: [],
  },
  ...SHORE_ENEMIES,
  ...FOREST_ENEMIES, ...TOWER_ENEMIES,
]);

export const PROJECTILES: Record<string, ProjectileDef> = byId<ProjectileDef>([
  /** The player's Wave Slash. Damage is set when it is thrown. */
  { id: 'waveSlash', speed: 17, radius: 0.5, life: 0.75, dmg: 0, knock: 5, model: 'wave', color: 0x6fe3dc },
  ...SHORE_PROJECTILES,
  ...FOREST_PROJECTILES, ...TOWER_PROJECTILES,
]);

export const HAZARDS: Record<string, HazardDef> = byId<HazardDef>([
  /** Left by the Lampbearer's charged slam. `dmg` multiplies the player's damage here. */
  { id: 'emberRing', kind: 'pool', delay: 0, life: 3.5, r: 3, dmg: 0.22, tick: 0.5, look: 'fire', color: 0xff8a3c },
  ...SHORE_HAZARDS,
  ...FOREST_HAZARDS, ...TOWER_HAZARDS,
]);
