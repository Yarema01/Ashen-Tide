import type { WeaponKind } from './types';

export interface TemperDef {
  id: string;
  name: string;
  desc: string;
  damage?: number;
  crit?: number;
  poise?: number;
  stamina?: number;
  leech?: number;
  proc?: number;
  parry?: number;
  guard?: number;
  gold: number;
  mats: Record<string, number>;
  flag: string;
}

/** What forging to each level costs. Index 0 is the step from +0 to +1. */
export const FORGE: { gold: number; ore: string; ores: number; parts: number }[] = [
  { gold: 30, ore: 'tideiron', ores: 2, parts: 1 },
  { gold: 55, ore: 'tideiron', ores: 4, parts: 2 },
  { gold: 90, ore: 'tideiron', ores: 6, parts: 3 },
  { gold: 150, ore: 'rootsilver', ores: 3, parts: 2 },
  { gold: 210, ore: 'rootsilver', ores: 5, parts: 3 },
  { gold: 280, ore: 'rootsilver', ores: 7, parts: 4 },
  { gold: 380, ore: 'ashsteel', ores: 3, parts: 2 },
  { gold: 480, ore: 'ashsteel', ores: 5, parts: 3 },
  { gold: 600, ore: 'ashsteel', ores: 7, parts: 4 },
  { gold: 800, ore: 'ashsteel', ores: 9, parts: 6 },
];

/** Monster part for +1 to +3, +4 to +6 and +7 to +10. */
export const FORGE_PARTS: Record<WeaponKind, [string, string, string]> = {
  longsword: ['chitin', 'fang', 'shadesteel'],
  twin: ['sailcloth', 'thornwood', 'lampglass'],
  great: ['chitin', 'thornwood', 'shadesteel'],
  harpoon: ['sailcloth', 'fang', 'shadesteel'],
  spear: ['chitin', 'thornwood', 'lampglass'],
};

/** A second rune fits once a weapon reaches this level. */
export const EXTRA_SLOT_AT = 5;

/** Weapons the smith makes from what bosses leave behind. */
export const RECIPES: Record<string, { gold: number; mats: Record<string, number>; flag: string }> = {
  cutlass: { gold: 220, mats: { brineheart: 1, tideiron: 6 }, flag: 'captain' },
  thornfangs: { gold: 420, mats: { heartwood: 1, rootsilver: 6 }, flag: 'mother' },
  lampbearer: { gold: 760, mats: { lampglass: 8, ashsteel: 6 }, flag: 'mother' },
  marlin: { gold: 640, mats: { heartwood: 1, rootsilver: 8, ashsteel: 4 }, flag: 'mother' },
  icebreaker: { gold: 700, mats: { rimeheart: 1, rimeiron: 8, whalebone: 6 }, flag: 'yrsa' },
  petrels: { gold: 620, mats: { whalebone: 10, rimeiron: 10, lampglass: 4 }, flag: 'yrsa' },
  hollownote: { gold: 900, mats: { choirbell: 1, blackpearl: 8, ashsteel: 6 }, flag: 'ilvane' },
  maelstrom: { gold: 1100, mats: { blackpearl: 12, rimeiron: 12, ashsteel: 8 }, flag: 'ilvane' },
};

/** Lower ore melted down into better ore. */
export const SMELT: { from: string; n: number; to: string; gold: number; flag?: string }[] = [
  { from: 'tideiron', n: 4, to: 'rootsilver', gold: 25, flag: 'captain' },
  { from: 'rootsilver', n: 4, to: 'ashsteel', gold: 60, flag: 'mother' },
  { from: 'ashsteel', n: 3, to: 'rimeiron', gold: 90, flag: 'yrsa' },
];

