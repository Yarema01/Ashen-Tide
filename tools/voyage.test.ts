import { writeSync } from 'node:fs';
import { it } from 'vitest';
import { AVERAGE, GOOD } from '../src/debug/bot';
import { shop } from '../src/debug/shopping';
import { newProfile, nextVoyage, setFlag } from '../src/sim/profile';
import { playLevel, ROUTE } from '../tests/unit/play';

/**
 * Prints how the bot does in the places of the second voyage, after playing the story up to the lighthouse.
 * One save per run, so several seeds can run at the same time.
 * ORDER: islands (default) = islands, then the tower; story = the whole story, then the islands; again = both once more in New Game+.
 *   SKILL=average SEED=1 ORDER=story npx vitest run --config tools/balance.config.ts tools/voyage.test.ts
 */
const say = (s: string): void => void writeSync(2, `${s}\n`);
const VOYAGE: [string, string, string][] = [['reach', 'start', 'toIcehold'], ['icehold', 'start', 'home'], ['vael', 'start', 'home']];

it('plays the second voyage', () => {
  const skill = process.env.SKILL === 'good' ? GOOD : AVERAGE;
  const seed = Number(process.env.SEED ?? 1);
  let p = newProfile();
  const order = process.env.ORDER ?? 'islands';
  const early = ROUTE.slice(0, 6);
  const tower = ROUTE.slice(6);
  const go = (name: string, places: typeof ROUTE): void => {
    for (const [id, at, exit] of places) {
      const r = playLevel(p, id, at, exit, { skill, seed, limit: 14, maxDeaths: 12 });
      shop(p);
      say(`${name} seed ${seed} ${id.padEnd(10)} ${r.end} ${r.minutes.toFixed(1)} min, level ${p.level}, deaths ${r.deaths} (boss ${r.bossDeaths}), boss fight ${r.bossTime.toFixed(0)} s, hurt ${Math.round(r.hurt)}, weapon +${p.weapons[p.equipped[0]!].level}, armor ${p.armor} ${r.stuck} ${JSON.stringify(r.killers)}`);
      if (r.end !== exit) return;
    }
  };
  if (order === 'islands') go(order, [...early, ...VOYAGE, ...tower]);
  else go('story', [...ROUTE, ...VOYAGE]);
  if (order === 'again') {
    setFlag(p, 'ending:light');
    p = nextVoyage(p);
    go(order, [...early, ...VOYAGE, ...tower]);
  }
  say(`  gold ${p.gold} materials ${JSON.stringify(p.materials)} flags ${p.flags.filter((f) => !f.includes(':')).join(' ')}`);
});
