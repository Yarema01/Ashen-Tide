import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { ease, TAU } from '../../core/math';
import generalUrl from '../../assets/kaykit/anim-general.glb?inline';
import meleeUrl from '../../assets/kaykit/anim-combatmelee.glb?inline';
import advancedUrl from '../../assets/kaykit/anim-movementadvanced.glb?inline';
import basicUrl from '../../assets/kaykit/anim-movementbasic.glb?inline';
import knightUrl from '../../assets/kaykit/knight.glb?inline';
import rogueUrl from '../../assets/kaykit/rogue.glb?inline';
import { makeLit, type CharacterUniforms } from '../materials';
import type { ActorModel, ActorState, Gear } from './provider';
import { RigBuilder } from './rig';
import { addWeapon, type BladeLine } from './weapons';

// ---------------------------------------------------------------- numbers to tune
/** false brings back the old hero made from simple shapes. */
export const KAYKIT_HERO = true;
/** Height of the hero in metres. */
const HEIGHT = 1.85;
/** Size of the weapon in their hand: 1 is the size it was on the old hero. */
const WEAPON_SIZE = 1.15;
/** Seconds to blend from one movement into the next. */
const BLEND = 0.12;
/** Metres covered by one walking and one running cycle: raise them if the feet move too fast. */
const WALK_STRIDE = 1.9;
const RUN_STRIDE = 3.6;
/** Dodge roll: height of the point the body turns around, and how tightly it curls (0 = not at all). */
const ROLL_CENTRE = 0.8;
const ROLL_TUCK = 1;
/** Rounded parts the hero rolls on, so it stays on the floor: bone, distance along it (model units) and thickness (metres). */
const BULK: [string, number, number][] = [['head', 0.5, 0.45], ['chest', 0, 0.36], ['hips', 0, 0.3], ['toesl', 0, 0.08], ['toesr', 0, 0.08]];
/** How long a spear is drawn back while charging, as a part of the stab movement. */
const SPEAR_DRAW = 0.18;
/** Stabs in one twin-blade flurry: keep it the same as `hits` of that move in data/weapons.ts. */
const FLURRY_HITS = 7;
/** Bones that curl up during a roll, and how far each bends (radians). */
const TUCK: [string, number][] = [['upperlegl', -1.7], ['upperlegr', -1.5], ['lowerlegl', 2], ['lowerlegr', 2], ['spine', 0.6], ['chest', 0.4], ['head', 0.5]];

/** Which movement each of the game's attacks uses. */
const ATTACKS: Record<string, string> = {
  slashR: 'Melee_1H_Attack_Slice_Horizontal', slashL: 'Melee_1H_Attack_Slice_Diagonal', overhead: 'Melee_1H_Attack_Chop',
  thrust: 'Melee_1H_Attack_Stab', counter: 'Melee_1H_Attack_Slice_Diagonal', spin: 'Melee_2H_Attack_Spin',
  twinR: 'Melee_Dualwield_Attack_Slice', twinL: 'Melee_Dualwield_Attack_Chop', twinCross: 'Melee_Dualwield_Attack_Chop',
  twinStab: 'Melee_Dualwield_Attack_Stab', twinSpin: 'Melee_2H_Attack_Spin', twinFlurry: 'Melee_Dualwield_Attack_Stab',
  greatR: 'Melee_2H_Attack_Slice', greatL: 'Melee_2H_Attack_Slice', greatSpin: 'Melee_2H_Attack_Spin', greatSlam: 'Melee_2H_Attack_Chop',
  spearStab: 'Melee_2H_Attack_Stab', spearStab2: 'Melee_2H_Attack_Stab', spearSweep: 'Melee_2H_Attack_Slice', throw: 'Throw',
};

const clips = new Map<string, THREE.AnimationClip>();
/** For each attack clip, the moment (0..1) at which the hand moves fastest: that is when the blow lands. */
const strikes = new Map<string, number>();
let bodies: { knight: GLTF; rogue: GLTF } | null = null;

