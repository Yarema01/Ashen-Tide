import { BALANCE } from '../data/balance';
import type { HitShape, PuzzleDef } from '../data/types';
import { dist } from '../core/math';
import { addStatus, shapeHits, strikeEnemy, strikePlayer } from './combat';
import { insideShape } from './field';
import { Fishing } from './fishing';
import type { PlayerInput } from './input';
import { hasFlag, setFlag } from './profile';
import { isPlaced } from './quests';
import type { World } from './world';

export interface Prompt {
  kind: 'door' | 'chest' | 'lamp' | 'note' | 'npc' | 'bell' | 'pod' | 'mirror' | 'fish';
  id: string;
  text: string;
  x: number;
  z: number;
}

export interface TrapState {
  /** 'safe' | 'warn' | 'on' */
  mode: 'safe' | 'warn' | 'on';
  hitT: number;
}

interface PuzzleState {
  def: PuzzleDef;
  solved: boolean;
  /** Bells rung so far, or lit pods, or mirror directions. */
  rung: string[];
  lit: Record<string, boolean>;
  dirs: Record<string, number>;
  beam: { x: number; z: number }[];
}

export const TRAP_WARNING = 0.55;

/** Doors, chests, lamps, keys, notes, puzzles, traps, exits and triggers. */
export class Interactions {
  readonly opened = new Set<string>();
  readonly traps: TrapState[];
  readonly puzzles: PuzzleState[];
  private readonly rest = new Map<string, number>();
  private readonly triggersDone = new Set<string>();
  private exitWait = 0;
  private nudge = 0;
  readonly fishing: Fishing;

  constructor(private readonly w: World) {
    const def = w.level.def;
    const p = w.profile;
    this.fishing = new Fishing(w);
    for (const c of def.chests) if (hasFlag(p, w.key('chest', c.id))) this.opened.add(c.id);
    this.traps = def.traps.map(() => ({ mode: 'safe', hitT: 0 }));
    this.puzzles = def.puzzles.map((d) => {
      const s: PuzzleState = { def: d, solved: hasFlag(p, d.flag), rung: [], lit: {}, dirs: {}, beam: [] };
      if (d.t === 'pods') for (const pod of d.pods) s.lit[pod.id] = s.solved || pod.lit;
      if (d.t === 'mirrors') for (const m of d.mirrors) s.dirs[m.id] = m.dir;
      return s;
    });
    this.syncFlags();
    for (const s of this.puzzles) if (s.def.t === 'mirrors') this.traceBeam(s);
    // Arriving on top of an exit must not bounce the player straight back.
    this.exitWait = 0.8;
  }

  /** Opens doors whose condition already holds. */
  syncFlags(): void {
    const { w } = this;
    for (const door of w.level.doors) {
      const lock = door.def.lock;
      let open = door.open;
      if (!lock) open = door.open || hasFlag(w.profile, w.key('door', door.def.id));
      else if (lock.by === 'key') open = hasFlag(w.profile, w.key('door', door.def.id));
      else if (lock.by === 'flag') open = hasFlag(w.profile, lock.flag);
      else if (w.time === 0) open = true;
      if (open !== door.open) {
        w.level.setDoor(door, open);
        if (w.time > 0) w.emit({ e: 'door', id: door.def.id, x: door.def.x, z: door.def.z, open });
      }
    }
    w.level.refreshNav();
  }

  update(dt: number, edt: number, inp: PlayerInput): void {
    const { w } = this;
    const p = w.player;
    for (const door of w.level.doors) door.swing = Math.max(0, Math.min(1, door.swing + (door.open ? dt : -dt) * 2.6));
    this.updateTraps(edt);
    if (p.state === 'dead' || w.over) {
      this.fishing.line = null;
      w.prompt = null;
      return;
    }
    for (const [k, v] of this.rest) this.rest.set(k, v - dt);
    this.updateKeys();
    this.updateTriggers();
    this.updateExits(dt);
    this.fishing.update(dt);
    w.prompt = this.findPrompt();
    if (inp.interact && w.prompt && (p.state === 'free' || p.state === 'block')) this.use(w.prompt);
  }

