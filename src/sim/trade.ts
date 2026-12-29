import { DYES } from '../data/dyes';
import { tr } from '../i18n';
import { BALANCE } from '../data/balance';
import { ARMORS, ITEMS, RUNES } from '../data/items';
import { ARMOR_FORGE, ARMOR_PARTS, EXTRA_SLOT_AT, FLASK_CHARGES, FLASK_POTENCY, FORGE, FORGE_PARTS, FUSE_COST, FUSE_COUNT, ORE_STOCK, RECIPES, RESPEC_PER_LEVEL, SMELT, TEMPERS } from '../data/shops';
import { SKILLS } from '../data/skills';
import type { TreeId } from '../data/types';
import { WEAPONS } from '../data/weapons';
import { addCount, hasFlag, rank, type Profile, type WeaponItem } from './profile';

/** Everything a player can do between fights. Each action checks its own cost and returns whether it happened. */

export interface Cost {
  gold: number;
  mats: Record<string, number>;
}

export const canPay = (p: Profile, c: Cost): boolean => p.gold >= c.gold && Object.entries(c.mats).every(([id, n]) => (p.materials[id] ?? 0) >= n);

function pay(p: Profile, c: Cost): boolean {
  if (!canPay(p, c)) return false;
  p.gold -= c.gold;
  for (const [id, n] of Object.entries(c.mats)) addCount(p.materials, id, -n);
  return true;
}

// ------------------------------------------------------------------ weapons

export const slotCount = (item: { id: string; level: number }): number => WEAPONS[item.id].runeSlots + (item.level >= EXTRA_SLOT_AT ? 1 : 0);

export function newWeapon(id: string, level = 0): WeaponItem {
  const item: WeaponItem = { id, level, runes: [] };
  fitSlots(item);
  return item;
}

/** Makes the slot list match the weapon and its level. */
export function fitSlots(item: WeaponItem): void {
  const n = slotCount(item);
  while (item.runes.length < n) item.runes.push(null);
  item.runes.length = n;
}

export function forgeCost(item: WeaponItem): Cost | null {
  const step = FORGE[item.level];
  if (!step || item.level >= BALANCE.upgrade.max) return null;
  const part = FORGE_PARTS[WEAPONS[item.id].kind][item.level < 3 ? 0 : item.level < 6 ? 1 : 2];
  return { gold: step.gold, mats: { [step.ore]: step.ores, [part]: step.parts } };
}

export function forge(p: Profile, index: number): boolean {
  const item = p.weapons[index];
  const cost = item && forgeCost(item);
  if (!cost || !pay(p, cost)) return false;
  item.level++;
  fitSlots(item);
  return true;
}

/** Level a boss weapon starts at: nearly the best work already put into any weapon. */
export const craftLevel = (p: Profile): number => Math.max(0, ...p.weapons.map((w) => w.level - 1));

export const recipeCost = (id: string): Cost => ({ gold: RECIPES[id].gold, mats: RECIPES[id].mats });

export function craft(p: Profile, id: string): boolean {
  const r = RECIPES[id];
  if (!r || !hasFlag(p, r.flag) || p.weapons.some((w) => w.id === id)) return false;
  const level = craftLevel(p);
  if (!pay(p, recipeCost(id))) return false;
  gainWeapon(p, id, level);
  return true;
}

export function gainWeapon(p: Profile, id: string, level = 0): boolean {
  if (p.weapons.some((w) => w.id === id)) return false;
  p.weapons.push(newWeapon(id, level));
  if (p.equipped[1] === null) p.equipped[1] = p.weapons.length - 1;
  return true;
}

export function buyWeapon(p: Profile, id: string): boolean {
  const price = WEAPONS[id].price;
  if (price === undefined || p.weapons.some((w) => w.id === id) || !pay(p, { gold: price, mats: {} })) return false;
  return gainWeapon(p, id);
}

/** Puts a weapon in one of the two hands. Swaps when it is already in the other. */
export function equipWeapon(p: Profile, index: number, hand: 0 | 1): void {
  if (!p.weapons[index]) return;
  const other = p.equipped[hand === 0 ? 1 : 0];
  if (other === index) {
    const mine = p.equipped[hand];
    if (hand === 0) p.equipped = [index, mine];
    else if (mine !== null) p.equipped = [mine, index];
  } else p.equipped[hand] = index;
  if (p.equipped[1] === null) p.hand = 0;
}

// ------------------------------------------------------------------ armor

export function buyArmor(p: Profile, id: string): boolean {
  const price = ARMORS[id].price;
  if (price === undefined || p.armors.includes(id) || !pay(p, { gold: price, mats: {} })) return false;
  p.armors.push(id);
  return true;
}

export function wearArmor(p: Profile, id: string): boolean {
  if (!p.armors.includes(id)) return false;
  p.armor = id;
  return true;
}

/** Puts a dye on the armour, buying it first if need be. Null washes the dye out. */
export function useDye(p: Profile, id: string | null): boolean {
  if (id && !p.dyes.includes(id)) {
    const d = DYES[id];
    if (!d || !pay(p, { gold: d.price, mats: {} })) return false;
    p.dyes.push(id);
  }
  p.dye = id;
  return true;
}

export function buyOre(p: Profile, id: string): boolean {
  const o = ORE_STOCK.find((s) => s.id === id);
  if (!o || (o.flag && !hasFlag(p, o.flag)) || !pay(p, { gold: o.price, mats: {} })) return false;
  addCount(p.materials, id, 1);
  return true;
}

// ------------------------------------------------------------------ more work at the forge

export function armorCost(p: Profile, id: string): Cost | null {
  const step = ARMOR_FORGE[p.armorLevels[id] ?? 0];
  return step ? { gold: step.gold, mats: { [step.ore]: step.ores, [ARMOR_PARTS[ARMORS[id].weight]]: step.parts } } : null;
}

