import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/data/balance';
import { ENEMIES } from '../../src/data/enemies';
import { MOVESETS } from '../../src/data/weapons';
import { dist } from '../../src/core/math';
import { shapeHits, strikePlayer } from '../../src/sim/combat';
import { startMove, telegraphOf } from '../../src/sim/enemy';
import { Rig, STEP } from './helpers';

const blow = (over: Partial<Parameters<typeof strikePlayer>[1]> = {}): Parameters<typeof strikePlayer>[1] => ({
  dmg: 20, knock: 0, fromX: 28, fromZ: 30, parry: true, unblockable: false, ...over,
});

describe('hit shapes', () => {
  it('arc respects range and angle', () => {
    const arc = { t: 'arc', range: 2, angle: 90 } as const;
    expect(shapeHits(arc, 0, 0, 0, 0, 2.3, 0.4)).toBe(true);
    expect(shapeHits(arc, 0, 0, 0, 0, 2.6, 0.4)).toBe(false);
    expect(shapeHits(arc, 0, 0, 0, 0, -1.5, 0.4)).toBe(false);
    expect(shapeHits(arc, 0, 0, 0, 1.4, 1.2, 0.2)).toBe(true);
  });
  it('line hits only along its length', () => {
    const line = { t: 'line', len: 4, width: 1 } as const;
    expect(shapeHits(line, 0, 0, Math.PI / 2, 3.5, 0, 0.3)).toBe(true);
    expect(shapeHits(line, 0, 0, Math.PI / 2, 3.5, 1.2, 0.3)).toBe(false);
    expect(shapeHits(line, 0, 0, Math.PI / 2, -1, 0, 0.3)).toBe(false);
  });
});

describe('movement', () => {
  it('reaches full speed in any of the eight directions', () => {
    for (let i = 0; i < 8; i++) {
      const r = new Rig();
      const a = (i * Math.PI) / 4;
      r.run(1, { mx: Math.sin(a), mz: Math.cos(a) });
      const d = dist(r.w.player.x, r.w.player.z, 28, 28);
      expect(d).toBeGreaterThan(r.w.stats.speed * 0.9);
      expect(d).toBeLessThan(r.w.stats.speed * 1.01);
    }
  });
  it('never leaves the walkable area', () => {
    const r = new Rig();
    r.run(6, { mx: 1, mz: 0 });
    expect(r.w.level.field.sample(r.w.player.x, r.w.player.z)).toBeGreaterThan(r.w.player.r - 0.05);
  });
});

describe('light combo', () => {
  it('chains three different swings and spends stamina', () => {
    const r = new Rig();
    const e = r.enemy('dummy', 1.8);
    for (let i = 0; i < 3; i++) {
      r.run(STEP, { light: true });
      const id = MOVESETS.longsword.light[i].id;
      expect(r.w.player.attack?.def.id).toBe(id);
      r.until(() => r.w.player.attack?.phase === 'recovery');
      r.run(MOVESETS.longsword.light[i].chain + STEP);
    }
    expect(r.count('hit')).toBe(3);
    expect(e.hp).toBeLessThan(e.maxHp);
    expect(r.w.player.stamina).toBeLessThan(80);
  });
  it('accepts an early press through the input buffer', () => {
    const r = new Rig();
    r.run(STEP, { light: true });
    r.until(() => r.w.player.attack?.phase === 'active');
    r.run(STEP, { light: true });
    r.until(() => r.w.player.attack?.def.id === 'ls2', {}, 0.6);
  });
  it('starts over after a pause', () => {
    const r = new Rig();
    r.run(0.6, { light: true }).run(1.2).run(STEP, { light: true });
    expect(r.w.player.attack?.def.id).toBe('ls1');
  });
  it('hits each enemy once per swing', () => {
    const r = new Rig();
    r.enemy('dummy', 1.4);
    r.run(0.6, { light: true });
    expect(r.count('hit')).toBe(1);
  });
  it('freezes the action briefly on impact', () => {
    const r = new Rig();
    r.enemy('dummy', 1.4);
    r.run(STEP, { light: true });
    r.until(() => r.w.hitstop > 0);
    const t = r.w.time;
    r.run(STEP);
    expect(r.w.time).toBe(t);
  });
});

describe('dodge', () => {
  it('ignores damage during the invulnerable part only', () => {
    const r = new Rig();
    r.run(0.05, { dodge: true, mx: 1 });
    expect(strikePlayer(r.w, blow())).toBe('dodged');
    r.run(BALANCE.dodge.iframes);
    expect(strikePlayer(r.w, blow())).toBe('hit');
    expect(r.w.player.hp).toBeLessThan(r.w.stats.maxHp);
  });
  it('travels the listed distance', () => {
    const r = new Rig();
    r.run(BALANCE.dodge.time, { dodge: true, mx: 1 });
    expect(r.w.player.x - 28).toBeCloseTo(r.w.stats.dodgeDistance, 0);
  });
  it('reports a last-moment dodge once', () => {
    const r = new Rig();
    r.run(0.03, { dodge: true, mx: 1 });
    strikePlayer(r.w, blow());
    strikePlayer(r.w, blow());
    r.run(STEP);
    expect(r.count('perfectDodge')).toBe(1);
  });
  it('needs stamina', () => {
    const r = new Rig();
    r.w.player.stamina = 0;
    r.w.player.staminaWait = 1;
    r.run(STEP, { dodge: true, mx: 1 });
    expect(r.w.player.state).toBe('free');
    expect(r.get('denied')[0].why).toBe('stamina');
  });
});

