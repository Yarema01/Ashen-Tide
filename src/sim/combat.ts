import { BALANCE } from '../data/balance';
import { SKILL_NUMBERS } from '../data/skills';
import { WEAPONS } from '../data/weapons';
import type { HitShape, StatusId } from '../data/types';
import { angleDelta, angleTo, clamp, dist } from '../core/math';
import type { Enemy, Projectile, Status, StatusSet } from './entities';
import { addCount, gainXp, rank } from './profile';
import { questKill } from './quests';
import { TRIAL } from './trial';
import type { World } from './world';

const RAD = Math.PI / 180;

/** Does an attack shape placed at (x, z) facing `facing` touch a circle? */
export function shapeHits(s: HitShape, x: number, z: number, facing: number, tx: number, tz: number, tr: number): boolean {
  const dx = tx - x;
  const dz = tz - z;
  const d = Math.hypot(dx, dz);
  switch (s.t) {
    case 'arc': {
      if (d - tr > s.range) return false;
      if (d <= tr + 0.25) return true;
      const spread = Math.asin(clamp(tr / d, 0, 1));
      return Math.abs(angleDelta(facing, Math.atan2(dx, dz))) <= (s.angle * RAD) / 2 + spread;
    }
    case 'circle': {
      const cx = Math.sin(facing) * (s.ahead ?? 0);
      const cz = Math.cos(facing) * (s.ahead ?? 0);
      return Math.hypot(dx - cx, dz - cz) - tr <= s.r;
    }
    case 'line': {
      const along = dx * Math.sin(facing) + dz * Math.cos(facing);
      const side = Math.abs(dx * Math.cos(facing) - dz * Math.sin(facing));
      return along >= -tr && along <= s.len + tr && side <= s.width / 2 + tr;
    }
  }
}

export interface PlayerStrike {
  /** Multiplier on the player's damage stat. */
  dmg: number;
  poise: number;
  guard: number;
  breaksShield?: boolean;
  knock: number;
  hitstop: number;
  shake: number;
  proc: number;
  bleed?: number;
  counter?: boolean;
  heavy?: boolean;
  /** Where the blow comes from. */
  fromX: number;
  fromZ: number;
  element?: string;
  /** Skills and reflected shots go around shields. */
  ignoresShield?: boolean;
}

export type StrikeResult = 'hit' | 'shield' | 'immune' | 'kill';

