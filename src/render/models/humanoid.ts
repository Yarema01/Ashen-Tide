import * as THREE from 'three';
import { HumanoidAnimator, type Stance } from '../anim/humanoid';
import type { ActorModel, ActorState, Gear } from './provider';
import { Rig, RigBuilder, rigTemplate, type RigTemplate } from './rig';
import { addWeapon, type BladeLine } from './weapons';

export interface HumanoidSpec {
  /** Overall size; 1 is about 1.8 m tall. */
  scale: number;
  /** Shoulder and limb thickness. */
  bulk: number;
  stance: Stance;
  skin: number;
  cloth: number;
  cloth2: number;
  plate: number;
  trim: number;
  head: 'hero' | 'sailor' | 'bandana' | 'bosun' | 'captain' | 'hood' | 'knight' | 'keeper' | 'smith' | 'alchemist' | 'trainer' | 'villager' | 'bark';
  hair?: number;
  eyes?: { color: number; glow: number };
  coat?: boolean;
  armor?: 'light' | 'medium' | 'heavy';
  scarf?: number;
  cape?: number;
  weaponR?: string;
  weaponL?: string;
  weaponScale?: number;
  shield?: 'hatch' | 'tower';
  extra?: (b: RigBuilder) => void;
}

function buildHumanoid(s: HumanoidSpec, gear?: Gear): { template: RigTemplate; blades: (BladeLine | null)[] } {
  const b = new RigBuilder();
  const k = s.bulk;
  b.joint('root', null, 0, 0.6, 0);
  b.joint('hips', 'root', 0, 0.32, 0);
  b.box(0.36 * k, 0.22, 0.26 * k, { color: s.cloth2, at: [0, 0.02, 0] });
  b.box(0.4 * k, 0.09, 0.3 * k, { color: 0x4b3727, at: [0, 0.12, 0] });
  b.box(0.1, 0.1, 0.04, { color: s.trim, at: [0, 0.12, 0.16 * k] });
  b.box(0.11, 0.13, 0.09, { color: 0x6b4c31, at: [0.19 * k, 0.04, 0.07], rot: [0, 0.6, 0.08] });
  if (s.coat) {
    b.box(0.5 * k, 0.5, 0.4 * k, { color: s.cloth, at: [0, -0.18, -0.02], taper: [0.72, 0.72], shade: 0.35 });
    b.box(0.13, 0.46, 0.03, { color: s.cloth2, at: [0, -0.16, 0.19 * k], rot: [-0.1, 0, 0] });
  }

  for (const [n, sd] of [['L', 1], ['R', -1]] as const) {
    b.joint(`leg${n}`, 'hips', 0.125 * sd * k, 0, 0);
    b.limb(0.19 * k, 0.46, 0.21 * k, { color: s.cloth2, at: [0, 0.03, 0], shade: 0.1 });
    b.joint(`shin${n}`, `leg${n}`, 0, -0.42, 0);
    b.limb(0.15 * k, 0.4, 0.17 * k, { color: 0x3d3029, at: [0, 0.02, 0] });
    b.box(0.17 * k, 0.12, 0.3 * k, { color: 0x33271f, at: [0, -0.42, 0.05] });
    b.box(0.18 * k, 0.07, 0.19 * k, { color: 0x574231, at: [0, -0.06, 0] });
    if (s.armor === 'heavy') b.box(0.19 * k, 0.26, 0.08, { color: s.plate, at: [0, -0.16, 0.08 * k] });
    if (s.armor && s.armor !== 'light') b.box(0.18 * k, 0.13, 0.1, { color: s.plate, at: [0, 0.0, 0.09 * k] });
  }

  b.joint('spine', 'hips', 0, 0.14, 0);
  b.box(0.38 * k, 0.5, 0.26 * k, { color: s.cloth, at: [0, 0.23, 0], taper: [1.28, 1.12], shade: 0.25 });
  if (s.armor === 'medium' || s.armor === 'heavy') {
    b.box(0.42 * k, 0.36, 0.3 * k, { color: s.plate, at: [0, 0.3, 0.005], taper: [1.18, 1.08], shade: 0.3 });
    b.box(0.07, 0.34, 0.03, { color: s.trim, at: [0, 0.29, 0.165 * k] });
  } else if (s.armor === 'light') {
    b.box(0.09, 0.62, 0.32 * k, { color: 0x6b4c31, at: [0, 0.24, 0], rot: [0, 0, 0.72] });
    b.box(0.07, 0.4, 0.02, { color: s.trim, at: [0.05, 0.2, 0.15 * k] });
  }
  b.box(0.17, 0.1, 0.17, { color: s.skin, at: [0, 0.5, 0] });

  for (const [n, sd] of [['L', 1], ['R', -1]] as const) {
    b.joint(`arm${n}`, 'spine', 0.31 * sd * k, 0.42, 0);
    b.ico(0.095 * k, 1, { color: s.cloth, at: [0, 0, 0], shade: 0.1 });
    b.limb(0.145 * k, 0.32, 0.155 * k, { color: s.cloth, at: [0, 0.05, 0], shade: 0.12 });
    if (s.armor === 'heavy') {
      b.box(0.3 * k, 0.15, 0.32 * k, { color: s.plate, at: [0.04 * sd, 0.07, 0], rot: [0, 0, -0.25 * sd], taper: [0.75, 0.75] });
      b.box(0.31 * k, 0.05, 0.33 * k, { color: s.trim, at: [0.045 * sd, 0.0, 0], rot: [0, 0, -0.25 * sd] });
    } else if (s.armor === 'medium' && n === 'L') b.box(0.24 * k, 0.13, 0.26 * k, { color: s.plate, at: [0.03 * sd, 0.07, 0], rot: [0, 0, -0.2 * sd], taper: [0.8, 0.8] });
    else b.box(0.17 * k, 0.12, 0.19 * k, { color: s.cloth2, at: [0, 0.02, 0] });
    b.joint(`fore${n}`, `arm${n}`, 0, -0.28, 0);
    b.limb(0.12 * k, 0.26, 0.125 * k, { color: s.armor ? 0x5d4631 : s.skin, at: [0, 0.02, 0] });
    if (s.armor && s.armor !== 'light') b.box(0.14 * k, 0.15, 0.14 * k, { color: s.plate, at: [0, -0.13, 0] });
    b.joint(`hand${n}`, `fore${n}`, 0, -0.29, 0);
    b.box(0.115 * k, 0.11, 0.115 * k, { color: s.head === 'knight' ? s.plate : s.skin, at: [0, 0, 0] });
    b.box(0.045, 0.06, 0.05, { color: s.head === 'knight' ? s.plate : s.skin, at: [-0.055 * sd * k, 0.005, 0.045] });
  }

  b.joint('head', 'spine', 0, 0.54, 0);
  buildHead(b, s);

  if (s.scarf !== undefined) {
    b.on('spine');
    b.torus(0.15, 0.065, 8, { color: s.scarf, at: [0, 0.5, 0.0], rot: [Math.PI / 2 - 0.12, 0, 0] });
    b.joint('scarf1', 'spine', 0.05, 0.5, -0.17);
    b.limb(0.17, 0.32, 0.035, { color: s.scarf, shade: 0.05 });
    b.joint('scarf2', 'scarf1', 0, -0.3, 0);
    b.limb(0.15, 0.32, 0.03, { color: s.scarf, shade: 0.05 });
    b.joint('scarf3', 'scarf2', 0, -0.3, 0);
    b.limb(0.12, 0.28, 0.025, { color: s.scarf, shade: 0.05 });
  }
  if (s.cape !== undefined) {
    b.joint('cape1', 'spine', 0, 0.45, -0.17 * k);
    b.limb(0.56 * k, 0.52, 0.035, { color: s.cape, shade: 0.1 });
    b.joint('cape2', 'cape1', 0, -0.5, 0);
    b.limb(0.62 * k, 0.5, 0.03, { color: s.cape, shade: 0.3 });
  }

  const blades: (BladeLine | null)[] = [null, null];
  const look = { glow: gear?.glow ?? null, level: gear?.level ?? 0 };
  const right = gear?.weapon ?? s.weaponR;
  const left = gear ? (gear.kind === 'twin' ? gear.weapon : undefined) : s.weaponL;
  if (right) {
    b.on('handR');
    blades[0] = addWeapon(b, right, look);
  }
  if (left) {
    b.on('handL');
    blades[1] = addWeapon(b, left, look);
  }
  if (s.shield) {
    b.joint('shield', 'foreL', 0.02, -0.16, 0);
    if (s.shield === 'hatch') {
      for (let i = -1; i <= 1; i++) b.box(0.08, 1, 0.27, { color: i ? 0x6f5539 : 0x7d6142, at: [0.12, 0.02, i * 0.28], shade: 0.2 });
      for (const y of [-0.3, 0.34]) b.box(0.05, 0.1, 0.84, { color: 0x454b50, at: [0.17, y, 0] });
      b.cone(0.1, 0.14, 5, { color: 0x5f666b, at: [0.2, 0.02, 0], rot: [0, 0, -Math.PI / 2] });
    } else {
      b.box(0.08, 1.25, 0.78, { color: s.plate, at: [0.13, -0.02, 0], shade: 0.35 });
      b.box(0.1, 1.05, 0.1, { color: s.trim, at: [0.15, 0, 0], glow: 0.35 });
      b.box(0.1, 0.1, 0.62, { color: s.trim, at: [0.15, 0.2, 0], glow: 0.35 });
    }
  }
  s.extra?.(b);
  return { template: b.finish(), blades };
}

