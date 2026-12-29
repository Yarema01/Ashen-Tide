import * as THREE from 'three';
import { hash2, noise2 } from '../core/math';
import type { LevelStatic, PlacedProp } from '../sim/level';
import { Builder, keepGeometry } from './geo';
import { sceneryMaterial } from './materials';
import { IRON, ROCK, SOLID, TALL, WOOD, WOOD_DARK, WOOD_PALE, type PropLight, type PropModel } from './prop';
import { PLACE_PROPS } from './props-places';
import { groundHeight } from './terrain';

export const PROPS: Record<string, PropModel> = {
  // ---------------------------------------------------------------- ground cover
  grass: {
    variants: 3, mat: { wind: true }, shadow: false,
    build(b, v) {
      for (let i = 0; i < 14; i++) {
        const a = i * 2.4 + v;
        const r = 0.03 + hash2(i, v, 2) * 0.22;
        const h = 0.2 + hash2(i, v, 4) * 0.34;
        const lean = 0.2 + r * 1.6;
        b.cone(0.028, h, 3, { color: [0x9bb35c, 0xb0b466, 0x86ab62][v], at: [Math.cos(a) * r, h * 0.45, Math.sin(a) * r], rot: [Math.sin(a) * lean, 0, -Math.cos(a) * lean], shade: 0.4, sway: 0.7, tex: 'none' });
      }
    },
  },
  tuft: {
    variants: 3, mat: { wind: true }, shadow: false,
    build(b, v) {
      for (let i = 0; i < 8; i++) {
        const a = i * 2.4 + v;
        const r = 0.02 + hash2(i, v, 12) * 0.16;
        const h = 0.14 + hash2(i, v, 14) * 0.2;
        b.cone(0.024, h, 3, { color: [0x93a958, 0xa6a95e, 0x7fa35e][v], at: [Math.cos(a) * r, h * 0.45, Math.sin(a) * r], rot: [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5], shade: 0.4, sway: 0.5, tex: 'none' });
      }
    },
  },
  flower: {
    variants: 3, mat: { wind: true }, shadow: false,
    build(b, v) {
      for (let i = 0; i < 3; i++) {
        const a = i * 2.2 + v;
        const x = Math.cos(a) * 0.12;
        const z = Math.sin(a) * 0.12;
        const h = 0.2 + hash2(i, v, 15) * 0.14;
        b.cone(0.018, h, 3, { color: 0x7f9a52, at: [x, h / 2, z], sway: 0.4, tex: 'none' });
        b.ico(0.05, 0, { color: [0xf2ead0, 0xf0c25a, 0xc9a0e0][v], at: [x, h + 0.01, z], scale: [1, 0.55, 1], sway: 0.4, tex: 'none' });
      }
    },
  },
  pebble: {
    variants: 3, shadow: false,
    build(b, v) {
      for (let i = 0; i < 3; i++) b.lump(0.07 + 0.07 * hash2(i, v), 0, 0.25, i + v * 5, { color: 0x8b8a80, at: [(hash2(i, v, 1) - 0.5) * 0.7, 0.03, (hash2(i, v, 3) - 0.5) * 0.7], scale: [1, 0.55, 1] });
    },
  },
  shell: {
    variants: 2, shadow: false,
    build(b, v) {
      if (v === 0) b.cone(0.1, 0.05, 7, { color: 0xe7d3c1, at: [0, 0.03, 0], rot: [0.4, 0, 0] });
      else for (let i = 0; i < 5; i++) b.cone(0.045, 0.2, 3, { color: 0xc8704e, at: [Math.sin(i * 1.257) * 0.09, 0.02, Math.cos(i * 1.257) * 0.09], rot: [Math.PI / 2, 0, -i * 1.257], scale: [1, 1, 0.5] });
    },
  },
  seaweed: {
    variants: 2, shadow: false,
    build(b, v) {
      for (let i = 0; i < 7; i++) b.box(0.05, 0.02, 0.5 + hash2(i, v) * 0.4, { color: [0x3c5a3e, 0x4d5c33][v], at: [(hash2(i, 1, v) - 0.5) * 0.5, 0.02 + i * 0.004, (hash2(i, 2, v) - 0.5) * 0.3], rot: [0, hash2(i, 3, v) * 3, 0] });
    },
  },
  bones: {
    variants: 2, shadow: false,
    build(b, v) {
      const c = 0xd9d2bd;
      b.ico(0.13, 0, { color: c, at: [0, 0.1, 0.35], scale: [0.85, 0.9, 1.1] });
      for (let i = 0; i < 4; i++) b.torus(0.15 - i * 0.015, 0.018, 6, { color: c, at: [0, 0.03, 0.08 - i * 0.11], rot: [v * 0.2, 0, 0] }, Math.PI);
      b.box(0.04, 0.04, 0.55, { color: c, at: [0, 0.04, -0.1] });
      b.box(0.04, 0.03, 0.4, { color: c, at: [0.3, 0.03, -0.2], rot: [0, 0.8, 0] });
    },
  },

  // ---------------------------------------------------------------- rocks and trees
  rock: {
    variants: 4, mat: SOLID,
    build(b, v) {
      b.lump(0.8, 1, 0.16, v + 1, { color: ROCK, at: [0, 0.28, 0], scale: [1, 0.75, 0.9], rot: [0, v, 0.1], shade: 0.4 });
      if (v % 2) b.lump(0.4, 0, 0.2, v + 9, { color: 0x7e8482, at: [0.6, 0.12, 0.3], shade: 0.4 });
    },
  },
  boulder: {
    variants: 3, mat: SOLID,
    build(b, v) {
      b.lump(1.6, 1, 0.15, v + 20, { color: ROCK, at: [0, 0.9, 0], scale: [1, 1.05, 0.95], shade: 0.45 });
      b.lump(0.8, 0, 0.18, v + 30, { color: 0x7b827d, at: [1, 0.4, 0.7], shade: 0.4 });
    },
  },
  pine: {
    variants: 3, mat: TALL,
    build(b, v) {
      const h = 5.2 + v * 0.7;
      b.cyl(0.11, 0.27, h * 0.62, 6, { color: 0x5b4532, at: [0, h * 0.31, 0], shade: 0.4 });
      for (let i = 0; i < 7; i++) {
        const k = i / 7;
        b.cone(1.6 * (1 - k * 0.75), 1.35 - k * 0.45, 9, {
          color: [0x37584a, 0x3f6350, 0x2f5047][v], at: [0, h * 0.33 + i * h * 0.1, 0], rot: [0.07 * (i % 2 ? 1 : -1), i * 0.7 + v, 0.05], shade: 0.6, jitter: 0.18, sway: 0.25 + k,
        });
      }
    },
  },
  deadtree: {
    variants: 3, mat: SOLID,
    build(b, v) {
      const c = 0x6a6057;
      b.cyl(0.13, 0.3, 2.6, 6, { color: c, at: [0, 1.3, 0], rot: [0.05, 0, 0.08], shade: 0.4 });
      for (let i = 0; i < 4; i++) {
        const a = i * 1.7 + v * 1.1;
        b.cyl(0.03, 0.1, 1.5 - i * 0.15, 5, { color: c, at: [Math.sin(a) * 0.5 - 0.15, 2.2 + i * 0.35, Math.cos(a) * 0.5], rot: [Math.cos(a) * 0.9, 0, -Math.sin(a) * 0.9] });
      }
    },
  },
  bush: {
    variants: 3, mat: { wind: true },
    build(b, v) {
      const leaf = [0x5c7b48, 0x698249, 0x4e734e][v];
      for (let i = 0; i < 3; i++) b.lump(0.4 - i * 0.06, 1, 0.16, v * 3 + i, { color: leaf, at: [(i - 1) * 0.36, 0.25, (i % 2) * 0.24], shade: 0.55, jitter: 0.14, sway: 0.3 });
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4 + v;
        b.lump(0.15, 0, 0.3, i + v * 7, { color: [0x77975a, 0x849a55, 0x66905f][v], at: [Math.cos(a) * 0.42, 0.34 + hash2(i, v, 6) * 0.22, Math.sin(a) * 0.3], shade: 0.35, jitter: 0.18, sway: 0.4 });
      }
    },
  },
  driftwood: {
    variants: 3,
    build(b, v) {
      b.cyl(0.09, 0.15, 2 + v * 0.4, 6, { color: 0xa79a86, at: [0, 0.13, 0], rot: [Math.PI / 2, 0, 0.1] });
      b.cyl(0.03, 0.07, 0.8, 5, { color: 0xb5a994, at: [0.2, 0.3, 0.2], rot: [0.6, 0, -0.8] });
      if (v > 0) b.cyl(0.03, 0.06, 0.6, 5, { color: 0xb5a994, at: [-0.15, 0.26, -0.4], rot: [-0.7, 0, 0.7] });
    },
  },

  // ---------------------------------------------------------------- man-made
  crate: {
    mat: SOLID,
    build(b) {
      crate(b, 0, 0, 0, 1, 0);
    },
  },
  crates: {
    variants: 2, mat: SOLID,
    build(b, v) {
      crate(b, -0.5, 0, 0, 1, 0.1);
      crate(b, 0.55, 0, 0.15, 0.9, -0.2);
      if (v) crate(b, -0.1, 0.98, 0.05, 0.75, 0.5);
      else b.cyl(0.33, 0.33, 0.2, 8, { color: 0x9d8a63, at: [-0.4, 1.1, 0] });
    },
  },
  barrel: { mat: SOLID, build: (b) => barrel(b, 0, 0, 0, false) },
  barrels: {
    mat: SOLID,
    build(b) {
      barrel(b, -0.42, 0, 0.1, false);
      barrel(b, 0.45, 0, -0.2, false);
      barrel(b, 0.1, 0.4, 0.75, true);
    },
  },
  mast: {
    mat: SOLID,
    build(b) {
      b.cyl(0.2, 0.34, 6.4, 8, { color: WOOD, at: [0, 3.2, 0], shade: 0.4 });
      b.cyl(0.08, 0.1, 4.2, 6, { color: WOOD_DARK, at: [0, 4.9, 0], rot: [0, 0.3, Math.PI / 2 - 0.12] });
      b.box(2.9, 2, 0.04, { color: 0x9aa39a, at: [0.2, 3.9, 0.12], rot: [0.12, 0.3, -0.12], shade: 0.35 });
      b.torus(0.4, 0.05, 8, { color: 0x9b8258, at: [0, 0.8, 0], rot: [Math.PI / 2, 0, 0] });
    },
  },
  post: {
    mat: SOLID,
    build(b) {
      b.cyl(0.62, 0.7, 4.2, 9, { color: 0x6d4e33, at: [0, 2.1, 0], shade: 0.4 });
      b.cyl(0.95, 1.05, 0.3, 9, { color: WOOD_DARK, at: [0, 0.15, 0] });
      for (const y of [0.9, 2.3, 3.5]) b.cyl(0.73, 0.73, 0.14, 9, { color: IRON, at: [0, y, 0] });
      b.torus(0.78, 0.07, 9, { color: 0xa88f60, at: [0, 1.4, 0], rot: [Math.PI / 2, 0, 0] });
      b.torus(0.78, 0.07, 9, { color: 0xa88f60, at: [0, 1.54, 0], rot: [Math.PI / 2 + 0.06, 0, 0] });
    },
  },
  hull: {
    mat: SOLID,
    build(b) {
      for (let i = 0; i < 7; i++) {
        const x = -3.3 + i * 1.1;
        const h = 2.5 - Math.abs(i - 2) * 0.24;
        b.torus(1.55, 0.13, 9, { color: WOOD_DARK, at: [x, 0.35, 0], rot: [0, Math.PI / 2, 0], scale: [1, h / 1.7, 1] }, Math.PI);
      }
      for (let r = 0; r < 5; r++) {
        const a = 0.25 + r * 0.33;
        const len = 7.2 - (r % 3) * 1.4;
        b.box(len, 0.36, 0.09, { color: r % 2 ? WOOD : 0x6a4f36, at: [(r % 2 ? 0.3 : -0.4) - r * 0.1, 0.35 + Math.sin(a) * 2.1, -Math.cos(a) * 1.6], rot: [-(Math.PI / 2 - a) * 0.8 + 0.5, 0, 0.015 * (r - 2)] });
      }
      for (let r = 0; r < 2; r++) b.box(3.4 - r, 0.36, 0.09, { color: WOOD, at: [-1.5, 0.5 + r * 0.5, 1.6 - r * 0.12], rot: [-0.2, 0, 0.03] });
      b.cyl(0.14, 0.2, 2.6, 6, { color: WOOD_DARK, at: [4, 1.2, 0], rot: [0, 0, -0.9] });
    },
  },
  rowboat: {
    mat: SOLID,
    build(b) {
      b.box(1.1, 0.12, 2.9, { color: WOOD, at: [0, 0.12, 0], taper: [1.1, 1] });
      for (const sd of [-1, 1]) {
        b.box(0.09, 0.55, 2.9, { color: 0x4f7277, at: [0.62 * sd, 0.38, 0], rot: [0, 0, -0.28 * sd] });
        b.box(0.08, 0.5, 1, { color: 0x4f7277, at: [0.34 * sd, 0.4, 1.75], rot: [0, -0.62 * sd, 0] });
      }
      b.box(1.2, 0.5, 0.09, { color: 0x4f7277, at: [0, 0.38, -1.45] });
      b.box(1.25, 0.07, 0.3, { color: WOOD_PALE, at: [0, 0.5, 0.35] });
      b.box(1.25, 0.07, 0.3, { color: WOOD_PALE, at: [0, 0.5, -0.7] });
      b.box(0.07, 0.05, 2.4, { color: WOOD_PALE, at: [0.3, 0.62, 0], rot: [0.1, 0.3, 0] });
    },
  },
  cannon: {
    mat: SOLID,
    build(b) {
      b.box(0.8, 0.35, 1.3, { color: WOOD_DARK, at: [0, 0.35, -0.15] });
      for (const [x, z] of [[-0.45, 0.3], [0.45, 0.3], [-0.45, -0.6], [0.45, -0.6]]) b.cyl(0.2, 0.2, 0.1, 8, { color: WOOD, at: [x, 0.2, z], rot: [0, 0, Math.PI / 2] });
      b.cyl(0.17, 0.25, 1.8, 8, { color: IRON, at: [0, 0.68, 0.2], rot: [Math.PI / 2 - 0.08, 0, 0] });
    },
  },
  ribs: {
    mat: SOLID,
    build(b) {
      b.torus(1.8, 0.14, 9, { color: WOOD_DARK, at: [0, 0, 0], scale: [1, 1.5, 1] }, Math.PI * 0.62);
    },
  },
  pillar: {
    mat: SOLID,
    build(b) {
      b.box(1.9, 0.4, 1.9, { color: 0x6f736e, at: [0, 0.2, 0], shade: 0.35 });
      b.box(1.45, 2.8, 1.45, { color: 0x858981, at: [0, 1.7, 0], taper: [0.88, 0.88], shade: 0.35 });
      b.box(1.7, 0.35, 1.7, { color: 0x74786f, at: [0, 3.2, 0] });
    },
  },
  torch: {
    light: { color: 0xff9a4a, intensity: 16, range: 11, y: 1.9, flicker: 0.25 }, emit: 'flame',
    build(b) {
      b.cyl(0.05, 0.06, 1.6, 5, { color: WOOD_DARK, at: [0, 0.8, 0] });
      b.cyl(0.13, 0.07, 0.2, 6, { color: IRON, at: [0, 1.62, 0] });
      b.ico(0.1, 0, { color: 0xffb060, at: [0, 1.78, 0], glow: 3.2 });
    },
  },
  lantern: {
    light: { color: 0xffc070, intensity: 13, range: 10, y: 1.8, flicker: 0.08 },
    build(b) {
      b.cyl(0.05, 0.07, 2.1, 5, { color: WOOD_DARK, at: [0, 1.05, 0] });
      b.box(0.5, 0.06, 0.06, { color: WOOD_DARK, at: [0.2, 2.05, 0] });
      b.box(0.2, 0.05, 0.2, { color: IRON, at: [0.4, 1.95, 0] });
      b.box(0.15, 0.22, 0.15, { color: 0xffcf86, at: [0.4, 1.8, 0], glow: 2.8 });
      b.box(0.2, 0.05, 0.2, { color: IRON, at: [0.4, 1.66, 0] });
    },
  },
  fence: {
    mat: SOLID,
    build(b) {
      for (const x of [-1, 0, 1]) b.box(0.12, 1 + (x === 0 ? 0.12 : 0), 0.12, { color: WOOD, at: [x, 0.5, 0], rot: [0, 0, x * 0.05] });
      b.box(2.1, 0.12, 0.06, { color: WOOD_PALE, at: [0, 0.75, 0.06], rot: [0, 0, 0.03] });
      b.box(2.1, 0.12, 0.06, { color: WOOD_PALE, at: [0, 0.42, 0.06], rot: [0, 0, -0.03] });
    },
  },
};

