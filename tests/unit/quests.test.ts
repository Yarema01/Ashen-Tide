import { describe, expect, it } from 'vitest';
import { ENEMIES } from '../../src/data/enemies';
import { ARMORS, ITEMS, MATERIALS, RUNES } from '../../src/data/items';
import { LEVELS } from '../../src/data/levels';
import { QUESTS, QUEST_SCENES } from '../../src/data/quests';
import { WEAPONS } from '../../src/data/weapons';
import { parseProfile } from '../../src/save';
import { killEnemy } from '../../src/sim/combat';
import { newProfile, setFlag, type Profile } from '../../src/sim/profile';
import { finishQuest, isDone, isReady, questFor, questProgress, startQuest } from '../../src/sim/quests';
import { World } from '../../src/sim/world';

const quests = Object.values(QUESTS);
const levels = Object.values(LEVELS);
const drain = (w: World): string[] => w.drain().map((e) => (e.e === 'quest' ? `quest ${e.id} ${e.n}/${e.of}` : e.e));

/** Does what a quest asks, in the levels where it is asked. */
function carryOut(p: Profile, id: string): void {
  const g = QUESTS[id].goal;
  if (g.t === 'bring') {
    new World(LEVELS.village, p).collect({ t: 'mat', id: g.mat, n: g.n }, 0, 0);
    return;
  }
  for (const l of levels) {
    const w = new World(l, p);
    if (g.t === 'find') {
      for (const k of l.keys) if (g.keys.includes(k.id)) {
        w.player.x = k.x;
        w.player.z = k.z;
        w.interactions.update(0.01, 0.01, { interact: false } as never);
      }
    } else for (const e of [...w.enemies]) if ((g.t === 'slay' ? e.def.id === g.enemy : l.enemies[e.slot]?.quest === id) && !isReady(p, QUESTS[id])) killEnemy(w, e);
  }
}

describe('side quests', () => {
  it('only name things that exist', () => {
    const npcs = levels.flatMap((l) => l.npcs).map((n) => n.id);
    const story = ['metWarden', 'sealGiven', 'motherTold', ...levels.filter((l) => l.boss).map((l) => l.boss!.flag)];
    for (const q of quests) {
      expect(npcs).toContain(q.npc);
      for (const r of q.requires) expect(r.startsWith('questDone:') ? !!QUESTS[r.slice(10)] : story.includes(r), `${q.id} needs ${r}`).toBe(true);
      const g = q.goal;
      if (g.t === 'slay') expect(ENEMIES[g.enemy]).toBeDefined();
      if (g.t === 'bring') expect(MATERIALS[g.mat]).toBeDefined();
      if (g.t === 'find') for (const k of g.keys) expect(levels.flatMap((l) => l.keys).find((o) => o.id === k)?.quest).toBe(q.id);
      if (g.t === 'hunt') expect(levels.flatMap((l) => l.enemies).filter((e) => e.quest === q.id)).toHaveLength(g.n);
      for (const l of q.reward) if ('id' in l) expect({ ...MATERIALS, ...ITEMS, ...RUNES, ...WEAPONS, ...ARMORS }[l.id], `${q.id} ${l.id}`).toBeDefined();
      for (const part of ['offer', 'yes', 'end']) expect(QUEST_SCENES[`quest:${q.id}:${part}`].length).toBeGreaterThan(0);
    }
    for (const l of levels) for (const o of [...l.keys, ...l.enemies]) if (o.quest) expect(QUESTS[o.quest]).toBeDefined();
  });

  it('can all be taken, done and handed in, in story order', () => {
    const p = newProfile();
    for (const f of ['metWarden', 'captain', 'sealGiven', 'mother', 'motherTold', 'yrsa', 'ilvane']) setFlag(p, f);
    for (let round = 0; round < quests.length; round++) {
      for (const n of levels.flatMap((l) => l.npcs)) {
        const next = questFor(p, n.id);
        if (!next) continue;
        expect(next.state).toBe('open');
        expect(startQuest(p, next.q.id)).toBe(true);
        expect(startQuest(p, next.q.id)).toBe(false);
        expect(questFor(p, n.id)!.state).toBe('waiting');
        carryOut(p, next.q.id);
        expect(isReady(p, next.q), next.q.id).toBe(true);
        const gold = p.gold;
        const w = new World(LEVELS.village, p);
        expect(finishQuest(w, next.q.id)).toBe(true);
        expect(finishQuest(w, next.q.id)).toBe(false);
        expect(drain(w)).toContain('questDone');
        const pay = next.q.reward.find((l) => l.t === 'gold');
        if (pay?.t === 'gold') expect(p.gold).toBe(gold + pay.n);
      }
    }
    for (const q of quests) expect(isDone(p, q.id), q.id).toBe(true);
  });

  it('places its things only while the quest is being done', () => {
    const p = newProfile();
    const archers = (): number => new World(LEVELS.forest, p).enemies.length;
    const before = archers();
    setFlag(p, 'sealGiven');
    startQuest(p, 'hunters');
    expect(archers()).toBe(before + 3);
    setFlag(p, 'questDone:hunters');
    expect(archers()).toBe(before);
  });

  it('counts kills only after the quest was taken, and announces each', () => {
    const p = newProfile();
    setFlag(p, 'metWarden');
    const w = new World(LEVELS.shore, p);
    const sailors = w.enemies.filter((e) => e.def.id === 'sailor');
    killEnemy(w, sailors[0]);
    startQuest(p, 'buttons');
    expect(questProgress(p, QUESTS.buttons)).toEqual({ n: 0, of: 8 });
    w.drain();
    killEnemy(w, sailors[1]);
    expect(drain(w)).toContain('quest buttons 1/8');
  });

  it('takes the material that was asked for', () => {
    const p = newProfile();
    setFlag(p, 'sealGiven');
    startQuest(p, 'handle');
    p.materials.thornwood = 7;
    finishQuest(new World(LEVELS.village, p), 'handle');
    expect(p.materials.thornwood).toBe(2);
  });

  it('is kept in the save, and older saves still load', () => {
    const p = newProfile();
    p.quests = { buttons: 3 };
    setFlag(p, 'quest:buttons');
    expect(parseProfile(JSON.stringify(p))).toEqual(p);
    const { quests: _, ...old } = newProfile();
    expect(parseProfile(JSON.stringify(old))!.quests).toEqual({});
    expect(parseProfile(JSON.stringify({ ...p, quests: { buttons: 2, nonsense: 4 } }))!.quests).toEqual({ buttons: 2 });
  });
});
