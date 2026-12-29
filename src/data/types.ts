/** Shared shapes for all content files. Content is plain data; the sim gives it meaning. */

// ---------------------------------------------------------------- combat

export type HitShape =
  | { t: 'arc'; range: number; angle: number }
  | { t: 'circle'; r: number; ahead?: number }
  | { t: 'line'; len: number; width: number };

export type StatusId = 'bleed' | 'burn' | 'chill' | 'poison';
export type RuneElement = 'fire' | 'frost' | 'poison' | 'lightning';
export type WeaponKind = 'longsword' | 'twin' | 'great' | 'harpoon' | 'spear';

export interface PlayerAttack {
  id: string;
  anim: string;
  /** Seconds. */
  windup: number;
  active: number;
  recovery: number;
  /** Seconds after the active phase when the next combo input is accepted. */
  chain: number;
  /** Multiplier on weapon damage, per hit. */
  dmg: number;
  /** Number of separate hits spread over the active phase. */
  hits?: number;
  poise: number;
  /** Damage dealt to an enemy shield. */
  guard: number;
  breaksShield?: boolean;
  stamina: number;
  shape: HitShape;
  lunge: number;
  knock: number;
  hitstop: number;
  shake: number;
  /** Rune stacks applied per hit. */
  proc: number;
  bleed?: number;
  superArmor?: boolean;
  /** The weapon itself is thrown: the shape is not used, the projectile hits instead. */
  throws?: { id: string; width: number; pull: number };
}

export interface Moveset {
  light: PlayerAttack[];
  finisher: PlayerAttack;
  heavy: PlayerAttack;
  /** When set, holding heavy charges and releases this instead. */
  charged?: PlayerAttack;
  chargeTime?: number;
  counter: PlayerAttack;
  guard: { reduction: number; stamina: number; parry: number };
  moveSpeed: number;
}

export interface WeaponDef {
  id: string;
  name: string;
  kind: WeaponKind;
  desc: string;
  damage: number;
  crit: number;
  runeSlots: number;
  /** Extra effect line and hook. */
  perk?: { id: 'bleedEdge' | 'emberCore' | 'tideReach' | 'rimeThrow' | 'lifeTide' | 'stormStep' | 'maelstrom'; text: string };
  price?: number;
}

// ---------------------------------------------------------------- enemies

export type Spawn =
  | { t: 'projectile'; id: string; count?: number; spread?: number; ring?: boolean }
  | {
      t: 'hazard';
      id: string;
      pattern: 'self' | 'ahead' | 'target' | 'ring' | 'line' | 'scatter' | 'fan' | 'centre';
      count?: number;
      radius?: number;
      delay?: number;
      stagger?: number;
      dist?: number;
    }
  | { t: 'summon'; enemy: string; count: number; max: number; radius: number };

export interface Beat {
  windup: number;
  active: number;
  /** Pause after the hit before the next beat. */
  gap?: number;
  anim: string;
  /** Turn rate during wind-up, radians per second. */
  track?: number;
  shape?: HitShape;
  dmg?: number;
  knock?: number;
  /** Whether a timed block parries this hit. Defaults to true. */
  parry?: boolean;
  unblockable?: boolean;
  move?: { kind: 'step' | 'leap' | 'charge' | 'back'; dist: number };
  spawn?: Spawn[];
  status?: { id: StatusId; stacks: number };
  shake?: number;
  sound?: string;
}

export interface EnemyMove {
  id: string;
  min: number;
  max: number;
  cooldown: number;
  weight: number;
  recovery: number;
  beats: Beat[];
  /** Cannot be interrupted by poise damage while attacking. */
  armored?: boolean;
}

export interface BossPhase {
  /** Phase starts when health falls to this fraction. */
  at: number;
  moves: string[];
  speed?: number;
  /** Walking speed in this phase, when it differs from the usual one. 0 stands still. */
  walk?: number;
  /** The room goes dark except for what burns. */
  dark?: boolean;
  /** Move played once when the phase starts. */
  opener?: string;
  line?: string;
}

export interface EnemyDef {
  id: string;
  name: string;
  model: string;
  hp: number;
  /** Flat percentage damage reduction 0..1. */
  armor?: number;
  poise: number;
  speed: number;
  radius: number;
  height: number;
  mass: number;
  xp: number;
  gold: [number, number];
  drops: { id: string; chance: number; n?: number }[];
  sight: number;
  leash: number;
  ai: 'dummy' | 'melee' | 'ranged' | 'pack' | 'static' | 'boss';
  /** Distance band the enemy tries to hold between attacks. */
  hold: [number, number];
  /** Seconds between attacks. */
  pace: [number, number];
  shield?: { hp: number; angle: number };
  resist?: Partial<Record<RuneElement, number>>;
  moves: EnemyMove[];
  boss?: { title: string; phases: BossPhase[]; intro: string; outro: string; /** Move used only in New Game+, from the second phase on. */ again?: string };
}

