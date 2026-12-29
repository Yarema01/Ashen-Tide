import { angleTo } from '../../core/math';
import { MATERIALS } from '../../data/items';
import type { Enemy } from '../../sim/entities';
import type { GameEvent } from '../../sim/events';
import type { World } from '../../sim/world';
import { LOOT_COLOR } from '../objects';
import type { GameView } from '../view';
import type { GroundKind } from './ground';

interface Mark {
  kind: GroundKind;
  x: number;
  z: number;
  angle: number;
  a: number;
  b: number;
  t: number;
  life: number;
  color: number;
  alpha: number;
  power: number;
  y?: number;
  dir?: number;
  /** Grows from 0 to `a` when set. */
  grow?: boolean;
  follow?: boolean;
}

const STATUS_COLOR: Record<string, number> = { bleed: 0xe0404a, burn: 0xff8a3a, chill: 0x9fdcff, poison: 0xa6e04a, lightning: 0xc9a4ff };
/** What enemies spill when struck. */
const SPILL: Record<string, number> = {
  crab: 0xe2a67c, sailor: 0x7fd0c4, harpooner: 0x7fd0c4, bosun: 0x7fd0c4, captain: 0x6fe0d0, wrecker: 0xff7a3c, huntress: 0xc8ff8a,
  wolf: 0x9a2f33, archer: 0xa5c04a, thornling: 0xa5c04a, brute: 0xa5c04a, mother: 0xc0d85a,
  shade: 0x8a78e0, lancer: 0x8a78e0, wisp: 0xc9b4ff, sentinel: 0xffb46a, keeper: 0xffc46a,
  rimecrab: 0xbfe8fa, whaleman: 0xbfe8fa, icehound: 0xbfe8fa, wight: 0xbfe8fa, yrsa: 0xc9f0ff,
  acolyte: 0xc7a0ff, choirguard: 0xc7a0ff, templar: 0xe0c070, jelly: 0x8ff4ff, ilvane: 0xd9b8ff, dummy: 0xd9bd7c,
};

/** Turns sim events into particles, light, camera movement and numbers. */
export class Effects {
  private marks: Mark[] = [];
  private bolts: { pts: { x: number; z: number }[]; t: number }[] = [];
  private spray = 0;
  private foot = 1;

  constructor(private readonly v: GameView) {}

  clear(): void {
    this.marks = [];
    this.bolts = [];
  }

  private mark(m: Partial<Mark> & Pick<Mark, 'kind' | 'x' | 'z' | 'a' | 'life' | 'color'>): void {
    if (this.marks.length > 130) this.marks.shift();
    this.marks.push({ angle: 0, b: 0.5, t: 0, alpha: 1, power: 1, ...m });
  }

