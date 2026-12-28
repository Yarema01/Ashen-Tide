import { expect, it } from 'vitest';
import { GOOD } from '../../src/debug/bot';
import { shop } from '../../src/debug/shopping';
import { newProfile, nextVoyage, setFlag } from '../../src/sim/profile';
import { playLevel, ROUTE } from './play';

/** The islands past Gullrock. */
const ISLANDS: typeof ROUTE = [['reach', 'start', 'toIcehold'], ['icehold', 'start', 'home'], ['vael', 'start', 'home']];

it('the northern islands and New Game+ can be played to the end with one save', () => {
  let p = newProfile();
  const go = (voyage: string, places: typeof ROUTE): void => {
    for (const [level, at, exit] of places) {
      const r = playLevel(p, level, at, exit, { skill: GOOD, seed: 2 });
      shop(p);
      expect(r.end, `${voyage} ${level}: stuck on ${r.stuck}, ${r.deaths} deaths`).toBe(exit);
      expect(r.deaths, `${voyage} ${level} deaths`).toBeLessThanOrEqual(6);
    }
  };
  go('first', [...ROUTE, ...ISLANDS]);
  expect(p.flags).toEqual(expect.arrayContaining(['keeper', 'yrsa', 'ilvane']));
  setFlag(p, 'ending:light');
  p = nextVoyage(p);
  go('second', ROUTE);
  expect(p.flags).toContain('keeper');
}, 90000);