Object.assign(PROPS, PLACE_PROPS);

function crate(b: Builder, x: number, y: number, z: number, s: number, rot: number): void {
  b.box(0.94 * s, 0.94 * s, 0.94 * s, { color: 0x8b6b47, at: [x, y + 0.48 * s, z], rot: [0, rot, 0], shade: 0.35 });
  for (const h of [0.08, 0.88]) b.box(1.02 * s, 0.13 * s, 1.02 * s, { color: WOOD_DARK, at: [x, y + h * s, z], rot: [0, rot, 0] });
}

function barrel(b: Builder, x: number, y: number, z: number, lying: boolean): void {
  const rot: [number, number, number] = lying ? [Math.PI / 2, 0, 0.3] : [0, x, 0];
  b.cyl(0.36, 0.42, 0.48, 9, { color: 0x86623f, at: [x, y + (lying ? 0 : 0.72), z + (lying ? 0.24 : 0)], rot });
  b.cyl(0.42, 0.36, 0.48, 9, { color: 0x7a5839, at: [x, y + (lying ? 0 : 0.24), z - (lying ? 0.24 : 0)], rot, shade: lying ? 0.1 : 0.4 });
  if (!lying) for (const h of [0.2, 0.76]) b.cyl(0.41, 0.41, 0.06, 9, { color: IRON, at: [x, y + h, z], rot });
}