export function strikeEnemy(w: World, e: Enemy, s: PlayerStrike): StrikeResult {
  const p = w.player;
  if (e.state === 'dead' || e.dormant) return 'immune';
  if (e.def.ai === 'dummy' && e.hp < e.maxHp * 0.2) e.hp = e.maxHp;
  if (e.invulnerable) {
    w.emit({ e: 'shieldHit', id: e.id, x: e.x, z: e.z, dx: 0, dz: 0 });
    return 'immune';
  }
  const from = angleTo(e.x, e.z, s.fromX, s.fromZ);
  const dx = -Math.sin(from);
  const dz = -Math.cos(from);
  const helpless = e.state === 'stagger' || e.state === 'frozen';

  if (e.shield > 0 && !helpless && !s.ignoresShield && Math.abs(angleDelta(e.facing, from)) < ((e.def.shield?.angle ?? 0) * RAD) / 2) {
    e.shield = s.breaksShield ? 0 : e.shield - s.guard * w.stats.poiseDamage;
    e.hurtT = 0;
    if (e.state === 'idle') wake(w, e);
    if (e.shield <= 0) {
      e.shield = 0;
      stagger(w, e, 2.4);
      w.emit({ e: 'shieldBreak', id: e.id, x: e.x, z: e.z });
      w.freeze(0.12);
    } else {
      w.emit({ e: 'shieldHit', id: e.id, x: e.x + Math.sin(from) * e.r, z: e.z + Math.cos(from) * e.r, dx, dz });
      e.kx += (dx * s.knock * 0.3) / e.def.mass;
      e.kz += (dz * s.knock * 0.3) / e.def.mass;
      w.freeze(s.hitstop * 0.6);
      return 'shield';
    }
  }

  const st = w.stats;
  const eye = p.buffs.reduce((n, b) => n + (b.stat === 'crit' ? b.amount : 0), 0);
  const crit = !!s.counter || w.rng.chance(st.crit + eye);
  let dmg = st.damage * s.dmg * (crit ? st.critDamage : 1);
  for (const b of p.buffs) if (b.stat === 'damage') dmg *= 1 + b.amount;
  dmg *= 1 + st.comboStack * Math.min(5, p.chain);
  if (st.execute && e.hp < e.maxHp * 0.3) dmg *= 1 + st.execute;
  if (st.backstab && Math.abs(angleDelta(e.facing, from)) > Math.PI * 0.6) dmg *= 1 + st.backstab;
  if (st.opening && e.hp >= e.maxHp) dmg *= 1 + st.opening;
  if (helpless) dmg *= 1.2;
  if (e.state === 'frozen') for (const r of st.runes) if (r.element === 'frost') dmg *= 1 + r.power / 100;
  dmg *= 1 - (e.def.armor ?? 0);
  dmg = Math.max(1, Math.round(dmg * w.rng.range(0.95, 1.05)));

  p.chain = Math.min(5, p.chain + 1);
  p.chainT = 2.6;
  e.hurtT = 0;
  if (st.leech && e.def.ai !== 'dummy') p.hp = Math.min(st.maxHp, p.hp + dmg * st.leech);
  const armored = e.state === 'attack' && !!e.move?.armored;
  const push = (s.knock / e.def.mass) * (e.def.boss ? 0.15 : armored ? 0.4 : 1);
  e.kx += dx * push;
  e.kz += dz * push;
  w.emit({ e: 'hit', id: e.id, x: e.x - dx * e.r * 0.7, z: e.z - dz * e.r * 0.7, dx, dz, dmg, crit, heavy: !!s.heavy, counter: !!s.counter, element: s.element, shake: s.shake });
  w.freeze(s.hitstop * (crit ? 1.25 : 1));

  if (s.bleed) addStatus(w, e, 'bleed', s.bleed, st.damage * BALANCE.status.bleed.perStack);
  if (crit && WEAPONS[st.weapon.id].perk?.id === 'bleedEdge') addStatus(w, e, 'bleed', 1, st.damage * BALANCE.status.bleed.perStack);
  if (s.proc > 0) applyRunes(w, e, s.proc * st.proc);

  if (e.state === 'idle' || e.state === 'return') wake(w, e);
  if (hurtEnemy(w, e, dmg)) return 'kill';
  if (!armored || e.def.boss) wearPoise(w, e, s.poise * st.poiseDamage);
  return 'hit';
}

/** Applies raw damage. Returns true when it kills. */
export function hurtEnemy(w: World, e: Enemy, dmg: number): boolean {
  if (e.state === 'dead' || e.invulnerable) return false;
  e.hp -= dmg;
  if (e.def.ai === 'dummy') {
    e.hp = Math.max(1, e.hp);
    return false;
  }
  const next = e.def.boss?.phases[e.phase + 1];
  if (next && e.hp <= e.maxHp * next.at) {
    e.hp = Math.max(e.hp, e.maxHp * next.at);
    e.phase++;
    e.state = 'phase';
    e.t = 0;
    e.move = null;
    e.lift = 0;
    e.invulnerable = true;
    e.status = {};
    e.poise = e.def.poise;
    w.emit({ e: 'bossPhase', id: e.id, type: e.def.id, phase: e.phase, line: next.line });
    return false;
  }
  if (e.hp > 0) return false;
  killEnemy(w, e);
  return true;
}

export function wearPoise(w: World, e: Enemy, amount: number): void {
  if (e.state === 'dead' || e.state === 'stagger' || e.state === 'frozen' || e.state === 'phase') return;
  e.poise -= amount;
  e.poiseWait = 3;
  if (e.poise > 0) return;
  stagger(w, e, e.def.boss ? 3.2 : 0.62);
  w.emit({ e: 'poiseBreak', id: e.id, x: e.x, z: e.z, boss: !!e.def.boss });
}

