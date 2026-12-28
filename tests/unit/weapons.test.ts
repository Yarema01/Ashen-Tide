import { describe, expect, it } from 'vitest';
import { ENEMIES } from '../../src/data/enemies';
import { MOVESETS, WEAPONS } from '../../src/data/weapons';
import type { PlayerAttack, WeaponKind } from '../../src/data/types';
import { newProfile, type Profile } from '../../src/sim/profile';
import { newWeapon } from '../../src/sim/trade';
import { CLIPS, swingTime } from '../../src/render/anim/clips';
import { Rig, STEP } from './helpers';

const holding = (id: string, skills: Record<string, number> = {}): Profile => {
  const p = newProfile();
  p.weapons = [newWeapon(id)];
  p.skills = skills;
  return p;
};
const shielded = Object.values(ENEMIES).find((e) => e.shield)!;
const all = (k: WeaponKind): PlayerAttack[] => [...MOVESETS[k].light, MOVESETS[k].finisher, MOVESETS[k].heavy, ...(MOVESETS[k].charged ? [MOVESETS[k].charged!] : []), MOVESETS[k].counter];

describe('three weapons, three ways to fight', () => {
  const perSecond = (k: WeaponKind, damage: number): number => {
    const c = MOVESETS[k].light;
    return (damage * c.reduce((n, a) => n + a.dmg * (a.hits ?? 1), 0)) / c.reduce((n, a) => n + a.windup + a.active + a.chain, 0);
  };

  it('twin blades swing fastest and the greatsword hits hardest', () => {
    const beat = (k: WeaponKind): number => MOVESETS[k].light[0].windup + MOVESETS[k].light[0].active + MOVESETS[k].light[0].chain;
    expect(beat('twin')).toBeLessThan(beat('longsword') * 0.75);
    expect(beat('great')).toBeGreaterThan(beat('longsword') * 1.6);
    const blow = (id: string): number => WEAPONS[id].damage * MOVESETS[WEAPONS[id].kind].light[0].dmg;
    expect(blow('greatsword')).toBeGreaterThan(blow('longsword') * 1.6);
    expect(blow('twinblades')).toBeLessThan(blow('longsword'));
  });

  it('none of them is far ahead in plain damage over time', () => {
    const rates = [perSecond('longsword', WEAPONS.longsword.damage), perSecond('twin', WEAPONS.twinblades.damage), perSecond('great', WEAPONS.greatsword.damage)];
    expect(Math.max(...rates) / Math.min(...rates)).toBeLessThan(1.6);
  });

  it('every attack has a swing to show', () => {
    for (const k of ['longsword', 'twin', 'great'] as const) for (const a of all(k)) expect(CLIPS[a.anim], a.id).toBeDefined();
  });
});

describe('twin blades', () => {
  it('the flurry lands many cuts and leaves the target bleeding', () => {
    const r = new Rig(holding('twinblades'));
    const e = r.enemy('dummy', 1.6);
    r.run(STEP, { heavy: true, heavyHeld: true }).run(1.2);
    expect(r.count('hit')).toBeGreaterThanOrEqual(6);
    expect(e.status.bleed?.n).toBeGreaterThanOrEqual(3);
    const hp = e.hp;
    r.run(2);
    expect(e.hp).toBeLessThan(hp);
  });
});

describe('greatsword', () => {
  it('a charged slam breaks a shield in one blow', () => {
    const r = new Rig(holding('greatsword'));
    const e = r.enemy(shielded.id, 2.2);
    r.run(MOVESETS.great.chargeTime! + 0.05, { heavy: true, heavyHeld: true }).run(0.4);
    expect(e.shield).toBe(0);
    expect(r.count('shieldBreak')).toBe(1);
    expect(e.state).toBe('stagger');
  });

  it('letting go early gives the short slam, which does not', () => {
    const r = new Rig(holding('greatsword'));
    const e = r.enemy(shielded.id, 2.2);
    r.run(0.2, { heavy: true, heavyHeld: true }).run(0.05);
    expect(r.w.player.attack?.def.id).toBe('gsH');
    r.run(0.5);
    expect(r.count('shieldHit')).toBe(1);
    expect(r.count('shieldBreak')).toBe(0);
    expect(e.shield).toBeGreaterThanOrEqual(0);
  });

  it('can still dodge out of the charge', () => {
    const r = new Rig(holding('greatsword'));
    r.run(0.3, { heavy: true, heavyHeld: true });
    expect(r.w.player.state).toBe('charge');
    r.run(STEP, { dodge: true, heavyHeld: true, mx: 1 });
    expect(r.w.player.state).toBe('dodge');
  });
});

describe('swing timing on screen', () => {
  it('shows the blade at the target when the hit counts, and never runs backwards', () => {
    for (const k of ['longsword', 'twin', 'great'] as const) {
      for (const a of all(k)) {
        if (a.anim === 'twinFlurry') continue;
        const at = swingTime(a.anim, 'active', 0, a.windup, a.active);
        expect(at.t, a.id).toBeGreaterThan(CLIPS[a.anim].snap === 'in' ? 0.7 : 0.15);
        const before = swingTime(a.anim, 'windup', a.windup - 1e-6, a.windup, a.active);
        expect(before.phase).toBe('active');
        expect(before.t).toBeCloseTo(at.t, 3);
      }
    }
  });
});
