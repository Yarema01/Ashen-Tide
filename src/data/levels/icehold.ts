import type { LevelDef } from '../types';
import { ALONG_X, ALONG_Z, BLANK, disc, path, rect } from './kit';

export const ICEHOLD: LevelDef = {
  ...BLANK,
  id: 'icehold', name: 'The Icehold', subtitle: 'She is still holding the line', kind: 'dungeon', theme: 'icehold', region: 3,
  size: [128, 98], seed: 139, rough: 0.12, music: 'icehold',
  walk: [
    // The mouth, and the hall where the boats were dragged
    rect(112, 80, 15, 13), path(2.5, [112, 80], [84, 80]), rect(84, 80, 17, 15),
    // West: the rope store, behind the falling spikes
    path(2.4, [84, 80], [54, 80]), rect(52, 80, 14, 13),
    // North: the crew's hall, behind the locked door
    path(2.5, [84, 80], [84, 52]), disc(84, 50, 11.5),
    // East of it: the cold larder
    path(2.4, [84, 50], [112, 48]), rect(113, 48, 12, 12),
    // West of it: the last fire, then the hole in the ice
    path(2.5, [84, 50], [56, 48]), rect(55, 48, 13, 12), path(3, [55, 48], [34, 48]), disc(25, 46, 15.5),
  ],
  edge: 'wall',
  spawns: {
    start: { x: 113.6, z: 80, facing: -1.57 },
    boss: { x: 46.6, z: 48, facing: -1.57 },
  },
  lamps: [
    { id: 'mouth', name: 'The Boat Slip', x: 108, z: 75.8 },
    { id: 'last', name: 'The Last Fire', x: 57, z: 43.8 },
  ],
  exits: [
    { id: 'out', x: 117.6, z: 83.4, r: 1.5, to: 'reach', spawn: 'icehold', label: 'The White Reach' },
    { id: 'home', x: 14, z: 39, r: 1.6, to: 'reach', spawn: 'icehold', label: 'Up the slack rope', requires: 'yrsa', blocked: 'A rope goes up through the ice. It is pulled too tight to climb.' },
  ],
  doors: [
    { id: 'crew', x: 84, z: 66.6, rot: ALONG_Z, w: 5.6, look: 'wood', lock: { by: 'key', key: 'iceKey' } },
    { id: 'hallS', x: 84, z: 62.4, rot: ALONG_Z, w: 5.6, look: 'iron', lock: { by: 'encounter' } },
    { id: 'hallE', x: 97, z: 49.1, rot: ALONG_X, w: 5.6, look: 'iron', lock: { by: 'encounter' } },
    { id: 'hallW', x: 71, z: 49.1, rot: ALONG_X, w: 5.6, look: 'iron', lock: { by: 'encounter' } },
    { id: 'hole', x: 42.8, z: 48, rot: ALONG_X, w: 6.6, look: 'fog', lock: { by: 'boss' } },
  ],
  keys: [{ id: 'iceKey', name: 'Bone Key', x: 48.6, z: 83.4 }],
  encounters: [
    {
      id: 'crew', area: disc(84, 50, 9.2), doors: ['hallS', 'hallE', 'hallW'],
      waves: [
        [{ type: 'whaleman', x: 79, z: 45 }, { type: 'whaleman', x: 89, z: 45 }, { type: 'icehound', x: 84, z: 42 }],
        [{ type: 'icehound', x: 77, z: 48 }, { type: 'icehound', x: 91, z: 48 }, { type: 'rimecrab', x: 84, z: 43 }],
        [{ type: 'wight', x: 84, z: 43.6 }, { type: 'whaleman', x: 77, z: 53 }],
      ],
    },
  ],
  traps: [
    { type: 'spikes', x: 72, z: 80, w: 2.2, h: 5, period: 2.6, on: 0.8, offset: 0, dmg: 38 },
    { type: 'spikes', x: 68, z: 80, w: 2.2, h: 5, period: 2.6, on: 0.8, offset: 0.9, dmg: 38 },
    { type: 'spikes', x: 64, z: 80, w: 2.2, h: 5, period: 2.6, on: 0.8, offset: 1.8, dmg: 38 },
    { type: 'spikes', x: 101.6, z: 48.8, w: 2.2, h: 5, period: 2.4, on: 0.8, offset: 0, dmg: 38 },
    { type: 'spikes', x: 105, z: 48.5, w: 2.2, h: 5, period: 2.4, on: 0.8, offset: 1.2, dmg: 38 },
  ],
  enemies: [
    { type: 'whaleman', x: 87, z: 76 }, { type: 'rimecrab', x: 80, z: 83 }, { type: 'icehound', x: 79, z: 76 },
    { type: 'whaleman', x: 53, z: 76.6 }, { type: 'rimecrab', x: 49, z: 79 },
    { type: 'wight', x: 114, z: 47 }, { type: 'icehound', x: 111, z: 51 },
  ],
  chests: [
    { id: 'slip', x: 90.4, z: 85.6, rot: -2.4, loot: [{ t: 'gold', n: 130 }, { t: 'mat', id: 'whalebone', n: 3 }] },
    { id: 'store', x: 54, z: 84.8, rot: 3.1, loot: [{ t: 'mat', id: 'rimeiron', n: 3 }, { t: 'item', id: 'ironskin', n: 1 }] },
    { id: 'larder', x: 117, z: 44, rot: -0.8, big: true, loot: [{ t: 'armor', id: 'rimecoat' }, { t: 'mat', id: 'rimeiron', n: 3 }] },
    { id: 'hole', x: 25, z: 33.4, rot: 0, big: true, requires: 'yrsa', loot: [{ t: 'gold', n: 300 }, { t: 'rune', id: 'lightning3' }, { t: 'flask' }] },
  ],
  notes: [
    { id: 'rope', x: 57, z: 76, title: 'Cut into a coil of rope', text: 'Three hundred fathoms, and still it wants more.\n\nWhat are you fishing for, Yrsa, I said.\n\nIt is not fishing, she said. It stopped being fishing weeks ago. There are people down there. They asked me not to let go.' },
    { id: 'last', x: 51, z: 52, title: 'Beside the last fire', text: 'She sent the rest of us home. We did not go.\n\nWe thought she would tire. Then the cold came up the line, out of the water, and into her hands. She looked so glad. She said now it will not hurt to hold it.\n\nPut wood on this fire if you pass. It is the only one she lets us keep.' },
  ],
  triggers: [
    { id: 'slip', area: disc(98, 80, 3), once: true, toast: 'The boats were pulled in here in a hurry. Every one is packed for the way home.' },
    { id: 'last', area: disc(48, 48, 2.6), once: true, toast: 'The rope hums. On the other side of the fog, somebody hums back.' },
  ],
  boss: { type: 'yrsa', x: 21, z: 45, arena: disc(25, 46, 15.5), doors: ['hole'], flag: 'yrsa' },
  props: [
    { type: 'iceshard', x: 106.6, z: 84.6, s: 1.2 }, { type: 'iceshard', x: 118, z: 75.4, s: 1.3 }, { type: 'torch', x: 113, z: 74.8 }, { type: 'barrel', x: 106.4, z: 81.2 },
    { type: 'rowboat', x: 78.6, z: 86, rot: 1.3 }, { type: 'rowboat', x: 89.7, z: 73.6, rot: 1.57 }, { type: 'crates', x: 85.4, z: 86, rot: 0 }, { type: 'torch', x: 76.8, z: 73.8 }, { type: 'torch', x: 91.4, z: 81.4 }, { type: 'iceshard', x: 77, z: 78, s: 0.9 },
    { type: 'barrels', x: 57, z: 84.4 }, { type: 'crates', x: 47, z: 75.6, rot: 0.1 }, { type: 'torch', x: 50.6, z: 75 }, { type: 'nets', x: 51.4, z: 85.4, rot: 0 }, { type: 'torch', x: 46.6, z: 86 },
    { type: 'iceshard', x: 76, z: 43.6, s: 1.3 }, { type: 'iceshard', x: 92.6, z: 42.8, s: 1.4 }, { type: 'iceshard', x: 92.4, z: 56.4, s: 1.2 }, { type: 'torch', x: 79.6, z: 40.4 }, { type: 'torch', x: 88.4, z: 40.4 }, { type: 'torch', x: 76.4, z: 57 },
    { type: 'whalerib', x: 113, z: 51, rot: 0.2 }, { type: 'barrels', x: 109, z: 44 }, { type: 'torch', x: 113, z: 43 }, { type: 'iceshard', x: 117.6, z: 52.6, s: 1.1 },
    { type: 'brazier', x: 55, z: 49, s: 0.7 }, { type: 'barrel', x: 60, z: 52.6 }, { type: 'iceshard', x: 50.4, z: 43.6, s: 1.1 },
    { type: 'iceshard', x: 14.6, z: 55.4, s: 1.7 }, { type: 'iceshard', x: 34.6, z: 57.4, s: 1.6 }, { type: 'iceshard', x: 35.6, z: 35, s: 1.7 }, { type: 'iceshard', x: 18.4, z: 33.2, s: 1.4 }, { type: 'torch', x: 25, z: 60.4 }, { type: 'torch', x: 10.8, z: 48 }, { type: 'torch', x: 30.4, z: 32.4 }, { type: 'whaleskull', x: 25.6, z: 57, rot: 3 },
  ],
  scatter: [
    { type: 'iceshard', density: 0.5, sdf: [0.7, 1.5], scale: [0.4, 0.7] },
    { type: 'snowdrift', density: 4, sdf: [0.3, 1.3] },
    { type: 'bones', density: 0.5, sdf: [0.8, 6] },
    { type: 'pebble', density: 5, sdf: [0.2, 9] },
  ],
};
