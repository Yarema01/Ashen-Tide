import { hash2 } from '../core/math';
import type { Builder } from './geo';
import { IRON, ROCK, SOLID, TALL, WOOD, WOOD_DARK, WOOD_PALE, type PropModel } from './prop';

const THATCH = 0x8f7f55;
const PLASTER = 0xb7a98c;
const MARBLE = 0x8b8fa0;
const BRASS = 0xb98d45;

function roof(b: Builder, w: number, d: number, y: number, h: number, color: number): void {
  const slope = Math.hypot(d / 2, h);
  const a = Math.atan2(h, d / 2);
  for (const s of [1, -1]) {
    b.box(w, 0.18, slope + 0.35, { color, at: [0, y + h / 2, (s * d) / 4], rot: [s * a, 0, 0], jitter: 0.1 });
    for (let i = 0; i < 4; i++) b.box(w + 0.08, 0.09, 0.32, { color: 0x746642, at: [0, y + h * (0.14 + i * 0.24) + 0.1, s * (d / 2) * (0.94 - i * 0.24)], rot: [s * a, 0, 0], jitter: 0.12 });
  }
  b.box(w + 0.3, 0.2, 0.3, { color: WOOD_DARK, at: [0, y + h + 0.06, 0] });
}

/** Scenery for the village, the forest and the lighthouse. */
export const PLACE_PROPS: Record<string, PropModel> = {
  // ---------------------------------------------------------------- village
  hut: {
    variants: 2, mat: SOLID, light: { color: 0xffb868, intensity: 9, range: 8, y: 1.6, flicker: 0.05 },
    build(b, v) {
      b.box(5, 0.35, 4.4, { color: ROCK, at: [0, 0.17, 0] });
      b.box(4.6, 2.2, 3.9, { color: v ? PLASTER : 0xa39476, at: [0, 1.4, 0], shade: 0.3 });
      for (const x of [-2.25, 0.9, 2.25]) for (const z of [-1.95, 1.95]) b.box(0.2, 2.3, 0.2, { color: WOOD_DARK, at: [x, 1.4, z] });
      b.box(4.7, 0.18, 4, { color: WOOD_DARK, at: [0, 2.45, 0] });
      b.box(1, 1.7, 0.12, { color: 0x6b4a30, at: [-0.7, 1.2, 1.99] });
      b.box(0.7, 0.7, 0.1, { color: 0xffc476, at: [1.55, 1.6, 1.97], glow: 1.7 });
      b.box(0.1, 0.7, 0.7, { color: 0xffc476, at: [2.33, 1.6, -0.4], glow: 1.7 });
      for (const o of [-0.4, 0.4]) b.box(0.18, 0.8, 0.12, { color: WOOD, at: [1.55 + o * 1.15, 1.6, 2] });
      // Gable ends
      for (const s of [1, -1]) b.box(0.16, 1.5, 3.6, { color: v ? PLASTER : 0xa39476, at: [2.2 * s, 3.1, 0], taper: [1, 0.05] });
      roof(b, 5.6, 5, 2.45, 1.75, THATCH);
      b.box(0.6, 1.4, 0.6, { color: ROCK, at: [-1.6, 4, -0.8] });
    },
  },
  smithy: {
    mat: SOLID, light: { color: 0xff7a30, intensity: 26, range: 12, y: 1.4, flicker: 0.22 }, emit: 'smoke',
    build(b) {
      b.box(6, 0.25, 4.2, { color: ROCK, at: [0, 0.12, 0] });
      for (const x of [-2.8, 2.8]) for (const z of [-1.9, 1.9]) b.box(0.26, 2.7, 0.26, { color: WOOD_DARK, at: [x, 1.5, z] });
      b.box(5.9, 2.5, 0.2, { color: 0x6c6258, at: [0, 1.4, -1.95], shade: 0.4 });
      // Forge
      b.box(1.9, 1.05, 1.5, { color: 0x5f5a58, at: [-1.4, 0.65, -0.9], shade: 0.4 });
      b.box(1.3, 0.16, 0.95, { color: 0xff8a3a, at: [-1.4, 1.2, -0.85], glow: 2.6 });
      b.box(1.5, 1.5, 1.1, { color: 0x4d4846, at: [-1.4, 2.5, -1.2], taper: [0.5, 0.6] });
      b.box(0.65, 2.4, 0.6, { color: 0x5b5552, at: [-1.4, 4.1, -1.3] });
      // Anvil
      b.cyl(0.3, 0.36, 0.5, 7, { color: WOOD_DARK, at: [1.1, 0.5, 0.5] });
      b.box(0.28, 0.16, 0.7, { color: IRON, at: [1.1, 0.86, 0.5] });
      b.cone(0.13, 0.36, 5, { color: IRON, at: [1.1, 0.87, 1], rot: [Math.PI / 2, 0, 0] });
      for (let i = 0; i < 4; i++) b.box(0.05, 0.9, 0.09, { color: 0x9aa5a6, at: [0.7 + i * 0.4, 1.7, -1.8], rot: [0, 0, 0.1 * (i - 1.5)] });
      const a = 0.3;
      b.box(6.7, 0.16, 5, { color: 0x6d5e48, at: [0, 3.1, 0], rot: [a * 0.5, 0, 0], jitter: 0.1 });
      for (let i = 0; i < 5; i++) b.box(6.8, 0.07, 0.3, { color: WOOD_DARK, at: [0, 3.2 - (i - 2) * 0.155, (i - 2) * 1.02], rot: [a * 0.5, 0, 0] });
    },
  },
  stall: {
    variants: 2, mat: SOLID,
    build(b, v) {
      const cloth = v ? 0x4d7f78 : 0x9c4c3a;
      b.box(3.2, 0.9, 1.1, { color: WOOD, at: [0, 0.45, 0.1], shade: 0.35 });
      b.box(3.4, 0.1, 1.3, { color: WOOD_PALE, at: [0, 0.94, 0.1] });
      for (const x of [-1.55, 1.55]) b.box(0.1, 2.4, 0.1, { color: WOOD_DARK, at: [x, 1.2, -0.6] });
      for (let i = 0; i < 6; i++) b.box(0.6, 0.06, 1.9, { color: i % 2 ? cloth : 0xd8cdb0, at: [-1.5 + i * 0.6, 2.3, 0], rot: [0.28, 0, 0] });
      for (let i = 0; i < 7; i++) b.cyl(0.05, 0.09, 0.26, 6, { color: [0xd8553f, 0x59c2a5, 0xb9c65a, 0x9aa7b0][i % 4], at: [-1.3 + i * 0.42, 1.12, 0.1 + (i % 2) * 0.3], glow: 0.5 });
    },
  },
  well: {
    mat: SOLID,
    build(b) {
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        b.box(0.66, 0.85, 0.32, { color: 0x7d8181, at: [Math.sin(a) * 0.88, 0.42, Math.cos(a) * 0.88], rot: [0, a, 0], jitter: 0.12, shade: 0.35 });
      }
      b.cyl(0.75, 0.75, 0.05, 9, { color: 0x1c3a44, at: [0, 0.55, 0] });
      for (const s of [1, -1]) b.box(0.14, 2.1, 0.14, { color: WOOD_DARK, at: [s * 0.95, 1.05, 0] });
      b.cyl(0.07, 0.07, 1.9, 6, { color: WOOD, at: [0, 1.75, 0], rot: [0, 0, Math.PI / 2] });
      roof(b, 2.4, 1.5, 2, 0.6, 0x6d5e48);
    },
  },
  statue: {
    mat: SOLID,
    build(b) {
      b.box(1.7, 0.4, 1.7, { color: 0x72767a, at: [0, 0.2, 0], shade: 0.35 });
      b.box(1.2, 0.9, 1.2, { color: 0x82868a, at: [0, 0.8, 0], taper: [0.9, 0.9], shade: 0.35 });
      b.box(0.62, 1.2, 0.44, { color: 0x8f9396, at: [0, 1.85, 0], taper: [1.25, 1.1] });
      b.box(0.8, 0.55, 0.6, { color: 0x8a8e92, at: [0, 1.5, 0], taper: [0.7, 0.7] });
      b.lump(0.2, 1, 0.05, 2, { color: 0x969a9d, at: [0, 2.68, 0] });
      b.box(0.16, 0.9, 0.18, { color: 0x8f9396, at: [0.42, 2.45, 0.1], rot: [0.2, 0, -0.35] });
      b.ico(0.2, 0, { color: 0xffc46a, at: [0.62, 2.98, 0.2], glow: 1.8 });
      b.box(0.07, 1.6, 0.05, { color: 0x969a9d, at: [-0.44, 1.7, 0.2], rot: [0.1, 0, 0.1] });
    },
  },
  tent: {
    variants: 2, mat: SOLID,
    build(b, v) {
      const c = v ? 0x8d7f63 : 0x6f7f80;
      for (const s of [1, -1]) b.box(2.8, 0.07, 2.3, { color: c, at: [0, 1, s * 0.72], rot: [s * 0.98, 0, 0], jitter: 0.08 });
      for (const x of [-1.35, 1.35]) b.cyl(0.05, 0.05, 2.3, 5, { color: WOOD_DARK, at: [x, 1.1, 0] });
      b.box(1.8, 0.14, 0.8, { color: 0x7a4b3c, at: [0, 0.08, 0] });
    },
  },
  brazier: {
    mat: SOLID, light: { color: 0xffa850, intensity: 42, range: 19, y: 2.6, flicker: 0.18 }, emit: 'flame',
    build(b) {
      b.cyl(1.25, 1.5, 0.35, 8, { color: ROCK, at: [0, 0.17, 0], shade: 0.35 });
      b.cyl(0.85, 1, 0.35, 8, { color: 0x7d8181, at: [0, 0.5, 0] });
      b.cyl(0.18, 0.26, 1.2, 6, { color: IRON, at: [0, 1.2, 0] });
      b.cyl(0.8, 0.4, 0.5, 8, { color: IRON, at: [0, 1.95, 0] });
      b.lump(0.42, 0, 0.2, 3, { color: 0xffa040, at: [0, 2.3, 0], glow: 3.4, scale: [1.2, 0.9, 1.2] });
      b.cone(0.24, 0.8, 5, { color: 0xffc060, at: [0, 2.75, 0], glow: 3.4 });
    },
  },
  signpost: {
    mat: SOLID,
    build(b) {
      b.box(0.13, 2, 0.13, { color: WOOD_DARK, at: [0, 1, 0] });
      b.box(1.1, 0.26, 0.07, { color: WOOD_PALE, at: [0.35, 1.72, 0.08], rot: [0, 0, 0.05] });
      b.box(0.95, 0.24, 0.07, { color: WOOD_PALE, at: [-0.3, 1.36, 0.08], rot: [0, 0, -0.06] });
    },
  },
  nets: {
    mat: { occlude: true, wind: true },
    build(b) {
      for (const x of [-1.5, 1.5]) b.cyl(0.05, 0.07, 1.9, 5, { color: WOOD_DARK, at: [x, 0.95, 0] });
      b.cyl(0.04, 0.04, 3.2, 5, { color: WOOD, at: [0, 1.8, 0], rot: [0, 0, Math.PI / 2] });
      for (let i = 0; i < 9; i++) b.box(0.03, 1.2, 0.03, { color: 0xb9ab86, at: [-1.3 + i * 0.32, 1.2, 0.05], sway: -0.1 });
      for (let i = 0; i < 4; i++) b.box(2.7, 0.03, 0.03, { color: 0xb9ab86, at: [0, 0.75 + i * 0.3, 0.05] });
    },
  },
  jetty: {
    build(b) {
      for (let i = 0; i < 9; i++) b.box(2.3, 0.1, 0.44, { color: i % 2 ? WOOD : 0x86684a, at: [(hash2(i, 3) - 0.5) * 0.12, 0.05, -2 + i * 0.5], jitter: 0.12 });
      for (const x of [-1.1, 1.1]) for (const z of [-1.8, 1.8]) b.cyl(0.1, 0.12, 1.9, 6, { color: WOOD_DARK, at: [x, -0.35, z] });
    },
  },

  // ---------------------------------------------------------------- forest
  oak: {
    variants: 3, mat: TALL,
    build(b, v) {
      const bark = 0x4f4335;
      b.cyl(0.34, 0.62, 3.4, 7, { color: bark, at: [0, 1.7, 0], rot: [0.04, v, 0.05], shade: 0.4 });
      for (let i = 0; i < 4; i++) b.cone(0.22, 1.1, 4, { color: bark, at: [Math.sin(i * 1.6 + v) * 0.55, 0.2, Math.cos(i * 1.6 + v) * 0.55], rot: [Math.cos(i * 1.6 + v) * 1, 0, -Math.sin(i * 1.6 + v) * 1] });
      for (const s of [1, -1]) b.cyl(0.1, 0.2, 1.7, 5, { color: bark, at: [s * 0.55, 3.5, 0.1], rot: [0, 0, -s * 0.75] });
      const leaf = [0x3f6b52, 0x4a7350, 0x35604f][v];
      b.lump(1.75, 1, 0.13, v + 2, { color: leaf, at: [0, 4.9, 0], scale: [1, 0.72, 1], shade: 0.55, jitter: 0.14, sway: 0.7 });
      b.lump(1.15, 1, 0.14, v + 5, { color: leaf, at: [1.25, 4.1, 0.4], scale: [1, 0.72, 1], shade: 0.55, jitter: 0.14, sway: 0.7 });
      b.lump(1.1, 1, 0.14, v + 8, { color: leaf, at: [-1.15, 4.2, -0.3], scale: [1, 0.72, 1], shade: 0.55, jitter: 0.14, sway: 0.7 });
      // Small clumps around the crown break up its outline and catch the light.
      for (let i = 0; i < 22; i++) {
        const a = i * 2.4 + v;
        const up = hash2(i, v, 21);
        const r = 1.95 - up * up * 1.1;
        b.lump(0.34 + hash2(i, v, 22) * 0.24, 0, 0.3, i + v * 11, { color: [0x5c8a5a, 0x6c9458, 0x4d8262][v], at: [Math.cos(a) * r, 4.25 + up * 1.85, Math.sin(a) * r * 0.85], rot: [a, a * 2, 0], shade: 0.35, jitter: 0.2, sway: 0.75 });
      }
    },
  },
  stump: {
    variants: 2, mat: SOLID,
    build(b, v) {
      b.cyl(0.46, 0.62, 0.62, 8, { color: 0x574836, at: [0, 0.31, 0], shade: 0.4 });
      b.cyl(0.4, 0.44, 0.05, 8, { color: 0xa88f66, at: [0, 0.64, 0] });
      for (let i = 0; i < 4; i++) b.cone(0.18, 0.7, 4, { color: 0x574836, at: [Math.sin(i * 1.6 + v) * 0.62, 0.1, Math.cos(i * 1.6 + v) * 0.62], rot: [Math.cos(i * 1.6 + v) * 1.2, 0, -Math.sin(i * 1.6 + v) * 1.2] });
      if (v) b.cone(0.16, 0.12, 7, { color: 0xc98a4a, at: [0.5, 0.42, 0.2] });
    },
  },
  fern: {
    variants: 3, mat: { wind: true }, shadow: false,
    build(b, v) {
      const colors = [[0x4f8056, 0x6a9c5c], [0x5b8a52, 0x7ba557], [0x477864, 0x5e9672]][v];
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * 6.28 + v + hash2(i, v, 3) * 0.4;
        const len = 0.55 + hash2(i, v, 5) * 0.35;
        const rise = 0.3 + (i % 3) * 0.1;
        // A frond arches up and then droops, with pairs of leaflets along it that get smaller.
        for (let j = 1; j <= 5; j++) {
          const k = j / 5;
          const r = k * len;
          const y = 0.06 + Math.sin(k * 2.5) * rise;
          const w = 0.2 * (1 - k * 0.65);
          for (const sd of [-1, 1]) {
            b.cone(0.045, w, 3, { color: colors[(i + j) % 2], at: [Math.sin(a) * r + Math.cos(a) * sd * w * 0.45, y, Math.cos(a) * r - Math.sin(a) * sd * w * 0.45], rot: [0, sd > 0 ? a - 0.6 : a + Math.PI + 0.6, -Math.PI / 2], scale: [0.3, 1, 1], sway: 0.35 * k, tex: 'none' });
          }
          b.box(0.025, 0.02, len / 5 + 0.04, { color: colors[0], at: [Math.sin(a) * (r - len / 10), y - 0.01, Math.cos(a) * (r - len / 10)], rot: [-Math.cos(k * 2.5) * rise * 1.6, a, 0], sway: 0.35 * k, tex: 'none' });
        }
      }
    },
  },
  leaves: {
    variants: 3, shadow: false,
    build(b, v) {
      for (let i = 0; i < 6; i++) b.box(0.13, 0.012, 0.09, { color: [0xb5793a, 0x9c5a30, 0xc39a48, 0x7d6a3a][Math.floor(hash2(i, v, 9) * 4)], at: [(hash2(i, v, 1) - 0.5) * 1.3, 0.02 + i * 0.002, (hash2(i, v, 2) - 0.5) * 1.3], rot: [(hash2(i, v, 5) - 0.5) * 0.4, i * 2 + v, 0] });
    },
  },
  mushrooms: {
    variants: 3, shadow: false,
    build(b, v) {
      for (let i = 0; i < 4; i++) {
        const x = (hash2(i, v, 1) - 0.5) * 0.7;
        const z = (hash2(i, v, 2) - 0.5) * 0.7;
        const h = 0.14 + hash2(i, v, 3) * 0.2;
        b.cyl(0.025, 0.035, h, 5, { color: 0xcfd8c4, at: [x, h / 2, z] });
        b.cone(0.1, 0.09, 7, { color: 0x58d6b4, at: [x, h + 0.03, z], glow: 1.3 });
      }
    },
  },
  mushroomBig: {
    variants: 2, mat: SOLID, light: { color: 0x5ff0c4, intensity: 9, range: 9, y: 1.7 }, emit: 'motes',
    build(b, v) {
      const h = 1.7 + v * 0.7;
      b.cyl(0.2, 0.34, h, 7, { color: 0xb9c8b4, at: [0, h / 2, 0], rot: [0.05, 0, 0.06], shade: 0.35 });
      b.cone(1.1, 0.62, 9, { color: 0x3e9c86, at: [0.05, h + 0.2, 0], glow: 0.35 });
      b.cyl(1.02, 0.7, 0.12, 9, { color: 0x86ffd8, at: [0.05, h - 0.12, 0], glow: 1.5 });
      for (let i = 0; i < 5; i++) b.ico(0.1, 0, { color: 0xbafbe4, at: [Math.sin(i * 1.26) * 0.62, h + 0.32, Math.cos(i * 1.26) * 0.62], glow: 1.4, scale: [1, 0.5, 1] });
    },
  },
  rootArch: {
    variants: 2, mat: SOLID,
    build(b, v) {
      const c = 0x4b3d2f;
      b.torus(2.3, 0.32, 10, { color: c, scale: [1, 1.15, 1], jitter: 0.12 }, Math.PI);
      b.torus(2, 0.18, 10, { color: 0x5a4936, at: [0.1, 0, 0.3], rot: [0.12, 0.2 + v * 0.2, 0], scale: [1.1, 1.05, 1], jitter: 0.12 }, Math.PI);
      for (let i = 0; i < 5; i++) b.cone(0.07, 0.36, 4, { color: 0x7a6a4c, at: [Math.cos(0.5 + i * 0.5) * 2.55, Math.sin(0.5 + i * 0.5) * 2.9, 0], rot: [0, 0, -1.07 + i * 0.5] });
    },
  },
  thorns: {
    variants: 3, mat: SOLID,
    build(b, v) {
      const c = 0x4f4a38;
      for (let i = 0; i < 4; i++) {
        const a = i * 1.55 + v;
        b.torus(0.6 + (i % 2) * 0.2, 0.065, 7, { color: c, at: [Math.sin(a) * 0.24, 0, Math.cos(a) * 0.24], rot: [0.2 * (i - 1.5), a, 0] }, Math.PI);
        for (let k = 0; k < 4; k++) {
          const t = 0.5 + k * 0.7;
          b.cone(0.04, 0.22, 4, { color: 0xa6924f, at: [Math.sin(a) * 0.24 + Math.cos(t) * 0.7 * Math.cos(a), Math.sin(t) * 0.7, Math.cos(a) * 0.24 - Math.cos(t) * 0.7 * Math.sin(a)], rot: [0, a, t - 1.57] });
        }
      }
    },
  },
  standing: {
    variants: 3, mat: SOLID,
    build(b, v) {
      b.box(0.95, 2.1 + v * 0.35, 0.6, { color: 0x72786f, at: [0, 1.05 + v * 0.17, 0], rot: [0.05, 0, 0.04 * (v - 1)], taper: [0.72, 0.8], shade: 0.4 });
      b.box(0.5, 0.05, 0.04, { color: 0x7fe8c8, at: [0, 1.35, 0.27], rot: [0, 0, 0.5], glow: 1.1 });
      b.box(0.36, 0.05, 0.04, { color: 0x7fe8c8, at: [0, 1.05, 0.29], rot: [0, 0, -0.5], glow: 1.1 });
      b.lump(0.3, 0, 0.2, v, { color: 0x5b7550, at: [0.2, 0.1, 0.3], scale: [1.3, 0.5, 1] });
    },
  },

  // ---------------------------------------------------------------- lighthouse
  column: {
    variants: 2, mat: SOLID,
    build(b, v) {
      b.cyl(0.82, 0.92, 0.3, 8, { color: 0x6b6f80, at: [0, 0.15, 0] });
      const h = v ? 1.7 : 3.6;
      b.cyl(0.56, 0.62, h, 8, { color: MARBLE, at: [0, 0.3 + h / 2, 0], shade: 0.35 });
      if (v) b.lump(0.5, 0, 0.2, 4, { color: MARBLE, at: [0.1, h + 0.3, 0], scale: [1, 0.5, 1] });
      else b.cyl(0.86, 0.62, 0.36, 8, { color: 0x6b6f80, at: [0, 4.05, 0] });
    },
  },
  rubble: {
    variants: 3, mat: SOLID,
    build(b, v) {
      for (let i = 0; i < 5; i++) b.box(0.3 + hash2(i, v) * 0.4, 0.25 + hash2(i, v, 5) * 0.2, 0.3 + hash2(i, v, 2) * 0.3, { color: 0x747888, at: [(hash2(i, v, 1) - 0.5) * 1.3, 0.14, (hash2(i, v, 3) - 0.5) * 1.3], rot: [hash2(i, v, 7) * 0.5, i, hash2(i, v, 8) * 0.5] });
    },
  },
  lampstand: {
    mat: SOLID, light: { color: 0xbccaff, intensity: 11, range: 11, y: 2, flicker: 0.1 },
    build(b) {
      b.cyl(0.24, 0.3, 0.14, 6, { color: IRON, at: [0, 0.07, 0] });
      b.cyl(0.04, 0.05, 1.8, 5, { color: IRON, at: [0, 0.95, 0] });
      b.cyl(0.22, 0.1, 0.16, 6, { color: BRASS, at: [0, 1.86, 0] });
      b.cone(0.12, 0.36, 5, { color: 0xaab8ff, at: [0, 2.1, 0], glow: 3 });
    },
  },
  candles: {
    variants: 2, shadow: false, light: { color: 0xffb468, intensity: 6, range: 6, y: 0.7, flicker: 0.15 },
    build(b, v) {
      for (let i = 0; i < 5; i++) {
        const x = (hash2(i, v, 1) - 0.5) * 0.7;
        const z = (hash2(i, v, 2) - 0.5) * 0.7;
        const h = 0.12 + hash2(i, v, 4) * 0.28;
        b.cyl(0.05, 0.06, h, 6, { color: 0xded3b4, at: [x, h / 2, z] });
        b.cone(0.03, 0.12, 4, { color: 0xffc070, at: [x, h + 0.07, z], glow: 3 });
      }
    },
  },
  bookshelf: {
    mat: SOLID,
    build(b) {
      b.box(2.4, 2.3, 0.2, { color: 0x4c3927, at: [0, 1.15, -0.25] });
      for (const x of [-1.15, 1.15]) b.box(0.12, 2.3, 0.6, { color: WOOD_DARK, at: [x, 1.15, 0] });
      for (let r = 0; r < 4; r++) {
        b.box(2.3, 0.08, 0.58, { color: WOOD_DARK, at: [0, 0.08 + r * 0.72, 0] });
        if (r < 3) for (let i = 0; i < 9; i++) if (hash2(i, r, 6) > 0.18) b.box(0.17, 0.4 + hash2(i, r) * 0.14, 0.34, { color: [0x7d3f36, 0x3f5d6b, 0x6d6a3f, 0x54436b][Math.floor(hash2(i, r, 3) * 4)], at: [-0.95 + i * 0.235, 0.36 + r * 0.72, 0.02], rot: [0, 0, (hash2(i, r, 9) - 0.5) * 0.16] });
      }
    },
  },
  table: {
    mat: SOLID,
    build(b) {
      b.box(2.2, 0.12, 1.2, { color: WOOD, at: [0, 0.85, 0] });
      for (const x of [-0.95, 0.95]) for (const z of [-0.45, 0.45]) b.box(0.12, 0.82, 0.12, { color: WOOD_DARK, at: [x, 0.41, z] });
      b.box(0.5, 0.05, 0.36, { color: 0xd8c9a0, at: [-0.4, 0.94, 0.1], rot: [0, 0.3, 0] });
      b.box(0.42, 0.09, 0.3, { color: 0x6d3b34, at: [0.45, 0.95, -0.15], rot: [0, -0.4, 0] });
      b.cyl(0.05, 0.06, 0.22, 6, { color: 0xded3b4, at: [0.75, 1.02, 0.3] });
      b.cone(0.03, 0.12, 4, { color: 0xffc070, at: [0.75, 1.19, 0.3], glow: 3 });
    },
  },
  banner: {
    mat: { occlude: true, wind: true },
    build(b) {
      b.cyl(0.05, 0.06, 3.2, 5, { color: IRON, at: [0, 1.6, 0] });
      b.box(1.2, 0.07, 0.07, { color: BRASS, at: [0, 3.1, 0.05] });
      b.box(1, 1.9, 0.04, { color: 0x3d3a66, at: [0, 2.1, 0.09], shade: 0.4 });
      b.cone(0.5, 0.45, 4, { color: 0x3d3a66, at: [0, 0.95, 0.09], rot: [Math.PI, 0.785, 0], scale: [1.4, 1, 0.08] });
      b.cyl(0.2, 0.2, 0.05, 8, { color: 0xffc46a, at: [0, 2.35, 0.13], rot: [Math.PI / 2, 0, 0], glow: 0.7 });
    },
  },
  brokenLens: {
    mat: { occlude: true }, light: { color: 0x9fb4ff, intensity: 1.6, range: 9, y: 3.6 },
    build(b) {
      b.cyl(1.3, 1.6, 0.5, 10, { color: 0x5d6072, at: [0, 0.25, 0], shade: 0.3 });
      b.cyl(1, 1.15, 0.3, 10, { color: BRASS, at: [0, 0.65, 0] });
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const h = 2.6 - (i % 3) * 0.55;
        b.box(0.62, h, 0.1, { color: 0xa3a9b2, at: [Math.sin(a) * 0.85, 0.8 + h / 2, Math.cos(a) * 0.85], rot: [0.12, a, 0], glow: 0, taper: [0.8, 1] });
        b.box(0.07, h + 0.2, 0.14, { color: BRASS, at: [Math.sin(a + 0.45) * 0.92, 0.8 + h / 2, Math.cos(a + 0.45) * 0.92], rot: [0, a + 0.45, 0] });
      }
      b.lump(0.35, 0, 0.2, 5, { color: 0x3a3a48, at: [0, 1.2, 0] });
    },
  },
  tower: {
    mat: SOLID,
    build(b) {
      b.cyl(3.4, 4.6, 9, 12, { color: 0x7b7e8c, at: [0, 4.5, 0], shade: 0.3, jitter: 0.09 });
      b.cyl(2.7, 3.4, 6, 12, { color: 0x858896, at: [0, 12, 0], jitter: 0.09 });
      for (const y of [3, 9, 15]) b.cyl(4.62 - y * 0.13, 4.75 - y * 0.13, 0.5, 12, { color: 0x5d6072, at: [0, y, 0] });
      b.box(2.3, 3.2, 1, { color: 0x3b3d4a, at: [0, 1.6, 4.1] });
      b.box(1.7, 2.7, 1.1, { color: 0x15161d, at: [0, 1.35, 4.15] });
      for (let i = 0; i < 4; i++) b.box(0.5, 1, 0.3, { color: 0x9fb4ff, at: [Math.sin(i * 1.3) * 3.6, 6 + i * 2.2, Math.cos(i * 1.3) * 3.6], rot: [0, i * 1.3, 0], glow: 0.7 });
    },
  },

  // ---------------------------------------------------------------- the ice
  iceshard: {
    variants: 3, mat: SOLID,
    build(b, v) {
      for (let i = 0; i < 4; i++) {
        const a = i * 1.6 + v;
        const h = (i ? 1.1 : 2.4) + hash2(i, v, 3) * 0.8;
        b.cone(i ? 0.3 : 0.52, h, 5, { color: [0x9fd0e6, 0xb6deee, 0x86bfda][v], at: [i ? Math.sin(a) * 0.5 : 0, h / 2 - 0.1, i ? Math.cos(a) * 0.5 : 0], rot: [i ? Math.cos(a) * 0.4 : 0.06, a, i ? -Math.sin(a) * 0.4 : 0.05], glow: 0.12, shade: 0.35, tex: 'none' });
      }
    },
  },
  snowdrift: {
    variants: 3, shadow: false,
    build(b, v) {
      b.lump(0.9, 1, 0.08, v + 3, { color: 0xe6eff4, at: [0, 0, 0], scale: [1.3, 0.28, 0.8], tex: 'none' });
      b.lump(0.5, 1, 0.08, v + 6, { color: 0xdbe8ef, at: [0.8, 0, 0.3], scale: [1.2, 0.3, 0.9], tex: 'none' });
    },
  },
  snowpine: {
    variants: 3, mat: TALL,
    build(b, v) {
      const h = 4.6 + v * 0.7;
      b.cyl(0.1, 0.24, h * 0.62, 6, { color: 0x54463a, at: [0, h * 0.31, 0], shade: 0.4 });
      for (let i = 0; i < 4; i++) {
        const k = i / 4;
        const r = 1.35 * (1 - k * 0.68);
        const y = h * 0.34 + i * h * 0.165;
        b.cone(r, 1.55 - k * 0.45, 7, { color: 0x7fa39c, at: [0, y, 0], rot: [0.04, i * 0.7 + v, 0.04], shade: 0.3, jitter: 0.1, sway: 0.25 + k });
        b.cone(r * 0.78, 1.1 - k * 0.3, 7, { color: 0xe4eef3, at: [0, y + 0.3, 0], rot: [0.04, i * 0.7 + v, 0.04], jitter: 0.05, sway: 0.25 + k, tex: 'none' });
      }
    },
  },
  whalerib: {
    variants: 2, mat: SOLID,
    build(b, v) {
      b.torus(2.1, 0.15, 10, { color: 0xe2d9c4, at: [0, -0.1, 0], rot: [v * 0.14 - 0.05, 0, 0], scale: [1, 1.35, 1], tex: 'none' }, Math.PI * (v ? 0.72 : 1));
    },
  },
  whaleskull: {
    mat: SOLID,
    build(b) {
      const c = 0xe2d9c4;
      b.lump(1.15, 1, 0.08, 4, { color: c, at: [0, 0.85, -0.9], scale: [1.1, 0.85, 1], shade: 0.35, tex: 'none' });
      b.box(1.3, 0.5, 3, { color: c, at: [0, 0.75, 1], rot: [0.12, 0, 0], taper: [0.6, 0.95], shade: 0.35, tex: 'none' });
      for (const s of [-1, 1]) {
        b.ico(0.27, 0, { color: 0x2b3338, at: [0.98 * s, 0.9, -0.4], tex: 'none' });
        b.cyl(0.1, 0.16, 3.4, 6, { color: c, at: [0.95 * s, 0.22, 0.9], rot: [Math.PI / 2, 0, -0.12 * s], tex: 'none' });
      }
    },
  },

  // ---------------------------------------------------------------- the sunken city
  coral: {
    variants: 3, mat: SOLID, light: { color: 0xff8fb0, intensity: 4, range: 6, y: 0.9 },
    build(b, v) {
      const c = [0xe0607e, 0xe08a4e, 0xb068d0][v];
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05 + v;
        const h = 0.7 + hash2(i, v, 2) * 0.8;
        b.cyl(0.05, 0.13, h, 5, { color: c, at: [Math.sin(a) * 0.26, h / 2, Math.cos(a) * 0.26], rot: [Math.cos(a) * 0.4, 0, -Math.sin(a) * 0.4], shade: 0.4, tex: 'none' });
        b.ico(0.1, 0, { color: c, at: [Math.sin(a) * (0.26 + h * 0.2), h, Math.cos(a) * (0.26 + h * 0.2)], glow: 0.9, tex: 'none' });
      }
    },
  },
  kelp: {
    variants: 3, mat: { wind: true }, shadow: false,
    build(b, v) {
      for (let i = 0; i < 4; i++) {
        const a = i * 1.7 + v;
        const h = 1 + hash2(i, v, 5) * 1.1;
        b.box(0.2, h, 0.05, { color: [0x62b083, 0x78b468, 0x4fa396][v], at: [Math.sin(a) * 0.2, h / 2, Math.cos(a) * 0.2], rot: [0.08, a, 0.1], taper: [0.3, 1], shade: 0.3, sway: 0.8, glow: 0.12 });
      }
    },
  },
  songpipe: {
    variants: 2, mat: SOLID, light: { color: 0xb898ff, intensity: 10, range: 10, y: 1.8, flicker: 0.06 },
    build(b, v) {
      b.box(1.7, 0.4, 0.8, { color: MARBLE, at: [0, 0.2, 0], shade: 0.35 });
      for (let i = 0; i < 5; i++) {
        const h = 1.5 + (v ? i : 4 - i) * 0.34;
        b.cyl(0.13, 0.13, h, 7, { color: BRASS, at: [-0.62 + i * 0.31, 0.4 + h / 2, 0], shade: 0.3 });
        b.cyl(0.1, 0.1, 0.04, 7, { color: 0xc7a0ff, at: [-0.62 + i * 0.31, 0.42 + h, 0], glow: 2.2 });
      }
    },
  },
};