  react(e: GameEvent, w: World): void {
    const { particles: ps, labels, rig, lights } = this.v;
    switch (e.e) {
      case 'swing': {
        if (e.who !== w.player.id) break;
        const p = w.player;
        const s = p.attack?.def.shape;
        const col = this.slashColor(w);
        if (p.state === 'skill') this.mark({ kind: 'slash', x: p.x, z: p.z, angle: Math.random() * 6.28, a: 2.9, b: 3, life: 0.24, color: col, alpha: 0.6, power: 1.05, y: 0.9, dir: 1, follow: true });
        else if (s?.t === 'arc') this.mark({ kind: 'slash', x: p.x, z: p.z, angle: p.facing, a: s.range + 0.15, b: (s.angle * Math.PI) / 360 + 0.25, life: 0.2, t: 0.06, color: col, alpha: e.heavy ? 0.85 : 0.55, power: e.heavy ? 1.15 : 0.95, y: 0.95, dir: /L$|counter/.test(e.anim) ? -1 : 1, follow: true });
        else if (s?.t === 'circle' && !s.ahead) this.mark({ kind: 'slash', x: p.x, z: p.z, angle: p.facing + Math.PI, a: s.r + 0.1, b: 3.1, life: 0.3, t: 0.05, color: col, alpha: 0.75, power: 1.1, y: 0.9, dir: 1, follow: true });
        else if (s?.t === 'line') ps.emit(9, { x: p.x + Math.sin(p.facing) * 1.6, y: 1, z: p.z + Math.cos(p.facing) * 1.6, jitter: 0.25, dir: [Math.sin(p.facing), 0, Math.cos(p.facing)], spread: 0.06, speed: [9, 17], life: [0.1, 0.2], size: [0.03, 0.05], stretch: 0.5, color: col, power: 2, additive: true });
        break;
      }
      case 'hit': {
        const spill = e.element === 'tide' ? 0x8ff0e6 : e.element === 'fire' ? 0xff9a4a : (SPILL[typeOf(w, e.id)] ?? 0xffffff);
        const big = e.heavy || e.crit;
        ps.emit(big ? 16 : 9, { x: e.x, y: 1, z: e.z, dir: [e.dx, 0.35, e.dz], spread: 0.55, speed: [4, big ? 13 : 9], life: [0.16, 0.36], size: [0.03, 0.06], stretch: 0.16, gravity: 9, color: 0xfff0cf, color2: 0xffb35a, power: 2.4, additive: true });
        ps.emit(big ? 13 : 7, { x: e.x, y: 0.95, z: e.z, dir: [e.dx, 0.8, e.dz], spread: 0.6, speed: [2, 6], life: [0.35, 0.7], size: [0.05, 0.11], gravity: 13, color: spill, shape: 1 });
        ps.emit(1, { x: e.x, y: 1, z: e.z, speed: [0, 0], life: [0.12, 0.12], size: [big ? 1.1 : 0.75, big ? 1.3 : 0.9], grow: 1.5, color: 0xfff2d8, power: 1.7, additive: true, shape: 3, jitter: 0 });
        // A streak through the wound, a puff behind it, and a stain that stays for a while.
        ps.emit(big ? 3 : 2, { x: e.x, y: 1.05, z: e.z, jitter: 0.12, dir: [e.dx, 0.05, e.dz], spread: 0.18, speed: [7, 11], life: [0.09, 0.15], size: [0.06, 0.1], stretch: 0.9, grow: 0.1, drag: 6, color: 0xfff6e2, power: 2.4, additive: true });
        ps.emit(big ? 4 : 2, { x: e.x + e.dx * 0.3, y: 0.95, z: e.z + e.dz * 0.3, jitter: 0.15, dir: [e.dx, 0.4, e.dz], spread: 0.5, speed: [0.8, 2.4], life: [0.3, 0.6], size: [0.18, 0.34], grow: 2, drag: 4, color: spill, alpha: 0.42, shape: 2 });
        if (big || Math.random() < 0.45) this.stain(e.x + e.dx * (0.5 + Math.random() * 0.7), e.z + e.dz * (0.5 + Math.random() * 0.7), big ? 0.75 : 0.5, spill);
        if (e.element === 'fire') ps.emit(5, { x: e.x, y: 0.9, z: e.z, jitter: 0.3, dir: [0, 1, 0], spread: 0.4, speed: [0.8, 2], life: [0.3, 0.55], size: [0.2, 0.36], grow: 0.4, color: 0xffa040, color2: 0xff5a1a, power: 2, additive: true, shape: 4 });
        rig.shake(e.shake);
        rig.kick(e.dx, e.dz, big ? 0.22 : 0.09);
        if (big) lights.flash(e.x, 1.4, e.z, 0xffd9a0, 6, 0.06);
        labels.add(String(e.dmg), e.x, 1.7, e.z, { color: e.counter ? 0xffd24a : e.crit ? 0xffa43a : 0xffffff, size: e.counter ? 0.82 : e.crit ? 0.68 : 0.46, power: e.crit ? 1.5 : 1 });
        break;
      }
      case 'dot':
        if (e.id !== w.player.id) labels.add(String(e.dmg), e.x, 1.5, e.z, { color: STATUS_COLOR[e.status] ?? 0xffffff, size: 0.34, life: 0.65, rise: 1.7 });
        ps.emit(3, { x: e.x, y: 1, z: e.z, jitter: 0.3, speed: [0.6, 1.8], life: [0.3, 0.6], size: [0.05, 0.1], color: STATUS_COLOR[e.status] ?? 0xffffff, power: 1.5, additive: e.status !== 'bleed', gravity: e.status === 'bleed' ? 9 : -1.5 });
        break;
      case 'shieldHit':
        this.sparks(e.x, e.z, e.dx, e.dz, 14, 0xbfe0ff);
        rig.shake(0.12);
        break;
      case 'shieldBreak':
        ps.emit(22, { x: e.x, y: 1.1, z: e.z, speed: [3, 9], life: [0.5, 1], size: [0.08, 0.17], gravity: 14, color: 0x8a7a62, color2: 0x5a6470, shape: 1 });
        this.mark({ kind: 'ring', x: e.x, z: e.z, a: 2.6, b: 0.5, life: 0.35, color: 0xbfe0ff, power: 2, grow: true });
        labels.add('SHIELD BROKEN', e.x, 2.3, e.z, { color: 0xbfe0ff, size: 0.42, life: 1.1, drift: 0 });
        rig.shake(0.5);
        break;
      case 'poiseBreak':
        ps.emit(8, { x: e.x, y: 1.9, z: e.z, jitter: 0.3, speed: [0.6, 1.6], life: [0.5, 0.9], size: [0.08, 0.13], color: 0xffe08a, power: 2, additive: true, shape: 3 });
        if (e.boss) {
          labels.add('STAGGERED', e.x, 3, e.z, { color: 0xffe08a, size: 0.7, life: 1.4, drift: 0 });
          this.mark({ kind: 'ring', x: e.x, z: e.z, a: 4, b: 0.8, life: 0.5, color: 0xffe08a, power: 2, grow: true });
          rig.shake(0.55);
        }
        break;
      case 'freeze':
        ps.emit(18, { x: e.x, y: 1, z: e.z, jitter: 0.4, speed: [1, 4], life: [0.4, 0.9], size: [0.06, 0.13], gravity: 6, color: 0xcdf2ff, power: 1.4, shape: 1 });
        this.mark({ kind: 'crack', x: e.x, z: e.z, a: 1.6, life: 1.4, color: 0xaee6ff, alpha: 0.8 });
        break;
      case 'chain':
        this.bolts.push({ pts: e.points, t: 0 });
        for (const p of e.points.slice(1)) ps.emit(8, { x: p.x, y: 1.1, z: p.z, speed: [3, 8], life: [0.1, 0.25], size: [0.03, 0.06], stretch: 0.2, color: 0xd9c0ff, power: 3, additive: true });
        lights.flash(e.points[1]?.x ?? 0, 2, e.points[1]?.z ?? 0, 0xc9a4ff, 26);
        break;
      case 'bolt':
        for (let i = 0; i < 9; i++) ps.emit(2, { x: e.x + Math.sin(i * 2.4) * 0.22, y: 0.3 + i * 0.75, z: e.z + Math.cos(i * 1.9) * 0.22, dir: [0, -1, 0], spread: 0.15, speed: [5, 9], life: [0.08, 0.2], size: [0.06, 0.12], stretch: 0.35, color: 0xd9e6ff, power: 3.4, additive: true });
        ps.emit(12, { x: e.x, y: 0.5, z: e.z, speed: [3, 9], life: [0.12, 0.3], size: [0.03, 0.07], stretch: 0.2, color: 0xbcd4ff, power: 3, additive: true });
        this.mark({ kind: 'ring', x: e.x, z: e.z, a: 1.3, b: 0.4, life: 0.25, color: 0xbcd4ff, power: 2, grow: true });
        lights.flash(e.x, 2.4, e.z, 0xbcd4ff, 30);
        break;
      case 'kill': {
        const c = SPILL[e.type] ?? 0xffffff;
        ps.emit(e.boss ? 60 : 16, { x: e.x, y: 0.9, z: e.z, jitter: 0.4, dir: [0, 1, 0], spread: 1, speed: [2, e.boss ? 11 : 6], life: [0.4, 1], size: [0.06, 0.14], gravity: 10, color: c, shape: 1 });
        ps.emit(e.boss ? 40 : 7, { x: e.x, y: 0.7, z: e.z, jitter: 0.5, dir: [0, 1, 0], spread: 0.5, speed: [0.5, 2], life: [0.8, 1.7], size: [0.25, 0.5], grow: 2, color: c, alpha: 0.25, shape: 2 });
        this.stain(e.x, e.z, e.boss ? 3 : 1.1, c);
        // What was holding them up lets go and rises.
        for (let i = 0; i < (e.boss ? 26 : 5); i++) ps.emit(1, { x: e.x, y: 0.3 + Math.random() * 0.9, z: e.z, jitter: e.boss ? 1.1 : 0.4, dir: [0, 1, 0], spread: 0.22, speed: [0.5, 1.5], life: [1.1, 2.4], size: [0.06, 0.13], grow: 0.3, gravity: -0.8, drag: 0.6, color: 0xdff6ff, color2: c, power: 2.3, additive: true });
        lights.flash(e.x, 1.2, e.z, c, e.boss ? 60 : 8, e.boss ? 0.5 : 0.1);
        if (e.boss) {
          this.v.post.fx.white = 0.6;
          rig.shake(1);
          this.mark({ kind: 'ring', x: e.x, z: e.z, a: 12, b: 1.4, life: 1, color: c, power: 2.4, grow: true });
        }
        break;
      }
      case 'alert':
        labels.add('!', e.x, 2.2, e.z, { color: 0xffc04a, size: 0.8, life: 0.6, rise: 0.8, drift: 0 });
        break;
      case 'windup': {
        if (e.danger) ps.emit(1, { x: e.x, y: 2, z: e.z, speed: [0, 0], life: [0.35, 0.35], size: [1.1, 1.1], grow: 0.2, color: 0xff4a3a, power: 2.6, additive: true, shape: 3, jitter: 0 });
        else ps.emit(1, { x: e.x, y: 1.9, z: e.z, speed: [0, 0], life: [0.25, 0.25], size: [0.65, 0.65], grow: 0.2, color: 0xffd27a, power: 2, additive: true, shape: 3, jitter: 0 });
        break;
      }
      case 'enemyStrike':
        if (e.shake > 0) {
          rig.shake(e.shake);
          this.dust(e.x, e.z, 10, 1);
          if (e.shake > 0.3) this.mark({ kind: 'crack', x: e.x, z: e.z, a: 2.4, life: 1.6, color: 0x1a1614, alpha: 0.7 });
        }
        break;
      case 'land':
        if (e.kind !== 'leap') ps.emit(6, { x: e.x, y: 1, z: e.z, speed: [1.5, 5], life: [0.15, 0.35], size: [0.04, 0.09], color: e.color, power: 2, additive: true });
        else this.dust(e.x, e.z, 8, 0.8);
        break;
      case 'hazard':
        this.hazardBurst(e.look, e.x, e.z, e.r, e.shake);
        break;
      case 'playerHit':
        ps.emit(14, { x: e.x, y: 1.1, z: e.z, dir: [e.dx, 0.6, e.dz], spread: 0.6, speed: [2, 7], life: [0.3, 0.6], size: [0.04, 0.09], gravity: 11, color: 0xb3262b, shape: 1 });
        rig.shake(e.heavy ? 0.6 : 0.38);
        rig.kick(e.dx, e.dz, 0.3);
        this.v.post.fx.hurt = e.heavy ? 1 : 0.7;
        this.v.flashHero(0.75);
        this.stain(e.x + e.dx * 0.6, e.z + e.dz * 0.6, e.heavy ? 0.7 : 0.45, 0xa32026);
        if (e.dmg > 0) labels.add(String(e.dmg), e.x, 2.1, e.z, { color: 0xff5a4a, size: 0.5 });
        break;
      case 'block':
        this.sparks(e.x, e.z, e.dx, e.dz, 12, 0xffe0a0);
        rig.shake(0.2);
        break;
      case 'guardBreak':
        this.sparks(e.x, e.z, 0, 0, 26, 0xff8a5a);
        labels.add('GUARD BROKEN', e.x, 2.4, e.z, { color: 0xff6a4a, size: 0.5, life: 1.1, drift: 0 });
        rig.shake(0.6);
        break;
      case 'parry':
        ps.emit(28, { x: e.x, y: 1.2, z: e.z, speed: [6, 16], life: [0.18, 0.42], size: [0.03, 0.065], stretch: 0.14, gravity: 6, color: 0xfff4cf, color2: 0xffbf4a, power: 3.2, additive: true });
        ps.emit(1, { x: e.x, y: 1.2, z: e.z, speed: [0, 0], life: [0.24, 0.24], size: [2.6, 2.6], grow: 0.4, color: 0xfff0c0, power: 3, additive: true, shape: 3, jitter: 0 });
        this.mark({ kind: 'ring', x: e.x, z: e.z, a: 2.3, b: 0.45, life: 0.3, color: 0xffe6a0, power: 2.6, grow: true });
        lights.flash(e.x, 1.6, e.z, 0xffe0a0, 40, 0.12);
        labels.add('PARRY', w.player.x, 2.5, w.player.z, { color: 0xffe08a, size: 0.62, life: 0.9, drift: 0, power: 1.4 });
        rig.shake(0.4);
        break;
      case 'dodge':
        this.dust(e.x, e.z, 6, 0.6);
        break;
      case 'perfectDodge':
        ps.emit(16, { x: e.x, y: 0.9, z: e.z, jitter: 0.4, speed: [1, 4], life: [0.3, 0.6], size: [0.05, 0.1], color: 0x8ff0e6, power: 2.2, additive: true });
        labels.add('PERFECT', e.x, 2.3, e.z, { color: 0x8ff0e6, size: 0.45, life: 0.8, drift: 0 });
        break;
      case 'charge': {
        const p = w.player;
        if (e.full) {
          ps.emit(1, { x: p.x, y: 2.4, z: p.z, speed: [0, 0], life: [0.3, 0.3], size: [1.9, 1.9], grow: 0.3, color: 0xfff0c0, power: 3, additive: true, shape: 3, jitter: 0 });
          lights.flash(p.x, 2.4, p.z, 0xffe6b0, 18, 0.1);
        }
        break;
      }
      case 'slam':
        this.dust(e.x, e.z, e.full ? 26 : 14, e.full ? 1.6 : 1);
        ps.emit(e.full ? 18 : 9, { x: e.x, y: 0.1, z: e.z, jitter: e.r * 0.3, dir: [0, 1, 0], spread: 0.7, speed: [3, e.full ? 10 : 7], life: [0.4, 0.8], size: [0.06, 0.15], gravity: 16, color: 0x8a8070, shape: 1 });
        this.mark({ kind: 'crack', x: e.x, z: e.z, a: e.r * 0.95, life: 2.2, color: 0x181410, alpha: 0.85, angle: Math.random() * 6 });
        this.mark({ kind: 'ring', x: e.x, z: e.z, a: e.r * 1.25, b: 0.7, life: 0.35, color: e.full ? 0xffe0a0 : 0xd8d0c0, power: e.full ? 2.4 : 1.3, grow: true });
        rig.shake(e.full ? 0.75 : 0.35);
        if (e.full) lights.flash(e.x, 1, e.z, 0xffd9a0, 30, 0.1);
        break;
      case 'step': {
        const { theme } = this.v;
        const edge = w.level.def.kind === 'dungeon' ? 9 : w.level.base.sample(e.x, e.z);
        this.foot = -this.foot;
        const f = w.player.facing;
        const sx = e.x + Math.cos(f) * 0.13 * this.foot;
        const sz = e.z - Math.sin(f) * 0.13 * this.foot;
        if (theme.water && edge < 1.3) {
          ps.emit(7, { x: sx, y: 0.05, z: sz, jitter: 0.1, dir: [0, 1, 0], spread: 0.7, speed: [1.2, 3], life: [0.25, 0.45], size: [0.03, 0.06], gravity: 11, color: 0xe6fbf6, color2: theme.water.shallow, power: 1.2 });
          this.mark({ kind: 'ring', x: sx, z: sz, a: 0.65, b: 0.1, life: 0.5, color: theme.water.foam, alpha: 0.6, grow: true });
        } else if (theme.ground.pattern === 'sand' || theme.ground.pattern === 'soil') this.mark({ kind: 'print', x: sx, z: sz, angle: f, a: 0.26, life: 9, color: theme.ground.edge, alpha: 0.8, power: 0.4 });
        if (Math.random() < 0.7) ps.emit(2, { x: e.x, y: 0.05, z: e.z, jitter: 0.12, dir: [0, 1, 0], spread: 1.1, speed: [0.2, 0.7], life: [0.3, 0.6], size: [0.08, 0.16], grow: 1.9, color: theme.ground.edge, alpha: 0.32, shape: 2 });
        break;
      }
      case 'skill':
        this.skill(e.id, e.x, e.z, e.facing);
        break;
      case 'heal':
        ps.emit(18, { x: e.x, y: 0.4, z: e.z, jitter: 0.5, dir: [0, 1, 0], spread: 0.12, speed: [0.8, 2.2], life: [0.6, 1.2], size: [0.05, 0.1], color: 0x8ff0a0, power: 1.9, additive: true });
        labels.add(`+${e.n}`, e.x, 2.2, e.z, { color: 0x8ff0a0, size: 0.5, drift: 0.4 });
        break;
      case 'secondWind':
        labels.add('SECOND WIND', e.x, 2.6, e.z, { color: 0xffe08a, size: 0.7, life: 1.5, drift: 0, power: 1.4 });
        this.mark({ kind: 'ring', x: e.x, z: e.z, a: 6, b: 1, life: 0.7, color: 0xffe08a, power: 2.4, grow: true });
        this.v.post.fx.white = 0.35;
        break;
      case 'goldRecovered':
        ps.emit(30, { x: e.x, y: 0.4, z: e.z, dir: [0, 1, 0], spread: 0.6, speed: [2, 6], life: [0.5, 1], size: [0.06, 0.12], gravity: 8, color: 0xffd35a, power: 2, additive: true });
        break;
      case 'gold':
      case 'loot': {
        const c = e.e === 'gold' ? 0xffd35a : LOOT_COLOR(e.loot);
        ps.emit(5, { x: e.x, y: 0.8, z: e.z, speed: [0.8, 2.2], life: [0.25, 0.5], size: [0.04, 0.08], color: c, power: 2, additive: true, shape: 3 });
        break;
      }
      case 'levelUp': {
        const p = w.player;
        ps.emit(50, { x: p.x, y: 0.2, z: p.z, jitter: 0.7, dir: [0, 1, 0], spread: 0.08, speed: [2, 6.5], life: [0.7, 1.4], size: [0.05, 0.11], color: 0xffe08a, power: 2.6, additive: true });
        this.mark({ kind: 'rune', x: p.x, z: p.z, a: 2.6, life: 1.6, color: 0xffd070, power: 1.2, follow: true });
        this.mark({ kind: 'ring', x: p.x, z: p.z, a: 5, b: 0.7, life: 0.7, color: 0xffd070, power: 1.2, grow: true });
        labels.add('LEVEL UP', p.x, 2.8, p.z, { color: 0xffe08a, size: 0.8, life: 1.6, drift: 0, power: 1.5 });
        // A column of light.
        ps.emit(9, { x: p.x, y: 0.6, z: p.z, jitter: 0.5, dir: [0, 1, 0], spread: 0.01, speed: [5, 9], life: [0.45, 0.9], size: [0.03, 0.07], stretch: 1.6, drag: 0.5, color: 0xfff0c0, color2: 0xffc85a, power: 1.3, additive: true });
        lights.flash(p.x, 2.4, p.z, 0xffe08a, 16, 0.4);
        break;
      }
      case 'chest':
        ps.emit(e.big ? 34 : 18, { x: e.x, y: 0.6, z: e.z, jitter: 0.3, dir: [0, 1, 0], spread: 0.4, speed: [1.5, 4.5], life: [0.5, 1.1], size: [0.05, 0.1], gravity: 4, color: 0xffdf8a, power: 2.2, additive: true });
        lights.flash(e.x, 1.2, e.z, 0xffdf8a, 20, 0.25);
        break;
      case 'door':
        this.dust(e.x, e.z, 12, 1);
        if (!e.open) rig.shake(0.18);
        break;
      case 'lamp':
        ps.emit(e.first ? 46 : 20, { x: e.x, y: 1.6, z: e.z, jitter: 0.2, speed: [1, 4.5], life: [0.6, 1.4], size: [0.05, 0.1], color: 0xffcf8a, power: 2.6, additive: true, gravity: -0.6 });
        if (e.first) {
          this.mark({ kind: 'ring', x: e.x, z: e.z, a: 9, b: 1.2, life: 1.1, color: 0xffcf8a, power: 2, grow: true });
          lights.flash(e.x, 2, e.z, 0xffcf8a, 50, 0.4);
        }
        break;
      case 'puzzle': {
        const c = e.kind === 'wrong' ? 0xff5a4a : e.kind === 'solved' ? 0xffe08a : 0xbfe6ff;
        ps.emit(e.kind === 'solved' ? 36 : 12, { x: e.x, y: 1.2, z: e.z, speed: [1, 4], life: [0.4, 0.9], size: [0.05, 0.1], color: c, power: 2.2, additive: true });
        this.mark({ kind: 'ring', x: e.x, z: e.z, a: e.kind === 'solved' ? 6 : 1.8, b: 0.5, life: e.kind === 'solved' ? 0.9 : 0.4, color: c, power: 2, grow: true });
        if (e.kind === 'wrong') rig.shake(0.25);
        break;
      }
      case 'bossPhase':
        rig.shake(0.9);
        this.mark({ kind: 'ring', x: at(w, e.id).x, z: at(w, e.id).z, a: 10, b: 1.4, life: 0.8, color: SPILL[e.type] ?? 0xffffff, power: 2.4, grow: true });
        break;
      case 'summon':
        this.mark({ kind: 'rune', x: e.x, z: e.z, a: 1.3, life: 0.9, color: 0xc0a0ff, power: 1.4 });
        ps.emit(14, { x: e.x, y: 0.2, z: e.z, jitter: 0.5, dir: [0, 1, 0], spread: 0.3, speed: [1, 3.5], life: [0.4, 0.9], size: [0.1, 0.22], grow: 1.6, color: 0x6a708a, alpha: 0.5, shape: 2 });
        break;
      case 'shellBurst':
      case 'shock':
        this.mark({ kind: 'ring', x: e.x, z: e.z, a: e.r, b: 0.9, life: 0.4, color: e.e === 'shock' ? 0x9ff0ff : 0xffd277, power: 2.6, grow: true });
        ps.emit(22, { x: e.x, y: 1, z: e.z, speed: [4, 9], life: [0.25, 0.5], size: [0.05, 0.1], color: 0xffe6b0, power: 2.2, additive: true });
        rig.shake(0.35);
        break;
      case 'tonic':
        ps.emit(16, { x: w.player.x, y: 0.6, z: w.player.z, jitter: 0.4, dir: [0, 1, 0], spread: 0.3, speed: [1, 2.4], life: [0.5, 1], size: [0.05, 0.1], color: 0xffd0a0, power: 1.8, additive: true });
        break;
    }
  }

