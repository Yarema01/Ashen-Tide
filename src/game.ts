import { desktop } from './desktop';
import { AudioEngine } from './audio/audio';
import { TRACKS } from './audio/music';
import { BALANCE } from './data/balance';
import { LEVELS } from './data/levels';
import { QUEST_SCENES, QUESTS } from './data/quests';
import { objective, SCENES, TALK, TUTORIALS, type Step } from './data/story';
import { Bot, GOOD } from './debug/bot';
import { debugScreen, outfit } from './debug/debug';
import { getLang, missing, quote, setLang, tr, type Lang } from './i18n';
import { Input, type Action } from './input/input';
import { ProceduralModels } from './render/models/procedural';
import { GameView, QUALITY } from './render/view';
import { DIFFICULTY, Saves, type Settings } from './save';
import { newDeeds, rememberBosses } from './sim/deeds';
import type { GameEvent } from './sim/events';
import { idleInput, type PlayerInput } from './sim/input';
import { hasFlag, isFinished, newProfile, nextVoyage, setFlag, type Profile } from './sim/profile';
import { activeQuests, finishQuest, isDone, questFor, questProgress, startQuest } from './sim/quests';
import { World, type WorldOptions } from './sim/world';
import { playEvent } from './sounds';
import { rumbleFor } from './rumble';
import { h, setText } from './ui/dom';
import { Hud } from './ui/hud';
import { icon } from './ui/icons';
import { clock, pitScreen } from './ui/pit';
import { MapView } from './ui/map';
import { creditsScreen, noteScreen, pauseScreen, titleScreen } from './ui/menus';
import { packScreen } from './ui/pack';
import { Screens } from './ui/screens';
import { settingsScreen } from './ui/settings';
import { alchemistScreen, restScreen, smithScreen, trainerScreen } from './ui/shops';
import { playScene } from './ui/story';

type Mode = 'title' | 'play' | 'scene' | 'loading' | 'dead';

const ASSIST = { off: 0, light: 1, strong: 2 } as const;
const TEXT = { small: 0.9, normal: 1, large: 1.12 };
const CAMERA = { near: 1.16, normal: 1, far: 0.86 };

const wait = (s: number): Promise<void> => new Promise((r) => setTimeout(r, s * 1000));

/** Owns the loop and connects the sim, the view, sound, menus and saves. */
export class Game {
  readonly saves = new Saves(window.localStorage);
  settings: Settings = this.saves.loadSettings();
  profile: Profile = newProfile();
  readonly view: GameView;
  readonly input: Input;
  readonly audio = new AudioEngine();
  readonly hud: Hud;
  readonly screens: Screens;
  world: World | null = null;
  map: MapView | null = null;
  mode: Mode = 'title';
  god = false;
  /** When on, the bot plays instead of the player. Switched from the debug menu. */
  autoplay = false;
  private bot: Bot | null = null;
  private readonly refused = new Set<string>();
  private last = 0;
  private acc = 0;
  private saveT = 0;
  private miniT = 0;
  private exploreT = 0;
  private fps = { t: 0, n: 0, worst: 0 };
  private fadeTo = { from: 0, to: 0, t: 1, time: 1 };
  private saveWarned = false;
  /** Frame times in milliseconds, for tests and tuning. */
  frames: number[] = [];

  constructor(canvas: HTMLCanvasElement, ui: HTMLElement) {
    this.view = new GameView(canvas, new ProceduralModels());
    this.input = new Input(canvas, this.settings.bindings);
    this.hud = new Hud(this.input);
    const menus = h('div', { style: 'position:absolute;inset:0' });
    ui.append(this.hud.root, menus);
    this.screens = new Screens(menus);
    this.screens.sound = (n) => this.audio.play(n);
    this.screens.onChange = () => this.syncInput();
    this.input.onAction = (a) => this.action(a);
    this.input.onMenu = (k) => this.screens.handle(k);
    this.input.onDevice = () => this.screens.top?.refresh?.();
    this.hud.show(false);
    this.applySettings();
    window.addEventListener('resize', () => this.view.resize());
    const unlock = (): void => this.audio.unlock();
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    window.addEventListener('focus', () => this.away(false));
    window.addEventListener('blur', () => {
      this.away(true);
      if (this.settings.pauseAway && this.mode === 'play' && !this.screens.open && !this.auto) this.screens.push(pauseScreen(this));
    });
    window.addEventListener('beforeunload', () => {
      if (this.mode === 'play' || this.mode === 'dead') this.save();
    });
  }

