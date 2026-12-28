import * as THREE from 'three';
import { clamp01, damp, ease } from '../core/math';
import type { DoorDef, Loot } from '../data/types';
import { MATERIALS, RUNES } from '../data/items';
import { hasFlag } from '../sim/profile';
import { isActive } from '../sim/quests';
import type { World } from '../sim/world';
import type { GroundFx } from './fx/ground';
import type { Particles } from './fx/particles';
import { Builder, keepGeometry, release } from './geo';
import { makeLit, sceneryMaterial } from './materials';
import type { LightSource } from './scenery';

/** Quest things with a shape of their own. Anything else looks like the tin swordsman. */
const RELICS: Record<string, string> = { tobbPipe: 'pipe', biscuit: 'gull', aslakKnife: 'knife' };
const plain = (): THREE.Material => sceneryMaterial({});
const cache = new Map<string, THREE.BufferGeometry>();
function geo(key: string, make: (b: Builder) => void): THREE.BufferGeometry {
  let g = cache.get(key);
  if (!g) {
    const b = new Builder();
    make(b);
    g = keepGeometry(b.build());
    cache.set(key, g);
  }
  return g;
}
function mesh(key: string, make: (b: Builder) => void, material: THREE.Material = plain()): THREE.Mesh {
  const m = new THREE.Mesh(geo(key, make), material);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

const WOOD = 0x77583a;
const DARK = 0x4b3826;
const IRON = 0x565d63;
const GOLD = 0xe8b84a;

export const LOOT_COLOR = (l: Loot): number => {
  switch (l.t) {
    case 'gold':
      return GOLD;
    case 'mat':
      return parseInt(MATERIALS[l.id].color.slice(1), 16);
    case 'rune':
      return { fire: 0xff7a3a, frost: 0x86d8ff, poison: 0xa6e04a, lightning: 0xc9a4ff }[RUNES[l.id].element];
    default:
      return 0xfff0c0;
  }
};

/** Meshes for everything the player can use, pick up or be hurt by, except enemies. */
export class LevelObjects {
  readonly group = new THREE.Group();
  readonly lights: LightSource[] = [];
  private readonly updates: ((dt: number, time: number) => void)[] = [];
  private readonly coins: THREE.InstancedMesh;
  private readonly gems: THREE.InstancedMesh;
  private readonly shots = new Map<number, THREE.Object3D>();
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly e = new THREE.Euler();
  private readonly v = new THREE.Vector3();
  private readonly s = new THREE.Vector3();
  private readonly c = new THREE.Color();

  constructor(
    private readonly w: World,
    private readonly particles: Particles,
    private readonly ground: GroundFx,
  ) {
    this.coins = new THREE.InstancedMesh(geo('coin', (b) => b.cyl(0.13, 0.13, 0.045, 8, { color: GOLD, glow: 0.7 })), plain(), 90);
    this.gems = new THREE.InstancedMesh(geo('gem', (b) => b.oct(0.15, { color: 0xffffff, glow: 0.9 })), plain(), 60);
    for (const i of [this.coins, this.gems]) {
      i.count = 0;
      i.frustumCulled = false;
      i.setColorAt(0, this.c.set(0xffffff));
      this.group.add(i);
    }
    const d = w.level.def;
    d.doors.forEach((x, i) => this.addDoor(x, i));
    d.chests.forEach((_, i) => this.addChest(i));
    d.lamps.forEach((_, i) => this.addLamp(i));
    d.notes.forEach((n) => this.addNote(n.id, n.x, n.z));
    d.keys.forEach((k) => (k.quest ? this.addRelic(k.id, k.x, k.z, k.quest) : this.addKey(k.id, k.x, k.z)));
    d.traps.forEach((_, i) => this.addTrap(i));
    d.exits.forEach((x) => this.addExit(x.x, x.z, x.r, x.requires));
    d.puzzles.forEach((_, i) => this.addPuzzle(i));
    if (w.profile.lost?.level === d.id) this.addPurse();
  }

  update(dt: number, alpha: number, time: number): void {
    for (const u of this.updates) u(dt, time);
    this.updatePickups(alpha, time);
    this.updateShots(alpha, time);
  }

  // ---------------------------------------------------------------- doors

  private addDoor(def: DoorDef, index: number): void {
    const door = this.w.level.doors[index];
    const g = new THREE.Group();
    g.position.set(def.x, 0, def.z);
    g.rotation.y = def.rot;
    this.group.add(g);
    const look = def.look ?? 'wood';
    const half = def.w / 2;
    if (look === 'fog') {
      const mat = new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uK: { value: 0 }, uC: { value: new THREE.Color(0x8fd8e8) } },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `uniform float uTime; uniform float uK; uniform vec3 uC; varying vec2 vUv;
          float h(vec2 p){ return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }
          float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+1.), f.x), f.y); }
          void main(){ float a = n(vUv * vec2(5.0, 3.0) - vec2(0.0, uTime * 0.7)) * 0.6 + n(vUv * vec2(11.0, 6.0) - vec2(uTime * 0.3, uTime)) * 0.4;
            a = smoothstep(0.25, 0.9, a + (1.0 - vUv.y) * 0.45) * smoothstep(1.0, 0.6, vUv.y); gl_FragColor = vec4(uC * (0.8 + a), a * uK * 0.85); }`,
        transparent: true, depthWrite: false, side: THREE.DoubleSide,
      });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(def.w + 0.6, 2.8).translate(0, 1.4, 0), mat);
      g.add(m);
      this.updates.push((_, time) => {
        mat.uniforms.uTime.value = time;
        mat.uniforms.uK.value = 1 - door.swing;
        m.visible = door.swing < 0.99;
      });
      return;
    }
    const occ = sceneryMaterial({ occlude: true });
    const post = look === 'iron' ? 0x5b6166 : look === 'roots' ? 0x4d3b2a : DARK;
    for (const sd of [-1, 1]) {
      const p = mesh(`post-${look}`, (b) => {
        b.box(0.36, 2.9, 0.5, { color: post, at: [0, 1.45, 0], taper: [0.85, 0.85], shade: 0.4 });
        b.box(0.46, 0.22, 0.6, { color: post, at: [0, 2.9, 0] });
      }, occ);
      p.position.x = sd * (half + 0.1);
      g.add(p);
    }
    const leaves: THREE.Mesh[] = [];
    for (const sd of [-1, 1]) {
      const leaf = mesh(`leaf-${look}-${half}`, (b) => {
        if (look === 'wood') {
          const n = Math.max(2, Math.round(half / 0.36));
          for (let i = 0; i < n; i++) b.box(half / n - 0.02, 2.4, 0.12, { color: i % 2 ? WOOD : 0x82623f, at: [((i + 0.5) * half) / n, 1.22, 0], shade: 0.35 });
          for (const y of [0.5, 1.9]) b.box(half, 0.14, 0.17, { color: IRON, at: [half / 2, y, 0] });
          b.torus(0.1, 0.025, 7, { color: IRON, at: [half - 0.25, 1.2, 0.1] });
        } else if (look === 'iron') {
          const n = Math.max(2, Math.round(half / 0.3));
          for (let i = 0; i < n; i++) b.cyl(0.05, 0.05, 2.4, 5, { color: IRON, at: [((i + 0.5) * half) / n, 1.2, 0] });
          for (const y of [0.35, 1.25, 2.15]) b.box(half, 0.12, 0.1, { color: 0x474d52, at: [half / 2, y, 0] });
        } else {
          const n = Math.max(5, Math.round(half / 0.42));
          for (let i = 0; i < n; i++) b.cyl(0.08 + (i % 2) * 0.05, 0.16, 2.7, 5, { color: i % 2 ? 0x6b5038 : 0x566b38, at: [((i + 0.5) * half) / n, 1.2, (i % 2) * 0.14], rot: [0.08 * ((i % 5) - 2), 0, 0.26 * (i % 2 ? 1 : -1)], shade: 0.3 });
          for (let i = 0; i < 3; i++) b.cyl(0.07, 0.1, half * 1.04, 5, { color: 0x5e4630, at: [half / 2, 0.55 + i * 0.75, 0.1 - i * 0.08], rot: [0, 0, Math.PI / 2 + (i - 1) * 0.12] });
          for (let i = 0; i < n * 2; i++) b.cone(0.05, 0.3, 4, { color: 0xcdbd86, at: [((i + 0.5) * half) / (n * 2), 0.4 + ((i * 7) % 6) * 0.38, i % 2 ? 0.2 : -0.14], rot: [i % 2 ? 1.3 : -1.3, 0, i] });
        }
      }, occ);
      // The right leaf is the left one turned around, so both hinge on their post.
      const hinge = new THREE.Group();
      hinge.position.x = -sd * half;
      if (sd < 0) hinge.rotation.y = Math.PI;
      hinge.add(leaf);
      g.add(hinge);
      leaves.push(leaf);
    }
    const lock = def.lock?.by === 'key' ? mesh('lock', (b) => {
      b.box(0.34, 0.36, 0.14, { color: GOLD, at: [0, 1.2, 0], glow: 0.25 });
      b.torus(0.12, 0.035, 7, { color: IRON, at: [0, 1.42, 0] }, Math.PI);
      b.box(0.06, 0.14, 0.02, { color: 0x1c1512, at: [0, 1.18, 0.08] });
    }) : null;
    const lock2 = lock?.clone();
    if (lock && lock2) {
      lock.position.z = 0.14;
      lock2.position.z = -0.14;
      lock2.rotation.y = Math.PI;
      g.add(lock, lock2);
    }
    this.updates.push(() => {
      const k = ease.outCubic(door.swing);
      leaves[0].rotation.y = -k * 1.75;
      leaves[1].rotation.y = k * 1.75;
      if (lock && lock2) lock.visible = lock2.visible = door.swing < 0.05;
    });
  }

  // ---------------------------------------------------------------- chests, lamps, notes, keys

  private addChest(i: number): void {
    const { w } = this;
    const c = w.level.def.chests[i];
    const g = new THREE.Group();
    g.position.set(c.x, 0, c.z);
    g.rotation.y = c.rot;
    g.scale.setScalar(c.big ? 1.45 : 1);
    const trim = c.big ? GOLD : IRON;
    g.add(mesh(`chest-${!!c.big}`, (b) => {
      b.box(1, 0.5, 0.66, { color: WOOD, at: [0, 0.27, 0], shade: 0.35 });
      for (const x of [-0.42, 0, 0.42]) b.box(0.09, 0.53, 0.7, { color: trim, at: [x, 0.27, 0] });
      b.box(0.86, 0.06, 0.5, { color: 0xffe2a0, at: [0, 0.47, 0], glow: 0.8 });
    }));
    const lid = mesh(`chestlid-${!!c.big}`, (b) => {
      b.box(1.02, 0.16, 0.68, { color: 0x86643f, at: [0, 0.08, 0.34] });
      b.box(0.94, 0.12, 0.44, { color: 0x86643f, at: [0, 0.2, 0.34] });
      for (const x of [-0.42, 0, 0.42]) b.box(0.09, 0.28, 0.72, { color: trim, at: [x, 0.13, 0.34] });
      b.box(0.16, 0.2, 0.06, { color: GOLD, at: [0, 0.02, 0.7], glow: 0.3 });
    });
    lid.position.set(0, 0.52, -0.34);
    g.add(lid);
    this.group.add(g);
    let k = w.interactions.opened.has(c.id) ? 1 : 0;
    this.updates.push((dt, time) => {
      const hidden = !!c.requires && !hasFlag(w.profile, c.requires);
      g.visible = !hidden;
      if (hidden) return;
      const open = w.interactions.opened.has(c.id);
      k = damp(k, open ? 1 : 0, 6, dt);
      lid.rotation.x = -k * 1.9;
      if (!open && Math.random() < dt * 2.5) this.particles.emit(1, { x: c.x, y: 0.7, z: c.z, jitter: 0.5, speed: [0.1, 0.4], life: [0.7, 1.3], size: [0.03, 0.06], color: GOLD, power: 2, additive: true, shape: 3 });
      if (!open && c.big) this.ground.draw('rune', c.x, c.z, time * 0.1, 1.5, 0, 0, GOLD, 0.3);
    });
  }

  private addLamp(i: number): void {
    const { w } = this;
    const l = w.level.def.lamps[i];
    const key = `${w.level.def.id}/${l.id}`;
    const g = new THREE.Group();
    g.position.set(l.x, 0, l.z);
    g.add(mesh('lamp', (b) => {
      b.cyl(0.62, 0.74, 0.18, 8, { color: 0x6b7072, at: [0, 0.09, 0] });
      b.cyl(0.4, 0.55, 0.2, 8, { color: 0x7b8082, at: [0, 0.27, 0] });
      b.cyl(0.13, 0.19, 1, 6, { color: 0x5b6063, at: [0, 0.8, 0], shade: 0.35 });
      b.cyl(0.3, 0.2, 0.12, 6, { color: 0xa07c42, at: [0, 1.34, 0] });
      for (let k = 0; k < 6; k++) b.cyl(0.02, 0.02, 0.5, 4, { color: 0xa07c42, at: [Math.sin(k * 1.047) * 0.24, 1.64, Math.cos(k * 1.047) * 0.24] });
      b.cone(0.34, 0.3, 6, { color: 0xa07c42, at: [0, 2.03, 0] });
      b.ico(0.06, 0, { color: 0xa07c42, at: [0, 2.2, 0] });
    }));
    const flame = mesh('lampflame', (b) => {
      b.oct(0.17, { color: 0xffd9a0, at: [0, 0, 0], scale: [0.85, 1.35, 0.85], glow: 4 });
    });
    flame.position.y = 1.64;
    flame.castShadow = false;
    g.add(flame);
    this.group.add(g);
    const light: LightSource = { x: l.x, y: 1.9, z: l.z, color: 0xffcf8a, intensity: 0, range: 13, flicker: 0.08 };
    this.lights.push(light);
    let k = w.profile.lamps.includes(key) ? 1 : 0;
    this.updates.push((dt, time) => {
      const lit = w.profile.lamps.includes(key);
      k = damp(k, lit ? 1 : 0, 4, dt);
      light.intensity = 24 * k;
      flame.visible = k > 0.02;
      flame.scale.setScalar(k * (1 + Math.sin(time * 9) * 0.07));
      flame.rotation.y = time * 1.3;
      this.ground.draw('rune', l.x, l.z, 0, 1.75, 0, 0, lit ? 0xffcf8a : 0x7f98a0, lit ? 0.5 : 0.22);
      if (lit && Math.random() < dt * 7) this.particles.emit(1, { x: l.x, y: 1.8, z: l.z, jitter: 0.15, speed: [0.3, 0.8], life: [0.8, 1.6], size: [0.03, 0.06], color: 0xffb860, power: 2.4, additive: true, gravity: -0.4 });
    });
  }

  private addNote(id: string, x: number, z: number): void {
    const m = mesh('note', (b) => {
      b.box(0.5, 0.05, 0.36, { color: 0x6a4a33, at: [0, 0.04, 0], rot: [0, 0.3, 0] });
      b.box(0.44, 0.04, 0.31, { color: 0xe9ddba, at: [0, 0.08, 0], rot: [0, 0.3, 0], glow: 0.25 });
      b.box(0.05, 0.02, 0.3, { color: 0x8a2f2a, at: [0.02, 0.105, 0], rot: [0, 0.3, 0] });
    });
    m.position.set(x, 0, z);
    this.group.add(m);
    const key = `${this.w.level.def.id}/${id}`;
    this.updates.push((_, time) => {
      const read = this.w.profile.notes.includes(key);
      if (!read) this.ground.draw('ring', x, z, 0, 0.55 + Math.sin(time * 2.4) * 0.06, 0.1, 0, 0xe9ddba, 0.7);
    });
  }

  private addKey(id: string, x: number, z: number): void {
    const m = mesh('key', (b) => {
      b.torus(0.15, 0.045, 8, { color: GOLD, at: [0, 0.28, 0], glow: 0.8 });
      b.box(0.07, 0.46, 0.07, { color: GOLD, at: [0, -0.08, 0], glow: 0.8 });
      b.box(0.17, 0.06, 0.06, { color: GOLD, at: [0.09, -0.26, 0], glow: 0.8 });
      b.box(0.13, 0.06, 0.06, { color: GOLD, at: [0.07, -0.15, 0], glow: 0.8 });
    });
    this.group.add(m);
    this.updates.push((dt, time) => {
      m.visible = !this.w.profile.keys.includes(id);
      if (!m.visible) return;
      m.position.set(x, 0.95 + Math.sin(time * 2.2) * 0.1, z);
      m.rotation.y = time * 1.6;
      this.ground.draw('rune', x, z, 0, 0.8, 0, 0, GOLD, 0.5);
      if (Math.random() < dt * 4) this.particles.emit(1, { x, y: 0.9, z, jitter: 0.3, speed: [0.1, 0.4], life: [0.6, 1.1], size: [0.05, 0.09], color: GOLD, power: 2.2, additive: true, shape: 3 });
    });
  }

  /** Something someone asked for. Each has a shape of its own. */
  private addRelic(id: string, x: number, z: number, quest: string): void {
    const kind = id.startsWith('moonCap') ? 'cap' : id.startsWith('medal') ? 'medal' : id.startsWith('song') ? 'tablet' : RELICS[id] ?? 'tin';
    const m = mesh(`relic-${kind}`, (b) => {
      if (kind === 'cap') {
        b.cyl(0.05, 0.08, 0.34, 6, { color: 0xd8e4ec, at: [0, 0.17, 0], glow: 0.4 });
        b.lump(0.24, 1, 0.04, 2, { color: 0x8fd0ff, at: [0, 0.38, 0], scale: [1, 0.62, 1], glow: 1.3 });
        for (let i = 0; i < 5; i++) b.ico(0.035, 0, { color: 0xffffff, at: [Math.sin(i * 1.257) * 0.15, 0.48, Math.cos(i * 1.257) * 0.15], glow: 2 });
      } else if (kind === 'medal') {
        b.cyl(0.2, 0.2, 0.05, 12, { color: GOLD, at: [0, 0.22, 0], rot: [Math.PI / 2, 0, 0], glow: 0.7 });
        b.oct(0.09, { color: 0xfff0c0, at: [0, 0.22, 0.04], glow: 1.6 });
        for (const sd of [-1, 1]) b.box(0.08, 0.3, 0.03, { color: 0x4a6a9a, at: [0.07 * sd, 0.52, 0], rot: [0, 0, -0.3 * sd] });
      } else if (kind === 'pipe') {
        b.cyl(0.12, 0.09, 0.2, 8, { color: 0x7a4a2a, at: [0.16, 0.3, 0], glow: 0.3 });
        b.cyl(0.03, 0.035, 0.44, 6, { color: 0x3a2a20, at: [-0.1, 0.28, 0], rot: [0, 0, Math.PI / 2 - 0.25] });
        b.cyl(0.08, 0.08, 0.03, 8, { color: 0xffa04a, at: [0.16, 0.4, 0], glow: 1.6 });
      } else if (kind === 'gull') {
        b.lump(0.2, 1, 0.03, 4, { color: 0xf0f2ee, at: [0, 0.24, 0], scale: [0.8, 0.8, 1.35], glow: 0.3 });
        b.ico(0.12, 1, { color: 0xf6f7f4, at: [0, 0.46, 0.2], glow: 0.3 });
        b.cone(0.04, 0.17, 4, { color: 0xe8a030, at: [0, 0.44, 0.37], rot: [Math.PI / 2, 0, 0], glow: 0.4 });
        for (const sd of [-1, 1]) {
          b.box(0.05, 0.16, 0.44, { color: 0x8f9aa2, at: [0.16 * sd, 0.27, -0.06], rot: [0.2, 0, sd > 0 ? 0.6 : 0], glow: 0.2 });
          b.ico(0.02, 0, { color: 0x1d1a18, at: [0.07 * sd, 0.49, 0.29] });
          b.cyl(0.015, 0.015, 0.14, 4, { color: 0xe8a030, at: [0.06 * sd, 0.05, 0], glow: 0.4 });
        }
      } else if (kind === 'knife') {
        b.box(0.07, 0.3, 0.06, { color: 0xe4d8ba, at: [0, 0.17, 0], glow: 0.3 });
        b.box(0.17, 0.05, 0.08, { color: 0xb8863a, at: [0, 0.34, 0], glow: 0.4 });
        b.cone(0.09, 0.52, 4, { color: 0xdfe8ee, at: [0, 0.62, 0], scale: [1, 1, 0.3], glow: 0.6 });
      } else if (kind === 'tablet') {
        b.box(0.36, 0.48, 0.07, { color: 0x4f8a90, at: [0, 0.3, 0], glow: 0.3 });
        for (let i = 0; i < 4; i++) b.box(0.26 - (i % 2) * 0.07, 0.025, 0.02, { color: 0xd9b8ff, at: [0, 0.44 - i * 0.09, 0.04], glow: 2 });
      } else {
        b.box(0.16, 0.22, 0.1, { color: 0x4a78a8, at: [0, 0.28, 0], glow: 0.3 });
        for (const sd of [-1, 1]) {
          b.box(0.06, 0.2, 0.08, { color: 0x3c4a58, at: [0.045 * sd, 0.09, 0], glow: 0.2 });
          b.box(0.05, 0.2, 0.06, { color: 0x4a78a8, at: [0.12 * sd, sd > 0 ? 0.38 : 0.27, 0], rot: [0, 0, sd > 0 ? -0.5 : 0.1], glow: 0.3 });
        }
        b.ico(0.075, 0, { color: 0xe8c0a0, at: [0, 0.46, 0], glow: 0.3 });
        b.cyl(0.05, 0.09, 0.1, 6, { color: 0xc8342c, at: [0, 0.55, 0], glow: 0.7 });
        b.box(0.025, 0.42, 0.03, { color: 0xdfe8ee, at: [0.2, 0.62, 0], glow: 0.7 });
      }
    });
    const tone = kind === 'cap' ? 0x8fd0ff : kind === 'tablet' ? 0xd9b8ff : 0xffe6a0;
    this.group.add(m);
    this.updates.push((dt, time) => {
      m.visible = isActive(this.w.profile, quest) && !this.w.profile.keys.includes(id);
      if (!m.visible) return;
      m.position.set(x, 0.4 + Math.sin(time * 1.9) * 0.07, z);
      m.rotation.y = time * 0.9;
      m.scale.setScalar(1.35);
      this.ground.draw('rune', x, z, time * 0.2, 0.95, 0, 0, tone, 0.6);
      if (Math.random() < dt * 6) this.particles.emit(1, { x, y: 0.4, z, jitter: 0.4, dir: [0, 1, 0], spread: 0.1, speed: [0.5, 1.3], life: [0.8, 1.6], size: [0.04, 0.08], color: tone, power: 2.2, additive: true, shape: 3 });
    });
  }

  private addPurse(): void {
    const { x, z } = this.w.profile.lost!;
    const m = mesh('purse', (b) => {
      b.lump(0.26, 1, 0.08, 4, { color: 0x9a6b3c, at: [0, 0.24, 0], scale: [1, 0.95, 1] });
      b.cyl(0.13, 0.08, 0.14, 6, { color: 0x9a6b3c, at: [0, 0.5, 0] });
      b.cyl(0.1, 0.1, 0.04, 6, { color: GOLD, at: [0, 0.44, 0], glow: 0.8 });
    });
    m.position.set(x, 0, z);
    this.group.add(m);
    const light: LightSource = { x, y: 1.2, z, color: 0xffd06a, intensity: 9, range: 7 };
    this.lights.push(light);
    this.updates.push((dt, time) => {
      m.visible = !!this.w.profile.lost;
      light.intensity = m.visible ? 9 : 0;
      if (!m.visible) return;
      this.ground.draw('rune', x, z, time * 0.3, 1.1, 0, 0, GOLD, 0.8);
      if (Math.random() < dt * 14) this.particles.emit(1, { x, y: 0.3, z, jitter: 0.35, dir: [0, 1, 0], spread: 0.05, speed: [1, 2.2], life: [0.8, 1.6], size: [0.04, 0.08], color: GOLD, power: 2.5, additive: true });
    });
  }

  // ---------------------------------------------------------------- traps, exits, puzzles

  private addTrap(i: number): void {
    const { w } = this;
    const t = w.level.def.traps[i];
    const state = w.interactions.traps[i];
    const g = new THREE.Group();
    g.position.set(t.x, 0, t.z);
    g.rotation.y = t.rot ?? 0;
    this.group.add(g);
    if (t.type === 'spikes') {
      g.add(mesh(`plate-${t.w}-${t.h}`, (b) => {
        b.box(t.w, 0.05, t.h, { color: 0x3f4448, at: [0, 0.02, 0] });
        for (let x = -t.w / 2 + 0.3; x < t.w / 2; x += 0.6) for (let z = -t.h / 2 + 0.3; z < t.h / 2; z += 0.6) b.cyl(0.09, 0.09, 0.03, 5, { color: 0x17191b, at: [x, 0.045, z] });
      }));
      const spikes = mesh(`spikes-${t.w}-${t.h}`, (b) => {
        for (let x = -t.w / 2 + 0.3; x < t.w / 2; x += 0.6) for (let z = -t.h / 2 + 0.3; z < t.h / 2; z += 0.6) b.cone(0.075, 1, 4, { color: 0xb9c2c6, at: [x, -0.5, z], shade: 0.5 });
      });
      g.add(spikes);
      let k = 0;
      this.updates.push((dt) => {
        k = damp(k, state.mode === 'on' ? 1 : state.mode === 'warn' ? 0.2 : 0, state.mode === 'on' ? 45 : 14, dt);
        spikes.position.y = k + (state.mode === 'warn' ? Math.random() * 0.03 : 0);
        spikes.visible = k > 0.03;
        if (state.mode === 'warn') this.ground.draw('line', t.x, t.z, t.rot ?? 0, t.h / 2, t.w / 2, 1, 0xff5a3a, 0.5, { dir: 1 });
      });
    } else {
      g.add(mesh(`vent-${t.w}-${t.h}`, (b) => {
        b.box(t.w, 0.06, t.h, { color: 0x34383c, at: [0, 0.02, 0] });
        for (let x = -t.w / 2 + 0.25; x < t.w / 2; x += 0.5) b.box(0.12, 0.04, t.h - 0.2, { color: 0x120d0a, at: [x, 0.05, 0] });
      }));
      const cs = Math.cos(t.rot ?? 0);
      const sn = Math.sin(t.rot ?? 0);
      this.updates.push((dt) => {
        if (state.mode === 'safe') return;
        const on = state.mode === 'on';
        if (!on) this.ground.draw('line', t.x, t.z, t.rot ?? 0, t.h / 2, t.w / 2, 1, 0xff7a2a, 0.45, { dir: 1 });
        const n = Math.random() < dt * (on ? 130 : 20) ? 2 : 0;
        for (let j = 0; j < n; j++) {
          const lx = (Math.random() - 0.5) * t.w;
          const lz = (Math.random() - 0.5) * t.h;
          this.particles.emit(1, { x: t.x + lx * cs + lz * sn, y: 0.1, z: t.z - lx * sn + lz * cs, dir: [0, 1, 0], spread: 0.12, speed: on ? [3, 5.5] : [0.5, 1.2], life: [0.25, 0.5], size: on ? [0.2, 0.42] : [0.05, 0.1], grow: 0.25, color: 0xffb347, color2: 0xff5a1e, power: 2.4, additive: true });
        }
      });
    }
  }

  private addExit(x: number, z: number, r: number, requires?: string): void {
    this.updates.push((dt, time) => {
      const open = !requires || hasFlag(this.w.profile, requires);
      const color = open ? 0xd8f0ea : 0x8a5a55;
      this.ground.draw('rune', x, z, 0, r, 0, 0, color, open ? 0.42 : 0.25);
      if (open) this.ground.draw('ring', x, z, 0, ((time * 0.6) % 1) * r, 0.35, 0, color, 0.5 * (1 - ((time * 0.6) % 1)));
      if (open && Math.random() < dt * 9) {
        const a = Math.random() * 6.28;
        this.particles.emit(1, { x: x + Math.sin(a) * r, y: 0.1, z: z + Math.cos(a) * r, dir: [0, 1, 0], spread: 0.05, speed: [0.6, 1.4], life: [1, 1.8], size: [0.03, 0.06], color, power: 1.5, additive: true });
      }
    });
  }

  private addPuzzle(i: number): void {
    const { w } = this;
    const s = w.interactions.puzzles[i];
    const d = s.def;
    const place = (m: THREE.Object3D, x: number, z: number): void => {
      m.position.set(x, 0, z);
      this.group.add(m);
    };
    if (d.t === 'sequence') {
      for (const bell of d.bells) {
        const g = new THREE.Group();
        g.add(mesh('bellframe', (b) => {
          for (const sd of [-1, 1]) b.box(0.13, 1.7, 0.13, { color: DARK, at: [0.55 * sd, 0.85, 0], rot: [0, 0, 0.08 * sd], shade: 0.35 });
          b.box(1.3, 0.14, 0.16, { color: WOOD, at: [0, 1.7, 0] });
        }));
        const swing = new THREE.Group();
        swing.position.y = 1.62;
        swing.add(mesh('bell', (b) => {
          b.cyl(0.14, 0.24, 0.3, 8, { color: 0xb98d45, at: [0, -0.2, 0] });
          b.cyl(0.24, 0.35, 0.22, 8, { color: 0xc79a4f, at: [0, -0.45, 0] });
          b.ico(0.08, 0, { color: 0x4a3a22, at: [0, -0.6, 0] });
        }));
        g.add(swing);
        const plate = glyph(bell.glyph);
        plate.position.set(0, 0.02, 0.95);
        g.add(plate);
        g.rotation.y = Math.PI / 4;
        place(g, bell.x, bell.z);
        let v = 0;
        let a = 0;
        let count = 0;
        this.updates.push((dt, time) => {
          const on = s.solved || s.rung.includes(bell.id);
          if (on && count === 0) v = 9;
          count = on ? 1 : 0;
          v += (-a * 60 - v * 1.2) * dt;
          a += v * dt;
          swing.rotation.x = a * 0.7;
          this.ground.draw('rune', bell.x, bell.z, 0, 1.2, 0, 0, on ? 0xffcf7a : 0x6e7f86, on ? 0.7 : 0.25);
          if (s.solved && Math.random() < dt * 2) this.particles.emit(1, { x: bell.x, y: 1.4, z: bell.z, jitter: 0.4, life: [0.6, 1.2], speed: [0.1, 0.4], size: [0.04, 0.07], color: 0xffcf7a, power: 2, additive: true, shape: 3 });
          void time;
        });
      }
    } else if (d.t === 'pods') {
      for (const pod of d.pods) {
        const g = new THREE.Group();
        const mat = makeLit({ character: true });
        const bulb = mesh('pod', (b) => {
          b.lump(0.42, 1, 0.07, 5, { color: 0xd98ad0, at: [0, 0.92, 0], scale: [0.95, 1.15, 0.95], glow: 1 });
        }, mat);
        g.add(mesh('podstem', (b) => {
          b.cyl(0.09, 0.2, 0.6, 6, { color: 0x4f6b3a, at: [0, 0.3, 0], shade: 0.4 });
          for (let k = 0; k < 5; k++) b.cone(0.16, 0.75, 4, { color: 0x5b7d40, at: [Math.sin(k * 1.257) * 0.38, 0.5, Math.cos(k * 1.257) * 0.38], rot: [Math.cos(k * 1.257) * 0.75, 0, -Math.sin(k * 1.257) * 0.75], scale: [1, 1, 0.5] });
        }));
        g.add(bulb);
        place(g, pod.x, pod.z);
        const light: LightSource = { x: pod.x, y: 1.4, z: pod.z, color: 0xe49cff, intensity: 0, range: 7 };
        this.lights.push(light);
        const tint = mat.userData.own.uTint.value as THREE.Color;
        let k = s.lit[pod.id] ? 1 : 0;
        this.updates.push((dt, time) => {
          k = damp(k, s.lit[pod.id] ? 1 : 0, 9, dt);
          tint.setRGB(0.05 * (1 - k), 0.06 * (1 - k), 0.07 * (1 - k));
          mat.color.setScalar(0.12 + k * 1.1);
          bulb.scale.setScalar(0.82 + 0.18 * k + Math.sin(time * 2 + pod.x) * 0.02);
          light.intensity = 9 * k;
          this.ground.draw('rune', pod.x, pod.z, 0, 1.1, 0, 0, 0xe49cff, 0.15 + 0.5 * k);
          for (const link of pod.links) {
            const o = d.pods.find((q) => q.id === link)!;
            if (o.id < pod.id) continue;
            const mx = (o.x + pod.x) / 2;
            const mz = (o.z + pod.z) / 2;
            this.ground.draw('line', mx, mz, Math.atan2(o.x - pod.x, o.z - pod.z), Math.hypot(o.x - pod.x, o.z - pod.z) / 2 - 1.1, 0.05, 1, 0x9b7bb0, 0.35);
          }
        });
      }
    } else {
      const crystal = (x: number, z: number, color: number, lit: () => boolean): void => {
        const mat = makeLit({ character: true });
        const m = mesh(`focus-${color}`, (b) => {
          b.oct(0.34, { color, at: [0, 1.25, 0], scale: [0.8, 1.5, 0.8], glow: 1.4 });
        }, mat);
        const base = mesh('focusbase', (b) => {
          b.cyl(0.36, 0.5, 0.5, 6, { color: 0x585c6b, at: [0, 0.25, 0], shade: 0.4 });
          for (let k = 0; k < 3; k++) b.cone(0.06, 0.6, 4, { color: 0xa88446, at: [Math.sin(k * 2.09) * 0.3, 0.75, Math.cos(k * 2.09) * 0.3], rot: [Math.cos(k * 2.09) * 0.3, 0, -Math.sin(k * 2.09) * 0.3] });
        });
        const g = new THREE.Group();
        g.add(m, base);
        place(g, x, z);
        const light: LightSource = { x, y: 1.6, z, color, intensity: 0, range: 9 };
        this.lights.push(light);
        this.updates.push((_, time) => {
          const on = lit();
          mat.color.setScalar(on ? 1.3 : 0.2);
          m.rotation.y = time * (on ? 1.2 : 0.2);
          light.intensity = on ? 14 : 0;
        });
      };
      crystal(d.source.x, d.source.z, 0xfff0c0, () => true);
      crystal(d.target.x, d.target.z, 0x9fd0ff, () => s.solved);
      for (const mir of d.mirrors) {
        const g = new THREE.Group();
        g.add(mesh('mirrorbase', (b) => {
          b.cyl(0.42, 0.55, 0.3, 8, { color: 0x585c6b, at: [0, 0.15, 0], shade: 0.4 });
        }));
        const face = mesh('mirror', (b) => {
          b.box(1.05, 1.25, 0.08, { color: 0xa88446, at: [0, 1.05, 0] });
          b.box(0.88, 1.08, 0.1, { color: 0xd5ecf5, at: [0, 1.05, 0], glow: 0.35 });
          b.cyl(0.07, 0.07, 0.3, 6, { color: 0xa88446, at: [0, 0.38, 0] });
        });
        g.add(face);
        place(g, mir.x, mir.z);
        let a = (s.dirs[mir.id] * Math.PI) / 4;
        this.updates.push((dt) => {
          let want = (s.dirs[mir.id] * Math.PI) / 4;
          while (want < a - 0.01) want += Math.PI * 2;
          a = damp(a, want, 12, dt);
          if (a > Math.PI * 4) a -= Math.PI * 2;
          face.rotation.y = a;
          this.ground.draw('rune', mir.x, mir.z, 0, 0.95, 0, 0, 0x9fd0ff, 0.28);
        });
      }
      this.updates.push((_, time) => {
        for (let k = 0; k + 1 < s.beam.length; k++) {
          const a = s.beam[k];
          const b = s.beam[k + 1];
          const len = Math.hypot(b.x - a.x, b.z - a.z);
          this.ground.draw('beam', a.x, a.z, Math.atan2(b.x - a.x, b.z - a.z), len, 0.34, 0.85 + 0.1 * Math.sin(time * 5), 0xffe6a8, 0.8, { y: 1.25, power: 1.7 });
        }
      });
    }
  }

  // ---------------------------------------------------------------- moving things

  private updatePickups(alpha: number, time: number): void {
    let coins = 0;
    let gems = 0;
    for (const q of this.w.pickups) {
      if (q.purse) continue;
      const x = q.px + (q.x - q.px) * alpha;
      const z = q.pz + (q.z - q.pz) * alpha;
      const hop = Math.max(0, Math.sin(clamp01(q.t / 0.4) * Math.PI)) * 0.9;
      const y = 0.32 + hop + Math.sin(time * 3 + q.id) * 0.05;
      this.m.compose(this.v.set(x, y, z), this.q.setFromEuler(this.e.set(q.loot.t === 'gold' ? Math.PI / 2 : 0, 0, time * 3 + q.id, 'YXZ')), this.s.setScalar(1));
      if (q.loot.t === 'gold') {
        if (coins < 90) this.coins.setMatrixAt(coins++, this.m);
      } else if (gems < 60) {
        this.gems.setMatrixAt(gems, this.m);
        this.gems.setColorAt(gems++, this.c.set(LOOT_COLOR(q.loot)));
      }
    }
    this.coins.count = coins;
    this.gems.count = gems;
    for (let i = 0; i < coins; i++) this.coins.setColorAt(i, this.c.set(0xffffff));
    for (const i of [this.coins, this.gems]) {
      i.instanceMatrix.needsUpdate = true;
      if (i.instanceColor) i.instanceColor.needsUpdate = true;
      i.visible = i.count > 0;
    }
  }

  private updateShots(alpha: number, time: number): void {
    const live = new Set<number>();
    for (const q of this.w.projectiles) {
      live.add(q.id);
      let m = this.shots.get(q.id);
      if (!m) {
        m = shotModel(q.def.model, q.def.color, q.width);
        this.shots.set(q.id, m);
        this.group.add(m);
      }
      const x = q.px + (q.x - q.px) * alpha;
      const z = q.pz + (q.z - q.pz) * alpha;
      m.position.set(x, q.def.model === 'wave' ? 0.1 : 1, z);
      m.rotation.y = q.facing;
      if (q.def.model === 'orb') m.rotation.set(time * 3, time * 2, 0);
      const color = q.team === 'player' && q.def.model !== 'wave' ? 0xffe6a0 : q.def.color;
      if (Math.random() < 0.55) this.particles.emit(1, { x, y: q.def.model === 'wave' ? 0.3 : 1, z, jitter: q.def.model === 'wave' ? q.width * 0.6 : 0.08, speed: [0.1, 0.5], life: [0.2, 0.45], size: [0.05, 0.12], color, power: 1.6, additive: true });
    }
    for (const [id, m] of this.shots) {
      if (live.has(id)) continue;
      this.group.remove(m);
      release(m);
      this.shots.delete(id);
    }
  }
}

