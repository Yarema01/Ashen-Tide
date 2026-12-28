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
      default:
        throw new Error(`No model for: ${id}`);
    }
  }
}