  /** Texts shown in Ukrainian without a translation. Read by the browser tests. */
  readonly untranslated = missing;

  private away(out: boolean): void {
    const quiet = out && this.settings.muteAway && !this.auto;
    this.audio.volumes.master = quiet ? 0 : this.settings.master;
    this.audio.applyVolumes();
  }

  /** Set by tests to keep the game running without window focus. */
  auto = false;

  async start(): Promise<void> {
    // The desktop window allows sound from the start; a browser waits for a click.
    if (desktop) this.audio.unlock();
    await this.toTitle();
    this.last = performance.now();
    requestAnimationFrame((t) => this.frame(t));
  }

  // ------------------------------------------------------------------ loop

  /** Stops the loop so tests can advance the game by exact amounts. */
  hold = false;

  /** Runs the sim for a set time with fixed input, animating at 120 Hz, and draws one frame. */
  advance(seconds: number, input: Partial<PlayerInput> = {}): void {
    const w = this.world!;
    const n = Math.max(1, Math.round(seconds / BALANCE.step));
    for (let i = 0; i < n && this.world === w; i++) {
      const inp = { ...idleInput(), aim: w.player.facing, aimed: true, ...input };
      if (i > 0) Object.assign(inp, { light: false, heavy: false, dodge: false, interact: false, potion: false, tonic: false, swap: false, lock: false, lockTurn: 0, skill: 0 });
      w.step(BALANCE.step, this.botInput(w) ?? inp);
      const events = w.drain();
      this.view.react(events);
      for (const e of events) this.handle(e, w);
      this.stepFade(BALANCE.step);
      this.view.sync(BALANCE.step, 1, null);
    }
    if (this.world === w) this.updateHud(w, seconds);
    this.view.render();
  }

  /** Input for one step: from the bot when it is switched on, otherwise from the player. */
  private botInput(w: World): PlayerInput | null {
    if (!this.autoplay || this.mode !== 'play') return null;
    if (this.bot?.w !== w) {
      this.bot = new Bot(w, GOOD, (w.time * 1000) | 0);
      const onward = w.level.def.exits.filter((e) => !e.requires || hasFlag(this.profile, e.requires));
      this.bot.leaveBy = onward[onward.length - 1]?.id ?? null;
    }
    return this.bot.think(BALANCE.step);
  }

  private frame(now: number): void {
    requestAnimationFrame((t) => this.frame(t));
    if (this.hold) {
      this.last = now;
      return;
    }
    const ms = now - this.last;
    const limit = this.settings.limit;
    if (limit !== 'none' && ms < 1000 / Number(limit) - 2) return;
    this.last = now;
    const dt = Math.min(0.1, Math.max(0, ms / 1000));
    if (this.frames.length < 20000) this.frames.push(ms);
    this.input.poll(dt);
    this.audio.update();
    this.stepFade(dt);
    const w = this.world;
    if (!w || this.mode === 'loading') {
      if (w) this.view.render();
      return;
    }
    const running = this.mode === 'play' ? !this.screens.open : this.mode === 'dead' || this.mode === 'title' || this.mode === 'scene';
    let alpha = 1;
    const kbm = this.input.device === 'kbm';
    const cursor = this.view.pick(this.input.mouse.x, this.input.mouse.y);
    if (running) {
      this.acc += dt;
      w.precise = kbm;
      w.assist = ASSIST[this.settings.aim];
      this.input.locked = !!w.lock;
      let n = 0;
      while (this.acc >= BALANCE.step && n < 14) {
        this.acc -= BALANCE.step;
        n++;
        w.step(BALANCE.step, this.botInput(w) ?? this.input.read(w.player, cursor));
        this.input.consume();
      }
      if (n === 14) this.acc = 0;
      alpha = this.acc / BALANCE.step;
    }
    const events = w.drain();
    if (events.length) {
      this.view.react(events);
      for (const e of events) {
        playEvent(this.audio, e, w);
        const r = rumbleFor(e);
        if (r) this.input.shake(...r);
        this.handle(e, w);
      }
      if (this.world !== w) return;
    }
    const talking = this.screens.open && this.mode !== 'title' && !running;
    this.view.sync(talking ? 0 : dt, alpha, running && this.mode === 'play' && kbm ? cursor : null);
    this.audio.ear = this.view.heroPosition();
    this.audio.intensity(this.mode === 'play' && (w.inCombat || w.boss?.state === 'fighting') ? 1 : 0);
    if (this.mode === 'play' || this.mode === 'dead') this.updateHud(w, dt);
    this.view.render();
    this.meter(dt);
  }

