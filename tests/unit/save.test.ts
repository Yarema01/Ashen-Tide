import { describe, expect, it } from 'vitest';
import { parseProfile, Saves, type Store } from '../../src/save';
import { newProfile } from '../../src/sim/profile';

function memory(): Store & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), removeItem: (k) => void data.delete(k) };
}

describe('saving', () => {
  it('round-trips a full profile', () => {
    const p = newProfile();
    p.level = 7;
    p.gold = 321;
    p.skills = { keenEdge: 2 };
    p.weapons.push({ id: 'twinblades', level: 3, runes: ['fire1'] });
    p.equipped = [0, 1];
    p.hand = 1;
    p.lost = { level: 'shore', x: 4, z: 5, gold: 60 };
    p.explored = { shore: 'AAAA' };
    const saves = new Saves(memory());
    expect(saves.save(p)).toBe(true);
    expect(saves.load()).toEqual(p);
  });

  it('returns null for missing, broken or newer saves', () => {
    expect(parseProfile(null)).toBeNull();
    expect(parseProfile('{oops')).toBeNull();
    expect(parseProfile('[]')).toBeNull();
    expect(parseProfile(JSON.stringify({ ...newProfile(), version: 999 }))).toBeNull();
  });

  it('drops unknown ids and repairs bad numbers instead of failing', () => {
    const p = parseProfile(JSON.stringify({ ...newProfile(), level: -4, gold: 'lots', skills: { nope: 3, keenEdge: 1 }, weapons: [{ id: 'spoon' }, { id: 'longsword', level: 99 }], equipped: [5, 0], hand: 1, armor: 'nothing' }))!;
    expect(p.level).toBe(1);
    expect(p.gold).toBe(0);
    expect(p.skills).toEqual({ keenEdge: 1 });
    expect(p.weapons).toEqual([{ id: 'longsword', level: 10, runes: [null, null] }]);
    expect(p.equipped).toEqual([0, null]);
    expect(p.hand).toBe(0);
    expect(p.armor).toBe('castaway');
  });

  it('reports failure when the browser refuses to store', () => {
    const broken: Store = { getItem: () => { throw new Error('no'); }, setItem: () => { throw new Error('full'); }, removeItem: () => {} };
    const saves = new Saves(broken);
    expect(saves.save(newProfile())).toBe(false);
    expect(saves.load()).toBeNull();
    expect(saves.loadSettings().quality).toBe('high');
  });
});
