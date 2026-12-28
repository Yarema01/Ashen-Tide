import { SKILL_NUMBERS, SKILLS } from '../data/skills';
import { angleTo, dist } from '../core/math';
import { addStatus, strikeEnemy } from './combat';
import type { PlayerInput } from './input';
import { canSpend, free, spend, walk } from './player';
import { rank } from './profile';
import type { World } from './world';

export function castSkill(w: World, id: string, aim: number): boolean {
  const p = w.player;
  const def = SKILLS[id].active!;
  if ((p.cooldowns[id] ?? 0) > 0) {
    w.emit({ e: 'denied', why: 'cooldown' });
    return false;
  }
  if (!canSpend(w)) return false;
  spend(w, def.stamina);
  p.cooldowns[id] = def.cooldown;
  p.state = 'skill';
  p.t = 0;
  p.attack = null;
  p.facing = aim;
  p.skill = { id, rank: rank(w.profile, id), hits: 0, hit: new Set() };
  w.emit({ e: 'skill', id, x: p.x, z: p.z, facing: aim });
  const r = p.skill.rank - 1;
  if (id === 'waterDash') p.iframes = SKILL_NUMBERS.waterDash.time + 0.12;
  if (id === 'wardShell') {
    const n = SKILL_NUMBERS.wardShell;
    const max = Math.round(w.stats.maxHp * n.absorb[r]);
    p.shell = { hp: max, max, t: n.time };
  }
  if (id === 'timeSlow') w.tide = { t: SKILL_NUMBERS.timeSlow.time[r], scale: SKILL_NUMBERS.timeSlow.scale };
  return true;
}

export function updateSkill(w: World, dt: number, inp: PlayerInput, aim: number): void {
  const p = w.player;
  const s = p.skill;
  if (!s) {
    free(p);
    return;
  }
  const r = s.rank - 1;
  switch (s.id) {
    case 'whirlwind': {
      const n = SKILL_NUMBERS.whirlwind;
      walk(w, dt, inp, n.move, null);
      const beat = Math.floor((p.t / n.time) * n.hits);
      if (beat >= s.hits && s.hits < n.hits) {
        s.hits++;
        w.emit({ e: 'swing', who: p.id, anim: 'spin', heavy: false, weapon: w.stats.weapon.kind });
        let first = true;
        for (const e of w.enemies) {
          if (e.state === 'dead' || dist(p.x, p.z, e.x, e.z) > n.r + e.r) continue;
          strikeEnemy(w, e, { dmg: n.dmg[r], poise: 8, guard: 10, knock: s.rank >= 3 ? -n.pull : 1.2, hitstop: first ? 0.025 : 0, shake: 0.12, proc: 0.5, fromX: p.x, fromZ: p.z });
          first = false;
        }
        w.strikeScenery({ t: 'circle', r: n.r }, s.hit);
      }
      if (p.t >= n.time) free(p);
      break;
    }
    case 'waterDash': {
      const n = SKILL_NUMBERS.waterDash;
      if (p.t <= n.time) {
        const v = (n.dist / n.time) * dt;
        w.level.move(p, Math.sin(p.facing) * v, Math.cos(p.facing) * v);
        for (const e of w.enemies) {
          if (e.state === 'dead' || s.hit.has(e.id) || dist(p.x, p.z, e.x, e.z) > n.r + e.r) continue;
          s.hit.add(e.id);
          strikeEnemy(w, e, { dmg: n.dmg[r], poise: 16, guard: 15, knock: 2, hitstop: 0.03, shake: 0.16, proc: 1, fromX: p.x - Math.sin(p.facing), fromZ: p.z - Math.cos(p.facing), element: 'tide', ignoresShield: true });
          addStatus(w, e, 'chill', n.chill[r], 1);
        }
      } else if (p.t > n.time + 0.1) {
        p.vx = Math.sin(p.facing) * w.stats.speed;
        p.vz = Math.cos(p.facing) * w.stats.speed;
        free(p);
      }
      break;
    }
    case 'waveSlash':
      p.vx = p.vz = 0;
      if (p.t < 0.16) p.facing = aim;
      else if (s.hits === 0) {
        s.hits = 1;
        const n = SKILL_NUMBERS.waveSlash;
        w.emit({ e: 'swing', who: p.id, anim: 'slashR', heavy: true, weapon: w.stats.weapon.kind });
        w.waveSlash(n.dmg[r], n.width[r]);
      }
      if (p.t > 0.42) free(p);
      break;
    case 'tideHook':
    case 'bladeFan': {
      p.vx = p.vz = 0;
      if (p.t < 0.15) p.facing = aim;
      else if (s.hits === 0) {
        s.hits = 1;
        w.emit({ e: 'swing', who: p.id, anim: 'throw', heavy: true, weapon: w.stats.weapon.kind });
        if (s.id === 'tideHook') {
          const n = SKILL_NUMBERS.tideHook;
          w.throwAt('tideHook', p.facing, { dmg: n.dmg[r], width: n.width, pierce: false, knock: -n.pull, poise: 40, element: 'tide' });
        } else {
          const n = SKILL_NUMBERS.bladeFan;
          for (let i = 0; i < n.count[r]; i++) w.throwAt('knife', p.facing + (i / (n.count[r] - 1) - 0.5) * n.spread, { dmg: n.dmg[r], width: n.width, pierce: false, knock: 1.5, poise: 8, proc: 0.5 });
        }
      }
      if (p.t > 0.42) free(p);
      break;
    }
    case 'tempest':
      p.vx = p.vz = 0;
      if (s.hits === 0) {
        s.hits = 1;
        const n = SKILL_NUMBERS.tempest;
        for (let i = 0; i < n.hits[r]; i++) w.after(0.25 + i * n.every, () => bolt(w, n.dmg[r], n.r));
      }
      if (p.t > 0.4) free(p);
      break;
    case 'timeSlow':
    case 'wardShell':
      p.vx = p.vz = 0;
      if (p.t > 0.3) free(p);
      break;
    default:
      free(p);
  }
}

/** One strike of the storm, on a random enemy in reach. */
function bolt(w: World, dmg: number, r: number): void {
  const p = w.player;
  if (p.state === 'dead') return;
  const near = w.enemies.filter((e) => e.state !== 'dead' && !e.dormant && !e.invulnerable && dist(p.x, p.z, e.x, e.z) < r);
  const e = near[Math.floor(w.rng.range(0, near.length))];
  if (!e) return;
  w.emit({ e: 'bolt', x: e.x, z: e.z });
  strikeEnemy(w, e, { dmg, poise: 14, guard: 14, knock: 1.5, hitstop: 0.02, shake: 0.2, proc: 0, fromX: p.x, fromZ: p.z, element: 'lightning', ignoresShield: true });
}

/** Shell burst and Breakwater share this. */
export function pushBack(w: World, x: number, z: number, r: number, dmg: number): void {
  for (const e of w.enemies) {
    if (e.state === 'dead' || e.dormant || dist(x, z, e.x, e.z) > r + e.r) continue;
    const a = angleTo(x, z, e.x, e.z);
    strikeEnemy(w, e, { dmg, poise: 40, guard: 25, knock: 8, hitstop: 0, shake: 0.2, proc: 0, fromX: e.x - Math.sin(a), fromZ: e.z - Math.cos(a), element: 'tide', ignoresShield: true });
  }
}
