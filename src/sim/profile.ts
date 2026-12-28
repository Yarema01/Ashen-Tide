import { BALANCE } from '../data/balance';
import { ARMORS } from '../data/items';
import { MOVESETS, WEAPONS } from '../data/weapons';
import type { ArmorDef, Moveset, RuneDef, WeaponDef } from '../data/types';
import { RUNES } from '../data/items';

export interface WeaponItem {
  id: string;
  level: number;
  runes: (string | null)[];
}

/** Everything that survives between levels and sessions. This is the save file. */
export interface Profile {
  version: number;
  level: number;
  xp: number;
  points: number;
  gold: number;
  skills: Record<string, number>;
  /** Active skills on the three slots. */
  slots: (string | null)[];
  weapons: WeaponItem[];
  /** Indexes into weapons for the two quick slots. */
  equipped: [number, number | null];
  hand: 0 | 1;
  armors: string[];
  armor: string;
  materials: Record<string, number>;
  items: Record<string, number>;
  tonic: string | null;
  runes: Record<string, number>;
  flask: { charges: number; max: number; potency: number };
  keys: string[];
  flags: string[];
  lamps: string[];
  notes: string[];
  /** Last rested lamp. */
  home: { level: string; lamp: string };
  lost: { level: string; x: number; z: number; gold: number } | null;
  stats: { kills: number; deaths: number; parries: number; time: number };
  tutorials: string[];
  /** Kills counted for quests that are being done. Which quests those are is in the flags. */
  quests: Record<string, number>;
  /** Seen parts of each map, packed as text. */
  explored: Record<string, string>;
}

export const SAVE_VERSION = 1;

export function newProfile(): Profile {
  return {
    version: SAVE_VERSION,
    level: 1,
    xp: 0,
    points: 0,
    gold: 0,
    skills: {},
    slots: [null, null, null],
    weapons: [{ id: 'longsword', level: 0, runes: [null] }],
    equipped: [0, null],
    hand: 0,
    armors: ['castaway'],
    armor: 'castaway',
    materials: {},
    items: {},
    tonic: null,
    runes: {},
    flask: { charges: BALANCE.flask.charges, max: BALANCE.flask.charges, potency: 0 },
    keys: [],
    flags: [],
    lamps: [],
    notes: [],
    home: { level: 'shore', lamp: '' },
    lost: null,
    stats: { kills: 0, deaths: 0, parries: 0, time: 0 },
    tutorials: [],
    quests: {},
    explored: {},
  };
}

export const hasFlag = (p: Profile, flag: string): boolean => p.flags.includes(flag);

export function setFlag(p: Profile, flag: string): boolean {
  if (p.flags.includes(flag)) return false;
  p.flags.push(flag);
  return true;
}

export const rank = (p: Profile, skill: string): number => p.skills[skill] ?? 0;

export function heldWeapon(p: Profile): WeaponItem {
  const index = p.equipped[p.hand] ?? p.equipped[0];
  return p.weapons[index] ?? p.weapons[0];
}

export interface Stats {
  weapon: WeaponDef;
  item: WeaponItem;
  moves: Moveset;
  armor: ArmorDef;
  runes: RuneDef[];
  maxHp: number;
  maxStamina: number;
  staminaRegen: number;
  damage: number;
  crit: number;
  critDamage: number;
  defense: number;
  poise: number;
  speed: number;
  dodgeDistance: number;
  dodgeStamina: number;
  blockStamina: number;
  parryWindow: number;
  counterHeal: number;
  comboStack: number;
  execute: number;
  flaskHeal: number;
}

export const weaponDamage = (item: WeaponItem): number => WEAPONS[item.id].damage * (1 + item.level * BALANCE.upgrade.damagePerLevel);

/** Turns the save data into the numbers used in a fight. Pure, so menus can preview changes. */
export function deriveStats(p: Profile, weapon: WeaponItem = heldWeapon(p), armorId: string = p.armor): Stats {
  const def = WEAPONS[weapon.id];
  const moves = MOVESETS[def.kind];
  const armor = ARMORS[armorId];
  const b = BALANCE.player;
  const lv = p.level - 1;
  return {
    weapon: def,
    item: weapon,
    moves,
    armor,
    runes: weapon.runes.filter((r): r is string => !!r).map((r) => RUNES[r]),
    maxHp: Math.round((b.hp + lv * b.hpPerLevel) * (1 + 0.08 * rank(p, 'unbroken'))),
    maxStamina: Math.round(b.stamina + lv * b.staminaPerLevel + 8 * rank(p, 'deepBreath')),
    staminaRegen: b.staminaRegen * armor.staminaRegen * (1 + 0.08 * rank(p, 'deepBreath')),
    damage: weaponDamage(weapon) * (1 + lv * b.damagePerLevel),
    crit: b.crit + def.crit + 0.04 * rank(p, 'keenEdge'),
    critDamage: b.critDamage + 0.15 * rank(p, 'cruelStrike'),
    defense: armor.defense,
    poise: b.poise + armor.poise,
    speed: b.speed * armor.moveSpeed * moves.moveSpeed,
    dodgeDistance: BALANCE.dodge.distance * armor.dodgeDistance,
    dodgeStamina: BALANCE.dodge.stamina * armor.dodgeStamina * (1 - 0.12 * rank(p, 'undertow')),
    blockStamina: moves.guard.stamina * (1 - 0.13 * rank(p, 'ironStance')),
    parryWindow: moves.guard.parry + 0.025 * rank(p, 'steadyHands'),
    counterHeal: 0.05 * rank(p, 'mendingCounter'),
    comboStack: 0.04 * rank(p, 'momentum'),
    execute: rank(p, 'executioner') ? 0.35 : 0,
    flaskHeal: BALANCE.flask.heal + BALANCE.flask.healPerPotency * p.flask.potency,
  };
}

// ------------------------------------------------------------------ experience

export const xpForLevel = (level: number): number => Math.round(BALANCE.xp.base * Math.pow(BALANCE.xp.growth, level - 1));

/** Adds experience and returns how many levels were gained. */
export function gainXp(p: Profile, amount: number): number {
  let gained = 0;
  p.xp += amount;
  while (p.level < BALANCE.xp.max && p.xp >= xpForLevel(p.level)) {
    p.xp -= xpForLevel(p.level);
    p.level++;
    p.points++;
    gained++;
  }
  if (p.level >= BALANCE.xp.max) p.xp = 0;
  return gained;
}

export function addCount(bag: Record<string, number>, id: string, n: number): void {
  bag[id] = (bag[id] ?? 0) + n;
  if (bag[id] <= 0) delete bag[id];
}
