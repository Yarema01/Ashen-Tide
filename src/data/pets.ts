import type { PetDef } from './types';

/** Animals that can walk along. They cannot be hurt. Tune them here. */
export const PETS: Record<string, PetDef> = {
  gull: {
    id: 'gull', name: 'Biscuit', kind: 'Gull', desc: 'Flies out for dropped gold and brings it back. Pecks at whoever you are fighting.', icon: 'gull',
    speed: 9.5, fly: 1.7, fetch: 13, dmg: 0.16, every: 1.5, taunt: 0,
  },
  hound: {
    id: 'hound', name: 'Barnacle', kind: 'Dog', desc: 'Bites hard, and barks until an enemy turns away from you. Fetches only what lies close.', icon: 'hound',
    speed: 7.6, fly: 0, fetch: 6, dmg: 0.3, every: 2, taunt: 2.2,
  },
};
