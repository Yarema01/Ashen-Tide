import type { LevelDef } from '../types';
import { ALONG_X, BLANK, disc, path, rect } from './kit';

export const HOLLOW: LevelDef = {
  ...BLANK,
  id: 'hollow', name: 'Root Hollow', subtitle: 'Something large is drinking', kind: 'dungeon', theme: 'hollow', region: 2,
  size: [138, 104], seed: 29, rough: 0.55, music: 'hollow',
  walk: [
    // Mouth, then the spore room
    disc(120, 84, 7), path(2.5, [120, 84], [98, 80]), disc(97, 79, 8.8),
    // West: the needle passage and the archers' gallery with the key
    path(2.4, [97, 79], [72, 80]), disc(71, 80, 8.4),
    // North: the sleeping lights
    path(2.4, [97, 79], [97, 53]), disc(97, 52, 9),
    // East: a locked store
    path(2.3, [97, 52], [120, 52]), disc(120, 52, 6.6),
    // The feeding hall, sealed while it feeds
    path(2.4, [97, 52], [70, 47]), disc(69, 47, 10),
    // A burial nook
    path(2.4, [69, 47], [46, 60]), disc(45, 61, 6.6),
    // Lamp room and the heart
    path(2.5, [69, 47], [63, 25]), disc(62, 24, 7.2), path(2.8, [62, 24], [40, 26]), disc(29, 28, 14),
  ],
  edge: 'wall',
  spawns: {
    start: { x: 121, z: 82, facing: -1.6 },
    boss: { x: 48.6, z: 25, facing: -1.57 },
  },
  lamps: [
    { id: 'mouth', name: 'Under the Roots', x: 116.4, z: 80 },
    { id: 'gallery', name: 'Heartwood Gallery', x: 63.4, z: 19.4 },
  ],
  exits: [
    { id: 'out', x: 125, z: 87, r: 1.6, to: 'forest', spawn: 'hollow', label: 'Whisper Forest' },
    { id: 'home', x: 18.6, z: 21.4, r: 1.7, to: 'forest', spawn: 'hollow', label: 'Up through the roots', requires: 'mother', blocked: 'The roots are knotted shut.' },
  ],
  doors: [
    { id: 'store', x: 109.6, z: 52, rot: ALONG_X, w: 5, look: 'wood', lock: { by: 'key', key: 'hollowKey' } },
    { id: 'deep', x: 84.4, z: 49.7, rot: ALONG_X, w: 5.4, look: 'roots', lock: { by: 'flag', flag: 'hollowPods' } },
    { id: 'hallE', x: 80.6, z: 49, rot: ALONG_X, w: 5.4, look: 'roots', lock: { by: 'encounter' } },
    { id: 'hallN', x: 65.9, z: 35.6, rot: 0.266, w: 5.4, look: 'roots', lock: { by: 'encounter' } },
    { id: 'hallW', x: 58.2, z: 53.1, rot: 2.085, w: 5.6, look: 'roots', lock: { by: 'encounter' } },
    { id: 'heart', x: 47, z: 25.4, rot: ALONG_X, w: 6, look: 'fog', lock: { by: 'boss' } },
  ],
  keys: [{ id: 'hollowKey', name: 'Heartroot Key', x: 66, z: 84.6 }],
  puzzles: [
    {
      t: 'pods', id: 'pods', flag: 'hollowPods',
      pods: [
        { id: 'p0', x: 97, z: 45.6, lit: false, links: ['p4', 'p1'] },
        { id: 'p1', x: 102.8, z: 49.6, lit: true, links: ['p0', 'p2'] },
        { id: 'p2', x: 100.8, z: 56.8, lit: false, links: ['p1', 'p3'] },
        { id: 'p3', x: 93.2, z: 56.8, lit: false, links: ['p2', 'p4'] },
        { id: 'p4', x: 91.2, z: 49.6, lit: false, links: ['p3', 'p0'] },
      ],
    },
  ],
  encounters: [
    {
      id: 'hall', area: disc(69, 47, 8.4), doors: ['hallE', 'hallN', 'hallW'],
      waves: [
        [{ type: 'thornling', x: 64, z: 42 }, { type: 'thornling', x: 74, z: 41 }, { type: 'thornling', x: 63, z: 50 }, { type: 'thornling', x: 72, z: 54 }],
        [{ type: 'brute', x: 66, z: 42 }, { type: 'archer', x: 63, z: 53 }, { type: 'archer', x: 75, z: 53 }],
      ],
    },
  ],
  traps: [
    { type: 'spikes', x: 86, z: 79.4, w: 2.2, h: 5, period: 2.8, on: 0.9, offset: 0, dmg: 26 },
    { type: 'spikes', x: 82, z: 79.6, w: 2.2, h: 5, period: 2.8, on: 0.9, offset: 1.4, dmg: 26 },
    { type: 'spikes', x: 97, z: 69, w: 5, h: 2.2, period: 3, on: 0.9, offset: 0.4, dmg: 26 },
    { type: 'spikes', x: 97, z: 64.6, w: 5, h: 2.2, period: 3, on: 0.9, offset: 1.9, dmg: 26 },
    { type: 'spikes', x: 54, z: 55.4, w: 2.2, h: 6, rot: 0.5, period: 2.4, on: 0.8, offset: 0, dmg: 26 },
  ],
  enemies: [
    { type: 'thornling', x: 94, z: 76 }, { type: 'thornling', x: 100, z: 75 }, { type: 'thornling', x: 95, z: 83.6 },
    { type: 'archer', x: 67, z: 76 }, { type: 'archer', x: 70, z: 85 }, { type: 'wolf', x: 72, z: 80 },
    { type: 'thornling', x: 103.6, z: 45.6 }, { type: 'thornling', x: 91, z: 45 },
    { type: 'brute', x: 119, z: 52 },
    { type: 'wolf', x: 45, z: 58 }, { type: 'wolf', x: 43, z: 63 },
  ],
  chests: [
    { id: 'spores', x: 101.4, z: 84.4, rot: -2.4, loot: [{ t: 'gold', n: 60 }, { t: 'mat', id: 'thornwood', n: 2 }] },
    { id: 'store', x: 124, z: 49, rot: -0.9, big: true, loot: [{ t: 'rune', id: 'poison2' }, { t: 'mat', id: 'rootsilver', n: 5 }, { t: 'flask' }] },
    { id: 'burial', x: 41, z: 58, rot: 1.2, loot: [{ t: 'armor', id: 'ashencloak' }, { t: 'mat', id: 'fang', n: 3 }] },
    { id: 'pods', x: 90, z: 55.4, rot: 1.9, requires: 'hollowPods', loot: [{ t: 'mat', id: 'rootsilver', n: 3 }, { t: 'item', id: 'bitterroot', n: 2 }] },
    { id: 'heart', x: 29, z: 17.6, rot: 0, big: true, requires: 'mother', loot: [{ t: 'gold', n: 220 }, { t: 'rune', id: 'lightning2' }, { t: 'mat', id: 'ashsteel', n: 4 }] },
  ],
  notes: [
    { id: 'pods', x: 93, z: 60.6, title: 'Scratched into bark', text: 'Touch one light and its neighbors turn over in their sleep.\n\nWake all five at once and the big root lifts, to listen.' },
    { id: 'halden3', x: 47.6, z: 64.4, title: 'A grave marker, neatly cut', text: 'Here is a man whose name I could not learn. He had a sword like mine and he was older than me when he died.\n\nI took his cloak off and folded it. It is a good cloak. It will be here if anyone needs it.\n\nI did not wake her. I walked around the edge of the room and she let me go by. I think she was lonely.\n\nH. M.' },
  ],
  triggers: [
    { id: 'needles', area: disc(90, 79, 2.6), once: true, toast: 'The floor is full of small round holes.' },
    { id: 'pods', area: disc(97, 58, 5), once: true, toast: 'Five pods. When one is touched, its neighbors stir.' },
    { id: 'heart', area: disc(57, 24, 3), once: true, toast: 'A slow heartbeat, coming up through the floor.' },
  ],
  boss: { type: 'mother', x: 25, z: 25, arena: disc(29, 28, 14), doors: ['heart'], flag: 'mother' },
  props: [
    { type: 'rootArch', x: 113, z: 82.7, rot: 1.45 }, { type: 'mushroomBig', x: 124.6, z: 80.4, s: 0.9 }, { type: 'mushrooms', x: 117, z: 88 }, { type: 'mushroomBig', x: 115.6, z: 88.6, s: 0.6 },
    { type: 'mushroomBig', x: 92, z: 73.6 }, { type: 'mushroomBig', x: 103.6, z: 79, s: 0.75 }, { type: 'bones', x: 98, z: 84 }, { type: 'thorns', x: 90.6, z: 84 },
    { type: 'mushroomBig', x: 74.6, z: 73.6, s: 0.8 }, { type: 'mushroomBig', x: 64.6, z: 80.6, s: 0.9 }, { type: 'thorns', x: 76.6, z: 85 }, { type: 'ribs', x: 71, z: 82, rot: 1.2 },
    { type: 'rootArch', x: 97, z: 61.6, rot: 0 }, { type: 'mushrooms', x: 97, z: 51 }, { type: 'mushrooms', x: 104.6, z: 56 },
    { type: 'mushroomBig', x: 122, z: 57, s: 0.8 }, { type: 'crates', x: 117.6, z: 47.6, rot: 0.3 }, { type: 'barrels', x: 125.6, z: 53.6 },
    { type: 'mushroomBig', x: 61.8, z: 45.6 }, { type: 'mushroomBig', x: 76.4, z: 45 }, { type: 'mushroomBig', x: 70, z: 38.6, s: 0.8 }, { type: 'bones', x: 68, z: 49 }, { type: 'bones', x: 73, z: 50 },
    { type: 'standing', x: 41.4, z: 64.4, rot: 0.8, s: 0.7 }, { type: 'standing', x: 49.6, z: 58, rot: -0.6, s: 0.6 }, { type: 'mushroomBig', x: 46, z: 55.6, s: 0.7 }, { type: 'candles', x: 48.4, z: 65.6 },
    { type: 'mushroomBig', x: 57, z: 19.4 }, { type: 'mushroomBig', x: 67.6, z: 27.4, s: 0.8 }, { type: 'rootArch', x: 52.6, z: 25, rot: 1.5, s: 1.1 },
    { type: 'mushroomBig', x: 21, z: 38.4 }, { type: 'mushroomBig', x: 38, z: 38, s: 0.9 }, { type: 'mushroomBig', x: 39.4, z: 18.6 }, { type: 'mushroomBig', x: 17, z: 30, s: 0.8 }, { type: 'bones', x: 32, z: 36 }, { type: 'ribs', x: 36.6, z: 32, rot: 0.6 },
  ],
  scatter: [
    { type: 'mushrooms', density: 7, sdf: [0.2, 1.8] },
    { type: 'fern', density: 5, sdf: [0.2, 1.4], scale: [0.6, 1] },
    { type: 'bones', density: 0.7, sdf: [0.8, 4], zone: rect(60, 50, 120, 90) },
    { type: 'pebble', density: 5, sdf: [0.2, 8] },
  ],
};
