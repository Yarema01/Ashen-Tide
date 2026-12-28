import { BALANCE } from '../data/balance';
import { SKILLS } from '../data/skills';
import { MAX_COMBO_REST } from '../data/weapons';
import type { PlayerAttack } from '../data/types';
import { angleDelta, angleTo, clamp, dist, turnToward } from '../core/math';
import { chillSlow, shapeHits, strikeEnemy, tickPlayerStatus } from './combat';
import type { BufferedAction, Player } from './entities';
import type { PlayerInput } from './input';
import { rank } from './profile';
import { castSkill, updateSkill } from './skills';
import type { World } from './world';

/** Remembers a press for a moment so inputs made slightly early still count. */
export function bufferInput(p: Player, inp: PlayerInput): void {
  let a: BufferedAction = null;
  if (inp.light) a = 'light';
  if (inp.heavy) a = 'heavy';
  if (inp.potion) a = 'potion';
  if (inp.skill > 0) a = `skill${inp.skill}` as BufferedAction;
  if (inp.dodge) a = 'dodge';
  if (a) {
    p.buffer = a;
    p.bufferT = BALANCE.buffer;
  }
}

export function updatePlayer(w: World, dt: number, inp: PlayerInput): void {
  const p = w.player;
  const st = w.stats;
  p.t += dt;
  p.iframes = Math.max(0, p.iframes - dt);
  p.grace = Math.max(0, p.grace - dt);
  p.counterT = Math.max(0, p.counterT - dt);
  p.blockRest = Math.max(0, p.blockRest - dt);
  p.chainT -= dt;
  if (p.chainT <= 0) p.chain = 0;
  if (p.state !== 'attack') {
    p.comboRest += dt;
    if (p.comboRest > MAX_COMBO_REST) p.combo = 0;
  }
  for (const id of Object.keys(p.cooldowns)) p.cooldowns[id] = Math.max(0, p.cooldowns[id] - dt);
  for (const b of p.buffs) b.t -= dt;
  p.buffs = p.buffs.filter((b) => b.t > 0);
  if (p.shell) {
    p.shell.t -= dt;
    if (p.shell.t <= 0) w.burstShell();
  }
  tickPlayerStatus(w, dt);

  // Stamina
  p.staminaWait -= dt;
  if (p.staminaWait <= 0 && p.state !== 'dead') {
    let regen = st.staminaRegen * (p.state === 'block' ? 0.35 : 1);
    for (const b of p.buffs) if (b.stat === 'stamina') regen *= 1 + b.amount;
    p.stamina = Math.min(st.maxStamina, p.stamina + regen * dt);
  }

  const k = Math.exp(-9 * dt);
  if (Math.abs(p.kx) + Math.abs(p.kz) > 0.01) w.level.move(p, p.kx * dt, p.kz * dt);
  p.kx *= k;
  p.kz *= k;

  if (p.state === 'dead') {
    p.vx = p.vz = 0;
    return;
  }

  bufferInput(p, inp);
  p.bufferT -= dt;
  if (p.bufferT <= 0) p.buffer = null;
  if (inp.swap) w.swapWeapon();
  if (inp.tonic) w.drinkTonic();

  const aim = resolveAim(w, inp);
  switch (p.state) {
    case 'free':
      if (!act(w, inp, aim)) walk(w, dt, inp, 1, null);
      break;
    case 'block':
      p.blockT += dt;
      if (act(w, inp, aim)) break;
      if (!inp.blockHeld) {
        p.state = 'free';
        p.t = 0;
        p.blockRest = BALANCE.block.rearm;
        break;
      }
      walk(w, dt, inp, BALANCE.block.speed, aim);
      break;
    case 'attack':
      updateAttack(w, dt, inp, aim);
      break;
    case 'charge':
      updateCharge(w, dt, inp, aim);
      break;
    case 'dodge':
      updateDodge(w, dt, inp, aim);
      break;
    case 'stagger':
      stop(p, dt);
      if (p.t >= p.staggerTime) free(p);
      break;
    case 'drink': {
      walk(w, dt, inp, 0.4, null);
      const f = BALANCE.flask;
      if (!p.drank && p.t >= f.time * f.at) {
        p.drank = true;
        w.heal(st.maxHp * st.flaskHeal);
      }
      if (p.t >= f.time) free(p);
      else if (p.drank && p.buffer === 'dodge') act(w, inp, aim);
      break;
    }
    case 'skill':
      updateSkill(w, dt, inp, aim);
      break;
    case 'rest':
      stop(p, dt);
      if (p.t > 0.7) free(p);
      break;
  }

  for (const e of w.enemies) {
    if (e.state === 'dead' || e.lift > 0.6) continue;
    const d = dist(p.x, p.z, e.x, e.z);
    const min = p.r + e.r;
    if (d >= min || d < 1e-4) continue;
    if (p.state === 'dodge' || p.state === 'skill') continue;
    const push = (min - d) * Math.min(1, dt * 18);
    w.level.move(p, ((p.x - e.x) / d) * push, ((p.z - e.z) / d) * push);
  }
}

