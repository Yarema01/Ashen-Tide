import { writeSync } from 'node:fs';
import { it } from 'vitest';
import { AVERAGE, GOOD } from '../src/debug/bot';
import { newProfile } from '../src/sim/profile';
import { playLevel, ROUTE, type Run } from '../tests/unit/play';

/**
 * Prints how the bot does on its way through the game.
 *   SKILL=average SEEDS=4 npx vitest run --config tools/balance.config.ts
 */
/** Vitest hides the console of passing tests. */
const say = (s: string): void => void writeSync(2, `${s}\n`);
const env = process.env;

it('plays through', () => {
  const skill = env.SKILL === 'good' ? GOOD : AVERAGE;
  const total: Record<string, { n: number; min: number; deaths: number; boss: number; bossDeaths: number; hurt: number; level: number }> = {};
  const seeds = env.SEED ? [Number(env.SEED)] : Array.from({ length: Number(env.SEEDS ?? 6) }, (_, i) => i + 1);
  for (const seed of seeds) {
    const p = newProfile();
    const t = performance.now();
    for (const [id, at, exit] of ROUTE) {
      const r: Run = playLevel(p, id, at, exit, {
        skill, seed, limit: 25, maxDeaths: 15,
        watch: env.WATCH ? (c, w, b) => say(`  ${c.toFixed(0)}s ${b.goal?.id} ${w.player.x.toFixed(1)},${w.player.z.toFixed(1)} ${w.player.state} hp ${w.player.hp} ${w.enemies.filter((e) => e.state !== 'idle' && e.state !== 'dead').map((e) => `${e.def.id}:${e.state}:${e.hp}`).join(' ')}`) : undefined,
      });
      if (r.end !== exit) say(`seed ${seed} ${id}: ${r.end} after ${r.minutes.toFixed(1)} min, ${r.deaths} deaths, ${r.stuck} ${JSON.stringify(r.killers)}`);
      const s = (total[id] ??= { n: 0, min: 0, deaths: 0, boss: 0, bossDeaths: 0, hurt: 0, level: 0 });
      s.n++;
      s.min += r.minutes;
      s.deaths += r.deaths;
      s.boss += r.bossTime;
      s.bossDeaths += r.bossDeaths;
      s.hurt += r.hurt;
      s.level += p.level;
      if (env.KILLERS && r.deaths) say(`seed ${seed} ${id} killers ${JSON.stringify(r.killers)}`);
      if (r.end !== exit) break;
    }
    if (env.VERBOSE) say(`seed ${seed}: gold ${p.gold} mats ${JSON.stringify(p.materials)} runes ${JSON.stringify(p.runes)} parries ${p.stats.parries} in ${Math.round(performance.now() - t)} ms`);
  }
  for (const [id, s] of Object.entries(total)) say(`${(env.SKILL ?? 'average').padEnd(8)}${id.padEnd(10)} n=${s.n} ${(s.min / s.n).toFixed(1)} min  level ${(s.level / s.n).toFixed(1)}  deaths ${(s.deaths / s.n).toFixed(1)} (boss ${(s.bossDeaths / s.n).toFixed(1)})  boss fight ${(s.boss / s.n).toFixed(0)} s  damage taken ${Math.round(s.hurt / s.n)}`);
});