export interface ProjectileDef {
  id: string;
  speed: number;
  radius: number;
  life: number;
  dmg: number;
  knock: number;
  model: string;
  color: number;
  homing?: number;
  parry?: boolean;
  unblockable?: boolean;
  status?: { id: StatusId; stacks: number };
  /** Hazard left where it lands. */
  land?: string;
}

export interface HazardDef {
  id: string;
  kind: 'burst' | 'pool' | 'ring' | 'beam' | 'wave';
  /** Warning time before it can hurt. */
  delay: number;
  /** Time it stays dangerous after the warning. */
  life: number;
  r: number;
  dmg: number;
  knock?: number;
  unblockable?: boolean;
  /** Seconds between pool ticks. */
  tick?: number;
  /** Ring expansion, wave travel (m/s) or beam rotation (rad/s). */
  speed?: number;
  /** Ring or wave thickness, beam half width. */
  thick?: number;
  status?: { id: StatusId; stacks: number };
  look: string;
  color: number;
  shake?: number;
}

// ---------------------------------------------------------------- items

export interface MaterialDef {
  id: string;
  name: string;
  desc: string;
  icon: string;
  color: string;
}

export interface RuneDef {
  id: string;
  name: string;
  element: RuneElement;
  tier: 1 | 2 | 3;
  power: number;
  desc: string;
}

export interface ArmorDef {
  id: string;
  name: string;
  weight: 'light' | 'medium' | 'heavy';
  defense: number;
  /** Multipliers. */
  dodgeDistance: number;
  dodgeStamina: number;
  moveSpeed: number;
  staminaRegen: number;
  /** Chance-free resistance to being staggered. */
  poise: number;
  desc: string;
  price?: number;
  colors: { cloth: number; plate: number; trim: number };
}

export interface ConsumableDef {
  id: string;
  name: string;
  desc: string;
  icon: string;
  color: string;
  price: number;
  effect: { t: 'buff'; stat: 'damage' | 'defense' | 'stamina' | 'crit'; amount: number; time: number } | { t: 'cleanse' };
}

// ---------------------------------------------------------------- skills

export type TreeId = 'blade' | 'guard' | 'tide' | 'hunt' | WeaponKind;

export type AttackSlot = 'light' | 'finisher' | 'heavy' | 'charged' | 'counter';

/** What one rank of a weapon skill changes. Every number is per rank. */
export interface WeaponMod {
  /** Attacks changed by the fields up to `superArmor`. */
  moves?: AttackSlot[];
  /** Shares: 0.1 is 10% more. */
  dmg?: number;
  poise?: number;
  reach?: number;
  /** Share shaved off the pause after a swing. */
  quicker?: number;
  bleed?: number;
  hits?: number;
  /** Extra drag of a thrown weapon. */
  pull?: number;
  superArmor?: boolean;
  /** The rest change the fighter while this weapon is held. */
  crit?: number;
  critDamage?: number;
  parry?: number;
  speed?: number;
  leech?: number;
  /** Share shaved off the time to charge a heavy attack. */
  charge?: number;
}

export interface SkillDef {
  id: string;
  tree: TreeId;
  name: string;
  desc: string;
  /** Text for each rank, shown in the tree. */
  ranks: string[];
  requires?: string;
  /** Points that must already be spent in the tree. */
  tier: number;
  /** Grid column in the tree view, 0..2. */
  col: number;
  active?: { cooldown: number; stamina: number };
  /** Picture, when it borrows one instead of having its own. */
  icon?: string;
  /** Weapon skills only: what they change. */
  mod?: WeaponMod;
}

// ---------------------------------------------------------------- levels

export type Shape =
  | { k: 'c'; x: number; z: number; r: number }
  | { k: 'r'; x: number; z: number; w: number; h: number; rot?: number }
  | { k: 'p'; pts: [number, number][]; r: number };

export type EdgeKind = 'sea' | 'cliff' | 'woods' | 'wall' | 'void';

export interface PropDef {
  type: string;
  x: number;
  z: number;
  rot?: number;
  s?: number;
}