  private updateHud(w: World, dt: number): void {
    this.hud.update(w, this.screens.open ? 0 : dt, (x, y, z) => this.view.project(x, y, z));
    const spot = this.view.heroSpot();
    this.miniT -= dt;
    this.exploreT -= dt;
    if (this.exploreT <= 0) {
      this.exploreT = 0.3;
      this.map?.explored.reveal(spot.x, spot.z);
      this.checkDeeds();
      const o = this.trialGoal(w) ?? objective(this.profile, w.level.def.id);
      this.hud.objective(o.title, o.text, w.trial ? [] : activeQuests(this.profile).map((q) => {
        const s = questProgress(this.profile, q);
        return { title: q.title, note: s.n >= s.of ? 'Ready' : `${s.n} / ${s.of}`, ready: s.n >= s.of };
      }));
    }
    if (this.miniT <= 0) {
      this.miniT = 1 / 30;
      this.map?.mini(this.hud.map, spot.x, spot.z, spot.facing);
    }
    this.saveT -= dt;
    if (this.saveT <= 0 && this.mode === 'play') this.save();
  }

  private checkDeeds(): void {
    for (const d of newDeeds(this.profile)) {
      const i = icon(d.icon, 20);
      i.style.color = '#ffd890';
      this.hud.push(i, tr('Achievement: {name}', { name: tr(d.name) }));
      this.audio.play('solved', undefined, 0.5);
      this.saveSoon();
    }
  }

  /** What stands in place of the story goal during a fight in the pit. */
  private trialGoal(w: World): { title: string; text: string } | null {
    const t = w.trial;
    if (!t) return null;
    if (t.mode === 'rush') return { title: 'Boss rush', text: tr('Boss {n} of {all}. Time {time}.', { n: t.n, all: t.bosses.length, time: clock(t.time) }) };
    return { title: tr('Wave {n}', { n: t.n }), text: t.best ? tr('Best: {n} waves', { n: Math.max(t.best, t.cleared) }) : 'Hold the sand for as long as you can.' };
  }

  private meter(dt: number): void {
    const f = this.fps;
    f.t += dt;
    f.n++;
    f.worst = Math.max(f.worst, dt);
    if (f.t < 0.5) return;
    setText(this.hud.fps, this.settings.fps ? tr('{fps} FPS\n{ms} ms worst', { fps: Math.round(f.n / f.t), ms: (1000 * f.worst).toFixed(1) }) : '');
    f.t = f.n = f.worst = 0;
  }

  private stepFade(dt: number): void {
    const f = this.fadeTo;
    if (f.t < 1) {
      f.t = Math.min(1, f.t + dt / Math.max(0.001, f.time));
      this.view.post.fx.fade = f.from + (f.to - f.from) * f.t;
    }
  }

  async fade(to: number, time: number): Promise<void> {
    const from = this.view.post.fx.fade;
    this.fadeTo = { from, to, t: time > 0 && from !== to ? 0 : 1, time };
    if (time <= 0) this.view.post.fx.fade = to;
    else if (from !== to) await wait(time + 0.02);
  }

