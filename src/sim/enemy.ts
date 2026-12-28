import { BALANCE } from '../data/balance';
import { ENEMIES } from '../data/enemies';
import type { Beat, EnemyMove, HitShape } from '../data/types';
import { angleTo, clamp, dist, ease, turnToward } from '../core/math';
import { chillSlow, shapeHits, strikePlayer, tickEnemyStatus, wake } from './combat';
import type { Enemy } from './entities';
import { runSpawns } from './hazards';
import type { World } from './world';

const g = { x: 0, z: 0 };

export function createEnemy(w: World, type: string, x: number, z: number, facing = 0): Enemy {
  const def = ENEMIES[type];
  if (!def) throw new Error(`Unknown enemy: ${type}`);
  const hp = Math.round(def.hp * (def.ai === 'dummy' ? 1 : w.difficulty.hp));
  return {
    id: w.newId(), def, slot: -1, encounter: null, x, z, px: x, pz: z, r: def.radius, facing, pfacing: facing, kx: 0, kz: 0,
    hp, maxHp: hp, poise: def.poise, poiseWait: 0, state: 'idle', t: w.rng.range(0, 3), staggerTime: 0,
    move: null, beat: 0, beatPhase: 'windup', bt: 0, landed: false, tx: x, tz: z, sx: x, sz: z, lift: 0,
    cooldowns: {}, wait: 0, strafe: w.rng.chance(0.5) ? 1 : -1, strafeT: 0, homeX: x, homeZ: z,
    shield: def.shield?.hp ?? 0, phase: 0, dormant: false, invulnerable: false, status: {}, hurtT: 9, gait: 0, summoned: false,
  };
}

export function updateEnemy(w: World, e: Enemy, rawDt: number): void {
  e.hurtT += rawDt;
  if (e.state === 'dead') {
    e.t += rawDt;
    decayKnock(w, e, rawDt);
    return;
  }
  tickEnemyStatus(w, e, rawDt);
  if ((e.state as string) === 'dead') return;
  const p = w.player;
  const speedUp = e.def.boss?.phases[e.phase]?.speed ?? 1;
  const dt = rawDt * chillSlow(e.status);
  e.t += dt;
  decayKnock(w, e, rawDt);
  for (const id of Object.keys(e.cooldowns)) e.cooldowns[id] -= dt;
  e.poiseWait -= dt;
  if (e.poiseWait <= 0) e.poise = Math.min(e.def.poise, e.poise + e.def.poise * 0.5 * dt);
  e.gait *= Math.exp(-10 * dt);
  if (e.def.ai === 'dummy') return;
  if (e.dormant) return;

  const d = dist(e.x, e.z, p.x, p.z);
  const sees = p.state !== 'dead' && !w.over;
  switch (e.state) {
    case 'spawn':
      if (e.t > 0.7) {
        e.state = 'chase';
        e.t = 0;
        e.wait = w.rng.range(0.3, 0.9);
      }
      break;
    case 'idle':
      if (sees && d < e.def.sight && w.level.clear(e.x, e.z, p.x, p.z)) alertGroup(w, e);
      else wander(w, e, dt);
      break;
    case 'alert':
      face(e, p.x, p.z, dt * 8);
      if (e.t > 0.4) {
        e.state = 'chase';
        e.t = 0;
      }
      break;
    case 'return': {
      const h = dist(e.x, e.z, e.homeX, e.homeZ);
      if (h < 0.8 || e.t > 9) {
        if (e.t > 9 && d > 24) {
          e.x = e.px = e.homeX;
          e.z = e.pz = e.homeZ;
        }
        e.state = 'idle';
        e.t = 0;
      } else {
        go(w, e, e.homeX, e.homeZ, e.def.speed * 0.8, dt);
        e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.25 * dt);
        if (sees && d < e.def.sight * 0.6 && dist(p.x, p.z, e.homeX, e.homeZ) < e.def.leash * 0.8) wake(w, e);
      }
      break;
    }
    case 'chase':
      chase(w, e, dt, d, sees);
      break;
    case 'attack':
      attack(w, e, dt * speedUp);
      break;
    case 'recover':
      if (e.t >= e.staggerTime / speedUp) {
        e.state = 'chase';
        e.t = 0;
        e.wait = w.rng.range(e.def.pace[0], e.def.pace[1]) / speedUp;
      }
      break;
    case 'stagger':
    case 'frozen':
      if (e.t >= e.staggerTime) {
        e.state = 'chase';
        e.t = 0;
        if (e.def.shield && e.shield <= 0 && w.rng.chance(0.35)) e.shield = Math.round(e.def.shield.hp * 0.5);
      }
      break;
    case 'phase':
      face(e, p.x, p.z, dt * 3);
      if (e.t >= 2) {
        e.invulnerable = false;
        const opener = e.def.boss?.phases[e.phase]?.opener;
        const move = opener ? e.def.moves.find((m) => m.id === opener) : undefined;
        if (move) startMove(w, e, move);
        else {
          e.state = 'chase';
          e.t = 0;
        }
      }
      break;
  }
}

