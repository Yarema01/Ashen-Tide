import * as THREE from 'three';
import { tr } from '../../i18n';

const CELL = 64;
const COLS = 16;
/** Every sign that can be drawn: plain Latin and the Ukrainian capitals. */
const CHARS = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('') + 'АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯ’▼';
const COUNT = CHARS.length;
const GLYPH = new Map([...CHARS].map((c, i) => [c, i]));
const MAX_GLYPHS = 420;
const MAX_BARS = 48;

interface Label {
  text: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  t: number;
  life: number;
  size: number;
  color: THREE.Color;
  pop: number;
}

/** Damage numbers and short words, drawn from one glyph atlas in a single call. */
export class Labels {
  readonly mesh: THREE.Mesh;
  private readonly list: Label[] = [];
  private pins: Label[] = [];
  /** Whether damage numbers are drawn. */
  on = true;
  private readonly advance: number[] = [];
  private readonly a = new Float32Array(MAX_GLYPHS * 4);
  private readonly b = new Float32Array(MAX_GLYPHS * 4);
  private readonly c = new Float32Array(MAX_GLYPHS * 4);
  private readonly attrs: THREE.InstancedBufferAttribute[];
  private readonly geo = new THREE.InstancedBufferGeometry();

  constructor() {
    const canvas = document.createElement('canvas');
    canvas.width = CELL * COLS;
    canvas.height = CELL * Math.ceil(COUNT / COLS);
    const g = canvas.getContext('2d')!;
    g.font = `700 ${CELL * 0.66}px Georgia, "Times New Roman", serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    for (let i = 0; i < COUNT; i++) {
      const ch = CHARS[i];
      const x = (i % COLS) * CELL + CELL / 2;
      const y = Math.floor(i / COLS) * CELL + CELL / 2;
      g.strokeStyle = '#000';
      g.lineWidth = CELL * 0.13;
      g.strokeText(ch, x, y);
      g.fillStyle = '#fff';
      g.fillText(ch, x, y);
      this.advance.push(g.measureText(ch).width / CELL + 0.02);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.NoColorSpace;
    tex.anisotropy = 4;
    this.geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
    this.geo.setIndex([0, 1, 2, 0, 2, 3]);
    const mk = (arr: Float32Array): THREE.InstancedBufferAttribute => new THREE.InstancedBufferAttribute(arr, 4).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute;
    this.attrs = [mk(this.a), mk(this.b), mk(this.c)];
    ['iA', 'iB', 'iC'].forEach((n, i) => this.geo.setAttribute(n, this.attrs[i]));
    this.mesh = new THREE.Mesh(
      this.geo,
      new THREE.ShaderMaterial({
        uniforms: { tex: { value: tex } },
        vertexShader: /* glsl */ `
          attribute vec4 iA; attribute vec4 iB; attribute vec4 iC; varying vec2 vUv; varying vec4 vC;
          void main(){
            vec4 mv = viewMatrix * vec4(iA.xyz, 1.0);
            mv.xy += vec2(iB.x + position.x * iA.w, iB.y + position.y * iA.w);
            float row = floor(iB.z / ${COLS}.0); float cl = iB.z - row * ${COLS}.0;
            vUv = vec2((cl + position.x + 0.5) / ${COLS}.0, 1.0 - (row + 0.5 - position.y) / ${Math.ceil(COUNT / COLS)}.0);
            vC = iC; gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: `uniform sampler2D tex; varying vec2 vUv; varying vec4 vC; void main(){ vec4 t = texture2D(tex, vUv); if (t.a < 0.02) discard; gl_FragColor = vec4(vC.rgb * t.r, t.a * vC.a); }`,
        transparent: true, depthTest: false, depthWrite: false,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 40;
  }

  add(text: string, x: number, y: number, z: number, o: { color?: number; size?: number; life?: number; rise?: number; drift?: number; power?: number } = {}): void {
    if (this.list.length > 60) this.list.shift();
    this.list.push({
      text: tr(text), x, y, z, vx: (Math.random() - 0.5) * (o.drift ?? 1.4), vy: o.rise ?? 2.4, t: 0, life: o.life ?? 0.8, size: o.size ?? 0.5,
      color: new THREE.Color(o.color ?? 0xffffff).multiplyScalar(o.power ?? 1), pop: 1,
    });
  }

  /** A sign that stays for one frame. Drawn even when damage numbers are off. */
  pin(text: string, x: number, y: number, z: number, color: number, size: number): void {
    this.pins.push({ text, x, y, z, vx: 0, vy: 0, t: 0.2, life: 1, size, color: new THREE.Color(color).multiplyScalar(1.5), pop: 1 });
  }

  clear(): void {
    this.list.length = 0;
  }

  update(dt: number): void {
    let n = 0;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const l = this.list[i];
      l.t += dt;
      if (l.t >= l.life) this.list.splice(i, 1);
    }
    for (const l of this.on ? [...this.pins, ...this.list] : this.pins) {
      const f = l.t / l.life;
      const rise = l.vy * (l.t - (l.t * l.t) / (2 * l.life)) * 0.8;
      const pop = 1 + 0.7 * Math.max(0, 1 - l.t / 0.12);
      const size = l.size * pop;
      const alpha = Math.min(1, (1 - f) * 3);
      let width = 0;
      for (const ch of l.text) width += this.advance[GLYPH.get(ch) ?? 0] ?? 0.4;
      let x = (-width / 2) * size + l.vx * l.t;
      for (const ch of l.text) {
        const g = GLYPH.get(ch) ?? 0;
        const adv = (this.advance[g] ?? 0.4) * size;
        if (n < MAX_GLYPHS && g > 0) {
          this.a.set([l.x, l.y, l.z, size], n * 4);
          this.b.set([x + adv / 2, rise, g, 0], n * 4);
          this.c.set([l.color.r, l.color.g, l.color.b, alpha], n * 4);
          n++;
        }
        x += adv;
      }
    }
    this.pins = [];
    this.geo.instanceCount = n;
    this.mesh.visible = n > 0;
    if (n) flush(this.attrs, n);
  }
}