  private syncInput(): void {
    const menu = this.screens.open || this.mode !== 'play';
    if (menu !== this.input.menu) {
      this.input.menu = menu;
      this.input.reset();
    }
    document.body.classList.toggle('playing', !menu);
  }

  setMode(m: Mode): void {
    this.mode = m;
    this.syncInput();
    this.hud.show(m === 'play' || m === 'dead');
    this.view.cinematic = m === 'scene' || m === 'title';
    if (this.world) this.world.over = m === 'scene' || m === 'title';
  }

  // ------------------------------------------------------------------ levels

  /** Fades out, builds the level and fades back in. */
  async travel(level: string, at?: WorldOptions['at'], opt: { mode?: Mode; quiet?: boolean; keepBlack?: boolean; trial?: WorldOptions['trial'] } = {}): Promise<void> {
    const def = LEVELS[level];
    if (!def) throw new Error(`Unknown level: ${level}`);
    if (this.mode === 'loading') return;
    if (this.world && this.mode === 'play') this.save();
    this.setMode('loading');
    this.hud.clear();
    await this.fade(1, this.world ? 0.35 : 0);
    const d = DIFFICULTY[this.settings.difficulty];
    this.world = new World(def, this.profile, { at, seed: (Math.random() * 1e9) | 0, difficulty: d, trial: opt.trial });
    this.world.god = this.god;
    this.refused.clear();
    this.map = new MapView(this.world);
    this.view.load(this.world);
    await this.view.warm();
    this.acc = 0;
    this.audio.track(def.music);
    this.setMode(opt.mode ?? 'play');
    if (!opt.quiet) this.hud.card(def.name, def.subtitle, 3.2);
    this.save();
    if (!opt.keepBlack) await this.fade(0, 0.6);
  }

  async toTitle(): Promise<void> {
    this.screens.clear();
    // Leave play first, or travel() would save the blank hero below over the voyage.
    this.setMode('title');
    this.profile = newProfile();
    this.audio.track('title');
    const id = LEVELS.shore ? 'shore' : 'arena';
    await this.travel(id, LEVELS[id].spawns.title ? 'title' : 'start', { mode: 'title', quiet: true });
    if (this.mode !== 'title') return;
    this.audio.track('title');
    this.screens.push(titleScreen(this));
  }

  quitToTitle(): void {
    this.save();
    void this.toTitle();
  }

  continueGame(slot = this.saves.slot): void {
    this.saves.use(slot);
    const p = this.saves.load();
    if (!p) {
      this.newGame();
      return;
    }
    this.profile = p;
    rememberBosses(p);
    const earned = newDeeds(p).length;
    this.screens.clear();
    const known = LEVELS[p.home.level] ? p.home : { level: Object.keys(LEVELS)[0], lamp: '' };
    void this.travel(known.level, known.lamp || 'start').then(() => {
      if (earned) this.hud.toast(tr('Achievements you had already earned: {n}', { n: earned }), 5);
    });
  }

  /** Starts a voyage in the given slot, replacing what is there. */
  newGame(slot = Math.max(0, this.saves.free())): void {
    this.saves.use(slot);
    this.profile = newProfile();
    this.screens.clear();
    this.begin();
  }

  /** Washes the hero ashore. */
  private begin(): void {
    void (async () => {
      const first = LEVELS.shore ? 'shore' : 'arena';
      await this.travel(first, 'start', { mode: 'scene', quiet: true, keepBlack: true });
      await this.scene('intro');
      const def = LEVELS[first];
      this.hud.card(def.name, def.subtitle, 3.4);
      this.teach('move');
    })();
  }

  /** New Game+: the same hero, gear and skills, and the story from the beginning. */
  sailAgain(): void {
    if (!isFinished(this.profile)) return;
    // The ending may have been reached a moment ago, and the new voyage forgets it.
    newDeeds(this.profile);
    this.map = null;
    this.profile = nextVoyage(this.profile);
    this.screens.clear();
    this.begin();
  }

