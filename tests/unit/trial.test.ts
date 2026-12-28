import { describe, expect, it } from 'vitest';
import { ENEMIES } from '../../src/data/enemies';
import { LEVELS } from '../../src/data/levels';
import { CAST, TRIALS } from '../../src/data/trials';
import { parseProfile } from '../../src/save';
import { killEnemy, strikePlayer } from '../../src/sim/combat';
import { idleInput } from '../../src/sim/input';
import { isFinished, newProfile, nextVoyage, setFlag, type Profile } from '../../src/sim/profile';
import { pickWave, recordKey, rushBosses } from '../../src/sim/trial';
import { World } from '../../src/sim/world';

const run = (w: World, seconds: number): void => {
  for (let i = 0; i < seconds * 120; i++) w.step(1 / 120, idleInput());
};
const veteran = (): Profile => {
  const p = newProfile();
  for (const f of ['captain', 'mother', 'keeper']) setFlag(p, f);
  p.gold = 50;
  return p;
};
const enter = (p: Profile, trial: 'rush' | 'survival'): World => {
  const w = new World(LEVELS.pit, p, { trial });
  w.god = true;
  return w;
};

describe('the pit', () => {
  it('only names enemies and bosses that exist', () => {
    for (const id of TRIALS.rush.bosses) expect(ENEMIES[id].boss, id).toBeDefined();
    for (const c of CAST) expect(ENEMIES[c.type], c.type).toBeDefined();
  });

  it('sends the beaten bosses one by one, pays, and keeps the best time', () => {
    const p = veteran();
    const w = enter(p, 'rush');
    const flags = [...p.flags];
    expect(rushBosses(p)).toEqual(['captain', 'mother', 'keeper']);
    const seen: string[] = [];
    for (let i = 0; i < 3; i++) {
      run(w, TRIALS.rest + 0.5);
      expect(w.boss!.state).toBe('fighting');
      seen.push(w.boss!.enemy.def.id);
      killEnemy(w, w.boss!.enemy);
      run(w, 1.5);
    }
    expect(seen).toEqual(['captain', 'mother', 'keeper']);
    expect(w.trial!.phase).toBe('done');
    expect(p.records[recordKey('rush', 3)]).toBeCloseTo(w.trial!.time);
    expect(p.gold).toBe(50 + 3 * TRIALS.rush.gold);
    // Nothing of the bosses can be earned twice.
    expect(p.materials).toEqual({});
    expect(p.xp).toBe(0);
    expect(p.flags).toEqual(flags);
    run(w, 10);
    expect(w.enemies.filter((e) => e.state !== 'dead')).toEqual([]);
  });

  it('sends endless waves that grow, and remembers how many were held', () => {
    const p = veteran();
    const w = enter(p, 'survival');
    for (let i = 1; i <= 6; i++) {
      run(w, TRIALS.rest + 0.5);
      const alive = w.enemies.filter((e) => e.state !== 'dead');
      expect(alive.length, `wave ${i}`).toBeGreaterThan(0);
      expect(w.trial!.n).toBe(i);
      for (const e of alive) killEnemy(w, e);
      run(w, 0.1);
      expect(p.records.survival).toBe(i);
    }
    expect(w.difficulty.hp).toBeCloseTo(1 + 5 * TRIALS.survival.hpPerWave);
  });

  it('keeps waves within the limit, with a big one every few waves', () => {
    for (let n = 1; n <= 60; n++) {
      let k = n;
      const list = pickWave(n, () => ((k = (k * 7919 + 13) % 1009) / 1009));
      expect(list.length).toBeGreaterThan(0);
      expect(list.length).toBeLessThanOrEqual(TRIALS.survival.maxEnemies);
      const big = list.some((t) => CAST.find((c) => c.type === t)!.big);
      expect(big).toBe(n % TRIALS.survival.bigEvery === 0);
    }
  });

  it('takes no gold from those who fall', () => {
    const p = veteran();
    const w = new World(LEVELS.pit, p, { trial: 'survival' });
    strikePlayer(w, { dmg: 99999, knock: 0, fromX: 0, fromZ: 0, parry: false, unblockable: true });
    expect(w.player.state).toBe('dead');
    expect(p.gold).toBe(50);
    expect(p.lost).toBeNull();
    run(w, 6);
    expect(w.enemies).toEqual([]);
  });
});

describe('New Game+', () => {
  it('keeps the hero and starts the story over', () => {
    const p = { ...veteran(), level: 20, materials: { rimeiron: 4 }, records: { survival: 7 }, keys: ['iceKey'], lamps: ['shore/x'] };
    expect(isFinished(p)).toBe(false);
    setFlag(p, 'ending:dark');
    expect(isFinished(p)).toBe(true);
    const q = nextVoyage(p);
    expect(q).toMatchObject({ cycle: 1, level: 20, gold: 50, materials: { rimeiron: 4 }, records: { survival: 7 }, flags: [], keys: [], lamps: [], home: { level: 'shore' } });
    expect(parseProfile(JSON.stringify(q))).toEqual(q);
  });

  it('makes enemies stronger, and more so each time', () => {
    const hp = [0, 1, 2].map((cycle) => new World(LEVELS.shore, { ...newProfile(), cycle }).enemies.find((e) => e.def.id === 'sailor')!.maxHp);
    expect(hp[0]).toBe(ENEMIES.sailor.hp);
    expect(hp[1]).toBeGreaterThan(hp[0] * 2);
    expect(hp[2]).toBeGreaterThan(hp[1]);
  });

  it('teaches each main boss one more move', () => {
    for (const id of ['captain', 'mother', 'keeper']) {
      const e = ENEMIES[id];
      expect(e.moves.some((m) => m.id === e.boss!.again), id).toBe(true);
      expect(e.boss!.phases.some((q) => q.moves.includes(e.boss!.again!)), id).toBe(false);
    }
  });
});
