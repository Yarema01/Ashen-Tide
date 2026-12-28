import type { LevelDef } from './types';

/** The test arena from milestone 1. Still reachable from the debug menu as a sparring ground. */
export const ARENA: LevelDef = {
  id: 'arena', name: 'Sparring Ground', subtitle: 'Nothing here can follow you home', kind: 'arena', theme: 'shore', region: 1,
  size: [56, 56], seed: 11, rough: 1.4,
  walk: [{ k: 'c', x: 28, z: 28, r: 19 }],
  solid: [
    { k: 'r', x: 20, z: 22, w: 2, h: 2, rot: 0.4 },
    { k: 'r', x: 37, z: 34, w: 2.4, h: 2.4, rot: 0.2 },
  ],
  edge: 'sea',
  edges: [{ kind: 'cliff', shape: { k: 'r', x: 28, z: 4, w: 60, h: 26 } }],
  spawns: { start: { x: 28, z: 30, facing: Math.PI } },
  props: [
    { type: 'pillar', x: 20, z: 22, rot: 0.4, s: 1.1 },
    { type: 'pillar', x: 37, z: 34, rot: 0.2, s: 1.3 },
    { type: 'pine', x: 33, z: 41 }, { type: 'pine', x: 24, z: 40, s: 1.2 }, { type: 'pine', x: 41, z: 26, s: 1.1 },
    { type: 'rock', x: 15, z: 30, s: 1.4 }, { type: 'rock', x: 30, z: 14, s: 1.2 },
  ],
  scatter: [
    { type: 'grass', density: 9, sdf: [0.6, 30] },
    { type: 'pebble', density: 4, sdf: [0.2, 30] },
    { type: 'rock', density: 5, sdf: [-5, -1], scale: [0.7, 2] },
  ],
  enemies: [
    { type: 'dummy', x: 24, z: 26 },
    { type: 'crab', x: 34, z: 20 },
    { type: 'crab', x: 38, z: 22 },
    { type: 'sailor', x: 18, z: 36 },
    { type: 'sailor', x: 30, z: 17 },
  ],
  chests: [], doors: [], keys: [], puzzles: [], traps: [],
  lamps: [{ id: 'arena', name: 'Sparring Ground', x: 30, z: 32 }],
  notes: [], npcs: [], exits: [{ id: 'back', x: 28, z: 44.6, r: 1.6, to: 'village', spawn: 'yard', label: 'Saltmere' }], triggers: [], encounters: [],
  music: 'shore',
};
