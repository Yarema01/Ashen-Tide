import { angleDelta, clamp01, ease, TAU } from '../../core/math';
import type { ActorState } from '../models/provider';
import type { Rig } from '../models/rig';
import { CLIPS, type Angles, type Pose } from './clips';

const JOINTS = ['root', 'hips', 'spine', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'legL', 'shinL', 'legR', 'shinR'] as const;
const ZERO: Angles = [0, 0, 0];

export type Stance = 'sword' | 'twin' | 'great' | 'hunch' | 'spear' | 'bow' | 'proud';

const STANCE: Record<Stance, Pose> = {
  sword: { spine: [0.08, -0.28, 0], head: [0, 0.25, 0], armR: [-0.55, -0.25, -0.12], foreR: [-0.95, 0, 0], handR: [0.75, -0.2, 0], armL: [-0.15, 0, 0.28], foreL: [-0.75, 0, 0] },
  twin: { spine: [0.2, -0.15, 0], head: [-0.1, 0.15, 0], armR: [-0.35, -0.1, -0.25], foreR: [-1.25, 0, 0], handR: [0.9, 0.2, 0], armL: [-0.55, 0.1, 0.25], foreL: [-1.25, 0, 0], handL: [0.7, -0.2, 0] },
  great: { spine: [0.1, -0.5, 0], head: [0, 0.45, 0], armR: [-0.5, -0.2, -0.1], foreR: [-0.7, 0, 0], handR: [2.35, 0.25, 0], armL: [-0.75, -0.75, 0], foreL: [-0.8, 0, 0] },
  hunch: { spine: [0.42, -0.15, 0.05], head: [-0.25, 0.1, 0.1], armR: [-0.35, 0, -0.15], foreR: [-0.55, 0, 0], handR: [1.1, 0, 0], armL: [-0.55, 0, 0.15], foreL: [-0.45, 0, 0] },
  spear: { spine: [0.15, -0.5, 0], head: [0, 0.45, 0], armR: [-0.3, -0.2, -0.2], foreR: [-1.2, 0, 0], handR: [1.35, 0, 0], armL: [-0.9, -0.3, 0], foreL: [-0.7, 0, 0] },
  bow: { spine: [0.05, -0.6, 0], head: [0, 0.55, 0], armL: [-0.9, 0.35, 0.1], foreL: [-0.3, 0, 0], armR: [-0.4, 0, -0.2], foreR: [-1.2, 0, 0] },
  proud: { spine: [-0.05, -0.2, 0], head: [0.05, 0.2, 0], armR: [-0.2, -0.1, -0.16], foreR: [-0.4, 0, 0], handR: [1.25, 0, 0], armL: [-0.1, 0, 0.18], foreL: [-0.3, 0, 0] },
};

// ---------------------------------------------------------------- numbers to tune
/** How far a swing coils back before it lets go. */
const COIL = 0.16;
/** How far the body carries on past the end of a swing. */
const FOLLOW = 0.22;
/** How much a running body leans into a turn (radians at most). */
const BANK = 0.18;
/** How much the body leans when it speeds up or stops. */
const LURCH = 0.06;
/** How much a standing body shifts its weight and looks around. */
const IDLE_SWAY = 1;
/** How hard a hit bends the body. */
const FLINCH = 0.45;

/** Joints of a swing and when each one moves: the body leads, the blade comes last. */
const SWING = [['spine', 1.45, 0], ['head', 1.45, 0], ['armR', 1.2, 0], ['armL', 1.2, 0], ['foreR', 1.3, 0.18], ['foreL', 1.3, 0.18], ['handR', 1.4, 0.28], ['handL', 1.4, 0.28]] as const;

/** Poses a humanoid rig from an ActorState. All motion is computed; there are no recorded clips. */
export class HumanoidAnimator {
  private readonly cur: Record<string, Angles> = {};
  private readonly shift: Angles = [0, 0, 0];
  private cycle = 0;
  private clock = Math.random() * 10;
  private capeLag = 0;
  private yaw: number | null = null;
  private turning = 0;
  private pace = 0;

