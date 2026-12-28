import { angleDelta, angleTo, dist, Rng } from '../core/math';
import { SKILLS } from '../data/skills';
import type { HitShape } from '../data/types';
import { shapeHits } from '../sim/combat';
import { telegraphOf } from '../sim/enemy';
import type { Enemy } from '../sim/entities';
import { hazardTouches } from '../sim/hazards';
import { idleInput, type PlayerInput } from '../sim/input';
import { NavGrid } from '../sim/nav';
import { hasFlag, rank } from '../sim/profile';
import type { World } from '../sim/world';

/** How good the bot is. The defaults play like a careful first-time player. */
export interface BotSkill {
  /** Seconds before it notices a warning. */
  reaction: number;
  /** Chance to react to an attack at all. */
  care: number;
  /** Chance to answer a parryable attack with a parry. */
  parry: number;
  /** Average pause between combos, in seconds. People watch and think; bots do not. */
  pause: number;
}

export const AVERAGE: BotSkill = { reaction: 0.28, care: 0.7, parry: 0.12, pause: 0.85 };
export const GOOD: BotSkill = { reaction: 0.2, care: 0.92, parry: 0.4, pause: 0.35 };

interface Goal {
  id: string;
  x: number;
  z: number;
  /** Distance at which the goal is reached and `use` applies. */
  reach: number;
  use: 'interact' | 'walk';
}

interface Threat {
  key: string;
  time: number;
  fromX: number;
  fromZ: number;
  parry: boolean;
  owner: Enemy | null;
}

/**
 * Plays the game through the same input record as a person. Used by the balance tests to prove that
 * every level can be finished, and by the debug menu.
 */
export class Bot {
  goal: Goal | null = null;
  /** Exit to take once nothing else is left to do. */
  leaveBy: string | null = null;
  private readonly nav: NavGrid;
  private readonly rng: Rng;
  private navFor = '';
  private readonly plans = new Map<string, { at: number; do: 'dodge' | 'parry' | 'none' }>();
  private goalT = 0;
  private useT = 0;
  private strafe = 1;
  private blockUntil = 0;
  private restUntil = 0;
  private strikes = 0;
  private readonly dir = { x: 0, z: 0 };

  constructor(
    readonly w: World,
    private readonly skill: BotSkill = AVERAGE,
    seed = 5,
  ) {
    this.nav = new NavGrid(w.level.field);
    this.rng = new Rng(seed);
  }

  think(dt: number): PlayerInput {
    const { w } = this;
    const inp = idleInput();
    const p = w.player;
    if (p.state === 'dead') return inp;
    inp.aimed = true;
    inp.aim = p.facing;
    this.useT -= dt;

    if (this.defend(inp)) return inp;

    const foe = this.pickFoe();
    if (p.hp < w.stats.maxHp * 0.42 && w.profile.flask.charges > 0 && (!foe || dist(foe.x, foe.z, p.x, p.z) > 3.4 || foe.state === 'stagger' || foe.state === 'recover')) {
      inp.potion = true;
      if (foe) this.retreat(inp, foe);
      return inp;
    }
    if (foe) this.fight(inp, foe);
    else this.explore(inp, dt);
    return inp;
  }

  // ------------------------------------------------------------------ defence

