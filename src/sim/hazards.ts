import { HAZARDS, PROJECTILES } from '../data/enemies';
import type { Spawn } from '../data/types';
import { angleDelta, angleTo, dist } from '../core/math';
import { addStatus, strikeEnemy, strikePlayer } from './combat';
import type { Enemy, Hazard, Projectile } from './entities';
import type { World } from './world';

const RAD = Math.PI / 180;

export function spawnProjectile(w: World, id: string, owner: number, x: number, z: number, angle: number): Projectile {
  const def = PROJECTILES[id];
  if (!def) throw new Error(`Unknown projectile: ${id}`);
  const q: Projectile = {
    id: w.newId(), def, team: 'enemy', owner, x, z, px: x, pz: z, r: def.radius, facing: angle, pfacing: angle, kx: 0, kz: 0,
    vx: Math.sin(angle) * def.speed, vz: Math.cos(angle) * def.speed, t: 0, hit: new Set(), dmg: def.dmg, width: def.radius, pierce: false,
  };
  w.projectiles.push(q);
  return q;
}

export function spawnHazard(w: World, id: string, owner: number, x: number, z: number, o: { delay?: number; angle?: number; r?: number; team?: 'enemy' | 'player' } = {}): Hazard {
  const def = HAZARDS[id];
  if (!def) throw new Error(`Unknown hazard: ${id}`);
  const h: Hazard = {
    id: w.newId(), def, owner, team: o.team ?? 'enemy', x, z, angle: o.angle ?? 0, pangle: o.angle ?? 0, reach: 0, preach: 0,
    t: 0, delay: def.delay + (o.delay ?? 0), r: o.r ?? def.r, hitT: 0, fired: false,
  };
  w.hazards.push(h);
  return h;
}

export function runSpawns(w: World, e: Enemy, spawns: Spawn[]): void {
  const p = w.player;
  for (const s of spawns) {
    if (s.t === 'projectile') {
      const n = s.count ?? 1;
      const base = s.ring ? e.facing : e.facing + Math.max(-0.35, Math.min(0.35, angleDelta(e.facing, angleTo(e.x, e.z, p.x, p.z))));
      for (let i = 0; i < n; i++) {
        const a = s.ring ? base + (i / n) * Math.PI * 2 : base + (n > 1 ? (i / (n - 1) - 0.5) * (s.spread ?? 30) * RAD : 0);
        spawnProjectile(w, s.id, e.id, e.x + Math.sin(a) * (e.r + 0.2), e.z + Math.cos(a) * (e.r + 0.2), a);
      }
      w.emit({ e: 'shoot', id: e.id, x: e.x, z: e.z, kind: s.id });
    } else if (s.t === 'summon') {
      const alive = w.enemies.filter((o) => o.summoned && o.state !== 'dead').length;
      for (let i = 0; i < Math.min(s.count, s.max - alive); i++) {
        const a = e.facing + (i / s.count) * Math.PI * 2 + 0.8;
        const spot = w.level.settle(e.x + Math.sin(a) * s.radius, e.z + Math.cos(a) * s.radius, 0.6);
        const m = w.spawnEnemy(s.enemy, spot.x, spot.z);
        m.summoned = true;
        m.encounter = 'summon';
        w.emit({ e: 'summon', x: spot.x, z: spot.z });
      }
    } else {
      const n = s.count ?? 1;
      const gap = s.stagger ?? 0;
      const delay = s.delay ?? 0;
      switch (s.pattern) {
        case 'self':
          spawnHazard(w, s.id, e.id, e.x, e.z, { delay, angle: e.facing, r: s.radius });
          break;
        case 'ahead':
          spawnHazard(w, s.id, e.id, e.x + Math.sin(e.facing) * (s.dist ?? 2), e.z + Math.cos(e.facing) * (s.dist ?? 2), { delay, angle: e.facing, r: s.radius });
          break;
        case 'target':
          for (let i = 0; i < n; i++) {
            w.after(i * gap, () => {
              const lead = i === 0 ? 0 : 0.25;
              const spot = w.level.settle(p.x + p.vx * lead, p.z + p.vz * lead, 0.3);
              spawnHazard(w, s.id, e.id, spot.x, spot.z, { delay, r: s.radius });
            });
          }
          break;
        case 'ring':
          for (let i = 0; i < n; i++) {
            const a = e.facing + (i / n) * Math.PI * 2;
            spawnHazard(w, s.id, e.id, e.x + Math.sin(a) * (s.dist ?? 4), e.z + Math.cos(a) * (s.dist ?? 4), { delay: delay + i * gap, angle: a, r: s.radius });
          }
          break;
        case 'line':
        case 'fan': {
          const arms = s.pattern === 'fan' ? [-28, 0, 28] : [0];
          for (const arm of arms) {
            const a = e.facing + arm * RAD;
            for (let i = 0; i < n; i++) {
              const d = e.r + 0.6 + (i + 0.5) * (s.dist ?? 1.6);
              const x = e.x + Math.sin(a) * d;
              const z = e.z + Math.cos(a) * d;
              if (w.level.field.sample(x, z) < 0) break;
              spawnHazard(w, s.id, e.id, x, z, { delay: delay + i * gap, angle: a, r: s.radius });
            }
          }
          break;
        }
        case 'centre': {
          // Evenly spread around the middle of the boss room, with a random first direction.
          const room = w.level.def.boss?.arena;
          const mid = room?.k === 'c' ? room : { x: e.homeX, z: e.homeZ };
          const base = w.rng.range(0, Math.PI * 2);
          for (let i = 0; i < n; i++) spawnHazard(w, s.id, e.id, mid.x, mid.z, { delay: delay + i * gap, angle: base + (i / n) * Math.PI * 2, r: s.radius });
          break;
        }
        case 'scatter':
          for (let i = 0; i < n; i++) {
            const a = w.rng.range(0, Math.PI * 2);
            const d = (s.dist ?? 8) * Math.sqrt(w.rng.next());
            const spot = w.level.settle(e.homeX + Math.sin(a) * d, e.homeZ + Math.cos(a) * d, 0.4);
            spawnHazard(w, s.id, e.id, spot.x, spot.z, { delay: delay + i * gap, angle: a, r: s.radius });
          }
          break;
      }
    }
  }
}