export function forgeArmor(p: Profile, id: string): boolean {
  const cost = p.armors.includes(id) ? armorCost(p, id) : null;
  if (!cost || !pay(p, cost)) return false;
  p.armorLevels[id] = (p.armorLevels[id] ?? 0) + 1;
  return true;
}

export const temperCost = (id: string): Cost => ({ gold: TEMPERS[id].gold, mats: TEMPERS[id].mats });

/** Works a temper into a weapon. The one it had is lost. */
export function temper(p: Profile, weapon: number, id: string): boolean {
  const item = p.weapons[weapon];
  const t = TEMPERS[id];
  if (!item || !t || item.temper === id || !hasFlag(p, t.flag) || !pay(p, temperCost(id))) return false;
  item.temper = id;
  return true;
}

export function smelt(p: Profile, to: string): boolean {
  const s = SMELT.find((o) => o.to === to);
  if (!s || (s.flag && !hasFlag(p, s.flag)) || !pay(p, { gold: s.gold, mats: { [s.from]: s.n } })) return false;
  addCount(p.materials, to, 1);
  return true;
}

// ------------------------------------------------------------------ runes

/** Sets a rune, returning the old one to the bag. Pass null to take it out. */
export function setRune(p: Profile, weapon: number, slot: number, rune: string | null): boolean {
  const item = p.weapons[weapon];
  if (!item || slot < 0 || slot >= item.runes.length) return false;
  if (rune !== null) {
    if (!RUNES[rune] || !(p.runes[rune] > 0)) return false;
    // Two runes of one element in the same blade would only waste a slot.
    if (item.runes.some((r, i) => i !== slot && r && RUNES[r].element === RUNES[rune].element)) return false;
  }
  const old = item.runes[slot];
  if (rune !== null) addCount(p.runes, rune, -1);
  if (old) addCount(p.runes, old, 1);
  item.runes[slot] = rune;
  return true;
}

export function fuseCost(rune: string): Cost | null {
  const gold = FUSE_COST[RUNES[rune].tier];
  return gold === undefined ? null : { gold, mats: {} };
}

export function fuseRunes(p: Profile, rune: string): string | null {
  const cost = fuseCost(rune);
  if (!cost || (p.runes[rune] ?? 0) < FUSE_COUNT || !pay(p, cost)) return null;
  addCount(p.runes, rune, -FUSE_COUNT);
  const made = `${RUNES[rune].element}${RUNES[rune].tier + 1}`;
  addCount(p.runes, made, 1);
  return made;
}

// ------------------------------------------------------------------ alchemist

export function buyItem(p: Profile, id: string): boolean {
  if (!ITEMS[id] || !pay(p, { gold: ITEMS[id].price, mats: {} })) return false;
  addCount(p.items, id, 1);
  p.tonic ??= id;
  return true;
}

const chargesBought = (p: Profile): number => p.flags.filter((f) => f.startsWith('flaskCharge')).length;

export function chargeCost(p: Profile): Cost | null {
  const gold = FLASK_CHARGES[chargesBought(p)];
  return gold === undefined || p.flask.max >= BALANCE.flask.max ? null : { gold, mats: {} };
}

export function buyCharge(p: Profile): boolean {
  const cost = chargeCost(p);
  if (!cost || !pay(p, cost)) return false;
  p.flags.push(`flaskCharge${chargesBought(p) + 1}`);
  p.flask.max++;
  p.flask.charges++;
  return true;
}

export const potencyCost = (p: Profile): Cost | null => FLASK_POTENCY[p.flask.potency] ?? null;

export function buyPotency(p: Profile): boolean {
  const cost = potencyCost(p);
  if (!cost || !pay(p, cost)) return false;
  p.flask.potency++;
  return true;
}

// ------------------------------------------------------------------ skills

export const spentIn = (p: Profile, tree: TreeId): number => Object.values(SKILLS).filter((s) => s.tree === tree).reduce((n, s) => n + rank(p, s.id), 0);

/** Why a skill cannot be learned, or null when it can. */
export function skillBlock(p: Profile, id: string): string | null {
  const s = SKILLS[id];
  if (rank(p, id) >= s.ranks.length) return 'Fully learned';
  if (s.requires && !rank(p, s.requires)) return tr('Needs {name}', { name: tr(SKILLS[s.requires].name) });
  if (spentIn(p, s.tree) < s.tier) return tr('Needs {n} points in this tree', { n: s.tier });
  if (p.points < 1) return 'No skill points left';
  return null;
}

export function learn(p: Profile, id: string): boolean {
  if (skillBlock(p, id)) return false;
  p.points--;
  p.skills[id] = rank(p, id) + 1;
  if (SKILLS[id].active && !p.slots.includes(id)) {
    const free = p.slots.indexOf(null);
    if (free >= 0) p.slots[free] = id;
  }
  return true;
}

/** Puts an active skill on a key, moving whatever was there. */
export function assignSkill(p: Profile, id: string, slot: number): boolean {
  if (!SKILLS[id]?.active || !rank(p, id) || slot < 0 || slot > 2) return false;
  const from = p.slots.indexOf(id);
  if (from >= 0) p.slots[from] = p.slots[slot];
  p.slots[slot] = id;
  return true;
}

export const respecCost = (p: Profile): Cost => ({ gold: p.level * RESPEC_PER_LEVEL, mats: {} });

export function respec(p: Profile): boolean {
  const spent = Object.values(p.skills).reduce((a, b) => a + b, 0);
  if (!spent || !pay(p, respecCost(p))) return false;
  p.points += spent;
  p.skills = {};
  p.slots = [null, null, null];
  return true;
}