function decayKnock(w: World, e: Enemy, dt: number): void {
  if (Math.abs(e.kx) + Math.abs(e.kz) > 0.02) w.level.move(e, e.kx * dt, e.kz * dt);
  const k = Math.exp(-8 * dt);
  e.kx *= k;
  e.kz *= k;
}

export function face(e: Enemy, x: number, z: number, step: number): void {
  e.facing = turnToward(e.facing, angleTo(e.x, e.z, x, z), step);
}

function alertGroup(w: World, e: Enemy): void {
  wake(w, e);
  for (const o of w.enemies) {
    if (o !== e && o.state === 'idle' && !o.dormant && dist(o.x, o.z, e.x, e.z) < 7 && w.level.clear(o.x, o.z, e.x, e.z)) wake(w, o);
  }
}

function wander(w: World, e: Enemy, dt: number): void {
  if (e.def.speed <= 0) return;
  e.strafeT -= dt;
  if (e.strafeT <= 0) {
    e.strafeT = w.rng.range(2, 5);
    const a = w.rng.range(0, Math.PI * 2);
    const r = w.rng.range(0, 2.4);
    e.tx = e.homeX + Math.sin(a) * r;
    e.tz = e.homeZ + Math.cos(a) * r;
  }
  if (dist(e.x, e.z, e.tx, e.tz) > 0.4) go(w, e, e.tx, e.tz, e.def.speed * 0.3, dt);
}

/** Walks toward a point, turning to face the way it goes. */
function go(w: World, e: Enemy, x: number, z: number, speed: number, dt: number, keepFacing = false): void {
  const a = angleTo(e.x, e.z, x, z);
  if (!keepFacing) e.facing = turnToward(e.facing, a, dt * 7);
  const step = Math.min(speed * dt, dist(e.x, e.z, x, z));
  w.level.move(e, Math.sin(a) * step, Math.cos(a) * step);
  e.gait = speed;
}

function busy(w: World, ranged: boolean): number {
  let n = 0;
  for (const o of w.enemies) if (o.state === 'attack' && !o.def.boss && (o.def.ai === 'ranged') === ranged) n++;
  return n;
}

function chase(w: World, e: Enemy, dt: number, d: number, sees: boolean): void {
  const p = w.player;
  const def = e.def;
  if (!sees || (!def.boss && !e.encounter && dist(p.x, p.z, e.homeX, e.homeZ) > def.leash && dist(e.x, e.z, e.homeX, e.homeZ) > def.leash * 0.5)) {
    e.state = 'return';
    e.t = 0;
    return;
  }
  e.wait -= dt;
  const phase = def.boss?.phases[e.phase];
  const speed = (phase?.walk ?? def.speed) * (phase?.speed ?? 1);
  const los = w.level.clear(e.x, e.z, p.x, p.z, Math.min(0.3, e.r * 0.5));
  const ranged = def.ai === 'ranged';
  const token = !!def.boss || busy(w, ranged) < (ranged ? BALANCE.tokens.ranged : BALANCE.tokens.melee);

  if (e.wait <= 0 && token && los) {
    const move = pickMove(w, e, d);
    if (move) {
      startMove(w, e, move);
      return;
    }
  }

  if (speed <= 0) {
    face(e, p.x, p.z, dt * 2.5);
    return;
  }

  // Close in when ready to strike, otherwise hold a respectful distance.
  let [near, far] = def.hold;
  if (e.wait <= 0 && token) {
    const reach = Math.max(...usable(w, e).map((m) => (e.cooldowns[m.id] > 0 ? 0 : m.max)), 0);
    if (reach > 0) {
      far = Math.min(far, reach * 0.85);
      near = Math.min(near, far * 0.6);
    }
  }
  if (!los) {
    if (w.level.nav.direction(e.x, e.z, g)) {
      e.facing = turnToward(e.facing, Math.atan2(g.x, g.z), dt * 8);
      w.level.move(e, g.x * speed * dt, g.z * speed * dt);
      e.gait = speed;
    }
    return;
  }
  const a = angleTo(e.x, e.z, p.x, p.z);
  if (d > far) {
    const boost = def.ai === 'pack' && d > far + 3 ? 1.35 : 1;
    if (!def.boss && d > 5 && !w.level.clear(e.x, e.z, p.x, p.z, e.r)) {
      if (w.level.nav.direction(e.x, e.z, g)) {
        e.facing = turnToward(e.facing, Math.atan2(g.x, g.z), dt * 8);
        w.level.move(e, g.x * speed * dt, g.z * speed * dt);
        e.gait = speed;
        return;
      }
    }
    go(w, e, p.x, p.z, speed * boost, dt);
    return;
  }
  e.facing = turnToward(e.facing, a, dt * 6);
  e.strafeT -= dt;
  if (e.strafeT <= 0) {
    e.strafeT = w.rng.range(1.2, 3);
    e.strafe = w.rng.chance(0.2) ? 0 : w.rng.chance(0.5) ? 1 : -1;
    if (def.ai === 'pack' && e.strafe === 0) e.strafe = 1;
  }
  const back = d < near ? -1 : 0;
  const side = e.strafe * (def.ai === 'pack' ? 0.85 : 0.45);
  const vx = Math.sin(a) * back * 0.75 + Math.cos(a) * side;
  const vz = Math.cos(a) * back * 0.75 - Math.sin(a) * side;
  const l = Math.hypot(vx, vz);
  if (l > 0.05) {
    if (w.level.move(e, vx * speed * dt, vz * speed * dt)) e.strafe = -e.strafe || 1;
    e.gait = speed * Math.min(1, l);
  }
}