  private threats(): Threat[] {
    const { w } = this;
    const p = w.player;
    const list: Threat[] = [];
    const inside = (shape: HitShape, x: number, z: number, facing: number): boolean => shapeHits(shape, x, z, facing, p.x, p.z, p.r + 0.15);
    for (const e of w.enemies) {
      const t = telegraphOf(e);
      if (!t || !e.move || !inside(t.shape, t.x, t.z, t.facing)) continue;
      const b = e.move.beats[e.beat];
      const total = b.windup + (b.move?.kind === 'leap' ? b.active * 0.82 : 0);
      let time = total * (1 - t.progress);
      if (b.move?.kind === 'charge') time += Math.max(0, dist(e.x, e.z, p.x, p.z) - e.r - p.r) / (b.move.dist / Math.max(0.1, b.active));
      list.push({ key: `${e.id}:${e.move.id}:${e.beat}:${Math.floor((w.time - e.bt) * 4)}`, time, fromX: t.x, fromZ: t.z, parry: t.parry && !t.danger && !!b.dmg, owner: e });
    }
    for (const q of w.projectiles) {
      if (q.team !== 'enemy') continue;
      const v = Math.hypot(q.vx, q.vz);
      const along = ((p.x - q.x) * q.vx + (p.z - q.z) * q.vz) / v;
      const side = Math.abs((p.x - q.x) * q.vz - (p.z - q.z) * q.vx) / v;
      if (along > 0 && along < v * 0.8 && side < q.r + p.r + 0.2) list.push({ key: `p${q.id}`, time: along / v, fromX: q.x, fromZ: q.z, parry: q.def.parry !== false && !q.def.unblockable, owner: null });
    }
    for (const h of w.hazards) {
      if (h.team !== 'enemy') continue;
      const wait = h.delay - h.t;
      if (h.def.kind === 'burst' || h.def.kind === 'pool') {
        if (hazardTouches(h, p.x, p.z, p.r + 0.2)) list.push({ key: `h${h.id}`, time: Math.max(0, wait), fromX: h.x, fromZ: h.z, parry: false, owner: null });
      } else {
        const speed = h.def.speed ?? 6;
        const d = dist(h.x, h.z, p.x, p.z);
        let time = Infinity;
        if (h.def.kind === 'ring' && d < h.r + 0.5) time = Math.max(0, wait) + (d - h.reach) / speed;
        if (h.def.kind === 'wave') {
          const along = (p.x - h.x) * Math.sin(h.angle) + (p.z - h.z) * Math.cos(h.angle);
          const side = Math.abs((p.x - h.x) * Math.cos(h.angle) - (p.z - h.z) * Math.sin(h.angle));
          if (side < h.r + 0.4) time = Math.max(0, wait) + (along - h.reach) / speed;
        }
        if (h.def.kind === 'beam' && d < h.r) {
          let gap = angleDelta(h.angle, angleTo(h.x, h.z, p.x, p.z)) * Math.sign(speed);
          if (gap < -0.3) gap += Math.PI * 2;
          time = Math.max(0, wait) + Math.max(0, gap) / Math.abs(speed) - 0.12;
        }
        if (time > -0.05 && time < 1.2) list.push({ key: `h${h.id}:${h.def.kind === 'beam' ? Math.floor(w.time / 2) : 0}`, time, fromX: h.x, fromZ: h.z, parry: false, owner: null });
      }
    }
    return list.sort((a, b) => a.time - b.time);
  }

  private defend(inp: PlayerInput): boolean {
    const { w } = this;
    const p = w.player;
    if (w.time < this.blockUntil) {
      inp.blockHeld = true;
      return true;
    }
    const list = this.threats();
    for (const t of list) {
      let plan = this.plans.get(t.key);
      if (!plan) {
        const cares = this.rng.chance(this.skill.care);
        plan = { at: w.time + this.skill.reaction * this.rng.range(0.8, 1.3), do: !cares ? 'none' : t.parry && this.rng.chance(this.skill.parry) ? 'parry' : 'dodge' };
        this.plans.set(t.key, plan);
        if (this.plans.size > 400) this.plans.clear();
      }
      if (plan.do === 'none' || w.time < plan.at) continue;
      inp.aim = angleTo(p.x, p.z, t.fromX, t.fromZ);
      if (plan.do === 'parry') {
        if (t.time < w.stats.parryWindow * 0.7) {
          inp.blockHeld = true;
          this.blockUntil = w.time + w.stats.parryWindow * 0.8;
          plan.do = 'none';
          return true;
        }
        if (t.time < 0.45) return p.state === 'free';
        continue;
      }
      const away = this.escape(t);
      // Walking out is enough when there is time; the dodge is for the last moment.
      if (t.time < 0.2 || (t.time < 0.32 && this.rng.chance(0.06))) {
        if (p.stamina > 8) {
          inp.mx = away.x;
          inp.mz = away.z;
          inp.dodge = true;
          plan.do = 'none';
        } else inp.blockHeld = true;
        return true;
      }
      if (t.time < 1.1 && p.state === 'free') {
        inp.mx = away.x;
        inp.mz = away.z;
        return true;
      }
    }
    return false;
  }

  /** The direction with the most open floor, leaning sideways to the attack. */
  private escape(t: Threat): { x: number; z: number } {
    const { w } = this;
    const p = w.player;
    const from = angleTo(t.fromX, t.fromZ, p.x, p.z);
    let best = -Infinity;
    let out = { x: Math.sin(from), z: Math.cos(from) };
    for (let i = 0; i < 12; i++) {
      const a = from + (i / 12) * Math.PI * 2;
      const x = p.x + Math.sin(a) * 3.2;
      const z = p.z + Math.cos(a) * 3.2;
      let score = w.level.clear(p.x, p.z, x, z, 0.3) ? 2 : 0;
      score += Math.cos(a - from) * 0.5;
      for (const e of w.enemies) if (e.state !== 'dead' && !e.dormant) score -= Math.max(0, 2.6 - dist(x, z, e.x, e.z)) * 0.6;
      for (const h of w.hazards) if (h.team === 'enemy' && (h.def.kind === 'burst' || h.def.kind === 'pool') && hazardTouches(h, x, z, p.r + 0.3)) score -= 2;
      if (t.owner) {
        const tele = telegraphOf(t.owner);
        if (tele && shapeHits(tele.shape, tele.x, tele.z, tele.facing, x, z, p.r)) score -= 1;
      }
      if (this.inTrap(x, z)) score -= 3;
      if (score > best) {
        best = score;
        out = { x: Math.sin(a), z: Math.cos(a) };
      }
    }
    return out;
  }

