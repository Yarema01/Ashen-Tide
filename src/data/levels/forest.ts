import type { LevelDef } from '../types';
import { BLANK, disc, path } from './kit';

export const FOREST: LevelDef = {
  ...BLANK,
  id: 'forest', name: 'Whisper Forest', subtitle: 'The trees repeat what they hear', kind: 'outdoor', theme: 'forest', region: 2,
  size: [136, 132], seed: 73, rough: 1.7, music: 'forest',
  walk: [
    // From the gate of Saltmere to the first clearing
    disc(118, 116, 7.5), path(4, [118, 116], [106, 108], [98, 98]), disc(92, 92, 9.5),
    // A hidden glade where the Pale Huntress waits
    path(2.2, [98, 89], [107, 83], [114, 77]), disc(119, 72, 11),
    // West: the hunters' camp
    path(3.6, [92, 92], [78, 98], [66, 104]), disc(58, 107, 8.5),
    // The ring of stones
    path(4.2, [92, 92], [86, 78], [78, 66]), disc(74, 62, 9.5),
    // East: the pond, and a way round to the north
    path(3.8, [74, 62], [90, 56], [102, 50]), disc(108, 47, 10), path(3.4, [108, 47], [106, 32], [94, 24]), disc(88, 22, 7.5), path(3.4, [88, 22], [74, 26], [60, 34]),
    // The old brute's hall
    path(4, [74, 62], [62, 52], [52, 42]), disc(48, 38, 10),
    // North: the mouth of the hollow
    path(3.8, [48, 38], [36, 28], [28, 22]), disc(23, 19, 8.5),
    // The road to the lighthouse
    path(3.6, [48, 38], [38, 52], [28, 62], [20, 69]), disc(20, 69, 7.5),
  ],
  solid: [disc(110, 48, 4.4)],
  edge: 'woods',
  edges: [{ kind: 'sea', shape: disc(110, 48, 5) }, { kind: 'cliff', shape: disc(14, 8, 12) }, { kind: 'cliff', shape: path(8, [0, 0], [30, 2]) }],
  spawns: {
    start: { x: 116, z: 113, facing: -2.3 },
    hollow: { x: 25, z: 23, facing: 0.8 },
    lighthouse: { x: 24, z: 66, facing: 2.2 },
  },
  boss: { type: 'huntress', x: 121, z: 70, arena: disc(119, 72, 10.5), doors: [], flag: 'huntress', reward: { t: 'weapon', id: 'palespear' } },
  lamps: [
    { id: 'stones', name: 'Whispering Stones', x: 71, z: 65 },
    { id: 'mouth', name: 'Mouth of the Hollow', x: 28.4, z: 17 },
  ],
  exits: [
    { id: 'toVillage', x: 122.4, z: 120, r: 2.2, to: 'village', spawn: 'forest', label: 'Saltmere' },
    { id: 'toHollow', x: 17.6, z: 14.2, r: 2.1, to: 'hollow', spawn: 'start', label: 'Root Hollow' },
    { id: 'toLighthouse', x: 15.2, z: 73.6, r: 2, to: 'lighthouse', spawn: 'start', label: 'The Dark Lighthouse', requires: 'mother', blocked: 'The road is lost under thorns.' },
  ],
  doors: [
    { id: 'thorns', x: 36.4, z: 53.6, rot: -0.785, w: 8.4, look: 'roots', lock: { by: 'flag', flag: 'mother' } },
  ],
  enemies: [
    { type: 'wolf', x: 104, z: 103 },
    { type: 'wolf', x: 90, z: 88 }, { type: 'wolf', x: 87, z: 95 },
    { type: 'thornling', x: 76, z: 98 }, { type: 'thornling', x: 73, z: 102 },
    { type: 'archer', x: 55, z: 103 }, { type: 'archer', x: 62, z: 111 }, { type: 'wolf', x: 58, z: 109 },
    { type: 'archer', x: 83, z: 72 }, { type: 'thornling', x: 86, z: 77 },
    { type: 'thornling', x: 92, z: 54 }, { type: 'wolf', x: 101, z: 53 }, { type: 'thornling', x: 112, z: 40 }, { type: 'archer', x: 106, z: 40 },
    { type: 'wolf', x: 95, z: 25 }, { type: 'wolf', x: 89, z: 19 }, { type: 'archer', x: 85, z: 26 },
    { type: 'thornling', x: 71, z: 27 }, { type: 'thornling', x: 67, z: 31 },
    { type: 'wolf', x: 61, z: 51 },
    { type: 'brute', x: 45, z: 36 }, { type: 'archer', x: 53, z: 32 },
    { type: 'wolf', x: 36, z: 28 }, { type: 'thornling', x: 31, z: 25 },
    // Bram and the Tully sisters
    { type: 'archer', x: 83.8, z: 21, quest: 'hunters' }, { type: 'archer', x: 91.5, z: 24, quest: 'hunters' }, { type: 'archer', x: 87.5, z: 26.4, quest: 'hunters' },
  ],
  keys: [
    { id: 'biscuit', name: 'Biscuit the gull', x: 55, z: 111.6, quest: 'biscuit' },
    { id: 'moonCapPond', name: 'Moon Cap', x: 101.5, z: 47.5, quest: 'caps' },
    { id: 'moonCapHall', name: 'Moon Cap', x: 43.4, z: 40, quest: 'caps' },
    { id: 'moonCapMouth', name: 'Moon Cap', x: 20, z: 23, quest: 'caps' },
  ],
  chests: [
    { id: 'camp', x: 53, z: 111, rot: 2.4, big: true, loot: [{ t: 'weapon', id: 'greatsword' }, { t: 'mat', id: 'rootsilver', n: 2 }] },
    { id: 'pond', x: 115.4, z: 42.4, rot: -0.8, loot: [{ t: 'flask' }, { t: 'gold', n: 70 }] },
    { id: 'high', x: 84, z: 18, rot: 0.8, loot: [{ t: 'rune', id: 'poison1' }, { t: 'mat', id: 'rootsilver', n: 3 }] },
    { id: 'hall', x: 42, z: 44, rot: 2.4, big: true, loot: [{ t: 'mat', id: 'rootsilver', n: 4 }, { t: 'mat', id: 'thornwood', n: 3 }, { t: 'gold', n: 90 }] },
    { id: 'road', x: 19, z: 63.6, rot: 0.6, loot: [{ t: 'rune', id: 'fire2' }, { t: 'mat', id: 'ashsteel', n: 2 }, { t: 'gold', n: 120 }] },
  ],
  notes: [
    { id: 'halden2', x: 61, z: 101.6, title: 'Pinned to a hunter’s tent', text: 'Two days in the wood. It repeats me. I say a name and an hour later the leaves say it back in a voice I nearly know.\n\nI have started saying only things I do not mind hearing again. It is a good discipline. I recommend it.\n\nThe tower is close. I can see where the light should be.\n\nH. M.' },
    { id: 'stones', x: 79, z: 58, title: 'Carved into a standing stone', text: 'WE PLANTED HER TO DRINK THE SALT.\nSHE DRANK IT.\nWE PLANTED HER TO DRINK THE STORM.\nSHE DRANK IT.\n\nWHEN THE LAMP WENT OUT SHE WAS STILL THIRSTY.' },
    { id: 'hunter', x: 90, z: 26.6, title: 'A hunter’s last page', text: 'The archers used to be ours. Bram, and the Tully sisters. They sat down under the big oak to rest, that is all. They only sat down to rest.' },
  ],
  triggers: [
    { id: 'glade', area: disc(105, 84, 3), once: true, toast: 'The wood has gone silent. Something up this path is very strong.' },
    { id: 'gate', area: disc(112, 112, 6), once: true, toast: 'The wind says your name, in your own voice.' },
    { id: 'brute', area: disc(54, 44, 5), once: true, toast: 'That is not a tree.' },
    { id: 'thorns', area: disc(39, 50, 4), once: true, toast: 'Thorns as thick as masts, grown across the lighthouse road. They are breathing.' },
    { id: 'mouth', area: disc(25, 21, 6), once: true, toast: 'Warm air rises from under the roots.' },
  ],
  props: [
    { type: 'torch', x: 113.6, z: 119.8 }, { type: 'torch', x: 121.6, z: 112 }, { type: 'signpost', x: 112.6, z: 110, rot: 0.7 }, { type: 'fence', x: 109, z: 114, rot: 0.7 },
    { type: 'torch', x: 102, z: 83 }, { type: 'bones', x: 122, z: 67 }, { type: 'standing', x: 126, z: 73, rot: -1.6 },
    { type: 'stump', x: 96.4, z: 88 }, { type: 'oak', x: 92.6, z: 91, rot: 0.6, s: 1.15 }, { type: 'mushrooms', x: 90.8, z: 92.8 }, { type: 'mushrooms', x: 94.6, z: 90 },
    { type: 'tent', x: 57.6, z: 100.8, rot: 0.3 }, { type: 'tent', x: 64.4, z: 107.6, rot: -0.9 }, { type: 'lantern', x: 58.4, z: 105 }, { type: 'crates', x: 51.4, z: 105, rot: 0.9 }, { type: 'barrel', x: 53, z: 107 }, { type: 'fence', x: 60, z: 114.2, rot: 0.1 },
    { type: 'standing', x: 74, z: 54.2, rot: 0 }, { type: 'standing', x: 80.6, z: 57, rot: -0.8 }, { type: 'standing', x: 82, z: 64.4, rot: -1.7 }, { type: 'standing', x: 72, z: 71.2, rot: 2.9 }, { type: 'standing', x: 66.8, z: 67.6, rot: 2.4 }, { type: 'standing', x: 66.6, z: 58.6, rot: 0.9 },
    { type: 'mushroomBig', x: 102.6, z: 44 }, { type: 'mushroomBig', x: 116, z: 53, s: 0.8 }, { type: 'mushroomBig', x: 104, z: 54.6, s: 0.7 }, { type: 'stump', x: 113, z: 39.6 },
    { type: 'oak', x: 87, z: 22.6, s: 1.1 }, { type: 'stump', x: 91.6, z: 20.4 }, { type: 'bones', x: 84.6, z: 23.6 },
    { type: 'rootArch', x: 59, z: 49, rot: -0.8, s: 1.25 }, { type: 'mushroomBig', x: 40.4, z: 32.6 }, { type: 'mushroomBig', x: 56.4, z: 37.6, s: 0.75 }, { type: 'bones', x: 49, z: 41 }, { type: 'ribs', x: 44, z: 32, rot: 0.4 }, { type: 'stump', x: 52.6, z: 44.4 },
    { type: 'rootArch', x: 19.4, z: 16, rot: 0.85, s: 1.25 }, { type: 'mushroomBig', x: 15.4, z: 19.8, s: 0.9 }, { type: 'mushroomBig', x: 24, z: 11.8, s: 0.8 }, { type: 'thorns', x: 29.6, z: 23.4 },
    { type: 'thorns', x: 33.4, z: 51.6, s: 1.3 }, { type: 'thorns', x: 39.8, z: 56.2, s: 1.3 },
    { type: 'pillar', x: 14.8, z: 66, rot: 0.8, s: 0.9 }, { type: 'pillar', x: 22.4, z: 75.2, rot: 0.8, s: 0.9 }, { type: 'torch', x: 25.6, z: 73 },
  ],
  scatter: [
    { type: 'oak', density: 3.4, sdf: [-15, -2.4], scale: [0.85, 1.35], edge: 'woods', spacing: 2.6 },
    { type: 'pine', density: 7, sdf: [-16, -1.8], scale: [0.75, 1.35], edge: 'woods', spacing: 1.5 },
    { type: 'bush', density: 9, sdf: [-7, -0.6], edge: 'woods' },
    { type: 'fern', density: 13, sdf: [-6, 0.7], scale: [0.7, 1.15] },
    { type: 'mushrooms', density: 2.2, sdf: [-2, 1.4] },
    { type: 'deadtree', density: 0.8, sdf: [-6, -1.6], edge: 'woods' },
    { type: 'boulder', density: 0.7, sdf: [-8, -2.6], scale: [0.6, 1], edge: 'woods' },
    { type: 'pebble', density: 3, sdf: [0, 10] },
    { type: 'leaves', density: 14, sdf: [0.4, 12] },
    { type: 'grass', density: 40, sdf: [-3, 3.2] },
  ],
};