  constructor(
    private readonly rig: Rig,
    private readonly stance: Stance,
    private readonly weight = 1,
  ) {
    for (const j of JOINTS) this.cur[j] = [0, 0, 0];
  }

  update(dt: number, s: ActorState): void {
    this.clock += dt;
    const target: Pose = {};
    let rate = 14;
    const base = STANCE[this.stance];
    const breath = Math.sin(this.clock * 2.1);
    const set = (p: Pose): void => {
      Object.assign(target, p);
    };
    const mix = (a: Pose, b: Pose, t: number): void => {
      for (const j of [...JOINTS, 'shift']) {
        const pa = (a as Record<string, Angles>)[j] ?? (base as Record<string, Angles>)[j] ?? ZERO;
        const pb = (b as Record<string, Angles>)[j] ?? (base as Record<string, Angles>)[j] ?? ZERO;
        (target as Record<string, Angles>)[j] = [pa[0] + (pb[0] - pa[0]) * t, pa[1] + (pb[1] - pa[1]) * t, pa[2] + (pb[2] - pa[2]) * t];
      }
    };

    set(base);
    target.legL = [-0.2, 0, 0.09];
    target.shinL = [0.22, 0, 0];
    target.legR = [0.12, 0, -0.09];
    target.shinR = [0.18, 0, 0];
    target.spine = add(base.spine, [breath * 0.025, 0, 0]);
    target.armL = add(base.armL, [breath * 0.03, 0, 0]);
    target.armR = add(base.armR, [-breath * 0.03, 0, 0]);
    let y = -0.03 + breath * 0.008;
    let roll = 0;
    let sudden = false;

    const yaw = this.rig.root.rotation.y;
    if (dt > 0) {
      const spun = this.yaw === null ? 0 : angleDelta(this.yaw, yaw) / dt;
      this.turning += (spun - this.turning) * (1 - Math.exp(-8 * dt));
      this.yaw = yaw;
      this.pace += (s.speed - this.pace) * (1 - Math.exp(-6 * dt));
    }

    const walking = (s.clip === 'move' || s.clip === 'block' || s.clip === 'charge' || s.clip === 'drink') && s.speed > 0.15;
    if (walking) {
      const run = clamp01(s.speed / 5);
      this.cycle += dt * (2.6 + s.speed * 1.75);
      const c = Math.sin(this.cycle);
      const k = Math.cos(this.cycle);
      const fwd = Math.cos(s.dir);
      const side = Math.sin(s.dir);
      const swing = (0.35 + 0.62 * run) * (Math.abs(fwd) > 0.3 ? Math.sign(fwd) : 0.4);
      target.legL = [-c * swing, 0, 0.05 + side * c * 0.35];
      target.legR = [c * swing, 0, -0.05 - side * c * 0.35];
      target.shinL = [0.25 + Math.max(0, k) * (0.5 + run * 0.95), 0, 0];
      target.shinR = [0.25 + Math.max(0, -k) * (0.5 + run * 0.95), 0, 0];
      y = -0.06 + Math.abs(k) ** 0.7 * 0.09 * run;
      if (s.clip === 'move') {
        const lean = this.stance === 'hunch' ? 0.42 : 0.14 + 0.2 * run;
        const dip = (1 - Math.abs(k)) * 0.09 * run;
        target.spine = [lean * (fwd < -0.3 ? -0.2 : 1) + dip, (base.spine?.[1] ?? 0) * 0.4 + c * 0.2, -side * 0.1 - c * 0.04];
        target.hips = [0, -c * 0.18, c * 0.07];
        // The head stays on course while the shoulders swing under it.
        target.head = add(base.head, [-lean * 0.5 - dip * 0.7, -c * 0.14, 0]);
        target.root = [0, 0, -Math.max(-BANK, Math.min(BANK, this.turning * 0.035)) * run];
        if (this.stance === 'sword' || this.stance === 'proud') {
          target.armR = [0.35 + c * 0.35, -0.2, -0.3];
          target.foreR = [-0.5, 0, 0];
          target.handR = [2.1, 0.35, 0];
          target.armL = [-c * 0.75 * run, 0, 0.16];
          target.foreL = [-0.9, 0, 0];
        } else if (this.stance === 'twin') {
          target.armR = [0.55 + c * 0.2, -0.1, -0.5];
          target.foreR = [-0.35, 0, 0];
          target.handR = [1.9, 0.3, 0];
          target.armL = [0.55 - c * 0.2, 0.1, 0.5];
          target.foreL = [-0.35, 0, 0];
          target.handL = [1.9, -0.3, 0];
        } else if (this.stance === 'great') {
          target.armR = [-0.55 + c * 0.08, -0.25, -0.2];
          target.foreR = [-1.5, 0, 0];
          target.handR = [-0.4, 0.2, 0];
          target.armL = [-c * 0.5, 0, 0.2];
          target.foreL = [-0.8, 0, 0];
        } else {
          target.armL = add(base.armL, [-c * 0.3, 0, 0]);
          target.armR = add(base.armR, [c * 0.25, 0, 0]);
        }
      }
    }

    if (s.clip === 'idle' && !walking) {
      const sway = Math.sin(this.clock * 0.8) * IDLE_SWAY;
      const look = Math.sin(this.clock * 0.47) * Math.sin(this.clock * 0.19 + 2) * IDLE_SWAY;
      target.shift = [sway * 0.03, 0, 0];
      target.hips = [0, sway * 0.05, sway * 0.04];
      target.spine = add(target.spine, [0, -look * 0.08, -sway * 0.05]);
      target.head = add(base.head, [-breath * 0.02, look * 0.5, sway * 0.02]);
      target.foreR = add(base.foreR, [breath * 0.05, 0, 0]);
      target.foreL = add(base.foreL, [breath * 0.04, 0, 0]);
      y += breath * 0.008;
    }
    if (s.clip === 'idle' || s.clip === 'move') {
      const lurch = Math.max(-0.16, Math.min(0.22, (s.speed - this.pace) * LURCH));
      target.spine = add(target.spine, [lurch, 0, 0]);
    }

    switch (s.clip) {
      case 'attack': {
        const clip = CLIPS[s.anim];
        if (!clip) break;
        const turn = (clip.spin ?? 0) * TAU;
        // Adds some of the swing's own direction: negative coils back, positive follows through.
        const push = (f: number): void => {
          for (const [j] of SWING) {
            const a = clip.wind[j] ?? base[j] ?? ZERO;
            const b = clip.strike[j] ?? base[j] ?? ZERO;
            target[j] = add(target[j], [(b[0] - a[0]) * f, (b[1] - a[1]) * f, (b[2] - a[2]) * f]);
          }
        };
        if (s.phase === 'windup') {
          mix({}, clip.wind, ease.outCubic(clamp01(s.t * 1.15)));
          const coil = ease.inOut(clamp01((s.t - 0.5) * 2));
          push(-COIL * coil);
          target.shift = add(target.shift, [0, -0.05 * coil, 0]);
          rate = 26;
        } else if (s.phase === 'active') {
          const t = clip.snap === 'in' ? ease.inQuad(s.t) : clip.snap === 'linear' ? s.t : ease.outQuad(s.t);
          if (s.anim === 'twinFlurry') this.flurry(target, clip.strike, s);
          else {
            mix(clip.wind, clip.strike, clamp01(t * 1.12));
            for (const [j, quick, late] of SWING) {
              const a = clip.wind[j] ?? base[j] ?? ZERO;
              const b = clip.strike[j] ?? base[j] ?? ZERO;
              const u = clamp01(t * quick - late);
              const f = u * (1 + COIL) - COIL;
              target[j] = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
            }
          }
          if (turn) target.root = [0, turn * t, 0];
          sudden = true;
        } else {
          mix(clip.strike, {}, ease.inOut(clamp01(s.t * 1.2 - 0.15)));
          push(FOLLOW * Math.sin(Math.PI * clamp01(s.t / 0.6)));
          rate = 30;
        }
        // Elbows only bend one way.
        for (const j of ['foreR', 'foreL'] as const) {
          const a = target[j];
          if (a && a[0] > 0) target[j] = [0, a[1], a[2]];
        }
        y = target.shift?.[1] ?? 0;
        break;
      }
      case 'whirl':
        mix({}, CLIPS.twinSpin.strike, 1);
        target.root = [0, s.time * 24, 0];
        sudden = true;
        y = -0.18;
        break;
      case 'charge': {
        const w = this.stance === 'spear' ? CLIPS.thrust.wind : CLIPS.greatSlam.wind;
        const k = ease.outCubic(clamp01(s.t));
        for (const j of ['spine', 'head', 'armR', 'foreR', 'handR', 'armL', 'foreL'] as const) {
          const a = target[j] ?? ZERO;
          const b = w[j] ?? ZERO;
          target[j] = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
        }
        if (s.t >= 1) target.spine = add(target.spine, [Math.sin(this.clock * 60) * 0.02, 0, 0]);
        break;
      }
      case 'block':
        target.spine = [0.2, -0.45, 0];
        target.head = [-0.05, 0.42, 0];
        if (this.stance === 'twin') {
          Object.assign(target, { armR: [-1.3, 0.5, 0], foreR: [-0.9, 0, 0], handR: [0.2, 0, 0.7], armL: [-1.3, -0.5, 0], foreL: [-0.9, 0, 0], handL: [0.2, 0, -0.7] });
        } else {
          Object.assign(target, { armR: [-1.15, 0.55, 0], foreR: [-0.75, 0, 0], handR: [0.55, 1.25, 0.2], armL: [-1.25, -0.35, 0], foreL: [-0.85, 0, 0] });
        }
        y -= 0.08;
        rate = 30;
        break;
      case 'dodge': {
        const k = clamp01(s.t);
        const tuck = Math.sin(Math.PI * clamp01(k * 1.15));
        roll = TAU * ease.inOut(clamp01(k * 1.12));
        target.spine = [0.95 * tuck, 0, 0];
        target.head = [0.5 * tuck, 0, 0];
        target.legL = [-1.7 * tuck, 0, 0.1];
        target.legR = [-1.5 * tuck, 0, -0.1];
        target.shinL = [2 * tuck, 0, 0];
        target.shinR = [2 * tuck, 0, 0];
        target.armL = [-1.1 * tuck, 0, 0.2];
        target.foreL = [-1.2, 0, 0];
        target.armR = [-0.8 * tuck, 0, -0.3];
        y = -0.24 * tuck;
        rate = 34;
        break;
      }
      case 'dash':
        target.spine = [0.9, 0, 0];
        target.head = [-0.6, 0, 0];
        target.armR = [0.9, -0.2, -0.5];
        target.armL = [0.9, 0.2, 0.5];
        target.legL = [-0.9, 0, 0];
        target.shinL = [0.8, 0, 0];
        target.legR = [0.9, 0, 0];
        target.shinR = [0.3, 0, 0];
        y = -0.25;
        rate = 40;
        break;
      case 'cast': {
        const k = Math.sin(Math.PI * clamp01(s.t));
        target.spine = [-0.2 * k, 0, 0];
        target.armL = [-2.2 * k, 0.2, 0.3];
        target.foreL = [-0.4, 0, 0];
        target.head = [-0.2 * k, 0, 0];
        rate = 24;
        break;
      }
      case 'drink': {
        const k = Math.sin(Math.PI * clamp01(s.t * 1.05));
        target.armL = [-1.7 * k, -0.35 * k, 0.1];
        target.foreL = [-1.9 * k, 0, 0];
        target.head = [-0.4 * k, 0, 0];
        rate = 18;
        break;
      }
      case 'rest': {
        const k = Math.sin(Math.PI * clamp01(s.time / 0.7));
        target.spine = [0.5 * k, 0, 0];
        target.legL = [-1.2 * k, 0, 0];
        target.shinL = [1.7 * k, 0, 0];
        target.legR = [0.3 * k, 0, 0];
        target.shinR = [1.3 * k, 0, 0];
        y = -0.36 * k;
        break;
      }
      case 'alert':
        target.spine = add(base.spine, [-0.3, 0, 0]);
        target.head = [-0.15, 0, 0];
        target.armL = [-0.5, 0, 0.7];
        break;
      case 'stagger': {
        const w = Math.sin(s.time * 9) * 0.1;
        const from = Math.cos(s.from) >= 0 ? 1 : -1;
        target.spine = [-0.42 * from + w * 0.6, 0.2, w + Math.sin(s.from) * 0.2];
        target.head = [0.35 * from, 0, w * 2];
        target.armR = [0.25, 0, -0.65];
        target.foreR = [-0.5, 0, 0];
        target.handR = [1.6, 0, 0];
        target.armL = [0.15, 0, 0.75];
        target.foreL = [-0.4, 0, 0];
        target.legL = [-0.5, 0, 0.15];
        target.shinL = [0.6, 0, 0];
        target.legR = [0.45, 0, -0.15];
        y = -0.1;
        rate = 24;
        break;
      }
      case 'phase': {
        const k = clamp01(s.time * 2);
        target.spine = [-0.5 * k, 0, 0];
        target.head = [-0.4 * k, 0, 0];
        target.armR = [-0.6 * k, -0.6, -0.9 * k];
        target.armL = [-0.6 * k, 0.6, 0.9 * k];
        target.spine = add(target.spine, [Math.sin(this.clock * 40) * 0.03, 0, 0]);
        break;
      }
      case 'dormant':
        target.spine = [0.55, 0, 0];
        target.head = [0.5, 0, 0];
        target.armR = [-0.2, 0, -0.08];
        target.foreR = [-0.15, 0, 0];
        target.handR = [1.5, 0, 0];
        target.armL = [-0.2, 0, 0.08];
        target.foreL = [-0.15, 0, 0];
        break;
      case 'spawn': {
        const k = 1 - clamp01(s.time / 0.7);
        y = -1.3 * k * k;
        target.spine = [0.8 * k, 0, 0];
        target.armR = [-2.4 * k, 0, -0.3];
        target.armL = [-2.4 * k, 0, 0.3];
        break;
      }
      case 'dead': {
        // Knees give first, then the body falls away from the blow and bounces once.
        const buckle = ease.outQuad(clamp01(s.time / 0.2));
        const k = ease.inQuad(clamp01((s.time - 0.1) / 0.45));
        const bounce = Math.sin(Math.PI * clamp01((s.time - 0.55) / 0.22)) * 0.09;
        const back = Math.cos(s.from) >= 0;
        const side = Math.sin(s.from) >= 0 ? 1 : -1;
        const sag = buckle * (1 - k);
        target.root = [(back ? -1.5 : 1.5) * (k - bounce), 0, 0.16 * side * k];
        y = -0.44 * k - 0.16 * sag + bounce * 0.5;
        target.spine = [0.45 * sag, 0.25 * side * k, 0];
        target.armR = [(back ? -0.5 : -2.4) * k, 0, -1.1 * k - bounce * 3];
        target.armL = [(back ? -0.3 : -2) * k, 0, 1.2 * k + bounce * 3];
        target.legL = [-0.7 * sag - 0.35 * k, 0, 0.2];
        target.shinL = [1.3 * sag + 0.6 * k, 0, 0];
        target.legR = [-0.5 * sag + 0.1 * k, 0, -0.2];
        target.shinR = [1.2 * sag + 0.15 * k, 0, 0];
        target.head = [(back ? 0.2 : -0.35) * k + 0.4 * sag, 0.4 * side * k, 0];
        rate = 40;
        break;
      }
      case 'frozen':
        return;
    }

    if (s.hurt > 0 && s.clip !== 'dead') {
      // Bends away from where the blow came from.
      const h = FLINCH * s.hurt;
      const front = Math.cos(s.from) * h;
      const side = Math.sin(s.from) * h;
      target.spine = add(target.spine, [-front, side * 0.5, side * 0.7]);
      target.head = add(target.head, [-front * 0.8, 0, side * 0.6]);
    }

    const k = sudden ? 1 : 1 - Math.exp(-(rate / this.weight) * dt);
    for (const j of JOINTS) {
      const t = target[j] ?? ZERO;
      const c = this.cur[j];
      if (j === 'root' && !sudden) c[1] = t[1] + angleDelta(t[1], c[1]);
      c[0] += (t[0] - c[0]) * k;
      c[1] += (t[1] - c[1]) * k;
      c[2] += (t[2] - c[2]) * k;
      const b = this.rig.bones[j];
      if (!b) continue;
      if (j === 'root') b.rotation.set(c[0] + roll, c[1], c[2]);
      else b.rotation.set(c[0], c[1], c[2]);
    }
    const sh = target.shift ?? ZERO;
    this.shift[0] += (sh[0] - this.shift[0]) * k;
    this.shift[1] += (y - this.shift[1]) * (sudden ? 1 : 1 - Math.exp(-26 * dt));
    this.shift[2] += (sh[2] - this.shift[2]) * k;
    const r = this.rig.rest.root;
    this.rig.bones.root.position.set(r[0] + this.shift[0], r[1] + this.shift[1], r[2] + this.shift[2]);
    this.cloth(dt, s);
  }

