import { clamp01, ease } from '../../core/math';
import { Creature, drive } from './creatures';
import type { ActorState } from './provider';

const BARK = 0x5a4632;
const BARK_DARK = 0x3d2f22;
const MOSS = 0x5f7a3a;
const SAP = 0xc6f05a;
const BLOOM = 0xc93d62;

const SIDES = [['L', 1], ['R', -1]] as const;

// ---------------------------------------------------------------- wolf

export class Wolf extends Creature {
  constructor(id = 'wolf', { fur, dark, pale, eye } = { fur: 0x5c6474, dark: 0x3c4250, pale: 0x9aa3ab, eye: 0xffc24a }) {
    super(id, (b) => {
      b.joint('body', null, 0, 0.74, 0);
      b.box(0.38, 0.4, 0.72, { color: fur, at: [0, 0, -0.18], taper: [0.86, 1], shade: 0.3 });
      b.box(0.3, 0.16, 0.6, { color: pale, at: [0, -0.18, -0.12] });
      for (let i = 0; i < 4; i++) b.cone(0.1, 0.26, 4, { color: dark, at: [0, 0.22, 0.12 - i * 0.2], rot: [-0.95, 0, 0] });
      b.joint('chest', 'body', 0, 0.05, 0.24);
      b.lump(0.32, 1, 0.07, 4, { color: fur, scale: [0.86, 0.95, 1], shade: 0.3 });
      for (let i = 0; i < 5; i++) b.cone(0.11, 0.34, 4, { color: i % 2 ? dark : fur, at: [Math.sin((i - 2) * 0.62) * 0.22, 0.16 + Math.cos((i - 2) * 0.62) * 0.1, 0.02], rot: [-1.1, 0, -(i - 2) * 0.45] });
      b.joint('head', 'chest', 0, 0.2, 0.3);
      b.box(0.27, 0.25, 0.3, { color: fur, at: [0, 0.04, 0.06], taper: [0.86, 0.9], shade: 0.2 });
      b.box(0.15, 0.13, 0.28, { color: pale, at: [0, 0.0, 0.32], taper: [0.9, 1] });
      b.box(0.07, 0.05, 0.05, { color: 0x1a1a1e, at: [0, 0.055, 0.47] });
      for (const x of [-1, 1]) {
        b.cone(0.07, 0.22, 4, { color: dark, at: [0.095 * x, 0.25, 0], rot: [-0.25, 0, -0.18 * x] });
        b.box(0.05, 0.03, 0.02, { color: eye, glow: 2.4, at: [0.085 * x, 0.085, 0.213], rot: [0, 0, 0.35 * x], jitter: 0, shade: 0 });
        b.cone(0.016, 0.07, 3, { color: 0xf0ead8, at: [0.05 * x, -0.075, 0.42], rot: [Math.PI, 0, 0] });
      }
      b.joint('jaw', 'head', 0, -0.05, 0.16);
      b.box(0.12, 0.05, 0.27, { color: dark, at: [0, -0.02, 0.13] });
      for (const x of [-1, 1]) b.cone(0.014, 0.06, 3, { color: 0xf0ead8, at: [0.04 * x, 0.03, 0.22] });
      b.joint('tail', 'body', 0, 0.1, -0.52);
      b.box(0.13, 0.14, 0.4, { color: fur, at: [0, 0, -0.18], taper: [1.1, 1.1] });
      b.box(0.1, 0.1, 0.2, { color: pale, at: [0, 0, -0.45] });
      for (const [n, sd] of SIDES) {
        for (const [k, parent, z] of [['F', 'chest', 0.02], ['B', 'body', -0.42]] as const) {
          b.joint(`leg${k}${n}`, parent, 0.17 * sd, k === 'F' ? -0.12 : -0.06, z);
          b.limb(0.14, 0.36, k === 'B' ? 0.22 : 0.16, { color: fur, at: [0, 0.04, 0] });
          b.joint(`paw${k}${n}`, `leg${k}${n}`, 0, -0.33, k === 'B' ? -0.03 : 0);
          b.limb(0.085, 0.3, 0.09, { color: dark });
          b.box(0.11, 0.06, 0.17, { color: dark, at: [0, -0.29, 0.03] });
        }
      }
    }, 1.15);
  }