  private inTrap(x: number, z: number): boolean {
    return this.w.level.def.traps.some((t) => Math.abs(x - t.x) < t.w / 2 + 0.5 && Math.abs(z - t.z) < t.h / 2 + 0.5);
  }

  private retreat(inp: PlayerInput, foe: Enemy): void {
    const p = this.w.player;
    const a = angleTo(foe.x, foe.z, p.x, p.z) + 0.6 * this.strafe;
    inp.mx = Math.sin(a);
    inp.mz = Math.cos(a);
  }

  // ------------------------------------------------------------------ offence

  private pickFoe(): Enemy | null {
    const { w } = this;
    const p = w.player;
    let best: Enemy | null = null;
    let score = 17;
    for (const e of w.enemies) {
      if (e.state === 'dead' || e.dormant || e.def.ai === 'dummy' || e.invulnerable) continue;
      if (e.state === 'idle' || e.state === 'return') {
        if (dist(e.x, e.z, p.x, p.z) > 9) continue;
      }
      if (!w.level.clear(p.x, p.z, e.x, e.z)) continue;
      const s = dist(e.x, e.z, p.x, p.z) + (e.def.boss ? 3 : 0) + (e.shield > 0 ? 1.5 : 0);
      if (s < score) {
        score = s;
        best = e;
      }
    }
    return best;
  }

  private fight(inp: PlayerInput, foe: Enemy): void {
    const { w } = this;
    const p = w.player;
    const d = dist(p.x, p.z, foe.x, foe.z);
    const to = angleTo(p.x, p.z, foe.x, foe.z);
    inp.aim = to;
    const shape = w.stats.moves.light[0].shape;
    const range = (shape.t === 'arc' ? shape.range : 2.4) + foe.r * 0.6;
    if (p.counterT > 0 && d < 4) {
      inp.light = p.state !== 'attack';
      return;
    }
    // Get behind raised shields.
    let to2 = to;
    if (foe.shield > 0 && foe.state !== 'stagger' && Math.abs(angleDelta(foe.facing, to + Math.PI)) < 0.9 && w.stats.weapon.kind !== 'great') to2 = to + 0.75 * this.strafe;
    if (d > range) {
      if (!this.towards(inp, foe.x, foe.z)) {
        inp.mx = Math.sin(to2);
        inp.mz = Math.cos(to2);
      }
      return;
    }
    const slot = w.profile.slots.findIndex((id) => id && rank(w.profile, id) > 0 && !(p.cooldowns[id] > 0) && SKILLS[id].active!.stamina < p.stamina - 10);
    if (slot >= 0 && p.state === 'free' && this.rng.chance(0.03)) {
      inp.skill = slot + 1;
      return;
    }
    const tired = p.stamina < 24 || (w.time < this.restUntil && p.state === 'free');
    const open = foe.state === 'stagger' || foe.state === 'frozen' || foe.state === 'recover';
    if (w.stats.weapon.kind === 'great' && p.state === 'charge') {
      inp.heavyHeld = p.t < (w.stats.moves.chargeTime ?? 0.7) + 0.05;
      return;
    }
    if (tired) {
      inp.mx = -Math.sin(to) * 0.8 + Math.cos(to) * 0.6 * this.strafe;
      inp.mz = -Math.cos(to) * 0.8 - Math.sin(to) * 0.6 * this.strafe;
      return;
    }
    if (p.state === 'free' && (open || foe.shield > 0) && this.rng.chance(0.05)) {
      inp.heavy = true;
      inp.heavyHeld = true;
      return;
    }
    if (p.state === 'free' || (p.state === 'attack' && p.attack?.phase === 'recovery' && !p.buffer)) {
      inp.light = true;
      if (++this.strikes > (open ? 5 : 2)) {
        this.strikes = 0;
        this.restUntil = w.time + 0.5 + this.skill.pause * this.rng.range(0.6, 1.4);
      }
    }
    if (this.rng.chance(0.002)) this.strafe = -this.strafe;
  }