function shotModel(model: string, color: number, width: number): THREE.Object3D {
  switch (model) {
    case 'wave': {
      const mat = new THREE.ShaderMaterial({
        uniforms: { uC: { value: new THREE.Color(color) } },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `uniform vec3 uC; varying vec2 vUv; void main(){ float e = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x); float a = pow(1.0 - vUv.y, 1.3) * e; gl_FragColor = vec4(uC * (0.7 + 2.0 * smoothstep(0.35, 0.0, vUv.y)), a * 0.85); }`,
        transparent: true, depthWrite: false, side: THREE.DoubleSide,
      });
      const g = new THREE.CylinderGeometry(width * 1.35, width * 1.7, 1.7, 18, 1, true, -1, 2);
      const m = new THREE.Mesh(g, mat);
      m.geometry.translate(0, 0.85, -width * 1.3);
      m.renderOrder = 11;
      return m;
    }
    case 'harpoon':
      return mesh('shot-harpoon', (b) => {
        b.cyl(0.03, 0.03, 1.5, 5, { color: 0x7a6245, rot: [Math.PI / 2, 0, 0] });
        b.cone(0.09, 0.36, 4, { color: 0xb8c4c4, at: [0, 0, 0.85], rot: [Math.PI / 2, 0, 0], glow: 0.3 });
      });
    case 'arrow':
      return mesh('shot-arrow', (b) => {
        b.cyl(0.022, 0.022, 0.9, 4, { color: 0x7a8a45, rot: [Math.PI / 2, 0, 0] });
        b.cone(0.06, 0.26, 4, { color: 0xe07a9a, at: [0, 0, 0.55], rot: [Math.PI / 2, 0, 0], glow: 1 });
        for (const r of [0, 1.57]) b.box(0.18, 0.01, 0.2, { color: 0x9fae5a, at: [0, 0, -0.4], rot: [0, 0, r] });
      });
    case 'bullet':
      return mesh('shot-bullet', (b) => b.ico(0.12, 0, { color: 0xffd9a0, glow: 3 }));
    default:
      return mesh(`shot-orb-${color}`, (b) => {
        b.ico(0.2, 0, { color, glow: 2.6 });
        b.oct(0.3, { color, glow: 1, scale: [0.5, 1, 0.5] });
      });
  }
}

/** Little brass plate with a drawn symbol, used by the bell puzzle. */
export function glyph(name: string): THREE.Mesh {
  return mesh(`glyph-${name}`, (b) => {
    b.box(0.8, 0.05, 0.8, { color: 0x8a6d3c });
    const c = { color: 0xffe2a0, glow: 0.8 };
    if (name === 'moon') b.torus(0.2, 0.05, 10, { ...c, at: [0, 0.04, 0], rot: [Math.PI / 2, 0, 0.9] }, Math.PI * 1.25);
    else if (name === 'wave') for (let i = 0; i < 3; i++) b.torus(0.11, 0.035, 6, { ...c, at: [-0.2 + i * 0.2, 0.04, i % 2 ? 0.02 : -0.02], rot: [Math.PI / 2, 0, i % 2 ? 0 : Math.PI] }, Math.PI);
    else {
      b.box(0.07, 0.04, 0.46, { ...c, at: [0, 0.04, 0] });
      b.box(0.3, 0.04, 0.07, { ...c, at: [0, 0.04, -0.14] });
      b.torus(0.17, 0.035, 8, { ...c, at: [0, 0.04, 0.06], rot: [Math.PI / 2, 0, 0] }, Math.PI);
    }
  });
}
