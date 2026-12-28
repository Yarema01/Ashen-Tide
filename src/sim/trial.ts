import { CAST, TRIALS, type TrialMode } from '../data/trials';
import { angleTo, dist } from '../core/math';
import type { Enemy } from './entities';
import { hasFlag, type Profile } from './profile';
import type { World } from './world';

/** Marks enemies of the pit. They leave nothing behind: the pit pays by itself. */
export const TRIAL = 'trial';

/** Bosses the player has already put to rest on this voyage, in the order of the rush. */
export function rushBosses(p: Profile): string[] {
  return TRIALS.rush.bosses.filter((id) => hasFlag(p, id));
}

/** Best results are kept apart for each number of bosses, since a longer rush takes longer. */
export const recordKey = (mode: TrialMode, bosses: number): string => (mode === 'rush' ? `rush${bosses}` : 'survival');

/** One visit to the pit: bosses in a row, or waves without end. */
export class Trial {
  phase: 'rest' | 'fight' | 'done' = 'rest';
  /** The boss or wave that is on, from 1. */
  n = 1;
  /** Seconds spent fighting. */
  time = 0;
  private t: number = TRIALS.rest;
  readonly bosses: string[];
  /** The best result before this visit, 0 when there is none. */
  readonly best: number;
  private readonly base: { hp: number; dmg: number };

  constructor(private readonly w: World, readonly mode: TrialMode) {
    this.bosses = rushBosses(w.profile);
    this.best = w.profile.records[this.key] ?? 0;
    this.base = { hp: w.difficulty.hp, dmg: w.difficulty.dmg };
    w.profile.flask.charges = w.profile.flask.max;
    if (mode === 'rush' && !this.bosses.length) this.phase = 'done';
  }

  private get key(): string {
    return recordKey(this.mode, this.bosses.length);
  }

  /** Waves survived so far. */
  get cleared(): number {
    return this.n - 1;
  }

  update(dt: number): void {
    const { w } = this;
    if (this.phase === 'done' || w.player.state === 'dead') return;
    if (this.phase === 'rest') {
      this.t -= dt;
      if (this.t > 0) return;
      this.phase = 'fight';
      if (this.mode === 'rush') this.sendBoss(this.bosses[this.n - 1]);
      else this.sendWave();
      return;
    }
    this.time += dt;
    if (w.enemies.some((e) => e.encounter === TRIAL && e.state !== 'dead')) return;
    this.reward();
  }

  private reward(): void {
    const { w } = this;
    const p = w.profile;
    const rush = this.mode === 'rush';
    const rules = rush ? TRIALS.rush : TRIALS.survival;
    const gold = rush ? TRIALS.rush.gold : TRIALS.survival.gold + TRIALS.survival.goldPerWave * (this.n - 1);
    p.gold += gold;
    w.emit({ e: 'gold', n: gold, x: w.player.x, z: w.player.z });
    w.heal(w.stats.maxHp * rules.heal);
    const oil = rush ? TRIALS.rush.flask : this.n % TRIALS.survival.flaskEvery === 0 ? 1 : 0;
    p.flask.charges = Math.min(p.flask.max, p.flask.charges + oil);
    const last = rush && this.n >= this.bosses.length;
    const n = this.n;
    if (last) {
      this.phase = 'done';
      if (!this.best || this.time < this.best) p.records[this.key] = this.time;
    } else {
      this.phase = 'rest';
      this.t = TRIALS.rest;
      if (!rush) p.records[this.key] = Math.max(p.records[this.key] ?? 0, n);
      this.n++;
    }
    w.emit({ e: 'trial', mode: this.mode, state: last ? 'done' : 'clear', n });
  }

  private sendBoss(type: string): void {
    const { w } = this;
    const mid = this.middle();
    const a = angleTo(w.player.x, w.player.z, mid.x, mid.z);
    // Never on top of the player; its attacks still spread from the middle of the pit.
    const far = Math.max(0, 7 - dist(w.player.x, w.player.z, mid.x, mid.z));
    w.enemies = w.enemies.filter((e) => e.state !== 'dead');
    const e = w.spawnEnemy(type, mid.x + Math.sin(a) * far, mid.z + Math.cos(a) * far, a + Math.PI);
    e.homeX = mid.x;
    e.homeZ = mid.z;
    e.encounter = TRIAL;
    w.startBoss(e);
  }

  private sendWave(): void {
    const { w } = this;
    const s = TRIALS.survival;
    w.difficulty.hp = this.base.hp * (1 + s.hpPerWave * (this.n - 1));
    w.difficulty.dmg = this.base.dmg * (1 + s.dmgPerWave * (this.n - 1));
    for (const type of pickWave(this.n, () => w.rng.next())) {
      const spot = this.spot();
      const e = w.spawnEnemy(type, spot.x, spot.z);
      e.encounter = TRIAL;
      w.emit({ e: 'summon', x: e.x, z: e.z });
    }
    w.emit({ e: 'trial', mode: this.mode, state: 'wave', n: this.n });
  }

  private middle(): { x: number; z: number } {
    const [x, z] = this.w.level.def.size;
    return { x: x / 2, z: z / 2 };
  }

  /** Somewhere in the pit, not beside the player. */
  private spot(): { x: number; z: number } {
    const { w } = this;
    const mid = this.middle();
    let best = mid;
    let bestD = -1;
    for (let i = 0; i < 12; i++) {
      const a = w.rng.range(0, Math.PI * 2);
      const r = w.rng.range(5, 13);
      const at = w.level.settle(mid.x + Math.sin(a) * r, mid.z + Math.cos(a) * r, 0.8);
      const d = dist(at.x, at.z, w.player.x, w.player.z);
      if (d > 7) return at;
      if (d > bestD) {
        bestD = d;
        best = at;
      }
    }
    return best;
  }
}

/** The enemies of one wave. `roll` gives numbers from 0 to 1. */
export function pickWave(n: number, roll: () => number): Enemy['def']['id'][] {
  const s = TRIALS.survival;
  const one = <T>(list: T[]): T => list[Math.min(list.length - 1, Math.floor(roll() * list.length))];
  const out: string[] = [];
  let left = s.budget + s.budgetPerWave * (n - 1);
  if (n % s.bigEvery === 0) {
    const big = one(CAST.filter((c) => c.big && c.from <= n).slice(-3));
    out.push(big.type);
    left = Math.max(2, left - big.cost);
  }
  // Later waves draw from the newer half, so they do not fill up with wolves.
  const small = CAST.filter((c) => !c.big && c.from <= n).slice(-7);
  while (out.length < s.maxEnemies) {
    const fits = small.filter((c) => c.cost <= left);
    if (!fits.length) break;
    const c = one(fits);
    out.push(c.type);
    left -= c.cost;
  }
  return out;
}
