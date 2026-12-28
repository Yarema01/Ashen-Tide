import type { GameEvent } from './sim/events';

/** How the gamepad shakes for each event: heavy motor, light motor (0..1) and time in milliseconds. */
export function rumbleFor(e: GameEvent): [low: number, high: number, ms: number] | null {
  switch (e.e) {
    case 'hit': return e.crit || e.heavy || e.counter ? [0.45, 0.6, 110] : [0.1, 0.35, 60];
    case 'shieldHit': return [0.05, 0.5, 60];
    case 'shieldBreak':
    case 'poiseBreak': return [0.6, 0.5, 160];
    case 'playerHit': return e.heavy ? [1, 0.7, 260] : [0.7, 0.4, 170];
    case 'block': return [0.35, 0.3, 90];
    case 'guardBreak': return [1, 0.8, 300];
    case 'parry': return [0.3, 1, 130];
    case 'perfectDodge': return [0, 0.45, 120];
    case 'slam': return e.full ? [0.9, 0.5, 200] : [0.45, 0.3, 120];
    case 'kill': return e.boss ? [1, 1, 700] : null;
    case 'playerDeath': return [1, 0.6, 600];
    case 'levelUp': return [0.2, 0.4, 220];
    default: return null;
  }
}