  private findPrompt(): Prompt | null {
    const { w } = this;
    const def = w.level.def;
    const p = w.player;
    let best: Prompt | null = null;
    let bestD: number = BALANCE.player.interactRange;
    const offer = (kind: Prompt['kind'], id: string, x: number, z: number, text: string, bonus = 0): void => {
      const d = dist(p.x, p.z, x, z) - bonus;
      if (d < bestD) {
        bestD = d;
        best = { kind, id, text, x, z };
      }
    };
    for (const c of def.chests) {
      if (this.opened.has(c.id) || (c.requires && !hasFlag(w.profile, c.requires))) continue;
      offer('chest', c.id, c.x, c.z, 'Open');
    }
    for (const l of def.lamps) offer('lamp', l.id, l.x, l.z, w.profile.lamps.includes(`${def.id}/${l.id}`) ? 'Rest' : 'Light the lamp', 0.3);
    for (const n of def.notes) offer('note', n.id, n.x, n.z, 'Read');
    for (const n of def.npcs) offer('npc', n.id, n.x, n.z, 'Talk', 0.6);
    for (const d of w.level.doors) {
      if (d.open || d.def.lock?.by === 'encounter' || d.def.lock?.by === 'boss') continue;
      const lock = d.def.lock;
      const text = !lock ? 'Open' : lock.by === 'key' ? (w.profile.keys.includes(lock.key) ? 'Unlock' : 'Locked') : 'Sealed';
      offer('door', d.def.id, d.def.x, d.def.z, text, 0.5);
    }
    for (const s of this.puzzles) {
      if (s.solved) continue;
      if (s.def.t === 'sequence') for (const b of s.def.bells) offer('bell', b.id, b.x, b.z, 'Ring');
      else if (s.def.t === 'pods') for (const b of s.def.pods) offer('pod', b.id, b.x, b.z, 'Touch');
      else for (const m of s.def.mirrors) offer('mirror', m.id, m.x, m.z, 'Turn');
    }
    const line = this.fishing.line;
    for (const f of def.fishing ?? []) offer('fish', 'fish', f.x, f.z, !line ? 'Fish' : line.bite ? 'Pull!' : 'Wait for a bite…', line ? 2 : 0);
    return best;
  }

  private use(prompt: Prompt): void {
    const { w } = this;
    const def = w.level.def;
    switch (prompt.kind) {
      case 'chest': {
        const c = def.chests.find((o) => o.id === prompt.id)!;
        this.opened.add(c.id);
        setFlag(w.profile, w.key('chest', c.id));
        w.emit({ e: 'chest', id: c.id, x: c.x, z: c.z, big: !!c.big });
        for (const l of c.loot) w.collect(l, c.x, c.z);
        w.refreshStats();
        break;
      }
      case 'lamp':
        this.restAt(prompt.id);
        break;
      case 'note':
        if (!w.profile.notes.includes(`${def.id}/${prompt.id}`)) w.profile.notes.push(`${def.id}/${prompt.id}`);
        w.emit({ e: 'note', id: prompt.id });
        break;
      case 'npc':
        w.emit({ e: 'talk', npc: prompt.id });
        break;
      case 'fish':
        this.fishing.press();
        break;
      case 'door': {
        const door = w.level.door(prompt.id)!;
        const lock = door.def.lock;
        if (lock?.by === 'flag' || (lock?.by === 'key' && !w.profile.keys.includes(lock.key))) {
          w.emit({ e: 'denied', why: 'locked' });
          break;
        }
        setFlag(w.profile, w.key('door', door.def.id));
        w.level.setDoor(door, true);
        w.emit({ e: 'door', id: door.def.id, x: door.def.x, z: door.def.z, open: true });
        break;
      }
      default:
        this.press(prompt.id);
    }
  }

  restAt(id: string): void {
    const { w } = this;
    const lamp = w.level.def.lamps.find((l) => l.id === id)!;
    const key = `${w.level.def.id}/${id}`;
    const first = !w.profile.lamps.includes(key);
    if (first) w.profile.lamps.push(key);
    const p = w.player;
    p.hp = w.stats.maxHp;
    p.stamina = w.stats.maxStamina;
    p.status = {};
    p.secondWind = true;
    p.state = 'rest';
    p.t = 0;
    p.vx = p.vz = 0;
    w.profile.flask.charges = w.profile.flask.max;
    w.profile.home = { level: w.level.def.id, lamp: id };
    if (!w.inCombat) w.populate();
    w.emit({ e: 'lamp', id, first, x: lamp.x, z: lamp.z });
  }