  save(): void {
    this.saveT = 20;
    if (this.mode === 'title' || !this.world) return;
    if (this.map) this.profile.explored[this.world.level.def.id] = this.map.explored.text();
    if (!this.saves.save(this.profile) && !this.saveWarned) {
      this.saveWarned = true;
      this.hud.toast('This browser refused to store the save. Progress will be lost when you close the page.', 7);
    }
  }

  private saveSoon(): void {
    this.saveT = Math.min(this.saveT, 0.6);
  }

  // ------------------------------------------------------------------ events

  teach(id: string): void {
    const t = TUTORIALS[id];
    if (!t || this.profile.tutorials.includes(id)) return;
    this.profile.tutorials.push(id);
    this.hud.teach(t.title, t.text);
  }

  private handle(e: GameEvent, w: World): void {
    const { hud } = this;
    switch (e.e) {
      case 'loot':
        hud.loot(e.loot);
        if (e.loot.t === 'weapon') this.teach(e.loot.id === 'greatsword' ? 'greatsword' : e.loot.id === 'twinblades' ? 'twinblades' : 'gear');
        if (e.loot.t === 'armor') this.teach('gear');
        this.saveSoon();
        break;
      case 'goldRecovered':
        hud.toast(tr('You recovered {n} gold.', { n: e.n }));
        this.saveSoon();
        break;
      case 'levelUp':
        hud.toast(tr('Level {n}. You have a skill point to spend.', { n: e.level }));
        this.teach('skills');
        this.saveSoon();
        break;
      case 'denied':
        if (e.why === 'stamina') hud.deny();
        else if (e.why === 'locked') hud.toast('It will not open yet.', 2);
        else if (e.why === 'flask') hud.toast('The flask is empty. Rest at a Tidelamp to fill it.', 2);
        break;
      case 'chest':
      case 'door':
      case 'encounter':
        this.saveSoon();
        break;
      case 'puzzle':
        if (e.kind === 'solved') {
          hud.toast('Something opens nearby.');
          this.saveSoon();
        }
        break;
      case 'lamp':
        this.save();
        if (e.first) hud.card('Tidelamp lit', w.level.def.lamps.find((l) => l.id === e.id)!.name, 2.4);
        else void wait(0.45).then(() => {
          if (this.mode === 'play' && this.world === w && !this.screens.open) this.openRest(e.id);
        });
        this.teach('lamp');
        break;
      case 'note': {
        const n = w.level.def.notes.find((o) => o.id === e.id)!;
        this.screens.push(noteScreen(this, n.title, n.text));
        this.saveSoon();
        break;
      }
      case 'fish':
        if (e.state === 'bite') hud.toast('A bite! Pull now!', 1);
        else if (e.state === 'early') hud.toast('Too soon. The fish is gone.', 2);
        else if (e.state === 'late') hud.toast('Too slow. It got away.', 2);
        else if (e.state === 'caught') {
          hud.toast(tr('You caught a {name}: +{n} gold', { name: tr(e.name), n: e.gold }), 3);
          this.saveSoon();
        }
        break;
      case 'talk':
        void this.talk(e.npc);
        break;
      case 'exit':
        void this.travel(e.to, e.spawn);
        break;
      case 'trigger':
        if (e.toast) hud.toast(e.toast, 4.2);
        if (e.tutorial) this.teach(e.tutorial);
        if (e.scene) void this.scene(e.scene);
        break;
      case 'shieldHit':
        this.teach('shields');
        break;
      case 'playerHit':
        if (w.player.hp < w.stats.maxHp * 0.5) this.teach('flask');
        break;
      case 'bossStart': {
        const b = w.boss!.enemy.def.boss!;
        this.audio.track(e.type in TRACKS ? e.type : 'boss');
        if (b.intro) hud.toast(b.intro, 4.5);
        break;
      }
      case 'bossPhase':
        if (e.line) hud.toast(e.line, 4);
        break;
      case 'trial':
        this.saveSoon();
        if (e.state === 'wave') hud.toast(tr('Wave {n}', { n: e.n }), 1.8);
        else if (e.state === 'done') void this.afterRush(w);
        break;
      case 'bossDown':
        this.save();
        if (w.trial) {
          this.audio.track(w.level.def.music);
          break;
        }
        this.audio.track('');
        void this.afterBoss(e.type, w);
        break;
      case 'quest':
        if (e.n >= e.of) hud.toast(QUESTS[e.id].back, 4.5);
        else hud.toast(`${tr(QUESTS[e.id].title)}: ${e.n} / ${e.of}`, 2.4);
        this.saveSoon();
        break;
      case 'questDone':
        hud.card(QUESTS[e.id].title, 'Quest finished', 3);
        this.audio.play('solved');
        this.save();
        break;
      case 'playerDeath':
        void this.afterDeath(e.gold, w);
        break;
      default:
        break;
    }
  }