const geometryCache = new Map<string, THREE.BufferGeometry>();

export function propGeometry(type: string, variant: number): THREE.BufferGeometry {
  const key = `${type}#${variant}`;
  let g = geometryCache.get(key);
  if (!g) {
    const model = PROPS[type];
    if (!model) throw new Error(`Unknown prop: ${type}`);
    const b = new Builder();
    model.build(b, variant);
    g = keepGeometry(b.build());
    geometryCache.set(key, g);
  }
  if (PROPS[type].mat?.wind && !g.getAttribute('sway')) g.setAttribute('sway', new THREE.Float32BufferAttribute(new Float32Array(g.getAttribute('position').count), 1));
  return g;
}

export interface LightSource extends PropLight {
  x: number;
  z: number;
}

const CHUNK = 40;
// ---------------------------------------------------------------- numbers to tune
/** Share of grassy ground that gets an extra tuft, 0..1. */
const MEADOW = 0.5;
/** How often a tuft has a flower, 0..1. */
const FLOWERS = 0.07;
/** Metres between the places a tuft can grow. */
const MEADOW_STEP = 0.9;

/** Loose tufts, thicker in some patches than others. Only for looks: nothing collides with them. */
function meadow(level: LevelStatic): PlacedProp[] {
  const out: PlacedProp[] = [];
  const [w, h] = level.def.size;
  for (let iz = 0; iz * MEADOW_STEP < h; iz++) {
    for (let ix = 0; ix * MEADOW_STEP < w; ix++) {
      const x = (ix + hash2(ix, iz, 41) - 0.5) * MEADOW_STEP;
      const z = (iz + hash2(ix, iz, 42) - 0.5) * MEADOW_STEP;
      if (level.base.sample(x, z) < 0.3) continue;
      const patch = 0.5 + noise2(x * 0.17, z * 0.17, 43);
      if (hash2(ix, iz, 44) > MEADOW * patch * patch) continue;
      const type = hash2(ix, iz, 45) < FLOWERS ? 'flower' : 'tuft';
      out.push({ type, x, z, rot: hash2(ix, iz, 46) * 6.28, s: 0.55 + hash2(ix, iz, 47) * 0.45 } as PlacedProp);
    }
  }
  return out;
}

