import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/data/balance';
import { ARMORS, ITEMS, MATERIALS, RUNES } from '../../src/data/items';
import { FORGE, FORGE_PARTS, RECIPES, SMITH_STOCK } from '../../src/data/shops';
import { SKILLS } from '../../src/data/skills';
import { WEAPONS } from '../../src/data/weapons';
import { deriveStats, newProfile, type Profile } from '../../src/sim/profile';
import * as trade from '../../src/sim/trade';

const rich = (): Profile => {
  const p = newProfile();
  p.gold = 99999;
  for (const id of Object.keys(MATERIALS)) p.materials[id] = 99;
  return p;
};

describe('forge', () => {
  it('goes from +0 to +10, takes the exact price and never further', () => {
    const p = rich();
    for (let i = 0; i < BALANCE.upgrade.max; i++) {
      const cost = trade.forgeCost(p.weapons[0])!;
      const gold = p.gold;
      const before = { ...p.materials };
      expect(trade.forge(p, 0)).toBe(true);
      expect(p.gold).toBe(gold - cost.gold);
      for (const [id, n] of Object.entries(cost.mats)) expect(p.materials[id] ?? 0).toBe(before[id] - n);
    }
    expect(p.weapons[0].level).toBe(10);
    expect(trade.forgeCost(p.weapons[0])).toBeNull();
    expect(trade.forge(p, 0)).toBe(false);
  });

  it('refuses without enough ore and changes nothing', () => {
    const p = rich();
    p.materials.tideiron = 1;
    const copy = structuredClone(p);
    expect(trade.forge(p, 0)).toBe(false);
    expect(p).toEqual(copy);
  });

  it('raises damage at every level and opens a second rune slot at +5', () => {
    const p = rich();
    let last = deriveStats(p).damage;
    for (let i = 1; i <= 10; i++) {
      trade.forge(p, 0);
      const now = deriveStats(p).damage;
      expect(now).toBeGreaterThan(last);
      last = now;
      expect(p.weapons[0].runes.length).toBe(i >= 5 ? 2 : 1);
    }
  });

  it('only asks for ore and parts that exist', () => {
    expect(FORGE).toHaveLength(BALANCE.upgrade.max);
    for (const s of FORGE) expect(MATERIALS[s.ore]).toBeDefined();
    for (const list of Object.values(FORGE_PARTS)) for (const id of list) expect(MATERIALS[id]).toBeDefined();
    for (const r of Object.values(RECIPES)) for (const id of Object.keys(r.mats)) expect(MATERIALS[id]).toBeDefined();
    for (const s of SMITH_STOCK) expect((s.t === 'weapon' ? WEAPONS : ARMORS)[s.id].price).toBeGreaterThan(0);
  });

  it('makes a boss weapon once, close to the level of the best weapon', () => {
    const p = rich();
    p.weapons[0].level = 6;
    expect(trade.craft(p, 'cutlass')).toBe(false);
    p.flags.push('captain');
    expect(trade.craft(p, 'cutlass')).toBe(true);
    expect(p.weapons[1]).toEqual({ id: 'cutlass', level: 5, runes: [null, null, null] });
    expect(p.equipped).toEqual([0, 1]);
    expect(trade.craft(p, 'cutlass')).toBe(false);
  });
});

describe('gear', () => {
  it('swaps hands instead of holding one weapon twice', () => {
    const p = rich();
    trade.buyWeapon(p, 'twinblades');
    trade.buyWeapon(p, 'greatsword');
    expect(p.equipped).toEqual([0, 1]);
    trade.equipWeapon(p, 1, 0);
    expect(p.equipped).toEqual([1, 0]);
    trade.equipWeapon(p, 2, 1);
    expect(p.equipped).toEqual([1, 2]);
  });

  it('cannot leave the first hand empty', () => {
    const p = newProfile();
    trade.equipWeapon(p, 0, 1);
    expect(p.equipped).toEqual([0, null]);
  });

  it('sells armor once and lets you wear only what you own', () => {
    const p = rich();
    expect(trade.wearArmor(p, 'gullskin')).toBe(false);
    expect(trade.buyArmor(p, 'gullskin')).toBe(true);
    expect(trade.buyArmor(p, 'gullskin')).toBe(false);
    expect(trade.wearArmor(p, 'gullskin')).toBe(true);
    // Weight classes must differ in a way the player can feel.
    const a = deriveStats(p, undefined, 'gullskin');
    const b = deriveStats(p, undefined, 'anchorplate');
    expect(a.dodgeDistance).toBeGreaterThan(b.dodgeDistance);
    expect(a.dodgeStamina).toBeLessThan(b.dodgeStamina);
    expect(a.defense).toBeLessThan(b.defense);
  });
});