  private slashColor(w: World): number {
    const r = w.stats.runes[0];
    if (!r) return 0xcdeef5;
    return { fire: 0xff8a3a, frost: 0x9fdcff, poison: 0xb4e85a, lightning: 0xcfb0ff }[r.element];
  }

  /** A mark of blood, sap or shadow on the ground. */
  private stain(x: number, z: number, size: number, color: number): void {
    this.mark({ kind: 'splat', x, z, a: size, b: Math.random(), angle: Math.random() * 6.28, life: 9, color, alpha: 0.62, power: 0.42 });
  }

  private sparks(x: number, z: number, dx: number, dz: number, n: number, color: number): void {
    this.v.particles.emit(n, { x, y: 1.1, z, dir: [-dx, 0.4, -dz], spread: 0.8, speed: [4, 11], life: [0.15, 0.35], size: [0.025, 0.05], stretch: 0.15, gravity: 9, color, power: 2.6, additive: true });
  }

  private dust(x: number, z: number, n: number, size: number): void {
    this.v.particles.emit(n, { x, y: 0.12, z, jitter: 0.3 * size, dir: [0, 0.25, 0], spread: 1, speed: [1, 3.2 * size], life: [0.35, 0.8], size: [0.18 * size, 0.38 * size], grow: 2.1, drag: 3.5, color: this.v.theme.ground.alt, alpha: 0.34, shape: 2 });
  }

