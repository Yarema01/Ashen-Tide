import { writeSync } from 'node:fs';
import { it } from 'vitest';
import { LEVELS } from '../src/data/levels';
import { AVERAGE, Bot, GOOD } from '../src/debug/bot';
import { shop } from '../src/debug/shopping';
import { newProfile, nextVoyage, setFlag, type Profile } from '../src/sim/profile';
import { World } from '../src/sim/world';
import { playLevel, ROUTE } from '../tests/unit/play';

/**
 * Prints how the bot does in the pit and in New Game+, after playing the story once.
 *   SKILL=average SEED=1 npx vitest run --config tools/balance.config.ts tools/again.test.ts
 */
const say = (s: string): void => void writeSync(2, `${s}\n`);
const skill = process.env.SKILL === 'good' ? GOOD : AVERAGE;
const seed = Number(process.env.SEED ?? 1);

function story(p: Profile, name: string): void {
  for (const [id, at, exit] of ROUTE) {
    const r = playLevel(p, id, at, exit, { skill, seed, limit: 14, maxDeaths: 12 });
    shop(p);
    if (name || r.end !== exit) say(`seed ${seed} ${name} ${id.padEnd(10)} ${r.end} ${r.minutes.toFixed(1)} min, level ${p.level}, deaths ${r.deaths} (boss ${r.bossDeaths}), boss ${r.bossTime.toFixed(0)} s, weapon +${p.weapons[p.equipped[0]!].level} ${r.stuck}`);
    if (r.end !== exit) return;
  }
}

function pit(p: Profile, trial: 'rush' | 'survival'): void {
  const w = new World(LEVELS.pit, structuredClone(p), { trial, seed });
  const bot = new Bot(w, skill, seed);
  let t = 0;
  while (t < 900 && w.player.state !== 'dead' && w.trial!.phase !== 'done') {
    t += 1 / 120;
    w.step(1 / 120, bot.think(1 / 120));
    w.drain();
  }
  say(`seed ${seed} pit ${trial}: ${w.trial!.phase} at ${w.trial!.n}, ${(t / 60).toFixed(1)} min, player ${w.player.state} hp ${Math.round(w.player.hp)}/${w.stats.maxHp}, at ${w.player.x.toFixed(0)},${w.player.z.toFixed(0)}`);
}

it('plays on after the story', () => {
  const p = newProfile();
  story(p, '');
  say(`seed ${seed} story done at level ${p.level}, flags ${p.flags.filter((f) => ['captain', 'mother', 'keeper'].includes(f)).join(' ')}`);
  pit(p, 'rush');
  pit(p, 'survival');
  setFlag(p, 'ending:light');
  story(nextVoyage(p), 'again');
});