  // ------------------------------------------------------------------ exploration

  private towards(inp: PlayerInput, x: number, z: number): boolean {
    const { w } = this;
    const p = w.player;
    if (w.level.clear(p.x, p.z, x, z, 0.4) && !this.trapAhead(x, z)) {
      const a = angleTo(p.x, p.z, x, z);
      inp.mx = Math.sin(a);
      inp.mz = Math.cos(a);
      return true;
    }
    const doors = w.level.doors.map((d) => (d.open ? 1 : 0)).join('');
    const key = `${Math.round(x)},${Math.round(z)},${doors}`;
    if (key !== this.navFor) {
      this.navFor = key;
      this.refresh();
      this.nav.solve(x, z);
    }
    if (!this.nav.direction(p.x, p.z, this.dir)) return false;
    inp.mx = this.dir.x;
    inp.mz = this.dir.z;
    this.waitForTraps(inp);
    return true;
  }

  private trapAhead(x: number, z: number): boolean {
    const p = this.w.player;
    for (let k = 0; k <= 1; k += 0.08) if (this.inTrap(p.x + (x - p.x) * k, p.z + (z - p.z) * k)) return true;
    return false;
  }

  /** Stands still in front of a trap until there is time to run across. */
  private waitForTraps(inp: PlayerInput): void {
    const { w } = this;
    const p = w.player;
    for (const t of w.level.def.traps) {
      const now = Math.abs(p.x - t.x) < t.w / 2 + 0.45 && Math.abs(p.z - t.z) < t.h / 2 + 0.45;
      if (now) return;
      const nx = p.x + inp.mx * 1.1;
      const nz = p.z + inp.mz * 1.1;
      if (Math.abs(nx - t.x) > t.w / 2 + 0.45 || Math.abs(nz - t.z) > t.h / 2 + 0.45) continue;
      const phase = (w.time + (t.offset ?? 0)) % t.period;
      const cross = Math.min(t.w, t.h) / w.stats.speed + 0.45;
      if (phase < t.on + 0.05 || phase + cross > t.period) {
        inp.mx = 0;
        inp.mz = 0;
      }
      return;
    }
  }

  private refresh(): void {
    const shut = this.w.level.doors.filter((d) => !d.open);
    this.nav.refresh((x, z) => shut.some((d) => {
      const along = (x - d.def.x) * Math.cos(d.def.rot) - (z - d.def.z) * Math.sin(d.def.rot);
      const out = (x - d.def.x) * Math.sin(d.def.rot) + (z - d.def.z) * Math.cos(d.def.rot);
      return Math.abs(along) < d.def.w / 2 + 0.4 && Math.abs(out) < 0.75;
    }));
  }

  /** Everything still worth walking to, nearest first. */
  private goals(): Goal[] {
    const { w } = this;
    const def = w.level.def;
    const f = w.profile;
    const list: Goal[] = [];
    for (const l of def.lamps) if (!f.lamps.includes(`${def.id}/${l.id}`)) list.push({ id: `lamp:${l.id}`, x: l.x, z: l.z, reach: 1.7, use: 'interact' });
    for (const k of def.keys) if (!k.quest && !f.keys.includes(k.id)) list.push({ id: `key:${k.id}`, x: k.x, z: k.z, reach: 0.4, use: 'walk' });
    for (const c of def.chests) if (!w.interactions.opened.has(c.id) && (!c.requires || hasFlag(f, c.requires))) list.push({ id: `chest:${c.id}`, x: c.x, z: c.z, reach: 1.6, use: 'interact' });
    for (const d of w.level.doors) if (!d.open && (!d.def.lock || (d.def.lock.by === 'key' && f.keys.includes(d.def.lock.key)))) {
      // Only one side of a shut door can be reached.
      for (const side of [1.4, -1.4]) list.push({ id: `door:${d.def.id}`, x: d.def.x + Math.sin(d.def.rot) * side, z: d.def.z + Math.cos(d.def.rot) * side, reach: 0.6, use: 'interact' });
    }
    for (const s of w.interactions.puzzles) {
      if (s.solved) continue;
      if (s.def.t === 'sequence') {
        const b = s.def.bells.find((o) => o.id === (s.def.t === 'sequence' ? s.def.order[s.rung.length] : ''))!;
        list.push({ id: `bell:${b.id}`, x: b.x, z: b.z, reach: 1.5, use: 'interact' });
      } else {
        const next = this.solve(s.def.id);
        const parts = s.def.t === 'pods' ? s.def.pods : s.def.mirrors;
        const b = parts.find((o) => o.id === next);
        if (b) list.push({ id: `part:${b.id}`, x: b.x, z: b.z, reach: 1.5, use: 'interact' });
      }
    }
    return list;
  }

