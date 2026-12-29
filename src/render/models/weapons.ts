import type { RigBuilder } from './rig';

export interface BladeLine {
  base: [number, number, number];
  tip: [number, number, number];
}

export interface WeaponLook {
  glow: number | null;
  /** Upgrade level: higher levels gain brighter edges. */
  level: number;
}

const STEEL = 0xc3cdd2;
const DARK = 0x3a3e44;
const BRASS = 0xb98d45;
const LEATHER = 0x5a3f2b;

/** Weapons are modelled along +z from the grip. Returns the cutting line for trails. */
export function addWeapon(b: RigBuilder, id: string, look: WeaponLook = { glow: null, level: 0 }): BladeLine {
  const edge = look.glow ?? (look.level >= 7 ? 0xbfe6ff : STEEL);
  const g = look.glow ? 1.5 : look.level >= 7 ? 0.7 : 0.05;
  switch (id) {
    case 'longsword':
    case 'keepersword': {
      const keeper = id === 'keepersword';
      b.cyl(0.028, 0.028, 0.26, 6, { color: LEATHER, at: [0, 0, 0], rot: [Math.PI / 2, 0, 0] });
      b.ico(0.045, 0, { color: BRASS, at: [0, 0, -0.15] });
      b.box(0.36, 0.055, 0.06, { color: BRASS, at: [0, 0, 0.14] });
      b.box(0.095, 0.022, 0.95, { color: keeper ? 0xffd9a0 : STEEL, at: [0, 0, 0.64], glow: keeper ? 0.8 : 0 });
      b.box(0.035, 0.034, 0.86, { color: edge, at: [0, 0, 0.6], glow: g });
      b.cone(0.066, 0.2, 4, { color: keeper ? 0xffd9a0 : STEEL, at: [0, 0, 1.2], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.3], glow: keeper ? 0.8 : 0 });
      return { base: [0, 0, 0.25], tip: [0, 0, 1.28] };
    }
    case 'whaler':
    case 'icebreaker': {
      const ice = id === 'icebreaker';
      b.cyl(0.026, 0.032, 2.1, 6, { color: ice ? 0xdfe6e4 : 0x7a5f40, at: [0, 0, 0.35], rot: [Math.PI / 2, 0, 0] });
      for (const z of [-0.3, 0.12, 0.54]) b.cyl(0.038, 0.038, 0.09, 6, { color: ice ? 0x4d7f96 : LEATHER, at: [0, 0, z], rot: [Math.PI / 2, 0, 0] });
      b.torus(0.07, 0.016, 7, { color: BRASS, at: [0, 0, -0.72], rot: [0, 0, 0] });
      b.cone(0.085, 0.42, 4, { color: ice ? 0xa9e4ff : STEEL, at: [0, 0, 1.6], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.45], glow: ice ? Math.max(g, 0.8) : g });
      for (const s of [-1, 1]) b.cone(0.036, 0.26, 3, { color: ice ? 0xa9e4ff : STEEL, at: [0.09 * s, 0, 1.4], rot: [-Math.PI / 2, 0, 0.5 * s], glow: ice ? 0.6 : 0 });
      return { base: [0, 0, 1.05], tip: [0, 0, 1.8] };
    }
    case 'pike':
    case 'palespear':
    case 'marlin': {
      const marlin = id === 'marlin' || id === 'palespear';
      b.cyl(0.024, 0.028, 2.0, 6, { color: marlin ? 0x2f4a5e : 0x8a6a45, at: [0, 0, 0.35], rot: [Math.PI / 2, 0, 0] });
      for (const z of [-0.12, 0.2]) b.cyl(0.036, 0.036, 0.1, 6, { color: LEATHER, at: [0, 0, z], rot: [Math.PI / 2, 0, 0] });
      b.ico(0.05, 0, { color: BRASS, at: [0, 0, -0.68] });
      b.cyl(0.05, 0.036, 0.12, 6, { color: BRASS, at: [0, 0, 1.36], rot: [Math.PI / 2, 0, 0] });
      // A leaf-shaped head, or a long thin bill.
      b.cone(marlin ? 0.06 : 0.11, marlin ? 0.75 : 0.44, 4, { color: marlin ? 0x9fd0e0 : STEEL, at: [0, 0, marlin ? 1.78 : 1.64], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.35], glow: marlin ? Math.max(g, 0.5) : g });
      b.box(0.03, 0.12, 0.34, { color: marlin ? 0x4fa8c8 : 0xb0432f, at: [0, -0.07, 1.12] });
      return { base: [0, 0, 1.1], tip: [0, 0, marlin ? 2.15 : 1.86] };
    }
    case 'hollownote':
      b.cyl(0.03, 0.03, 0.26, 6, { color: 0x3a2f55, rot: [Math.PI / 2, 0, 0] });
      b.torus(0.1, 0.022, 9, { color: 0xc7a0ff, at: [0, 0, 0.2], rot: [Math.PI / 2, 0, 0], glow: 0.9 });
      b.box(0.36, 0.05, 0.06, { color: 0x6f8f98, at: [0, 0, 0.13] });
      for (const s of [-1, 1]) b.box(0.032, 0.04, 0.95, { color: 0x9fc4c4, at: [0.05 * s, 0, 0.74] });
      b.box(0.03, 0.02, 0.86, { color: 0xc7a0ff, at: [0, 0, 0.72], glow: Math.max(g, 1) });
      b.cone(0.09, 0.2, 4, { color: 0x9fc4c4, at: [0, 0, 1.3], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.3] });
      return { base: [0, 0, 0.2], tip: [0, 0, 1.38] };
    case 'petrels':
      b.cyl(0.024, 0.024, 0.2, 6, { color: 0x2f3a48, rot: [Math.PI / 2, 0, 0] });
      for (let i = 0; i < 4; i++) b.box(0.024, 0.11 - i * 0.018, 0.24, { color: i % 2 ? 0x7f8fa4 : 0xb6c4d4, at: [0, 0.02 + i * i * 0.022, 0.2 + i * 0.19], rot: [-0.14 * i, 0, 0] });
      b.box(0.03, 0.02, 0.62, { color: 0xc9dcff, at: [0, -0.03, 0.42], rot: [-0.16, 0, 0], glow: Math.max(g, 0.9) });
      return { base: [0, 0, 0.14], tip: [0, 0.18, 0.9] };
    case 'maelstrom':
      b.cyl(0.036, 0.036, 0.52, 6, { color: LEATHER, at: [0, 0, -0.06], rot: [Math.PI / 2, 0, 0] });
      b.torus(0.12, 0.034, 8, { color: 0x4c6f78, at: [0, 0, -0.4], rot: [0, Math.PI / 2, 0] });
      b.box(0.14, 0.12, 1.5, { color: 0x55737c, at: [0, 0, 0.9], jitter: 0.05 });
      for (const s of [-1, 1]) {
        b.box(0.42, 0.11, 0.17, { color: 0x4c6f78, at: [0.24 * s, 0, 1.5], rot: [0, 0.5 * s, 0] });
        b.cone(0.13, 0.3, 4, { color: 0x6f98a0, at: [0.47 * s, 0, 1.3], rot: [-Math.PI / 2, 0, 0], scale: [1, 1, 0.5] });
      }
      b.torus(0.17, 0.02, 10, { color: 0x6fe3dc, at: [0, 0, 1.05], rot: [Math.PI / 2, 0, 0], glow: 1.6 });
      b.torus(0.13, 0.016, 10, { color: 0x6fe3dc, at: [0, 0, 0.7], rot: [Math.PI / 2, 0, 0], glow: 1.2 });
      return { base: [0, 0, 0.5], tip: [0, 0, 1.7] };
    case 'wreckfang':
    case 'cutlass':
      b.cyl(0.03, 0.03, 0.24, 6, { color: LEATHER, rot: [Math.PI / 2, 0, 0] });
      b.torus(0.12, 0.022, 7, { color: BRASS, at: [0, -0.05, 0.02], rot: [0, Math.PI / 2, 0] }, Math.PI);
      b.box(0.2, 0.04, 0.05, { color: BRASS, at: [0, 0, 0.13] });
      for (let i = 0; i < 4; i++) b.box(0.028, 0.13 + i * 0.012, 0.27, { color: i % 2 ? 0x9fb7b2 : 0xb3c7c1, at: [0, i * i * 0.018, 0.28 + i * 0.24], rot: [-0.09 * i, 0, 0] });
      b.box(0.034, 0.03, 0.9, { color: edge, at: [0, -0.04, 0.62], rot: [-0.13, 0, 0], glow: g });
      return { base: [0, 0, 0.2], tip: [0, 0.18, 1.18] };
    case 'twinblades':
    case 'thornfangs': {
      const thorn = id === 'thornfangs';
      const steel = thorn ? 0xb9c77a : STEEL;
      b.cyl(0.024, 0.024, 0.2, 6, { color: thorn ? 0x4b3a26 : LEATHER, rot: [Math.PI / 2, 0, 0] });
      b.box(0.15, 0.04, 0.045, { color: thorn ? 0x5f7a3a : BRASS, at: [0, 0, 0.11] });
      b.box(0.024, 0.09, 0.36, { color: steel, at: [0, 0, 0.31] });
      b.box(0.024, 0.075, 0.3, { color: steel, at: [0, 0.05, 0.57], rot: [-0.4, 0, 0] });
      b.box(0.03, 0.022, 0.55, { color: edge, at: [0, -0.03, 0.42], rot: [-0.14, 0, 0], glow: thorn ? Math.max(g, 0.5) : g });
      return { base: [0, 0, 0.14], tip: [0, 0.1, 0.76] };
    }
    case 'greatsword':
    case 'lampbearer': {
      const lamp = id === 'lampbearer';
      b.cyl(0.036, 0.036, 0.52, 6, { color: LEATHER, at: [0, 0, -0.06], rot: [Math.PI / 2, 0, 0] });
      b.ico(0.075, 0, { color: lamp ? 0xffc66a : DARK, at: [0, 0, -0.36], glow: lamp ? 2 : 0 });
      b.box(0.56, 0.1, 0.12, { color: lamp ? BRASS : DARK, at: [0, 0, 0.22] });
      for (const s of [-1, 1]) b.cone(0.07, 0.26, 4, { color: lamp ? BRASS : DARK, at: [0.32 * s, 0, 0.3], rot: [Math.PI / 2, 0, -0.5 * s] });
      b.box(0.25, 0.045, 1.3, { color: lamp ? 0x9a8050 : 0x8b959b, at: [0, 0, 0.92], jitter: 0.04 });
      b.box(0.12, 0.062, 1.2, { color: lamp ? 0xffb45a : look.glow ?? 0x5e676d, at: [0, 0, 0.88], glow: lamp ? 1.3 : g });
      b.cone(0.177, 0.3, 4, { color: lamp ? 0x9a8050 : 0x8b959b, at: [0, 0, 1.71], rot: [Math.PI / 2, Math.PI / 4, 0], scale: [1, 1, 0.18] });
      return { base: [0, 0, 0.35], tip: [0, 0, 1.84] };
    }
    case 'rustsword':
      b.cyl(0.028, 0.028, 0.22, 5, { color: 0x4a3a2c, rot: [Math.PI / 2, 0, 0] });
      b.torus(0.1, 0.02, 6, { color: 0x6d5a3a, at: [0, -0.04, 0.03], rot: [0, Math.PI / 2, 0] }, Math.PI);
      b.box(0.03, 0.12, 0.5, { color: 0x8a6a55, at: [0, 0, 0.38] });
      b.box(0.03, 0.14, 0.36, { color: 0x7f8a86, at: [0, 0.05, 0.78], rot: [-0.18, 0, 0] });
      return { base: [0, 0, 0.18], tip: [0, 0.08, 0.98] };
    case 'harpoon':
      b.cyl(0.025, 0.03, 1.9, 5, { color: 0x6f5a40, at: [0, 0, 0.25], rot: [Math.PI / 2, 0, 0] });
      b.cone(0.07, 0.3, 4, { color: 0x9aa5a6, at: [0, 0, 1.33], rot: [Math.PI / 2, 0, 0] });
      b.cone(0.035, 0.16, 3, { color: 0x9aa5a6, at: [0.05, 0, 1.18], rot: [-Math.PI / 2, 0, 0.5] });
      return { base: [0, 0, 0.9], tip: [0, 0, 1.45] };
    case 'lance':
      b.cyl(0.03, 0.036, 2.3, 6, { color: 0x3a3850, at: [0, 0, 0.35], rot: [Math.PI / 2, 0, 0] });
      b.cyl(0.13, 0.04, 0.2, 6, { color: 0x6a6690, at: [0, 0, 0.62], rot: [Math.PI / 2, 0, 0] });
      b.cone(0.085, 0.62, 4, { color: 0x9a92d8, at: [0, 0, 1.78], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.5], glow: 0.6 });
      return { base: [0, 0, 1.0], tip: [0, 0, 2.05] };
    case 'shadowsword':
      b.cyl(0.03, 0.03, 0.24, 5, { color: 0x24222e, rot: [Math.PI / 2, 0, 0] });
      b.box(0.34, 0.06, 0.07, { color: 0x4a4668, at: [0, 0, 0.14] });
      b.box(0.1, 0.03, 0.86, { color: 0x6f69a6, at: [0, 0, 0.6], glow: 0.35 });
      b.cone(0.07, 0.2, 4, { color: 0x6f69a6, at: [0, 0, 1.12], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.3], glow: 0.35 });
      return { base: [0, 0, 0.2], tip: [0, 0, 1.2] };
    case 'shadowgreat':
      b.cyl(0.036, 0.036, 0.5, 6, { color: 0x24222e, at: [0, 0, -0.06], rot: [Math.PI / 2, 0, 0] });
      b.box(0.6, 0.1, 0.12, { color: 0x4a4668, at: [0, 0, 0.22] });
      b.box(0.27, 0.045, 1.35, { color: 0x3a3658, at: [0, 0, 0.95], jitter: 0.04 });
      b.box(0.09, 0.062, 1.25, { color: 0xa58cff, at: [0, 0, 0.9], glow: 1.1 });
      b.cone(0.19, 0.34, 4, { color: 0x3a3658, at: [0, 0, 1.78], rot: [Math.PI / 2, Math.PI / 4, 0], scale: [1, 1, 0.18] });
      return { base: [0, 0, 0.35], tip: [0, 0, 1.92] };
    case 'bow':
      for (const s of [-1, 1]) {
        b.box(0.04, 0.05, 0.34, { color: 0x5f4a30, at: [0, -0.03, 0.17 * s], rot: [-0.18 * s, 0, 0] });
        b.box(0.03, 0.04, 0.36, { color: 0x7a8a45, at: [0, 0.07, 0.47 * s], rot: [-0.5 * s, 0, 0] });
        b.cone(0.025, 0.12, 3, { color: 0x8a3a4a, at: [0, -0.02, 0.3 * s], rot: [Math.PI, 0, 0] });
      }
      b.box(0.012, 0.012, 1.24, { color: 0xe6e0c8, at: [0, 0.15, 0], glow: 0.2 });
      return { base: [0, 0, 0.1], tip: [0, 0.1, 0.6] };
    case 'club':
      b.cyl(0.2, 0.07, 1.25, 7, { color: 0x5a4632, at: [0, 0, 0.5], rot: [Math.PI / 2, 0, 0], shade: 0.3 });
      b.lump(0.25, 0, 0.1, 5, { color: 0x4a3828, at: [0, 0, 1.1], scale: [1, 1, 1.2] });
      for (let i = 0; i < 6; i++) b.cone(0.045, 0.24, 4, { color: 0x8a3a4a, at: [Math.sin(i * 1.05) * 0.24, Math.cos(i * 1.05) * 0.24, 0.85 + (i % 3) * 0.17], rot: [Math.cos(i * 1.05) * 0.2, 0, -i * 1.05] });
      return { base: [0, 0, 0.4], tip: [0, 0, 1.35] };
    case 'pistol':
      b.box(0.06, 0.16, 0.08, { color: 0x5a3b26, at: [0, -0.02, -0.02], rot: [0.5, 0, 0] });
      b.box(0.06, 0.07, 0.34, { color: 0x5a3b26, at: [0, 0.07, 0.17] });
      b.cyl(0.032, 0.04, 0.4, 6, { color: 0x9a8a5a, at: [0, 0.11, 0.24], rot: [Math.PI / 2, 0, 0] });
      return { base: [0, 0.1, 0.1], tip: [0, 0.1, 0.45] };
    default:
      throw new Error(`Unknown weapon model: ${id}`);
  }
}
