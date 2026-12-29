import { Mother, Thornling, Wisp, Wolf } from './beasts';
import { Crab, Dummy } from './creatures';
import { humanoid, type HumanoidSpec } from './humanoid';
import { kayKitHero, kayKitReady } from './kaykit';
import type { ActorModel, Gear, ModelProvider } from './provider';

const HERO: HumanoidSpec = {
  scale: 1, bulk: 1, stance: 'sword', skin: 0xe0b08c, cloth: 0x4d5a63, cloth2: 0x3d434b, plate: 0x8c9aa3, trim: 0xb23a32,
  head: 'hero', coat: true, armor: 'light', scarf: 0xb9352c,
};

/** Ice that has grown over shoulders and back. */
const frost: HumanoidSpec['extra'] = (b) => {
  for (const [n, sd] of [['L', 1], ['R', -1]] as const) {
    b.on(`arm${n}`);
    for (let i = 0; i < 3; i++) b.oct(0.07 + i * 0.012, { color: 0xc4ecfa, at: [0.1 * sd, 0.1 + i * 0.03, -0.08 + i * 0.08], scale: [0.6, 2.1, 0.6], rot: [(i - 1) * 0.3, 0, -0.5 * sd], glow: 0.3 });
  }
  b.on('spine');
  for (let i = 0; i < 4; i++) b.oct(0.08, { color: 0xc4ecfa, at: [(i - 1.5) * 0.12, 0.42 + (i % 2) * 0.08, -0.24], scale: [0.6, 2.4, 0.6], rot: [-0.7, 0, -(i - 1.5) * 0.3], glow: 0.3 });
};