export function free(p: Player): void {
  p.state = 'free';
  p.t = 0;
  p.attack = null;
  p.skill = null;
  p.charge = 0;
}

/** How much the game helps gamepad aim: `lean` turns toward a target when the right stick rests, `snap` corrects it when it does not (radians). */
const AIM_HELP = [{ lean: 0, snap: 0 }, { lean: 0.8, snap: 0.16 }, { lean: 1.25, snap: 0.34 }];

/** Moves a stick aim onto an enemy that is almost in line with it. */
function snapAim(w: World, aim: number, reach: number): number {
  const p = w.player;
  let best = aim;
  let least = reach;
  for (const e of w.enemies) {
    if (e.state === 'dead' || e.dormant || dist(p.x, p.z, e.x, e.z) > 12) continue;
    const a = angleTo(p.x, p.z, e.x, e.z);
    const off = Math.abs(angleDelta(aim, a));
    if (off < least) {
      least = off;
      best = a;
    }
  }
  return best;
}

function resolveAim(w: World, inp: PlayerInput): number {
  const p = w.player;
  if (w.lock) return angleTo(p.x, p.z, w.lock.x, w.lock.z);
  const help = AIM_HELP[w.assist];
  if (inp.aimed) return w.precise || !help.snap ? inp.aim : snapAim(w, inp.aim, help.snap);
  const moving = Math.hypot(inp.mx, inp.mz) > 0.2;
  const want = moving ? Math.atan2(inp.mx, inp.mz) : p.facing;
  // Without precise aim, lean toward the most sensible target.
  let best = want;
  let score = help.lean;
  for (const e of w.enemies) {
    if (e.state === 'dead' || e.dormant) continue;
    const d = dist(p.x, p.z, e.x, e.z);
    if (d > 6.5) continue;
    const a = angleTo(p.x, p.z, e.x, e.z);
    const s = Math.abs(angleDelta(want, a)) + d * 0.09;
    if (s < score) {
      score = s;
      best = a;
    }
  }
  return best;
}

function stop(p: Player, dt: number): void {
  const k = Math.exp(-16 * dt);
  p.vx *= k;
  p.vz *= k;
}

export function walk(w: World, dt: number, inp: PlayerInput, scale: number, face: number | null): void {
  const p = w.player;
  let len = Math.hypot(inp.mx, inp.mz);
  let mx = inp.mx;
  let mz = inp.mz;
  if (len > 1) {
    mx /= len;
    mz /= len;
    len = 1;
  }
  const speed = w.stats.speed * scale * chillSlow(p.status);
  const ax = mx * speed - p.vx;
  const az = mz * speed - p.vz;
  const al = Math.hypot(ax, az);
  const max = BALANCE.player.accel * dt;
  const f = al > max ? max / al : 1;
  p.vx += ax * f;
  p.vz += az * f;
  const bx = p.x;
  const bz = p.z;
  w.level.move(p, p.vx * dt, p.vz * dt);
  if (face !== null) p.facing = turnToward(p.facing, face, dt * 16);
  else if (len > 0.1) p.facing = turnToward(p.facing, Math.atan2(mx, mz), dt * 15);
  p.stepT += Math.hypot(p.x - bx, p.z - bz);
  if (p.stepT > 2.05) {
    p.stepT = 0;
    w.emit({ e: 'step', x: p.x, z: p.z });
  }
}

