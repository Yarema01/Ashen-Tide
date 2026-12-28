import type { LevelDef } from '../types';
import { ALONG_X, ALONG_Z, BLANK, disc, path, rect } from './kit';

export const VAEL: LevelDef = {
  ...BLANK,
  id: 'vael', name: 'Vael, the Sunken City', subtitle: 'They were singing when the sea came', kind: 'dungeon', theme: 'sunken', region: 3,
  size: [146, 128], seed: 151, rough: 0.1, music: 'vael',
  walk: [
    // The foot of the stair, and the square
    rect(128, 106, 15, 13), path(2.8, [128, 106], [98, 106]), disc(98, 104, 12.5),
    // West: the choir school, with its three bells
    path(2.6, [98, 106], [64, 106]), rect(62, 106, 17, 15),
    // North: the court of the guard
    path(2.6, [98, 104], [98, 68]), disc(98, 66, 11.5),
    // East of it: the armoury of the palace
    path(2.4, [98, 66], [126, 66]), rect(127, 66, 12, 12),
    // West of it: the sea garden
    path(2.6, [98, 66], [64, 70]), disc(62, 70, 11.5),
    // North: the robing room, and the queen's own hall
    path(2.6, [62, 70], [62, 38]), rect(62, 34, 15, 12), path(3, [62, 34], [38, 34]), disc(26, 34, 16),
  ],
  edge: 'wall',
  // Here the floor ends over the dark instead of at a wall
  edges: [{ kind: 'void', shape: disc(98, 104, 16) }, { kind: 'void', shape: disc(26, 34, 21) }],
  spawns: {
    start: { x: 129, z: 106, facing: -1.57 },
    boss: { x: 52.6, z: 34, facing: -1.57 },
  },
  lamps: [
    { id: 'stair', name: 'The Drowned Stair', x: 124, z: 101.8 },
    { id: 'robing', name: 'The Robing Room', x: 65, z: 29.8 },
  ],
  exits: [
    { id: 'out', x: 133.4, z: 109.6, r: 1.6, to: 'gullrock', spawn: 'vael', label: 'Up to Gullrock' },
    { id: 'home', x: 14.4, z: 27, r: 1.6, to: 'gullrock', spawn: 'vael', label: 'Up through the light', requires: 'ilvane', blocked: 'Light comes down from the surface here. The singing keeps it out of reach.' },
  ],
  doors: [
    { id: 'court', x: 98, z: 87, rot: ALONG_Z, w: 5.8, look: 'iron', lock: { by: 'flag', flag: 'vaelBells' } },
    { id: 'courtS', x: 98, z: 78.8, rot: ALONG_Z, w: 5.8, look: 'iron', lock: { by: 'encounter' } },
    { id: 'courtE', x: 110.8, z: 66, rot: ALONG_X, w: 5.6, look: 'iron', lock: { by: 'encounter' } },
    { id: 'courtW', x: 85, z: 67.5, rot: ALONG_X, w: 5.8, look: 'iron', lock: { by: 'encounter' } },
    { id: 'armoury', x: 117, z: 66, rot: ALONG_X, w: 5.4, look: 'wood', lock: { by: 'key', key: 'vaelKey' } },
    { id: 'robing', x: 62, z: 54, rot: ALONG_Z, w: 5.8, look: 'roots', lock: { by: 'flag', flag: 'vaelGarden' } },
    { id: 'hall', x: 47.4, z: 34, rot: ALONG_X, w: 6.6, look: 'fog', lock: { by: 'boss' } },
  ],
  keys: [
    { id: 'vaelKey', name: 'Key of the Palace Guard', x: 56.4, z: 78 },
    { id: 'songSchool', name: 'Song tablet', x: 55.6, z: 108.4, quest: 'songs' },
    { id: 'songGarden', name: 'Song tablet', x: 66.6, z: 77.6, quest: 'songs' },
    { id: 'songArmoury', name: 'Song tablet', x: 125.4, z: 69.6, quest: 'songs' },
  ],
  puzzles: [
    {
      t: 'sequence', id: 'bells', flag: 'vaelBells', order: ['vWave', 'vAnchor', 'vMoon'],
      bells: [
        { id: 'vMoon', x: 57.4, z: 101.6, glyph: 'moon' },
        { id: 'vWave', x: 63, z: 111, glyph: 'wave' },
        { id: 'vAnchor', x: 67.6, z: 101.6, glyph: 'anchor' },
      ],
    },
    {
      t: 'pods', id: 'garden', flag: 'vaelGarden',
      pods: [
        { id: 'g0', x: 62, z: 63.6, lit: false, links: ['g1', 'g3'] },
        { id: 'g1', x: 68, z: 70, lit: true, links: ['g0', 'g2'] },
        { id: 'g2', x: 62, z: 76, lit: true, links: ['g1', 'g3'] },
        { id: 'g3', x: 56, z: 70, lit: true, links: ['g2', 'g0'] },
      ],
    },
  ],
  encounters: [
    {
      id: 'court', area: disc(98, 66, 9.2), doors: ['courtS', 'courtE', 'courtW'],
      waves: [
        [{ type: 'choirguard', x: 93, z: 61 }, { type: 'choirguard', x: 103, z: 61 }, { type: 'acolyte', x: 98, z: 58 }],
        [{ type: 'jelly', x: 91, z: 66 }, { type: 'jelly', x: 105, z: 66 }, { type: 'choirguard', x: 98, z: 59 }],
        [{ type: 'templar', x: 98, z: 59.6 }, { type: 'acolyte', x: 105, z: 60 }],
      ],
    },
  ],
  traps: [
    { type: 'flame', x: 80, z: 106, w: 2.2, h: 5.4, period: 3, on: 1.1, offset: 0, dmg: 36 },
    { type: 'flame', x: 75.4, z: 106, w: 2.2, h: 5.4, period: 3, on: 1.1, offset: 1.5, dmg: 36 },
    { type: 'spikes', x: 80, z: 68.1, w: 2.2, h: 5.6, period: 2.4, on: 0.8, offset: 0, dmg: 40 },
    { type: 'spikes', x: 76.6, z: 68.5, w: 2.2, h: 5.6, period: 2.4, on: 0.8, offset: 1.2, dmg: 40 },
    { type: 'flame', x: 62, z: 46.4, w: 5.6, h: 2.2, period: 2.8, on: 1, offset: 0, dmg: 36 },
  ],
  enemies: [
    { type: 'choirguard', x: 101, z: 100 }, { type: 'acolyte', x: 94, z: 98 }, { type: 'jelly', x: 95, z: 109 },
    { type: 'acolyte', x: 58, z: 107 }, { type: 'choirguard', x: 65, z: 106 }, { type: 'jelly', x: 57, z: 111 },
    { type: 'jelly', x: 66, z: 64 }, { type: 'jelly', x: 57, z: 65 }, { type: 'acolyte', x: 60, z: 73 },
    { type: 'templar', x: 128, z: 65 },
  ],
  chests: [
    { id: 'square', x: 104.6, z: 111, rot: -2.4, loot: [{ t: 'gold', n: 180 }, { t: 'mat', id: 'blackpearl', n: 2 }] },
    { id: 'school', x: 68.4, z: 111.4, rot: -2.4, loot: [{ t: 'mat', id: 'blackpearl', n: 2 }, { t: 'item', id: 'fury', n: 2 }] },
    { id: 'armoury', x: 131, z: 62, rot: -0.8, big: true, loot: [{ t: 'armor', id: 'choirplate' }, { t: 'mat', id: 'ashsteel', n: 4 }] },
    { id: 'garden', x: 70, z: 76, rot: -2.2, requires: 'vaelGarden', loot: [{ t: 'rune', id: 'poison3' }, { t: 'mat', id: 'blackpearl', n: 3 }] },
    { id: 'hall', x: 26, z: 21, rot: 0, big: true, requires: 'ilvane', loot: [{ t: 'gold', n: 420 }, { t: 'rune', id: 'fire3' }, { t: 'mat', id: 'blackpearl', n: 4 }] },
  ],
  notes: [
    { id: 'lesson', x: 55.6, z: 105, title: 'First lesson, on the school wall', text: 'Children, how did Vael begin?\n\nThe WAVE brought us here.\nThe ANCHOR let us stay.\nThe MOON came last, to listen.\n\nRing it so, and the guard will know you are one of ours.' },
    { id: 'square', x: 106.8, z: 99, title: 'Order of the day', text: 'The wall will not hold past evening. The Queen has been told.\n\nThe Queen says that nobody in Vael will die afraid. All citizens to the hall. Bring the children. Bring the old song, the long one.\n\nWe are not to stop until she does.' },
    { id: 'robing', x: 57.4, z: 37.6, title: 'Pinned inside a robe', text: 'I have worked out how long we have been singing. I did it by counting breaths, and then I noticed I was not taking any.\n\nI have not told the others. I came in a bar late today, on purpose. She looked at me, and I saw that she knows as well.\n\nShe has always known. She is so tired.' },
  ],
  triggers: [
    { id: 'square', area: disc(106, 105, 3.4), once: true, toast: 'There is air here, and light, and far away a great many people singing one note.' },
    { id: 'school', area: disc(69.6, 106, 2.6), once: true, toast: 'Three bells, hung low enough for children to reach.' },
    { id: 'garden', area: disc(72, 69, 2.6), once: true, toast: 'The flowers here open and close together. Touch one, and its neighbours answer.' },
    { id: 'hall', area: disc(54, 34, 2.6), once: true, toast: 'The note is coming from behind the fog. It has not stopped once.' },
  ],
  boss: { type: 'ilvane', x: 21, z: 34, arena: disc(26, 34, 16), doors: ['hall'], flag: 'ilvane' },
  props: [
    { type: 'column', x: 122.6, z: 110.6 }, { type: 'column', x: 133.4, z: 101.6 }, { type: 'coral', x: 130, z: 100.8 }, { type: 'coral', x: 122, z: 106.4, s: 0.8 },
    { type: 'statue', x: 98, z: 104, rot: 0.8 }, { type: 'column', x: 89.4, z: 97.6 }, { type: 'column', x: 106.4, z: 95.4 }, { type: 'column', x: 90, z: 111.6 }, { type: 'lampstand', x: 94, z: 94.4 }, { type: 'lampstand', x: 102.4, z: 114.4 }, { type: 'coral', x: 88, z: 101.6 }, { type: 'coral', x: 109, z: 109.6 },
    { type: 'bookshelf', x: 60, z: 99.4 }, { type: 'songpipe', x: 64, z: 99.4 }, { type: 'coral', x: 55, z: 99.8 }, { type: 'table', x: 60, z: 104.6, rot: 0.2 }, { type: 'candles', x: 69.2, z: 99.8 }, { type: 'lampstand', x: 54.4, z: 112.4 },
    { type: 'column', x: 90.4, z: 59 }, { type: 'column', x: 105.6, z: 59 }, { type: 'column', x: 105.6, z: 73 }, { type: 'column', x: 90.4, z: 73 }, { type: 'banner', x: 95.6, z: 55.6, rot: 0 }, { type: 'banner', x: 100.4, z: 55.6, rot: 0 }, { type: 'lampstand', x: 98, z: 55.8 }, { type: 'coral', x: 88.4, z: 63 },
    { type: 'lampstand', x: 122.4, z: 61.4 }, { type: 'crates', x: 131, z: 70.4, rot: 0.2 }, { type: 'banner', x: 127, z: 60.8, rot: 0 }, { type: 'rubble', x: 122.8, z: 71 },
    { type: 'coral', x: 53.6, z: 64.4, s: 1.3 }, { type: 'coral', x: 70.6, z: 64, s: 1.2 }, { type: 'coral', x: 53, z: 76, s: 1.2 }, { type: 'coral', x: 63.4, z: 80, s: 1.3 }, { type: 'mushroomBig', x: 57.4, z: 60.6, s: 0.8 }, { type: 'mushroomBig', x: 71.8, z: 73, s: 0.8 }, { type: 'brokenLens', x: 62, z: 70, s: 0.6 },
    { type: 'column', x: 56.2, z: 29.8, s: 0.9 }, { type: 'songpipe', x: 61, z: 29, rot: 0 }, { type: 'lampstand', x: 68, z: 38.4 }, { type: 'candles', x: 63, z: 38.8 }, { type: 'table', x: 66.6, z: 34, rot: 1.57 },
    { type: 'songpipe', x: 22, z: 19, rot: 0.2, s: 1.3 }, { type: 'songpipe', x: 30.4, z: 19.1, rot: -0.2, s: 1.3 }, { type: 'column', x: 13.4, z: 41.6 }, { type: 'column', x: 38, z: 43 }, { type: 'column', x: 37.6, z: 25 }, { type: 'lampstand', x: 12, z: 34 }, { type: 'lampstand', x: 20, z: 47.4 }, { type: 'lampstand', x: 32.4, z: 47.4 }, { type: 'coral', x: 26, z: 48.4 },
  ],
  scatter: [
    { type: 'kelp', density: 4, sdf: [0.2, 2] },
    { type: 'seaweed', density: 2.4, sdf: [0.2, 6] },
    { type: 'shell', density: 4, sdf: [0.2, 9] },
    { type: 'pebble', density: 4, sdf: [0.2, 9] },
    { type: 'rubble', density: 0.3, sdf: [0.9, 1.6], scale: [0.5, 0.8] },
  ],
};