  /** Next press for a pod or mirror puzzle, found by searching all combinations. */
  private solve(id: string): string | null {
    const s = this.w.interactions.puzzles.find((o) => o.def.id === id)!;
    if (s.def.t === 'pods') {
      const { pods } = s.def;
      let best: number[] | null = null;
      for (let mask = 1; mask < 1 << pods.length; mask++) {
        const presses = pods.map((_, i) => i).filter((i) => mask & (1 << i));
        if (best && presses.length >= best.length) continue;
        const lit = { ...s.lit };
        for (const i of presses) for (const link of [pods[i].id, ...pods[i].links]) lit[link] = !lit[link];
        if (pods.every((o) => lit[o.id])) best = presses;
      }
      return best ? pods[best[0]].id : null;
    }
    if (s.def.t === 'mirrors') {
      const { mirrors } = s.def;
      let best: { cost: number; first: string } | null = null;
      const total = 8 ** mirrors.length;
      for (let n = 0; n < total; n++) {
        const turns = mirrors.map((_, i) => Math.floor(n / 8 ** i) % 8);
        const cost = turns.reduce((a, b) => a + b, 0);
        if (!cost || (best && cost >= best.cost)) continue;
        const dirs = Object.fromEntries(mirrors.map((m, i) => [m.id, (s.dirs[m.id] + turns[i]) % 8]));
        if (this.w.interactions.wouldReach(id, dirs)) best = { cost, first: mirrors[turns.findIndex((t) => t > 0)].id };
      }
      return best?.first ?? null;
    }
    return null;
  }

  private explore(inp: PlayerInput, dt: number): void {
    const { w } = this;
    const p = w.player;
    this.goalT -= dt;
    if (this.goalT <= 0) {
      this.goalT = 1;
      this.goal = this.choose();
    }
    const goal = this.goal;
    if (!goal) return;
    // Heal up before moving on.
    if (p.hp < w.stats.maxHp * 0.5 && w.profile.flask.charges > 0 && p.state === 'free') {
      inp.potion = true;
      return;
    }
    if (dist(p.x, p.z, goal.x, goal.z) < goal.reach) {
      if (goal.use === 'interact' && this.useT <= 0) {
        inp.interact = true;
        this.useT = 0.5;
        this.goalT = 0;
      } else if (goal.use === 'walk') this.goalT = 0;
      return;
    }
    if (!this.towards(inp, goal.x, goal.z)) {
      this.goal = null;
      this.goalT = Math.min(this.goalT, 0.3);
    }
  }

  private choose(): Goal | null {
    const { w } = this;
    const p = w.player;
    const lost = w.profile.lost;
    this.refresh();
    this.nav.solve(p.x, p.z);
    this.navFor = '';
    const near = (list: Goal[]): Goal | null => {
      let best: Goal | null = null;
      let d = Infinity;
      for (const o of list) {
        const c = o.id.startsWith('door') ? this.nav.distanceAt(o.x, o.z) : Math.min(this.nav.distanceAt(o.x, o.z), this.nav.distanceAt(o.x + 1, o.z + 1), this.nav.distanceAt(o.x - 1, o.z - 1), this.nav.distanceAt(o.x + 1.2, o.z), this.nav.distanceAt(o.x - 1.2, o.z), this.nav.distanceAt(o.x, o.z + 1.2), this.nav.distanceAt(o.x, o.z - 1.2));
        if (c < d) {
          d = c;
          best = o;
        }
      }
      return best;
    };
    const list = this.goals();
    if (lost?.level === w.level.def.id) list.push({ id: 'purse', x: lost.x, z: lost.z, reach: 0.4, use: 'walk' });
    const found = near(list);
    if (found) return found;
    const def = w.level.def;
    if (w.boss && w.boss.state !== 'done') {
      // Rest before the boss when the flask is not full.
      const lamp = def.lamps[def.lamps.length - 1];
      if (w.boss.state === 'waiting' && w.profile.flask.charges < w.profile.flask.max && lamp) return { id: 'rest', x: lamp.x, z: lamp.z, reach: 1.7, use: 'interact' };
      return { id: 'boss', x: w.boss.enemy.x, z: w.boss.enemy.z, reach: 0.4, use: 'walk' };
    }
    const exit = def.exits.find((e) => e.id === this.leaveBy);
    if (exit) return { id: 'exit', x: exit.x, z: exit.z, reach: 0.3, use: 'walk' };
    return null;
  }
}
