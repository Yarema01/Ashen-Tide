import { BALANCE } from '../data/balance';
import { ARMORS } from '../data/items';
import { SKILL_NUMBERS } from '../data/skills';
import { mastery } from './mastery';
import { ARMOR_GAIN, TEMPERS, type TemperDef } from '../data/shops';
import { MOVESETS, WEAPONS } from '../data/weapons';
import type { ArmorDef, Moveset, RuneDef, WeaponDef } from '../data/types';
import { RUNES } from '../data/items';

export interface WeaponItem {
  id: string;
  level: number;
  runes: (string | null)[];
  /** The one temper worked into the blade, if any. */
  temper?: string;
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
  /** Dyes that were bought, and the one on the armour. */
  dyes: string[];
  dye: string | null;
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
  /** Upgrades of each owned armour. */
  armorLevels: Record<string, number>;
  /** Animals that were won over, and the one that walks along. */
  pets: string[];
  companion: string | null;
  /** How often each kind of enemy was put to rest. */
  bestiary: Record<string, number>;
  /** Achievements that were reached. */
  deeds: string[];
  /** Best results of the trials: seconds for a rush, waves for the pit. */
  records: Record<string, number>;
  /** 0 on the first voyage, one more for each new game plus. */
  cycle: number;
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
    dyes: [],
    dye: null,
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
    armorLevels: {},
    pets: [],
    companion: null,
    bestiary: {},
    deeds: [],
    records: {},
    cycle: 0,
  };
}

/** New Game+: the story starts over, but everything the hero has and knows stays. */
export function nextVoyage(p: Profile): Profile {
  const kept = structuredClone(p);
  const { keys, flags, lamps, notes, home, lost, quests, explored } = newProfile();
  kept.flask.charges = kept.flask.max;
  return { ...kept, keys, flags, lamps, notes, home, lost, quests, explored, cycle: p.cycle + 1 };
}

/** Whether the story was finished on this voyage. */
export const isFinished = (p: Profile): boolean => p.flags.some((f) => f.startsWith('ending:'));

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
  /** Multiplier on poise and shield damage. */
  poiseDamage: number;
  attackStamina: number;
  /** Share of damage done that comes back as health. */
  leech: number;
  proc: number;
  /** Extra damage from behind. */
  backstab: number;
  /** Extra damage against enemies at full health. */
  opening: number;
}

export const weaponDamage = (item: WeaponItem): number => WEAPONS[item.id].damage * (1 + item.level * BALANCE.upgrade.damagePerLevel);

/** Defence of an armour with the work already put into it. */
export function armorDefense(p: Profile, id: string): number {
  const lv = p.armorLevels[id] ?? 0;
  return Math.round(ARMORS[id].defense * (1 + ARMOR_GAIN.share * lv) + ARMOR_GAIN.flat * lv);
}

/** Turns the save data into the numbers used in a fight. Pure, so menus can preview changes. */
export function deriveStats(p: Profile, weapon: WeaponItem = heldWeapon(p), armorId: string = p.armor): Stats {
  const def = WEAPONS[weapon.id];
  const trained = mastery(p.skills, def.kind, MOVESETS[def.kind]);
  const moves = trained.moves;
  const armor = ARMORS[armorId];
  const b = BALANCE.player;
  const lv = p.level - 1;
  const t: Partial<TemperDef> = (weapon.temper && TEMPERS[weapon.temper]) || {};
  return {
    weapon: def,
    item: weapon,
    moves,
    armor,
    runes: weapon.runes.filter((r): r is string => !!r).map((r) => RUNES[r]),
    maxHp: Math.round((b.hp + lv * b.hpPerLevel) * (1 + 0.08 * rank(p, 'unbroken'))),
    maxStamina: Math.round(b.stamina + lv * b.staminaPerLevel + 8 * rank(p, 'deepBreath')),
    staminaRegen: b.staminaRegen * armor.staminaRegen * (1 + 0.08 * rank(p, 'deepBreath')),
    damage: weaponDamage(weapon) * (1 + lv * b.damagePerLevel) * (1 + (t.damage ?? 0)),
    crit: b.crit + def.crit + 0.04 * rank(p, 'keenEdge') + (t.crit ?? 0) + trained.crit,
    critDamage: b.critDamage + 0.15 * rank(p, 'cruelStrike') + trained.critDamage,
    defense: armorDefense(p, armorId),
    poise: b.poise + armor.poise,
    speed: b.speed * armor.moveSpeed * moves.moveSpeed * (1 + trained.speed),
    dodgeDistance: BALANCE.dodge.distance * armor.dodgeDistance,
    dodgeStamina: BALANCE.dodge.stamina * armor.dodgeStamina * (1 - 0.12 * rank(p, 'undertow')),
    blockStamina: moves.guard.stamina * (1 - 0.13 * rank(p, 'ironStance')) * (1 + (t.guard ?? 0)),
    parryWindow: moves.guard.parry + 0.025 * rank(p, 'steadyHands') + (t.parry ?? 0) + trained.parry,
    counterHeal: 0.05 * rank(p, 'mendingCounter'),
    comboStack: 0.04 * rank(p, 'momentum'),
    execute: rank(p, 'executioner') ? 0.35 : 0,
    flaskHeal: BALANCE.flask.heal + BALANCE.flask.healPerPotency * p.flask.potency,
    poiseDamage: 1 + (t.poise ?? 0),
    attackStamina: 1 + (t.stamina ?? 0),
    leech: (t.leech ?? 0) + trained.leech,
    proc: 1 + (t.proc ?? 0),
    backstab: SKILL_NUMBERS.opportunist * rank(p, 'opportunist'),
    opening: SKILL_NUMBERS.packBond * rank(p, 'packBond'),
  };
}

// ------------------------------------------------------------------ experience

export const xpForLevel = (level: number): number =>
  Math.round(BALANCE.xp.base * Math.pow(BALANCE.xp.growth, Math.min(level, BALANCE.xp.knee) - 1) * Math.pow(BALANCE.xp.lateGrowth, Math.max(0, level - BALANCE.xp.knee)));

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
