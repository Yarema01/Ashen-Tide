import * as THREE from 'three';

const SAMPLES = 40;
const SUB = 3;

/** Ribbon left behind by a blade. */
export class Trail {
  readonly mesh: THREE.Mesh;
  private readonly pts: { b: THREE.Vector3; t: THREE.Vector3; age: number }[] = [];
  private readonly pos: Float32Array;
  private readonly alpha: Float32Array;
  private readonly geo = new THREE.BufferGeometry();
  readonly color = new THREE.Color(1, 1, 1);
  life = 0.16;

  constructor() {
    const n = SAMPLES * SUB * 2;
    this.pos = new Float32Array(n * 3);
    this.alpha = new Float32Array(n * 2);
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('fade', new THREE.BufferAttribute(this.alpha, 2).setUsage(THREE.DynamicDrawUsage));
    const idx: number[] = [];
    for (let i = 0; i < n / 2 - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    this.geo.setIndex(idx);
    this.mesh = new THREE.Mesh(
      this.geo,
      new THREE.ShaderMaterial({
        uniforms: { uColor: { value: this.color } },
        vertexShader: `attribute vec2 fade; varying vec2 vF; void main(){ vF = fade; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `uniform vec3 uColor; varying vec2 vF; void main(){ float e = clamp(vF.y, 0.0, 1.0); float t = clamp(vF.x, 0.0, 1.0); float a = t * t * (0.05 + 0.95 * pow(e, 3.0)); gl_FragColor = vec4(uColor * (0.45 + 0.8 * smoothstep(0.8, 1.0, e)), a * 0.85); }`,
        transparent: true, depthWrite: false, side: THREE.DoubleSide,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 12;
  }

  add(b: THREE.Vector3, t: THREE.Vector3): void {
    if (this.pts.length >= SAMPLES) this.pts.shift();
    this.pts.push({ b: b.clone(), t: t.clone(), age: 0 });
  }

  /** Ends the current ribbon so the next swing does not connect to it. */
  cut(): void {
    if (this.pts.length) for (const p of this.pts) p.age += this.life * 0.15;
  }

  get idle(): boolean {
    return this.pts.length === 0;
  }

  dispose(): void {
    this.geo.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }

  clear(): void {
    this.pts.length = 0;
    this.mesh.visible = false;
  }

  update(dt: number): void {
    for (const p of this.pts) p.age += dt;
    while (this.pts.length && this.pts[0].age > this.life) this.pts.shift();
    const n = this.pts.length;
    this.mesh.visible = n > 1;
    if (n < 2) return;
    let v = 0;
    const put = (b: number[], t: number[], f: number): void => {
      this.pos.set(b, v * 3);
      this.pos.set(t, v * 3 + 3);
      this.alpha.set([f, 0, f, 1], v * 2);
      v += 2;
    };
    for (let i = 0; i < n - 1; i++) {
      const p0 = this.pts[Math.max(0, i - 1)];
      const p1 = this.pts[i];
      const p2 = this.pts[i + 1];
      const p3 = this.pts[Math.min(n - 1, i + 2)];
      for (let k = 0; k < SUB; k++) {
        const u = k / SUB;
        const f = 1 - (p1.age + (p2.age - p1.age) * u) / this.life;
        put(curve(p0.b, p1.b, p2.b, p3.b, u), curve(p0.t, p1.t, p2.t, p3.t, u), Math.max(0, f));
      }
    }
    const last = this.pts[n - 1];
    put(last.b.toArray(), last.t.toArray(), Math.max(0, 1 - last.age / this.life));
    this.geo.setDrawRange(0, (v / 2 - 1) * 6);
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.fade.needsUpdate = true;
  }
}

function curve(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, t: number): number[] {
  const f = (p0: number, p1: number, p2: number, p3: number): number =>
    0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
  return [f(a.x, b.x, c.x, d.x), f(a.y, b.y, c.y, d.y), f(a.z, b.z, c.z, d.z)];
}