  protected pose(dt: number, s: ActorState): void {
    const moving = s.clip === 'move' ? s.speed : 0;
    this.cycle += dt * (3 + moving * 2.6);
    const d = drive(s);
    const wind = Math.max(0, -d);
    const hit = Math.max(0, d);
    const leap = s.anim === 'pounce' && s.clip === 'attack';
    const air = leap && s.phase === 'active' ? 1 : 0;
    const dead = s.clip === 'dead' ? ease.outCubic(clamp01(s.time / 0.4)) : 0;
    const stun = s.clip === 'stagger' ? 1 : 0;
    const gallop = clamp01((moving - 2.5) / 2);
    const c = Math.sin(this.cycle);
    const rise = s.clip === 'spawn' ? -1.1 * (1 - clamp01(s.time / 0.6)) : 0;
    this.shift('body', 0, Math.abs(c) * 0.07 * gallop - wind * 0.17 - dead * 0.42 - stun * 0.1 + rise, wind * -0.14, dt, 22);
    this.turn('body', c * 0.12 * gallop + wind * 0.12 - air * 0.35 + (leap ? hit * 0.2 : 0), 0, dead * 1.45 + stun * Math.sin(this.clock * 11) * 0.06, dt, 20);
    const calm = s.clip === 'idle' ? 1 : 0;
    const sniff = calm * Math.max(0, Math.sin(this.clock * 0.55)) ** 4;
    const look = calm * Math.sin(this.clock * 0.7) * Math.sin(this.clock * 0.23) * 0.6;
    this.turn('chest', -wind * 0.1 - c * 0.2 * gallop + calm * Math.sin(this.clock * 2.2) * 0.035, look * 0.25, 0, dt);
    const howl = s.clip === 'alert' ? -0.75 : 0;
    this.turn('head', howl + 0.12 - wind * 0.3 + hit * 0.28 + stun * 0.5 - s.hurt * 0.4 + Math.sin(this.clock * 1.6) * 0.04 - c * 0.1 * gallop + sniff * (0.6 + Math.sin(this.clock * 14) * 0.05), stun * Math.sin(this.clock * 8) * 0.3 + look, 0, dt, 26);
    this.turn('jaw', wind * 0.75 * (1 - hit) + (s.clip === 'alert' ? 0.5 : 0) + dead * 0.4 + 0.06, 0, 0, dt, 36);
    this.turn('tail', -0.3 + gallop * 0.35 + wind * 0.4 + Math.cos(this.cycle) * 0.25 * gallop, Math.sin(this.clock * 2.4) * (0.22 + calm * 0.15), 0, dt);
    for (const [n, sd] of SIDES) {
      const amp = moving ? 0.32 + 0.45 * gallop : 0;
      const fp = this.cycle + (sd > 0 ? 0 : gallop > 0.5 ? 0.5 : Math.PI);
      const bp = fp + (gallop > 0.5 ? 2.4 : Math.PI);
      const front = Math.sin(fp) * amp + wind * 0.35 - air * 1.2 - dead * 0.7;
      const back = Math.sin(bp) * amp - wind * 0.5 + air * 1 + dead * 0.6;
      this.turn(`legF${n}`, front, 0, 0, dt, 30);
      this.turn(`legB${n}`, back - 0.25, 0, 0, dt, 30);
      this.turn(`pawF${n}`, Math.max(0, Math.cos(fp)) * amp * 1.2 + wind * 0.3 + air * 0.5, 0, 0, dt, 30);
      this.turn(`pawB${n}`, 0.45 - Math.max(0, Math.cos(bp)) * amp * 0.9 + wind * 0.75 - air * 0.4, 0, 0, dt, 30);
    }
  }
}

// ---------------------------------------------------------------- thornling