export function stagger(w: World, e: Enemy, time: number): void {
  if (e.state === 'dead' || e.state === 'phase' || e.def.ai === 'dummy') return;
  e.state = 'stagger';
  e.t = 0;
  e.staggerTime = time;
  e.move = null;
  e.lift = 0;
  e.poise = e.def.poise;
  e.wait = Math.max(e.wait, w.rng.range(0.2, 0.6));
}

export function wake(w: World, e: Enemy): void {
  if (e.def.ai === 'dummy' || e.dormant || e.state === 'dead') return;
  const calm = e.state === 'idle' || e.state === 'return';
  if (!calm) return;
  e.state = 'alert';
  e.t = 0;
  e.wait = w.rng.range(0.1, 0.5);
  w.emit({ e: 'alert', id: e.id, x: e.x, z: e.z, type: e.def.id });
}

export function grantXp(w: World, n: number): void {
  w.emit({ e: 'xp', n });
  if (!gainXp(w.profile, n)) return;
  w.refreshStats();
  w.player.hp = w.stats.maxHp;
  w.emit({ e: 'levelUp', level: w.profile.level });
}

export function killEnemy(w: World, e: Enemy): void {
  e.hp = 0;
  e.state = 'dead';
  e.t = 0;
  e.move = null;
  e.lift = 0;
  const boss = !!e.def.boss;
  w.emit({ e: 'kill', id: e.id, type: e.def.id, x: e.x, z: e.z, boss });
  w.profile.stats.kills++;
  addCount(w.profile.bestiary, e.def.id, 1);
  questKill(w, e);
  if (!e.summoned && e.encounter !== TRIAL) {
    grantXp(w, Math.round(e.def.xp * w.worth.xp));
    const luck = rank(w.profile, 'scavenger');
    const gold = Math.round(w.rng.int(e.def.gold[0], e.def.gold[1]) * (1 + SKILL_NUMBERS.scavenger.gold * luck) * w.worth.gold);
    if (gold > 0) w.dropGold(e.x, e.z, gold);
    for (const d of e.def.drops) if (w.rng.chance(d.chance * (1 + SKILL_NUMBERS.scavenger.drop * luck))) w.dropLoot(e.x, e.z, { t: 'mat', id: d.id, n: d.n ?? 1 });
  }
  const p = w.player;
  const eager = rank(w.profile, 'adrenaline');
  if (eager && p.state !== 'dead') p.stamina = Math.min(w.stats.maxStamina, p.stamina + SKILL_NUMBERS.adrenaline * eager);
  if (w.stats.weapon.perk?.id === 'lifeTide') w.heal(w.stats.maxHp * 0.05);
  if (boss) {
    w.slowMotion(BALANCE.time.bossKillSlow, BALANCE.time.bossKillTime);
    w.bossDown(e);
  }
}

// ---------------------------------------------------------------- status effects

export function addStatus(w: World, target: Enemy | null, id: StatusId, stacks: number, power: number): void {
  const set: StatusSet = target ? target.status : w.player.status;
  const rules = BALANCE.status[id];
  const boss = !!target?.def.boss;
  const cur: Status = set[id] ?? { n: 0, t: 0, tick: 0, power: 0 };
  cur.n = Math.min(rules.max, cur.n + stacks * (boss ? 0.6 : 1));
  cur.t = rules.time;
  cur.power = Math.max(cur.power, power);
  set[id] = cur;
  if (id === 'chill' && target && cur.n >= rules.max && target.state !== 'frozen' && target.state !== 'phase' && target.state !== 'dead') {
    delete set.chill;
    target.state = 'frozen';
    target.t = 0;
    target.move = null;
    target.lift = 0;
    target.staggerTime = boss ? BALANCE.status.chill.freezeBoss : BALANCE.status.chill.freeze;
    w.emit({ e: 'freeze', id: target.id, x: target.x, z: target.z });
  }
}