  private skill(id: string, x: number, z: number, facing: number): void {
    const { particles: ps, rig, lights } = this.v;
    if (id === 'waterDash') {
      ps.emit(34, { x, y: 0.7, z, jitter: 0.4, dir: [Math.sin(facing), 0.35, Math.cos(facing)], spread: 0.45, speed: [4, 14], life: [0.3, 0.7], size: [0.06, 0.16], gravity: 9, color: 0x8ff0e6, color2: 0x3fa8c0, power: 1.5 });
      this.mark({ kind: 'ring', x, z, a: 1.8, b: 0.5, life: 0.35, color: 0x8ff0e6, power: 1.8, grow: true });
    } else if (id === 'timeSlow') {
      this.mark({ kind: 'ring', x, z, a: 16, b: 2, life: 0.9, color: 0x7fe6f0, power: 1.8, grow: true });
      this.mark({ kind: 'rune', x, z, a: 3, life: 1.4, color: 0x7fe6f0, power: 1.6 });
      rig.shake(0.3);
    } else if (id === 'wardShell') {
      this.mark({ kind: 'ring', x, z, a: 2, b: 0.5, life: 0.4, color: 0xffd277, power: 2, grow: true });
      lights.flash(x, 1.5, z, 0xffd277, 24, 0.2);
    } else if (id === 'tempest') {
      this.mark({ kind: 'ring', x, z, a: 9, b: 0.8, life: 0.7, color: 0xa9c4ff, power: 1.8, grow: true });
      this.mark({ kind: 'rune', x, z, a: 2.4, life: 1.6, color: 0xa9c4ff, power: 1.6 });
    } else if (id === 'waveSlash') ps.emit(16, { x: x + Math.sin(facing), y: 0.8, z: z + Math.cos(facing), dir: [Math.sin(facing), 0.3, Math.cos(facing)], spread: 0.5, speed: [3, 9], life: [0.3, 0.6], size: [0.06, 0.13], gravity: 9, color: 0x9ff5ea, power: 1.5 });
  }