  private async afterBoss(type: string, w: World): Promise<void> {
    await wait(2.6);
    if (this.world !== w) return;
    const def = w.boss?.enemy.def;
    if (type === 'keeper') {
      w.over = true;
      await wait(0.6);
      await this.fade(1, 0.7);
      if (this.world !== w) return;
      this.stageFall(w);
      void this.fade(0, 0.9);
      await this.scene('keeperFall');
      return;
    }
    this.hud.card(tr('{name} is at rest', { name: tr(def?.name ?? '') }), def?.boss?.outro ?? '', 4.5);
    await wait(4);
    if (this.world === w) this.audio.track(w.level.def.music);
  }

  /** The last boss of a rush is down: shows the time, then opens the gate. */
  private async afterRush(w: World): Promise<void> {
    const t = w.trial!;
    await wait(2.2);
    if (this.world !== w || this.mode !== 'play') return;
    const better = !t.best || t.time < t.best;
    this.audio.play('solved');
    this.hud.card(better ? 'A new best time' : 'Boss rush', better || !t.best ? clock(t.time) : tr('{time}, best {best}', { time: clock(t.time), best: clock(t.best) }), 4.5);
    await wait(5);
    if (this.world === w && this.mode === 'play' && !this.screens.open) await this.travel('gullrock', 'pit', { quiet: true });
  }

  private async afterDeath(gold: number, w: World): Promise<void> {
    this.setMode('dead');
    this.audio.track('');
    this.save();
    await wait(1.1);
    if (w.trial) {
      const t = w.trial;
      const text = t.mode === 'rush' ? tr('Boss {n} of {all}. Time {time}.', { n: t.n, all: t.bosses.length, time: clock(t.time) }) : tr(t.cleared > t.best ? 'Waves held: {n}. A new best.' : 'Waves held: {n}', { n: t.cleared });
      this.hud.card('Brannagh rings the bell', text, 3);
      await wait(3);
      if (this.world !== w) return;
      this.profile.flask.charges = this.profile.flask.max;
      await this.travel('gullrock', 'pit', { quiet: true });
      return;
    }
    this.hud.card('The tide takes you', gold > 0 ? tr('{n} gold lies where you fell.', { n: gold }) : 'It gives you back.', 3, 'death');
    await wait(2.6);
    if (this.world !== w) return;
    const home = LEVELS[this.profile.home.level] ? this.profile.home : { level: w.level.def.id, lamp: '' };
    await this.travel(home.level, home.lamp || 'start', { quiet: true });
  }

  // ------------------------------------------------------------------ story

  /** Plays a scene, then hands control back. Resolves with the last part played, after any choice. */
  async scene(id: string): Promise<string> {
    const script = (s: string): Step[] => SCENES[s] ?? QUEST_SCENES[s] ?? [];
    if (!script(id).length || this.mode === 'loading') return '';
    this.setMode('scene');
    const w = this.world;
    const last = await playScene(this.screens, id, {
      black: (on, time) => this.fade(on ? 1 : 0, time),
      act: (what) => this.act(what),
      script,
      label: () => (this.input.device === 'pad' ? 'A' : 'Space'),
    });
    if (last === 'endLight' || last === 'endDark') return last;
    // Some scenes set story flags that open gates.
    this.world?.interactions.syncFlags();
    this.view.rig.target = null;
    if (this.world === w && this.mode === 'scene') this.setMode('play');
    this.save();
    return last;
  }

