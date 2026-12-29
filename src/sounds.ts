import { PROJECTILES } from './data/enemies';
import type { AudioEngine } from './audio/audio';
import type { GameEvent } from './sim/events';
import type { World } from './sim/world';

const ALERT: Record<string, [string, number]> = {
  crab: ['chitter', 1], sailor: ['gurgle', 1], harpooner: ['gurgle', 1.2], bosun: ['gurgle', 0.75], captain: ['roar', 1.1], wrecker: ['roar', 0.9], huntress: ['whisper', 0.8],
  wolf: ['growl', 1.2], archer: ['creak', 1.3], thornling: ['chitter', 0.7], brute: ['creak', 0.6], mother: ['roar', 0.8],
  shade: ['whisper', 0.8], lancer: ['whisper', 1], wisp: ['whisper', 1.6], sentinel: ['roar', 0.7], keeper: ['roar', 1.3],
  rimecrab: ['chitter', 0.8], whaleman: ['gurgle', 0.9], icehound: ['growl', 1.4], wight: ['roar', 0.9], yrsa: ['roar', 1.6],
  acolyte: ['whisper', 1.4], choirguard: ['whisper', 0.9], jelly: ['whisper', 1.9], templar: ['roar', 0.6], ilvane: ['whisper', 0.6],
};
const HAZARD: Record<string, string> = { water: 'splash', ice: 'splash', root: 'root', spore: 'root', shadow: 'shadow', light: 'light', fire: 'flame' };
const PENTA = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2];

/** Skills that share the sound of another. */
const SKILL_SOUND: Record<string, string> = { tideHook: 'waterDash', bladeFan: 'swingFast', tempest: 'timeSlow' };

/** Turns game events into sound. */
export function playEvent(a: AudioEngine, e: GameEvent, w: World): void {
  switch (e.e) {
    case 'swing':
      if (e.who === 0) a.play(e.heavy || e.weapon === 'great' ? 'swingHeavy' : e.weapon === 'twin' ? 'swingFast' : 'swing');
      break;
    case 'hit':
      a.play(e.heavy ? 'hitHeavy' : 'hit', e);
      if (e.crit || e.counter) a.play('crit', e);
      break;
    case 'shieldHit': a.play('shield', e); break;
    case 'shieldBreak': a.play('shieldBreak', e); break;
    case 'quest': a.play(e.n >= e.of ? 'chargeFull' : 'page'); break;
    case 'poiseBreak': a.play('guardBreak', e, e.boss ? 1 : 0.5, e.boss ? 0.8 : 1.3); break;
    case 'freeze': a.play('freeze', e); break;
    case 'chain': a.play('zap', e.points[0]); break;
    case 'kill': {
      a.play('kill', e);
      const s = ALERT[e.type];
      if (s && !e.boss) a.play(s[0], e, 0.8, s[1] * 0.7);
      break;
    }
    case 'alert': {
      const s = ALERT[e.type];
      if (s) a.play(s[0], e, 0.9, s[1]);
      break;
    }
    case 'windup':
      a.play(e.sound ?? (e.danger ? 'danger' : 'windup'), e, e.danger ? 1.3 : 1.5);
      break;
    case 'enemyStrike': a.play(e.sound ?? (e.shake > 0.3 ? 'slam' : 'enemySwing'), e, 0.8); break;
    case 'shoot': {
      const m = PROJECTILES[e.kind]?.model;
      a.play(m === 'bullet' ? 'gun' : m === 'wave' ? 'waveSlash' : m === 'orb' ? 'shadow' : 'shoot', e);
      break;
    }
    case 'land': a.play('stepHard', e, 0.8); break;
    case 'hazard': a.play(HAZARD[e.look] ?? 'slam', e, e.shake > 0.2 ? 1 : 0.7); break;
    case 'playerHit': a.play('hurt'); break;
    case 'block': a.play('block'); break;
    case 'guardBreak': a.play('guardBreak'); break;
    case 'parry': a.play('parry'); break;
    case 'dodge': a.play('dodge'); break;
    case 'perfectDodge': a.play('perfect'); break;
    case 'charge': a.play(e.full ? 'chargeFull' : 'charge'); break;
    case 'slam': a.play('slam', e, e.full ? 1 : 0.7, e.full ? 0.85 : 1.1); break;
    case 'step': a.play(w.level.def.kind === 'dungeon' ? 'stepHard' : 'step', undefined, 0.8); break;
    case 'skill': if (e.id !== 'waveSlash') a.play(SKILL_SOUND[e.id] ?? e.id); break;
    case 'bolt': a.play('zap', e); break;
    case 'denied': a.play('denied'); break;
    case 'heal': a.play('heal', undefined, 0.8); break;
    case 'drink': case 'tonic': a.play('drink'); break;
    case 'playerDeath': a.play('death'); break;
    case 'secondWind': a.play('wardShell'); a.play('heal'); break;
    case 'gold': a.play('gold', undefined, 0.8); break;
    case 'goldRecovered': a.play('chest'); break;
    case 'loot': a.play('loot'); break;
    case 'levelUp': a.play('levelUp'); break;
    case 'chest': a.play('chest', e); break;
    case 'door': a.play('door', e); break;
    case 'lamp': a.play('lamp'); break;
    case 'note': a.play('page'); break;
    case 'fish':
      if (e.state === 'cast' || e.state === 'bite') a.play('splash');
      else a.play(e.state === 'caught' ? 'gold' : 'wrong');
      break;
    case 'puzzle':
      if (e.kind === 'solved') a.play('solved');
      else if (e.kind === 'wrong') a.play('wrong');
      else a.play(w.level.def.puzzles.some((p) => p.t === 'sequence' && p.bells.some((b) => b.id === e.id)) ? 'bell' : 'press', e, 1, PENTA[e.step % 6]);
      break;
    case 'trap': a.play(e.type === 'flame' ? 'flame' : 'spikes', e, 0.7); break;
    case 'bossStart': a.play('roar', undefined, 1, ALERT[e.type]?.[1] ?? 1); break;
    case 'bossPhase': a.play('roar', undefined, 1, (ALERT[e.type]?.[1] ?? 1) * 0.85); break;
    case 'bossDown': a.play('bossDown'); break;
    case 'summon': a.play('shadow', e, 0.6); break;
    case 'swap': a.play('swap'); break;
    case 'shellBurst': case 'shock': a.play('shock'); break;
  }
}
