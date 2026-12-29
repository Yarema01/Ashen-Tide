import { describe, expect, it } from 'vitest';
import { ENEMIES, HAZARDS, PROJECTILES } from '../../src/data/enemies';
import { ARMORS, ITEMS, MATERIALS, RUNES } from '../../src/data/items';
import { LEVELS } from '../../src/data/levels';
import { SCENES, TALK, TUTORIALS } from '../../src/data/story';
import type { LevelDef, Loot } from '../../src/data/types';
import { WEAPONS } from '../../src/data/weapons';
import { insideShape } from '../../src/sim/field';
import { Level } from '../../src/sim/level';
import { PROPS } from '../../src/render/scenery';
import { THEMES } from '../../src/render/themes';

const levels = Object.values(LEVELS);

function lootOk(l: Loot): boolean {
  switch (l.t) {
    case 'mat': return l.id in MATERIALS;
    case 'item': return l.id in ITEMS;
    case 'rune': return l.id in RUNES;
    case 'weapon': return l.id in WEAPONS;
    case 'armor': return l.id in ARMORS;
    default: return true;
  }
}

/** Everything the player must be able to stand next to. */
function places(def: LevelDef): { name: string; x: number; z: number; reach: number }[] {
  const out: { name: string; x: number; z: number; reach: number }[] = [];
  const add = (kind: string, list: { id?: string; type?: string; x: number; z: number }[], reach: number): void =>
    list.forEach((o, i) => out.push({ name: `${kind} ${o.id ?? o.type ?? i}`, x: o.x, z: o.z, reach }));
  add('spawn', Object.entries(def.spawns).map(([id, s]) => ({ id, ...s })), 0.2);
  add('lamp', def.lamps, 1.5);
  add('fishing', def.fishing ?? [], 0.8);
  add('chest', def.chests, 1.5);
  add('key', def.keys, 0.6);
  add('note', def.notes, 1.5);
  add('npc', def.npcs, 1.8);
  add('exit', def.exits, 0.8);
  add('enemy', def.enemies, 0.8);
  add('trap', def.traps.map((t, i) => ({ id: `${t.type} ${i}`, x: t.x, z: t.z })), 0.8);
  for (const p of def.puzzles) {
    if (p.t === 'sequence') add('bell', p.bells, 1.5);
    else if (p.t === 'pods') add('pod', p.pods, 1.5);
    else add('mirror', p.mirrors, 1.5);
  }
  for (const e of def.encounters) e.waves.flat().forEach((o, i) => out.push({ name: `wave ${e.id} ${o.type} ${i}`, x: o.x, z: o.z, reach: 0.8 }));
  if (def.boss) out.push({ name: 'boss', x: def.boss.x, z: def.boss.z, reach: 0.8 });
  return out;
}

const touch = (level: Level, x: number, z: number, reach: number): boolean => {
  for (let r = 0; r <= reach; r += 0.3) for (let a = 0; a < 6.28; a += 0.5) if (level.nav.distanceAt(x + Math.sin(a) * r, z + Math.cos(a) * r) < Infinity) return true;
  return false;
};

