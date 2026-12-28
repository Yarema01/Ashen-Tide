import { DIFFICULTY } from '../../src/save';
import { AVERAGE, Bot, type BotSkill } from '../../src/debug/bot';
import { LEVELS } from '../../src/data/levels';
import { hasFlag, setFlag, type Profile } from '../../src/sim/profile';
import { World } from '../../src/sim/world';

/** The way through the game: level, arrival point, exit to leave by. */
export const ROUTE: [level: string, at: string, exit: string][] = [
  ['shore', 'start', 'toGalleon'],
  ['galleon', 'start', 'home'],
  ['shore', 'galleon', 'toVillage'],
  ['village', 'shore', 'toForest'],
  ['forest', 'start', 'toHollow'],
  ['hollow', 'start', 'home'],
  ['forest', 'hollow', 'toLighthouse'],
  ['lighthouse', 'start', 'toStair'],
  ['stair', 'start', 'home'],
];

export interface Run {
  /** Exit taken, or 'time' when the limit ran out, or 'deaths' when it died too often. */
  end: string;
  minutes: number;
  deaths: number;
  hurt: number;
  bossTime: number;
  bossDeaths: number;
  stuck: string;
  killers: Record<string, number>;
}

/** Plays one level from a spawn until the bot walks out of the given exit. */
export function playLevel(profile: Profile, id: string, at: string, exit: string, opt: { skill?: BotSkill; limit?: number; maxDeaths?: number; seed?: number; difficulty?: keyof typeof DIFFICULTY; onWorld?: (w: World) => void; watch?: (clock: number, w: World, bot: Bot) => void } = {}): Run {
  const run: Run = { end: 'time', minutes: 0, deaths: 0, hurt: 0, bossTime: 0, bossDeaths: 0, stuck: '', killers: {} };
  const dt = 1 / 120;
  const limit = (opt.limit ?? 25) * 60;
  let clock = 0;
  let from = at;
  let round = 0;
  // Story scenes set these when the player talks to the warden; the bot has no one to talk to.
  if (id === 'village') for (const f of ['metWarden', ...(hasFlag(profile, 'captain') ? ['sealGiven'] : []), ...(hasFlag(profile, 'mother') ? ['motherTold'] : [])]) setFlag(profile, f);
  while (clock < limit) {
    const w = new World(LEVELS[id], profile, { at: from, seed: (opt.seed ?? 1) * 100 + round, difficulty: DIFFICULTY[opt.difficulty ?? 'normal'] });
    opt.onWorld?.(w);
    const bot = new Bot(w, opt.skill ?? AVERAGE, (opt.seed ?? 1) * 31 + round++);
    bot.leaveBy = exit;
    let dead = false;
    let fightFrom = -1;
    while (clock < limit && !dead) {
      clock += dt;
      if (opt.watch && clock % 10 < dt) opt.watch(clock, w, bot);
      w.step(dt, bot.think(dt));
      for (const e of w.drain()) {
        if (e.e === 'playerHit') run.hurt += e.dmg;
        if (e.e === 'bossStart') fightFrom = clock;
        if (e.e === 'bossDown') run.bossTime = clock - fightFrom;
        if (e.e === 'exit') {
          run.end = e.id;
          run.minutes = clock / 60;
          return run;
        }
        if (e.e === 'playerDeath') {
          run.deaths++;
          if (w.boss?.state === 'fighting') run.bossDeaths++;
          const near = w.enemies.filter((o) => o.state === 'attack' || o.state === 'recover').map((o) => o.def.id).join('+') || 'other';
          run.killers[near] = (run.killers[near] ?? 0) + 1;
          dead = true;
        }
      }
    }
    if (!dead) {
      const g = bot.goal;
      run.stuck = `${g?.id ?? 'no goal'} at ${w.player.x.toFixed(1)},${w.player.z.toFixed(1)} state ${w.player.state} hp ${w.player.hp}`;
      break;
    }
    if (run.deaths >= (opt.maxDeaths ?? 30)) {
      run.end = 'deaths';
      break;
    }
    profile.lost = null;
    profile.flask.charges = profile.flask.max;
    from = profile.home.level === id && profile.home.lamp ? profile.home.lamp : at;
  }
  run.minutes = clock / 60;
  return run;
}