function buildHead(b: RigBuilder, s: HumanoidSpec): void {
  const hair = s.hair ?? 0x2c2622;
  const face = (): void => {
    b.box(0.26, 0.28, 0.27, { color: s.skin, at: [0, 0.14, 0.01], taper: [1.05, 1.05], shade: 0.2 });
    b.box(0.045, 0.075, 0.045, { color: s.skin, at: [0, 0.11, 0.155], rot: [-0.25, 0, 0], shade: 0.1 });
    for (const x of [-1, 1]) {
      b.box(0.075, 0.022, 0.025, { color: hair, at: [0.065 * x, 0.195, 0.15], rot: [0, 0, -0.12 * x], shade: 0 });
      b.box(0.035, 0.07, 0.05, { color: s.skin, at: [0.14 * x, 0.14, 0], shade: 0.15 });
    }
    b.box(0.08, 0.018, 0.02, { color: 0x8a5648, at: [0, 0.055, 0.147], shade: 0, jitter: 0 });
  };
  const eyes = (y: number, z: number, w = 0.055, gap = 0.065): void => {
    const e = s.eyes ?? { color: 0x1d1a18, glow: 0 };
    for (const x of [-gap, gap]) b.box(w, 0.04, 0.02, { color: e.color, glow: e.glow, at: [x, y, z], jitter: 0, shade: 0 });
  };
  switch (s.head) {
    case 'hero':
      face();
      eyes(0.15, 0.152);
      b.lump(0.2, 1, 0.1, 3, { color: hair, at: [0, 0.24, -0.03], scale: [0.92, 0.72, 0.98] });
      b.box(0.29, 0.2, 0.1, { color: hair, at: [0, 0.14, -0.13] });
      b.box(0.07, 0.14, 0.05, { color: hair, at: [0.1, 0.23, 0.14], rot: [0.2, 0, 0.35] });
      b.box(0.07, 0.11, 0.05, { color: hair, at: [-0.05, 0.25, 0.15], rot: [0.2, 0, -0.3] });
      b.cone(0.06, 0.2, 4, { color: hair, at: [0, 0.22, -0.21], rot: [-1.9, 0, 0] });
      break;
    case 'sailor':
      face();
      eyes(0.15, 0.152, 0.06);
      b.box(0.17, 0.05, 0.03, { color: 0x2a3532, at: [0, 0.05, 0.145] });
      b.cyl(0.13, 0.17, 0.12, 7, { color: 0xb8bfb2, at: [0, 0.31, -0.02], rot: [-0.12, 0, 0.12] });
      for (let i = 0; i < 4; i++) b.box(0.035, 0.22 + (i % 2) * 0.1, 0.03, { color: 0x3f5f42, at: [-0.12 + i * 0.08, 0.13, -0.15], rot: [0.12, 0, (i - 1.5) * 0.12] });
      break;
    case 'bandana':
      face();
      eyes(0.15, 0.152, 0.06);
      b.lump(0.18, 0, 0.05, 1, { color: s.trim, at: [0, 0.25, -0.01], scale: [0.95, 0.55, 1] });
      b.box(0.08, 0.16, 0.03, { color: s.trim, at: [0.02, 0.18, -0.2], rot: [0.6, 0, 0.3] });
      break;
    case 'bosun':
      face();
      eyes(0.14, 0.152, 0.06);
      b.box(0.24, 0.16, 0.08, { color: 0x4b5f4d, at: [0, 0.03, 0.13], taper: [1.1, 1] });
      b.cyl(0.18, 0.19, 0.16, 7, { color: s.plate, at: [0, 0.31, 0] });
      b.cyl(0.25, 0.25, 0.03, 8, { color: s.plate, at: [0, 0.24, 0] });
      break;
    case 'captain':
      face();
      eyes(0.15, 0.152, 0.06);
      for (let i = 0; i < 5; i++) b.box(0.045, 0.24 + ((i * 7) % 3) * 0.05, 0.045, { color: 0x4d7a6c, at: [-0.1 + i * 0.05, -0.03, 0.13], rot: [-0.15, 0, (i - 2) * 0.1] });
      b.box(0.62, 0.04, 0.4, { color: 0x20313a, at: [0, 0.28, 0], rot: [0.05, 0, 0] });
      b.box(0.6, 0.18, 0.05, { color: 0x20313a, at: [0, 0.37, 0.13], rot: [-0.3, 0, 0], taper: [0.55, 1] });
      b.box(0.6, 0.18, 0.05, { color: 0x20313a, at: [0, 0.37, -0.13], rot: [0.3, 0, 0], taper: [0.55, 1] });
      b.box(0.62, 0.035, 0.05, { color: s.trim, at: [0, 0.3, 0.17] });
      b.ico(0.05, 0, { color: 0xd9d2bd, at: [0, 0.38, 0.17] });
      break;
    case 'hood':
      b.box(0.2, 0.22, 0.2, { color: 0x15181a, at: [0, 0.13, 0.03] });
      eyes(0.15, 0.137, 0.05, 0.05);
      b.lump(0.23, 1, 0.05, 6, { color: s.cloth, at: [0, 0.18, -0.03], scale: [0.95, 1, 0.92] });
      b.box(0.17, 0.2, 0.1, { color: 0x15181a, at: [0, 0.14, 0.135], jitter: 0 });
      eyes(0.15, 0.19, 0.045, 0.045);
      b.cone(0.12, 0.26, 5, { color: s.cloth, at: [0, 0.34, -0.14], rot: [-1, 0, 0] });
      break;
    case 'knight':
      b.box(0.28, 0.32, 0.3, { color: s.plate, at: [0, 0.15, 0], taper: [0.86, 0.88], shade: 0.3 });
      b.box(0.24, 0.035, 0.03, { color: s.eyes?.color ?? 0xffffff, glow: s.eyes?.glow ?? 1, at: [0, 0.17, 0.15], jitter: 0, shade: 0 });
      b.box(0.035, 0.2, 0.05, { color: s.trim, at: [0, 0.12, 0.155] });
      for (const x of [-1, 1]) b.cone(0.05, 0.28, 4, { color: s.plate, at: [0.14 * x, 0.36, -0.03], rot: [-0.3, 0, -0.35 * x] });
      break;
    case 'keeper':
      b.box(0.23, 0.26, 0.23, { color: 0x1a1614, at: [0, 0.14, 0], jitter: 0 });
      eyes(0.16, 0.12, 0.055, 0.055);
      b.box(0.3, 0.13, 0.31, { color: s.plate, at: [0, 0.29, 0], taper: [0.7, 0.7] });
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        b.cone(0.03, 0.26, 4, { color: s.trim, glow: 1.1, at: [Math.sin(a) * 0.15, 0.42, Math.cos(a) * 0.15], rot: [Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35] });
      }
      b.box(0.31, 0.1, 0.06, { color: s.plate, at: [0, 0.02, 0.13] });
      break;
    case 'smith':
      face();
      eyes(0.16, 0.152);
      b.box(0.29, 0.22, 0.14, { color: hair, at: [0, 0.0, 0.11], taper: [1.05, 1.1] });
      b.box(0.28, 0.06, 0.29, { color: hair, at: [0, 0.27, -0.02] });
      break;
    case 'alchemist':
      face();
      eyes(0.15, 0.152);
      b.lump(0.2, 1, 0.06, 2, { color: hair, at: [0, 0.22, -0.04], scale: [1, 0.8, 1] });
      b.ico(0.12, 0, { color: hair, at: [0, 0.36, -0.12] });
      for (const x of [-0.065, 0.065]) b.torus(0.04, 0.01, 6, { color: s.trim, at: [x, 0.15, 0.16] });
      break;
    case 'trainer':
      face();
      eyes(0.15, 0.152);
      b.box(0.29, 0.07, 0.29, { color: hair, at: [0, 0.28, -0.01], taper: [0.8, 0.8] });
      b.box(0.3, 0.05, 0.3, { color: s.trim, at: [0, 0.22, 0] });
      b.box(0.02, 0.17, 0.02, { color: 0xc98d7d, at: [0.08, 0.13, 0.15] });
      break;
    case 'bark':
      b.lump(0.24, 1, 0.09, 4, { color: s.plate, at: [0, 0.14, 0], scale: [1, 1.15, 0.95], shade: 0.35 });
      b.box(0.28, 0.09, 0.08, { color: s.cloth2, at: [0, 0.22, 0.17] });
      eyes(0.14, 0.215, 0.06, 0.08);
      b.box(0.2, 0.05, 0.05, { color: s.cloth2, at: [0, 0.0, 0.18] });
      for (const x of [-1, 1]) {
        b.cone(0.05, 0.46, 4, { color: s.plate, at: [0.2 * x, 0.4, -0.02], rot: [-0.2, 0, -0.6 * x] });
        b.cone(0.03, 0.26, 4, { color: s.plate, at: [0.32 * x, 0.42, 0.02], rot: [0.3, 0, -1.2 * x] });
      }
      b.lump(0.2, 0, 0.1, 6, { color: s.trim, at: [0, 0.34, -0.03], scale: [1.1, 0.5, 1] });
      break;
    case 'villager':
      face();
      eyes(0.15, 0.152);
      b.cone(0.3, 0.22, 7, { color: s.trim, at: [0, 0.34, 0] });
      break;
  }
}