describe.each(levels.map((l) => [l.id, l] as const))('level %s', (_id, def) => {
  it('only uses things that exist', () => {
    expect(THEMES[def.theme], def.theme).toBeDefined();
    for (const p of [...def.props, ...def.scatter]) expect(PROPS[p.type], p.type).toBeDefined();
    for (const e of [...def.enemies, ...def.encounters.flatMap((x) => x.waves.flat()), ...(def.boss ? [{ type: def.boss.type }] : [])]) expect(ENEMIES[e.type], e.type).toBeDefined();
    for (const c of def.chests) for (const l of c.loot) expect(lootOk(l), `${c.id} ${JSON.stringify(l)}`).toBe(true);
    for (const x of def.exits) {
      expect(LEVELS[x.to], `exit ${x.id} to ${x.to}`).toBeDefined();
      expect(LEVELS[x.to].spawns[x.spawn], `exit ${x.id} spawn ${x.spawn}`).toBeDefined();
    }
    for (const t of def.triggers) {
      if (t.tutorial) expect(TUTORIALS[t.tutorial], t.tutorial).toBeDefined();
      if (t.scene) expect(SCENES[t.scene], t.scene).toBeDefined();
    }
    for (const n of def.npcs) expect(TALK[n.id], n.id).toBeDefined();
    const doorIds = def.doors.map((d) => d.id);
    for (const id of [...def.encounters.flatMap((e) => e.doors), ...(def.boss?.doors ?? [])]) expect(doorIds).toContain(id);
    for (const d of def.doors) if (d.lock?.by === 'key') expect(def.keys.map((k) => k.id).concat(def.chests.flatMap((c) => c.loot.filter((l) => l.t === 'key').map((l) => (l as { id: string }).id)))).toContain(d.lock.key);
  });

  it('has unique ids', () => {
    for (const list of [def.chests, def.doors, def.keys, def.lamps, def.notes, def.npcs, def.exits, def.triggers, def.encounters, def.puzzles]) {
      const ids = list.map((o) => o.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('can be finished: every place is reachable, in an order the locks allow', () => {
    const level = new Level(def);
    const start = def.spawns.start;
    const keys = new Set<string>();
    // Flags earned elsewhere: bosses of other levels, and the warden opening the gate.
    const flags = new Set<string>(['sealGiven', ...levels.filter((l) => l !== def && l.boss).map((l) => l.boss!.flag)]);
    // Doors that seal a fight are open until it starts and after it ends.
    for (const d of level.doors) level.setDoor(d, d.def.lock?.by === 'boss' || d.def.lock?.by === 'encounter');
    for (let round = 0; round < 10; round++) {
      level.refreshNav();
      level.nav.solve(start.x, start.z, 1e9);
      for (const k of def.keys) if (touch(level, k.x, k.z, 0.6)) keys.add(k.id);
      for (const c of def.chests) for (const l of c.loot) if (l.t === 'key' && touch(level, c.x, c.z, 1.5)) keys.add(l.id);
      for (const p of def.puzzles) {
        const parts = p.t === 'sequence' ? p.bells : p.t === 'pods' ? p.pods : p.mirrors;
        if (parts.every((b) => touch(level, b.x, b.z, 1.5))) flags.add(p.flag);
      }
      for (const d of level.doors) {
        const lock = d.def.lock;
        if (d.open || !touch(level, d.def.x, d.def.z, 1.8)) continue;
        if (!lock || (lock.by === 'key' && keys.has(lock.key)) || (lock.by === 'flag' && flags.has(lock.flag))) level.setDoor(d, true);
      }
    }
    for (const d of level.doors) expect(d.open, `door ${d.def.id} never opens`).toBe(true);
    for (const p of places(def)) expect(touch(level, p.x, p.z, p.reach), `${p.name} at ${p.x},${p.z} cannot be reached`).toBe(true);
  });

  it('keeps locked doors locked until their condition holds', () => {
    const level = new Level(def);
    for (const d of level.doors) {
      if (d.def.lock?.by !== 'key' && d.def.lock?.by !== 'flag') continue;
      for (const o of level.doors) level.setDoor(o, o !== d);
      level.refreshNav();
      const n = { x: Math.sin(d.def.rot), z: Math.cos(d.def.rot) };
      level.nav.solve(d.def.x + n.x * 1.6, d.def.z + n.z * 1.6, 1e9);
      const far = level.nav.distanceAt(d.def.x - n.x * 1.6, d.def.z - n.z * 1.6);
      expect(far, `door ${d.def.id} can be walked around`).toBe(Infinity);
    }
  });

  it('has no pocket that a dodge could trap the player in', () => {
    const level = new Level(def);
    for (const d of level.doors) level.setDoor(d, true);
    level.refreshNav();
    level.nav.solve(def.spawns.start.x, def.spawns.start.z, 1e9);
    const traps: string[] = [];
    for (let z = 1; z < def.size[1]; z += 0.4) for (let x = 1; x < def.size[0]; x += 0.4) if (level.field.sample(x, z) > 0.55 && !touch(level, x, z, 0.9)) traps.push(`${x.toFixed(1)},${z.toFixed(1)}`);
    expect(traps).toEqual([]);
  });

  it('does not start fights on top of the player', () => {
    for (const s of [...Object.values(def.spawns), ...def.lamps]) {
      for (const e of def.enemies) if (ENEMIES[e.type].ai !== 'dummy' && def.kind !== 'arena') expect(Math.hypot(e.x - s.x, e.z - s.z), `${e.type} near ${JSON.stringify(s)}`).toBeGreaterThan(4.5);
      if (def.boss) expect(insideShape(def.boss.arena, s.x, s.z)).toBe(false);
    }
  });
});

describe('enemy data', () => {
  it.each(Object.values(ENEMIES).map((e) => [e.id, e] as const))('%s warns before every hit', (_id, e) => {
    for (const m of e.moves) {
      m.beats.forEach((b, i) => {
        expect(b.windup, `${m.id} beat ${i}`).toBeGreaterThanOrEqual(i === 0 ? 0.45 : 0.3);
        if (b.dmg) expect(b.shape, `${m.id} beat ${i} has no marking`).toBeDefined();
        for (const s of b.spawn ?? []) {
          if (s.t === 'projectile') expect(PROJECTILES[s.id], s.id).toBeDefined();
          else if (s.t === 'summon') expect(ENEMIES[s.enemy], s.enemy).toBeDefined();
          else {
            expect(HAZARDS[s.id], s.id).toBeDefined();
            const h = HAZARDS[s.id];
            // Rings and waves travel, so their distance is the warning. Anything else must announce itself.
            if (h.kind !== 'ring') expect(h.delay + (s.delay ?? 0), `${m.id} hazard ${s.id}`).toBeGreaterThanOrEqual(0.3);
          }
        }
      });
    }
    for (const d of e.drops) expect(MATERIALS[d.id], d.id).toBeDefined();
    if (e.boss) {
      expect(e.boss.phases.length).toBeGreaterThanOrEqual(2);
      for (const p of e.boss.phases) for (const id of [...p.moves, ...(p.opener ? [p.opener] : [])]) expect(e.moves.some((m) => m.id === id), `${e.id} ${id}`).toBe(true);
    }
  });
});