  /** Sets the last conversation beside the lens. */
  private stageFall(w: World): void {
    const lens = this.lens(w);
    const p = w.player;
    // Nothing the Keeper dropped is left behind.
    for (const q of w.pickups) if (!q.purse) w.collect(q.loot, p.x, p.z);
    w.pickups = w.pickups.filter((q) => q.purse);
    p.x = p.px = lens.x + 3.6;
    p.z = p.pz = lens.z + 2.2;
    p.vx = p.vz = 0;
    p.state = 'free';
    p.facing = p.pfacing = Math.atan2(lens.x + 1 - p.x, lens.z + 3.4 - p.z);
    if (w.boss) this.view.hideActor(w.boss.enemy.id);
    this.view.addKneeling('halden', lens.x + 1, lens.z + 3.4, Math.PI / 2 - 0.4);
    this.view.rig.snap(lens.x + 1, lens.z + 1.4);
  }

  private lens(w: World): { x: number; z: number } {
    const room = w.level.def.boss?.arena;
    return room?.k === 'c' ? room : w.player;
  }

  private act(what: string): void | Promise<void> {
    const w = this.world;
    if (what === 'look:boss' && w?.boss) {
      this.view.rig.target = { x: w.boss.enemy.x + 2, z: w.boss.enemy.z + 1, zoom: 1.15 };
      return wait(0.9);
    }
    if (what === 'look:lens' && w) {
      const lens = this.lens(w);
      this.view.rig.target = { x: lens.x + 1, z: lens.z + 1.6, zoom: 1.2 };
      return;
    }
    if (what === 'light' || what === 'dark') {
      this.view.playFinale(what);
      this.audio.track('ending');
      this.audio.play(what === 'light' ? 'solved' : 'shieldBreak');
      const other = what === 'light' ? 'ending:dark' : 'ending:light';
      this.profile.flags = this.profile.flags.filter((f) => f !== other);
      setFlag(this.profile, `ending:${what}`);
      // Wakes in Saltmere from now on, even if the page is closed during the ending.
      this.profile.home = { level: 'village', lamp: LEVELS.village.lamps[0]?.id ?? '' };
      this.save();
      return wait(2.4);
    }
    if (what === 'credits:light' || what === 'credits:dark') return this.credits(what.slice(8) as 'light' | 'dark');
    if (what === 'wake' && this.world) {
      this.world.player.state = 'rest';
      this.world.player.t = -1.6;
    }
  }

  /** Shows the ending card until the player leaves it. */
  private credits(kind: 'light' | 'dark'): Promise<void> {
    return new Promise((resolve) => {
      const leave = (go: () => void): void => {
        resolve();
        this.screens.clear();
        go();
      };
      this.screens.push(creditsScreen(this, kind, () => leave(() => void this.travel('village', 'yard')), () => leave(() => void this.toTitle()), () => leave(() => this.sailAgain())));
    });
  }

  /** Opens the shop or lessons of someone who has them. */
  private shop(npc: string): boolean {
    const make = { smith: smithScreen, alchemist: alchemistScreen, trainer: trainerScreen, brannagh: isDone(this.profile, 'wager') ? pitScreen : undefined }[npc];
    if (make) this.screens.push(make(this));
    return !!make;
  }

