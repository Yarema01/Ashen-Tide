import { angleDelta, angleTo, dist } from '../core/math';
import type { Enemy } from './entities';
import type { PlayerInput } from './input';
import type { World } from './world';

/** Lock-on, in metres: how near an enemy must be to be locked, and how far it may go before the lock lets go. */
const REACH = 15;
const RELEASE = 20;

const able = (w: World, e: Enemy, r: number): boolean => e.state !== 'dead' && !e.dormant && dist(w.player.x, w.player.z, e.x, e.z) < r;

/** The enemy closest to where the player looks, with nearness counting too. */
function pick(w: World, aim: number): Enemy | null {
  const p = w.player;
  let best: Enemy | null = null;
  let score = Infinity;
  for (const e of w.enemies) {
    if (!able(w, e, REACH)) continue;
    const s = dist(p.x, p.z, e.x, e.z) + Math.abs(angleDelta(aim, angleTo(p.x, p.z, e.x, e.z))) * 3.2;
    if (s < score) {
      score = s;
      best = e;
    }
  }
  return best;
}

/** Keeps the locked target up to date: press to lock or let go, flick to change target. */
export function updateLock(w: World, inp: PlayerInput): void {
  const p = w.player;
  const toward = Math.hypot(inp.mx, inp.mz) > 0.2 && !inp.aimed ? Math.atan2(inp.mx, inp.mz) : inp.aimed ? inp.aim : p.facing;
  if (inp.lock) {
    w.lock = w.lock ? null : pick(w, toward);
    return;
  }
  if (!w.lock) return;
  if (!able(w, w.lock, RELEASE) || p.state === 'dead') {
    // The next foe is taken on its own only while the fight goes on.
    w.lock = p.state !== 'dead' && w.lock.state === 'dead' ? pick(w, p.facing) : null;
    return;
  }
  if (!inp.lockTurn) return;
  const from = angleTo(p.x, p.z, w.lock.x, w.lock.z);
  let next: Enemy | null = null;
  let least = Infinity;
  for (const e of w.enemies) {
    if (e === w.lock || !able(w, e, REACH)) continue;
    // To the right on the screen is a falling angle in the world.
    let turn = -angleDelta(from, angleTo(p.x, p.z, e.x, e.z)) * inp.lockTurn;
    if (turn < 0) turn += Math.PI * 2;
    if (turn < least) {
      least = turn;
      next = e;
    }
  }
  if (next) w.lock = next;
}
