import type { EnemyDef, HazardDef, ProjectileDef } from '../types';
import { FOREST_ENEMIES, FOREST_HAZARDS, FOREST_PROJECTILES } from './forest';
import { TOWER_ENEMIES, TOWER_HAZARDS, TOWER_PROJECTILES } from './tower';
import { DEEP_ENEMIES, DEEP_HAZARDS, DEEP_PROJECTILES } from './deep';
import { ICE_ENEMIES, ICE_HAZARDS, ICE_PROJECTILES } from './ice';
import { SECRET_ENEMIES } from './secret';
import { SHORE_ENEMIES, SHORE_HAZARDS, SHORE_PROJECTILES } from './shore';

const byId = <T extends { id: string }>(list: T[]): Record<string, T> => Object.fromEntries(list.map((d) => [d.id, d]));

export const ENEMIES: Record<string, EnemyDef> = byId<EnemyDef>([
  {
    id: 'dummy', name: 'Training Post', model: 'dummy', hp: 400, poise: 9999, speed: 0, radius: 0.5, height: 1.9, mass: 99,
    xp: 0, gold: [0, 0], drops: [], sight: 0, leash: 0, ai: 'dummy', hold: [0, 0], pace: [1, 1], moves: [],
  },
  ...SHORE_ENEMIES,
  ...FOREST_ENEMIES, ...TOWER_ENEMIES, ...ICE_ENEMIES, ...DEEP_ENEMIES, ...SECRET_ENEMIES,
]);

export const PROJECTILES: Record<string, ProjectileDef> = byId<ProjectileDef>([
  /** The player's Wave Slash. Damage is set when it is thrown. */
  { id: 'thrownHarpoon', speed: 26, radius: 0.45, life: 0.5, dmg: 0, knock: 0, model: 'harpoon', color: 0xd8c8a0 },
  { id: 'thrownIce', speed: 27, radius: 0.45, life: 0.52, dmg: 0, knock: 0, model: 'harpoon', color: 0x9fe4ff, status: { id: 'chill', stacks: 2 } },
  { id: 'tideHook', speed: 24, radius: 0.6, life: 0.55, dmg: 0, knock: 0, model: 'harpoon', color: 0x6fe3dc },
  { id: 'knife', speed: 22, radius: 0.3, life: 0.42, dmg: 0, knock: 2, model: 'arrow', color: 0xcfe0ff },
  { id: 'waveSlash', speed: 17, radius: 0.5, life: 0.75, dmg: 0, knock: 5, model: 'wave', color: 0x6fe3dc },
  ...SHORE_PROJECTILES,
  ...FOREST_PROJECTILES, ...TOWER_PROJECTILES, ...ICE_PROJECTILES, ...DEEP_PROJECTILES,
]);

export const HAZARDS: Record<string, HazardDef> = byId<HazardDef>([
  /** Left by the Lampbearer's charged slam. `dmg` multiplies the player's damage here. */
  { id: 'emberRing', kind: 'pool', delay: 0, life: 3.5, r: 3, dmg: 0.22, tick: 0.5, look: 'fire', color: 0xff8a3c },
  ...SHORE_HAZARDS,
  ...FOREST_HAZARDS, ...TOWER_HAZARDS, ...ICE_HAZARDS, ...DEEP_HAZARDS,
]);
