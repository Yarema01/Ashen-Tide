import { BALANCE } from '../data/balance';
import { ARMORS, ITEMS } from '../data/items';
import { SKILL_NUMBERS } from '../data/skills';
import { WEAPONS } from '../data/weapons';
import { NEXT_VOYAGE, type TrialMode } from '../data/trials';
import type { EncounterDef, HitShape, LevelDef, Loot } from '../data/types';
import { angleTo, dist, Rng } from '../core/math';
import { killEnemy } from './combat';
import { createEnemy, updateEnemy } from './enemy';
import type { Body, Enemy, Hazard, Pickup, Player, Projectile } from './entities';
import type { GameEvent } from './events';
import { spawnHazard, spawnProjectile, updateHazards, updateProjectiles } from './hazards';
import type { PlayerInput } from './input';
import { Interactions, type Prompt } from './interact';
import { insideShape, shapeDistance } from './field';
import { Level } from './level';
import { updateLock } from './lock';
import { bufferInput, updatePlayer } from './player';
import { addCount, deriveStats, hasFlag, setFlag, type Profile, type Stats } from './profile';
import { isPlaced, questFound } from './quests';
import { pushBack } from './skills';
import { gainWeapon } from './trade';
import { Trial } from './trial';

export interface WorldOptions {
  /** Spawn name, lamp id or an exact position. */
  at?: string | { x: number; z: number; facing: number };
  seed?: number;
  difficulty?: { hp: number; dmg: number };
  /** Starts a fight in Brannagh's pit. */
  trial?: TrialMode;
}

export interface EncounterState {
  def: EncounterDef;
  state: 'idle' | 'active' | 'done';
  wave: number;
}

export class World {
  readonly level: Level;
  readonly rng: Rng;
  readonly difficulty: { hp: number; dmg: number };
  /** What enemies are worth: more on every voyage after the first. */
  readonly worth = { xp: 1, gold: 1 };
  readonly trial: Trial | null = null;
  readonly player: Player;
  readonly interactions: Interactions;
  stats: Stats;
  enemies: Enemy[] = [];
  projectiles: Projectile[] = [];
  hazards: Hazard[] = [];
  pickups: Pickup[] = [];
  encounters: EncounterState[];
  boss: { enemy: Enemy; state: 'waiting' | 'fighting' | 'done' } | null = null;
  events: GameEvent[] = [];
  prompt: Prompt | null = null;
  time = 0;
  hitstop = 0;
  slow = { scale: 1, t: 0 };
  /** Still Water / Slack Tide: everything but the player runs slower. */
  tide = { t: 0, scale: 1 };
  /** Set when the story takes over and combat must stop. */
  over = false;
  god = false;
  /** The enemy the player is locked on to. */
  lock: Enemy | null = null;
  /** Gamepad aim help: 0 off, 1 light, 2 strong. */
  assist: 0 | 1 | 2 = 2;
  /** True while a mouse aims: it needs no help. */
  precise = true;
  private ids = 1;
  private later: { t: number; run: () => void }[] = [];
  private navT = 0;

  constructor(
    def: LevelDef,
    readonly profile: Profile,
    opt: WorldOptions = {},
  ) {
    this.level = new Level(def);
    this.rng = new Rng(opt.seed ?? 1234567);
    this.difficulty = { hp: opt.difficulty?.hp ?? 1, dmg: opt.difficulty?.dmg ?? 1 };
    if (profile.cycle > 0) {
      const { more, regions } = NEXT_VOYAGE;
      const r = regions[def.region];
      this.difficulty.hp *= r.hp * (1 + more.hp * (profile.cycle - 1));
      this.difficulty.dmg *= r.dmg * (1 + more.dmg * (profile.cycle - 1));
      this.worth = { xp: r.xp, gold: r.gold };
    }
    this.stats = deriveStats(profile);
    const at = this.locate(opt.at);
    this.player = this.createPlayer(at.x, at.z, at.facing);
    this.encounters = def.encounters.map((e) => ({ def: e, state: hasFlag(profile, this.key('enc', e.id)) ? 'done' : 'idle', wave: 0 }));
    this.interactions = new Interactions(this);
    this.populate();
    if (def.boss && !hasFlag(profile, def.boss.flag)) {
      const b = this.spawnEnemy(def.boss.type, def.boss.x, def.boss.z);
      b.dormant = true;
      b.state = 'idle';
      b.facing = b.pfacing = angleTo(b.x, b.z, at.x, at.z);
      this.boss = { enemy: b, state: 'waiting' };
    }
    if (opt.trial) this.trial = new Trial(this, opt.trial);
    if (profile.lost?.level === def.id) this.pickups.push(this.makePickup(profile.lost.x, profile.lost.z, { t: 'gold', n: profile.lost.gold }, true));
  }