  private updateKeys(): void {
    const { w } = this;
    for (const k of w.level.def.keys) {
      if (w.profile.keys.includes(k.id) || !isPlaced(w.profile, k.quest) || dist(w.player.x, w.player.z, k.x, k.z) > 1.1) continue;
      w.collect({ t: 'key', id: k.id, name: k.name }, k.x, k.z);
    }
  }

  private updateTriggers(): void {
    const { w } = this;
    for (const t of w.level.def.triggers) {
      if (this.triggersDone.has(t.id)) {
        // A repeatable scene can start again once the player has walked away from it.
        if (!t.once && t.scene && !insideShape(t.area, w.player.x, w.player.z)) this.triggersDone.delete(t.id);
        continue;
      }
      const key = w.key('trig', t.id);
      if (t.once && hasFlag(w.profile, key)) {
        this.triggersDone.add(t.id);
        continue;
      }
      if (t.requires && !hasFlag(w.profile, t.requires)) continue;
      if (!insideShape(t.area, w.player.x, w.player.z)) continue;
      this.triggersDone.add(t.id);
      if (t.once) setFlag(w.profile, key);
      w.emit({ e: 'trigger', id: t.id, toast: t.toast, tutorial: t.tutorial, scene: t.scene });
    }
  }

  private updateExits(dt: number): void {
    const { w } = this;
    this.exitWait -= dt;
    this.nudge -= dt;
    if (this.exitWait > 0) return;
    for (const x of w.level.def.exits) {
      if (dist(w.player.x, w.player.z, x.x, x.z) > x.r) continue;
      if (x.requires && !hasFlag(w.profile, x.requires)) {
        if (this.nudge <= 0) {
          this.nudge = 4;
          w.emit({ e: 'trigger', id: `blocked-${x.id}`, toast: x.blocked ?? 'The way is shut.' });
        }
        continue;
      }
      this.exitWait = 99;
      w.emit({ e: 'exit', id: x.id, to: x.to, spawn: x.spawn });
      return;
    }
  }

  // ------------------------------------------------------------------ traps

  private updateTraps(dt: number): void {
    const { w } = this;
    w.level.def.traps.forEach((t, i) => {
      const s = this.traps[i];
      s.hitT -= dt;
      const phase = (w.time + (t.offset ?? 0)) % t.period;
      const mode = phase < t.on ? 'on' : phase > t.period - TRAP_WARNING ? 'warn' : 'safe';
      if (mode === 'on' && s.mode !== 'on' && dist(t.x, t.z, w.player.x, w.player.z) < 16) w.emit({ e: 'trap', x: t.x, z: t.z, type: t.type });
      s.mode = mode;
      if (mode !== 'on' || s.hitT > 0) return;
      const area = { k: 'r' as const, x: t.x, z: t.z, w: t.w, h: t.h, rot: t.rot };
      const p = w.player;
      if (insideShape(area, p.x, p.z)) {
        const r = strikePlayer(w, { dmg: t.dmg * w.difficulty.dmg, knock: 3, fromX: t.x, fromZ: t.z, parry: false, unblockable: true });
        if (r !== 'ignored' && r !== 'dodged') {
          s.hitT = 0.8;
          if (t.type === 'flame' && r === 'hit') addStatus(w, null, 'burn', 1, 2.2);
        }
      }
      for (const e of w.enemies) {
        if (e.state === 'dead' || e.def.boss || e.dormant || !insideShape(area, e.x, e.z)) continue;
        s.hitT = 0.8;
        strikeEnemy(w, e, { dmg: 1.2, poise: 40, guard: 0, knock: 3, hitstop: 0, shake: 0, proc: 0, fromX: t.x, fromZ: t.z, ignoresShield: true });
      }
    });
  }

  // ------------------------------------------------------------------ puzzles

  struck(shape: HitShape, hit: Set<number>): void {
    const p = this.w.player;
    let n = -1000;
    for (const s of this.puzzles) {
      const parts = s.def.t === 'sequence' ? s.def.bells : s.def.t === 'pods' ? s.def.pods : s.def.mirrors;
      for (const b of parts) {
        n--;
        if (s.solved || hit.has(n) || !shapeHits(shape, p.x, p.z, p.facing, b.x, b.z, 0.6)) continue;
        hit.add(n);
        this.press(b.id);
      }
    }
  }

