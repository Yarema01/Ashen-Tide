import { describe, expect, it } from 'vitest';
import { SKILLS, TREES } from '../../src/data/skills';
import { MOVESETS, WEAPONS } from '../../src/data/weapons';
import type { WeaponKind } from '../../src/data/types';
import { CLIPS } from '../../src/render/anim/clips';
import { deriveStats, newProfile, type Profile } from '../../src/sim/profile';
import { newWeapon } from '../../src/sim/trade';
import { Rig } from './helpers';

const holding = (id: string, skills: Record<string, number> = {}): Profile => {
  const p = newProfile();
  p.weapons = [newWeapon(id)];
  p.skills = skills;
  return p;
};
const kinds = Object.keys(MOVESETS) as WeaponKind[];

describe('weapon trees', () => {
  it('every weapon type has a tree of four skills', () => {
    for (const k of kinds) {
      expect(TREES[k], k).toBeDefined();
      expect(Object.values(SKILLS).filter((s) => s.tree === k && s.mod).length, k).toBe(4);
    }
  });

  it('a skill works only with its own weapon type', () => {
    const skills = { sharpPoint: 3, cleanCuts: 3 };
    const spear = deriveStats(holding('pike', skills));
    expect(spear.crit).toBeCloseTo(deriveStats(holding('pike')).crit + 0.12);
    expect(spear.moves.light[0].dmg).toBe(MOVESETS.spear.light[0].dmg);
    const sword = deriveStats(holding('longsword', skills));
    expect(sword.crit).toBeCloseTo(deriveStats(holding('longsword')).crit);
    expect(sword.moves.light[0].dmg).toBeCloseTo(MOVESETS.longsword.light[0].dmg * 1.24);
  });

  it('leaves the shared moveset untouched', () => {
    const before = JSON.stringify(MOVESETS);
    for (const id of Object.keys(WEAPONS)) deriveStats(holding(id, Object.fromEntries(Object.values(SKILLS).map((s) => [s.id, s.ranks.length]))));
    expect(JSON.stringify(MOVESETS)).toBe(before);
  });
});

describe('spear', () => {
  it('has a swing to show for every attack', () => {
    const m = MOVESETS.spear;
    for (const a of [...m.light, m.finisher, m.heavy, m.charged!, m.counter]) expect(CLIPS[a.anim], a.id).toBeDefined();
  });

  it('a held heavy attack charges forward and hits from far away', () => {
    const r = new Rig(holding('pike'));
    const e = r.enemy('dummy', 6);
    const hp = e.hp;
    r.run(MOVESETS.spear.chargeTime! + 0.05, { heavy: true, heavyHeld: true }).run(0.6);
    expect(e.hp).toBeLessThan(hp);
    expect(r.w.player.z !== 0 || r.w.player.x !== 0).toBe(true);
  });
});
