import * as THREE from 'three';

/** 0 soft dot, 1 hard chip, 2 curling smoke, 3 four-point glint, 4 lick of flame, 5 tumbling leaf. */
export type ParticleShape = 0 | 1 | 2 | 3 | 4 | 5;

export interface Emit {
  x: number;
  y: number;
  z: number;
  /** Mean direction and how far particles stray from it. */
  dir?: [number, number, number];
  spread?: number;
  speed?: [number, number];
  life?: [number, number];
  size?: [number, number];
  /** Size multiplier reached at the end of life. */
  grow?: number;
  color: number;
  color2?: number;
  /** Brightness; above 1 blooms. */
  power?: number;
  alpha?: number;
  gravity?: number;
  drag?: number;
  /** 0 = round, higher values stretch along the velocity. */
  stretch?: number;
  additive?: boolean;
  shape?: ParticleShape;
  jitter?: number;
}

const MAX = 4000;
const c1 = new THREE.Color();
const c2 = new THREE.Color();

/** One instanced draw call for every particle in the game. */
export class Particles {
  readonly mesh: THREE.Mesh;
  private n = 0;
  private readonly p = new Float32Array(MAX * 3);
  private readonly v = new Float32Array(MAX * 3);
  private readonly d = new Float32Array(MAX * 4);
  private readonly c = new Float32Array(MAX * 4);
  /** life, max life, base size, grow */
  private readonly a = new Float32Array(MAX * 4);
  /** alpha, gravity, drag, additive */
  private readonly b = new Float32Array(MAX * 4);
  private readonly attrs: THREE.InstancedBufferAttribute[];
  private readonly geo: THREE.InstancedBufferGeometry;
  /** Scales spawn counts on lower settings. */
  density = 1;

