import { describe, expect, it } from 'vitest';
import { LEVELS } from '../../src/data/levels';
import { parseProfile } from '../../src/save';
import { killEnemy } from '../../src/sim/combat';
import { newProfile } from '../../src/sim/profile';
import { useDye } from '../../src/sim/trade';
import { Rig } from './helpers';

describe('armour dyes', () => {
  it('are paid for once and kept in the save', () => {
    const p = newProfile();
    expect(useDye(p, 'crimson')).toBe(false);
    p.gold = 100;
    expect(useDye(p, 'crimson')).toBe(true);
    useDye(p, null);
    useDye(p, 'crimson');
    expect(p.gold).toBe(40);
    expect(parseProfile(JSON.stringify(p))).toMatchObject({ dye: 'crimson', dyes: ['crimson'] });
  });
});

describe.each([['shore', 'wrecker', 'wreckfang'], ['forest', 'huntress', 'palespear']])('the secret boss of %s', (level, boss, weapon) => {
  it('gives its weapon once and stays dead', () => {
    const profile = newProfile();
    const r = new Rig(profile, LEVELS[level], 'start');
    const e = r.w.boss!.enemy;
    expect(e.def.id).toBe(boss);
    r.w.startBoss(e);
    killEnemy(r.w, e);
    r.w.player.x = e.x;
    r.w.player.z = e.z;
    r.run(2);
    expect(profile.weapons.map((w) => w.id)).toContain(weapon);
    expect(new Rig(profile, LEVELS[level], 'start').w.boss).toBeNull();
  });
});
