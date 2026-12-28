import type { ArmorDef, ConsumableDef, MaterialDef, RuneDef, RuneElement } from './types';

export const MATERIALS: Record<string, MaterialDef> = {
  tideiron: { id: 'tideiron', name: 'Tide Iron', desc: 'Rust-red ore the sea throws back. Used for +1 to +3.', icon: 'ore', color: '#b5674a' },
  rootsilver: { id: 'rootsilver', name: 'Root Silver', desc: 'Pale metal drawn up by old roots. Used for +4 to +6.', icon: 'ore', color: '#a9c9bd' },
  ashsteel: { id: 'ashsteel', name: 'Ash Steel', desc: 'Steel that remembers the great lamp. Used for +7 to +10.', icon: 'ore', color: '#8d86c9' },
  chitin: { id: 'chitin', name: 'Crab Chitin', desc: 'Hard plate from a reef crab.', icon: 'shell', color: '#d8724f' },
  sailcloth: { id: 'sailcloth', name: 'Drowned Sailcloth', desc: 'Never quite dries.', icon: 'cloth', color: '#9fb8b4' },
  fang: { id: 'fang', name: 'Wolf Fang', desc: 'Still sharp.', icon: 'fang', color: '#e6dcc0' },
  thornwood: { id: 'thornwood', name: 'Thornwood', desc: 'It bleeds sap when cut.', icon: 'wood', color: '#6f8f4a' },
  shadesteel: { id: 'shadesteel', name: 'Shade Steel', desc: 'A splinter of a shadow knight. Cold to hold.', icon: 'shard', color: '#7a6bd0' },
  lampglass: { id: 'lampglass', name: 'Lamp Glass', desc: 'A chip of the great lens.', icon: 'glass', color: '#ffd27a' },
  rimeiron: { id: 'rimeiron', name: 'Rime Iron', desc: 'So cold that it burns. The White Reach is full of it.', icon: 'ore', color: '#9fd8f0' },
  whalebone: { id: 'whalebone', name: 'Whalebone', desc: 'Carved with the names of a crew.', icon: 'fang', color: '#efe6cf' },
  blackpearl: { id: 'blackpearl', name: 'Black Pearl', desc: 'From the drowned streets of Vael. It hums against your teeth.', icon: 'shell', color: '#8f7fc4' },
  rimeheart: { id: 'rimeheart', name: 'Rime Heart', desc: 'Taken from Yrsa, the White Harpooner. It will not melt.', icon: 'heart', color: '#9fe0ff' },
  choirbell: { id: 'choirbell', name: 'Choir Bell', desc: 'Taken from Queen Ilvane. Nobody has rung it since.', icon: 'heart', color: '#c7a0ff' },
  brineheart: { id: 'brineheart', name: 'Brine Heart', desc: 'Taken from the Drowned Captain. It still beats, slowly.', icon: 'heart', color: '#4fb3b0' },
  heartwood: { id: 'heartwood', name: 'Living Heartwood', desc: 'Taken from the Mother of Thorns.', icon: 'heart', color: '#a5c04a' },
};

const ELEMENT_TEXT: Record<RuneElement, (power: number) => string> = {
  fire: (p) => `Hits set enemies alight for ${p} damage per second per stack.`,
  frost: (p) => `Hits chill and slow. At full chill the enemy freezes. ${p}% bonus damage to frozen enemies.`,
  poison: (p) => `Hits poison for ${p} damage per second per stack. Poisoned enemies hit softer.`,
  lightning: (p) => `Every fourth hit arcs to nearby enemies for ${p}% weapon damage.`,
};

const RUNE_NAMES: Record<RuneElement, string> = { fire: 'Ember', frost: 'Rime', poison: 'Venom', lightning: 'Storm' };
const RUNE_POWER: Record<RuneElement, [number, number, number]> = {
  fire: [2.4, 4.2, 7],
  frost: [20, 35, 55],
  poison: [1.6, 2.9, 5],
  lightning: [55, 80, 115],
};
const NUMERAL = ['I', 'II', 'III'];

export const RUNES: Record<string, RuneDef> = {};
for (const element of ['fire', 'frost', 'poison', 'lightning'] as RuneElement[]) {
  for (const tier of [1, 2, 3] as const) {
    const power = RUNE_POWER[element][tier - 1];
    const id = `${element}${tier}`;
    RUNES[id] = { id, name: `${RUNE_NAMES[element]} Rune ${NUMERAL[tier - 1]}`, element, tier, power, desc: ELEMENT_TEXT[element](power) };
  }
}

