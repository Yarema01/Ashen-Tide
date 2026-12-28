import type { LevelDef } from '../types';
import { BLANK, disc, path } from './kit';

/** A small island where the ferry stops. Every place of the second voyage starts here. */
export const GULLROCK: LevelDef = {
  ...BLANK,
  id: 'gullrock', name: 'Gullrock', subtitle: 'One ferry, one fire, four thousand gulls', kind: 'village', theme: 'shore', region: 2,
  size: [76, 72], seed: 113, rough: 1.2, music: 'gullrock',
  walk: [
    disc(38, 36, 11), path(3.2, [38, 36], [48, 46], [57, 55]), path(3, [38, 36], [28, 24], [20, 16]),
    path(3, [38, 36], [52, 29], [60, 21]), disc(60, 20, 5), disc(26, 45, 7.5),
  ],
  edge: 'sea',
  edges: [{ kind: 'cliff', shape: path(9, [4, 40], [10, 26], [22, 4]) }, { kind: 'cliff', shape: disc(42, 16, 8) }],
  spawns: {
    start: { x: 53, z: 51, facing: -2.36 },
    reach: { x: 24, z: 20, facing: 0.8 },
    pit: { x: 28.6, z: 47.6, facing: -2.3 },
    vael: { x: 56, z: 25, facing: -0.8 },
  },
  lamps: [{ id: 'fire', name: 'Gullrock', x: 43.6, z: 34 }],
  exits: [
    { id: 'toReach', x: 19.4, z: 15.4, r: 1.8, to: 'reach', spawn: 'start', label: 'The White Reach', requires: 'mother', blocked: 'Thorns have grown over the northern mooring. No boat leaves from here until their root is dead.' },
    { id: 'toVael', x: 61, z: 19, r: 1.8, to: 'vael', spawn: 'start', label: 'Vael, the Sunken City', requires: 'yrsa', blocked: 'Steps lead down into the sea, and ice has closed over them. Someone in the north is keeping it that way.' },
    { id: 'toVillage', x: 57.6, z: 55.6, r: 1.8, to: 'village', spawn: 'ferry', label: 'Saltmere, by ferry' },
  ],
  npcs: [
    { id: 'hesk', x: 54.6, z: 49.8, facing: -2 },
    { id: 'ilka', x: 32.6, z: 30.6, facing: 0.8 },
    { id: 'ketil', x: 41.4, z: 40.6, facing: 0.5 },
    { id: 'brannagh', x: 26.4, z: 45.6, facing: 0.8 },
    { id: 'corvin', x: 57.4, z: 22.4, facing: 0.2 },
  ],
  chests: [{ id: 'nest', x: 21.6, z: 48.4, rot: 2.2, loot: [{ t: 'gold', n: 90 }, { t: 'item', id: 'sharpeye', n: 2 }] }],
  notes: [
    { id: 'board', x: 47.6, z: 41.4, title: 'The ferry board', text: 'SALTMERE, whenever there is somebody to row.\nTHE WHITE REACH, if you must. Bring your own coat.\nVAEL, no boat. You walk. Mind the stair, it is wet all the way down.\n\nUnder it, scratched with a knife:\nDO NOT FEED THE GULLS. THEY KEEP ACCOUNTS.' },
  ],
  props: [
    { type: 'brazier', x: 38, z: 37 }, { type: 'hut', x: 39.6, z: 28, rot: 0.1 }, { type: 'hut', x: 36, z: 44, rot: 1.2, s: 0.95 }, { type: 'tent', x: 25, z: 40.4, rot: 0.6 },
    { type: 'fence', x: 20.4, z: 43, rot: 1.3 }, { type: 'fence', x: 29, z: 51, rot: 0.3 }, { type: 'signpost', x: 45, z: 40.4, rot: 0.6 }, { type: 'rowboat', x: 61.4, z: 52.6, rot: 0.8 },
    { type: 'jetty', x: 57.4, z: 55.4, rot: 0.8 }, { type: 'jetty', x: 60.4, z: 58.4, rot: 0.8 }, { type: 'jetty', x: 19, z: 15, rot: 0.75 }, { type: 'jetty', x: 16, z: 12, rot: 0.75 },
    { type: 'column', x: 56.6, z: 16.6, s: 0.8 }, { type: 'column', x: 64.4, z: 22.6, s: 0.8 }, { type: 'songpipe', x: 62.8, z: 16.4, rot: -0.7, s: 0.8 },
    { type: 'nets', x: 29.6, z: 47, rot: 0.4 }, { type: 'barrels', x: 48.4, z: 36 }, { type: 'crates', x: 29.4, z: 34, rot: 0.4 }, { type: 'lantern', x: 51.4, z: 45.6 }, { type: 'lantern', x: 25.4, z: 24.6 }, { type: 'torch', x: 55.6, z: 29 },
  ],
  scatter: [
    { type: 'rock', density: 3.4, sdf: [-9, -1.4], scale: [0.7, 1.9], edge: 'sea' },
    { type: 'boulder', density: 0.8, sdf: [-8, -2.6], scale: [0.6, 1.2] },
    { type: 'bush', density: 3, sdf: [-10, -2], edge: 'cliff' },
    { type: 'driftwood', density: 0.8, sdf: [0, 2.5] },
    { type: 'pebble', density: 6, sdf: [-0.5, 12] },
    { type: 'grass', density: 20, sdf: [0.8, 10] },
    { type: 'shell', density: 4, sdf: [0, 4] },
  ],
};
