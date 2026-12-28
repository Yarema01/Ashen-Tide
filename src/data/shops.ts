import type { WeaponKind } from './types';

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
};

/** A second rune fits once a weapon reaches this level. */
export const EXTRA_SLOT_AT = 5;

/** Weapons the smith makes from what bosses leave behind. */
export const RECIPES: Record<string, { gold: number; mats: Record<string, number>; flag: string }> = {
  cutlass: { gold: 220, mats: { brineheart: 1, tideiron: 6 }, flag: 'captain' },
  thornfangs: { gold: 420, mats: { heartwood: 1, rootsilver: 6 }, flag: 'mother' },
  lampbearer: { gold: 760, mats: { lampglass: 8, ashsteel: 6 }, flag: 'mother' },
};

/** Goods on the shelf. `flag` hides them until the story gets there. */
export const SMITH_STOCK: { t: 'weapon' | 'armor'; id: string; flag?: string }[] = [
  { t: 'weapon', id: 'twinblades' },
  { t: 'weapon', id: 'greatsword', flag: 'captain' },
  { t: 'armor', id: 'gullskin' },
  { t: 'armor', id: 'wardenmail' },
  { t: 'armor', id: 'anchorplate', flag: 'captain' },
];

/** Ore for sale, so a bad run of luck never blocks the forge. */
export const ORE_STOCK: { id: string; price: number; flag?: string }[] = [
  { id: 'tideiron', price: 18 },
  { id: 'rootsilver', price: 45, flag: 'captain' },
  { id: 'ashsteel', price: 90, flag: 'mother' },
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