  private hazardBurst(look: string, x: number, z: number, r: number, shake: number): void {
    const { particles: ps, rig, lights } = this.v;
    const up = (n: number, color: number, color2: number, o: { add?: boolean; g?: number; s?: [number, number]; v?: [number, number]; shape?: 0 | 1 | 2 } = {}): void =>
      ps.emit(n, { x, y: 0.15, z, jitter: r * 0.55, dir: [0, 1, 0], spread: 0.35, speed: o.v ?? [3, 8], life: [0.35, 0.8], size: o.s ?? [0.08, 0.2], gravity: o.g ?? 12, color, color2, power: o.add ? 2.2 : 1, additive: o.add, shape: o.shape ?? 0 });
    if (shake) rig.shake(shake);
    switch (look) {
      case 'water':
        up(26, 0xbff5ee, 0x4fa8b0);
        ps.emit(6, { x, y: 0.3, z, jitter: r * 0.5, dir: [0, 1, 0], spread: 0.7, speed: [0.8, 2.2], life: [0.4, 0.8], size: [0.3, 0.55], grow: 2, color: 0xe4fbf8, alpha: 0.4, shape: 2 });
        this.mark({ kind: 'ring', x, z, a: r * 1.1, b: 0.5, life: 0.35, color: 0xa8f0e8, power: 1.6, grow: true });
        break;
      case 'ice':
        up(18, 0xdff6ff, 0x7fb8d8, { shape: 1, g: 16 });
        up(8, 0xe9faff, 0xa9e4ff, { add: true, g: 6, s: [0.04, 0.1] });
        this.mark({ kind: 'ring', x, z, a: r, b: 0.4, life: 0.35, color: 0xbfe8fa, power: 1.6, grow: true });
        break;
      case 'root':
        up(12, 0x6a5236, 0x4f6b3a, { shape: 1, g: 16 });
        ps.emit(5, { x, y: 0.2, z, jitter: r * 0.35, dir: [0, 1, 0], spread: 0.05, speed: [6, 9], life: [0.22, 0.32], size: [0.12, 0.2], stretch: 0.32, gravity: 24, color: 0x5a4630 });
        this.mark({ kind: 'crack', x, z, a: r, life: 1.4, color: 0x1c160e, alpha: 0.8, angle: x });
        break;
      case 'spore':
        up(20, 0xc3e06a, 0x7fa83a, { add: true, g: -0.5, v: [0.6, 2] });
        break;
      case 'shadow':
        up(20, 0xa58cff, 0x4b3a90, { add: true, g: 3 });
        ps.emit(8, { x, y: 0.3, z, jitter: r * 0.5, dir: [0, 1, 0], spread: 0.6, speed: [0.6, 1.8], life: [0.6, 1.2], size: [0.35, 0.65], grow: 1.8, color: 0x2a2150, alpha: 0.6, shape: 2 });
        this.mark({ kind: 'ring', x, z, a: r * 1.1, b: 0.5, life: 0.35, color: 0xa58cff, power: 1.8, grow: true });
        break;
      case 'light':
        up(24, 0xfff0c0, 0xffb84a, { add: true, g: 2, v: [4, 11] });
        this.mark({ kind: 'ring', x, z, a: r * 1.15, b: 0.6, life: 0.4, color: 0xffe0a0, power: 2.4, grow: true });
        this.mark({ kind: 'scorch', x, z, a: r * 0.8, angle: x, life: 4, color: 0x14100c, alpha: 0.6 });
        lights.flash(x, 1.5, z, 0xffdf9a, 26, 0.12);
        break;
      case 'fire':
        up(18, 0xffb04a, 0xff5a1e, { add: true, g: -1, v: [1, 3] });
        ps.emit(12, { x, y: 0.4, z, jitter: r * 0.5, dir: [0, 1, 0], spread: 0.3, speed: [1, 3], life: [0.35, 0.7], size: [0.3, 0.6], grow: 0.3, color: 0xffa040, color2: 0xff5a1a, power: 2, additive: true, shape: 4 });
        ps.emit(5, { x, y: 0.8, z, jitter: r * 0.4, dir: [0, 1, 0], spread: 0.4, speed: [0.8, 1.8], life: [0.9, 1.6], size: [0.35, 0.6], grow: 2.2, color: 0x2c2826, alpha: 0.4, shape: 2 });
        this.mark({ kind: 'scorch', x, z, a: r, angle: x, life: 6, color: 0x14100c, alpha: 0.75 });
        break;
      default:
        this.dust(x, z, 14, Math.min(2, r));
        this.mark({ kind: 'crack', x, z, a: r, life: 1.6, color: 0x18130f, alpha: 0.7, angle: x });
    }
  }