  private async talk(npc: string): Promise<void> {
    const p = this.profile;
    if (npc === 'trainer') {
      const next = !hasFlag(p, 'metWarden') ? ['metWarden', 'warden'] : hasFlag(p, 'captain') && !hasFlag(p, 'sealGiven') ? ['sealGiven', 'wardenSeal'] : hasFlag(p, 'mother') && !hasFlag(p, 'motherTold') ? ['motherTold', 'wardenMother'] : null;
      if (next) {
        setFlag(p, next[0]);
        await this.scene(next[1]);
        return;
      }
    }
    const w = this.world!;
    const quest = questFor(p, npc);
    if (quest?.state === 'ready') {
      await this.scene(`quest:${quest.q.id}:end`);
      if (this.world === w && this.mode === 'play') finishQuest(w, quest.q.id);
      return;
    }
    // Someone who was told "not now" waits until the player comes back to the village.
    if (quest?.state === 'open' && !this.refused.has(quest.q.id)) {
      const yes = (await this.scene(`quest:${quest.q.id}:offer`)) === `quest:${quest.q.id}:yes`;
      if (yes) startQuest(p, quest.q.id);
      else this.refused.add(quest.q.id);
      this.save();
      return;
    }
    if (this.shop(npc)) return;
    if (quest?.state === 'waiting') this.hud.toast(`${tr(quest.q.who)}: ${quote(tr(quest.q.waiting))}`, 5.5);
    else if (TALK[npc]) this.hud.toast(`${tr(TALK[npc].name)}: ${quote(tr(TALK[npc].lines(p)))}`, 5.5);
  }

  // ------------------------------------------------------------------ menus

  openPack(tab: string): void {
    this.screens.push(packScreen(this, tab));
  }

  openRest(lamp: string): void {
    this.screens.push(restScreen(this, lamp));
  }

  /** Applies profile changes made in a menu to the running world and saves them. */
  refresh(): void {
    if (this.world) {
      this.world.refreshStats();
      this.view.refreshHero();
    }
    this.save();
  }

  /** The key or button shown for an action. */
  keyFor(a: string): string {
    return this.input.label(a as Action);
  }

  /** Raises the profile to the strength expected for a region. */
  outfit(region: number): void {
    outfit(this, region);
    this.world?.refreshStats();
  }

  applySettings(): void {
    const s = this.settings;
    this.audio.volumes = { master: s.master, sfx: s.sfx, music: s.music };
    this.audio.applyVolumes();
    if (this.view.quality !== QUALITY[s.quality]) this.view.setQuality(QUALITY[s.quality]);
    this.view.rig.shakeScale = s.shake;
    this.view.showBars = s.bars;
    this.view.showNumbers = s.numbers;
    this.view.clearColours = s.colours === 'clear';
    this.view.rig.distance = CAMERA[s.camera];
    this.view.post.brightness = 0.6 + s.brightness * 0.8;
    this.view.post.flashes = s.flashes ? 1 : 0.15;
    this.hud.root.classList.toggle('nomap', !s.minimap);
    document.documentElement.style.setProperty('--text', String(TEXT[s.text]));
    this.input.bindings = s.bindings;
    this.input.padBindings = s.pad;
    this.input.rumble = s.rumble;
    this.input.blockToggle = s.blockToggle;
    this.saves.saveSettings(s);
    if (s.lang !== getLang()) this.setLanguage(s.lang);
  }

  /** Changes the language and writes everything on show again. */
  private setLanguage(l: Lang): void {
    setLang(l);
    document.documentElement.lang = l;
    this.hud.relabel();
    if (!this.screens.open) return;
    // The language is changed in the settings, which open from the title or the pause menu.
    this.screens.replace([this.mode === 'title' ? titleScreen(this) : pauseScreen(this), settingsScreen(this)]);
  }

  async toggleFullscreen(): Promise<void> {
    // The window's own full screen, because Esc would leave the browser kind instead of pausing.
    if (desktop) return desktop.toggleFullscreen();
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      /* the browser said no; the window stays as it is */
    }
  }

  private action(a: Action): void {
    if (a === 'debug') {
      if (this.screens.top?.el.classList.contains('debug')) this.screens.pop();
      else if (this.mode === 'play' && !this.screens.open) this.screens.push(debugScreen(this));
      return;
    }
    if (this.screens.open) {
      if (a === 'pause') this.screens.handle('back');
      return;
    }
    if (this.mode !== 'play') return;
    if (a === 'pause') this.screens.push(pauseScreen(this));
    else if (a === 'inventory') this.openPack('gear');
    else if (a === 'skills') this.openPack('skills');
    else if (a === 'map') this.openPack('map');
  }
}