/** Tries the buffered action. Returns true when the state changed. */
function act(w: World, inp: PlayerInput, aim: number): boolean {
  const p = w.player;
  const b = p.buffer;
  if (b === 'dodge') return startDodge(w, inp, aim);
  if (b === 'light') {
    p.buffer = null;
    if (p.counterT > 0) return startCounter(w, aim);
    return startLight(w, aim);
  }
  if (b === 'heavy') {
    p.buffer = null;
    if (!canSpend(w)) return false;
    if (w.stats.moves.charged) {
      p.state = 'charge';
      p.t = 0;
      p.charge = 0;
      p.attack = null;
      p.facing = aim;
      return true;
    }
    return beginAttack(w, w.stats.moves.heavy, aim, false);
  }
  if (b === 'potion') {
    p.buffer = null;
    return startDrink(w);
  }
  if (b === 'skill1' || b === 'skill2' || b === 'skill3') {
    p.buffer = null;
    const id = w.profile.slots[Number(b[5]) - 1];
    if (!id || !SKILLS[id]?.active || rank(w.profile, id) < 1) return false;
    return castSkill(w, id, aim);
  }
  if (inp.blockHeld && p.state !== 'block') {
    p.state = 'block';
    p.t = 0;
    p.blockT = 0;
    // Tapping block again and again must not give a permanent parry window.
    p.parryReady = p.blockRest <= 0;
    p.attack = null;
    p.facing = aim;
    return true;
  }
  return false;
}

export function canSpend(w: World): boolean {
  if (w.player.stamina > 1) return true;
  w.emit({ e: 'denied', why: 'stamina' });
  return false;
}

export function spend(w: World, n: number): void {
  const p = w.player;
  p.stamina = Math.max(0, p.stamina - n);
  p.staminaWait = BALANCE.player.staminaDelay;
}

function startLight(w: World, aim: number): boolean {
  if (!canSpend(w)) return false;
  const p = w.player;
  const { light, finisher } = w.stats.moves;
  const chain = rank(w.profile, 'flowingCombo') ? [...light, finisher] : light;
  const def = chain[p.combo % chain.length];
  p.combo = (p.combo + 1) % chain.length;
  return beginAttack(w, def, aim, false);
}

function startCounter(w: World, aim: number): boolean {
  const p = w.player;
  const t = w.enemies.find((e) => e.id === p.counterTarget && e.state !== 'dead');
  if (t && dist(p.x, p.z, t.x, t.z) < 6) aim = angleTo(p.x, p.z, t.x, t.z);
  p.counterT = 0;
  return beginAttack(w, w.stats.moves.counter, aim, true);
}

export function beginAttack(w: World, def: PlayerAttack, aim: number, counter: boolean): boolean {
  const p = w.player;
  if (def.stamina > 0) spend(w, def.stamina * w.stats.attackStamina);
  p.state = 'attack';
  p.t = 0;
  p.facing = aim;
  p.charge = 0;
  p.vx *= 0.3;
  p.vz *= 0.3;
  p.comboRest = 0;
  p.attack = { def, phase: 'windup', t: 0, sub: 0, hit: new Set(), counter, lunged: 0 };
  return true;
}

