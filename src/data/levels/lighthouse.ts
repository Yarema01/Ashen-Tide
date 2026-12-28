import type { LevelDef } from '../types';
import { BLANK, disc, path } from './kit';

export const LIGHTHOUSE: LevelDef = {
  ...BLANK,
  id: 'lighthouse', name: 'The Dark Lighthouse', subtitle: 'It used to be seen from forty miles out', kind: 'outdoor', theme: 'lighthouse', region: 3,
  size: [134, 134], seed: 101, rough: 1.3, music: 'lighthouse',
  walk: [
    // End of the forest road, then the first length of causeway
    disc(116, 114, 7.5), path(3, [116, 114], [106, 104], [96, 96]),
    // The first watch: a ruined gatehouse
    disc(88, 88, 9.5),
    // West: the drowned chapel
    path(3.2, [88, 88], [76, 96], [66, 104]), disc(59, 109, 8.5),
    // The broken quay
    path(3.2, [88, 88], [82, 76], [75, 66]), disc(71, 60, 9.5),
    // East: the graves of the keepers
    path(3.2, [71, 60], [84, 54], [96, 48]), disc(105, 43, 9.5),
    // The long causeway
    path(2.8, [71, 60], [60, 52], [50, 44], [43, 38]),
    // The court under the tower
    disc(37, 33, 13.5),
  ],
  edge: 'sea',
  edges: [{ kind: 'cliff', shape: disc(14, 12, 20) }, { kind: 'cliff', shape: disc(124, 122, 6) }],
  spawns: {
    start: { x: 114, z: 112, facing: -2.36 },
    tower: { x: 35.6, z: 31.6, facing: 0.8 },
  },
  lamps: [
    { id: 'quay', name: 'The Broken Quay', x: 67.6, z: 62.6 },
    { id: 'court', name: 'Foot of the Tower', x: 44.6, z: 29 },
  ],
  exits: [
    { id: 'toForest', x: 120, z: 118.4, r: 2.1, to: 'forest', spawn: 'lighthouse', label: 'Whisper Forest' },
    { id: 'toStair', x: 31.9, z: 27.9, r: 1.5, to: 'stair', spawn: 'start', label: 'The Endless Stair' },
  ],
  enemies: [
    { type: 'shade', x: 100, z: 101 },
    { type: 'shade', x: 85, z: 85 }, { type: 'wisp', x: 90, z: 82 }, { type: 'shade', x: 82, z: 92 },
    { type: 'lancer', x: 74, z: 98 },
    { type: 'lancer', x: 57, z: 106 }, { type: 'wisp', x: 62, z: 113 }, { type: 'shade', x: 55, z: 111 },
    { type: 'lancer', x: 80, z: 72 },
    { type: 'wisp', x: 86, z: 52 }, { type: 'shade', x: 97, z: 48 },
    { type: 'sentinel', x: 107, z: 41 }, { type: 'wisp', x: 101, z: 38 },
    { type: 'lancer', x: 61, z: 53 }, { type: 'wisp', x: 52, z: 45 },
    { type: 'shade', x: 43, z: 34 }, { type: 'lancer', x: 34, z: 40 }, { type: 'sentinel', x: 40.4, z: 38 }, { type: 'shade', x: 40, z: 25 },
  ],
  keys: [
    { id: 'tobbPipe', name: 'Bitten Pipe', x: 69.6, z: 54.4, quest: 'pipe' },
    { id: 'medalGate', name: 'Medal of Ivo Tarn', x: 86.4, z: 91, quest: 'names' },
    { id: 'medalChapel', name: 'Medal of Margit Soll', x: 58, z: 110.4, quest: 'names' },
    { id: 'medalGraves', name: 'Medal of the Younger Bray', x: 104.8, z: 44, quest: 'names' },
  ],
  chests: [
    { id: 'chapel', x: 54, z: 113, rot: 2.4, big: true, loot: [{ t: 'rune', id: 'frost3' }, { t: 'mat', id: 'ashsteel', n: 3 }, { t: 'gold', n: 140 }] },
    { id: 'graves', x: 111, z: 38.4, rot: -0.8, big: true, loot: [{ t: 'mat', id: 'lampglass', n: 4 }, { t: 'mat', id: 'ashsteel', n: 4 }, { t: 'gold', n: 160 }] },
    { id: 'gate', x: 92.6, z: 81.4, rot: -0.6, loot: [{ t: 'mat', id: 'shadesteel', n: 3 }, { t: 'item', id: 'ironskin', n: 1 }] },
    { id: 'court', x: 29, z: 42, rot: 2.4, loot: [{ t: 'flask' }, { t: 'mat', id: 'ashsteel', n: 2 }] },
  ],
  notes: [
    { id: 'graves', x: 100.4, z: 48.4, title: 'Ten stones in a row', text: 'IVO TARN, eleven years.\nMARGIT SOLL, nineteen years.\nTHE YOUNGER BRAY, two years.\n\nThe list goes on. The last stone has no name. Someone has cut the year on it, and then stopped cutting.' },
    { id: 'halden4', x: 74.4, z: 66, title: 'Folded into a dry place', text: 'I can hear the gears turning up there with nobody at them.\n\nIf I am honest I came for the songs. Everyone knows the songs. Nobody in them ever comes home, and I never noticed until tonight.\n\nI am going up anyway. The boats need it. If you find this, do not think badly of whoever sent you.\n\nH. M.' },
    { id: 'chapel', x: 62.6, z: 105, title: 'Written on the chapel wall', text: 'The light asks for one.\nThe dark asks for all.\n\nUnder it, in charcoal, a different hand:\nHAS ANYBODY ASKED THE DARK?' },
  ],
  triggers: [
    { id: 'causeway', area: disc(104, 102, 3.4), once: true, scene: 'causeway' },
    { id: 'court', area: disc(44, 39, 5), once: true, toast: 'The tower door stands open. No light comes out of it.' },
  ],
  props: [
    { type: 'pillar', x: 110.4, z: 105.6, rot: 0.78, s: 0.9 }, { type: 'pillar', x: 107.6, z: 109.6, rot: 0.78, s: 0.9 }, { type: 'lampstand', x: 110.6, z: 118.6 }, { type: 'signpost', x: 118.6, z: 109, rot: 0.7 }, { type: 'deadtree', x: 121.6, z: 111 },
    { type: 'column', x: 84.4, z: 81, s: 0.9 }, { type: 'column', x: 81.2, z: 86, s: 0.9 }, { type: 'rubble', x: 93.6, z: 92 }, { type: 'rubble', x: 80.6, z: 90.6 }, { type: 'banner', x: 95.6, z: 86, rot: -0.7 }, { type: 'lampstand', x: 88.6, z: 95.4 },
    { type: 'column', x: 63.4, z: 101.8 }, { type: 'column', x: 56, z: 101.4 }, { type: 'column', x: 51.8, z: 106.4 }, { type: 'column', x: 66, z: 109.6 }, { type: 'candles', x: 53.6, z: 110 }, { type: 'candles', x: 57, z: 114.6 }, { type: 'rubble', x: 61.4, z: 115.4 }, { type: 'banner', x: 57.6, z: 100.4, rot: 0.2 },
    { type: 'lampstand', x: 77.6, z: 56.4 }, { type: 'rowboat', x: 73, z: 52.6, rot: 0.9 }, { type: 'crates', x: 63.8, z: 56.6, rot: 0.5 }, { type: 'barrel', x: 65.8, z: 54.6 }, { type: 'nets', x: 79.4, z: 61.4, rot: 1.4 },
    ...[0, 1, 2, 3, 4].flatMap((i) => [{ type: 'standing', x: 99.6 + i * 2.7, z: 37 - (i === 2 ? 1 : 0), rot: 0, s: 0.52 }, { type: 'standing', x: 102 + i * 2.5, z: 49.8 - Math.abs(i - 1.5) * 0.4, rot: 0, s: 0.5 }]),
    { type: 'candles', x: 104.6, z: 38.6 }, { type: 'candles', x: 108, z: 48.4 }, { type: 'deadtree', x: 112.4, z: 46.8 },
    { type: 'lampstand', x: 58, z: 47.6 }, { type: 'lampstand', x: 53.4, z: 49.6 },
    { type: 'tower', x: 27.4, z: 23.4, rot: Math.PI / 4 }, { type: 'lampstand', x: 36.4, z: 27 }, { type: 'lampstand', x: 31, z: 32.4 }, { type: 'banner', x: 38, z: 24.6, rot: 0.7 }, { type: 'banner', x: 28.6, z: 34, rot: 0.7 },
    { type: 'column', x: 45.6, z: 35.6 }, { type: 'column', x: 39.6, z: 43.8 }, { type: 'column', x: 48, z: 28 }, { type: 'column', x: 27.4, z: 38 }, { type: 'rubble', x: 41, z: 21.6 }, { type: 'rubble', x: 32.6, z: 44 }, { type: 'statue', x: 44, z: 23.6, rot: 0.3 },
  ],
  scatter: [
    { type: 'boulder', density: 1.1, sdf: [-7, -2.2], scale: [0.6, 1.2] },
    { type: 'rock', density: 2.2, sdf: [-4, -1], scale: [0.7, 1.4] },
    { type: 'seaweed', density: 1.6, sdf: [-0.8, 0.8] },
    { type: 'deadtree', density: 1, sdf: [-10, -2.4], edge: 'cliff' },
    { type: 'pebble', density: 5, sdf: [-0.6, 12] },
    { type: 'bones', density: 0.2, sdf: [1, 12] },
    { type: 'grass', density: 7, sdf: [0.2, 9] },
  ],
};