  /** Alternating stabs for the twin-blade flurry. */
  private flurry(target: Pose, strike: Pose, s: ActorState): void {
    Object.assign(target, strike);
    const right = s.sub % 2 === 0;
    const k = Math.sin(Math.PI * ((s.t * 7) % 1));
    const out: Angles = [-1.75, right ? 0.15 : -0.15, 0];
    const back: Angles = [0.35, right ? -0.2 : 0.2, 0];
    target[right ? 'armR' : 'armL'] = [back[0] + (out[0] - back[0]) * k, out[1], 0];
    target[right ? 'foreR' : 'foreL'] = [-1.9 * (1 - k), 0, 0];
    target[right ? 'armL' : 'armR'] = [back[0], -out[1], 0];
    target[right ? 'foreL' : 'foreR'] = [-1.9, 0, 0];
    target.spine = [0.45, right ? 0.35 : -0.35, 0];
  }

  private cloth(dt: number, s: ActorState): void {
    const fast = s.clip === 'dodge' || s.clip === 'dash' || (s.clip === 'attack' && s.phase === 'active');
    const want = Math.min(1.25, s.speed * 0.17) + (fast ? 0.8 : 0) + 0.12;
    this.capeLag += (want - this.capeLag) * (1 - Math.exp(-7 * dt));
    const sway = Math.sin(this.clock * 3.1) * 0.05 + Math.sin(this.clock * 7.3 + 1) * 0.04 * (0.4 + s.speed * 0.25);
    const { cape1, cape2, scarf1, scarf2, scarf3 } = this.rig.bones;
    if (cape1) cape1.rotation.set(this.capeLag * 0.75 + sway, 0, sway * 0.6);
    if (cape2) cape2.rotation.set(this.capeLag * 0.45 - sway, 0, 0);
    if (scarf1) scarf1.rotation.set(this.capeLag * 1.05 + 0.25 + sway, 0.25 + sway * 2, 0);
    if (scarf2) scarf2.rotation.set(0.12 + sway * 2.4, -sway * 3, 0);
    if (scarf3) scarf3.rotation.set(0.1 - sway * 3, sway * 4, 0);
  }
}

function add(a: Angles | undefined, b: Angles): Angles {
  const p = a ?? ZERO;
  return [p[0] + b[0], p[1] + b[1], p[2] + b[2]];
}