function updateAttack(w: World, dt: number, inp: PlayerInput, aim: number): void {
  const p = w.player;
  const a = p.attack!;
  const d = a.def;
  a.t += dt;
  stop(p, dt);

  if (a.phase === 'windup') {
    if (!a.counter) p.facing = turnToward(p.facing, aim, dt * 9);
    if (a.t > d.windup * 0.45) lunge(w, dt);
    if (a.t >= d.windup) {
      a.phase = 'active';
      a.t = 0;
      a.sub = 0;
      a.hit.clear();
      w.emit({ e: 'swing', who: p.id, anim: d.anim, heavy: d.poise >= 26, weapon: w.stats.weapon.kind });
      if (d.shape.t === 'circle' && d.shape.ahead) {
        const cx = p.x + Math.sin(p.facing) * d.shape.ahead;
        const cz = p.z + Math.cos(p.facing) * d.shape.ahead;
        w.emit({ e: 'slam', x: cx, z: cz, r: d.shape.r, full: !!d.breaksShield });
        if (d.breaksShield && w.stats.weapon.perk?.id === 'emberCore') w.playerHazard('emberRing', cx, cz);
        if (d.breaksShield && w.stats.weapon.perk?.id === 'maelstrom') dragIn(w, cx, cz, 7.5);
      }
      if (w.stats.weapon.perk?.id === 'tideReach' && d.id === 'ls3') w.waveSlash(0.6, 1.1);
      if (d.throws) {
        const ice = w.stats.weapon.perk?.id === 'rimeThrow';
        w.throwAt(ice ? 'thrownIce' : d.throws.id, p.facing, { dmg: d.dmg, width: d.throws.width, pierce: true, knock: -d.throws.pull, poise: d.poise, proc: d.proc });
      }
    } else if (p.buffer === 'dodge' && a.t < d.windup * 0.6 && !d.superArmor) act(w, inp, aim);
  } else if (a.phase === 'active') {
    lunge(w, dt);
    const hits = d.hits ?? 1;
    const sub = Math.min(hits - 1, Math.floor((a.t / d.active) * hits));
    if (sub !== a.sub) {
      a.sub = sub;
      a.hit.clear();
      w.emit({ e: 'swing', who: p.id, anim: d.anim, heavy: false, weapon: w.stats.weapon.kind });
    }
    strike(w);
    if (a.t >= d.active) {
      a.phase = 'recovery';
      a.t = 0;
    }
  } else {
    if (a.t >= d.chain && p.buffer && act(w, inp, aim)) return;
    if (p.buffer === 'dodge' && act(w, inp, aim)) return;
    if (a.t >= d.chain && inp.blockHeld && act(w, inp, aim)) return;
    if (a.t >= d.recovery * 0.72 && Math.hypot(inp.mx, inp.mz) > 0.3) {
      p.comboRest = 0;
      free(p);
    } else if (a.t >= d.recovery) {
      p.comboRest = 0;
      free(p);
    }
  }
}

/** Forward step of an attack. Stops at arm's length so the player does not run through the target. */
function lunge(w: World, dt: number): void {
  const p = w.player;
  const a = p.attack!;
  const span = a.def.windup * 0.55 + a.def.active;
  const step = Math.min((a.def.lunge / span) * dt, a.def.lunge - a.lunged);
  if (step <= 0) return;
  const sx = Math.sin(p.facing);
  const sz = Math.cos(p.facing);
  for (const e of w.enemies) {
    if (e.state === 'dead') continue;
    const dx = e.x - p.x;
    const dz = e.z - p.z;
    const along = dx * sx + dz * sz;
    if (along <= 0) continue;
    const side = Math.abs(dx * sz - dz * sx);
    if (side < e.r + p.r && along < e.r + p.r + 0.35) return;
  }
  a.lunged += step;
  w.level.move(p, sx * step, sz * step);
}

/** Drags light enemies toward a point, hard enough to stand in the blow that follows. */
function dragIn(w: World, x: number, z: number, r: number): void {
  for (const e of w.enemies) {
    const d = dist(x, z, e.x, e.z);
    if (e.state === 'dead' || e.dormant || e.def.boss || d > r || d < 0.8) continue;
    const pull = Math.min(d - 0.6, 4.5);
    w.level.move(e, ((x - e.x) / d) * pull, ((z - e.z) / d) * pull);
  }
}