export function applyRunes(w: World, e: Enemy, proc: number): void {
  const scale = w.stats.damage / 20;
  for (const r of w.stats.runes) {
    const resist = 1 - (e.def.resist?.[r.element] ?? 0);
    if (resist <= 0) continue;
    if (r.element === 'fire') addStatus(w, e, 'burn', proc * resist, r.power * scale);
    else if (r.element === 'frost') addStatus(w, e, 'chill', proc * resist, 1);
    else if (r.element === 'poison') addStatus(w, e, 'poison', proc * resist, r.power * scale);
    else {
      w.player.shock += proc;
      if (w.player.shock >= BALANCE.status.shockEvery) {
        w.player.shock -= BALANCE.status.shockEvery;
        chainLightning(w, e, w.stats.damage * (r.power / 100) * resist);
      }
    }
  }
}

export function chainLightning(w: World, first: Enemy, dmg: number): void {
  const points = [{ x: w.player.x, z: w.player.z }];
  const struck = new Set<number>();
  let cur: Enemy | null = first;
  while (cur && struck.size < 4) {
    struck.add(cur.id);
    points.push({ x: cur.x, z: cur.z });
    const n = Math.max(1, Math.round(dmg * Math.pow(0.8, struck.size - 1)));
    w.emit({ e: 'dot', id: cur.id, x: cur.x, z: cur.z, dmg: n, status: 'lightning' });
    const at: Enemy = cur;
    hurtEnemy(w, at, n);
    cur = null;
    let best = 6;
    for (const o of w.enemies) {
      if (struck.has(o.id) || o.state === 'dead' || o.dormant || o.def.ai === 'dummy') continue;
      const d = dist(at.x, at.z, o.x, o.z);
      if (d < best) {
        best = d;
        cur = o;
      }
    }
  }
  w.emit({ e: 'chain', points });
}

export function tickEnemyStatus(w: World, e: Enemy, dt: number): void {
  for (const id of Object.keys(e.status) as StatusId[]) {
    // Damage below can start a boss phase, which wipes every status.
    const s = e.status[id];
    if (!s) continue;
    s.t -= dt;
    if (s.t <= 0) {
      delete e.status[id];
      continue;
    }
    if (id === 'chill') continue;
    const every = BALANCE.status[id].tick;
    s.tick += dt;
    if (s.tick < every) continue;
    s.tick -= every;
    // Bleed power is per tick; burn and poison power are per second.
    const dmg = Math.max(1, Math.round(s.n * s.power * (id === 'bleed' ? 1 : every)));
    w.emit({ e: 'dot', id: e.id, x: e.x, z: e.z, dmg, status: id });
    e.hurtT = Math.min(e.hurtT, 0.4);
    if (hurtEnemy(w, e, dmg)) return;
  }
}

export const chillSlow = (set: StatusSet): number => 1 - (set.chill ? set.chill.n * BALANCE.status.chill.slow : 0);

// ---------------------------------------------------------------- damage to the player

export interface EnemyStrike {
  dmg: number;
  knock: number;
  fromX: number;
  fromZ: number;
  parry: boolean;
  unblockable: boolean;
  status?: { id: StatusId; stacks: number };
  attacker?: Enemy;
  projectile?: Projectile;
  /** Traps and pools do not trigger long stagger or grace. */
  soft?: boolean;
}

export type HurtResult = 'ignored' | 'dodged' | 'parried' | 'blocked' | 'broken' | 'hit' | 'dead';