export function updateProjectiles(w: World, playerDt: number, enemyDt: number): void {
  const p = w.player;
  for (const q of w.projectiles) {
    const dt = q.team === 'player' ? playerDt : enemyDt;
    q.t += dt;
    if (q.def.homing && q.team === 'enemy' && q.t < q.def.life * 0.6) {
      const v = Math.hypot(q.vx, q.vz);
      const cur = Math.atan2(q.vx, q.vz);
      const want = angleTo(q.x, q.z, p.x, p.z);
      const a = cur + Math.max(-1, Math.min(1, angleDelta(cur, want))) * q.def.homing * dt;
      q.vx = Math.sin(a) * v;
      q.vz = Math.cos(a) * v;
      q.facing = a;
    }
    q.x += q.vx * dt;
    q.z += q.vz * dt;
    let done = q.t > q.def.life;
    if (!w.level.clear(q.px, q.pz, q.x, q.z, 0.02) || w.level.field.sample(q.x, q.z) < 0.02) done = true;

    if (!done && q.team === 'enemy') {
      if (dist(q.x, q.z, p.x, p.z) < q.r + p.r) {
        const r = strikePlayer(w, {
          dmg: q.dmg * w.difficulty.dmg, knock: q.def.knock, fromX: q.x - q.vx, fromZ: q.z - q.vz,
          parry: q.def.parry !== false, unblockable: !!q.def.unblockable, status: q.def.status, projectile: q,
        });
        if (r === 'parried') continue;
        if (r !== 'dodged' && r !== 'ignored') done = true;
      }
    } else if (!done) {
      const fx = q.x - q.px;
      const fz = q.z - q.pz;
      for (const e of w.enemies) {
        if (e.state === 'dead' || q.hit.has(e.id)) continue;
        const dx = e.x - q.x;
        const dz = e.z - q.z;
        const l = Math.hypot(fx, fz) || 1;
        const along = Math.abs((dx * fx + dz * fz) / l);
        const side = Math.abs((dx * fz - dz * fx) / l);
        if (along > e.r + 0.35 || side > e.r + q.width) continue;
        q.hit.add(e.id);
        strikeEnemy(w, e, { dmg: q.dmg, poise: q.poise ?? 24, guard: q.poise ?? 20, knock: e.def.boss && (q.knock ?? 0) < 0 ? 0 : q.knock ?? 5, hitstop: 0.04, shake: 0.22, proc: q.proc ?? 1, fromX: q.x - q.vx, fromZ: q.z - q.vz, element: q.element, ignoresShield: true, heavy: true });
        if (q.def.status && e.hp > 0) addStatus(w, e, q.def.status.id, q.def.status.stacks, 1);
        if (!q.pierce) done = true;
      }
    }
    if (done) {
      q.t = Infinity;
      w.emit({ e: 'land', x: q.x, z: q.z, kind: q.def.id, color: q.def.color });
      if (q.def.land && q.team === 'enemy') spawnHazard(w, q.def.land, q.owner, q.x, q.z);
    }
  }
  if (w.projectiles.some((q) => q.t === Infinity)) w.projectiles = w.projectiles.filter((q) => q.t !== Infinity);
}

