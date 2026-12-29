import type * as THREE from 'three';
import { clamp01, ease } from '../../core/math';
import type { ActorModel, ActorState } from './provider';
import { Rig, RigBuilder, rigTemplate, type RigTemplate } from './rig';

type Angles = [number, number, number];

/** Shared plumbing for creatures: smoothed joint angles and a clock. */
export abstract class Creature implements ActorModel {
  readonly root: THREE.Object3D;
  readonly uniforms;
  protected readonly rig: Rig;
  protected clock = Math.random() * 10;
  protected cycle = Math.random() * 6;
  private readonly cur = new Map<string, Angles>();
  private readonly offs = new Map<string, Angles>();
  protected rate = 16;
  /** How far a hit knocks the whole body over; 0 for models that handle it themselves. */
  protected flinch = 0.3;

  constructor(
    key: string,
    make: (b: RigBuilder) => void,
    readonly height: number,
    scale = 1,
  ) {
    const template: RigTemplate = rigTemplate(key, () => {
      const b = new RigBuilder();
      make(b);
      return b.finish();
    });
    this.rig = new Rig(template);
    this.rig.mesh.scale.setScalar(scale);
    this.root = this.rig.root;
    this.uniforms = this.rig.uniforms;
  }

  protected turn(joint: string, x: number, y: number, z: number, dt: number, rate = this.rate): void {
    let c = this.cur.get(joint);
    if (!c) this.cur.set(joint, (c = [0, 0, 0]));
    const k = 1 - Math.exp(-rate * dt);
    c[0] += (x - c[0]) * k;
    c[1] += (y - c[1]) * k;
    c[2] += (z - c[2]) * k;
    this.rig.bones[joint].rotation.set(c[0], c[1], c[2]);
  }

  protected shift(joint: string, x: number, y: number, z: number, dt: number, rate = this.rate): void {
    let c = this.offs.get(joint);
    if (!c) this.offs.set(joint, (c = [0, 0, 0]));
    const k = 1 - Math.exp(-rate * dt);
    c[0] += (x - c[0]) * k;
    c[1] += (y - c[1]) * k;
    c[2] += (z - c[2]) * k;
    const r = this.rig.rest[joint];
    this.rig.bones[joint].position.set(r[0] + c[0], r[1] + c[1], r[2] + c[2]);
  }

  update(dt: number, s: ActorState): void {
    this.clock += dt;
    this.rig.mesh.position.y = s.lift;
    // Big bodies give less.
    const h = (s.clip === 'dead' ? 0 : s.hurt * s.hurt) * (this.flinch / Math.max(1, this.height));
    this.rig.mesh.rotation.set(-Math.cos(s.from) * h, 0, Math.sin(s.from) * h);
    this.rig.mesh.position.x = -Math.sin(s.from) * h * 0.5;
    this.rig.mesh.position.z = -Math.cos(s.from) * h * 0.5;
    if (s.clip !== 'frozen') this.pose(dt, s);
  }

  protected abstract pose(dt: number, s: ActorState): void;

  blade(_hand: 0 | 1, _base: THREE.Vector3, _tip: THREE.Vector3): boolean {
    return false;
  }

  dispose(): void {
    this.rig.dispose();
  }
}

/** 0 at rest, -1 fully wound up, 1 at full strike. */
export function drive(s: ActorState): number {
  if (s.clip !== 'attack') return 0;
  // One last pull back before the strike, a snap past the target, then a settle.
  if (s.phase === 'windup') return -ease.outCubic(s.t) - 0.18 * ease.inOut(clamp01((s.t - 0.6) / 0.4));
  if (s.phase === 'active') return -1.18 + 2.18 * ease.outBack(clamp01(s.t * 1.4));
  return 1 - ease.inOut(s.t) + 0.15 * Math.sin(Math.PI * clamp01(s.t * 2.2)) * (1 - s.t);
}

// ---------------------------------------------------------------- training post