  key(kind: string, id: string): string {
    return `${kind}:${this.level.def.id}:${id}`;
  }

  newId(): number {
    return this.ids++;
  }

  emit(e: GameEvent): void {
    this.events.push(e);
  }

  /** Hands over all queued events. */
  drain(): GameEvent[] {
    const list = this.events;
    this.events = [];
    return list;
  }

  private locate(at: WorldOptions['at']): { x: number; z: number; facing: number } {
    const def = this.level.def;
    if (at && typeof at === 'object') return at;
    const lamp = def.lamps.find((l) => l.id === at);
    if (lamp) {
      const spot = this.level.settle(lamp.x + 1, lamp.z + 1.4, BALANCE.player.radius);
      return { ...spot, facing: angleTo(spot.x, spot.z, lamp.x, lamp.z) + Math.PI };
    }
    return (at && def.spawns[at]) || def.spawns.start || Object.values(def.spawns)[0];
  }

  private createPlayer(x: number, z: number, facing: number): Player {
    return {
      id: 0, x, z, px: x, pz: z, r: BALANCE.player.radius, facing, pfacing: facing, kx: 0, kz: 0,
      hp: this.stats.maxHp, stamina: this.stats.maxStamina, staminaWait: 0, state: 'free', t: 0, vx: 0, vz: 0,
      attack: null, combo: 0, comboRest: 9, charge: 0, iframes: 0, grace: 0, perfectReady: false, dodgeX: 0, dodgeZ: 0,
      blockT: 9, blockRest: 0, parryReady: true, counterT: 0, counterTarget: -1, staggerTime: 0, buffer: null, bufferT: 0,
      skill: null, cooldowns: {}, shell: null, buffs: [], chain: 0, chainT: 0, shock: 0, drank: false, secondWind: true,
      status: {}, stepT: 0,
    };
  }

  /** (Re)creates the ordinary enemies of the level. */
  populate(): void {
    this.enemies = this.enemies.filter((e) => e.slot < 0 && e.encounter !== 'summon' && e.state !== 'dead');
    this.level.def.enemies.forEach((s, i) => {
      if (!isPlaced(this.profile, s.quest)) return;
      const e = this.spawnEnemy(s.type, s.x, s.z, this.rng.range(0, 6.28));
      e.slot = i;
    });
  }

  spawnEnemy(type: string, x: number, z: number, facing?: number): Enemy {
    const e = createEnemy(this, type, x, z, facing ?? angleTo(x, z, this.player.x, this.player.z));
    this.level.push(e);
    e.px = e.homeX = e.x;
    e.pz = e.homeZ = e.z;
    if (facing === undefined) {
      e.state = 'spawn';
      e.t = 0;
    }
    this.enemies.push(e);
    return e;
  }

  refreshStats(): void {
    const before = this.stats.maxHp;
    this.stats = deriveStats(this.profile);
    const p = this.player;
    if (this.stats.maxHp > before && p.state !== 'dead') p.hp += this.stats.maxHp - before;
    p.hp = Math.min(p.hp, this.stats.maxHp);
    p.stamina = Math.min(p.stamina, this.stats.maxStamina);
  }

  // ------------------------------------------------------------------ time

  freeze(t: number): void {
    this.hitstop = Math.max(this.hitstop, t);
  }

  slowMotion(scale: number, t: number): void {
    this.slow = { scale, t };
  }

  after(t: number, run: () => void): void {
    if (t <= 0) run();
    else this.later.push({ t, run });
  }

  slackTide(): void {
    const n = SKILL_NUMBERS.slackTide;
    if (this.tide.t < n.time) this.tide = { t: n.time, scale: n.scale };
    this.player.stamina = Math.min(this.stats.maxStamina, this.player.stamina + n.stamina);
  }

