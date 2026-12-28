import { describe, expect, it } from 'vitest';
import { BESTIARY } from '../../src/data/bestiary';
import { DEEDS } from '../../src/data/deeds';
import { ENEMIES } from '../../src/data/enemies';
import { LEVELS } from '../../src/data/levels';
import { QUESTS } from '../../src/data/quests';
import { WEAPONS } from '../../src/data/weapons';
import { parseProfile } from '../../src/save';
import { killEnemy } from '../../src/sim/combat';
import { newDeeds, rememberBosses } from '../../src/sim/deeds';
import { newProfile, nextVoyage, setFlag } from '../../src/sim/profile';
import { newWeapon } from '../../src/sim/trade';
import { World } from '../../src/sim/world';

describe('bestiary', () => {
  it('has an entry for everyone who can be put to rest, and nobody else', () => {
    expect(Object.keys(BESTIARY).sort()).toEqual(Object.keys(ENEMIES).filter((id) => ENEMIES[id].ai !== 'dummy').sort());
  });

  it('counts by kind', () => {
    const p = newProfile();
    const w = new World(LEVELS.shore, p);
    const sailors = w.enemies.filter((e) => e.def.id === 'sailor').slice(0, 2);
    for (const e of sailors) killEnemy(w, e);
    expect(p.bestiary).toEqual({ sailor: 2 });
  });

  it('knows the bosses of older saves', () => {
    const p = newProfile();
    setFlag(p, 'captain');
    rememberBosses(p);
    rememberBosses(p);
    expect(p.bestiary).toEqual({ captain: 1 });
  });
});

describe('achievements', () => {
  it('has 24 of them with ids of their own, and none on a new voyage', () => {
    expect(new Set(DEEDS.map((d) => d.id)).size).toBe(24);
    expect(newDeeds(newProfile())).toEqual([]);
  });

  it('gives each once, and keeps it on the next voyage and in the save', () => {
    const p = newProfile();
    setFlag(p, 'ending:light');
    p.stats.kills = 120;
    expect(newDeeds(p).map((d) => d.id)).toEqual(['light', 'kills100']);
    expect(newDeeds(p)).toEqual([]);
    const q = nextVoyage(p);
    expect(newDeeds(q).map((d) => d.id)).toEqual(['again']);
    expect(parseProfile(JSON.stringify(q))!.deeds).toEqual(['light', 'kills100', 'again']);
  });

  it('can all be reached', () => {
    const p = newProfile();
    const levels = Object.values(LEVELS);
    for (const id of Object.keys(BESTIARY)) p.bestiary[id] = 1;
    for (const id of Object.keys(QUESTS)) setFlag(p, `questDone:${id}`);
    p.notes = levels.flatMap((l) => l.notes.map((n) => `${l.id}/${n.id}`));
    p.lamps = levels.flatMap((l) => l.lamps.map((n) => `${l.id}/${n.id}`));
    p.weapons = Object.keys(WEAPONS).map((id) => newWeapon(id, 10));
    Object.assign(p, { level: 40, cycle: 1, stats: { ...p.stats, kills: 1000, parries: 250 }, records: { survival: 10, rush5: 300 } });
    setFlag(p, 'ending:light');
    setFlag(p, 'ending:dark');
    expect(newDeeds(p)).toHaveLength(24);
  });
});
