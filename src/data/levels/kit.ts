import type { LevelDef, Shape } from '../types';

export const rect = (x: number, z: number, w: number, h: number, rot = 0): Shape => ({ k: 'r', x, z, w, h, rot });
export const disc = (x: number, z: number, r: number): Shape => ({ k: 'c', x, z, r });
export const path = (r: number, ...pts: [number, number][]): Shape => ({ k: 'p', pts, r });

/** Door rotations: a door in a passage that runs along x, or along z. */
export const ALONG_X = Math.PI / 2;
export const ALONG_Z = 0;

/** Facing towards the bottom of the screen, where the camera sees the front. */
export const FRONT = Math.PI / 4;

/** Empty lists for parts a level does not use. */
export const BLANK = {
  solid: [], edges: [], props: [], scatter: [], enemies: [], chests: [], doors: [], keys: [], puzzles: [], traps: [],
  lamps: [], notes: [], npcs: [], exits: [], triggers: [], encounters: [],
} satisfies Partial<LevelDef>;
