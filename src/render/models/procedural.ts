import { Crab, Dummy } from './creatures';
import { humanoid, type HumanoidSpec } from './humanoid';
import type { ActorModel, Gear, ModelProvider } from './provider';

const HERO: HumanoidSpec = {
  scale: 1, bulk: 1, stance: 'sword', skin: 0xe0b08c, cloth: 0x4d5a63, cloth2: 0x3d434b, plate: 0x8c9aa3, trim: 0xb23a32,
  head: 'hero', coat: true, armor: 'light', scarf: 0xb9352c,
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
  // ---------------------------------------------------------------- Saltmere
  smith: { scale: 1.06, bulk: 1.2, stance: 'proud', skin: 0xb98360, cloth: 0x7a4a34, cloth2: 0x3b3a3c, plate: 0x6d5b49, trim: 0xc98a4a, head: 'smith', armor: 'light' },
  alchemist: { scale: 0.97, bulk: 0.92, stance: 'proud', skin: 0xe3bd9b, cloth: 0x4f6b5e, cloth2: 0x3d4a44, plate: 0x7d8a6a, trim: 0xb9c65a, head: 'alchemist', coat: true },
  trainer: { scale: 1.04, bulk: 1.06, stance: 'sword', skin: 0xd0a07c, cloth: 0x3f5a72, cloth2: 0x33383f, plate: 0x8c9aa3, trim: 0xd9b04c, head: 'trainer', armor: 'medium', cape: 0x2f4a5e, weaponR: 'longsword' },
  fisher: { scale: 0.98, bulk: 1, stance: 'hunch', skin: 0xcf9d7a, cloth: 0x8a7a58, cloth2: 0x4a5058, plate: 0x6d5b49, trim: 0x9a5b45, head: 'villager', hair: 0xb9b4aa },
  child: { scale: 0.66, bulk: 1.05, stance: 'proud', skin: 0xe6bf9e, cloth: 0xa85a48, cloth2: 0x5a6470, plate: 0x6d5b49, trim: 0xd9b04c, head: 'villager', hair: 0x7a4a2c },
  captain: {
    scale: 1.5, bulk: 1.12, stance: 'proud', skin: 0x7fb0a6, cloth: 0x2a3f55, cloth2: 0x2a2a30, plate: 0xb7923f, trim: 0xd9b04c,
    head: 'captain', eyes: { color: 0x8dfff0, glow: 3.2 }, coat: true, armor: 'light', cape: 0x22384a, weaponR: 'cutlass', weaponL: 'pistol', weaponScale: 1.15,
  },
};

/** Builds every character from simple shapes in code. */
export class ProceduralModels implements ModelProvider {
  actor(id: string, gear?: Gear): ActorModel {
    if (id === 'hero') {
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
      default:
        throw new Error(`No model for: ${id}`);
    }
  }
}