export class Thornling extends Creature {
  constructor() {
    super('thornling', (b) => {
      b.joint('body', null, 0, 0.4, 0);
      b.lump(0.27, 1, 0.07, 8, { color: 0x6b8a3c, scale: [1, 0.8, 1], shade: 0.4 });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        b.cone(0.045, 0.2, 4, { color: 0x8a3a4a, at: [Math.sin(a) * 0.25, 0.03, Math.cos(a) * 0.25], rot: [Math.PI / 2 - 0.2, a, 0] });
      }
      for (let i = 0; i < 7; i++) {
        const a = (i / 7 - 0.5) * 2.4;
        b.cone(0.028, 0.12, 3, { color: 0xf0e6c4, at: [Math.sin(a) * 0.19, 0.19, Math.cos(a) * 0.19] });
      }
      b.lump(0.18, 0, 0.05, 2, { color: 0x7a1f36, at: [0, 0.13, 0.02], scale: [1, 0.35, 1], glow: 0.25 });
      b.joint('lid', 'body', 0, 0.16, -0.17);
      b.lump(0.27, 1, 0.07, 5, { color: BLOOM, at: [0, 0.07, 0.18], scale: [1.02, 0.55, 1.05], shade: 0.35 });
      for (let i = 0; i < 7; i++) {
        const a = (i / 7 - 0.5) * 2.4;
        b.cone(0.026, 0.12, 3, { color: 0xf0e6c4, at: [Math.sin(a) * 0.2, 0.0, 0.18 + Math.cos(a) * 0.2], rot: [Math.PI, 0, 0] });
      }
      for (const x of [-0.11, 0.11]) b.ico(0.045, 0, { color: SAP, glow: 2.4, at: [x, 0.17, 0.36] });
      for (let i = 0; i < 3; i++) b.box(0.13, 0.02, 0.34, { color: MOSS, at: [(i - 1) * 0.15, 0.2, 0.0], rot: [0.8, (i - 1) * 0.7, 0], sway: 0.3 });
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        b.joint(`root${i}`, 'body', Math.sin(a) * 0.17, -0.12, Math.cos(a) * 0.17);
        b.box(0.08, 0.08, 0.24, { color: BARK, at: [Math.sin(a) * 0.09, 0, Math.cos(a) * 0.09], rot: [0, a, 0] });
        b.box(0.065, 0.3, 0.065, { color: BARK_DARK, at: [Math.sin(a) * 0.19, -0.13, Math.cos(a) * 0.19], taper: [1.4, 1.4] });
      }
    }, 0.95, 1.15);
  }

  protected pose(dt: number, s: ActorState): void {
    const moving = s.clip === 'move' ? s.speed : 0;
    this.cycle += dt * (3 + moving * 4);
    const d = drive(s);
    const wind = Math.max(0, -d);
    const hit = Math.max(0, d);
    const spit = s.anim === 'spit' ? 1 : 0;
    const dead = s.clip === 'dead' ? clamp01(s.time / 0.3) : 0;
    const hop = moving ? Math.abs(Math.sin(this.cycle)) * 0.09 : Math.sin(this.clock * 2.6) * 0.015;
    const rise = s.clip === 'spawn' ? -0.9 * (1 - ease.outCubic(clamp01(s.time / 0.6))) : 0;
    // Squash on the ground, stretch in the air.
    const stretch = (moving ? (Math.abs(Math.sin(this.cycle)) - 0.55) * 0.4 : Math.sin(this.clock * 2.6) * 0.04) - wind * 0.22 + hit * 0.2 - s.hurt * 0.18;
    this.rig.bones.body.scale.set(1 - stretch * 0.5, 1 + stretch, 1 - stretch * 0.5);
    this.shift('body', 0, hop - wind * 0.09 - dead * 0.24 + rise, hit * 0.16 - wind * 0.08, dt, 24);
    this.turn('body', -wind * 0.35 + hit * 0.4 - s.hurt * 0.35, 0, Math.sin(this.cycle) * 0.1 * clamp01(moving) + dead * 1.7 + (s.clip === 'stagger' ? Math.sin(this.clock * 13) * 0.2 : 0), dt, 24);
    const open = wind * (spit ? 0.35 : 1.15) + (spit ? hit * 1.2 : 0) + (s.clip === 'alert' ? 0.9 : 0) + 0.1 + Math.sin(this.clock * 3) * 0.05 + dead * 0.8;
    this.turn('lid', -open * (spit ? 1 : 1 - hit), 0, 0, dt, 40);
    for (let i = 0; i < 4; i++) {
      const ph = this.cycle + i * Math.PI * 0.75;
      this.turn(`root${i}`, Math.sin(ph) * 0.4 * clamp01(moving), 0, Math.cos(ph) * 0.18 * clamp01(moving) + dead * 0.6, dt, 30);
    }
  }
}