describe('block and parry', () => {
  it('parries inside the window, staggers the attacker and opens a counter', () => {
    const r = new Rig();
    const e = r.enemy('sailor', 1.6);
    r.run(0.05, { blockHeld: true });
    const result = strikePlayer(r.w, blow({ attacker: e, fromX: e.x, fromZ: e.z }));
    expect(result).toBe('parried');
    expect(r.w.player.hp).toBe(r.w.stats.maxHp);
    expect(e.state).toBe('stagger');
    expect(r.w.player.counterT).toBeGreaterThan(1);
    r.run(0.4, { blockHeld: false });
    r.run(STEP, { light: true });
    expect(r.w.player.attack?.counter).toBe(true);
    r.run(0.5);
    const hit = r.get('hit').find((h) => h.counter);
    expect(hit?.crit).toBe(true);
    expect(hit!.dmg).toBeGreaterThan(r.w.stats.damage * 4);
  });
  it('after the window it only blocks: chip damage and stamina loss', () => {
    const r = new Rig();
    r.run(0.4, { blockHeld: true });
    const before = r.w.player.stamina;
    expect(strikePlayer(r.w, blow())).toBe('blocked');
    expect(r.w.player.stamina).toBeLessThan(before);
    expect(r.w.stats.maxHp - r.w.player.hp).toBeLessThan(5);
  });
  it('does not cover the back', () => {
    const r = new Rig();
    r.run(0.05, { blockHeld: true });
    expect(strikePlayer(r.w, blow({ fromZ: 26 }))).toBe('hit');
  });
  it('unblockable attacks go through', () => {
    const r = new Rig();
    r.run(0.05, { blockHeld: true });
    expect(strikePlayer(r.w, blow({ unblockable: true }))).toBe('hit');
  });
  it('mashing block does not re-arm the parry', () => {
    const r = new Rig();
    r.run(0.3, { blockHeld: true }).run(0.05).run(0.05, { blockHeld: true });
    expect(strikePlayer(r.w, blow())).toBe('blocked');
  });
  it('breaks when stamina runs out', () => {
    const r = new Rig();
    r.run(0.4, { blockHeld: true });
    r.w.player.stamina = 5;
    expect(strikePlayer(r.w, blow())).toBe('broken');
    expect(r.w.player.state).toBe('stagger');
  });
});

describe('enemy attacks', () => {
  it('every damaging attack warns for at least 0.3 s, and the first beat for 0.45 s', () => {
    for (const def of Object.values(ENEMIES)) {
      for (const m of def.moves) {
        m.beats.forEach((b, i) => {
          if (!b.dmg) return;
          expect(b.shape, `${def.id}.${m.id} needs a visible shape`).toBeDefined();
          expect(b.windup + (b.move?.kind === 'leap' ? b.active * 0.8 : 0), `${def.id}.${m.id}[${i}]`).toBeGreaterThanOrEqual(i === 0 ? 0.45 : 0.3);
        });
      }
    }
  });
  it('shows a telegraph for the whole wind-up, then hits', () => {
    const r = new Rig();
    const e = r.enemy('sailor', 1.7);
    startMove(r.w, e, e.def.moves[0]);
    const wind = e.def.moves[0].beats[0].windup;
    r.run(wind - 0.05);
    expect(telegraphOf(e)?.progress).toBeGreaterThan(0.85);
    expect(r.count('playerHit')).toBe(0);
    r.run(0.25);
    expect(r.count('playerHit')).toBe(1);
  });
  it('wakes up, approaches and attacks by itself', () => {
    const r = new Rig();
    const e = r.enemy('sailor', 7, false);
    e.wait = 0;
    r.until(() => r.count('playerHit') > 0, {}, 12);
  });
});

describe('damage and death', () => {
  it('poison that pushes a boss into its next phase while other effects run does not break', () => {
    const r = new Rig();
    const e = r.w.spawnEnemy('mother', 28, 32);
    e.hp = Math.ceil(e.maxHp * ENEMIES.mother.boss!.phases[1].at) + 1;
    e.status = { poison: { n: 5, t: 5, tick: 0.45, power: 60 }, bleed: { n: 3, t: 5, tick: 0.2, power: 10 }, burn: { n: 1, t: 5, tick: 0.1, power: 10 } };
    r.run(1);
    expect(e.phase).toBe(1);
  });
  it('killing gives experience and gold that flies to the player', () => {
    const r = new Rig();
    const e = r.enemy('crab', 1.4);
    e.hp = 1;
    r.run(0.6, { light: true });
    expect(e.state).toBe('dead');
    r.run(3);
    expect(r.w.profile.xp).toBe(ENEMIES.crab.xp);
    expect(r.w.profile.gold).toBeGreaterThanOrEqual(ENEMIES.crab.gold[0]);
  });
  it('dying drops all gold, and walking over it brings it back', () => {
    const r = new Rig();
    r.w.profile.gold = 120;
    strikePlayer(r.w, blow({ dmg: 9999 }));
    expect(r.w.player.state).toBe('dead');
    expect(r.w.profile.gold).toBe(0);
    expect(r.w.profile.lost).toMatchObject({ level: 'empty', gold: 120 });
    const again = new Rig(r.w.profile, undefined, { x: 24, z: 28, facing: 0 });
    again.until(() => again.count('goldRecovered') > 0, { mx: 1 }, 3);
    expect(again.w.profile.gold).toBe(120);
    expect(again.w.profile.lost).toBeNull();
  });
});