export function strikePlayer(w: World, s: EnemyStrike): HurtResult {
  const p = w.player;
  if (p.state === 'dead' || w.over) return 'ignored';
  if (p.iframes > 0) {
    if (p.state === 'dodge' && p.t < BALANCE.dodge.perfect && !s.soft) perfectDodge(w);
    return 'dodged';
  }
  if (p.grace > 0) return 'ignored';
  const from = angleTo(p.x, p.z, s.fromX, s.fromZ);
  const dx = -Math.sin(from);
  const dz = -Math.cos(from);
  const st = w.stats;

  const facing = Math.abs(angleDelta(p.facing, from)) < (BALANCE.block.arc * RAD) / 2;
  if (p.state === 'block' && facing && !s.unblockable && !s.soft) {
    if (s.parry && p.parryReady && p.blockT <= st.parryWindow) {
      parry(w, s);
      return 'parried';
    }
    const cost = s.dmg * st.blockStamina;
    p.stamina -= cost;
    p.staminaWait = BALANCE.player.staminaDelay;
    p.kx += dx * s.knock * 0.4;
    p.kz += dz * s.knock * 0.4;
    if (p.stamina <= 0) {
      p.stamina = 0;
      takeDamage(w, s.dmg * 0.6, dx, dz, true);
      if ((p.state as string) !== 'dead') {
        p.state = 'stagger';
        p.t = 0;
        p.staggerTime = BALANCE.block.breakTime;
        p.attack = null;
      }
      w.emit({ e: 'guardBreak', x: p.x, z: p.z });
      return 'broken';
    }
    w.emit({ e: 'block', x: p.x - dx * 0.6, z: p.z - dz * 0.6, dx, dz });
    w.freeze(0.03);
    const chip = s.dmg * (1 - st.moves.guard.reduction);
    if (chip >= 1) takeDamage(w, chip, dx, dz, false, true);
    return (p.state as string) === 'dead' ? 'dead' : 'blocked';
  }

  const heavy = s.dmg >= 24;
  takeDamage(w, s.dmg, dx, dz, heavy);
  if ((p.state as string) === 'dead') return 'dead';
  if (s.status) addStatus(w, null, s.status.id, s.status.stacks, s.status.id === 'burn' ? 2.2 : 1.3);
  p.kx += dx * s.knock * (s.soft ? 0.5 : 1);
  p.kz += dz * s.knock * (s.soft ? 0.5 : 1);
  p.chain = 0;
  const armored = p.state === 'attack' && !!p.attack?.def.superArmor && p.attack.phase !== 'recovery';
  const casting = p.state === 'skill';
  const shrug = s.dmg < st.poise * 0.7;
  if (!s.soft) p.grace = BALANCE.hurt.grace;
  if (!armored && !casting && !shrug && !s.soft) {
    p.state = 'stagger';
    p.t = 0;
    p.staggerTime = heavy ? BALANCE.hurt.heavyStagger : BALANCE.hurt.stagger;
    p.attack = null;
    p.skill = null;
    p.charge = 0;
    p.buffer = null;
  }
  return 'hit';
}

function takeDamage(w: World, raw: number, dx: number, dz: number, heavy: boolean, quiet = false): void {
  const p = w.player;
  let dmg = raw * (100 / (100 + w.stats.defense));
  for (const b of p.buffs) if (b.stat === 'defense') dmg *= 1 - b.amount;
  dmg = Math.max(1, Math.round(dmg));
  if (p.shell) {
    const soaked = Math.min(p.shell.hp, dmg);
    p.shell.hp -= soaked;
    dmg -= soaked;
    if (p.shell.hp <= 0) w.burstShell();
  }
  if (!quiet) {
    w.emit({ e: 'playerHit', x: p.x, z: p.z, dx, dz, dmg, heavy });
    w.freeze(heavy ? 0.09 : 0.05);
  }
  hurtPlayer(w, dmg);
}

export function hurtPlayer(w: World, dmg: number): void {
  const p = w.player;
  if (w.god) return;
  p.hp -= dmg;
  if (p.hp > 0) return;
  if (rank(w.profile, 'secondWind') && p.secondWind) {
    p.secondWind = false;
    p.hp = Math.round(w.stats.maxHp * 0.3);
    p.iframes = 1.4;
    w.slowMotion(0.35, 0.7);
    w.emit({ e: 'secondWind', x: p.x, z: p.z });
    return;
  }
  p.hp = 0;
  playerDies(w);
}