class HumanoidModel implements ActorModel {
  readonly root: THREE.Object3D;
  readonly height: number;
  readonly uniforms;
  private readonly rig: Rig;
  private readonly anim: HumanoidAnimator;

  constructor(
    spec: HumanoidSpec,
    built: { template: RigTemplate; blades: (BladeLine | null)[] },
    private readonly blades = built.blades,
    gear?: Gear,
  ) {
    this.rig = new Rig(built.template);
    this.root = this.rig.root;
    this.uniforms = this.rig.uniforms;
    this.rig.mesh.scale.setScalar(spec.scale);
    if (spec.weaponScale) {
      this.rig.bones.handR.scale.setScalar(spec.weaponScale);
      this.rig.bones.handL.scale.setScalar(spec.weaponScale);
    }
    this.height = 1.8 * spec.scale;
    const stance: Stance = gear ? (gear.kind === 'twin' ? 'twin' : gear.kind === 'great' ? 'great' : gear.kind === 'harpoon' || gear.kind === 'spear' ? 'spear' : 'sword') : spec.stance;
    this.anim = new HumanoidAnimator(this.rig, stance, spec.scale > 1.2 ? 1.25 : 1);
  }

  update(dt: number, s: ActorState): void {
    this.anim.update(dt, s);
    if (this.rig.bones.shield) this.rig.bones.shield.scale.setScalar(s.shield ? 1 : 0.0001);
    this.rig.mesh.position.y = s.lift;
  }

  blade(hand: 0 | 1, base: THREE.Vector3, tip: THREE.Vector3): boolean {
    const line = this.blades[hand];
    if (!line) return false;
    const bone = this.rig.bones[hand === 0 ? 'handR' : 'handL'];
    bone.updateWorldMatrix(true, false);
    base.set(...line.base).applyMatrix4(bone.matrixWorld);
    tip.set(...line.tip).applyMatrix4(bone.matrixWorld);
    return true;
  }

  dispose(): void {
    this.rig.dispose();
  }
}

const built = new Map<string, ReturnType<typeof buildHumanoid>>();

export function humanoid(id: string, spec: HumanoidSpec, gear?: Gear): ActorModel {
  const key = gear ? `${id}|${JSON.stringify(gear)}` : id;
  let b = built.get(key);
  if (!b) {
    b = buildHumanoid(spec, gear);
    rigTemplate(key, () => b!.template);
    built.set(key, b);
  }
  return new HumanoidModel(spec, b, b.blades, gear);
}