export function updateHazards(w: World, playerDt: number, enemyDt: number): void {
  const p = w.player;
  for (const h of w.hazards) {
    const dt = h.team === 'player' ? playerDt : enemyDt;
    const def = h.def;
    h.t += dt;
    h.hitT -= dt;
    if (h.t < h.delay) continue;
    if (!h.fired) {
      h.fired = true;
      w.emit({ e: 'hazard', id: h.id, x: h.x, z: h.z, look: def.look, r: h.r, shake: def.shake ?? 0 });
    }
    if (def.kind === 'ring' || def.kind === 'wave') h.reach += (def.speed ?? 6) * dt;
    if (def.kind === 'beam') h.angle += (def.speed ?? 1) * dt;
    if (h.hitT > 0) continue;

    if (h.team === 'player') {
      let any = false;
      for (const e of w.enemies) {
        if (e.state === 'dead' || e.dormant || dist(h.x, h.z, e.x, e.z) > h.r + e.r) continue;
        any = true;
        strikeEnemy(w, e, { dmg: def.dmg, poise: 4, guard: 4, knock: 0, hitstop: 0, shake: 0, proc: 0, fromX: h.x, fromZ: h.z, element: 'fire', ignoresShield: true });
        addStatus(w, e, 'burn', 1, 2.4 * (w.stats.damage / 20));
      }
      if (any) h.hitT = def.tick ?? 0.5;
      continue;
    }

    if (!hazardTouches(h, p.x, p.z, p.r)) continue;
    let fx = h.x;
    let fz = h.z;
    if (def.kind === 'wave') {
      fx = p.x - Math.sin(h.angle);
      fz = p.z - Math.cos(h.angle);
    }
    const pool = def.kind === 'pool';
    const r = strikePlayer(w, { dmg: def.dmg * w.difficulty.dmg, knock: def.knock ?? 0, fromX: fx, fromZ: fz, parry: false, unblockable: def.unblockable !== false, status: def.status, soft: pool });
    if (r === 'ignored') continue;
    h.hitT = pool ? (def.tick ?? 0.6) : def.kind === 'beam' ? 0.9 : 99;
  }
  w.hazards = w.hazards.filter((h) => h.t < h.delay + h.def.life);
}

/** Whether a live hazard overlaps a circle. Also used by the autoplay bot to stay out of trouble. */
export function hazardTouches(h: Hazard, x: number, z: number, r: number): boolean {
  const d = dist(h.x, h.z, x, z);
  switch (h.def.kind) {
    case 'burst':
    case 'pool':
      return d < h.r + r * 0.6;
    case 'ring':
      return h.reach <= h.r && Math.abs(d - h.reach) < (h.def.thick ?? 0.8) / 2 + r;
    case 'beam': {
      const along = (x - h.x) * Math.sin(h.angle) + (z - h.z) * Math.cos(h.angle);
      const side = Math.abs((x - h.x) * Math.cos(h.angle) - (z - h.z) * Math.sin(h.angle));
      return along > 0 && along < h.r && side < (h.def.thick ?? 0.6) + r;
    }
    case 'wave': {
      const along = (x - h.x) * Math.sin(h.angle) + (z - h.z) * Math.cos(h.angle);
      const side = Math.abs((x - h.x) * Math.cos(h.angle) - (z - h.z) * Math.sin(h.angle));
      return Math.abs(along - h.reach) < (h.def.thick ?? 0.8) / 2 + r && side < h.r;
    }
  }
}
