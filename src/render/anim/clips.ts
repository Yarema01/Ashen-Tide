/** Key poses for humanoid attacks. Angles are radians [x, y, z] in YXZ order; the arm hangs along -y at rest. */
export type Angles = [number, number, number];
export type Pose = Partial<Record<string, Angles>> & {
  /** Offset of the whole body. */
  shift?: Angles;
};

export interface Clip {
  wind: Pose;
  strike: Pose;
  /** Easing of the swing itself. */
  snap?: 'out' | 'linear' | 'in';
  /** Whole-body turns during the swing. */
  spin?: number;
  /** Which hands leave trails: 1 right, 2 left, 3 both. */
  trail: 0 | 1 | 2 | 3;
}

const stepL: Pose = { legL: [-0.75, 0, 0.04], shinL: [0.7, 0, 0], legR: [0.55, 0, -0.06], shinR: [0.25, 0, 0] };
const stepR: Pose = { legR: [-0.75, 0, -0.04], shinR: [0.7, 0, 0], legL: [0.55, 0, 0.06], shinL: [0.25, 0, 0] };
const wide: Pose = { legL: [-0.45, 0, 0.22], shinL: [0.6, 0, 0], legR: [0.3, 0, -0.22], shinR: [0.4, 0, 0] };

/** Left arm that joins the right on a two-handed grip. */
const both = (x: number, y: number): Pose => ({ armL: [x, y - 0.55, 0], foreL: [-0.35, 0, 0] });