describe('runes', () => {
  it('moves runes between bag and blade without losing any', () => {
    const p = newProfile();
    p.runes = { fire1: 1, frost1: 1 };
    expect(trade.setRune(p, 0, 0, 'fire1')).toBe(true);
    expect(p.runes).toEqual({ frost1: 1 });
    expect(trade.setRune(p, 0, 0, 'frost1')).toBe(true);
    expect(p.runes).toEqual({ fire1: 1 });
    expect(trade.setRune(p, 0, 0, null)).toBe(true);
    expect(p.runes).toEqual({ fire1: 1, frost1: 1 });
    expect(trade.setRune(p, 0, 3, 'fire1')).toBe(false);
    expect(trade.setRune(p, 0, 0, 'poison1')).toBe(false);
  });

  it('does not allow two runes of one element in a weapon', () => {
    const p = rich();
    p.weapons[0].level = 5;
    trade.fitSlots(p.weapons[0]);
    p.runes = { fire1: 1, fire2: 1 };
    expect(trade.setRune(p, 0, 0, 'fire1')).toBe(true);
    expect(trade.setRune(p, 0, 1, 'fire2')).toBe(false);
    expect(trade.setRune(p, 0, 0, 'fire2')).toBe(true);
  });

  it('fuses three into one of the next tier, up to tier three', () => {
    const p = rich();
    p.runes = { fire1: 3, fire3: 3 };
    expect(trade.fuseRunes(p, 'fire1')).toBe('fire2');
    expect(p.runes).toEqual({ fire2: 1, fire3: 3 });
    expect(trade.fuseRunes(p, 'fire3')).toBeNull();
    expect(Object.values(RUNES)).toHaveLength(12);
  });
});

describe('alchemist', () => {
  it('sells tonics, charges and strength for the flask, each with a limit', () => {
    const p = rich();
    expect(trade.buyItem(p, 'fury')).toBe(true);
    expect(p.tonic).toBe('fury');
    expect(Object.keys(ITEMS)).toContain('fury');
    let n = 0;
    while (trade.buyCharge(p)) n++;
    expect(n).toBe(3);
    expect(p.flask.max).toBe(6);
    const heal = deriveStats(p).flaskHeal;
    n = 0;
    while (trade.buyPotency(p)) n++;
    expect(n).toBe(3);
    expect(deriveStats(p).flaskHeal).toBeGreaterThan(heal);
  });
});

describe('skill trees', () => {
  it('respects points, order and tiers', () => {
    const p = newProfile();
    expect(trade.learn(p, 'keenEdge')).toBe(false);
    p.points = 2;
    expect(trade.learn(p, 'whirlwind')).toBe(false);
    expect(trade.learn(p, 'keenEdge')).toBe(true);
    expect(trade.learn(p, 'keenEdge')).toBe(true);
    expect(p.points).toBe(0);
    p.points = 1;
    expect(trade.learn(p, 'whirlwind')).toBe(true);
    expect(p.slots[0]).toBe('whirlwind');
  });

  it('lets every skill be reached and fully learned', () => {
    const p = newProfile();
    p.points = 200;
    for (let round = 0; round < 40; round++) for (const id of Object.keys(SKILLS)) trade.learn(p, id);
    for (const s of Object.values(SKILLS)) expect(p.skills[s.id], s.id).toBe(s.ranks.length);
  });

  it('puts skills on keys and swaps them', () => {
    const p = newProfile();
    p.points = 200;
    for (let round = 0; round < 40; round++) for (const id of Object.keys(SKILLS)) trade.learn(p, id);
    p.slots = ['whirlwind', 'waveSlash', null];
    trade.assignSkill(p, 'waveSlash', 0);
    expect(p.slots).toEqual(['waveSlash', 'whirlwind', null]);
    expect(trade.assignSkill(p, 'keenEdge', 1)).toBe(false);
  });

  it('gives every point back on respec', () => {
    const p = rich();
    p.points = 5;
    trade.learn(p, 'keenEdge');
    trade.learn(p, 'keenEdge');
    trade.learn(p, 'whirlwind');
    expect(trade.respec(p)).toBe(true);
    expect(p.points).toBe(5);
    expect(p.skills).toEqual({});
    expect(p.slots).toEqual([null, null, null]);
    expect(trade.respec(p)).toBe(false);
  });
});