  waveSpray(x: number, z: number, angle: number, half: number, color: number): void {
    this.spray++;
    if (this.spray % 2) return;
    for (let i = 0; i < 3; i++) {
      const s = (Math.random() - 0.5) * 2 * half;
      this.v.particles.emit(1, { x: x + Math.cos(angle) * s, y: 0.2, z: z - Math.sin(angle) * s, dir: [Math.sin(angle) * 0.4, 1, Math.cos(angle) * 0.4], spread: 0.3, speed: [2, 5], life: [0.3, 0.6], size: [0.1, 0.24], gravity: 11, color, power: 1.4 });
    }
  }

  /** Continuous particles from burning, bleeding or enraged enemies. */
  enemyAura(e: Enemy, x: number, z: number, dt: number): void {
    if (e.state === 'dead') return;
    const ps = this.v.particles;
    const h = e.def.height;
    for (const id of ['burn', 'poison', 'chill', 'bleed'] as const) {
      const s = e.status[id];
      if (!s || Math.random() > dt * (4 + s.n * 3)) continue;
      if (id === 'burn') ps.emit(1, { x, y: h * 0.45, z, jitter: e.r * 0.6, dir: [0, 1, 0], spread: 0.2, speed: [0.6, 1.5], life: [0.3, 0.6], size: [0.2, 0.36], grow: 0.4, color: 0xffa040, color2: 0xff5a1a, power: 1.9, additive: true, shape: 4 });
      ps.emit(1, { x, y: h * 0.5, z, jitter: e.r * 0.7, dir: [0, id === 'bleed' ? -0.2 : 1, 0], spread: 0.4, speed: [0.4, 1.3], life: [0.3, 0.7], size: [0.06, 0.13], gravity: id === 'bleed' ? 8 : -0.6, color: STATUS_COLOR[id], power: id === 'bleed' ? 1 : 2, additive: id !== 'bleed' });
    }
    if (e.def.boss && e.phase > 0 && Math.random() < dt * 16) ps.emit(1, { x, y: h * 0.4, z, jitter: e.r, dir: [0, 1, 0], spread: 0.3, speed: [0.8, 2.4], life: [0.5, 1.1], size: [0.06, 0.15], color: SPILL[e.def.id] ?? 0xffffff, power: 2.2, additive: true });
  }