  step(dt: number, inp: PlayerInput): void {
    const p = this.player;
    remember(p);
    this.enemies.forEach(remember);
    this.projectiles.forEach(remember);
    this.pickups.forEach(remember);
    for (const h of this.hazards) {
      h.pangle = h.angle;
      h.preach = h.reach;
    }
    if (this.hitstop > 0) {
      this.hitstop -= dt;
      bufferInput(p, inp);
      return;
    }
    if (this.slow.t > 0) {
      this.slow.t -= dt;
      dt *= this.slow.scale;
    }
    this.time += dt;
    this.profile.stats.time += dt;
    let edt = dt;
    if (this.tide.t > 0) {
      this.tide.t -= dt;
      edt = dt * this.tide.scale;
    }

    this.navT -= dt;
    if (this.navT <= 0) {
      this.navT = 0.2;
      if (this.enemies.some((e) => e.state === 'chase')) this.level.nav.solve(p.x, p.z, 45);
    }

    updateLock(this, inp);
    updatePlayer(this, dt, inp);
    for (const e of this.enemies) {
      if (e.def.boss || dist(e.x, e.z, p.x, p.z) < 46) updateEnemy(this, e, edt);
    }
    this.separate(edt);
    if (this.later.length) {
      for (const l of this.later) l.t -= edt;
      const due = this.later.filter((l) => l.t <= 0);
      this.later = this.later.filter((l) => l.t > 0);
      due.forEach((l) => l.run());
    }
    updateProjectiles(this, dt, edt);
    updateHazards(this, dt, edt);
    this.updatePickups(dt);
    this.updateEncounters();
    this.updateBoss();
    this.trial?.update(dt);
    this.interactions.update(dt, edt, inp);
    if (this.enemies.some((e) => e.state === 'dead' && e.t > 2.2 && !e.def.boss)) this.enemies = this.enemies.filter((e) => e.state !== 'dead' || e.t <= 2.2 || e.def.boss);
  }

