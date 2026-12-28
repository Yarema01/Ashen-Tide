import type { LevelDef } from '../types';
import { ALONG_X, ALONG_Z, BLANK, disc, path, rect } from './kit';

export const GALLEON: LevelDef = {
  ...BLANK,
  id: 'galleon', name: 'The Wrecked Galleon', subtitle: 'Her bells still keep the watch', kind: 'dungeon', theme: 'galleon', region: 1,
  size: [124, 88], seed: 57, rough: 0.15, music: 'galleon',
  walk: [
    // Hold with the breach in the hull
    rect(15, 68, 16, 13), rect(28, 68, 12, 4.4),
    // Cargo deck
    rect(42, 68, 17, 15), rect(42, 56, 4.4, 12),
    // Crew deck, sealed fight
    rect(42, 42, 18, 17),
    // West: spike passage and the captain's old cabin
    rect(28, 42, 12, 4.4), rect(14, 42, 17, 14),
    // East: locked passage and the bell deck
    rect(56, 42, 11, 4.4), rect(70, 42, 18, 17), rect(70, 29, 4.4, 11),
    // North: lamp room and the vault behind the fire
    rect(70, 18, 16, 13), rect(57, 18, 12, 4.4), rect(45, 18, 14, 12),
    // Stern: the captain
    rect(83, 18, 12, 5), disc(100, 24, 13), path(6, [92, 20], [100, 24]),
  ],
  edge: 'wall',
  spawns: {
    start: { x: 11, z: 68, facing: 1.57 },
    boss: { x: 82, z: 18, facing: 1.57 },
  },
  lamps: [
    { id: 'hold', name: 'Broken Hold', x: 14.5, z: 64.6 },
    { id: 'stern', name: 'Stern Gallery', x: 70, z: 14.4 },
  ],
  exits: [
    { id: 'out', x: 8.3, z: 68, r: 1.5, to: 'shore', spawn: 'galleon', label: 'Driftwood Shore' },
    { id: 'home', x: 110.5, z: 27, r: 1.6, to: 'shore', spawn: 'galleon', label: 'Up to the deck', requires: 'captain', blocked: 'The hatch is under water.' },
  ],
  doors: [
    { id: 'crewS', x: 42, z: 53.4, rot: ALONG_Z, w: 4.6, look: 'iron', lock: { by: 'encounter' } },
    { id: 'crewW', x: 31.4, z: 42, rot: ALONG_X, w: 4.6, look: 'iron', lock: { by: 'encounter' } },
    { id: 'crewE', x: 55, z: 42, rot: ALONG_X, w: 4.6, look: 'wood', lock: { by: 'key', key: 'galleonKey' } },
    { id: 'bells', x: 70, z: 31.6, rot: ALONG_Z, w: 4.6, look: 'iron', lock: { by: 'flag', flag: 'galleonBells' } },
    { id: 'stern', x: 82.6, z: 18, rot: ALONG_X, w: 5.2, look: 'fog', lock: { by: 'boss' } },
  ],
  keys: [{ id: 'galleonKey', name: 'Quartermaster’s Key', x: 9, z: 39 }],
  encounters: [
    {
      id: 'crew', area: rect(42, 42, 16, 15), doors: ['crewS', 'crewW'],
      waves: [
        [{ type: 'sailor', x: 37, z: 38 }, { type: 'sailor', x: 47, z: 38 }],
        [{ type: 'sailor', x: 36, z: 45 }, { type: 'harpooner', x: 48, z: 36 }, { type: 'sailor', x: 47, z: 47 }],
      ],
    },
  ],
  puzzles: [
    {
      t: 'sequence', id: 'bells', flag: 'galleonBells', order: ['bMoon', 'bWave', 'bAnchor'],
      bells: [
        { id: 'bAnchor', x: 64.4, z: 37, glyph: 'anchor' },
        { id: 'bMoon', x: 70, z: 47.6, glyph: 'moon' },
        { id: 'bWave', x: 75.8, z: 38, glyph: 'wave' },
      ],
    },
  ],
  traps: [
    { type: 'spikes', x: 24.4, z: 42, w: 2.2, h: 4.4, period: 3, on: 0.9, offset: 0, dmg: 20 },
    { type: 'spikes', x: 28, z: 42, w: 2.2, h: 4.4, period: 3, on: 0.9, offset: 1, dmg: 20 },
    { type: 'flame', x: 54.6, z: 18, w: 2.2, h: 4.4, period: 3.2, on: 1.3, offset: 0, dmg: 16 },
    { type: 'flame', x: 59, z: 18, w: 2.2, h: 4.4, period: 3.2, on: 1.3, offset: 1.6, dmg: 16 },
  ],
  enemies: [
    { type: 'crab', x: 19, z: 71 },
    { type: 'sailor', x: 38, z: 65 },
    { type: 'sailor', x: 45, z: 72 },
    { type: 'harpooner', x: 47, z: 64 },
    { type: 'bosun', x: 13, z: 43 },
    { type: 'sailor', x: 66, z: 40 },
    { type: 'harpooner', x: 75, z: 46 },
    { type: 'bosun', x: 72, z: 36.6 },
    { type: 'crab', x: 44, z: 21 },
    { type: 'crab', x: 42, z: 16 },
    { type: 'sailor', x: 48, z: 21 },
  ],
  chests: [
    { id: 'cargo', x: 48.4, z: 73.4, rot: -2.4, loot: [{ t: 'gold', n: 35 }, { t: 'mat', id: 'tideiron', n: 2 }] },
    { id: 'cabin', x: 8.4, z: 46.6, rot: 1.6, loot: [{ t: 'armor', id: 'wardenmail' }, { t: 'mat', id: 'sailcloth', n: 3 }] },
    { id: 'bell', x: 76.8, z: 48.2, rot: -2.4, loot: [{ t: 'rune', id: 'lightning1' }, { t: 'gold', n: 40 }] },
    { id: 'vault', x: 40.4, z: 14.4, rot: 0.8, big: true, loot: [{ t: 'weapon', id: 'twinblades' }, { t: 'mat', id: 'tideiron', n: 4 }] },
    { id: 'seal', x: 100, z: 14.5, rot: 0, big: true, requires: 'captain', loot: [{ t: 'gold', n: 120 }, { t: 'rune', id: 'frost1' }, { t: 'armor', id: 'anchorplate' }] },
  ],
  notes: [
    { id: 'log', x: 16.5, z: 37.2, title: 'The Captain’s log', text: 'The moon first.\n\nThen the wave, which follows it.\n\nThen the anchor, which holds.\n\nRung in that order the stern door knows its master. Rung in any other order it knows a thief.' },
    { id: 'crewnote', x: 36.4, z: 73, title: 'Scratched under a hammock', text: 'We put ashore for the lamp, twenty of us. The Captain says there was a swordsman on the tide before ours and that he got it lit.\n\nThen why, says I, is it dark again.\n\nNobody had an answer to that.' },
  ],
  triggers: [
    { id: 'spikes', area: rect(33, 42, 3, 4), once: true, toast: 'Holes in the deck. Something moves under the planks.' },
    { id: 'bells', area: rect(63, 42, 4, 8), once: true, toast: 'Three bells, each with a mark. The stern door has no keyhole.' },
    { id: 'fog', area: rect(76, 18, 3, 6), once: true, toast: 'Someone paces on the other side of the fog.' },
  ],
  boss: { type: 'captain', x: 104, z: 27, arena: disc(100, 24, 13), doors: ['stern'], flag: 'captain' },
  props: [
    { type: 'crates', x: 20.4, z: 63.4, rot: 0.1 }, { type: 'barrels', x: 21, z: 72.6 }, { type: 'barrel', x: 10, z: 73 }, { type: 'lantern', x: 9, z: 63.2 }, { type: 'seaweed', x: 12, z: 70 }, { type: 'seaweed', x: 17, z: 66 },
    { type: 'crates', x: 36, z: 62.6, rot: 0 }, { type: 'crates', x: 37, z: 70, rot: 1.57 }, { type: 'crate', x: 42, z: 67, rot: 0.3 }, { type: 'barrels', x: 48.6, z: 68 }, { type: 'barrel', x: 40, z: 73.8 }, { type: 'lantern', x: 34.6, z: 74.2 }, { type: 'lantern', x: 49.4, z: 62 },
    { type: 'post', x: 42, z: 42 }, { type: 'lantern', x: 34.4, z: 34.8 }, { type: 'lantern', x: 49.8, z: 49.4 }, { type: 'barrels', x: 35, z: 48.6 }, { type: 'crate', x: 49.4, z: 35.2 },
    { type: 'table', x: 14, z: 38, rot: 0 }, { type: 'bookshelf', x: 13, z: 35.6, rot: 0 }, { type: 'lantern', x: 20.8, z: 36.6 }, { type: 'barrel', x: 20.6, z: 47.8 }, { type: 'crates', x: 14, z: 47.6, rot: 0 },
    { type: 'cannon', x: 63.2, z: 45.6, rot: -1.57 }, { type: 'cannon', x: 63.2, z: 48.6, rot: -1.57 }, { type: 'lantern', x: 77.8, z: 34.6 }, { type: 'lantern', x: 62.2, z: 34.6 }, { type: 'barrels', x: 77.4, z: 42 },
    { type: 'lantern', x: 63.2, z: 12.8 }, { type: 'lantern', x: 76.8, z: 23.4 }, { type: 'crate', x: 76.4, z: 13 }, { type: 'barrel', x: 64, z: 23.2 },
    { type: 'lantern', x: 51, z: 13 }, { type: 'crates', x: 45, z: 13.2, rot: 0 }, { type: 'barrels', x: 39.6, z: 22.6 },
    { type: 'post', x: 100, z: 24, s: 1.3 }, { type: 'lantern', x: 96, z: 12.6 }, { type: 'lantern', x: 105, z: 13 }, { type: 'lantern', x: 111.2, z: 21 }, { type: 'lantern', x: 93, z: 34 }, { type: 'lantern', x: 105, z: 35.4 }, { type: 'cannon', x: 91, z: 31, rot: -2.3 }, { type: 'cannon', x: 110, z: 32, rot: 2.3 },
  ],
  scatter: [
    { type: 'seaweed', density: 4, sdf: [0.2, 1.6] },
    { type: 'shell', density: 3, sdf: [0.2, 4] },
    { type: 'bones', density: 0.6, sdf: [0.8, 4] },
    { type: 'pebble', density: 3, sdf: [0.2, 6] },
  ],
};