  update(dt: number, w: World): void {
    const g = this.v.ground;
    const hero = this.v.heroPosition();
    this.marks = this.marks.filter((m) => {
      m.t += dt;
      if (m.t >= m.life) return false;
      const f = m.t / m.life;
      const x = m.follow ? hero.x : m.x;
      const z = m.follow ? hero.z : m.z;
      const a = m.grow ? m.a * (1 - Math.pow(1 - f, 2.4)) : m.a;
      const fade = m.kind === 'slash' ? 1 - Math.pow(f, 3) : m.kind === 'splat' || m.kind === 'scorch' || m.kind === 'print' ? Math.min(1, (1 - f) * 2.5) : m.kind === 'crack' ? Math.min(1, (1 - f) * 2.2) : 1 - f * f;
      g.draw(m.kind, x, z, m.angle, a, m.b, f, m.color, m.alpha * fade, { power: m.power, y: m.y, dir: m.dir });
      return true;
    });
    this.bolts = this.bolts.filter((b) => {
      b.t += dt;
      if (b.t > 0.18) return false;
      for (let i = 0; i + 1 < b.pts.length; i++) {
        let px = b.pts[i].x;
        let pz = b.pts[i].z;
        const q = b.pts[i + 1];
        const n = 5;
        for (let k = 1; k <= n; k++) {
          const j = k === n ? 0 : 0.55;
          const nx = b.pts[i].x + ((q.x - b.pts[i].x) * k) / n + (Math.random() - 0.5) * j;
          const nz = b.pts[i].z + ((q.z - b.pts[i].z) * k) / n + (Math.random() - 0.5) * j;
          g.draw('beam', px, pz, angleTo(px, pz, nx, nz), Math.hypot(nx - px, nz - pz) + 0.05, 0.14, 1, 0xd9c0ff, 1 - b.t / 0.18, { y: 1.1, power: 3 });
          px = nx;
          pz = nz;
        }
      }
      return true;
    });
    if (w.player.chain >= 5 && w.stats.comboStack > 0 && Math.random() < dt * 14) this.v.particles.emit(1, { x: hero.x, y: 1, z: hero.z, jitter: 0.4, dir: [0, 1, 0], speed: [0.5, 1.5], life: [0.3, 0.6], size: [0.04, 0.08], color: 0xff8a4a, power: 2, additive: true });
  }
}

const at = (w: World, id: number): { x: number; z: number } => w.enemies.find((e) => e.id === id) ?? w.player;
const typeOf = (w: World, id: number): string => w.enemies.find((e) => e.id === id)?.def.id ?? '';
export const materialColor = (id: string): string => MATERIALS[id]?.color ?? '#ffffff';