function usable(w: World, e: Enemy): EnemyMove[] {
  const phase = e.def.boss?.phases[e.phase];
  // On later voyages the main bosses know one thing more, once they are angry.
  const again = w.profile.cycle > 0 && e.phase > 0 ? e.def.boss?.again : undefined;
  return phase ? e.def.moves.filter((m) => phase.moves.includes(m.id) || m.id === again) : e.def.moves;
}

function pickMove(w: World, e: Enemy, d: number): EnemyMove | null {
  const gap = d - w.player.r;
  const list = usable(w, e).filter((m) => gap >= m.min && gap <= m.max && !(e.cooldowns[m.id] > 0) && canSummon(w, e, m));
  let total = 0;
  for (const m of list) total += m.weight;
  if (total <= 0) return null;
  let roll = w.rng.range(0, total);
  for (const m of list) {
    roll -= m.weight;
    if (roll <= 0) return m;
  }
  return list[list.length - 1];
}

function canSummon(w: World, _e: Enemy, m: EnemyMove): boolean {
  for (const b of m.beats) {
    for (const s of b.spawn ?? []) {
      if (s.t === 'summon' && w.enemies.filter((o) => o.summoned && o.state !== 'dead').length + 1 > s.max) return false;
    }
  }
  return true;
}

export function startMove(w: World, e: Enemy, move: EnemyMove): void {
  e.state = 'attack';
  e.t = 0;
  e.move = move;
  e.cooldowns[move.id] = move.cooldown;
  startBeat(w, e, 0);
}

function startBeat(w: World, e: Enemy, index: number): void {
  e.beat = index;
  e.beatPhase = 'windup';
  e.bt = 0;
  e.landed = false;
  e.tx = w.player.x;
  e.tz = w.player.z;
  const b = e.move!.beats[index];
  w.emit({ e: 'windup', id: e.id, anim: b.anim, x: e.x, z: e.z, danger: !!b.unblockable, type: e.def.id, sound: b.sound });
}