export const CLIPS: Record<string, Clip> = {
  slashR: {
    wind: { ...stepR, spine: [0.08, -0.75, 0], head: [0, 0.6, 0], armR: [-1.55, -1.25, 0], foreR: [-0.7, 0, 0], handR: [1.25, 0, 0], armL: [-0.5, -0.5, 0.3], foreL: [-0.9, 0, 0], shift: [0, -0.05, -0.08] },
    strike: { ...stepL, spine: [0.22, 0.8, 0], head: [0, -0.6, 0], armR: [-1.3, 1.2, 0], foreR: [-0.12, 0, 0], handR: [1.5, 0, 0], armL: [0.5, 0.3, 0.5], foreL: [-0.6, 0, 0], shift: [0, -0.12, 0.12] },
    snap: 'out', trail: 1,
  },
  slashL: {
    wind: { ...stepL, spine: [0.08, 0.8, 0], head: [0, -0.6, 0], armR: [-1.5, 1.25, 0], foreR: [-0.7, 0, 0], handR: [1.25, 0, 0], armL: [0.2, 0, 0.5], foreL: [-0.7, 0, 0], shift: [0, -0.06, 0] },
    strike: { ...stepR, spine: [0.22, -0.8, 0], head: [0, 0.6, 0], armR: [-1.3, -1.2, 0], foreR: [-0.12, 0, 0], handR: [1.5, 0, 0], armL: [-0.7, -0.4, 0.2], foreL: [-0.8, 0, 0], shift: [0, -0.12, 0.12] },
    snap: 'out', trail: 1,
  },
  overhead: {
    wind: { ...stepR, spine: [-0.3, -0.25, 0], head: [0.15, 0.2, 0], armR: [-2.85, 0.1, 0], foreR: [-0.75, 0, 0], handR: [1.1, 0, 0], ...both(-2.7, 0.2), shift: [0, 0.05, -0.1] },
    strike: { ...stepL, spine: [0.62, 0.15, 0], head: [-0.4, 0, 0], armR: [-0.75, 0.1, 0], foreR: [-0.1, 0, 0], handR: [1.15, 0, 0], ...both(-0.7, 0.2), shift: [0, -0.2, 0.2] },
    snap: 'in', trail: 1,
  },
  spin: {
    wind: { ...wide, spine: [0.15, -0.9, 0], armR: [-1.45, -1.1, 0], foreR: [-0.3, 0, 0], handR: [1.45, 0, 0], armL: [-0.4, 0, 0.6], foreL: [-0.8, 0, 0], shift: [0, -0.16, 0] },
    strike: { ...wide, spine: [0.2, 0.35, 0], armR: [-1.45, -0.5, 0], foreR: [-0.05, 0, 0], handR: [1.55, 0, 0], armL: [-0.9, 0.6, 0.6], foreL: [-0.3, 0, 0], shift: [0, -0.18, 0.1] },
    snap: 'out', spin: 1, trail: 1,
  },
  thrust: {
    wind: { ...stepR, spine: [0.12, -0.9, 0], head: [0, 0.8, 0], armR: [0.75, -0.2, 0], foreR: [-2.1, 0, 0], handR: [1.35, 0, 0], armL: [-1.2, 0.1, 0.1], foreL: [-0.4, 0, 0], shift: [0, -0.12, -0.18] },
    strike: { legL: [-1.05, 0, 0.04], shinL: [0.95, 0, 0], legR: [0.85, 0, -0.06], shinR: [0.1, 0, 0], spine: [0.4, 0.55, 0], head: [-0.2, -0.45, 0], armR: [-1.65, -0.45, 0], foreR: [0, 0, 0], handR: [1.6, 0, 0], armL: [0.6, 0, 0.5], foreL: [-0.4, 0, 0], shift: [0, -0.22, 0.32] },
    snap: 'out', trail: 1,
  },
  counter: {
    wind: { ...stepR, spine: [0.2, 0.9, 0], head: [0, -0.6, 0], armR: [-1.3, 1.3, 0], foreR: [-0.9, 0, 0], handR: [1.2, 0, 0], armL: [0.2, 0, 0.5], foreL: [-0.7, 0, 0], shift: [0, -0.16, 0] },
    strike: { ...stepL, spine: [0.3, -0.85, 0], armR: [-1.4, -1.35, 0], foreR: [0, 0, 0], handR: [1.55, 0, 0], armL: [-0.6, 0, 0.6], foreL: [-0.4, 0, 0], shift: [0, -0.2, 0.2] },
    snap: 'out', spin: -1, trail: 1,
  },

  // ---------------------------------------------------------------- twin blades
  twinR: {
    wind: { ...stepR, spine: [0.15, -0.6, 0], head: [0, 0.5, 0], armR: [-1.5, -1.1, 0], foreR: [-0.8, 0, 0], handR: [1.2, 0, 0], armL: [-0.9, 0.2, 0.1], foreL: [-1.3, 0, 0], handL: [0.8, 0, 0] },
    strike: { ...stepL, spine: [0.3, 0.7, 0], head: [0, -0.5, 0], armR: [-1.35, 1.1, 0], foreR: [-0.1, 0, 0], handR: [1.5, 0, 0], armL: [0.5, 0, 0.4], foreL: [-1.2, 0, 0], handL: [1.2, 0, 0], shift: [0, -0.12, 0.14] },
    snap: 'out', trail: 1,
  },
  twinL: {
    wind: { ...stepL, spine: [0.15, 0.6, 0], head: [0, -0.5, 0], armL: [-1.5, 1.1, 0], foreL: [-0.8, 0, 0], handL: [1.2, 0, 0], armR: [-0.9, -0.2, -0.1], foreR: [-1.3, 0, 0], handR: [0.8, 0, 0] },
    strike: { ...stepR, spine: [0.3, -0.7, 0], head: [0, 0.5, 0], armL: [-1.35, -1.1, 0], foreL: [-0.1, 0, 0], handL: [1.5, 0, 0], armR: [0.5, 0, -0.4], foreR: [-1.2, 0, 0], handR: [1.2, 0, 0], shift: [0, -0.12, 0.14] },
    snap: 'out', trail: 2,
  },
  twinCross: {
    wind: { ...stepR, spine: [-0.15, 0, 0], armR: [-1.9, -1.3, 0], foreR: [-0.5, 0, 0], handR: [1.3, 0, 0], armL: [-1.9, 1.3, 0], foreL: [-0.5, 0, 0], handL: [1.3, 0, 0], shift: [0, 0, -0.05] },
    strike: { ...stepL, spine: [0.45, 0, 0], head: [-0.3, 0, 0], armR: [-1.1, 0.95, 0], foreR: [-0.1, 0, 0], handR: [1.5, 0, 0], armL: [-1.1, -0.95, 0], foreL: [-0.1, 0, 0], handL: [1.5, 0, 0], shift: [0, -0.16, 0.2] },
    snap: 'out', trail: 3,
  },
  twinStab: {
    wind: { ...stepR, spine: [0.1, -0.3, 0], armR: [0.8, -0.1, 0], foreR: [-2.1, 0, 0], handR: [1.3, 0, 0], armL: [0.8, 0.1, 0], foreL: [-2.1, 0, 0], handL: [1.3, 0, 0], shift: [0, -0.1, -0.12] },
    strike: { legL: [-1, 0, 0.04], shinL: [0.9, 0, 0], legR: [0.8, 0, -0.06], shinR: [0.1, 0, 0], spine: [0.55, 0.1, 0], head: [-0.4, 0, 0], armR: [-1.9, 0.12, 0], foreR: [0, 0, 0], handR: [1.6, 0, 0], armL: [-1.9, -0.12, 0], foreL: [0, 0, 0], handL: [1.6, 0, 0], shift: [0, -0.22, 0.34] },
    snap: 'out', trail: 3,
  },
  twinSpin: {
    wind: { ...wide, spine: [0.1, -0.7, 0], armR: [-1.4, -1, 0], foreR: [-0.3, 0, 0], handR: [1.45, 0, 0], armL: [-1.2, -0.7, 0], foreL: [-1, 0, 0], handL: [1.2, 0, 0], shift: [0, -0.14, 0] },
    strike: { ...wide, spine: [0.2, 0, 0], armR: [-1.45, -1.3, 0], foreR: [0, 0, 0], handR: [1.55, 0, 0], armL: [-1.45, 1.3, 0], foreL: [0, 0, 0], handL: [1.55, 0, 0], shift: [0, -0.16, 0.05] },
    snap: 'linear', spin: 2, trail: 3,
  },
  twinFlurry: {
    wind: { ...stepR, spine: [0.2, -0.4, 0], armR: [0.5, -0.2, 0], foreR: [-1.9, 0, 0], handR: [1.3, 0, 0], armL: [0.5, 0.2, 0], foreL: [-1.9, 0, 0], handL: [1.3, 0, 0], shift: [0, -0.12, -0.05] },
    strike: { ...stepL, spine: [0.45, 0.2, 0], head: [-0.3, 0, 0], armR: [-1.6, 0.2, 0], foreR: [-0.1, 0, 0], handR: [1.5, 0, 0], armL: [-1.6, -0.2, 0], foreL: [-0.1, 0, 0], handL: [1.5, 0, 0], shift: [0, -0.16, 0.2] },
    snap: 'linear', trail: 3,
  },

  // ---------------------------------------------------------------- greatsword
  greatR: {
    wind: { ...stepR, spine: [0.1, -1.15, 0], head: [0, 0.9, 0], armR: [-1.35, -1.15, 0], foreR: [-0.35, 0, 0], handR: [1.4, 0, 0], armL: [-1.35, -0.95, 0], foreL: [-0.5, 0, 0], shift: [0, -0.1, -0.12] },
    strike: { ...stepL, spine: [0.3, 1.1, 0], head: [0, -0.8, 0], armR: [-1.25, 0.95, 0], foreR: [-0.05, 0, 0], handR: [1.5, 0, 0], armL: [-1.2, 0.45, 0], foreL: [-0.35, 0, 0], shift: [0, -0.2, 0.2] },
    snap: 'out', trail: 1,
  },
  greatL: {
    wind: { ...stepL, spine: [0.1, 1.15, 0], head: [0, -0.9, 0], armR: [-1.3, 1.05, 0], foreR: [-0.35, 0, 0], handR: [1.4, 0, 0], armL: [-1.3, 0.65, 0], foreL: [-0.4, 0, 0], shift: [0, -0.1, -0.12] },
    strike: { ...stepR, spine: [0.3, -1.1, 0], head: [0, 0.8, 0], armR: [-1.25, -1.1, 0], foreR: [-0.05, 0, 0], handR: [1.5, 0, 0], armL: [-1.25, -1.1, 0], foreL: [-0.3, 0, 0], shift: [0, -0.2, 0.2] },
    snap: 'out', trail: 1,
  },
  greatSpin: {
    wind: { ...wide, spine: [0.1, -1.2, 0], head: [0, 0.9, 0], armR: [-1.4, -1, 0], foreR: [-0.2, 0, 0], handR: [1.45, 0, 0], armL: [-1.4, -1.1, 0], foreL: [-0.4, 0, 0], shift: [0, -0.22, 0] },
    strike: { ...wide, spine: [0.2, 0.3, 0], armR: [-1.45, 0, 0], foreR: [0, 0, 0], handR: [1.55, 0, 0], armL: [-1.4, -0.5, 0], foreL: [-0.2, 0, 0], shift: [0, -0.22, 0.1] },
    snap: 'out', spin: 1, trail: 1,
  },
  greatSlam: {
    wind: { ...stepR, spine: [-0.45, -0.1, 0], head: [0.3, 0, 0], armR: [-2.9, 0.15, 0], foreR: [-0.6, 0, 0], handR: [0.95, 0, 0], armL: [-2.9, -0.35, 0], foreL: [-0.6, 0, 0], shift: [0, 0.16, -0.12] },
    strike: { legL: [-1.15, 0, 0.1], shinL: [1.35, 0, 0], legR: [0.5, 0, -0.1], shinR: [0.9, 0, 0], spine: [0.95, 0, 0], head: [-0.6, 0, 0], armR: [-0.95, 0.15, 0], foreR: [0, 0, 0], handR: [1.45, 0, 0], armL: [-0.95, -0.35, 0], foreL: [0, 0, 0], shift: [0, -0.42, 0.3] },
    snap: 'in', trail: 1,
  },
};
Object.assign(CLIPS, {
  spearStab: {
    wind: { ...stepR, spine: [0.1, -1, 0], head: [0, 0.9, 0], armR: [0.7, -0.1, -0.1], foreR: [-1.9, 0, 0], handR: [1.25, 0, 0], armL: [-1.35, 0.45, 0], foreL: [-0.35, 0, 0], shift: [0, -0.1, -0.16] },
    strike: { ...stepL, spine: [0.3, 0.35, 0], head: [-0.15, -0.3, 0], armR: [-1.5, -0.3, 0], foreR: [-0.05, 0, 0], handR: [1.55, 0, 0], armL: [-1.2, -0.3, 0], foreL: [-0.6, 0, 0], shift: [0, -0.18, 0.26] },
    snap: 'out', trail: 1,
  },
  spearStab2: {
    wind: { ...stepL, spine: [-0.05, -0.7, 0], head: [0.05, 0.6, 0], armR: [-1.7, -0.5, -0.2], foreR: [-1.9, 0, 0], handR: [2, 0, 0], armL: [-1.5, 0.4, 0], foreL: [-0.3, 0, 0], shift: [0, 0, -0.14] },
    strike: { ...stepR, spine: [0.45, 0.45, 0], head: [-0.25, -0.4, 0], armR: [-1.4, -0.25, 0], foreR: [-0.05, 0, 0], handR: [1.35, 0, 0], armL: [-1.1, -0.3, 0], foreL: [-0.6, 0, 0], shift: [0, -0.16, 0.28] },
    snap: 'out', trail: 1,
  },
  spearSweep: {
    wind: { ...wide, spine: [0.1, -1.05, 0], head: [0, 0.85, 0], armR: [-1.35, -1.1, 0], foreR: [-0.35, 0, 0], handR: [1.5, 0, 0], armL: [-1.1, 0.1, 0], foreL: [-0.9, 0, 0], shift: [0, -0.16, -0.05] },
    strike: { ...wide, spine: [0.2, 1.05, 0], head: [0, -0.8, 0], armR: [-1.25, 0.95, 0], foreR: [-0.05, 0, 0], handR: [1.55, 0, 0], armL: [-0.5, 0.2, 0.5], foreL: [-0.8, 0, 0], shift: [0, -0.2, 0.14] },
    snap: 'out', trail: 1,
  },
  throw: {
    wind: { ...stepR, spine: [-0.15, -1, 0], head: [0, 0.85, 0], armR: [-2.5, -0.7, 0], foreR: [-0.9, 0, 0], handR: [1.9, 0, 0], armL: [-1.5, 0.5, 0], foreL: [-0.1, 0, 0], shift: [0, 0, -0.14] },
    strike: { ...stepL, spine: [0.5, 0.7, 0], head: [-0.2, -0.5, 0], armR: [-1.2, 0.4, 0], foreR: [-0.1, 0, 0], handR: [1.2, 0, 0], armL: [0.6, 0, 0.4], foreL: [-0.5, 0, 0], shift: [0, -0.12, 0.2] },
    snap: 'out', trail: 0,
  },
  pistol: {
    wind: { ...stepL, spine: [0, 0.75, 0], head: [0, -0.7, 0], armL: [-1.55, -0.75, 0], foreL: [0, 0, 0], handL: [0, 0, 0], armR: [0.3, 0, -0.5], foreR: [-0.5, 0, 0], handR: [1.4, 0, 0] },
    strike: { ...stepL, spine: [-0.12, 0.7, 0], head: [0, -0.6, 0], armL: [-2.1, -0.75, 0], foreL: [-0.2, 0, 0], armR: [0.3, 0, -0.6], foreR: [-0.5, 0, 0], handR: [1.4, 0, 0], shift: [0, 0, -0.12] },
    snap: 'out', trail: 0,
  },
  shoot: {
    wind: { ...wide, spine: [0.02, -1.15, 0], head: [0, 1.05, 0], armL: [-1.55, 1.15, 0], foreL: [0, 0, 0], handL: [0, 0, 0], armR: [-1.45, 0.55, 0], foreR: [-2.25, 0, 0], handR: [0, 0, 0], shift: [0, -0.06, -0.05] },
    strike: { ...wide, spine: [0.0, -1.2, 0], head: [0, 1.1, 0], armL: [-1.5, 1.2, 0], foreL: [0, 0, 0], handL: [0, 0, 0], armR: [-1.2, -0.7, 0], foreR: [-1.2, 0, 0], handR: [0, 0, 0], shift: [0, -0.06, -0.1] },
    snap: 'out', trail: 0,
  },
  bash: {
    wind: { ...stepR, spine: [0.15, 0.7, 0], head: [0, -0.6, 0], armL: [-0.6, 0.5, 0], foreL: [-1.6, 0, 0], armR: [0.3, 0, -0.4], foreR: [-0.9, 0, 0], shift: [0, -0.14, -0.15] },
    strike: { ...stepL, spine: [0.4, -0.5, 0], head: [-0.2, 0.4, 0], armL: [-1.4, 0.1, 0], foreL: [-0.6, 0, 0], armR: [0.6, 0, -0.5], foreR: [-0.7, 0, 0], shift: [0, -0.18, 0.25] },
    snap: 'out', trail: 0,
  },
  raise: {
    wind: { ...wide, spine: [-0.1, 0, 0], head: [0.1, 0, 0], armR: [-0.7, -0.5, -0.4], foreR: [-0.7, 0, 0], handR: [1, 0, 0], armL: [-0.7, 0.5, 0.4], foreL: [-0.7, 0, 0], shift: [0, -0.14, 0] },
    strike: { ...wide, spine: [-0.35, 0, 0], head: [-0.3, 0, 0], armR: [-2.7, 0.2, -0.5], foreR: [-0.1, 0, 0], handR: [0.4, 0, 0], armL: [-2.7, -0.2, 0.5], foreL: [-0.1, 0, 0], shift: [0, 0.08, 0] },
    snap: 'out', trail: 0,
  },
} satisfies Record<string, Clip>);
/** Enemy move names that share a swing with the hero. */
Object.assign(CLIPS, { chop: CLIPS.overhead, swipeR: CLIPS.slashR, swipeL: CLIPS.slashL, slam: CLIPS.greatSlam });

/**
 * The blade starts moving just before the hit counts, so the hit pause freezes it on the target and
 * not above it. Downward blows ('in') are nearly finished by then, wide cuts are part way through.
 */
export function swingTime(anim: string, phase: 'windup' | 'active' | 'recovery', t: number, windup: number, active: number): { phase: 'windup' | 'active' | 'recovery'; t: number } {
  const clip = CLIPS[anim];
  if (anim === 'twinFlurry' || phase === 'recovery') return { phase, t: t / (phase === 'windup' ? windup : phase === 'active' ? active : 1) };
  // Creatures pose themselves and have no clip, but follow the same timing.
  const chop = clip?.snap === 'in';
  const lead = Math.min(windup * 0.5, chop ? 0.1 : 0.055);
  const whole = chop ? lead + 0.012 : lead + active;
  if (phase === 'windup') return t < windup - lead ? { phase, t: t / (windup - lead) } : { phase: 'active', t: (t - windup + lead) / whole };
  return { phase, t: (t + lead) / whole };
}