// ---------------------------------------------------------------- the Mother of Thorns

const PETALS = 8;
const LEGS = 6;

export class Mother extends Creature {
  constructor() {
    super('mother', (b) => {
      b.joint('base', null, 0, 0, 0);
      for (let i = 0; i < LEGS; i++) {
        const a = (i / LEGS) * Math.PI * 2 + Math.PI / 6;
        const sx = Math.sin(a);
        const cz = Math.cos(a);
        b.joint(`leg${i}`, 'base', sx * 0.45, 0.85, cz * 0.45);
        b.cyl(0.15, 0.24, 1.15, 6, { color: BARK, at: [sx * 0.5, 0.12, cz * 0.5], rot: [Math.PI / 2 - 0.28, a, 0], shade: 0.2 });
        b.joint(`toe${i}`, `leg${i}`, sx * 1, 0.24, cz * 1);
        b.cyl(0.16, 0.05, 1.25, 6, { color: BARK_DARK, at: [sx * 0.14, -0.55, cz * 0.14], rot: [-0.22 * cz, 0, 0.22 * sx], shade: 0.2 });
        for (let k = 0; k < 2; k++) b.cone(0.05, 0.26, 4, { color: 0x8a3a4a, at: [sx * (0.2 + k * 0.05), -0.2 - k * 0.42, cz * (0.2 + k * 0.05)], rot: [Math.PI / 2 - 0.5, a, 0] });
      }
      b.joint('trunk', 'base', 0, 0.95, 0);
      b.cyl(0.5, 0.72, 1.1, 8, { color: BARK, at: [0, 0.3, 0], shade: 0.4 });
      b.lump(0.75, 1, 0.12, 9, { color: BARK_DARK, at: [0, -0.1, 0], scale: [1, 0.6, 1], shade: 0.4 });
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4;
        b.cone(0.07, 0.34, 4, { color: 0x8a3a4a, at: [Math.sin(a) * 0.58, 0.05 + i * 0.08, Math.cos(a) * 0.58], rot: [Math.PI / 2 - 0.35, a, 0] });
      }
      for (let i = 0; i < 5; i++) b.lump(0.2, 0, 0.1, i, { color: MOSS, at: [Math.sin(i * 1.3 + 2) * 0.5, 0.05 + (i % 3) * 0.2, Math.cos(i * 1.3 + 2) * 0.5], scale: [1, 0.5, 1] });
      b.joint('torso', 'trunk', 0, 0.85, 0);
      b.box(0.72, 0.95, 0.52, { color: 0x6d5a40, at: [0, 0.35, 0], taper: [1.35, 1.15], shade: 0.35 });
      b.ico(0.17, 1, { color: SAP, glow: 1.9, at: [0, 0.42, 0.29] });
      for (const x of [-1, 1]) for (let i = 0; i < 3; i++) b.box(0.3, 0.06, 0.09, { color: BARK_DARK, at: [0.21 * x, 0.18 + i * 0.22, 0.31], rot: [0, 0, 0.35 * x] });
      for (const [n, sd] of SIDES) {
        b.joint(`arm${n}`, 'torso', 0.52 * sd, 0.72, 0);
        b.lump(0.24, 0, 0.08, 3, { color: BARK, shade: 0.3 });
        b.limb(0.24, 1.05, 0.24, { color: BARK, at: [0, 0.02, 0], shade: 0.2 });
        b.joint(`fore${n}`, `arm${n}`, 0, -1, 0);
        b.limb(0.18, 1.1, 0.18, { color: MOSS, shade: 0.35 });
        for (let i = 0; i < 4; i++) b.cone(0.045, 0.24, 4, { color: 0x8a3a4a, at: [0.1 * (i % 2 ? 1 : -1), -0.22 - i * 0.22, 0.05], rot: [0.3, 0, (i % 2 ? -1 : 1) * 1.35] });
        b.joint(`hand${n}`, `fore${n}`, 0, -1.05, 0);
        for (let i = 0; i < 3; i++) b.cone(0.07, 0.55, 4, { color: BARK_DARK, at: [(i - 1) * 0.12, -0.22, 0.04], rot: [Math.PI, 0, (i - 1) * 0.35] });
      }
      b.joint('head', 'torso', 0, 0.95, 0.06);
      b.box(0.24, 0.3, 0.24, { color: BARK, at: [0, 0, 0] });
      b.lump(0.33, 1, 0.04, 7, { color: 0xd8c9a2, at: [0, 0.34, 0.06], scale: [0.78, 1.05, 0.72], shade: 0.3 });
      for (const x of [-1, 1]) {
        b.box(0.1, 0.045, 0.03, { color: SAP, glow: 3, at: [0.105 * x, 0.38, 0.3], rot: [0, 0, 0.35 * x], jitter: 0, shade: 0 });
        b.box(0.06, 0.03, 0.03, { color: SAP, glow: 3, at: [0.075 * x, 0.5, 0.285], rot: [0, 0, 0.5 * x], jitter: 0, shade: 0 });
      }
      b.box(0.11, 0.02, 0.02, { color: 0x4a1a22, at: [0, 0.18, 0.285], jitter: 0 });
      for (let i = 0; i < 7; i++) {
        const a = (i - 3) * 0.42;
        b.cone(0.055, 0.62 - Math.abs(i - 3) * 0.09, 4, { color: BARK_DARK, at: [Math.sin(a) * 0.3, 0.58 + Math.cos(a) * 0.14, -0.06], rot: [-0.25, 0, -a] });
      }
      for (let i = 0; i < PETALS; i++) {
        const a = (i / PETALS) * Math.PI * 2;
        b.joint(`petal${i}`, 'torso', Math.sin(a) * 0.3, 0.86, Math.cos(a) * 0.3 - 0.03);
        const w = 0.52;
        b.box(w, 0.72, 0.05, { color: BLOOM, at: [0, 0.34, 0], rot: [0, a, 0], taper: [1.25, 1], shade: 0.3 });
        b.box(w * 0.98, 0.42, 0.045, { color: 0xe27a93, at: [0, 0.84, 0], rot: [0, a, 0], taper: [0.35, 1] });
      }
    }, 4.2, 1.12);
  }

  private open = 0;
  private walk = 0;

  protected pose(dt: number, s: ActorState): void {
    const moving = s.clip === 'move' ? s.speed : 0;
    const charge = s.clip === 'attack' && s.anim === 'stampede' && s.phase !== 'recovery' ? 1 : 0;
    this.cycle += dt * (1.6 + moving * 1.9 + charge * 13);
    const d = drive(s);
    const wind = Math.max(0, -d);
    const hit = Math.max(0, d);
    const is = (a: string): number => (s.clip === 'attack' && s.anim === a ? 1 : 0);
    const uproot = s.stage > 0 ? 1 : 0;
    const roar = s.clip === 'phase' ? Math.sin(clamp01(s.time / 1.8) * Math.PI) : 0;
    const sleep = s.clip === 'dormant' ? 1 : 0;
    const dead = s.clip === 'dead' ? ease.inOut(clamp01(s.time / 1.5)) : 0;
    const stun = s.clip === 'stagger' ? 1 : 0;
    const slow = 1 - Math.exp(-3 * dt);
    this.walk += (uproot - this.walk) * slow;
    const bloom = sleep ? 0 : uproot ? 1 : 0.28;
    this.open += (bloom + roar * 0.4 + is('spit') * hit * 0.5 - is('spit') * wind * 0.4 - dead * 0.2 - this.open) * (1 - Math.exp(-7 * dt));
    const breath = Math.sin(this.clock * 1.5);
    const shake = (roar + stun * 0.4) * Math.sin(this.clock * 38) * 0.05;

    this.shift('base', shake, -0.55 + this.walk * 0.55 - dead * 0.7 - is('pound') * hit * 0.35 + is('pound') * wind * 0.25, 0, dt, 14);
    this.shift('trunk', 0, breath * 0.03 + Math.abs(Math.sin(this.cycle)) * 0.08 * (moving ? 1 : 0), 0, dt);
    this.turn('trunk', stun * 0.25 + dead * 0.5 + charge * 0.35 + is('vine') * (hit * 0.45 - wind * 0.3) - is('call') * wind * 0.1, is('lashR') * (-wind * 0.6 + hit * 0.7) - is('lashL') * (-wind * 0.6 + hit * 0.7), breath * 0.03 + dead * 0.35, dt, 18);
    this.turn('torso', sleep * 0.45 + breath * 0.03 + stun * 0.35 + dead * 0.6 - roar * 0.35 + is('pound') * (hit * 0.6 - wind * 0.35) - s.hurt * 0.06, is('lashR') * (-wind * 0.5 + hit * 0.6) - is('lashL') * (-wind * 0.5 + hit * 0.6), 0, dt, 18);
    this.turn('head', sleep * 0.6 - roar * 0.5 + stun * 0.5 + dead * 0.6 - is('call') * wind * 0.4, Math.sin(this.clock * 0.9) * 0.12, Math.sin(this.clock * 1.3) * 0.08, dt, 10);
    for (let i = 0; i < PETALS; i++) {
      const a = (i / PETALS) * Math.PI * 2;
      const lean = -0.18 + this.open * 1.05 + Math.sin(this.clock * 1.8 + i * 1.7) * 0.04;
      this.turn(`petal${i}`, Math.cos(a) * lean, 0, -Math.sin(a) * lean, dt, 12);
    }
    const lash = (side: 'lashR' | 'lashL'): number => is(side);
    for (const [n, sd] of SIDES) {
      const mine = lash(n === 'R' ? 'lashR' : 'lashL');
      const vine = is('vine') * (n === 'R' ? 1 : 0.7);
      const up = is('call') + is('pound') + roar;
      const w = wind;
      const x = -0.35 + breath * 0.05 + mine * (-1.2 - w * 0.2) + vine * (-w * 2.4 - hit * 1.15) + Math.min(1, up) * (-(is('call') ? w * 1.1 + hit * 2.2 : is('pound') ? w * 2.7 + hit * 0.7 : 1.9)) + charge * 0.6 + sleep * 0.3 + dead * 0.4 - is('spit') * wind * 0.3;
      const y = mine * (-w * 1.35 + hit * 1.5) * -sd * -1;
      const z = 0.38 * sd + mine * 0.15 * sd + Math.min(1, up) * 0.35 * sd + is('spit') * (wind * 0.2 + hit * 0.7) * sd - vine * 0.3 * sd;
      this.turn(`arm${n}`, x, y, z, dt, 24);
      this.turn(`fore${n}`, -0.75 + (mine + vine) * (0.55 - w * 0.4 + hit * 0.1) + Math.min(1, up) * 0.45, 0, 0, dt, 24);
      this.turn(`hand${n}`, -0.2, 0, 0, dt);
      // The whip reaches further than the arm looks: it stretches as it lands.
      const reach = 1 + hit * (mine * 0.55 + vine * (n === 'R' ? 1.5 : 0.9));
      const fore = this.rig.bones[`fore${n}`];
      fore.scale.y += (reach - fore.scale.y) * (1 - Math.exp(-30 * dt));
    }
    for (let i = 0; i < LEGS; i++) {
      const a = (i / LEGS) * Math.PI * 2 + Math.PI / 6;
      const ph = this.cycle + (i % 2) * Math.PI;
      const step = (moving || charge ? 1 : 0) * this.walk;
      const lift = Math.max(0, Math.sin(ph)) * step * 0.45;
      const stride = Math.cos(ph) * step * 0.3;
      const spread = (1 - this.walk) * 0.35 + dead * 0.4;
      this.turn(`leg${i}`, Math.cos(a) * (-lift + spread) - stride, 0, -Math.sin(a) * (-lift + spread), dt, 26);
      this.turn(`toe${i}`, -Math.cos(a) * spread * 0.8, 0, Math.sin(a) * spread * 0.8, dt, 26);
    }
  }
}

