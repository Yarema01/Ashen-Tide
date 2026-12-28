import type { EnemyDef, EnemyMove, HazardDef, Loot, PlayerAttack, ProjectileDef, StatusId } from '../data/types';

export interface Body {
  id: number;
  x: number;
  z: number;
  /** Previous step, for render interpolation. */
  px: number;
  pz: number;
  r: number;
  facing: number;
  pfacing: number;
  /** Knockback velocity. */
  kx: number;
  kz: number;
}

export interface Status {
  n: number;
  t: number;
  tick: number;
  power: number;
}
export type StatusSet = Partial<Record<StatusId, Status>>;

export type Phase = 'windup' | 'active' | 'recovery';

export interface PlayerAttackState {
  def: PlayerAttack;
  phase: Phase;
  t: number;
  sub: number;
  hit: Set<number>;
  counter: boolean;
  lunged: number;
}

export type PlayerStateName = 'free' | 'attack' | 'charge' | 'dodge' | 'block' | 'stagger' | 'skill' | 'drink' | 'dead' | 'rest';
export type BufferedAction = 'light' | 'heavy' | 'dodge' | 'skill1' | 'skill2' | 'skill3' | 'potion' | null;

export interface Player extends Body {
  hp: number;
  stamina: number;
  staminaWait: number;
  state: PlayerStateName;
  t: number;
  vx: number;
  vz: number;
  attack: PlayerAttackState | null;
  combo: number;
  comboRest: number;
  charge: number;
  iframes: number;
  grace: number;
  /** False once this dodge has already counted as perfect. */
  perfectReady: boolean;
  dodgeX: number;
  dodgeZ: number;
  blockT: number;
  blockRest: number;
  parryReady: boolean;
  counterT: number;
  counterTarget: number;
  staggerTime: number;
  buffer: BufferedAction;
  bufferT: number;
  skill: { id: string; rank: number; hits: number; hit: Set<number> } | null;
  cooldowns: Record<string, number>;
  shell: { hp: number; max: number; t: number } | null;
  buffs: { id: string; stat: 'damage' | 'defense' | 'stamina' | 'crit'; amount: number; t: number; time: number }[];
  chain: number;
  chainT: number;
  shock: number;
  drank: boolean;
  secondWind: boolean;
  status: StatusSet;
  stepT: number;
}

export type EnemyStateName = 'idle' | 'alert' | 'chase' | 'attack' | 'recover' | 'stagger' | 'frozen' | 'phase' | 'return' | 'spawn' | 'dead';

export interface Enemy extends Body {
  def: EnemyDef;
  /** Index into the level's enemy list, or -1 for summons. */
  slot: number;
  encounter: string | null;
  hp: number;
  maxHp: number;
  poise: number;
  poiseWait: number;
  state: EnemyStateName;
  t: number;
  staggerTime: number;
  move: EnemyMove | null;
  beat: number;
  beatPhase: 'windup' | 'active' | 'gap';
  bt: number;
  landed: boolean;
  /** Locked landing point for leaps and charges. */
  tx: number;
  tz: number;
  sx: number;
  sz: number;
  lift: number;
  cooldowns: Record<string, number>;
  wait: number;
  strafe: number;
  strafeT: number;
  homeX: number;
  homeZ: number;
  shield: number;
  phase: number;
  /** Boss waits for its arena trigger. */
  dormant: boolean;
  invulnerable: boolean;
  status: StatusSet;
  /** Seconds since last damaged; drives hit flashes and health bars. */
  hurtT: number;
  /** Current walking speed, for animation. */
  gait: number;
  summoned: boolean;
}

export interface Projectile extends Body {
  def: ProjectileDef;
  team: 'enemy' | 'player';
  owner: number;
  vx: number;
  vz: number;
  t: number;
  hit: Set<number>;
  dmg: number;
  width: number;
  pierce: boolean;
  /** Player shots only: how hard they push (negative pulls), how much they shake balance and guard. */
  knock?: number;
  poise?: number;
  proc?: number;
  element?: string;
}

export interface Hazard {
  id: number;
  def: HazardDef;
  owner: number;
  team: 'enemy' | 'player';
  x: number;
  z: number;
  angle: number;
  pangle: number;
  /** Ring radius or wave travel distance. */
  reach: number;
  preach: number;
  t: number;
  delay: number;
  r: number;
  hitT: number;
  fired: boolean;
}

export interface Pickup extends Body {
  loot: Loot;
  t: number;
  vx: number;
  vz: number;
  /** Lost gold waits to be found and is not drawn to the player. */
  purse: boolean;
}