const HUMANOIDS: Record<string, HumanoidSpec> = {
  sailor: {
    scale: 1, bulk: 1.05, stance: 'hunch', skin: 0x7fa39a, cloth: 0x8ea39d, cloth2: 0x3f5058, plate: 0x6d7a78, trim: 0x9a5b45,
    head: 'sailor', eyes: { color: 0x9ff5e0, glow: 2.4 }, weaponR: 'rustsword',
  },
  harpooner: {
    scale: 1, bulk: 0.95, stance: 'spear', skin: 0x86a89a, cloth: 0x5d6f63, cloth2: 0x39443f, plate: 0x6d7a78, trim: 0xc2a45a,
    head: 'bandana', eyes: { color: 0x9ff5e0, glow: 2.4 }, weaponR: 'harpoon',
  },
  bosun: {
    scale: 1.18, bulk: 1.35, stance: 'hunch', skin: 0x759a8e, cloth: 0x54453a, cloth2: 0x2f3638, plate: 0x7d6a50, trim: 0xb07a3c,
    head: 'bosun', eyes: { color: 0xffc27a, glow: 2.4 }, weaponR: 'rustsword', weaponScale: 1.25, shield: 'hatch',
  },
  archer: {
    scale: 1.02, bulk: 0.9, stance: 'bow', skin: 0x8f8a62, cloth: 0xa8602f, cloth2: 0x6e3f28, plate: 0x7d6238, trim: 0xd9a441,
    head: 'hood', eyes: { color: 0xd4ff6a, glow: 2.6 }, coat: true, weaponL: 'bow',
    extra: (b) => {
      b.on('spine');
      b.cyl(0.09, 0.07, 0.5, 6, { color: 0x5a4632, at: [-0.1, 0.25, -0.2], rot: [0, 0, 0.35] });
      for (let i = 0; i < 4; i++) b.box(0.02, 0.2, 0.02, { color: 0xa33c54, at: [-0.23 + i * 0.03, 0.56, -0.2 + (i % 2) * 0.04], rot: [0, 0, 0.35] });
      for (const x of [-1, 1]) for (let i = 0; i < 3; i++) b.box(0.13, 0.02, 0.26, { color: 0x6b8a3c, at: [0.27 * x, 0.46 - i * 0.05, -0.05 + i * 0.05], rot: [0.5 - i * 0.3, 0.5 * x, -0.5 * x], sway: 0.2 });
    },
  },
  brute: {
    scale: 1.5, bulk: 1.55, stance: 'hunch', skin: 0x5a4632, cloth: 0x4d3c2a, cloth2: 0x3a2d20, plate: 0x6a5238, trim: 0x6b8a3c,
    head: 'bark', eyes: { color: 0xffb04a, glow: 3 }, weaponR: 'club',
    extra: (b) => {
      for (const [n, sd] of [['L', 1], ['R', -1]] as const) {
        b.on(`arm${n}`);
        b.lump(0.24, 0, 0.12, 3, { color: 0x6a5238, at: [0.06 * sd, 0.05, 0], shade: 0.3 });
        b.lump(0.17, 0, 0.12, 5, { color: 0x6b8a3c, at: [0.08 * sd, 0.18, -0.03], scale: [1.2, 0.5, 1.2] });
        for (let i = 0; i < 2; i++) b.cone(0.05, 0.34, 4, { color: 0x3a2d20, at: [0.16 * sd, 0.2, -0.08 + i * 0.16], rot: [i ? 0.5 : -0.5, 0, -0.7 * sd] });
        b.on(`fore${n}`);
        b.lump(0.15, 0, 0.12, 6, { color: 0x6a5238, at: [0, -0.16, 0], scale: [1, 1.4, 1] });
      }
      b.on('spine');
      b.lump(0.36, 0, 0.12, 8, { color: 0x5a4632, at: [0, 0.32, -0.12], scale: [1.15, 0.9, 0.8], shade: 0.3 });
      for (let i = 0; i < 4; i++) b.lump(0.11, 0, 0.1, i, { color: i % 2 ? 0x57c9b0 : 0x6b8a3c, at: [(i - 1.5) * 0.18, 0.5, -0.3], scale: [1, 0.45, 1], glow: i % 2 ? 0.9 : 0 });
    },
  },
  shade: {
    scale: 1.06, bulk: 1.12, stance: 'sword', skin: 0x1c1a28, cloth: 0x2c2942, cloth2: 0x1f1d30, plate: 0x484370, trim: 0xb79cff,
    head: 'knight', eyes: { color: 0xc4b0ff, glow: 3 }, armor: 'heavy', cape: 0x3c2f6e, weaponR: 'shadowsword', shield: 'tower',
  },
  lancer: {
    scale: 1.08, bulk: 0.96, stance: 'spear', skin: 0x1c1a28, cloth: 0x4a2a52, cloth2: 0x221c30, plate: 0x6e4a80, trim: 0xf0a8ff,
    head: 'knight', eyes: { color: 0xf0b0ff, glow: 3 }, armor: 'medium', coat: true, weaponR: 'lance',
  },
  sentinel: {
    scale: 1.45, bulk: 1.3, stance: 'great', skin: 0x24222e, cloth: 0x2a2838, cloth2: 0x1e1c2a, plate: 0x3e3a56, trim: 0xffb46a,
    head: 'knight', eyes: { color: 0xffb46a, glow: 3.4 }, armor: 'heavy', cape: 0x2c2848, weaponR: 'shadowgreat',
    extra: (b) => {
      for (const [n, sd] of [['L', 1], ['R', -1]] as const) {
        b.on(`arm${n}`);
        for (let i = 0; i < 3; i++) b.cone(0.07, 0.3, 4, { color: 0x565278, at: [0.12 * sd, 0.16, -0.1 + i * 0.1], rot: [0, 0, -0.7 * sd] });
      }
      // A dead lamp hangs where the heart would be.
      b.on('spine');
      b.oct(0.13, { color: 0xffb46a, at: [0, 0.32, 0.24], glow: 1.8, scale: [0.8, 1.2, 0.5] });
    },
  },
  keeper: {
    scale: 1.34, bulk: 1.08, stance: 'sword', skin: 0x3a2c26, cloth: 0x6d4a34, cloth2: 0x3b3230, plate: 0x9a8a72, trim: 0xffb84e,
    head: 'keeper', eyes: { color: 0xffd98a, glow: 4 }, coat: true, armor: 'medium', cape: 0x5a2f28, weaponR: 'keepersword', weaponScale: 1.1,
    extra: (b) => {
      // Light shows through where the lamp has burned him.
      b.on('spine');
      for (let i = 0; i < 6; i++) b.box(0.03, 0.16 + (i % 3) * 0.06, 0.02, { color: 0xffb04a, at: [(i - 2.5) * 0.07, 0.24 + ((i * 5) % 4) * 0.05, 0.19], rot: [0, 0, (i % 2 ? 1 : -1) * 0.5], glow: 2.4 });
      for (const [n, sd] of [['L', 1], ['R', -1]] as const) {
        b.on(`fore${n}`);
        for (let i = 0; i < 3; i++) b.box(0.02, 0.13, 0.02, { color: 0xffb04a, at: [0.07 * sd, -0.08 - i * 0.08, (i - 1) * 0.04], rot: [0.4 * (i - 1), 0, 0.3], glow: 2.4 });
      }
    },
  },
  // ---------------------------------------------------------------- the ice
  whaleman: {
    scale: 1.02, bulk: 1.12, stance: 'spear', skin: 0x9fc0cc, cloth: 0x6a7680, cloth2: 0x3f4a54, plate: 0x8fa4ae, trim: 0xd8d2bc,
    head: 'hood', eyes: { color: 0x9fe8ff, glow: 2.8 }, coat: true, weaponR: 'whaler', extra: frost,
  },
  wight: {
    scale: 1.42, bulk: 1.4, stance: 'great', skin: 0x86aebd, cloth: 0x4d6472, cloth2: 0x33444f, plate: 0x9fc4d2, trim: 0xe2f4fa,
    head: 'knight', eyes: { color: 0x9ff0ff, glow: 3.4 }, armor: 'heavy', cape: 0x5d7684, weaponR: 'shadowgreat', extra: frost,
  },
  yrsa: {
    scale: 1.4, bulk: 1.05, stance: 'spear', skin: 0xbcd4dc, cloth: 0xd8e2e4, cloth2: 0x5f7480, plate: 0x7f9aa8, trim: 0x3f8fb0,
    head: 'trainer', hair: 0xf2f6f7, eyes: { color: 0x9ff0ff, glow: 3.6 }, coat: true, armor: 'medium', cape: 0xe6eef0, weaponR: 'icebreaker', weaponScale: 1.15, extra: frost,
  },
  // ---------------------------------------------------------------- the sunken city
  acolyte: {
    scale: 1, bulk: 0.88, stance: 'proud', skin: 0x7fa8b0, cloth: 0x4b3a78, cloth2: 0x2f2748, plate: 0x6fa0a4, trim: 0xc7a0ff,
    head: 'hood', eyes: { color: 0xd9b8ff, glow: 3 }, coat: true, cape: 0x3b2d60,
  },
  choirguard: {
    scale: 1.08, bulk: 1.16, stance: 'sword', skin: 0x24333c, cloth: 0x33285a, cloth2: 0x221c3a, plate: 0x5d8a90, trim: 0xc7a0ff,
    head: 'knight', eyes: { color: 0xd9b8ff, glow: 3 }, armor: 'heavy', cape: 0x33285a, weaponR: 'shadowsword', shield: 'tower',
  },
  templar: {
    scale: 1.46, bulk: 1.38, stance: 'great', skin: 0x24333c, cloth: 0x2b2350, cloth2: 0x1c1834, plate: 0x4f7c84, trim: 0xe0c070,
    head: 'knight', eyes: { color: 0xffe0a0, glow: 3 }, armor: 'heavy', cape: 0x2b2350, weaponR: 'maelstrom',
    extra: (b) => {
      // A bell is chained across the chest.
      b.on('spine');
      b.cone(0.17, 0.26, 8, { color: 0xc9a24a, at: [0, 0.26, 0.26] });
      b.torus(0.17, 0.02, 10, { color: 0xe0c070, at: [0, 0.13, 0.26], rot: [Math.PI / 2, 0, 0] });
    },
  },
  ilvane: {
    scale: 1.42, bulk: 0.92, stance: 'proud', skin: 0xa8c8cc, cloth: 0x6a4fa8, cloth2: 0x3b2d60, plate: 0x8fc0c0, trim: 0xe4ccff,
    head: 'trainer', hair: 0x2c4c58, eyes: { color: 0xe4ccff, glow: 4 }, coat: true, armor: 'light', cape: 0x553d8c, weaponR: 'hollownote', weaponScale: 1.2,
    extra: (b) => {
      b.on('head');
      for (let i = 0; i < 7; i++) {
        const a = (i - 3) * 0.42;
        b.cone(0.028, 0.26 - Math.abs(i - 3) * 0.03, 4, { color: 0xe4ccff, at: [Math.sin(a) * 0.17, 0.36, Math.cos(a) * 0.12 - 0.02], rot: [Math.cos(a) * 0.25, 0, -Math.sin(a) * 0.4], glow: 1.6 });
      }
      b.on('spine');
      for (const x of [-1, 1]) for (let i = 0; i < 3; i++) b.box(0.05, 0.42 - i * 0.08, 0.02, { color: i % 2 ? 0x8fc0c0 : 0xc7a0ff, at: [(0.28 + i * 0.1) * x, 0.5 + i * 0.04, -0.2], rot: [-0.4, 0, -(0.5 + i * 0.25) * x], glow: 0.7, sway: 0.15 });
    },
  },
  /** The Keeper once the fire has gone out of him. */
  halden: {
    scale: 1.12, bulk: 1, stance: 'proud', skin: 0xb79a80, cloth: 0x5c463a, cloth2: 0x3b3230, plate: 0x8a7d6a, trim: 0x9a7a48,
    head: 'trainer', hair: 0xcfc9bd, coat: true, armor: 'light', cape: 0x4a2f2a,
  },
  // ---------------------------------------------------------------- Saltmere
  smith: { scale: 1.06, bulk: 1.2, stance: 'proud', skin: 0xb98360, cloth: 0x7a4a34, cloth2: 0x3b3a3c, plate: 0x6d5b49, trim: 0xc98a4a, head: 'smith', armor: 'light' },
  alchemist: { scale: 0.97, bulk: 0.92, stance: 'proud', skin: 0xe3bd9b, cloth: 0x4f6b5e, cloth2: 0x3d4a44, plate: 0x7d8a6a, trim: 0xb9c65a, head: 'alchemist', coat: true },
  trainer: { scale: 1.04, bulk: 1.06, stance: 'sword', skin: 0xd0a07c, cloth: 0x3f5a72, cloth2: 0x33383f, plate: 0x8c9aa3, trim: 0xd9b04c, head: 'trainer', armor: 'medium', cape: 0x2f4a5e, weaponR: 'longsword' },
  fisher: { scale: 0.98, bulk: 1, stance: 'hunch', skin: 0xcf9d7a, cloth: 0x8a7a58, cloth2: 0x4a5058, plate: 0x6d5b49, trim: 0x9a5b45, head: 'villager', hair: 0xb9b4aa },
  child: { scale: 0.66, bulk: 1.05, stance: 'proud', skin: 0xe6bf9e, cloth: 0xa85a48, cloth2: 0x5a6470, plate: 0x6d5b49, trim: 0xd9b04c, head: 'villager', hair: 0x7a4a2c },
  // ---------------------------------------------------------------- Gullrock
  hesk: {
    scale: 1.02, bulk: 1.14, stance: 'hunch', skin: 0xa8704e, cloth: 0xc9973a, cloth2: 0x46505a, plate: 0x6d5b49, trim: 0xb8863a, head: 'villager', coat: true, scarf: 0x3f7f8a,
  },
  ilka: {
    scale: 0.95, bulk: 0.94, stance: 'proud', skin: 0xe6bf9e, cloth: 0x7f8f5a, cloth2: 0x5a4a3a, plate: 0x6d5b49, trim: 0xd9b04c, head: 'hero', hair: 0xb5562c, coat: true, armor: 'light',
    extra: (b) => {
      // One of the four thousand sits on a shoulder.
      b.on('spine');
      b.lump(0.11, 1, 0.03, 4, { color: 0xf0f2ee, at: [0.31, 0.6, 0], scale: [0.8, 0.8, 1.35] });
      b.ico(0.065, 1, { color: 0xf6f7f4, at: [0.31, 0.72, 0.12] });
      b.cone(0.022, 0.09, 4, { color: 0xe8a030, at: [0.31, 0.71, 0.21], rot: [Math.PI / 2, 0, 0] });
      for (const x of [-1, 1]) b.box(0.03, 0.09, 0.26, { color: 0x8f9aa2, at: [0.31 + 0.085 * x, 0.61, -0.04], rot: [0.2, 0, 0] });
    },
  },
  ketil: {
    scale: 1.03, bulk: 1.05, stance: 'spear', skin: 0xc99a7c, cloth: 0x54656f, cloth2: 0x3b434a, plate: 0x8a7d6a, trim: 0x9a5b45, head: 'smith', hair: 0xe4e2da, coat: true, cape: 0x8d8674, weaponR: 'whaler',
  },
  brannagh: {
    scale: 1.14, bulk: 1.3, stance: 'proud', skin: 0xc98f6c, cloth: 0x7a2f2c, cloth2: 0x33302e, plate: 0x77695a, trim: 0xd9b04c, head: 'trainer', hair: 0x8a3a20, armor: 'medium',
  },
  corvin: {
    scale: 1.05, bulk: 0.84, stance: 'hunch', skin: 0xd8b296, cloth: 0x4b4470, cloth2: 0x35323f, plate: 0x6d5b49, trim: 0xd9c27a, head: 'alchemist', hair: 0x8f8b86, coat: true,
    extra: (b) => {
      // A book that is always open.
      b.on('handL');
      for (const x of [-1, 1]) {
        b.box(0.16, 0.025, 0.24, { color: 0x6b3b2c, at: [0.085 * x, -0.03, 0.1], rot: [0, 0, 0.22 * x] });
        b.box(0.14, 0.03, 0.21, { color: 0xf0e8d2, at: [0.08 * x, 0, 0.1], rot: [0, 0, 0.22 * x] });
      }
    },
  },
  wrecker: {
    scale: 1.55, bulk: 1.25, stance: 'proud', skin: 0xb98360, cloth: 0x6e1f22, cloth2: 0x2a2226, plate: 0x59636b, trim: 0xe8a13c,
    head: 'captain', eyes: { color: 0xff6a3c, glow: 3.4 }, coat: true, armor: 'medium', cape: 0x3a1416, weaponR: 'cutlass', weaponL: 'pistol', weaponScale: 1.25,
  },
  huntress: {
    scale: 1.35, bulk: 0.95, stance: 'spear', skin: 0xdcd8cc, cloth: 0xc9d4bd, cloth2: 0x4f5e45, plate: 0x8f9c80, trim: 0xe8e2c0,
    head: 'trainer', hair: 0xf4f1e0, eyes: { color: 0xc8ff8a, glow: 3.6 }, coat: true, armor: 'light', cape: 0x6f8060, weaponR: 'palespear', weaponScale: 1.2,
  },
  captain: {
    scale: 1.5, bulk: 1.12, stance: 'proud', skin: 0x7fb0a6, cloth: 0x2a3f55, cloth2: 0x2a2a30, plate: 0xb7923f, trim: 0xd9b04c,
    head: 'captain', eyes: { color: 0x8dfff0, glow: 3.2 }, coat: true, armor: 'light', cape: 0x22384a, weaponR: 'cutlass', weaponL: 'pistol', weaponScale: 1.15,
  },
};

