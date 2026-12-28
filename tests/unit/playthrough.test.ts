import { expect, it } from 'vitest';
import { GOOD } from '../../src/debug/bot';
import { shop } from '../../src/debug/shopping';
import { newProfile } from '../../src/sim/profile';
import { playLevel, ROUTE } from './play';

it('the game can be played from the beach to the end with one save', () => {
  const p = newProfile();
  for (const [level, at, exit] of ROUTE) {
    const r = playLevel(p, level, at, exit, { skill: GOOD, seed: 3 });
    shop(p);
    expect(r.end, `${level}: stuck on ${r.stuck}, ${r.deaths} deaths`).toBe(exit);
    // Someone who plays well should not hit a wall anywhere.
    expect(r.deaths, `${level} deaths`).toBeLessThanOrEqual(6);
  }
  expect(p.flags).toEqual(expect.arrayContaining(['captain', 'mother', 'keeper']));
  // Minutes of play are simulated here, so a busy computer needs more than the default 5 seconds.
}, 60000);
