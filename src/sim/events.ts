import type { Loot } from '../data/types';

/** Everything the presentation layer may want to react to. The sim never reads these back. */
export type GameEvent =
  | { e: 'swing'; who: number; anim: string; heavy: boolean; weapon?: string }
  | { e: 'hit'; id: number; x: number; z: number; dx: number; dz: number; dmg: number; crit: boolean; heavy: boolean; counter: boolean; element?: string; shake: number }
  | { e: 'dot'; id: number; x: number; z: number; dmg: number; status: string }
  | { e: 'shieldHit'; id: number; x: number; z: number; dx: number; dz: number }
  | { e: 'shieldBreak'; id: number; x: number; z: number }
  | { e: 'poiseBreak'; id: number; x: number; z: number; boss: boolean }
  | { e: 'freeze'; id: number; x: number; z: number }
  | { e: 'chain'; points: { x: number; z: number }[] }
  | { e: 'kill'; id: number; type: string; x: number; z: number; boss: boolean }
  | { e: 'alert'; id: number; x: number; z: number; type: string }
  | { e: 'windup'; id: number; anim: string; x: number; z: number; danger: boolean; type: string; sound?: string }
  | { e: 'enemyStrike'; id: number; anim: string; x: number; z: number; shake: number; sound?: string }
  | { e: 'shoot'; id: number; x: number; z: number; kind: string }
  | { e: 'land'; x: number; z: number; kind: string; color: number }
  | { e: 'hazard'; id: number; x: number; z: number; look: string; r: number; shake: number }
  | { e: 'playerHit'; x: number; z: number; dx: number; dz: number; dmg: number; heavy: boolean }
  | { e: 'block'; x: number; z: number; dx: number; dz: number }
  | { e: 'guardBreak'; x: number; z: number }
  | { e: 'parry'; x: number; z: number; id: number }
  | { e: 'dodge'; x: number; z: number; dx: number; dz: number }
  | { e: 'perfectDodge'; x: number; z: number }
  | { e: 'charge'; full: boolean }
  | { e: 'slam'; x: number; z: number; r: number; full: boolean }
  | { e: 'step'; x: number; z: number }
  | { e: 'skill'; id: string; x: number; z: number; facing: number }
  | { e: 'denied'; why: 'stamina' | 'cooldown' | 'flask' | 'locked' | 'empty' }
  | { e: 'heal'; n: number; x: number; z: number }
  | { e: 'drink' }
  | { e: 'playerDeath'; x: number; z: number; gold: number }
  | { e: 'secondWind'; x: number; z: number }
  | { e: 'gold'; n: number; x: number; z: number }
  | { e: 'goldRecovered'; n: number; x: number; z: number }
  | { e: 'loot'; loot: Loot; x: number; z: number }
  | { e: 'xp'; n: number }
  | { e: 'levelUp'; level: number }
  | { e: 'chest'; id: string; x: number; z: number; big: boolean }
  | { e: 'door'; id: string; x: number; z: number; open: boolean }
  | { e: 'lamp'; id: string; first: boolean; x: number; z: number }
  | { e: 'note'; id: string }
  | { e: 'fish'; state: 'cast' | 'bite' | 'early' | 'late' }
  | { e: 'fish'; state: 'caught'; name: string; gold: number }
  | { e: 'talk'; npc: string }
  | { e: 'exit'; id: string; to: string; spawn: string }
  | { e: 'trigger'; id: string; toast?: string; tutorial?: string; scene?: string }
  | { e: 'puzzle'; id: string; kind: 'press' | 'wrong' | 'solved'; x: number; z: number; step: number }
  | { e: 'encounter'; id: string; state: 'start' | 'wave' | 'clear' }
  | { e: 'trial'; mode: 'rush' | 'survival'; state: 'wave' | 'clear' | 'done'; n: number }
  | { e: 'trap'; x: number; z: number; type: string }
  | { e: 'bossStart'; id: number; type: string }
  | { e: 'bossPhase'; id: number; type: string; phase: number; line?: string }
  | { e: 'bossDown'; id: number; type: string; x: number; z: number }
  | { e: 'quest'; id: string; n: number; of: number }
  | { e: 'questDone'; id: string }
  | { e: 'summon'; x: number; z: number }
  | { e: 'swap'; kind: string }
  | { e: 'tonic'; id: string }
  | { e: 'bolt'; x: number; z: number }
  | { e: 'shellBurst'; x: number; z: number; r: number }
  | { e: 'shock'; x: number; z: number; r: number };
