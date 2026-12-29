import type { LevelDef } from '../types';
import { BLANK, disc, FRONT, path } from './kit';

export const VILLAGE: LevelDef = {
  ...BLANK,
  id: 'village', name: 'Saltmere', subtitle: 'The last lit windows', kind: 'village', theme: 'village', region: 1,
  size: [84, 80], seed: 91, rough: 1.1, music: 'village',
  walk: [
    disc(42, 40, 13), path(3.6, [42, 40], [34, 52], [26, 60], [18, 66]), path(3.4, [42, 40], [36, 26], [34, 14]),
    disc(56, 50, 8), disc(29, 36, 8), disc(52, 27, 7.5), path(3, [56, 50], [64, 58], [70, 64]), disc(62, 40, 5.5),
  ],
  edge: 'sea',
  edges: [{ kind: 'cliff', shape: path(16, [0, 78], [12, 50], [18, 24], [24, 0]) }, { kind: 'cliff', shape: disc(26, 49, 7) }, { kind: 'cliff', shape: path(12, [44, 8], [62, 12], [80, 20]) }],
  spawns: {
    start: { x: 40, z: 46, facing: FRONT },
    shore: { x: 21.5, z: 63.5, facing: 2.3 },
    yard: { x: 40.4, z: 37.4, facing: FRONT },
    ferry: { x: 67, z: 63.6, facing: -2.2 },
    forest: { x: 34.6, z: 18.5, facing: 0.2 },
  },
  fishing: [{ x: 56, z: 57 }],
  lamps: [{ id: 'square', name: 'Saltmere', x: 47, z: 47 }],
  // The way north stays last: the test bot leaves by the last exit.
  exits: [
    { id: 'toGullrock', x: 71.4, z: 65.2, r: 1.5, to: 'gullrock', spawn: 'start', label: 'Gullrock, by ferry', requires: 'captain', blocked: 'No ferry crosses while the Drowned Captain’s crew holds the strait.' },
    { id: 'toShore', x: 16.4, z: 67.2, r: 2, to: 'shore', spawn: 'village', label: 'Driftwood Shore' },
    { id: 'toForest', x: 33.8, z: 12.6, r: 2.2, to: 'forest', spawn: 'start', label: 'Whisper Forest' },
  ],
  doors: [{ id: 'gate', x: 35.2, z: 21.4, rot: 0.17, w: 8, look: 'iron', lock: { by: 'flag', flag: 'sealGiven' } }],
  npcs: [
    { id: 'trainer', x: 38.6, z: 34.4, facing: FRONT },
    { id: 'smith', x: 27.6, z: 38.6, facing: FRONT },
    { id: 'alchemist', x: 54.4, z: 29.4, facing: FRONT },
    { id: 'fisher', x: 67, z: 60, facing: 0.8 },
    { id: 'child', x: 50, z: 41, facing: FRONT },
  ],
  notes: [
    { id: 'stone', x: 60.6, z: 37.4, title: 'Names on the harbor stone', text: 'Those who lit the lamp.\n\nEdda Sorrel, who burned nine years.\nThe brothers Vane, six and eleven.\nOsric the Lame, twenty-two.\nHalden Marr\n\nThere is no number after the last name. Someone has left room for another underneath.' },
  ],
  chests: [{ id: 'gift', x: 47.6, z: 24, rot: 0.8, loot: [{ t: 'item', id: 'galewater', n: 1 }, { t: 'gold', n: 30 }] }],
  props: [
    { type: 'brazier', x: 42, z: 39 },
    { type: 'smithy', x: 25.6, z: 34.6, rot: 0.75 }, { type: 'hut', x: 57.4, z: 24, rot: 0.1 }, { type: 'stall', x: 53, z: 26.6, rot: 0.5 },
    { type: 'hut', x: 44, z: 26.6, rot: 0.35 }, { type: 'hut', x: 33, z: 45.6, rot: 1.2, s: 0.95 }, { type: 'hut', x: 61.6, z: 48, rot: -0.9, s: 0.95 },
    { type: 'well', x: 50.4, z: 51.6 }, { type: 'statue', x: 62.6, z: 38.6, rot: 0.8 },
    { type: 'pillar', x: 30.4, z: 22, rot: 0.2, s: 0.9 }, { type: 'pillar', x: 40, z: 20.4, rot: 0.2, s: 0.9 }, { type: 'torch', x: 31, z: 25.4 }, { type: 'torch', x: 40.4, z: 24 }, { type: 'torch', x: 22.6, z: 58 }, { type: 'torch', x: 27.6, z: 63 },
    { type: 'nets', x: 60, z: 55.8, rot: 0.9 }, { type: 'nets', x: 54.6, z: 56, rot: 0.2 }, { type: 'barrels', x: 47.8, z: 29.6 }, { type: 'crates', x: 21.6, z: 38.4, rot: 0.8 }, { type: 'barrel', x: 31.4, z: 31 },
    { type: 'jetty', x: 56, z: 58.6 }, { type: 'barrel', x: 54.4, z: 56.8 },
    { type: 'signpost', x: 37.4, z: 45.4, rot: 0.6 }, { type: 'jetty', x: 70.4, z: 64.4, rot: 0.8 }, { type: 'jetty', x: 73.4, z: 67.4, rot: 0.8 }, { type: 'rowboat', x: 75.8, z: 63.6, rot: 0.8 },
    { type: 'fence', x: 35, z: 57.6, rot: 0.8 }, { type: 'fence', x: 33.4, z: 59.4, rot: 0.8 }, { type: 'lantern', x: 64.8, z: 55 }, { type: 'lantern', x: 38, z: 29.6 },
  ],
  scatter: [
    { type: 'rock', density: 2, sdf: [-9, -1.6], scale: [0.8, 2], edge: 'sea' },
    { type: 'pine', density: 6, sdf: [-14, -3], scale: [0.7, 1.15], edge: 'cliff', spacing: 1.6 },
    { type: 'bush', density: 5, sdf: [-14, -2.4], edge: 'cliff' },
    { type: 'bush', density: 1.4, sdf: [0.4, 1.6] },
    { type: 'pebble', density: 5, sdf: [0, 12] },
    { type: 'grass', density: 38, sdf: [0.5, 9] },
    { type: 'grass', density: 26, sdf: [-14, -2.4], edge: 'cliff' },
    { type: 'shell', density: 3, sdf: [0.2, 3] },
  ],
};