export interface ScatterDef {
  type: string;
  /** Tries per 100 square metres. */
  density: number;
  /** Allowed distance to the walkable edge; negative values are outside it. */
  sdf: [number, number];
  scale?: [number, number];
  zone?: Shape;
  edge?: EdgeKind;
  spacing?: number;
}

export type Lock = { by: 'key'; key: string } | { by: 'flag'; flag: string } | { by: 'boss' } | { by: 'encounter' };

export interface DoorDef {
  id: string;
  x: number;
  z: number;
  /** 0 = the door spans the x axis, PI/2 = it spans the z axis. */
  rot: number;
  w: number;
  lock?: Lock;
  look?: 'wood' | 'iron' | 'roots' | 'fog';
}

export type Loot =
  | { t: 'gold'; n: number }
  | { t: 'mat'; id: string; n: number }
  | { t: 'rune'; id: string }
  | { t: 'weapon'; id: string }
  | { t: 'armor'; id: string }
  | { t: 'item'; id: string; n: number }
  | { t: 'key'; id: string; name: string }
  | { t: 'flask' };

export interface ChestDef {
  id: string;
  x: number;
  z: number;
  rot: number;
  loot: Loot[];
  big?: boolean;
  /** Hidden until this flag is set. */
  requires?: string;
}

export type PuzzleDef =
  | { t: 'sequence'; id: string; flag: string; bells: { id: string; x: number; z: number; glyph: string }[]; order: string[] }
  | { t: 'pods'; id: string; flag: string; pods: { id: string; x: number; z: number; lit: boolean; links: string[] }[] }
  | {
      t: 'mirrors';
      id: string;
      flag: string;
      source: { x: number; z: number; dir: number };
      target: { x: number; z: number };
      /** dir counts 45 degree steps for the mirror normal. */
      mirrors: { id: string; x: number; z: number; dir: number }[];
    };

export interface TrapDef {
  type: 'spikes' | 'flame';
  x: number;
  z: number;
  w: number;
  h: number;
  period: number;
  on: number;
  offset?: number;
  rot?: number;
  dmg: number;
}

export interface EncounterDef {
  id: string;
  area: Shape;
  doors: string[];
  waves: { type: string; x: number; z: number }[][];
}

export interface LevelDef {
  id: string;
  name: string;
  subtitle: string;
  kind: 'outdoor' | 'dungeon' | 'village' | 'arena';
  theme: string;
  region: 1 | 2 | 3;
  size: [number, number];
  seed: number;
  /** Strength of the coastline wobble in metres. */
  rough: number;
  walk: Shape[];
  solid: Shape[];
  edge: EdgeKind;
  edges: { kind: EdgeKind; shape: Shape }[];
  /** Named arrival points. */
  spawns: Record<string, { x: number; z: number; facing: number }>;
  props: PropDef[];
  scatter: ScatterDef[];
  /** Things with a `quest` are only there while it is being done. */
  enemies: { type: string; x: number; z: number; quest?: string }[];
  chests: ChestDef[];
  doors: DoorDef[];
  keys: { id: string; name: string; x: number; z: number; quest?: string }[];
  puzzles: PuzzleDef[];
  traps: TrapDef[];
  lamps: { id: string; name: string; x: number; z: number }[];
  notes: { id: string; title: string; text: string; x: number; z: number }[];
  npcs: { id: string; x: number; z: number; facing: number }[];
  exits: {
    id: string;
    x: number;
    z: number;
    r: number;
    to: string;
    spawn: string;
    label: string;
    requires?: string;
    blocked?: string;
  }[];
  triggers: { id: string; area: Shape; once: boolean; toast?: string; tutorial?: string; scene?: string; /** Does nothing until this flag is set. */ requires?: string }[];
  encounters: EncounterDef[];
  boss?: { type: string; x: number; z: number; arena: Shape; doors: string[]; flag: string; /** Handed over when the boss falls, on top of what it drops. */ reward?: Loot };
  music: string;
  /** Places at the water where a line can be cast. */
  fishing?: { x: number; z: number }[];
}

// ---------------------------------------------------------------- companions

export interface PetDef {
  id: string;
  name: string;
  /** What animal it is. */
  kind: string;
  desc: string;
  icon: string;
  speed: number;
  /** Height above the ground it flies at; 0 walks. */
  fly: number;
  /** How far from the player it goes for gold and materials. */
  fetch: number;
  /** Damage of a bite, as a share of the player's damage. */
  dmg: number;
  /** Seconds between bites. */
  every: number;
  /** Seconds a bitten enemy turns on the animal instead of the player. */
  taunt: number;
}