/** Groups all scenery into instanced meshes, split into chunks so that off-screen parts are skipped. */
export function buildScenery(level: LevelStatic, grassy = false): { group: THREE.Group; lights: LightSource[]; emitters: { kind: 'flame' | 'smoke' | 'motes'; x: number; y: number; z: number }[] } {
  const group = new THREE.Group();
  const lights: LightSource[] = [];
  const emitters: { kind: 'flame' | 'smoke' | 'motes'; x: number; y: number; z: number }[] = [];
  const buckets = new Map<string, PlacedProp[]>();
  for (const p of grassy ? [...level.props, ...meadow(level)] : level.props) {
    const model = PROPS[p.type];
    if (!model) throw new Error(`Unknown prop: ${p.type} in ${level.def.id}`);
    const variant = Math.floor(hash2(Math.round(p.x * 10), Math.round(p.z * 10), 4) * (model.variants ?? 1));
    const key = `${p.type}#${variant}#${Math.floor(p.x / CHUNK)},${Math.floor(p.z / CHUNK)}`;
    const list = buckets.get(key);
    if (list) list.push(p);
    else buckets.set(key, [p]);
    if (model.light) lights.push({ ...model.light, y: model.light.y * p.s, x: p.x, z: p.z });
    if (model.emit) emitters.push({ kind: model.emit, x: p.x, y: (model.light?.y ?? 1.6) * p.s, z: p.z });
  }
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const color = new THREE.Color();
  const outdoor = level.def.kind !== 'dungeon';
  for (const [key, list] of buckets) {
    const [type, variant] = key.split('#');
    const model = PROPS[type];
    const mesh = new THREE.InstancedMesh(propGeometry(type, Number(variant)), sceneryMaterial(model.mat ?? {}), list.length);
    list.forEach((p, i) => {
      const y = outdoor && level.base.sample(p.x, p.z) < 0.4 ? groundHeight(level, p.x, p.z) - 0.05 : 0;
      m.compose(pos.set(p.x, y, p.z), q.setFromAxisAngle(up, p.rot), scale.setScalar(p.s));
      mesh.setMatrixAt(i, m);
      const k = 0.88 + hash2(i, Math.round(p.x * 7), 12) * 0.24;
      mesh.setColorAt(i, color.setRGB(k, k, k * 0.98));
    });
    mesh.castShadow = model.shadow !== false;
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    mesh.matrixAutoUpdate = false;
    mesh.userData.prop = type;
    group.add(mesh);
  }
  return { group, lights, emitters };
}