function parse(url: string): Promise<GLTF> {
  const text = atob(url.slice(url.indexOf(',') + 1));
  const bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
  return new GLTFLoader().parseAsync(bytes.buffer, '');
}

function findStrikes(body: GLTF): void {
  const scene = clone(body.scene);
  const hand = scene.getObjectByName('handslotr')!;
  const mixer = new THREE.AnimationMixer(scene);
  const at = new THREE.Vector3();
  const before = new THREE.Vector3();
  const STEPS = 40;
  for (const name of new Set(Object.values(ATTACKS))) {
    const clip = clips.get(name)!;
    const action = mixer.clipAction(clip);
    action.play();
    let best = 0.45;
    let speed = 0;
    for (let i = 0; i <= STEPS; i++) {
      mixer.setTime((i / STEPS) * clip.duration * 0.999);
      scene.updateMatrixWorld(true);
      hand.getWorldPosition(at);
      const v = i ? at.distanceTo(before) : 0;
      if (v > speed) {
        speed = v;
        best = (i - 0.5) / STEPS;
      }
      before.copy(at);
    }
    action.stop();
    strikes.set(name, THREE.MathUtils.clamp(best, 0.15, 0.8));
  }
}

/** Reads the models that are packed into the game. Call once before the hero is made. */
export async function loadKayKit(): Promise<void> {
  const [knight, rogue, ...animations] = await Promise.all([knightUrl, rogueUrl, generalUrl, basicUrl, advancedUrl, meleeUrl].map(parse));
  for (const file of animations) for (const clip of file.animations) clips.set(clip.name, clip);
  findStrikes(knight);
  bodies = { knight, rogue };
}

export const kayKitReady = (): boolean => KAYKIT_HERO && bodies !== null;

interface Pose {
  clip: string;
  /** Seconds into the clip. */
  at: number;
}

const AXIS = new THREE.Vector3();
const POINT = new THREE.Vector3();

class KayKitHero implements ActorModel {
  readonly root = new THREE.Group();
  readonly height = HEIGHT;
  readonly uniforms: CharacterUniforms;
  private readonly body: THREE.Object3D;
  private readonly mixer: THREE.AnimationMixer;
  private readonly materials: THREE.Material[] = [];
  private readonly weapons: THREE.Mesh[] = [];
  private readonly lines: (BladeLine | null)[] = [null, null];
  private readonly heavyStance: boolean;
  private readonly polearm: boolean;
  private readonly tuck: { bone: THREE.Object3D; angle: number; before: THREE.Quaternion }[];
  private tucked = false;
  /** Where in its movement a charge is holding, so the release carries on from there. */
  private held = 0;
  private current: THREE.AnimationAction | null = null;
  private clock = 0;
  private stride = 0;

