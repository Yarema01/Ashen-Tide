import { FISH, FISHING } from '../data/fishing';
import { dist } from '../core/math';
import type { World } from './world';

/** A line in the water: cast, wait, bite, pull. */
export class Fishing {
  /** Null while nothing is cast. `t` counts down to the bite, then to the fish getting away. */
  line: { x: number; z: number; bite: boolean; t: number } | null = null;

  constructor(private readonly w: World) {}

  update(dt: number): void {
    const l = this.line;
    if (!l) return;
    const p = this.w.player;
    // Walking off, fighting or being hit reels the line in.
    if ((p.state !== 'free' && p.state !== 'block') || this.w.inCombat || dist(p.x, p.z, l.x, l.z) > FISHING.leash) {
      this.line = null;
      return;
    }
    l.t -= dt;
    if (l.t > 0) return;
    if (l.bite) {
      this.line = null;
      this.w.emit({ e: 'fish', state: 'late' });
    } else {
      l.bite = true;
      l.t = FISHING.biteTime;
      this.w.emit({ e: 'fish', state: 'bite' });
    }
  }

  /** The interact button at the fishing spot. */
  press(): void {
    const { w } = this;
    const l = this.line;
    if (!l) {
      this.line = { x: w.player.x, z: w.player.z, bite: false, t: w.rng.range(FISHING.waitMin, FISHING.waitMax) };
      w.emit({ e: 'fish', state: 'cast' });
      return;
    }
    this.line = null;
    if (!l.bite) {
      w.emit({ e: 'fish', state: 'early' });
      return;
    }
    let roll = w.rng.range(0, FISH.reduce((n, f) => n + f.chance, 0));
    const fish = FISH.find((f) => (roll -= f.chance) < 0) ?? FISH[0];
    w.profile.gold += fish.gold;
    w.emit({ e: 'fish', state: 'caught', name: fish.name, gold: fish.gold });
  }
}