export class Dummy extends Creature {
  constructor() {
    super('dummy', (b) => {
      b.joint('base', null, 0, 0, 0);
      b.cyl(0.36, 0.42, 0.14, 8, { color: 0x5e4a35, at: [0, 0.07, 0] });
      b.joint('body', 'base', 0, 0.12, 0);
      b.cyl(0.07, 0.08, 1.3, 6, { color: 0x6b5238, at: [0, 0.65, 0] });
      b.cyl(0.25, 0.21, 0.66, 8, { color: 0xb59a63, at: [0, 0.98, 0] });
      for (const y of [0.76, 1.18]) b.cyl(0.255, 0.255, 0.06, 8, { color: 0x7c3b31, at: [0, y, 0] });
      b.cyl(0.05, 0.05, 1.1, 5, { color: 0x6b5238, at: [0, 1.15, 0], rot: [0, 0, Math.PI / 2] });
      b.lump(0.2, 1, 0.05, 1, { color: 0xc3aa74, at: [0, 1.54, 0] });
      b.cone(0.3, 0.2, 8, { color: 0x6d7f6c, at: [0, 1.72, 0] });
    }, 1.9);
    this.flinch = 0;
  }
  private wobble = 0;
  private speed = 0;
  protected pose(dt: number, s: ActorState): void {
    if (s.hurt > 0.95) this.speed = -9;
    this.speed += (-this.wobble * 190 - this.speed * 5) * dt;
    this.wobble += this.speed * dt;
    this.rig.bones.body.rotation.x = this.wobble;
  }
}

// ---------------------------------------------------------------- crab

export class Crab extends Creature {
  constructor(big = false, ice = false) {
    super(ice ? 'crabIce' : big ? 'crabBig' : 'crab', (b) => {
      const shell = ice ? 0x7fa9bd : big ? 0x7c3f4e : 0xc4593c;
      const dark = ice ? 0x4a6c80 : big ? 0x54303f : 0x8f3f2e;
      const pale = ice ? 0xdcebf0 : big ? 0xb99a9a : 0xe2a67c;
      b.joint('body', null, 0, 0.42, 0);
      b.lump(0.56, 1, 0.05, 3, { color: shell, scale: [1.12, 0.52, 0.86], shade: 0.35 });
      b.lump(0.46, 1, 0.04, 5, { color: pale, at: [0, -0.1, 0.02], scale: [1.1, 0.4, 0.85] });
      for (let i = 0; i < 5; i++) b.cone(0.07, 0.17, 4, { color: dark, at: [(i - 2) * 0.2, 0.27 - Math.abs(i - 2) * 0.045, -0.1 - (i % 2) * 0.12], rot: [-0.3, 0, -(i - 2) * 0.2] });
      if (ice) for (let i = 0; i < 6; i++) b.oct(0.11 + (i % 3) * 0.04, { color: 0xbfe8fa, at: [Math.sin(i * 2.1) * 0.3, 0.34, -0.08 + Math.cos(i * 2.1) * 0.2], scale: [0.6, 2, 0.6], rot: [Math.cos(i * 2.1) * 0.4, 0, -Math.sin(i * 2.1) * 0.5], glow: 0.25 });
      for (const x of [-0.14, 0.14]) {
        b.cyl(0.025, 0.03, 0.2, 5, { color: dark, at: [x, 0.2, 0.36], rot: [0.3, 0, -x] });
        b.ico(0.06, 0, { color: 0x1c1512, at: [x * 1.15, 0.31, 0.39] });
        b.ico(0.022, 0, { color: 0xffffff, at: [x * 1.15 + 0.02, 0.335, 0.435], glow: 0.6 });
      }
      for (const [n, sd] of [['L', 1], ['R', -1]] as const) {
        const m = n === 'R' ? 1.25 : 1;
        b.joint(`arm${n}`, 'body', 0.46 * sd, 0.02, 0.24);
        b.box(0.15, 0.14, 0.36, { color: dark, at: [0.08 * sd, 0, 0.14], rot: [0, 0.5 * sd, 0] });
        b.joint(`claw${n}`, `arm${n}`, 0.16 * sd, 0.02, 0.32);
        b.lump(0.19 * m, 1, 0.05, 7, { color: shell, at: [0, 0.02, 0.08], scale: [0.8, 0.75, 1.1] });
        b.cone(0.09 * m, 0.34 * m, 4, { color: pale, at: [-0.06 * sd, 0, 0.32 * m], rot: [Math.PI / 2, 0, 0.12 * sd] });
        b.joint(`pinch${n}`, `claw${n}`, 0.07 * sd, 0.02, 0.18);
        b.cone(0.07 * m, 0.3 * m, 4, { color: pale, at: [0, 0, 0.14 * m], rot: [Math.PI / 2, 0, -0.18 * sd] });
        for (let i = 0; i < 3; i++) {
          b.joint(`leg${n}${i}`, 'body', 0.44 * sd, -0.06, 0.06 - i * 0.2);
          b.box(0.4, 0.07, 0.08, { color: dark, at: [0.18 * sd, 0.07, 0], rot: [0, 0, 0.45 * sd] });
          b.box(0.07, 0.42, 0.07, { color: dark, at: [0.36 * sd, -0.08, 0], rot: [0, 0, 0.22 * sd], taper: [1.3, 1.3] });
        }
      }
    }, big ? 1.8 : 0.9, big ? 2 : 1);
  }