/** Builds every character from simple shapes in code. */
export class ProceduralModels implements ModelProvider {
  actor(id: string, gear?: Gear): ActorModel {
    if (id === 'hero') {
      if (kayKitReady()) return kayKitHero(gear);
      if (!gear) return humanoid('hero', { ...HERO, weaponR: 'longsword' });
      const a = gear.armor;
      return humanoid('hero', { ...HERO, armor: a.weight, cloth: a.cloth, plate: a.plate, trim: a.trim, bulk: a.weight === 'heavy' ? 1.12 : 1 }, gear);
    }
    const h = HUMANOIDS[id];
    if (h) return humanoid(id, h);
    switch (id) {
      case 'dummy':
        return new Dummy();
      case 'crab':
        return new Crab();
      case 'reefking':
        return new Crab(true);
      case 'wolf':
        return new Wolf();
      case 'icehound':
        return new Wolf('icehound', { fur: 0xb4c6d2, dark: 0x5d7c92, pale: 0xe9f2f5, eye: 0x7fe0ff });
      case 'rimecrab':
        return new Crab(false, true);
      case 'jelly':
        return new Wisp('jelly', { cloth: 0x3f8f98, deep: 0x2a6474, skin: 0x5fb6b8, light: 0x8ff4ff, brass: 0x3f7f8a, spark: 0xffa8e0 });
      case 'thornling':
        return new Thornling();
      case 'wisp':
        return new Wisp();
      case 'mother':
        return new Mother();
      default:
        throw new Error(`No model for: ${id}`);
    }
  }
}
