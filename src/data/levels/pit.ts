import type { LevelDef } from '../types';
import { BLANK, disc, FRONT } from './kit';

const around = (n: number, r: number, type: string, from = 0, s = 1): LevelDef['props'] =>
  Array.from({ length: n }, (_, i) => {
    const a = from + (i / n) * Math.PI * 2;
    return { type, x: 30 + Math.sin(a) * r, z: 30 + Math.cos(a) * r, rot: a, s };
  });

/** Brannagh's fighting pit. What happens in it is decided by `sim/trial.ts`; the middle must stay free. */
export const PIT: LevelDef = {
  ...BLANK,
  id: 'pit', name: 'Brannagh’s Pit', subtitle: 'Clean sand, fair purses', kind: 'arena', theme: 'shore', region: 3,
  size: [60, 60], seed: 163, rough: 0.5, music: 'icehold',
  walk: [disc(30, 30, 16.5)],
  edge: 'cliff',
  spawns: { start: { x: 36, z: 36, facing: FRONT + Math.PI } },
  exits: [{ id: 'out', x: 40.6, z: 40.6, r: 1.4, to: 'gullrock', spawn: 'pit', label: 'Leave the pit' }],
  props: [
    ...around(24, 17.1, 'fence').filter((p) => Math.hypot(p.x - 41.6, p.z - 41.6) > 3),
    ...around(6, 15.6, 'torch', 0.35),
    { type: 'banner', x: 18.6, z: 18.6, rot: FRONT }, { type: 'barrels', x: 17.6, z: 38.4 }, { type: 'crates', x: 39.4, z: 18.4, rot: 0.6 },
  ],
  scatter: [
    { type: 'pebble', density: 5, sdf: [0, 14] },
    { type: 'bones', density: 0.3, sdf: [0.8, 4] },
    { type: 'rock', density: 3, sdf: [-7, -1.8], scale: [0.7, 1.6] },
    { type: 'bush', density: 3, sdf: [-9, -2] },
    { type: 'grass', density: 14, sdf: [-9, -1.4] },
  ],
};