/** Small health bars over enemies. */
export class Bars {
  readonly mesh: THREE.Mesh;
  private n = 0;
  private readonly a = new Float32Array(MAX_BARS * 4);
  private readonly b = new Float32Array(MAX_BARS * 4);
  private readonly attrs: THREE.InstancedBufferAttribute[];
  private readonly geo = new THREE.InstancedBufferGeometry();

  constructor() {
    this.geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
    this.geo.setIndex([0, 1, 2, 0, 2, 3]);
    const mk = (arr: Float32Array): THREE.InstancedBufferAttribute => new THREE.InstancedBufferAttribute(arr, 4).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute;
    this.attrs = [mk(this.a), mk(this.b)];
    ['iA', 'iB'].forEach((n, i) => this.geo.setAttribute(n, this.attrs[i]));
    this.mesh = new THREE.Mesh(
      this.geo,
      new THREE.ShaderMaterial({
        vertexShader: /* glsl */ `attribute vec4 iA; attribute vec4 iB; varying vec2 vUv; varying vec4 vB; varying float vW;
          void main(){ vec4 mv = viewMatrix * vec4(iA.xyz, 1.0); vUv = position.xy + 0.5; vB = iB; vW = iA.w; mv.xy += position.xy * vec2(iA.w, 0.17); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: /* glsl */ `varying vec2 vUv; varying vec4 vB; varying float vW;
          void main(){
            float bx = 0.022 / vW; vec2 q = vec2((vUv.x - bx) / (1.0 - 2.0 * bx), (vUv.y - 0.14) / 0.72);
            vec3 c = vec3(0.02, 0.025, 0.03); float a = 0.8;
            if (q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0) {
              c = vec3(0.09, 0.04, 0.04);
              if (q.x < vB.y) c = vec3(0.95, 0.75, 0.45);
              if (q.x < vB.x) c = mix(vec3(0.55, 0.06, 0.05), vec3(0.85, 0.16, 0.1), q.y);
              if (vB.z > 0.0 && q.y > 0.6 && q.x < vB.z) c = vec3(0.55, 0.75, 0.95);
            }
            gl_FragColor = vec4(c, a * vB.w);
          }`,
        transparent: true, depthTest: false, depthWrite: false,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 38;
  }

  begin(): void {
    this.n = 0;
  }

  draw(x: number, y: number, z: number, width: number, hp: number, ghost: number, shield: number, alpha: number): void {
    if (this.n >= MAX_BARS) return;
    this.a.set([x, y, z, width], this.n * 4);
    this.b.set([hp, ghost, shield, alpha], this.n * 4);
    this.n++;
  }

  end(): void {
    this.geo.instanceCount = this.n;
    this.mesh.visible = this.n > 0;
    if (this.n) flush(this.attrs, this.n);
  }
}

function flush(attrs: THREE.InstancedBufferAttribute[], n: number): void {
  for (const at of attrs) {
    at.clearUpdateRanges();
    at.addUpdateRange(0, n * at.itemSize);
    at.needsUpdate = true;
  }
}
