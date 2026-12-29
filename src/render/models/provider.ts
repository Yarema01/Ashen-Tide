import type * as THREE from 'three';
import type { WeaponKind } from '../../data/types';
import type { CharacterUniforms } from '../materials';

/** Everything a model needs to know to pose itself for one frame. */
export interface ActorState {
  clip: 'idle' | 'move' | 'attack' | 'charge' | 'block' | 'dodge' | 'stagger' | 'frozen' | 'dead' | 'drink' | 'rest' | 'cast' | 'dash' | 'whirl' | 'spawn' | 'phase' | 'alert' | 'dormant';
  /** Attack animation name, for the attack clip. */
  anim: string;
  phase: 'windup' | 'active' | 'recovery';
  /** 0..1 within the phase or clip. */
  t: number;
  /** Seconds since the clip started. */
  time: number;
  /** Ground speed in m/s and direction relative to facing. */
  speed: number;
  dir: number;
  /** Height above ground for leaps. */
  lift: number;
  /** 1 right after being hit, fading to 0. */
  hurt: number;
  /** Where the last blow came from, relative to facing: 0 is the front, positive the left. */
  from: number;
  /** Which hit of a multi-hit attack. */
  sub: number;
  /** Boss phase, for models that change shape. */
  stage: number;
  shield: boolean;
}

export const restState = (): ActorState => ({
  clip: 'idle', anim: '', phase: 'windup', t: 0, time: 0, speed: 0, dir: 0, lift: 0, hurt: 0, from: 0, sub: 0, stage: 0, shield: false,
});

/** What the player wears, so the model can match. */
export interface Gear {
  weapon: string;
  kind: WeaponKind;
  level: number;
  /** Colour of the socketed rune, if any. */
  glow: number | null;
  armor: { weight: 'light' | 'medium' | 'heavy'; cloth: number; plate: number; trim: number };
}

/** A posed character. The game never looks inside; it only sets state and reads sockets. */
export interface ActorModel {
  readonly root: THREE.Object3D;
  readonly height: number;
  readonly uniforms: CharacterUniforms;
  update(dt: number, s: ActorState): void;
  /** World positions of a blade's base and tip, for trails. False if that hand is empty. */
  blade(hand: 0 | 1, base: THREE.Vector3, tip: THREE.Vector3): boolean;
  dispose(): void;
}

/**
 * The single place that turns ids into models. To use authored assets, write another
 * provider (for example one that loads GLTF files) and pass it to GameView.
 */
export interface ModelProvider {
  actor(id: string, gear?: Gear): ActorModel;
}