function attack(w: World, e: Enemy, dt: number): void {
  const p = w.player;
  const move = e.move!;
  const b = move.beats[e.beat];
  e.bt += dt;
  const mv = b.move;

  if (e.beatPhase === 'windup') {
    const f = e.bt / b.windup;
    if (f < 0.78) {
      face(e, p.x, p.z, dt * (b.track ?? 4));
      if (mv?.kind === 'leap') {
        const a = angleTo(e.x, e.z, p.x, p.z);
        const reach = Math.min(mv.dist, Math.max(0, dist(e.x, e.z, p.x, p.z) - (b.shape?.t === 'circle' ? 0 : 1)));
        const spot = w.level.settle(e.x + Math.sin(a) * reach, e.z + Math.cos(a) * reach, e.r);
        e.tx = spot.x;
        e.tz = spot.z;
      }
    }
    if (mv?.kind === 'step' && f > 0.6) slide(w, e, mv.dist / (b.windup * 0.4 + b.active), dt);
    if (mv?.kind === 'back') slide(w, e, -mv.dist / b.windup, dt);
    if (e.bt >= b.windup) {
      e.beatPhase = 'active';
      e.bt = 0;
      e.sx = e.x;
      e.sz = e.z;
      if (mv?.kind === 'leap') e.facing = angleTo(e.x, e.z, e.tx, e.tz);
      w.emit({ e: 'enemyStrike', id: e.id, anim: b.anim, x: e.x, z: e.z, shake: mv?.kind === 'leap' ? 0 : (b.shake ?? 0), sound: b.sound });
      if (b.spawn && mv?.kind !== 'leap') runSpawns(w, e, b.spawn);
    }
    return;
  }

  if (e.beatPhase === 'active') {
    const f = clamp(e.bt / b.active, 0, 1);
    let live = true;
    if (mv?.kind === 'leap') {
      const k = ease.outQuad(f);
      const nx = e.sx + (e.tx - e.sx) * k;
      const nz = e.sz + (e.tz - e.sz) * k;
      w.level.move(e, nx - e.x, nz - e.z);
      e.lift = Math.sin(Math.PI * f) * Math.min(2.6, 0.6 + mv.dist * 0.28);
      live = f > 0.82;
    } else if (mv?.kind === 'charge') slide(w, e, mv.dist / b.active, dt);
    else if (mv?.kind === 'step') slide(w, e, mv.dist / (b.windup * 0.4 + b.active), dt);
    if (live && !e.landed && b.shape && b.dmg) {
      const touching =
        mv?.kind === 'charge'
          ? dist(e.x, e.z, p.x, p.z) < Math.max(e.r, lineWidth(b.shape) / 2) + p.r + 0.25
          : shapeHits(b.shape, e.x, e.z, e.facing, p.x, p.z, p.r);
      if (touching) hit(w, e, b);
      if ((e.state as string) !== 'attack') return;
    }
    if (e.bt >= b.active) {
      if (mv?.kind === 'leap') {
        e.lift = 0;
        w.emit({ e: 'land', x: e.x, z: e.z, kind: 'leap', color: 0xffffff });
        w.emit({ e: 'enemyStrike', id: e.id, anim: b.anim, x: e.x, z: e.z, shake: b.shake ?? 0.12, sound: b.sound });
        if (b.spawn) runSpawns(w, e, b.spawn);
      }
      e.bt = 0;
      if (b.gap) e.beatPhase = 'gap';
      else nextBeat(w, e);
    }
    return;
  }

  face(e, p.x, p.z, dt * 2);
  if (e.bt >= (b.gap ?? 0)) nextBeat(w, e);
}

const lineWidth = (s: HitShape): number => (s.t === 'line' ? s.width : 1);

function slide(w: World, e: Enemy, speed: number, dt: number): void {
  // Do not shove straight through the player.
  if (speed > 0 && e.move?.beats[e.beat].move?.kind === 'step' && dist(e.x, e.z, w.player.x, w.player.z) < e.r + w.player.r + 0.15) return;
  w.level.move(e, Math.sin(e.facing) * speed * dt, Math.cos(e.facing) * speed * dt);
}

function hit(w: World, e: Enemy, b: Beat): void {
  const result = strikePlayer(w, {
    dmg: (b.dmg ?? 0) * w.difficulty.dmg * (e.status.poison ? 1 - BALANCE.status.poison.weaken : 1),
    knock: b.knock ?? 3, fromX: e.x, fromZ: e.z, parry: b.parry !== false, unblockable: !!b.unblockable, status: b.status, attacker: e,
  });
  if (result !== 'ignored') e.landed = true;
}

function nextBeat(w: World, e: Enemy): void {
  const move = e.move!;
  if (e.beat + 1 < move.beats.length) {
    startBeat(w, e, e.beat + 1);
    return;
  }
  e.state = 'recover';
  e.t = 0;
  e.staggerTime = move.recovery;
  e.move = null;
}

export interface Telegraph {
  shape: HitShape;
  x: number;
  z: number;
  facing: number;
  /** 0..1 progress to impact. */
  progress: number;
  danger: boolean;
  parry: boolean;
}

/** What the player should see on the ground right now for this enemy's attack. */
export function telegraphOf(e: Enemy): Telegraph | null {
  if (e.state !== 'attack' || !e.move) return null;
  const b = e.move.beats[e.beat];
  if (!b.shape || (!b.dmg && !b.spawn) || e.beatPhase === 'gap') return null;
  const leap = b.move?.kind === 'leap';
  const total = b.windup + (leap ? b.active * 0.82 : 0);
  const passed = e.beatPhase === 'windup' ? e.bt : b.windup + e.bt;
  if (!leap && e.beatPhase === 'active' && b.move?.kind !== 'charge') return null;
  if (e.beatPhase === 'active' && b.move?.kind === 'charge') {
    return { shape: b.shape, x: e.sx, z: e.sz, facing: e.facing, progress: 1, danger: !!b.unblockable, parry: b.parry !== false };
  }
  let x = e.x;
  let z = e.z;
  if (leap) {
    x = e.tx;
    z = e.tz;
  } else if (b.move?.kind === 'step') {
    // Show where the blow will land after the step.
    const left = b.move.dist * (1 - clamp((e.bt / b.windup - 0.6) / 0.4, 0, 1) * 0.7);
    x += Math.sin(e.facing) * left * 0.8;
    z += Math.cos(e.facing) * left * 0.8;
  }
  return { shape: b.shape, x, z, facing: e.facing, progress: clamp(passed / total, 0, 1), danger: !!b.unblockable, parry: b.parry !== false };
}