  press(id: string): void {
    const { w } = this;
    if ((this.rest.get(id) ?? 0) > 0) return;
    this.rest.set(id, 0.45);
    for (const s of this.puzzles) {
      if (s.solved) continue;
      const d = s.def;
      if (d.t === 'sequence') {
        const bell = d.bells.find((b) => b.id === id);
        if (!bell) continue;
        const step = d.bells.indexOf(bell);
        if (d.order[s.rung.length] === id) {
          s.rung.push(id);
          if (s.rung.length === d.order.length) this.solve(s, bell.x, bell.z);
          else w.emit({ e: 'puzzle', id, kind: 'press', x: bell.x, z: bell.z, step });
        } else {
          s.rung = d.order[0] === id ? [id] : [];
          w.emit({ e: 'puzzle', id, kind: s.rung.length ? 'press' : 'wrong', x: bell.x, z: bell.z, step });
        }
      } else if (d.t === 'pods') {
        const pod = d.pods.find((b) => b.id === id);
        if (!pod) continue;
        for (const link of [id, ...pod.links]) s.lit[link] = !s.lit[link];
        if (d.pods.every((b) => s.lit[b.id])) this.solve(s, pod.x, pod.z);
        else w.emit({ e: 'puzzle', id, kind: 'press', x: pod.x, z: pod.z, step: d.pods.filter((b) => s.lit[b.id]).length });
      } else {
        const m = d.mirrors.find((b) => b.id === id);
        if (!m) continue;
        s.dirs[id] = (s.dirs[id] + 1) % 8;
        if (this.traceBeam(s)) this.solve(s, d.target.x, d.target.z);
        else w.emit({ e: 'puzzle', id, kind: 'press', x: m.x, z: m.z, step: s.dirs[id] });
      }
    }
  }

  private solve(s: PuzzleState, x: number, z: number): void {
    s.solved = true;
    setFlag(this.w.profile, s.def.flag);
    this.w.emit({ e: 'puzzle', id: s.def.id, kind: 'solved', x, z, step: 0 });
    this.syncFlags();
  }

  /** Whether a set of mirror directions would solve the puzzle. Changes nothing. */
  wouldReach(id: string, dirs: Record<string, number>): boolean {
    const s = this.puzzles.find((o) => o.def.id === id);
    return !!s && this.traceBeam({ ...s, dirs });
  }

  /** Follows the light from mirror to mirror. Returns true when it reaches the target. */
  private traceBeam(s: PuzzleState): boolean {
    const d = s.def;
    if (d.t !== 'mirrors') return false;
    let { x, z } = d.source;
    let dir = d.source.dir;
    const pts = [{ x, z }];
    let last = '';
    for (let bounce = 0; bounce < 12; bounce++) {
      const ux = Math.sin((dir * Math.PI) / 4);
      const uz = Math.cos((dir * Math.PI) / 4);
      let along = 0;
      while (along < 80 && this.w.level.base.sample(x + ux * along, z + uz * along) > 0.05) along += 0.2;
      let hit: { id: string; x: number; z: number } | null = null;
      const consider = (o: { x: number; z: number }, id: string): void => {
        const t = (o.x - x) * ux + (o.z - z) * uz;
        const side = Math.abs((o.x - x) * uz - (o.z - z) * ux);
        if (t > 0.3 && t < along && side < 0.45) {
          along = t;
          hit = { id, x: o.x, z: o.z };
        }
      };
      for (const m of d.mirrors) if (m.id !== last) consider(m, m.id);
      consider(d.target, '*');
      const at = hit as { id: string; x: number; z: number } | null;
      if (!at) {
        pts.push({ x: x + ux * along, z: z + uz * along });
        break;
      }
      x = at.x;
      z = at.z;
      pts.push({ x, z });
      if (at.id === '*') {
        s.beam = pts;
        return true;
      }
      last = at.id;
      dir = (((2 * s.dirs[at.id] - dir + 4) % 8) + 8) % 8;
    }
    s.beam = pts;
    return false;
  }
}