function strike(w: World): void {
  const p = w.player;
  const a = p.attack!;
  const d = a.def;
  if (!d.throws) for (const e of w.enemies) {
    if (a.hit.has(e.id) || e.state === 'dead') continue;
    if (!shapeHits(d.shape, p.x, p.z, p.facing, e.x, e.z, e.r)) continue;
    if (e.lift > 1.6) continue;
    a.hit.add(e.id);
    const first = a.hit.size === 1;
    const result = strikeEnemy(w, e, {
      dmg: d.dmg, poise: d.poise, guard: d.guard, breaksShield: d.breaksShield, knock: d.knock,
      hitstop: first ? d.hitstop : 0, shake: d.shake, proc: d.proc, bleed: d.bleed, counter: a.counter,
      heavy: d.poise >= 26, fromX: p.x, fromZ: p.z,
    });
    if (a.counter && first && (result === 'hit' || result === 'kill') && w.stats.counterHeal > 0) w.heal(w.stats.maxHp * w.stats.counterHeal);
  }
  w.strikeScenery(d.shape, a.hit);
}

function updateCharge(w: World, dt: number, inp: PlayerInput, aim: number): void {
  const p = w.player;
  const m = w.stats.moves;
  const need = m.chargeTime ?? 0;
  const before = p.charge;
  p.charge += dt;
  if (before < need && p.charge >= need) w.emit({ e: 'charge', full: true });
  if (before === 0) w.emit({ e: 'charge', full: false });
  walk(w, dt, inp, 0.32, aim);
  if (p.buffer === 'dodge' && act(w, inp, aim)) return;
  if (!inp.heavyHeld || p.charge > need + 2) {
    const full = p.charge >= need;
    beginAttack(w, full ? m.charged! : m.heavy, aim, false);
    // Time spent raising the sword already counts as wind-up.
    if (!full) p.attack!.t = Math.min(before, m.heavy.windup * 0.7);
  }
}

function startDodge(w: World, inp: PlayerInput, aim: number): boolean {
  const p = w.player;
  p.buffer = null;
  if (!canSpend(w)) return false;
  spend(w, w.stats.dodgeStamina);
  let dx = inp.mx;
  let dz = inp.mz;
  const l = Math.hypot(dx, dz);
  if (l > 0.2) {
    dx /= l;
    dz /= l;
  } else {
    // Standing still: hop straight back from where you are aiming.
    dx = -Math.sin(aim);
    dz = -Math.cos(aim);
  }
  p.state = 'dodge';
  p.t = 0;
  p.attack = null;
  p.dodgeX = dx;
  p.dodgeZ = dz;
  p.perfectReady = true;
  p.iframes = Math.max(p.iframes, BALANCE.dodge.iframes);
  p.facing = l > 0.2 ? Math.atan2(dx, dz) : aim;
  p.comboRest = 0;
  w.emit({ e: 'dodge', x: p.x, z: p.z, dx, dz });
  return true;
}

function updateDodge(w: World, dt: number, inp: PlayerInput, aim: number): void {
  const p = w.player;
  const D = BALANCE.dodge;
  const f = clamp(p.t / D.time, 0, 1);
  // Fast start, soft landing. The integral of 1.6 - 1.2f over 0..1 is 1.
  const v = (w.stats.dodgeDistance / D.time) * (1.6 - 1.2 * f);
  if (f < 1) w.level.move(p, p.dodgeX * v * dt, p.dodgeZ * v * dt);
  p.vx = p.dodgeX * v * 0.5;
  p.vz = p.dodgeZ * v * 0.5;
  if (p.t >= D.time * 0.8 && p.buffer && p.buffer !== 'dodge' && act(w, inp, aim)) return;
  if (p.t >= D.time + D.rest) {
    free(p);
    act(w, inp, aim);
  }
}

function startDrink(w: World): boolean {
  const p = w.player;
  const f = w.profile.flask;
  if (f.charges <= 0) {
    w.emit({ e: 'denied', why: 'flask' });
    return false;
  }
  if (p.hp >= w.stats.maxHp) {
    w.emit({ e: 'denied', why: 'empty' });
    return false;
  }
  f.charges--;
  p.state = 'drink';
  p.t = 0;
  p.drank = false;
  w.emit({ e: 'drink' });
  return true;
}
