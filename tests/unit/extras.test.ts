import { describe, expect, it } from 'vitest';
import { TEMPERS } from '../../src/data/shops';
import { Saves, type Store } from '../../src/save';
import { deriveStats, newProfile, setFlag, type Profile } from '../../src/sim/profile';
import * as trade from '../../src/sim/trade';
import { Rig } from './helpers';

function memory(): Store {
  const data = new Map<string, string>();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), removeItem: (k) => void data.delete(k) };
}
const armed = (id: string, more: Partial<Profile> = {}): Profile => ({ ...newProfile(), weapons: [trade.newWeapon(id)], ...more });
const rich = (): Profile => {
  const p = { ...newProfile(), gold: 99999, materials: Object.fromEntries(['tideiron', 'rootsilver', 'ashsteel', 'fang', 'sailcloth', 'chitin', 'thornwood', 'shadesteel', 'lampglass'].map((m) => [m, 99])) };
  for (const f of ['captain', 'mother', 'yrsa']) setFlag(p, f);
  return p;
};

describe('voyages', () => {
  it('keeps three saves apart and remembers the last one', () => {
    const store = memory();
    const saves = new Saves(store);
    for (const [slot, level] of [[0, 3], [2, 9]]) {
      saves.use(slot);
      saves.save({ ...newProfile(), level });
    }
    expect(saves.list().map((p) => p?.level)).toEqual([3, undefined, 9]);
    expect(saves.free()).toBe(1);
    const again = new Saves(store);
    expect(again.load()?.level).toBe(9);
    again.erase(2);
    expect(new Saves(store).load()?.level).toBe(3);
  });

  it('keeps settings that are new and repairs broken ones', () => {
    const store = memory();
    const saves = new Saves(store);
    const s = saves.loadSettings();
    s.aim = 'light';
    s.pad.light = 5;
    s.brightness = 0.8;
    saves.saveSettings(s);
    expect(saves.loadSettings()).toEqual(s);
    store.setItem('ashen-tide/settings', JSON.stringify({ aim: 'x', pad: { light: 'A' }, rumble: 9 }));
    expect(saves.loadSettings()).toMatchObject({ aim: 'strong', rumble: 1, pad: { light: 2 } });
  });
});

describe('lock-on', () => {
  it('locks, turns blows to the target, changes target and lets go', () => {
    const r = new Rig();
    const { player } = r.w;
    const near = r.enemy('crab', 2);
    const other = r.w.spawnEnemy('crab', player.x + 4, player.z + 1);
    r.run(0.02, { lock: true });
    expect(r.w.lock).toBe(near);
    r.run(0.01, { lockTurn: 1 });
    expect(r.w.lock).toBe(other);
    r.run(0.4, { light: true, aim: Math.PI });
    expect(player.facing).toBeCloseTo(Math.atan2(other.x - player.x, other.z - player.z), 0);
    r.run(0.02, { lock: true });
    expect(r.w.lock).toBeNull();
  });
});

describe('harpoon', () => {
  it('reaches farther than a sword', () => {
    const hits = (id: string): number => {
      const r = new Rig(armed(id));
      r.enemy('crab', 4.4, false);
      return r.run(0.35, { light: true }).count('hit');
    };
    expect(hits('longsword')).toBe(0);
    expect(hits('whaler')).toBe(1);
  });

  it('goes through a crowd when thrown and drags it closer', () => {
    const r = new Rig(armed('whaler'));
    const a = r.enemy('crab', 5);
    const b = r.enemy('crab', 8);
    const far = b.z;
    r.run(1.2, { heavy: true });
    expect(new Set(r.get('hit').map((h) => h.id))).toEqual(new Set([a.id, b.id]));
    expect(b.z).toBeLessThan(far - 0.4);
  });

  it('chills with the Icebreaker', () => {
    const r = new Rig(armed('icebreaker'));
    const e = r.enemy('crab', 5);
    e.hp = e.maxHp = 9999;
    r.run(0.9, { heavy: true });
    expect(e.status.chill?.n).toBeGreaterThan(1);
  });
});

describe('hunt skills', () => {
  const cast = (id: string, distance: number): Rig => {
    const p = { ...newProfile(), skills: { [id]: 1 }, slots: [id, null, null] };
    const r = new Rig(p);
    const e = r.enemy('crab', distance);
    e.hp = e.maxHp = 9999;
    return r.run(3.2, { skill: 1 });
  };
  it('hooks an enemy to your feet', () => {
    const r = cast('tideHook', 7);
    expect(r.w.enemies[0].z - r.w.player.z).toBeLessThan(5);
  });
  it('throws five knives and calls six bolts', () => {
    expect(cast('bladeFan', 1.6).count('hit')).toBeGreaterThanOrEqual(3);
    expect(cast('tempest', 4).count('bolt')).toBe(6);
  });
  it('rewards a blow from behind', () => {
    const p = { ...newProfile(), skills: { opportunist: 3 } };
    const dmg = (turned: boolean): number => {
      const r = new Rig(p);
      const e = r.enemy('crab', 1.6);
      e.hp = e.maxHp = 9999;
      if (turned) e.facing += Math.PI;
      return r.run(0.3, { light: true }).get('hit')[0].dmg;
    };
    expect(dmg(true)).toBeGreaterThan(dmg(false) * 1.1);
  });
});

describe('the forge', () => {
  it('gives a weapon one temper at a time', () => {
    const p = rich();
    const plain = deriveStats(p).damage;
    expect(trade.temper(p, 0, 'fierce')).toBe(true);
    expect(deriveStats(p).damage).toBeCloseTo(plain * 1.08);
    expect(trade.temper(p, 0, 'fierce')).toBe(false);
    expect(trade.temper(p, 0, 'keen')).toBe(true);
    expect(deriveStats(p).damage).toBeCloseTo(plain);
    const saves = new Saves(memory());
    saves.save(p);
    expect(saves.load()!.weapons[0].temper).toBe('keen');
    expect(trade.temper(newProfile(), 0, 'keen')).toBe(false);
  });

  it('has a working temper for every entry', () => {
    const p = rich();
    const base = JSON.stringify(deriveStats(p));
    for (const id of Object.keys(TEMPERS)) {
      p.weapons[0].temper = id;
      expect(JSON.stringify({ ...deriveStats(p), item: { ...p.weapons[0], temper: undefined } }), id).not.toBe(base);
    }
  });

  it('improves armour five times and no more', () => {
    const p = rich();
    let last = deriveStats(p).defense;
    for (let i = 0; i < 5; i++) {
      expect(trade.forgeArmor(p, 'castaway')).toBe(true);
      expect(deriveStats(p).defense).toBeGreaterThan(last);
      last = deriveStats(p).defense;
    }
    expect(trade.forgeArmor(p, 'castaway')).toBe(false);
  });

  it('smelts ore upward', () => {
    const p = rich();
    expect(trade.smelt(p, 'rootsilver')).toBe(true);
    expect(p.materials).toMatchObject({ tideiron: 95, rootsilver: 100 });
    expect(trade.smelt(newProfile(), 'rootsilver')).toBe(false);
  });
});
