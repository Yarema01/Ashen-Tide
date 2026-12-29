import { DYES } from '../data/dyes';
import * as THREE from 'three';
import { BALANCE } from '../data/balance';
import { RUNES } from '../data/items';
import { angleDelta, clamp01, damp, lerp, lerpAngle, smoothstep } from '../core/math';
import { telegraphOf } from '../sim/enemy';
import type { Body, Enemy } from '../sim/entities';
import type { GameEvent } from '../sim/events';
import { questFor } from '../sim/quests';
import type { World } from '../sim/world';
import { CameraRig } from './camera';
import { Air } from './fx/air';
import { Effects } from './fx/effects';
import { GroundFx } from './fx/ground';
import { Bars, Labels } from './fx/labels';
import { Ambient, Particles } from './fx/particles';
import { Trail } from './fx/trail';
import { Lights } from './lights';
import { shared } from './materials';
import { restState, type ActorModel, type ActorState, type Gear, type ModelProvider } from './models/provider';
import { CLIPS, swingTime } from './anim/clips';
import { LevelObjects } from './objects';
import { release } from './geo';
import { Post } from './post';
import { bakeSurfaces } from './surfaces';
import { buildScenery } from './scenery';
import { buildIndoor, buildOutdoor, fieldTexture } from './terrain';
import { THEMES, type Theme } from './themes';

export interface Quality {
  /** Multiplier on the canvas resolution. */
  scale: number;
  msaa: number;
  shadows: number;
  bloom: boolean;
  particles: number;
  /** Bumps and grooves in the surfaces. */
  relief: boolean;
}

export const QUALITY: Record<'low' | 'medium' | 'high' | 'ultra', Quality> = {
  low: { scale: 0.7, msaa: 0, shadows: 1024, bloom: false, particles: 0.5, relief: false },
  medium: { scale: 0.85, msaa: 2, shadows: 1024, bloom: true, particles: 0.8, relief: true },
  high: { scale: 1, msaa: 4, shadows: 2048, bloom: true, particles: 1, relief: true },
  ultra: { scale: 1, msaa: 4, shadows: 4096, bloom: true, particles: 1.3, relief: true },
};

/** Marks under attacks: can be blocked, cannot be blocked. The second pair reads well for colour-blind players. */
const MARKS = { warm: { warn: 0xff6a12, plain: 0xff4a1a, danger: 0xff1c1c }, clear: { warn: 0xffd21c, plain: 0xffb01c, danger: 0x2f7dff } };
const LEAVES = [0xc8742c, 0xd9a03a, 0xa84a2a, 0x7f8a3a, 0xb8602c];

interface ActorView {
  model: ActorModel;
  state: ActorState;
  anim: string;
  ghost: number;
  trails: Trail[];
  x: number;
  z: number;
  bar: number;
  flash: number;
  /** World angle towards whoever last hit this actor. */
  blow: number;
  /** The hero's flinch, fading from 1. */
  flinch: number;
}