  protected pose(dt: number, s: ActorState): void {
    const moving = s.clip === 'move' ? s.speed : 0;
    this.cycle += dt * (4 + moving * 4.5);
    const d = drive(s);
    const rush = s.anim === 'clawRush';
    const wind = Math.max(0, -d);
    const hit = Math.max(0, d);
    const dead = s.clip === 'dead' ? clamp01(s.time / 0.35) : 0;
    const stun = s.clip === 'stagger' ? 1 : 0;
    const bob = moving ? Math.sin(this.cycle * 2) * 0.03 : Math.sin(this.clock * 2) * 0.012;
    const rise = s.clip === 'spawn' ? -0.8 * (1 - clamp01(s.time / 0.6)) : 0;
    this.shift('body', 0, bob - wind * 0.1 - stun * 0.12 + dead * 0.18 + rise, hit * 0.12, dt, 20);
    const sway = moving ? Math.sin(this.cycle) * 0.09 : Math.sin(this.clock * 1.1) * 0.03;
    this.turn('body', -wind * 0.28 + hit * 0.22 - s.hurt * 0.3, sway * 0.8, dead * Math.PI * 0.95 + stun * Math.sin(this.clock * 12) * 0.08 + sway * (1 - dead), dt, dead ? 12 : 20);
    // Now and then an idle crab clacks its claws.
    const snap = s.clip === 'idle' ? Math.max(0, Math.sin(this.clock * 1.7)) ** 12 * Math.abs(Math.sin(this.clock * 16)) : 0;
    const twitch = dead * Math.max(0, 1 - (s.time - 0.35) / 1.2) * Math.sin(this.clock * 26) * 0.4;
    const both = rush ? 1 : 0;
    const open = wind * 0.95 + (s.clip === 'alert' ? 0.7 : 0) + 0.12 + 0.06 * Math.sin(this.clock * 3) + snap * 0.7;
    this.turn('armR', -wind * 1 + hit * 0.25, -0.15 + wind * -0.6 + hit * 0.85, 0, dt, 30);
    this.turn('armL', (-wind * 1 + hit * 0.25) * both - stun * 0.5, 0.15 + (wind * 0.6 - hit * 0.85) * both, 0, dt, 30);
    this.turn('clawR', 0, 0, 0, dt);
    this.turn('clawL', 0, 0, 0, dt);
    this.turn('pinchR', 0, -open * (1 - hit), 0, dt, 40);
    this.turn('pinchL', 0, (0.15 + open * both) * (1 - hit * both), 0, dt, 40);
    for (const [n, sd] of [['L', 1], ['R', -1]] as const) {
      for (let i = 0; i < 3; i++) {
        const ph = this.cycle + i * 2.1 + (sd > 0 ? 0 : Math.PI);
        const amp = moving ? 0.35 : 0;
        this.turn(`leg${n}${i}`, 0, Math.sin(ph) * amp + (1 - i) * -0.35 * sd + twitch * (i % 2 ? 1 : -1), (Math.max(0, Math.cos(ph)) * amp * 0.8 + dead * 1.1 + wind * -0.12) * sd, dt, 30);
      }
    }
  }
}

