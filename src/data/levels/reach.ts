import type { LevelDef } from '../types';
import { BLANK, disc, path } from './kit';

export const REACH: LevelDef = {
  ...BLANK,
  id: 'reach', name: 'The White Reach', subtitle: 'Forty crews went whaling here. The ice kept them.', kind: 'outdoor', theme: 'ice', region: 3,
  size: [134, 130], seed: 127, rough: 1.7, music: 'reach',
  walk: [
    // The landing and the whalers' camp
    disc(116, 112, 8), path(3.4, [116, 112], [104, 102], [94, 92]), disc(90, 88, 10),
    // East: where the whales came to die
    path(3.2, [90, 88], [100, 74], [107, 62]), disc(109, 54, 9.5),
    // West: the ship in the ice
    path(3.2, [90, 88], [76, 84], [62, 86]), disc(53, 87, 9),
    // The ice field in the middle, with a second way in from the ship
    path(3.2, [90, 88], [82, 72], [74, 60]), disc(69, 54, 10.5), path(3, [53, 87], [48, 73], [60, 60]),
    // Up to the mouth of the cave
    path(3, [69, 54], [56, 45], [45, 38]), disc(36, 32, 10.5),
  ],
  edge: 'sea',
  edges: [
    { kind: 'cliff', shape: disc(16, 14, 22) }, { kind: 'cliff', shape: path(9, [84, 36], [94, 50], [88, 62]) },
    { kind: 'cliff', shape: path(8, [66, 74], [72, 72]) }, { kind: 'cliff', shape: path(10, [30, 66], [36, 92], [48, 106]) },
  ],
  spawns: {
    start: { x: 113, z: 109, facing: -2.36 },
    icehold: { x: 36, z: 31.6, facing: 0.8 },
  },
  lamps: [
    { id: 'camp', name: 'The Whalers’ Camp', x: 95.6, z: 85.6 },
    { id: 'mouth', name: 'Mouth of the Icehold', x: 43, z: 29 },
  ],
  exits: [
    { id: 'toGullrock', x: 120, z: 116, r: 1.9, to: 'gullrock', spawn: 'reach', label: 'Gullrock, by ferry' },
    { id: 'toIcehold', x: 30.4, z: 26.4, r: 1.6, to: 'icehold', spawn: 'start', label: 'The Icehold' },
  ],
  enemies: [
    { type: 'rimecrab', x: 103, z: 100 },
    { type: 'whaleman', x: 85, z: 84 }, { type: 'icehound', x: 84, z: 92 },
    { type: 'icehound', x: 100, z: 73 }, { type: 'icehound', x: 103, z: 69 },
    { type: 'rimecrab', x: 105, z: 55 }, { type: 'wight', x: 111, z: 50 },
    { type: 'whaleman', x: 72, z: 84 }, { type: 'whaleman', x: 55, z: 84 }, { type: 'rimecrab', x: 51, z: 91 }, { type: 'icehound', x: 48, z: 84 },
    { type: 'rimecrab', x: 80, z: 70 }, { type: 'whaleman', x: 66, z: 50 }, { type: 'icehound', x: 73, z: 52 }, { type: 'icehound', x: 67, z: 58 },
    { type: 'whaleman', x: 55, z: 44 }, { type: 'wight', x: 34, z: 38 }, { type: 'icehound', x: 38, z: 24 },
    // Brannagh's three champions
    { type: 'wight', x: 49, z: 73, quest: 'wager' }, { type: 'wight', x: 52.4, z: 68.6, quest: 'wager' }, { type: 'wight', x: 48.4, z: 77, quest: 'wager' },
  ],
  keys: [{ id: 'aslakKnife', name: 'Aslak’s knife', x: 50.6, z: 82.6, quest: 'brother' }],
  chests: [
    { id: 'bones', x: 114.6, z: 49.6, rot: -0.8, big: true, loot: [{ t: 'mat', id: 'whalebone', n: 5 }, { t: 'rune', id: 'frost3' }, { t: 'gold', n: 160 }] },
    { id: 'ship', x: 47.4, z: 91.4, rot: 2.4, big: true, loot: [{ t: 'mat', id: 'rimeiron', n: 4 }, { t: 'mat', id: 'ashsteel', n: 3 }, { t: 'gold', n: 170 }] },
    { id: 'field', x: 75.6, z: 48, rot: -0.7, loot: [{ t: 'mat', id: 'rimeiron', n: 2 }, { t: 'item', id: 'sharpeye', n: 1 }] },
  ],
  notes: [
    { id: 'camp', x: 87, z: 94, title: 'Tally nailed to a tent pole', text: 'First month. Eleven whales.\nSecond month. Six.\nThird month. One, and she let us.\n\nYrsa says there is a bigger one under the ice, and that it sings. She has not slept. She sits by the hole with the line in her hand.\n\nFourth month. We are all sitting by the hole.' },
    { id: 'ship', x: 57.4, z: 92.6, title: 'Letter, never sent', text: 'Dear Ketil,\n\nIf you are reading this then you were right to go home, and I will never hear the end of it.\n\nThe ice closed on the ship in one night. It did not break her. It only holds her, like a hand. Some nights I put my ear to the hull and I hear a choir.\n\nKeep the dog.\n\nBrother' },
  ],
  triggers: [
    { id: 'land', area: disc(106, 104, 4), once: true, toast: 'The snow is full of footprints. All of them go in, and none of them come back.' },
    { id: 'bones', area: disc(106, 62, 4), once: true, toast: 'Ribs, taller than a house. Nobody hunted these. They came here by themselves.' },
    { id: 'mouth', area: disc(47, 40, 4), once: true, toast: 'A rope as thick as your arm runs into the cave. It is pulled tight.' },
  ],
  props: [
    { type: 'jetty', x: 120.4, z: 116.4, rot: 0.8 }, { type: 'jetty', x: 123.4, z: 119.4, rot: 0.8 }, { type: 'rowboat', x: 112, z: 116.6, rot: 0.4 }, { type: 'signpost', x: 111, z: 105.4, rot: 0.7 }, { type: 'lantern', x: 117.6, z: 107.4 },
    { type: 'tent', x: 84, z: 95.6, rot: 0.9 }, { type: 'tent', x: 86.4, z: 80, rot: 0.2 }, { type: 'brazier', x: 90, z: 88.6, s: 0.8 }, { type: 'barrels', x: 81.6, z: 88.6 }, { type: 'crates', x: 93.4, z: 80.4, rot: 0.3 }, { type: 'nets', x: 80.8, z: 92.4, rot: 1.2 },
    { type: 'whaleskull', x: 107.4, z: 47.6, rot: 0.5 }, { type: 'whalerib', x: 111.6, z: 55, rot: 0.6, s: 1.3 }, { type: 'whalerib', x: 113, z: 57.4, rot: 0.6, s: 1.2 }, { type: 'whalerib', x: 102.4, z: 57.4, rot: -0.7, s: 1.1 }, { type: 'whalerib', x: 103.6, z: 50.6, rot: 0.2 },
    { type: 'hull', x: 52, z: 79.8, rot: 0.15, s: 1.1 }, { type: 'mast', x: 46.4, z: 86.4, rot: 0.6 }, { type: 'barrel', x: 59.4, z: 82.4 }, { type: 'crates', x: 53, z: 94, rot: 0.2 }, { type: 'lantern', x: 59.4, z: 89.6 },
    { type: 'iceshard', x: 62, z: 50, s: 1.4 }, { type: 'iceshard', x: 70, z: 46.4, s: 1.6 }, { type: 'iceshard', x: 77.4, z: 57, s: 1.3 }, { type: 'iceshard', x: 64.6, z: 62.4, s: 1.2 }, { type: 'standing', x: 69, z: 54, rot: 0.6 },
    { type: 'iceshard', x: 28, z: 30.4, s: 1.9 }, { type: 'iceshard', x: 34.6, z: 23.4, s: 1.8 }, { type: 'iceshard', x: 26.6, z: 25, s: 2.4 }, { type: 'iceshard', x: 30.6, z: 21.6, s: 2.4 }, { type: 'torch', x: 34.6, z: 27.4 }, { type: 'torch', x: 31.4, z: 31 }, { type: 'barrels', x: 41.6, z: 39.4 },
  ],
  scatter: [
    { type: 'iceshard', density: 1.6, sdf: [-9, -1.8], scale: [0.7, 1.8] },
    { type: 'boulder', density: 0.9, sdf: [-7, -2.4], scale: [0.6, 1.2] },
    { type: 'rock', density: 1, sdf: [-4, 6], scale: [0.6, 1.1] },
    { type: 'snowpine', density: 6, sdf: [-14, -2.6], scale: [0.7, 1.2], edge: 'cliff', spacing: 1.6 },
    { type: 'snowdrift', density: 7, sdf: [-0.6, 1.3] },
    { type: 'bones', density: 0.35, sdf: [1, 12] },
    { type: 'pebble', density: 2.4, sdf: [-0.6, 12] },
  ],
};