  constructor(gear?: Gear) {
    // Light armour is the traveller, anything heavier the knight.
    const source = gear && gear.armor.weight !== 'light' ? bodies!.knight : bodies!.rogue;
    this.body = clone(source.scene);
    this.heavyStance = gear?.kind === 'great' || gear?.kind === 'spear' || gear?.kind === 'harpoon';

    this.polearm = gear?.kind === 'spear' || gear?.kind === 'harpoon';
    this.tuck = TUCK.map(([name, angle]) => ({ bone: this.body.getObjectByName(name)!, angle, before: new THREE.Quaternion() }));

    const skin = makeLit({ character: true });
    this.uniforms = skin.userData.own as CharacterUniforms;
    this.materials.push(skin);
    this.body.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(this.body);
    this.body.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      skin.map = (o.material as THREE.MeshStandardMaterial).map;
      o.material = skin;
      o.castShadow = true;
      o.receiveShadow = true;
      o.frustumCulled = false;
    });
    skin.vertexColors = false;
    skin.flatShading = false;
    const size = HEIGHT / (box.max.y - box.min.y);
    this.body.scale.setScalar(size);
    this.root.add(this.body);
    this.mixer = new THREE.AnimationMixer(this.body);

    const right = gear?.weapon ?? 'longsword';
    const left = gear?.kind === 'twin' ? gear.weapon : undefined;
    const look = { glow: gear?.glow ?? null, level: gear?.level ?? 0 };
    const metal = makeLit({ character: true }, this.uniforms);
    this.materials.push(metal);
    [right, left].forEach((id, hand) => {
      if (!id) return;
      const b = new RigBuilder();
      b.joint('root', null, 0, 0, 0);
      const line = addWeapon(b, id, look);
      // Weapons are built along +z; a KayKit hand holds them along +y.
      const geometry = b.finish().geometry.rotateX(-Math.PI / 2).scale(WEAPON_SIZE / size, WEAPON_SIZE / size, WEAPON_SIZE / size);
      const turn = ([x, y, z]: [number, number, number]): [number, number, number] => [x, z, -y].map((v) => (v * WEAPON_SIZE) / size) as [number, number, number];
      this.lines[hand] = { base: turn(line.base), tip: turn(line.tip) };
      const mesh = new THREE.Mesh(geometry, metal);
      mesh.castShadow = true;
      mesh.frustumCulled = false;
      this.hand(hand).add(mesh);
      this.weapons.push(mesh);
    });
  }

  private hand(i: number): THREE.Object3D {
    return this.body.getObjectByName(i === 0 ? 'handslotr' : 'handslotl')!;
  }

  private pose(s: ActorState): Pose {
    const length = (clip: string): number => clips.get(clip)!.duration;
    const part = (clip: string, k: number): Pose => ({ clip, at: THREE.MathUtils.clamp(k, 0, 0.999) * length(clip) });
    const loop = (clip: string, t = this.clock): Pose => ({ clip, at: t % length(clip) });
    const once = (clip: string, t: number): Pose => ({ clip, at: Math.min(t, length(clip) * 0.999) });
    const forward = Math.cos(s.dir);
    const side = Math.sin(s.dir);
    const way = (ahead: string, back: string, left: string, rightward: string): string => (forward > 0.6 ? ahead : forward < -0.6 ? back : side > 0 ? left : rightward);
    const stand = (): Pose => loop(this.heavyStance ? 'Melee_2H_Idle' : 'Idle_A');

    switch (s.clip) {
      case 'move': {
        if (s.speed < 0.15) return stand();
        const running = s.speed > 2.6;
        const clip = !running ? 'Walking_A' : way('Running_A', 'Walking_Backwards', 'Running_Strafe_Left', 'Running_Strafe_Right');
        return part(clip, (this.stride / (running ? RUN_STRIDE : WALK_STRIDE)) % 1);
      }
      case 'attack': {
        const clip = this.polearm && s.anim === 'thrust' ? 'Melee_2H_Attack_Stab' : (ATTACKS[s.anim] ?? 'Melee_1H_Attack_Chop');
        const hit = strikes.get(clip) ?? 0.45;
        const from = Math.max(0, hit - 0.12);
        const to = Math.min(1, hit + 0.14);
        if (s.phase !== 'windup') {
          if (s.anim === 'twinFlurry' && s.phase === 'active') return part(clip, from + (to - from) * Math.sin(Math.PI * ((s.t * FLURRY_HITS) % 1)));
          this.held = 0;
        }
        const k = s.phase === 'windup' ? THREE.MathUtils.lerp(this.held, from, s.t) : s.phase === 'active' ? from + (to - from) * s.t : to + (1 - to) * s.t;
        return part(clip, k);
      }
      case 'charge': {
        const ready = this.polearm ? SPEAR_DRAW : (strikes.get('Melee_2H_Attack_Chop') ?? 0.45) - 0.14;
        this.held = ready * Math.min(1, s.t);
        return part(this.polearm ? 'Melee_2H_Attack_Stab' : 'Melee_2H_Attack_Chop', this.held);
      }
      case 'whirl':
        return loop('Melee_2H_Attack_Spinning');
      case 'block':
        return loop('Melee_Blocking');
      case 'dodge':
      case 'dash':
        return part(way('Dodge_Forward', 'Dodge_Backward', 'Dodge_Left', 'Dodge_Right'), s.t);
      case 'stagger':
        return once('Hit_B', s.time);
      case 'frozen':
        return part('Hit_A', 0.3);
      case 'dead':
        return once('Death_A', s.time);
      case 'drink':
      case 'cast':
        return part('Use_Item', s.t);
      case 'rest':
        return once('Interact', s.time);
      case 'spawn':
        return once('Spawn_Ground', s.time);
      case 'alert':
        return loop('Idle_B');
      default:
        return stand();
    }
  }

  update(dt: number, s: ActorState): void {
    this.clock += dt;
    this.stride += dt * s.speed;
    if (s.clip !== 'charge' && s.clip !== 'attack') this.held = 0;
    const { clip, at } = this.pose(s);
    const next = this.mixer.clipAction(clips.get(clip)!);
    if (next !== this.current) {
      // Time is set by hand below, so the mixer only does the blending.
      next.reset().setEffectiveTimeScale(0).setEffectiveWeight(1).play();
      if (this.current) {
        this.current.fadeOut(BLEND);
        next.fadeIn(s.clip === 'attack' ? BLEND / 2 : BLEND);
      }
      this.current = next;
    }
    next.time = at;
    // The mixer only rewrites a bone when its movement changes it, so the curl is undone by hand first.
    if (this.tucked) for (const t of this.tuck) t.bone.quaternion.copy(t.before);
    this.tucked = false;
    this.mixer.update(dt);
    this.roll(s);
  }

  /** The KayKit dodges are only a small hop, so the whole body is turned over on top of them. */
  private roll(s: ActorState): void {
    this.body.quaternion.identity();
    this.body.position.set(0, 0, 0);
    if (s.clip === 'dodge') {
      const k = THREE.MathUtils.clamp(s.t, 0, 1);
      const curl = Math.sin(Math.PI * Math.min(1, k * 1.15));
      for (const t of this.tuck) {
        t.before.copy(t.bone.quaternion);
        t.bone.rotateX(t.angle * curl * ROLL_TUCK);
      }
      this.tucked = true;
      // Turns towards where the hero is going: forwards, backwards or sideways.
      const turn = TAU * ease.inOut(Math.min(1, k * 1.12));
      this.body.quaternion.setFromAxisAngle(AXIS.set(Math.cos(s.dir), 0, -Math.sin(s.dir)), turn);
      this.body.position.set(0, ROLL_CENTRE, 0).applyQuaternion(this.body.quaternion).negate();
      this.body.position.y = 0;
      this.body.updateWorldMatrix(true, true);
      let up = -Infinity;
      for (const [name, along, thick] of BULK) {
        this.body.getObjectByName(name)!.localToWorld(POINT.set(0, along, 0));
        up = Math.max(up, thick - POINT.y);
      }
      this.body.position.y = up;
    }
    this.body.position.y += s.lift;
  }

  blade(hand: 0 | 1, base: THREE.Vector3, tip: THREE.Vector3): boolean {
    const line = this.lines[hand];
    if (!line) return false;
    const slot = this.hand(hand);
    slot.updateWorldMatrix(true, false);
    base.set(...line.base).applyMatrix4(slot.matrixWorld);
    tip.set(...line.tip).applyMatrix4(slot.matrixWorld);
    return true;
  }

  dispose(): void {
    this.mixer.stopAllAction();
    for (const m of this.materials) m.dispose();
    for (const w of this.weapons) w.geometry.dispose();
  }
}

export const kayKitHero = (gear?: Gear): ActorModel => new KayKitHero(gear);