// ---------------------------------------------------------------- wisp

/** A scrap of the great lamp's light, wearing the shape of a cloak. */
export class Wisp extends Creature {
  constructor(id = 'wisp', c = { cloth: 0x4d4672, deep: 0x3b3660, skin: 0x5a5288, light: 0xc4a8ff, brass: 0xb08a4a, spark: 0xffd98a }) {
    super(id, (b) => {
      b.joint('body', null, 0, 1.05, 0);
      b.cone(0.4, 0.95, 7, { color: c.cloth, at: [0, 0.1, 0], shade: 0.35 });
      b.cone(0.3, 0.7, 6, { color: c.deep, at: [0, 0.18, -0.1], rot: [0.16, 0, 0] });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        b.cone(0.1, 0.42, 4, { color: i % 2 ? c.cloth : c.deep, at: [Math.sin(a) * 0.3, -0.5, Math.cos(a) * 0.3], rot: [Math.PI - Math.cos(a) * 0.25, 0, Math.sin(a) * 0.25], sway: 0.2 });
      }
      b.joint('head', 'body', 0, 0.52, 0.02);
      b.lump(0.24, 1, 0.05, 6, { color: c.skin, scale: [0.95, 1, 0.95], at: [0, 0.04, -0.03] });
      b.box(0.2, 0.2, 0.12, { color: 0x14121e, at: [0, 0.03, 0.16], jitter: 0 });
      for (const x of [-0.055, 0.055]) b.ico(0.035, 0, { color: 0xffe6a8, at: [x, 0.05, 0.23], glow: 4 });
      b.cone(0.1, 0.26, 5, { color: c.skin, at: [0, 0.24, -0.1], rot: [-0.7, 0, 0] });
      b.joint('lamp', 'body', 0, -0.02, 0.36);
      b.oct(0.15, { color: c.light, glow: 2.6, scale: [0.8, 1.3, 0.8] });
      b.torus(0.17, 0.018, 8, { color: c.brass, rot: [Math.PI / 2, 0, 0] });
      b.cone(0.09, 0.1, 5, { color: c.brass, at: [0, 0.24, 0] });
      for (const [n, sd] of SIDES) {
        b.joint(`arm${n}`, 'body', 0.27 * sd, 0.24, 0.05);
        b.box(0.1, 0.12, 0.4, { color: c.cloth, at: [0, 0, 0.18], taper: [1.3, 1] });
        b.box(0.05, 0.05, 0.16, { color: c.light, at: [0, 0, 0.42], glow: 1.4 });
      }
      b.joint('ring', 'body', 0, 0, 0);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        b.oct(0.07, { color: c.spark, at: [Math.sin(a) * 0.72, Math.sin(a * 2) * 0.12, Math.cos(a) * 0.72], glow: 2, scale: [0.5, 1.4, 0.5] });
      }
    }, 1.75, 1);
  }

  protected pose(dt: number, s: ActorState): void {
    const d = drive(s);
    const wind = Math.max(0, -d);
    const hit = Math.max(0, d);
    const dead = s.clip === 'dead' ? clamp01(s.time / 0.5) : 0;
    const burst = s.anim === 'burst' ? 1 : 0;
    const rise = s.clip === 'spawn' ? -1.4 * (1 - ease.outCubic(clamp01(s.time / 0.6))) : 0;
    this.cycle += dt * (1.4 + wind * 9 + hit * 5);
    const size = s.clip === 'spawn' ? ease.outBack(clamp01(s.time / 0.6)) : 1 - dead * 0.6;
    const pulse = Math.sin(this.clock * 4.4) * 0.03 - wind * 0.1 + hit * 0.16;
    this.rig.bones.body.scale.set(size * (1 + pulse), size * (1 - pulse), size * (1 + pulse));
    this.shift('body', Math.sin(this.clock * 1.3) * 0.07, Math.sin(this.clock * 2.2) * 0.09 + wind * 0.16 - hit * 0.1 - dead * 0.95 + rise, 0, dt, 12);
    this.turn('body', 0.12 * clamp01(s.speed) * Math.cos(s.dir) - wind * 0.25 + hit * 0.3 - s.hurt * 0.4 + dead * 0.6, dead * s.time * 9, Math.sin(this.clock * 1.7) * 0.06 + (s.clip === 'stagger' ? Math.sin(this.clock * 14) * 0.25 : 0), dt, 14);
    this.turn('head', -wind * 0.3, Math.sin(this.clock * 0.9) * 0.2, 0, dt, 10);
    this.turn('lamp', 0, this.clock * 1.5, 0, dt, 40);
    this.shift('lamp', 0, wind * 0.34 * (1 - burst), hit * 0.22 * (1 - burst), dt, 16);
    for (const [n, sd] of SIDES) this.turn(`arm${n}`, -wind * 1.2 - hit * 0.2 + 0.25 + Math.sin(this.clock * 2.2 + sd) * 0.18, sd * (burst ? hit * 1.3 : -0.35), 0, dt, 18);
    this.turn('ring', 0, this.cycle, 0, dt, 60);
  }
}
