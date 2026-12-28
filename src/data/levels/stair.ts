import type { LevelDef } from '../types';
import { ALONG_X, ALONG_Z, BLANK, disc, path, rect } from './kit';

export const STAIR: LevelDef = {
  ...BLANK,
  id: 'stair', name: 'The Endless Stair', subtitle: 'Eleven climbed. None came down.', kind: 'dungeon', theme: 'stair', region: 3,
  size: [148, 122], seed: 41, rough: 0, music: 'stair',
  walk: [
    // Entrance hall and the archive
    rect(126, 98, 15, 13), path(2.5, [126, 98], [98, 98]), rect(98, 98, 16, 15),
    // West: the watch room, behind a needle passage
    path(2.4, [98, 98], [66, 98]), rect(65, 98, 14, 14),
    // North: the mirror hall, behind a flame passage
    path(2.4, [98, 98], [98, 64]), disc(98, 64, 11),
    // East of it: the armory
    path(2.4, [98, 64], [125, 60]), rect(126, 60, 11, 11),
    // West of it: the muster hall
    path(2.5, [98, 64], [66, 62]), disc(66, 62, 11),
    // South: Halden's room
    path(2.4, [66, 62], [48, 82]), rect(45, 85, 11, 11),
    // North: the last landing and the lamp room
    path(2.5, [66, 62], [66, 32]), rect(66, 32, 13, 12), path(3, [66, 32], [40, 32]), disc(31, 32, 15),
  ],
  edge: 'wall',
  spawns: {
    start: { x: 126, z: 98, facing: -1.57 },
    boss: { x: 52.4, z: 32, facing: -1.57 },
  },
  lamps: [
    { id: 'first', name: 'The First Landing', x: 121.6, z: 93.6 },
    { id: 'last', name: 'The Last Landing', x: 68, z: 27.8 },
  ],
  exits: [
    { id: 'out', x: 131.4, z: 102, r: 1.6, to: 'lighthouse', spawn: 'tower', label: 'Foot of the Tower' },
    { id: 'home', x: 19.6, z: 24, r: 1.6, to: 'lighthouse', spawn: 'tower', label: 'Down the outer stair', requires: 'keeper', blocked: 'The outer stair is barred.' },
  ],
  doors: [
    { id: 'armory', x: 111.4, z: 62, rot: 1.717, w: 5, look: 'wood', lock: { by: 'key', key: 'stairKey' } },
    { id: 'muster', x: 84.4, z: 63.2, rot: ALONG_X, w: 5.6, look: 'iron', lock: { by: 'flag', flag: 'stairMirrors' } },
    { id: 'hallE', x: 78.6, z: 62.8, rot: ALONG_X, w: 5.6, look: 'iron', lock: { by: 'encounter' } },
    { id: 'hallS', x: 57.4, z: 71.6, rot: -0.733, w: 5.4, look: 'iron', lock: { by: 'encounter' } },
    { id: 'hallN', x: 66, z: 49.4, rot: ALONG_Z, w: 5.6, look: 'iron', lock: { by: 'encounter' } },
    { id: 'lamp', x: 48.8, z: 32, rot: ALONG_X, w: 6.4, look: 'fog', lock: { by: 'boss' } },
  ],
  keys: [{ id: 'stairKey', name: 'Watchman’s Key', x: 60.6, z: 102.6 }],
  puzzles: [
    {
      t: 'mirrors', id: 'mirrors', flag: 'stairMirrors',
      source: { x: 92, z: 70.4, dir: 4 },
      target: { x: 97.4, z: 69.6 },
      mirrors: [
        { id: 'm0', x: 92, z: 59, dir: 3 },
        { id: 'm1', x: 104, z: 59, dir: 0 },
        { id: 'm2', x: 104, z: 69.6, dir: 6 },
      ],
    },
  ],
  encounters: [
    {
      id: 'muster', area: disc(66, 62, 9), doors: ['hallE', 'hallS', 'hallN'],
      waves: [
        [{ type: 'shade', x: 61, z: 57 }, { type: 'shade', x: 71, z: 56 }, { type: 'wisp', x: 60, z: 67 }],
        [{ type: 'lancer', x: 60, z: 59 }, { type: 'lancer', x: 72, z: 66 }, { type: 'wisp', x: 72, z: 56 }],
        [{ type: 'sentinel', x: 64, z: 56 }, { type: 'wisp', x: 60, z: 68 }],
      ],
    },
  ],
  traps: [
    { type: 'spikes', x: 85, z: 98, w: 2.2, h: 5, period: 2.4, on: 0.8, offset: 0, dmg: 36 },
    { type: 'spikes', x: 81, z: 98, w: 2.2, h: 5, period: 2.4, on: 0.8, offset: 0.8, dmg: 36 },
    { type: 'spikes', x: 77, z: 98, w: 2.2, h: 5, period: 2.4, on: 0.8, offset: 1.6, dmg: 36 },
    { type: 'flame', x: 98, z: 86, w: 5, h: 2.2, period: 3, on: 1.1, offset: 0, dmg: 32 },
    { type: 'flame', x: 98, z: 80.6, w: 5, h: 2.2, period: 3, on: 1.1, offset: 1.5, dmg: 32 },
    { type: 'flame', x: 66, z: 44.6, w: 5.4, h: 2.2, period: 2.8, on: 1, offset: 0.4, dmg: 32 },
  ],
  enemies: [
    { type: 'shade', x: 101, z: 94 }, { type: 'wisp', x: 94, z: 102 }, { type: 'shade', x: 94, z: 95 },
    { type: 'lancer', x: 66, z: 94 }, { type: 'lancer', x: 62, z: 99 }, { type: 'wisp', x: 68, z: 102 },
    { type: 'wisp', x: 100, z: 56 }, { type: 'shade', x: 96, z: 62 },
    { type: 'sentinel', x: 125, z: 60 },
    { type: 'shade', x: 46, z: 82 }, { type: 'lancer', x: 43, z: 87 },
  ],
  chests: [
    { id: 'archive', x: 104, z: 103.6, rot: -2.4, loot: [{ t: 'gold', n: 120 }, { t: 'mat', id: 'lampglass', n: 2 }] },
    { id: 'armory', x: 129.6, z: 57, rot: -0.9, big: true, loot: [{ t: 'armor', id: 'lampguard' }, { t: 'rune', id: 'fire3' }] },
    { id: 'mirrors', x: 105.4, z: 62.6, rot: -1.4, requires: 'stairMirrors', loot: [{ t: 'mat', id: 'ashsteel', n: 4 }, { t: 'item', id: 'fury', n: 1 }] },
    { id: 'halden', x: 41.4, z: 81.6, rot: 0.8, big: true, loot: [{ t: 'rune', id: 'lightning3' }, { t: 'mat', id: 'ashsteel', n: 4 }, { t: 'flask' }] },
  ],
  notes: [
    { id: 'mirrors', x: 93, z: 74.6, title: 'A brass plate', text: 'TO THE KEEPER OF THE WATCH\n\nThe lower light must fall upon the blue glass before the gate is raised. Strike a mirror to turn it.' },
    { id: 'archive', x: 92.4, z: 92.4, title: 'The great ledger, last page', text: 'Year thirty. Lamp steady. Ships, none lost.\nYear thirty. Lamp steady. I could not remember my sister’s name today.\nYear thirty. Lamp steady. Ships, none lost. Whose sister?\n\nYear thirty. I have worked out how many more of us it will need. I did the sum twice.\n\nYear thirty. Lamp out.' },
    { id: 'halden5', x: 48.4, z: 88.6, title: 'On a bed, neatly made', text: 'To the next one.\n\nThey will have told you it is an honor. It is. That is the worst part. Every boat that comes in is a boat you brought in.\n\nBut I have started to hope the next one does not come. And then I look at the water, and I start to hope the next one hurries.\n\nI am not going to be kind when you get here. I am sorry about that in advance.\n\nHalden Marr, Keeper' },
  ],
  triggers: [
    { id: 'archive', area: disc(100, 98, 4), once: true, toast: 'Three hundred years of ledgers. Every page ends: none lost.' },
    { id: 'mirrors', area: disc(98, 73, 3), once: true, toast: 'A beam of light, and three mirrors that are all looking the wrong way.' },
    { id: 'last', area: disc(66, 32, 4), once: true, toast: 'Wind, and the sea, very far down.' },
    { id: 'keeper', area: disc(54, 32, 3), once: true, scene: 'keeperMeet' },
    { id: 'lens', area: disc(31, 32, 3.1), once: false, scene: 'lampChoice', requires: 'keeper' },
  ],
  boss: { type: 'keeper', x: 25, z: 32, arena: disc(31, 32, 15), doors: ['lamp'], flag: 'keeper' },
  props: [
    { type: 'column', x: 121, z: 103 }, { type: 'column', x: 131.8, z: 93.2 }, { type: 'banner', x: 127, z: 92.4, rot: 0 }, { type: 'lampstand', x: 120, z: 98.4 },
    { type: 'bookshelf', x: 93, z: 91.2 }, { type: 'bookshelf', x: 103, z: 91.2 }, { type: 'bookshelf', x: 90.8, z: 102.4, rot: 1.57 }, { type: 'table', x: 100.6, z: 101.6, rot: 0.3 }, { type: 'candles', x: 96, z: 104 }, { type: 'lampstand', x: 104.6, z: 93.4 }, { type: 'rubble', x: 92, z: 104.4 },
    { type: 'column', x: 59.6, z: 92.6 }, { type: 'lampstand', x: 70.4, z: 92.6 }, { type: 'crates', x: 70, z: 103.6, rot: 0.2 }, { type: 'barrels', x: 59.8, z: 96.4 }, { type: 'banner', x: 65, z: 91.6, rot: 0 },
    { type: 'column', x: 89.4, z: 65, s: 0.8 }, { type: 'column', x: 101.6, z: 54.8, s: 0.8 }, { type: 'lampstand', x: 94.6, z: 54.8 }, { type: 'candles', x: 98, z: 64 },
    { type: 'lampstand', x: 121.8, z: 64.4 }, { type: 'banner', x: 126, z: 55, rot: 0 }, { type: 'crates', x: 129.4, z: 64, rot: 0.6 }, { type: 'rubble', x: 122, z: 56 },
    { type: 'column', x: 58.6, z: 55, s: 0.9 }, { type: 'column', x: 73.6, z: 55.4, s: 0.9 }, { type: 'column', x: 74, z: 68.6, s: 0.9 }, { type: 'lampstand', x: 66, z: 70.8 }, { type: 'lampstand', x: 57, z: 61.6 }, { type: 'banner', x: 62.4, z: 52.4, rot: 0.2 }, { type: 'banner', x: 69.8, z: 52.4, rot: -0.2 },
    { type: 'bookshelf', x: 46.4, z: 80.2 }, { type: 'table', x: 41.6, z: 88, rot: 1.4 }, { type: 'candles', x: 48.8, z: 86 },
    { type: 'column', x: 60.8, z: 27.4, s: 0.9 }, { type: 'column', x: 71, z: 36.6, s: 0.9 }, { type: 'lampstand', x: 60.8, z: 36.4 }, { type: 'banner', x: 64, z: 26.6, rot: 0 },
    { type: 'brokenLens', x: 31, z: 32 }, { type: 'column', x: 20.4, z: 40.6 }, { type: 'column', x: 41.6, z: 40.6 }, { type: 'column', x: 41.6, z: 23.4 }, { type: 'column', x: 21.6, z: 21.2, s: 0.95 }, { type: 'rubble', x: 31, z: 44.6 }, { type: 'rubble', x: 18.4, z: 32 }, { type: 'candles', x: 37, z: 19.4 }, { type: 'candles', x: 25.6, z: 44 },
  ],
  scatter: [
    { type: 'pebble', density: 5, sdf: [0.2, 9] },
    { type: 'rubble', density: 0.25, sdf: [0.9, 1.6], scale: [0.5, 0.8] },
    { type: 'bones', density: 0.35, sdf: [0.8, 6] },
  ],
};