  constructor() {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const mk = (arr: Float32Array, n: number): THREE.InstancedBufferAttribute => new THREE.InstancedBufferAttribute(arr, n).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute;
    this.attrs = [mk(this.p, 3), mk(this.v, 3), mk(this.d, 4), mk(this.c, 4)];
    ['iPos', 'iVel', 'iData', 'iColor'].forEach((name, i) => g.setAttribute(name, this.attrs[i]));
    g.instanceCount = 0;
    this.geo = g;
    const mat = new THREE.ShaderMaterial({
      vertexShader: /* glsl */ `
        attribute vec3 iPos; attribute vec3 iVel; attribute vec4 iData; attribute vec4 iColor;
        varying vec2 vUv; varying vec4 vC; varying vec4 vS;
        void main(){
          // Shape carries a random number in its fraction, additive carries the age.
          float add = step(1.5, iData.y); float age = iData.y - add * 2.0; float kind = floor(iData.z + 0.01); float seed = (iData.z - kind) * 2.2;
          vec4 mv = viewMatrix * vec4(iPos, 1.0);
          vec2 q = position.xy; vUv = q; vC = iColor; vS = vec4(add, kind, age, seed);
          float size = iData.x;
          vec3 vv = mat3(viewMatrix) * iVel; float l = length(vv.xy);
          vec2 ax = l > 0.001 ? vv.xy / l : vec2(1.0, 0.0);
          float st = 1.0 + iData.w * l;
          if (iData.w <= 0.0) {
            float r = kind == 1.0 ? iVel.x * 3.0 + iPos.y * 2.0 : kind == 2.0 ? seed * 6.28 + age * (seed - 0.5) * 2.4 : kind == 5.0 ? seed * 6.28 + age * 7.0 * (seed - 0.5) : kind == 4.0 ? iVel.x * -0.12 : iVel.x * 3.0;
            ax = vec2(cos(r), sin(r));
          }
          if (kind == 5.0) q.y *= 0.25 + 0.75 * abs(cos(age * 16.0 + seed * 20.0));
          vec2 off = ax * q.x * st + vec2(-ax.y, ax.x) * q.y;
          mv.xy += off * size;
          // Large soft shapes stand a little in front of where they are, so the ground does not cut them.
          if (kind == 2.0 || kind == 4.0) mv.xyz -= normalize(mv.xyz) * size * 1.1;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vUv; varying vec4 vC; varying vec4 vS;
        float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
        void main(){
          float r = length(vUv); float a; vec3 col = vC.rgb;
          if (vS.y < 0.5) a = smoothstep(1.0, 0.15, r);
          else if (vS.y < 1.5) a = step(max(abs(vUv.x), abs(vUv.y)), 0.72);
          else if (vS.y < 2.5) {
            vec2 q = vUv * 1.5 + vS.w * 37.0; float n = vnoise(q + vnoise(q * 1.7) + vS.z * 0.5) * 0.62 + vnoise(q * 2.9 - vS.z * 0.7) * 0.38;
            float d = 1.0 - r; a = smoothstep(0.0, 0.5, d) * smoothstep(0.24 + vS.z * 0.42, 0.62 + vS.z * 0.36, n + d * 0.42);
            col *= 0.72 + 0.6 * n;
          } else if (vS.y > 4.5) {
            float w = 0.52 * (1.0 - vUv.x * vUv.x); a = step(abs(vUv.y), w); col *= 0.75 + 0.4 * step(0.09, abs(vUv.y)) + 0.2 * vUv.x;
          } else if (vS.y > 3.5) {
            float up = vUv.y * 0.5 + 0.5; float n = vnoise(vec2(vUv.x * 1.6 + vS.w * 31.0, vUv.y * 1.3 - vS.z * 3.2 + vS.w * 17.0));
            vec2 q = vec2(vUv.x * (1.05 + 1.5 * up * up) + (n - 0.5) * 1.1 * up, vUv.y * 0.92 + 0.06);
            float d = 1.0 - length(q); a = smoothstep(vS.z * 0.42, vS.z * 0.42 + 0.34, d + (n - 0.5) * 0.24);
            col = mix(col, vec3(1.0, 0.93, 0.66) * max(col.r, col.g) * 1.15, smoothstep(0.35, 0.8, d) * (1.0 - vS.z));
          }
          else { vec2 q = abs(vUv); a = clamp(0.05 / (q.x * q.y * 14.0 + 0.03) - 0.25, 0.0, 1.0) * smoothstep(1.0, 0.2, r); }
          a *= vC.a; if (a < 0.004) discard;
          // Premultiplied: additive particles write no alpha.
          gl_FragColor = vec4(col * a, a * (1.0 - vS.x));
        }`,
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 20;
  }

  emit(count: number, o: Emit): void {
    const n = count < 3 ? count : Math.max(1, Math.round(count * this.density));
    c1.set(o.color);
    c2.set(o.color2 ?? o.color);
    const [sx, sy, sz] = o.dir ?? [0, 1, 0];
    const spread = o.spread ?? 1;
    for (let k = 0; k < n && this.n < MAX; k++) {
      const i = this.n++;
      let dx = sx + (Math.random() - 0.5) * 2 * spread;
      let dy = sy + (Math.random() - 0.5) * 2 * spread;
      let dz = sz + (Math.random() - 0.5) * 2 * spread;
      const l = Math.hypot(dx, dy, dz) || 1;
      const sp = rnd(o.speed ?? [1, 2]);
      dx = (dx / l) * sp;
      dy = (dy / l) * sp;
      dz = (dz / l) * sp;
      const j = o.jitter ?? 0.1;
      this.p[i * 3] = o.x + (Math.random() - 0.5) * 2 * j;
      this.p[i * 3 + 1] = o.y + (Math.random() - 0.5) * 2 * j;
      this.p[i * 3 + 2] = o.z + (Math.random() - 0.5) * 2 * j;
      this.v[i * 3] = dx;
      this.v[i * 3 + 1] = dy;
      this.v[i * 3 + 2] = dz;
      const t = Math.random();
      const pw = o.power ?? 1;
      this.c[i * 4] = (c1.r + (c2.r - c1.r) * t) * pw;
      this.c[i * 4 + 1] = (c1.g + (c2.g - c1.g) * t) * pw;
      this.c[i * 4 + 2] = (c1.b + (c2.b - c1.b) * t) * pw;
      const life = rnd(o.life ?? [0.3, 0.6]);
      const size = rnd(o.size ?? [0.05, 0.1]);
      this.a[i * 4] = life;
      this.a[i * 4 + 1] = life;
      this.a[i * 4 + 2] = size;
      this.a[i * 4 + 3] = o.grow ?? 0.2;
      this.b[i * 4] = o.alpha ?? 1;
      this.b[i * 4 + 1] = o.gravity ?? 0;
      this.b[i * 4 + 2] = o.drag ?? 1;
      this.b[i * 4 + 3] = o.additive ? 2 : 0;
      this.d[i * 4 + 1] = this.b[i * 4 + 3];
      this.d[i * 4 + 2] = (o.shape ?? 0) + Math.random() * 0.45;
      this.d[i * 4 + 3] = o.stretch ?? 0;
    }
  }

  update(dt: number): void {
    const { p, v, a, b, d, c } = this;
    let i = 0;
    while (i < this.n) {
      a[i * 4] -= dt;
      if (a[i * 4] <= 0) {
        this.move(--this.n, i);
        continue;
      }
      const f = 1 - a[i * 4] / a[i * 4 + 1];
      const drag = Math.exp(-b[i * 4 + 2] * dt);
      v[i * 3] *= drag;
      v[i * 3 + 1] = v[i * 3 + 1] * drag - b[i * 4 + 1] * dt;
      v[i * 3 + 2] *= drag;
      p[i * 3] += v[i * 3] * dt;
      p[i * 3 + 1] += v[i * 3 + 1] * dt;
      p[i * 3 + 2] += v[i * 3 + 2] * dt;
      if (p[i * 3 + 1] < 0.03 && b[i * 4 + 1] > 0) {
        p[i * 3 + 1] = 0.03;
        v[i * 3 + 1] *= -0.35;
        v[i * 3] *= 0.6;
        v[i * 3 + 2] *= 0.6;
      }
      d[i * 4 + 1] = b[i * 4 + 3] + f * 0.99;
      d[i * 4] = a[i * 4 + 2] * (1 + (a[i * 4 + 3] - 1) * f);
      c[i * 4 + 3] = b[i * 4] * Math.min(1, (1 - f) * 2.2) * Math.min(1, f * 12 + 0.3);
      i++;
    }
    this.geo.instanceCount = this.n;
    this.mesh.visible = this.n > 0;
    if (this.n) {
      for (const at of this.attrs) {
        at.clearUpdateRanges();
        at.addUpdateRange(0, this.n * at.itemSize);
        at.needsUpdate = true;
      }
    }
  }

  private move(from: number, to: number): void {
    if (from === to) return;
    for (let k = 0; k < 3; k++) {
      this.p[to * 3 + k] = this.p[from * 3 + k];
      this.v[to * 3 + k] = this.v[from * 3 + k];
    }
    for (let k = 0; k < 4; k++) {
      this.d[to * 4 + k] = this.d[from * 4 + k];
      this.c[to * 4 + k] = this.c[from * 4 + k];
      this.a[to * 4 + k] = this.a[from * 4 + k];
      this.b[to * 4 + k] = this.b[from * 4 + k];
    }
  }

  clear(): void {
    this.n = 0;
  }
  get count(): number {
    return this.n;
  }
}

const rnd = (r: [number, number]): number => r[0] + Math.random() * (r[1] - r[0]);

/** Drifting ash, spores and spray: positions are computed on the GPU and wrap around the camera. */
export class Ambient {
  readonly points: THREE.Points;
  private readonly mat: THREE.ShaderMaterial;

  constructor() {
    const n = 700;
    const pos = new Float32Array(n * 3);
    const seed = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = Math.random();
      pos[i * 3 + 1] = Math.random();
      pos[i * 3 + 2] = Math.random();
      seed[i] = Math.random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    this.mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 }, uCenter: { value: new THREE.Vector3() }, uColor: { value: new THREE.Color() }, uMode: { value: 0 },
        uSize: { value: 1 }, uFall: { value: new THREE.Vector3(0.5, -0.5, 0.2) }, uPower: { value: 1 },
      },
      vertexShader: /* glsl */ `
        attribute float seed; uniform float uTime; uniform vec3 uCenter; uniform float uSize; uniform vec3 uFall; uniform float uMode; varying float vA;
        void main(){
          vec3 box = vec3(38.0, 11.0, 38.0);
          vec3 p = position * box + uFall * uTime * (0.6 + seed * 0.8);
          p.x += sin(uTime * (0.5 + seed) + seed * 40.0) * 0.6; p.z += cos(uTime * (0.4 + seed) + seed * 70.0) * 0.6;
          p.y += uMode * sin(uTime * (0.6 + seed) + seed * 20.0) * 0.5;
          vec3 origin = vec3(uCenter.x - box.x * 0.5, 0.0, uCenter.z - box.z * 0.5);
          p = origin + mod(p - origin, box);
          vec4 mv = viewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = uSize * (0.5 + seed) * 420.0 / -mv.z;
          float blink = mix(1.0, smoothstep(-0.2, 0.9, sin(uTime * (0.8 + seed * 1.7) + seed * 50.0)), uMode);
          vA = blink * smoothstep(0.0, 1.0, p.y) * smoothstep(11.0, 9.0, p.y);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor; uniform float uPower; varying float vA;
        void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float a = smoothstep(1.0, 0.2, r) * vA; if (a < 0.01) discard; gl_FragColor = vec4(uColor * uPower, a * 0.75); }`,
      transparent: true, depthWrite: false,
    });
    this.points = new THREE.Points(g, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 19;
  }

  configure(kind: string, color: number, count: number): void {
    const u = this.mat.uniforms;
    u.uColor.value.set(color);
    this.points.geometry.setDrawRange(0, count);
    const set = (mode: number, size: number, fall: [number, number, number], power: number): void => {
      u.uMode.value = mode;
      u.uSize.value = size;
      u.uFall.value.set(...fall);
      u.uPower.value = power;
    };
    if (kind === 'ash') set(0, 0.16, [0.9, -0.55, 0.35], 0.9);
    else if (kind === 'spray') set(0, 0.12, [1.6, 0.2, 0.6], 1);
    else if (kind === 'fireflies') set(1, 0.2, [0.08, 0.02, 0.05], 3.2);
    else if (kind === 'spores') set(1, 0.17, [0.12, 0.14, 0.08], 1.7);
    else if (kind === 'embers') set(0, 0.14, [0.35, 0.7, 0.2], 2.6);
    else set(0, 0.1, [0.12, -0.07, 0.08], 0.8);
  }

  update(time: number, x: number, z: number): void {
    this.mat.uniforms.uTime.value = time;
    this.mat.uniforms.uCenter.value.set(x, 0, z);
  }
}