/** What work on an armour costs. Index 0 is the step from +0 to +1; `parts` are paid in the part of its weight. */
export const ARMOR_FORGE: { gold: number; ore: string; ores: number; parts: number }[] = [
  { gold: 60, ore: 'tideiron', ores: 3, parts: 2 },
  { gold: 120, ore: 'tideiron', ores: 5, parts: 3 },
  { gold: 220, ore: 'rootsilver', ores: 4, parts: 3 },
  { gold: 360, ore: 'rootsilver', ores: 6, parts: 4 },
  { gold: 560, ore: 'ashsteel', ores: 5, parts: 5 },
];
export const ARMOR_PARTS = { light: 'sailcloth', medium: 'fang', heavy: 'chitin' } as const;
/** Each level adds this share of the armour's own defence, plus a flat bit that helps the early ones. */
export const ARMOR_GAIN = { share: 0.12, flat: 2 };

/**
 * Tempers: one per weapon, worked into the steel. A new one replaces the old one.
 * The numbers are used by `deriveStats`; leave one out and it does nothing.
 */
export const TEMPERS: Record<string, TemperDef> = {
  fierce: { id: 'fierce', name: 'Fierce', desc: '+8% damage.', damage: 0.08, gold: 240, mats: { fang: 4, tideiron: 4 }, flag: 'captain' },
  keen: { id: 'keen', name: 'Keen', desc: '+7% chance of a critical hit.', crit: 0.07, gold: 240, mats: { sailcloth: 4, tideiron: 4 }, flag: 'captain' },
  weighted: { id: 'weighted', name: 'Weighted', desc: 'Knocks enemies off balance 25% sooner and wears shields down faster.', poise: 0.25, gold: 220, mats: { chitin: 5, tideiron: 4 }, flag: 'captain' },
  feathered: { id: 'feathered', name: 'Feathered', desc: 'Attacks cost 18% less stamina.', stamina: -0.18, gold: 220, mats: { thornwood: 3, sailcloth: 3 }, flag: 'captain' },
  thirsty: { id: 'thirsty', name: 'Thirsty', desc: 'Every blow gives back 2% of its damage as health.', leech: 0.02, gold: 520, mats: { shadesteel: 5, rootsilver: 5 }, flag: 'mother' },
  resonant: { id: 'resonant', name: 'Resonant', desc: 'Runes build up 30% faster.', proc: 0.3, gold: 520, mats: { lampglass: 4, rootsilver: 5 }, flag: 'mother' },
  watchful: { id: 'watchful', name: 'Watchful', desc: 'Widens the parry window by 0.03 s and blocking costs 15% less.', parry: 0.03, guard: -0.15, gold: 520, mats: { shadesteel: 4, lampglass: 3 }, flag: 'mother' },
};

/** Goods on the shelf. `flag` hides them until the story gets there. */
export const SMITH_STOCK: { t: 'weapon' | 'armor'; id: string; flag?: string }[] = [
  { t: 'weapon', id: 'twinblades' },
  { t: 'weapon', id: 'greatsword', flag: 'captain' },
  { t: 'armor', id: 'gullskin' },
  { t: 'armor', id: 'wardenmail' },
  { t: 'armor', id: 'anchorplate', flag: 'captain' },
  { t: 'weapon', id: 'whaler' },
  { t: 'weapon', id: 'pike' },
  { t: 'armor', id: 'petrelwrap', flag: 'mother' },
];

/** Ore for sale, so a bad run of luck never blocks the forge. */
export const ORE_STOCK: { id: string; price: number; flag?: string }[] = [
  { id: 'tideiron', price: 18 },
  { id: 'rootsilver', price: 45, flag: 'captain' },
  { id: 'ashsteel', price: 90, flag: 'mother' },
  { id: 'rimeiron', price: 140, flag: 'yrsa' },
];

/** Charges Pell can add to the flask, on top of those found. */
export const FLASK_CHARGES = [120, 300, 600];
export const FLASK_POTENCY: { gold: number; mats: Record<string, number> }[] = [
  { gold: 80, mats: { sailcloth: 4 } },
  { gold: 200, mats: { thornwood: 4 } },
  { gold: 420, mats: { lampglass: 4 } },
];
/** Three runes of one kind and this much gold make one of the next tier. */
export const FUSE_COST: Record<number, number> = { 1: 60, 2: 180 };
export const FUSE_COUNT = 3;

/** Gold per level to forget every skill. */
export const RESPEC_PER_LEVEL = 12;
