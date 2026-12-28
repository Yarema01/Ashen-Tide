import { ARENA } from '../../src/data/arena';
import type { LevelDef } from '../../src/data/types';
import { angleTo } from '../../src/core/math';
import type { Enemy } from '../../src/sim/entities';
import type { GameEvent } from '../../src/sim/events';
import { idleInput, type PlayerInput } from '../../src/sim/input';
import { newProfile, type Profile } from '../../src/sim/profile';
import { World } from '../../src/sim/world';

export const STEP = 1 / 120;

/** An empty flat arena: nothing in it unless the test adds it. */
export const EMPTY: LevelDef = { ...ARENA, id: 'empty', rough: 0, solid: [], props: [], scatter: [], enemies: [], lamps: [], edges: [] };

export class Rig {
  readonly w: World;
  log: GameEvent[] = [];

  constructor(profile: Profile = newProfile(), def: LevelDef = EMPTY, at?: string | { x: number; z: number; facing: number }) {
    this.w = new World(def, profile, { at: at ?? { x: 28, z: 28, facing: 0 } });
  }

  /** Runs for some seconds. Presses are sent on the first step only; held inputs stay down. */
  run(seconds: number, input: Partial<PlayerInput> = {}): this {
    const steps = Math.max(1, Math.round(seconds / STEP));
    for (let i = 0; i < steps; i++) {
      const inp = { ...idleInput(), aimed: true, aim: this.w.player.facing, ...input };
      if (i > 0) Object.assign(inp, { light: false, heavy: false, dodge: false, interact: false, potion: false, tonic: false, swap: false, lock: false, lockTurn: 0, skill: 0 });
      this.w.step(STEP, inp);
      this.log.push(...this.w.drain());
    }
    return this;
  }

  until(done: () => boolean, input: Partial<PlayerInput> = {}, limit = 10): this {
    for (let t = 0; t < limit; t += STEP) {
      if (done()) return this;
      this.run(STEP, input);
    }
    throw new Error('Condition was never met');
  }

  /** Adds an enemy in front of the player that is already awake but will not act by itself. */
  enemy(type: string, distance = 1.6, awake = true): Enemy {
    const p = this.w.player;
    const e = this.w.spawnEnemy(type, p.x + Math.sin(p.facing) * distance, p.z + Math.cos(p.facing) * distance);
    e.state = awake ? 'chase' : 'idle';
    e.wait = 999;
    e.facing = angleTo(e.x, e.z, p.x, p.z);
    return e;
  }

  count(kind: GameEvent['e']): number {
    return this.log.filter((e) => e.e === kind).length;
  }

  get<K extends GameEvent['e']>(kind: K): Extract<GameEvent, { e: K }>[] {
    return this.log.filter((e) => e.e === kind) as Extract<GameEvent, { e: K }>[];
  }
}