function playerDies(w: World): void {
  const p = w.player;
  p.state = 'dead';
  p.t = 0;
  p.attack = null;
  p.skill = null;
  p.shell = null;
  // Nobody loses anything in the pit but the fight.
  const gold = w.trial ? 0 : w.profile.gold;
  w.profile.stats.deaths++;
  // The old purse is gone for good; the new one waits where you fell.
  if (!w.trial) {
    w.profile.lost = gold > 0 ? { level: w.level.def.id, x: p.x, z: p.z, gold } : null;
    w.profile.gold = 0;
  }
  w.slowMotion(0.35, 0.8);
  w.emit({ e: 'playerDeath', x: p.x, z: p.z, gold });
}

function perfectDodge(w: World): void {
  const p = w.player;
  if (!p.perfectReady) return;
  p.perfectReady = false;
  w.emit({ e: 'perfectDodge', x: p.x, z: p.z });
  if (rank(w.profile, 'slackTide')) w.slackTide();
  if (w.stats.weapon.perk?.id === 'stormStep') {
    const near = w.enemies.filter((e) => e.state !== 'dead' && !e.dormant && dist(p.x, p.z, e.x, e.z) < 6).sort((a, b) => dist(p.x, p.z, a.x, a.z) - dist(p.x, p.z, b.x, b.z))[0];
    if (near) chainLightning(w, near, w.stats.damage * 1.4);
  }
}

function parry(w: World, s: EnemyStrike): void {
  const p = w.player;
  const b = BALANCE.parry;
  p.counterT = b.counterWindow;
  p.stamina = Math.min(w.stats.maxStamina, p.stamina + b.staminaBack);
  p.grace = 0.3;
  p.blockT = 9;
  w.profile.stats.parries++;
  w.freeze(0.13);
  w.slowMotion(BALANCE.time.parrySlow, BALANCE.time.parrySlowTime);
  let id = -1;
  const a = s.attacker;
  if (s.projectile) {
    // Send the shot back where it came from.
    const q = s.projectile;
    const src = w.enemies.find((e) => e.id === q.owner && e.state !== 'dead');
    const angle = src ? angleTo(q.x, q.z, src.x, src.z) : Math.atan2(-q.vx, -q.vz);
    const v = Math.hypot(q.vx, q.vz) * 1.35;
    q.team = 'player';
    q.vx = Math.sin(angle) * v;
    q.vz = Math.cos(angle) * v;
    q.facing = q.pfacing = angle;
    q.t = 0;
    q.hit.clear();
    q.dmg = 2.2;
    p.counterTarget = src?.id ?? -1;
  } else if (a) {
    id = a.id;
    p.counterTarget = a.id;
    p.facing = angleTo(p.x, p.z, a.x, a.z);
    if (a.def.boss) {
      a.move = null;
      a.state = 'recover';
      a.lift = 0;
      a.t = 0;
      a.staggerTime = 1.05;
      wearPoise(w, a, b.bossPoise);
    } else stagger(w, a, b.stagger);
  }
  w.emit({ e: 'parry', x: p.x + Math.sin(p.facing) * 0.8, z: p.z + Math.cos(p.facing) * 0.8, id });
  if (rank(w.profile, 'shockParry')) w.shockwave(p.x, p.z, 4.2, 1.1);
}

export function tickPlayerStatus(w: World, dt: number): void {
  const p = w.player;
  for (const id of Object.keys(p.status) as StatusId[]) {
    const s = p.status[id]!;
    s.t -= dt;
    if (s.t <= 0) {
      delete p.status[id];
      continue;
    }
    if (id === 'chill' || p.state === 'dead') continue;
    const every = BALANCE.status[id].tick;
    s.tick += dt;
    if (s.tick < every) continue;
    s.tick -= every;
    const dmg = Math.max(1, Math.round(s.n * s.power * every));
    w.emit({ e: 'dot', id: p.id, x: p.x, z: p.z, dmg, status: id });
    hurtPlayer(w, dmg);
  }
}