export const ARMORS: Record<string, ArmorDef> = {
  castaway: { id: 'castaway', name: 'Castaway Coat', weight: 'light', defense: 6, dodgeDistance: 1.05, dodgeStamina: 0.95, moveSpeed: 1.02, staminaRegen: 1.05, poise: 0, desc: 'Salt-stiff wool. Better than nothing.', colors: { cloth: 0x4d5a63, plate: 0x6d5b49, trim: 0xb23a32 } },
  gullskin: { id: 'gullskin', name: 'Gullskin Leathers', weight: 'light', defense: 14, dodgeDistance: 1.14, dodgeStamina: 0.82, moveSpeed: 1.06, staminaRegen: 1.14, poise: 0, desc: 'Light. Long, cheap dodges and quick breath.', price: 160, colors: { cloth: 0x2f4650, plate: 0x8a6f4e, trim: 0xc9553f } },
  wardenmail: { id: 'wardenmail', name: 'Tidewarden Mail', weight: 'medium', defense: 30, dodgeDistance: 1, dodgeStamina: 1, moveSpeed: 1, staminaRegen: 1, poise: 8, desc: 'Medium. The order wore this when there was an order.', price: 240, colors: { cloth: 0x2c3f5c, plate: 0x8c9aa3, trim: 0xc8403a } },
  anchorplate: { id: 'anchorplate', name: 'Anchor Plate', weight: 'heavy', defense: 54, dodgeDistance: 0.8, dodgeStamina: 1.22, moveSpeed: 0.92, staminaRegen: 0.88, poise: 24, desc: 'Heavy. You will not be moved. You will also not move much.', price: 360, colors: { cloth: 0x3a3330, plate: 0x59636b, trim: 0xd08a3c } },
  ashencloak: { id: 'ashencloak', name: 'Ashen Cloak', weight: 'light', defense: 32, dodgeDistance: 1.2, dodgeStamina: 0.75, moveSpeed: 1.08, staminaRegen: 1.2, poise: 4, desc: 'Light. Cut from the coat of someone who climbed this far before.', colors: { cloth: 0x4a4650, plate: 0x7d7487, trim: 0xe0a14a } },
  lampguard: { id: 'lampguard', name: 'Lampguard Harness', weight: 'heavy', defense: 82, dodgeDistance: 0.85, dodgeStamina: 1.15, moveSpeed: 0.94, staminaRegen: 0.92, poise: 32, desc: 'Heavy. The brass is warm where the lamp once shone on it.', colors: { cloth: 0x2d2a35, plate: 0xa88446, trim: 0xe8c070 } },
  petrelwrap: { id: 'petrelwrap', name: 'Petrel Wrap', weight: 'light', defense: 48, dodgeDistance: 1.22, dodgeStamina: 0.72, moveSpeed: 1.1, staminaRegen: 1.24, poise: 6, desc: 'Light. Feathers and oilskin. The wind does half the work.', price: 620, colors: { cloth: 0x39424e, plate: 0x9fa9b4, trim: 0xe5d9b0 } },
  rimecoat: { id: 'rimecoat', name: 'Rimecoat', weight: 'medium', defense: 78, dodgeDistance: 1.04, dodgeStamina: 0.94, moveSpeed: 1.02, staminaRegen: 1.06, poise: 18, desc: 'Medium. White fur over iron rings, sewn for a harpooner.', colors: { cloth: 0xb8c6cf, plate: 0x6f8794, trim: 0x4fa8c8 } },
  choirplate: { id: 'choirplate', name: 'Choir Plate', weight: 'heavy', defense: 118, dodgeDistance: 0.88, dodgeStamina: 1.12, moveSpeed: 0.95, staminaRegen: 0.95, poise: 40, desc: 'Heavy. The palace guard of Vael stood in this until the sea came, and after.', colors: { cloth: 0x2f2748, plate: 0x5d7f86, trim: 0xc7a0ff } },
};

export const ITEMS: Record<string, ConsumableDef> = {
  sharpeye: { id: 'sharpeye', name: 'Hawk Drops', desc: '+15% chance of a critical hit for 40 seconds.', icon: 'vial', color: '#f0d060', price: 60, effect: { t: 'buff', stat: 'crit', amount: 0.15, time: 40 } },
  fury: { id: 'fury', name: 'Fury Tonic', desc: '+25% damage for 40 seconds.', icon: 'vial', color: '#e0563f', price: 45, effect: { t: 'buff', stat: 'damage', amount: 0.25, time: 40 } },
  ironskin: { id: 'ironskin', name: 'Ironskin Tonic', desc: '30% less damage taken for 40 seconds.', icon: 'vial', color: '#9aa7b0', price: 45, effect: { t: 'buff', stat: 'defense', amount: 0.3, time: 40 } },
  galewater: { id: 'galewater', name: 'Galewater', desc: 'Stamina returns 60% faster for 40 seconds.', icon: 'vial', color: '#59c2a5', price: 40, effect: { t: 'buff', stat: 'stamina', amount: 0.6, time: 40 } },
  bitterroot: { id: 'bitterroot', name: 'Bitterroot Draught', desc: 'Cures poison, burning and chill at once.', icon: 'vial', color: '#b9c65a', price: 25, effect: { t: 'cleanse' } },
};