  private separate(dt: number): void {
    const list = this.enemies;
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (a.state === 'dead' || a.dormant || a.lift > 0) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (b.state === 'dead' || b.dormant || b.lift > 0) continue;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const min = a.r + b.r + 0.12;
        if (Math.abs(dx) > min || Math.abs(dz) > min) continue;
        const d = Math.hypot(dx, dz);
        if (d >= min || d < 1e-4) continue;
        const push = (min - d) * Math.min(1, dt * 10);
        const share = b.def.mass / (a.def.mass + b.def.mass);
        this.level.move(a, (-dx / d) * push * share, (-dz / d) * push * share);
        this.level.move(b, (dx / d) * push * (1 - share), (dz / d) * push * (1 - share));
      }
    }
  }

  // ------------------------------------------------------------------ player helpers

  heal(n: number): void {
    const p = this.player;
    if (p.state === 'dead') return;
    const got = Math.min(this.stats.maxHp - p.hp, Math.round(n));
    if (got <= 0) return;
    p.hp += got;
    this.emit({ e: 'heal', n: got, x: p.x, z: p.z });
  }

  swapWeapon(): void {
    const { equipped } = this.profile;
    const s = this.player.state;
    if (equipped[1] === null || (s !== 'free' && s !== 'block' && !(s === 'attack' && this.player.attack?.phase === 'recovery'))) return;
    this.profile.hand = this.profile.hand === 0 ? 1 : 0;
    this.player.combo = 0;
    if (s === 'attack') {
      this.player.state = 'free';
      this.player.attack = null;
    }
    this.refreshStats();
    this.emit({ e: 'swap', kind: this.stats.weapon.kind });
  }

  drinkTonic(): void {
    const id = this.profile.tonic;
    if (!id || !(this.profile.items[id] > 0)) {
      this.emit({ e: 'denied', why: 'empty' });
      return;
    }
    const p = this.player;
    addCount(this.profile.items, id, -1);
    const effect = ITEMS[id].effect;
    if (effect.t === 'cleanse') p.status = {};
    else {
      p.buffs = p.buffs.filter((b) => b.id !== id);
      p.buffs.push({ id, stat: effect.stat, amount: effect.amount, t: effect.time, time: effect.time });
    }
    this.emit({ e: 'tonic', id });
  }

  waveSlash(dmg: number, width: number): void {
    const p = this.player;
    const q = spawnProjectile(this, 'waveSlash', p.id, p.x + Math.sin(p.facing) * 0.8, p.z + Math.cos(p.facing) * 0.8, p.facing);
    q.team = 'player';
    q.dmg = dmg;
    q.width = width;
    q.pierce = true;
    q.element = 'tide';
  }

  /** Sends one of the player's own weapons flying. */
  throwAt(id: string, facing: number, o: Pick<Projectile, 'dmg' | 'width' | 'pierce' | 'knock' | 'poise' | 'proc' | 'element'>): void {
    const p = this.player;
    Object.assign(spawnProjectile(this, id, p.id, p.x + Math.sin(facing) * 0.7, p.z + Math.cos(facing) * 0.7, facing), o, { team: 'player' });
  }

  playerHazard(id: string, x: number, z: number): void {
    spawnHazard(this, id, this.player.id, x, z, { team: 'player' });
  }

  burstShell(): void {
    const p = this.player;
    p.shell = null;
    const r = SKILL_NUMBERS.wardShell.burst;
    this.emit({ e: 'shellBurst', x: p.x, z: p.z, r });
    pushBack(this, p.x, p.z, r, 0.6);
  }

  shockwave(x: number, z: number, r: number, dmg: number): void {
    this.emit({ e: 'shock', x, z, r });
    pushBack(this, x, z, r, dmg);
  }

  /** Lets sword swings ring bells, flip pods and turn mirrors. */
  strikeScenery(shape: HitShape, hit: Set<number>): void {
    this.interactions.struck(shape, hit);
  }

  // ------------------------------------------------------------------ pickups

  private makePickup(x: number, z: number, loot: Loot, purse = false): Pickup {
    return { id: this.newId(), x, z, px: x, pz: z, r: 0.25, facing: 0, pfacing: 0, kx: 0, kz: 0, loot, t: 0, vx: 0, vz: 0, purse };
  }

  dropLoot(x: number, z: number, loot: Loot): void {
    const q = this.makePickup(x, z, loot);
    const a = this.rng.range(0, Math.PI * 2);
    const v = this.rng.range(2, 4);
    q.vx = Math.sin(a) * v;
    q.vz = Math.cos(a) * v;
    this.pickups.push(q);
  }

  dropGold(x: number, z: number, n: number): void {
    const parts = Math.min(5, Math.max(1, Math.round(n / 6)));
    for (let i = 0; i < parts; i++) this.dropLoot(x, z, { t: 'gold', n: Math.floor(n / parts) + (i < n % parts ? 1 : 0) });
  }

  private updatePickups(dt: number): void {
    const p = this.player;
    for (const q of this.pickups) {
      q.t += dt;
      const d = dist(q.x, q.z, p.x, p.z);
      if (q.purse) {
        if (d < 1.1 && p.state !== 'dead') {
          const n = this.profile.lost?.gold ?? 0;
          this.profile.gold += n;
          this.profile.lost = null;
          this.emit({ e: 'goldRecovered', n, x: q.x, z: q.z });
          q.t = Infinity;
        }
        continue;
      }
      if (q.t > 0.45 && d < 5.5 && p.state !== 'dead') {
        const a = angleTo(q.x, q.z, p.x, p.z);
        const v = Math.min(16, 5 + q.t * 9);
        q.vx = Math.sin(a) * v;
        q.vz = Math.cos(a) * v;
        q.x += q.vx * dt;
        q.z += q.vz * dt;
        if (d < 0.7) {
          this.collect(q.loot, q.x, q.z);
          q.t = Infinity;
        }
      } else {
        this.level.move(q, q.vx * dt, q.vz * dt);
        const k = Math.exp(-5 * dt);
        q.vx *= k;
        q.vz *= k;
      }
    }
    if (this.pickups.some((q) => q.t === Infinity)) this.pickups = this.pickups.filter((q) => q.t !== Infinity);
  }

  collect(loot: Loot, x: number, z: number): void {
    const f = this.profile;
    switch (loot.t) {
      case 'gold':
        f.gold += loot.n;
        this.emit({ e: 'gold', n: loot.n, x, z });
        return;
      case 'mat':
        addCount(f.materials, loot.id, loot.n);
        questFound(this, loot.id);
        break;
      case 'item':
        addCount(f.items, loot.id, loot.n);
        if (!f.tonic) f.tonic = loot.id;
        break;
      case 'rune':
        addCount(f.runes, loot.id, 1);
        break;
      case 'weapon':
        // A weapon bought earlier is worth its price when found again.
        if (!gainWeapon(f, loot.id)) {
          const n = Math.round((WEAPONS[loot.id].price ?? 200) / 2);
          f.gold += n;
          this.emit({ e: 'gold', n, x, z });
          return;
        }
        break;
      case 'armor':
        if (f.armors.includes(loot.id)) {
          const n = Math.round((ARMORS[loot.id].price ?? 200) / 2);
          f.gold += n;
          this.emit({ e: 'gold', n, x, z });
          return;
        }
        f.armors.push(loot.id);
        break;
      case 'key':
        if (!f.keys.includes(loot.id)) f.keys.push(loot.id);
        questFound(this, loot.id);
        break;
      case 'flask':
        f.flask.max = Math.min(BALANCE.flask.max, f.flask.max + 1);
        f.flask.charges++;
        break;
    }
    this.emit({ e: 'loot', loot, x, z });
  }

  // ------------------------------------------------------------------ encounters and bosses

  private updateEncounters(): void {
    const p = this.player;
    for (const s of this.encounters) {
      if (s.state === 'idle') {
        if (p.state === 'dead' || shapeDistance(s.def.area, p.x, p.z) > -0.9) continue;
        s.state = 'active';
        s.wave = 0;
        this.sealDoors(s.def.doors, false);
        this.emit({ e: 'encounter', id: s.def.id, state: 'start' });
        this.spawnWave(s);
      } else if (s.state === 'active') {
        if (this.enemies.some((e) => e.encounter === s.def.id && e.state !== 'dead')) continue;
        s.wave++;
        if (s.wave < s.def.waves.length) {
          this.emit({ e: 'encounter', id: s.def.id, state: 'wave' });
          this.spawnWave(s);
        } else {
          s.state = 'done';
          setFlag(this.profile, this.key('enc', s.def.id));
          this.sealDoors(s.def.doors, true);
          this.emit({ e: 'encounter', id: s.def.id, state: 'clear' });
        }
      }
    }
  }

  private spawnWave(s: EncounterState): void {
    for (const o of s.def.waves[s.wave]) {
      const e = this.spawnEnemy(o.type, o.x, o.z);
      e.encounter = s.def.id;
      this.emit({ e: 'summon', x: e.x, z: e.z });
    }
  }

  sealDoors(ids: string[], open: boolean): void {
    for (const id of ids) {
      const door = this.level.door(id);
      if (!door || door.open === open) continue;
      this.level.setDoor(door, open);
      this.emit({ e: 'door', id, x: door.def.x, z: door.def.z, open });
    }
  }

  private updateBoss(): void {
    const b = this.boss;
    const def = this.level.def.boss;
    if (!b || !def || b.state !== 'waiting' || this.player.state === 'dead') return;
    if (!insideShape(def.arena, this.player.x, this.player.z) || shapeDistance(def.arena, this.player.x, this.player.z) > -1.6) return;
    this.sealDoors(def.doors, false);
    this.startBoss(b.enemy);
  }

  startBoss(e: Enemy): void {
    this.boss = { enemy: e, state: 'fighting' };
    e.dormant = false;
    e.state = 'phase';
    e.invulnerable = true;
    e.t = 0;
    this.emit({ e: 'bossStart', id: e.id, type: e.def.id });
  }

  bossDown(e: Enemy): void {
    const def = this.level.def.boss;
    this.hazards = this.hazards.filter((h) => h.team === 'player');
    this.projectiles = this.projectiles.filter((q) => q.team === 'player');
    this.later = [];
    for (const o of this.enemies) if (o !== e && o.summoned && o.state !== 'dead') killEnemy(this, o);
    if (this.boss?.enemy === e) this.boss.state = 'done';
    if (def) {
      setFlag(this.profile, def.flag);
      this.sealDoors(def.doors, true);
      this.interactions.syncFlags();
      if (def.reward) this.dropLoot(e.x, e.z, def.reward);
    }
    this.emit({ e: 'bossDown', id: e.id, type: e.def.id, x: e.x, z: e.z });
  }

  get inCombat(): boolean {
    return this.enemies.some((e) => !['idle', 'dead', 'return'].includes(e.state) && !e.dormant && e.def.ai !== 'dummy');
  }
}

function remember(b: Body): void {
  b.px = b.x;
  b.pz = b.z;
  b.pfacing = b.facing;
}