/** Draws a World. It only reads the sim; nothing here changes the rules. */
export class GameView {
  readonly gl: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly rig = new CameraRig();
  readonly post: Post;
  readonly particles = new Particles();
  readonly ground = new GroundFx();
  readonly labels = new Labels();
  readonly lights = new Lights();
  readonly effects: Effects;
  private readonly bars = new Bars();
  private readonly ambient = new Ambient();
  private readonly air = new Air();
  private levelGroup: THREE.Group | null = null;
  private objects: LevelObjects | null = null;
  private emitters: { kind: string; x: number; y: number; z: number }[] = [];
  private actors = new Map<number, ActorView>();
  private hero: ActorView | null = null;
  private heroKey = '';
  private npcs: { id: string; model: ActorModel; state: ActorState; x: number; z: number; kneels?: boolean }[] = [];
  private world: World | null = null;
  theme: Theme = THEMES.shore;
  time = 0;
  private aim: { x: number; z: number } | null = null;
  quality: Quality = QUALITY.high;
  private readonly ray = new THREE.Raycaster();
  private readonly plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.6);
  private readonly hitPoint = new THREE.Vector3();
  private readonly tb = new THREE.Vector3();
  private readonly tt = new THREE.Vector3();
  showBars = true;
  showNumbers = true;
  private marks = MARKS.warm;
  /** The lamp's answer: the light coming back, or the lens breaking. */
  private finale: { kind: 'light' | 'dark'; x: number; z: number; t: number } | null = null;
  /** Story scenes hide combat markings. */
  cinematic = false;

  constructor(
    canvas: HTMLCanvasElement,
    private readonly models: ModelProvider,
  ) {
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    this.gl.toneMapping = THREE.NoToneMapping;
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = THREE.PCFShadowMap;
    this.gl.info.autoReset = false;
    shared.uSurf.value = bakeSurfaces(this.gl);
    this.post = new Post(this.gl, this.quality.msaa);
    this.scene.add(this.lights.group, this.particles.mesh, this.ground.mesh, this.labels.mesh, this.bars.mesh, this.ambient.points, this.air.group);
    this.effects = new Effects(this);
    this.resize();
  }

  set clearColours(on: boolean) {
    this.marks = on ? MARKS.clear : MARKS.warm;
  }

  setQuality(q: Quality): void {
    this.quality = q;
    this.post.setSamples(q.msaa);
    this.post.bloomOn = q.bloom;
    this.lights.setShadows(q.shadows);
    this.particles.density = q.particles;
    shared.uBump.value = q.relief ? 1 : 0;
    this.air.on = q.relief;
    this.resize();
  }

  resize(): void {
    const c = this.gl.domElement;
    const w = Math.max(320, window.innerWidth);
    const h = Math.max(240, window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2) * this.quality.scale;
    this.gl.setPixelRatio(1);
    this.gl.setSize(Math.round(w * dpr), Math.round(h * dpr), false);
    c.style.width = '100%';
    c.style.height = '100%';
    this.post.resize(Math.round(w * dpr), Math.round(h * dpr));
    this.rig.resize(w / h);
  }

  // ---------------------------------------------------------------- loading

  load(w: World): void {
    this.unload();
    this.world = w;
    const def = w.level.def;
    this.theme = THEMES[def.theme];
    if (!this.theme) throw new Error(`Unknown theme: ${def.theme}`);
    const t = this.theme;
    this.scene.background = new THREE.Color(t.sky);
    this.scene.fog = new THREE.Fog(t.fog[0], t.fog[1], t.fog[2]);
    this.lights.setTheme(t);
    this.post.setTheme(t);
    shared.uWind.value = t.wind;
    const lies = new THREE.Color(t.settle[0]);
    shared.uSettle.value.set(lies.r, lies.g, lies.b, t.settle[1]);
    shared.uClouds.value = t.air.clouds;
    this.air.setTheme(t);
    this.air.setLevel(fieldTexture(w.level.base), def.size);
    this.ambient.configure(t.ambient.kind, t.ambient.color, t.ambient.count);

    const stat = { def, base: w.level.base, field: w.level.field, props: w.level.props };
    const g = def.kind === 'dungeon' ? buildIndoor(stat, t) : buildOutdoor(stat, t);
    const s = buildScenery(stat, t.ground.pattern === 'grass' && def.kind !== 'dungeon');
    g.add(s.group);
    this.emitters = s.emitters;
    this.objects = new LevelObjects(w, this.particles, this.ground);
    g.add(this.objects.group);
    this.lights.sources = [...s.lights, ...this.objects.lights];
    this.levelGroup = g;
    this.scene.add(g);
    for (const n of def.npcs) {
      const model = this.models.actor(n.id);
      model.root.position.set(n.x, 0, n.z);
      model.root.rotation.y = n.facing;
      g.add(model.root);
      this.npcs.push({ id: n.id, model, state: restState(), x: n.x, z: n.z });
    }
    this.refreshHero();
    this.rig.snap(w.player.x, w.player.z);
  }

  /** Compiles shaders before the fade-in so the first fight does not stutter. */
  async warm(): Promise<void> {
    if (!this.world) return;
    for (const e of this.world.enemies) {
      if (!this.actors.has(e.id)) this.view(e.id, e.def.model);
    }
    this.sync(0, 1, null);
    const world = this.world;
    this.gl.setRenderTarget(this.post.target);
    const ready = this.gl.compileAsync(this.scene, this.rig.camera);
    this.gl.setRenderTarget(null);
    await ready;
    if (this.world !== world) return;
    // Drawing everything once makes the driver finish its part too: also what is out of sight,
    // and things such as sparks, numbers and coins that have nothing to show yet.
    const undo: (() => void)[] = [];
    this.scene.traverse((o) => {
      if (o.frustumCulled) {
        o.frustumCulled = false;
        undo.push(() => (o.frustumCulled = true));
      }
      // Lights stay as they are: their number is part of every shader.
      if (!o.visible && !(o as THREE.Light).isLight) {
        o.visible = true;
        undo.push(() => (o.visible = false));
      }
      const many = o as THREE.InstancedMesh;
      if (many.isInstancedMesh && many.count === 0) {
        many.count = 1;
        undo.push(() => (many.count = 0));
      }
      const geo = many.geometry as THREE.BufferGeometry as THREE.InstancedBufferGeometry | undefined;
      if (geo?.isInstancedBufferGeometry && geo.instanceCount === 0) {
        geo.instanceCount = 1;
        undo.push(() => (geo.instanceCount = 0));
      }
    });
    this.render();
    for (const f of undo) f();
  }

  private unload(): void {
    this.finale = null;
    if (this.hero) this.hero.model.root.visible = true;
    this.ambient.points.visible = true;
    this.air.group.visible = true;
    for (const a of this.actors.values()) this.drop(a);
    this.actors.clear();
    for (const n of this.npcs) n.model.dispose();
    this.npcs = [];
    if (this.levelGroup) {
      this.scene.remove(this.levelGroup);
      release(this.levelGroup);
      this.levelGroup = null;
    }
    this.particles.clear();
    this.labels.clear();
    this.effects.clear();
    this.hero?.trails.forEach((t) => t.clear());
  }

  private drop(a: ActorView): void {
    this.scene.remove(a.model.root);
    a.trails.forEach((t) => {
      this.scene.remove(t.mesh);
      t.dispose();
    });
    a.model.dispose();
  }

  private makeView(model: ActorModel, trails: number): ActorView {
    this.scene.add(model.root);
    const list = Array.from({ length: trails }, () => new Trail());
    list.forEach((t) => this.scene.add(t.mesh));
    return { model, state: restState(), anim: '', ghost: 1, trails: list, x: 0, z: 0, bar: 0, flash: 0, blow: 0, flinch: 0 };
  }

  private view(id: number, model: string): ActorView {
    let v = this.actors.get(id);
    if (!v) {
      v = this.makeView(this.models.actor(model), 2);
      v.trails.forEach((t) => {
        t.life = 0.14;
        t.color.setRGB(1.0, 0.36, 0.24);
      });
      this.actors.set(id, v);
    }
    return v;
  }

  /** What the hero is seen wearing, as text. */
  get heroLook(): string {
    return this.heroKey;
  }

  /** Rebuilds the hero when weapon or armor changes. */
  refreshHero(): void {
    const w = this.world!;
    const { item, weapon, armor } = w.stats;
    const rune = item.runes.find((r) => r);
    const dye = w.profile.dye ? DYES[w.profile.dye].colors : {};
    const gear: Gear = {
      weapon: weapon.id, kind: weapon.kind, level: item.level >= 7 ? 7 : 0,
      glow: rune ? { fire: 0xff7a2e, frost: 0x7fd4ff, poison: 0x9ee040, lightning: 0xc6a0ff }[RUNES[rune].element] : null,
      armor: { weight: armor.weight, ...armor.colors, ...dye },
    };
    const key = JSON.stringify(gear);
    if (key === this.heroKey && this.hero) return;
    this.heroKey = key;
    if (this.hero) this.drop(this.hero);
    this.hero = this.makeView(this.models.actor('hero', gear), 2);
    this.hero.trails.forEach((t) => {
      t.life = weapon.kind === 'great' || weapon.kind === 'harpoon' || weapon.kind === 'spear' ? 0.2 : 0.15;
      if (gear.glow !== null) t.color.set(gear.glow).multiplyScalar(1.3);
      else t.color.setRGB(0.5, 0.92, 1.1);
    });
  }

  // ---------------------------------------------------------------- per frame

  /** Point on the ground under the cursor. */
  pick(ndcX: number, ndcY: number): { x: number; z: number } {
    this.ray.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.rig.camera);
    const p = this.ray.ray.intersectPlane(this.plane, this.hitPoint);
    return p ? { x: p.x, z: p.z } : { x: this.rig.focus.x, z: this.rig.focus.z };
  }

  /** Normalised screen position of a world point, for the HUD. */
  project(x: number, y: number, z: number): { x: number; y: number } {
    this.tb.set(x, y, z).project(this.rig.camera);
    return { x: this.tb.x * 0.5 + 0.5, y: 0.5 - this.tb.y * 0.5 };
  }

  heroPosition(): { x: number; z: number } {
    return this.hero ? { x: this.hero.x, z: this.hero.z } : { x: 0, z: 0 };
  }

  react(events: GameEvent[]): void {
    const w = this.world;
    if (!w) return;
    for (const e of events) {
      if (e.e === 'swap') this.refreshHero();
      // dx, dz point the way the blow travels, so the attacker is the other way.
      if (e.e === 'hit') {
        const v = this.actors.get(e.id);
        if (v) v.blow = Math.atan2(-e.dx, -e.dz);
      }
      if (e.e === 'playerHit' && this.hero) {
        this.hero.blow = Math.atan2(-e.dx, -e.dz);
        this.hero.flinch = 1;
      }
      this.effects.react(e, w);
    }
  }

  /** How far actor animation may advance; hit pause and slow motion slow it too. */
  sync(dt: number, alpha: number, aim: { x: number; z: number } | null): void {
    const w = this.world;
    if (!w || !this.hero) return;
    this.time += dt;
    this.aim = aim;
    shared.uTime.value = this.time;
    const slow = w.hitstop > 0 ? 0.02 : w.slow.t > 0 ? w.slow.scale : 1;
    const adt = dt * slow;
    const edt = adt * (w.tide.t > 0 ? w.tide.scale : 1);

    this.ground.begin(this.time);
    this.bars.begin();
    this.syncHero(w, adt, alpha);
    this.syncEnemies(w, edt, dt, alpha);
    for (const n of this.npcs) {
      if (n.kneels) {
        n.state.clip = 'rest';
        n.state.time = 0.35;
        n.model.update(dt, n.state);
        continue;
      }
      n.state.clip = 'idle';
      const d = Math.hypot(this.hero.x - n.x, this.hero.z - n.z);
      if (d < 4.5) n.model.root.rotation.y = lerpAngle(n.model.root.rotation.y, Math.atan2(this.hero.x - n.x, this.hero.z - n.z), 1 - Math.exp(-4 * dt));
      n.model.update(dt, n.state);
      const quest = this.cinematic ? null : questFor(w.profile, n.id);
      if (quest && quest.state !== 'waiting') {
        const tone = quest.state === 'ready' ? 0xffdf8a : 0xd2b0ff;
        this.labels.pin(quest.state === 'ready' ? '?' : '!', n.x, n.model.height + 0.75 + Math.sin(this.time * 2.6) * 0.08, n.z, tone, 1.05);
        this.ground.draw('ring', n.x, n.z, 0, 0.8 + Math.sin(this.time * 2.6) * 0.05, 0.12, 0, tone, 0.6);
      }
    }
    this.objects?.update(adt, alpha, this.time);
    this.drawHazards(w, alpha);
    this.effects.update(adt, w);

    const p = w.player;
    let lx = 0;
    let lz = 0;
    if (aim && p.state !== 'dead') {
      lx = (aim.x - this.hero.x) * 0.13;
      lz = (aim.z - this.hero.z) * 0.13;
      const l = Math.hypot(lx, lz);
      if (l > 1.5) {
        lx *= 1.5 / l;
        lz *= 1.5 / l;
      }
    }
    const boss = w.boss?.state === 'fighting' ? w.boss.enemy : null;
    const watch = w.lock ?? boss;
    if (watch) {
      lx = (watch.x - this.hero.x) * 0.3;
      lz = (watch.z - this.hero.z) * 0.3;
      const l = Math.hypot(lx, lz);
      if (l > 4) {
        lx *= 4 / l;
        lz *= 4 / l;
      }
    }
    const room = w.level.def.kind === 'dungeon' && (boss || this.finale) ? w.level.def.boss?.arena : null;
    this.ground.clip(room?.k === 'c' ? room : null);
    this.lights.dim = this.finale ? (this.finale.kind === 'light' ? -0.7 : 0.25) : boss?.def.boss?.phases[boss.phase]?.dark ? 1 : 0;
    if (this.finale) this.updateFinale(this.finale, dt);
    const zoom = p.state === 'dead' ? 1.45 : boss ? 0.84 : w.level.def.kind === 'dungeon' ? 1.03 : 1;
    this.rig.update(dt, this.hero.x, this.hero.z, lx, lz, zoom, this.time);
    shared.uFocus.value.set(this.hero.x, 0.95, this.hero.z);
    this.lights.update(dt, this.time, this.hero.x, this.hero.z, this.rig.focus.x, this.rig.focus.z);
    this.ambient.update(this.time, this.rig.focus.x, this.rig.focus.z);

    for (const e of this.emitters) {
      if (Math.abs(e.x - this.rig.focus.x) > 20 || Math.abs(e.z - this.rig.focus.z) > 20) continue;
      if (e.kind === 'flame') {
        if (Math.random() < dt * 20) this.particles.emit(1, { x: e.x, y: e.y + 0.12, z: e.z, jitter: 0.06, dir: [0, 1, 0], spread: 0.16, speed: [0.5, 1.1], life: [0.35, 0.65], size: [0.2, 0.34], grow: 0.35, color: 0xffa040, color2: 0xff661e, power: 1.7, additive: true, shape: 4 });
        if (Math.random() < dt * 2.4) this.particles.emit(1, { x: e.x, y: e.y + 0.3, z: e.z, jitter: 0.12, dir: [0.15, 1, 0.05], spread: 0.35, speed: [0.8, 2], life: [0.8, 1.7], size: [0.025, 0.045], gravity: -0.5, color: 0xffb050, power: 3, additive: true });
        if (Math.random() < dt * 2) this.particles.emit(1, { x: e.x, y: e.y + 0.7, z: e.z, jitter: 0.08, dir: [0.2, 1, 0.1], spread: 0.15, speed: [0.5, 0.9], life: [0.9, 1.6], size: [0.14, 0.24], grow: 2.6, color: 0x2e2a2a, alpha: 0.22, shape: 2 });
      }
      if (e.kind === 'smoke' && Math.random() < dt * 5) this.particles.emit(1, { x: e.x, y: e.y, z: e.z, jitter: 0.1, dir: [0.25, 1, 0.1], spread: 0.15, speed: [0.5, 0.9], life: [1.6, 2.8], size: [0.2, 0.35], grow: 3, color: 0x6a6a70, alpha: 0.28, shape: 2, drag: 0.2 });
      if (e.kind === 'motes' && Math.random() < dt * 1.5) this.particles.emit(1, { x: e.x, y: e.y, z: e.z, jitter: 0.6, speed: [0.05, 0.25], life: [1.2, 2.4], size: [0.03, 0.06], color: 0x9ff0d0, power: 2, additive: true });
    }

    const { leaves } = this.theme.air;
    if (leaves && Math.random() < dt * leaves * this.particles.density) {
      const a = Math.random() * 6.28;
      const r = 3 + Math.random() * 13;
      this.particles.emit(1, { x: this.rig.focus.x + Math.sin(a) * r, y: 5 + Math.random() * 3, z: this.rig.focus.z + Math.cos(a) * r, dir: [0.7, -1, 0.3], spread: 0.5, speed: [0.7, 1.5], life: [4, 7], size: [0.07, 0.13], grow: 1, drag: 0, color: LEAVES[Math.floor(Math.random() * LEAVES.length)], shape: 5 });
    }
    this.air.update(this.time, this.rig.focus.x, this.rig.focus.z);

    this.particles.update(adt);
    this.labels.on = this.showNumbers;
    this.labels.update(dt);
    this.ground.end();
    this.bars.end();

    const f = this.post.fx;
    f.white *= Math.exp(-3.5 * dt);
    f.hurt = damp(f.hurt, 0, 4, dt);
    f.death = damp(f.death, p.state === 'dead' ? 1 : 0, 2.2, dt);
    f.tide = damp(f.tide, w.tide.t > 0.1 ? 1 : 0, 9, dt);
    f.low = damp(f.low, p.state !== 'dead' && p.hp < w.stats.maxHp * 0.3 ? 1 : 0, 5, dt);
  }

  /** Someone kneeling, for story scenes. */
  addKneeling(id: string, x: number, z: number, facing: number): void {
    const model = this.models.actor(id);
    model.root.position.set(x, 0, z);
    model.root.rotation.y = facing;
    this.levelGroup?.add(model.root);
    this.npcs.push({ id, model, state: restState(), x, z, kneels: true });
  }

  /** Hides one actor, such as a fallen boss who is about to speak. */
  hideActor(id: number): void {
    const v = this.actors.get(id);
    if (v) v.model.root.scale.setScalar(0.0001);
  }

  /** Plays the moment the great lamp is lit or broken, around the lens. */
  playFinale(kind: 'light' | 'dark'): void {
    const room = this.world?.level.def.boss?.arena;
    const spot = room?.k === 'c' ? room : this.heroPosition();
    this.finale = { kind, x: spot.x, z: spot.z, t: 0 };
    this.ambient.points.visible = false;
    this.air.group.visible = false;
    this.post.fx.white = kind === 'light' ? 0.85 : 0.6;
    this.rig.shake(kind === 'light' ? 0.4 : 0.9);
    if (kind === 'light') return;
    this.levelGroup?.traverse((o) => {
      if (o.userData.prop === 'brokenLens') o.visible = false;
    });
    this.lights.sources = this.lights.sources.filter((s) => Math.hypot(s.x - spot.x, s.z - spot.z) > 1);
    this.particles.emit(90, { x: spot.x, y: 1.8, z: spot.z, jitter: 0.9, dir: [0, 0.6, 0], spread: 1, speed: [3, 11], life: [0.9, 1.9], size: [0.07, 0.2], gravity: 11, color: 0xdfe8ff, color2: 0x8fa4d8, power: 1.6, shape: 1 });
    this.lights.flash(spot.x, 2, spot.z, 0xcfdcff, 60, 0.3);
  }

  private updateFinale(f: NonNullable<GameView['finale']>, dt: number): void {
    f.t += dt;
    if (f.kind === 'light') {
      // They have stepped into the lamp.
      if (this.hero) this.hero.model.root.visible = false;
      // Light pours out of the lens and keeps pouring.
      this.lights.flash(f.x, 3, f.z, 0xffdf9a, 42 + Math.sin(f.t * 3) * 6, 0.2);
      if (Math.random() < dt * 70) this.particles.emit(1, { x: f.x, y: 0.8, z: f.z, jitter: 0.9, dir: [0, 1, 0], spread: 0.25, speed: [2, 6], life: [0.8, 1.8], size: [0.08, 0.22], gravity: -1, color: 0xfff0c0, color2: 0xffb84a, power: 2.6, additive: true });
      this.ground.draw('ring', f.x, f.z, 0, 2 + ((f.t * 5) % 14), 1.4, 0, 0xffdf9a, Math.max(0, 1 - ((f.t * 5) % 14) / 14), { power: 1.8 });
    } else if (f.t < 9 && Math.random() < dt * 26) {
      // Everyone it ever burned goes out through the window.
      this.particles.emit(1, { x: f.x, y: 1.4, z: f.z, jitter: 1.1, dir: [-0.5, 1, -0.5], spread: 0.35, speed: [2.5, 5], life: [1.4, 2.8], size: [0.1, 0.2], gravity: -0.6, color: 0xe8efff, color2: 0x9fb4ff, power: 2.2, additive: true });
    }
  }

  render(): void {
    this.gl.info.reset();
    this.post.render(this.scene, this.rig.camera, this.time);
  }

  private place(v: ActorView, b: Body, alpha: number): void {
    v.x = lerp(b.px, b.x, alpha);
    v.z = lerp(b.pz, b.z, alpha);
    v.model.root.position.set(v.x, 0, v.z);
    v.model.root.rotation.y = lerpAngle(b.pfacing, b.facing, alpha);
  }

  private syncHero(w: World, dt: number, alpha: number): void {
    const v = this.hero!;
    const p = w.player;
    const s = v.state;
    this.place(v, p, alpha);
    const speed = Math.hypot(p.vx, p.vz);
    s.speed = speed;
    s.dir = speed > 0.1 ? angleDelta(p.facing, Math.atan2(p.vx, p.vz)) : 0;
    s.time = p.t;
    v.flinch = Math.max(0, v.flinch - dt / 0.28);
    s.hurt = p.state === 'dead' ? 0 : v.flinch;
    s.from = angleDelta(p.facing, v.blow);
    s.lift = 0;
    s.sub = 0;
    let swinging: 0 | 1 | 2 | 3 = 0;
    switch (p.state) {
      case 'attack': {
        const a = p.attack!;
        s.clip = 'attack';
        s.anim = a.def.anim;
        const at = swingTime(s.anim, a.phase, a.t, a.def.windup, a.def.active);
        s.phase = at.phase;
        s.t = clamp01(a.phase === 'recovery' ? a.t / a.def.recovery : at.t);
        s.sub = a.sub;
        if (s.phase === 'active' || (a.phase === 'recovery' && a.t < 0.05)) swinging = CLIPS[s.anim]?.trail ?? 0;
        break;
      }
      case 'charge':
        s.clip = 'charge';
        s.t = p.charge / (w.stats.moves.chargeTime ?? 1);
        break;
      case 'dodge':
        s.clip = 'dodge';
        s.t = clamp01(p.t / BALANCE.dodge.time);
        break;
      case 'block':
        s.clip = 'block';
        break;
      case 'stagger':
        s.clip = 'stagger';
        break;
      case 'drink':
        s.clip = 'drink';
        s.t = clamp01(p.t / BALANCE.flask.time);
        break;
      case 'rest':
        s.clip = 'rest';
        break;
      case 'dead':
        s.clip = 'dead';
        break;
      case 'skill': {
        const id = p.skill?.id;
        if (id === 'whirlwind') {
          s.clip = 'whirl';
          swinging = 3;
        } else if (id === 'waterDash') s.clip = 'dash';
        else if (id === 'waveSlash') {
          s.clip = 'attack';
          s.anim = 'slashR';
          s.phase = p.t < 0.16 ? 'windup' : p.t < 0.26 ? 'active' : 'recovery';
          s.t = p.t < 0.16 ? p.t / 0.16 : p.t < 0.26 ? (p.t - 0.16) / 0.1 : clamp01((p.t - 0.26) / 0.16);
          if (s.phase === 'active') swinging = 1;
        } else if (id === 'tideHook' || id === 'bladeFan') {
          s.clip = 'attack';
          s.anim = 'throw';
          s.phase = p.t < 0.15 ? 'windup' : p.t < 0.24 ? 'active' : 'recovery';
          s.t = p.t < 0.15 ? p.t / 0.15 : p.t < 0.24 ? (p.t - 0.15) / 0.09 : clamp01((p.t - 0.24) / 0.18);
        } else {
          s.clip = 'cast';
          s.t = clamp01(p.t / 0.3);
        }
        break;
      }
      default:
        s.clip = speed > 0.35 ? 'move' : 'idle';
    }
    v.model.update(dt, s);
    v.flash = damp(v.flash, 0, 12, dt);
    const u = v.model.uniforms;
    u.uFlash.value = v.flash;
    const ghost = p.iframes > 0 && p.state !== 'dodge' ? 0.12 : 0;
    if (p.state === 'skill' && p.skill?.id === 'waterDash') u.uTint.value.setRGB(0.25, 0.85, 0.9);
    else if (p.counterT > 0) u.uTint.value.setRGB(0.35, 0.26, 0.08);
    else if (p.status.poison) u.uTint.value.setRGB(0.12, 0.3, 0.05);
    else u.uTint.value.setRGB(ghost, ghost, ghost);
    if (p.counterT > 0) u.uRim.value.setRGB(1.6, 1.1, 0.4);
    else if (p.shell) u.uRim.value.setRGB(1.3, 1, 0.45);
    else if (w.tide.t > 0) u.uRim.value.setRGB(0.3, 1.1, 1.2);
    else u.uRim.value.setRGB(0.3, 0.37, 0.46);
    this.trails(v, swinging, dt);

    if (this.aim && !this.cinematic && ['free', 'attack', 'block', 'charge'].includes(p.state)) {
      const a = p.state === 'free' ? Math.atan2(this.aim.x - v.x, this.aim.z - v.z) : v.model.root.rotation.y;
      this.ground.draw('aim', v.x, v.z, a, 0.85, 0.75, 0, 0xffffff, 0.34);
    }
    if (p.state === 'charge') {
      const k = clamp01(p.charge / (w.stats.moves.chargeTime ?? 1));
      const c = w.stats.moves.charged!.shape;
      if (c.t === 'line') this.ground.draw('aim', v.x, v.z, p.facing, c.len + w.stats.moves.charged!.lunge * 0.5, c.width, k, k >= 1 ? 0xfff2c0 : 0x9fc8d8, k >= 1 ? 0.7 : 0.4);
      if (c.t === 'circle') this.ground.draw('circle', v.x + Math.sin(p.facing) * (c.ahead ?? 0), v.z + Math.cos(p.facing) * (c.ahead ?? 0), 0, c.r, 0, k, k >= 1 ? 0xfff2c0 : 0x9fc8d8, k >= 1 ? 0.7 : 0.4);
    }
    if (p.shell) this.ground.draw('rune', v.x, v.z, 0, 1.35, 0, 0, 0xffd277, 0.4 + 0.5 * (p.shell.hp / p.shell.max));
  }

  private trails(v: ActorView, hands: 0 | 1 | 2 | 3, dt: number): void {
    v.trails.forEach((t, i) => {
      if (dt > 0 && hands & (i + 1) && v.model.blade(i as 0 | 1, this.tb, this.tt)) t.add(this.tb, this.tt);
      t.update(dt);
    });
  }

  private syncEnemies(w: World, dt: number, realDt: number, alpha: number): void {
    const seen = new Set<number>();
    for (const e of w.enemies) {
      seen.add(e.id);
      const v = this.view(e.id, e.def.model);
      this.place(v, e, alpha);
      const near = Math.hypot(v.x - this.rig.focus.x, v.z - this.rig.focus.z) < 27;
      v.model.root.visible = near;
      if (!near) continue;
      this.enemyState(v, e);
      const s = v.state;
      v.model.update(dt, s);
      const u = v.model.uniforms;
      if (e.hurtT < 0.01) v.flash = e.def.boss ? 0.45 : 0.7;
      v.flash = damp(v.flash, 0, 16, realDt);
      u.uFlash.value = v.flash;
      const tele = telegraphOf(e);
      if (tele && e.beatPhase === 'windup') {
        const k = smoothstep(0.35, 0.95, tele.progress);
        if (tele.danger) u.uRim.value.setRGB(0.15 + 2.2 * k, 0.1 + 0.2 * k, 0.12 + 0.15 * k);
        else u.uRim.value.setRGB(0.15 + 1.9 * k, 0.13 + 1.1 * k, 0.13 + 0.3 * k);
      } else u.uRim.value.setRGB(0.14, 0.17, 0.2);
      const st = e.status;
      if (e.state === 'frozen') u.uTint.value.setRGB(0.5, 0.85, 1);
      else if (st.burn) u.uTint.value.setRGB(0.4, 0.14, 0.02);
      else if (st.poison) u.uTint.value.setRGB(0.12, 0.32, 0.04);
      else if (st.chill) u.uTint.value.setRGB(0.12, 0.25, 0.34);
      else if (e.state === 'stagger') u.uTint.value.setRGB(0.22, 0.18, 0.06);
      else u.uTint.value.setRGB(0, 0, 0);
      if (e.state === 'dead') u.uDissolve.value = clamp01((e.t - (e.def.boss ? 1.6 : 0.75)) / (e.def.boss ? 2.2 : 1.1));
      else u.uDissolve.value = 0;
      const swing = s.clip === 'attack' && s.phase === 'active' ? (CLIPS[s.anim]?.trail ?? 0) : 0;
      this.trails(v, swing, dt);
      if (tele && !this.cinematic) this.drawTelegraph(tele);
      this.effects.enemyAura(e, v.x, v.z, dt);
      if (e === w.lock && !this.cinematic) {
        this.ground.draw('ring', v.x, v.z, 0, e.r + 0.55 + Math.sin(this.time * 5) * 0.05, 0.1, 0, 0xbfeaff, 0.85);
        this.labels.pin('▼', v.x, v.model.height + 0.55 + Math.sin(this.time * 5) * 0.06, v.z, 0xbfeaff, 0.6);
      }
      this.enemyBar(v, e, realDt);
    }
    for (const [id, v] of this.actors) {
      if (seen.has(id)) continue;
      this.drop(v);
      this.actors.delete(id);
    }
  }

  private enemyState(v: ActorView, e: Enemy): void {
    const s = v.state;
    s.time = e.t;
    s.hurt = e.state === 'dead' ? 0 : clamp01(1 - e.hurtT / 0.24);
    s.from = angleDelta(e.facing, v.blow);
    s.lift = e.lift;
    s.speed = e.gait;
    s.stage = e.phase;
    s.shield = e.shield > 0;
    const mx = e.x - e.px;
    const mz = e.z - e.pz;
    if (Math.hypot(mx, mz) > 1e-4) s.dir = lerpAngle(s.dir, angleDelta(e.facing, Math.atan2(mx, mz)), 0.12);
    switch (e.state) {
      case 'attack': {
        const b = e.move!.beats[e.beat];
        s.clip = 'attack';
        s.anim = v.anim = b.anim;
        if (e.beatPhase === 'gap') {
          s.phase = 'recovery';
          s.t = clamp01(e.bt / (b.gap ?? 1)) * 0.4;
        } else {
          // A leap is timed by its landing, not by the start of the jump.
          const at = b.move?.kind === 'leap' ? { phase: e.beatPhase, t: e.bt / b[e.beatPhase] } : swingTime(s.anim, e.beatPhase, e.bt, b.windup, b.active);
          s.phase = at.phase;
          s.t = clamp01(at.t);
        }
        break;
      }
      case 'recover':
        s.clip = 'attack';
        s.anim = v.anim;
        s.phase = 'recovery';
        s.t = clamp01(e.t / Math.max(0.2, e.staggerTime * 0.8));
        break;
      case 'stagger':
        s.clip = 'stagger';
        break;
      case 'frozen':
        s.clip = 'frozen';
        break;
      case 'dead':
        s.clip = 'dead';
        break;
      case 'alert':
        s.clip = 'alert';
        break;
      case 'spawn':
        s.clip = 'spawn';
        break;
      case 'phase':
        s.clip = 'phase';
        break;
      default:
        s.clip = e.dormant ? 'dormant' : e.gait > 0.3 ? 'move' : 'idle';
    }
  }

  private drawTelegraph(t: NonNullable<ReturnType<typeof telegraphOf>>): void {
    const color = t.danger ? this.marks.danger : t.parry ? this.marks.warn : this.marks.plain;
    const alpha = 0.5 + 0.5 * t.progress;
    const o = { dir: t.danger ? 1 : 0, power: 1 + t.progress * 0.3 };
    const s = t.shape;
    if (s.t === 'arc') this.ground.draw('arc', t.x, t.z, t.facing, s.range, (s.angle * Math.PI) / 360, t.progress, color, alpha, o);
    else if (s.t === 'circle') {
      const a = s.ahead ?? 0;
      this.ground.draw('circle', t.x + Math.sin(t.facing) * a, t.z + Math.cos(t.facing) * a, 0, s.r, 0, t.progress, color, alpha, o);
    } else {
      const h = s.len / 2;
      this.ground.draw('line', t.x + Math.sin(t.facing) * h, t.z + Math.cos(t.facing) * h, t.facing, h, s.width / 2, t.progress, color, alpha, o);
    }
  }

  private drawHazards(w: World, alpha: number): void {
    if (this.cinematic) return;
    for (const h of w.hazards) {
      const d = h.def;
      const live = h.t >= h.delay;
      const color = h.team === 'player' ? d.color : d.unblockable === false ? this.marks.warn : this.marks.danger;
      const p = h.delay > 0 ? clamp01(h.t / h.delay) : 1;
      const end = clamp01((h.delay + d.life - h.t) / 0.4);
      switch (d.kind) {
        case 'burst':
          if (!live) this.ground.draw('circle', h.x, h.z, 0, h.r, 0, p, color, 0.45 + 0.55 * p, { dir: 1, power: 1 + p * 0.3 });
          break;
        case 'pool':
          if (!live) this.ground.draw('circle', h.x, h.z, 0, h.r, 0, p, d.color, 0.5, { dir: 1 });
          else this.ground.draw('pool', h.x, h.z, 0, h.r, 0, 1, d.color, 0.85 * end, { power: 1.4 });
          break;
        case 'ring': {
          const r = lerp(h.preach, h.reach, alpha);
          if (!live) this.ground.draw('circle', h.x, h.z, 0, Math.min(h.r, 2.2), 0, p, color, 0.6, { dir: 1 });
          else if (r <= h.r) this.ground.draw('ring', h.x, h.z, 0, r, d.thick ?? 0.8, 0, d.color, 1, { power: 2.2 });
          break;
        }
        case 'beam': {
          const a = lerp(h.pangle, h.angle, alpha);
          if (!live) this.ground.draw('line', h.x + Math.sin(a) * h.r * 0.5, h.z + Math.cos(a) * h.r * 0.5, a, h.r / 2, d.thick ?? 0.6, p, this.marks.danger, 0.35 + 0.4 * p, { dir: 1 });
          else {
            this.ground.draw('beam', h.x, h.z, a, h.r, (d.thick ?? 0.6) * 1.5, end, d.color, 0.95, { power: 2 });
            this.ground.draw('beam', h.x, h.z, a, h.r, (d.thick ?? 0.6) * 0.9, end, d.color, 0.9, { power: 2.4, y: 1.3 });
          }
          break;
        }
        case 'wave': {
          const r = lerp(h.preach, h.reach, alpha);
          const cx = h.x + Math.sin(h.angle) * r;
          const cz = h.z + Math.cos(h.angle) * r;
          if (!live) this.ground.draw('line', h.x + Math.sin(h.angle) * 2, h.z + Math.cos(h.angle) * 2, h.angle, 2, h.r, p, this.marks.danger, 0.5, { dir: 1 });
          else {
            this.ground.draw('line', cx, cz, h.angle, (d.thick ?? 0.8) * 0.6, h.r, 1, d.color, 0.9 * end, { power: 1.8 });
            this.effects.waveSpray(cx, cz, h.angle, h.r, d.color);
          }
          break;
        }
      }
    }
  }

  private enemyBar(v: ActorView, e: Enemy, dt: number): void {
    if (e.def.boss || e.def.ai === 'dummy') return;
    const k = e.hp / e.maxHp;
    if (v.ghost > k) v.ghost = e.hurtT > 0.35 ? Math.max(k, v.ghost - dt * 0.9) : v.ghost;
    else v.ghost = k;
    const show = e.state !== 'dead' && (e.hurtT < 6 || (e.def.shield && e.state !== 'idle'));
    v.bar = damp(v.bar, show && this.showBars && !this.cinematic ? 1 : 0, 10, dt);
    if (v.bar < 0.02) return;
    this.bars.draw(v.x, v.model.height + 0.42 + e.lift, v.z, 0.75 + e.r * 0.8, k, v.ghost, e.def.shield ? e.shield / e.def.shield.hp : 0, v.bar);
  }

  /** White flash on the hero, for damage and parries. */
  flashHero(amount: number): void {
    if (this.hero) this.hero.flash = amount;
  }

  heroSpot(): { x: number; z: number; facing: number } {
    return { x: this.hero?.x ?? 0, z: this.hero?.z ?? 0, facing: this.hero?.model.root.rotation.y ?? 0 };
  }
}
