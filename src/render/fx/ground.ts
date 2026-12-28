import * as THREE from 'three';

export const GROUND = { arc: 0, circle: 1, line: 2, ring: 3, pool: 4, beam: 5, rune: 6, slash: 7, aim: 8, crack: 9, splat: 10, scorch: 11, print: 12 } as const;
export type GroundKind = keyof typeof GROUND;

const MAX = 280;
const col = new THREE.Color();

/**
 * Flat markings on the ground: attack warnings, shockwaves, pools and sword arcs.
 * Rebuilt every frame and drawn in one call. Sizes are in metres.
 */
export class GroundFx {
  readonly mesh: THREE.Mesh;
  private n = 0;
  private readonly a = new Float32Array(MAX * 4);
  private readonly b = new Float32Array(MAX * 4);
  private readonly c = new Float32Array(MAX * 4);
  private readonly d = new Float32Array(MAX * 2);
  private readonly attrs: THREE.InstancedBufferAttribute[];
  private readonly geo: THREE.InstancedBufferGeometry;
  readonly material: THREE.ShaderMaterial;

  /** Keeps markings inside a round room, so rings do not run over its walls. */
  clip(room: { x: number; z: number; r: number } | null): void {
    this.material.uniforms.uRoom.value.set(room?.x ?? 0, room?.z ?? 0, room?.r ?? 1e6);
  }

  constructor() {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3));
    g.setIndex([0, 2, 1, 0, 3, 2]);
    const mk = (arr: Float32Array, n: number): THREE.InstancedBufferAttribute => new THREE.InstancedBufferAttribute(arr, n).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute;
    this.attrs = [mk(this.a, 4), mk(this.b, 4), mk(this.c, 4), mk(this.d, 2)];
    ['iA', 'iB', 'iC', 'iD'].forEach((name, i) => g.setAttribute(name, this.attrs[i]));
    this.geo = g;
    this.material = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uRoom: { value: new THREE.Vector3(0, 0, 1e6) } },
      vertexShader: /* glsl */ `
        attribute vec4 iA; attribute vec4 iB; attribute vec4 iC; attribute vec2 iD;
        varying vec2 vP; varying vec4 vB; varying vec4 vC; varying float vDir; varying vec2 vW;
        void main(){
          vec2 p = position.xz * iA.z; vP = p; vB = iB; vC = iC; vDir = iD.y;
          float s = sin(iA.w), c = cos(iA.w);
          vec3 w = vec3(iA.x + p.x * c + p.y * s, iD.x, iA.y - p.x * s + p.y * c);
          vW = w.xz;
          gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime; uniform vec3 uRoom; varying vec2 vP; varying vec4 vB; varying vec4 vC; varying float vDir; varying vec2 vW;
        float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
          return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
        // Shared look of a warning: faint area, brighter filled part, crisp border, stripes when it cannot be blocked.
        float warn(float edge, float fill, float w){
          float inside = smoothstep(0.0, w, -edge);
          float border = smoothstep(0.075 + w, 0.055, abs(edge + 0.06));
          float front = smoothstep(0.16, 0.0, abs(fill)) * step(fill, 0.0);
          float stripes = vDir > 0.5 ? 0.7 + 0.6 * step(0.5, fract((vW.x + vW.y) * 1.3)) : 1.0;
          return clamp(inside * (0.13 + 0.27 * step(fill, 0.0)) * stripes + border * 0.95 * inside + front * inside * 0.5, 0.0, 1.0);
        }
        void main(){
          if (distance(vW, uRoom.xy) > uRoom.z) discard;
          float k = vB.x + 0.5; float A = vB.y; float B = vB.z; float t = vB.w;
          float r = length(vP); float w = fwidth(r) * 1.4 + 0.004; float a = 0.0; vec3 col = vC.rgb;
          if (k < 1.0) {
            float ang = abs(atan(vP.x, vP.y));
            float edge = max(r - A, (ang - B) * min(r, 1.0 * r + 0.001));
            a = warn(edge, r - A * t, w);
          } else if (k < 2.0) a = warn(r - A, r - A * t, w);
          else if (k < 3.0) {
            vec2 q = abs(vP) - vec2(B, A); float edge = max(q.x, q.y);
            a = warn(edge, vP.y - (-A + 2.0 * A * t), w);
          } else if (k < 4.0) {
            float d = abs(r - A) / B; a = pow(max(0.0, 1.0 - d), 1.4) * (r < A ? 1.0 : 0.8) * (0.75 + 0.25 * vnoise(vW * 3.0));
            a += 0.18 * smoothstep(A, A - 3.0 * B, r) * smoothstep(A - 6.0 * B, A, r);
          } else if (k < 5.0) {
            float n = vnoise(vW * 1.6 + uTime * 0.5) * 0.6 + vnoise(vW * 4.2 - uTime * 0.8) * 0.4;
            float e = r - A * (0.86 + 0.14 * vnoise(vec2(atan(vP.x, vP.y) * 2.0, 3.0)));
            a = smoothstep(0.0, -0.3, e) * (0.4 + 0.5 * n) + smoothstep(0.1, 0.0, abs(e + 0.08)) * 0.6;
            col *= 0.55 + 1.1 * smoothstep(0.45, 0.8, n);
          } else if (k < 6.0) {
            float s = abs(vP.x) / B; float along = step(0.0, vP.y) * smoothstep(A, A - 1.0, vP.y);
            a = (pow(max(0.0, 1.0 - s), 1.2) * 0.8 + smoothstep(0.35, 0.0, s)) * along * t;
            col *= 1.0 + 1.6 * smoothstep(0.4, 0.0, s);
          } else if (k < 7.0) {
            float ang = atan(vP.x, vP.y);
            float ring1 = smoothstep(0.05, 0.02, abs(r - A)); float ring2 = smoothstep(0.035, 0.012, abs(r - A * 0.8));
            float ticks = smoothstep(0.7, 0.9, cos((ang + uTime * 0.35) * 12.0)) * step(A * 0.8, r) * step(r, A);
            float star = smoothstep(0.03, 0.01, abs(r * cos(mod(ang - uTime * 0.2, 1.0472) - 0.5236) - A * 0.62)) * step(r, A * 0.8);
            a = max(max(ring1, ring2), max(ticks * 0.7, star * 0.8)) + 0.08 * step(r, A);
          } else if (k < 8.0) {
            // Crescent that sweeps with the blade. B = half angle, vDir = direction, t = 0..1.
            float ang = atan(vP.x, vP.y) * vDir;
            float head = -B + 2.0 * B * min(1.0, t * 2.2);
            float tail = -B + 2.0 * B * max(0.0, t * 1.6 - 0.6) * 1.0;
            float body = smoothstep(tail - 0.05, head, ang) * step(ang, head);
            float rim = smoothstep(A * 0.42, A * 0.97, r) * smoothstep(A, A * 0.965, r);
            // Streaks follow the blade and tear apart as the swing fades.
            float streak = vnoise(vec2(r / A * 26.0, ang * 1.6 - t * 2.0)); float torn = vnoise(vec2(r / A * 11.0 + 7.0, ang * 4.0 + t * 3.0));
            a = body * pow(rim, 1.35) * (0.45 + 0.75 * streak) * smoothstep(t * 1.05 - 0.3, t * 1.05 + 0.12, torn + 0.18);
            a += body * smoothstep(A * 0.93, A * 0.985, r) * smoothstep(A, A * 0.985, r) * 0.8;
            col *= 0.9 + 1.9 * smoothstep(A * 0.82, A, r) + 0.5 * streak;
          } else if (k < 9.0) {
            float ang = abs(atan(vP.x, vP.y));
            a = smoothstep(0.045, 0.015, abs(r - A)) * smoothstep(B, B * 0.55, ang) * 0.9;
            a += smoothstep(0.05, 0.0, abs(vP.x) + max(0.0, vP.y - A - 0.2) - 0.08 * smoothstep(A + 0.28, A, vP.y)) * step(A, vP.y) * step(vP.y, A + 0.26);
          } else if (k > 12.0) {
            vec2 q = vP / A; q.y -= 0.12; float sole = length(q * vec2(2.5, 1.35)); float heel = length((q - vec2(0.0, -0.62)) * vec2(3.0, 2.6));
            a = max(smoothstep(0.95, 0.6, sole), smoothstep(0.95, 0.6, heel));
          } else if (k > 11.0) {
            float n = vnoise(vW * 4.0) * 0.6 + vnoise(vW * 11.0) * 0.4; float e = r / A + (n - 0.5) * 0.75;
            a = smoothstep(1.0, 0.35, e) * (0.75 + 0.35 * n);
            // The rim keeps glowing for a moment.
            float hot = smoothstep(0.2, 0.0, abs(e - 0.72)) * smoothstep(0.4, 0.0, t); col += vec3(2.6, 0.75, 0.12) * hot * n; a = max(a, hot);
          } else if (k > 10.0) {
            float ang = atan(vP.x, vP.y); float n = vnoise(vec2(ang * 2.2 + vB.z * 9.0, vB.z * 17.0)); float e = r - A * (0.28 + 0.62 * n * n);
            a = smoothstep(0.03, -0.05, e);
            vec2 c = floor(vP / A * 5.0 + vB.z * 13.0); vec2 f2 = fract(vP / A * 5.0 + vB.z * 13.0) - 0.5; float dr = h21(c + 3.0);
            a = max(a, smoothstep(0.3 * dr, 0.3 * dr - 0.12, length(f2)) * step(0.55, dr) * smoothstep(A, A * 0.6, r));
            col *= 0.75 + 0.5 * vnoise(vW * 7.0);
          } else {
            float ang = atan(vP.x, vP.y);
            float n = vnoise(vec2(ang * 3.0, 1.0)) * 0.6 + 0.4;
            float ray = smoothstep(0.16, 0.0, abs(fract(ang * 1.4 + vnoise(vec2(r * 2.0, 5.0)) * 0.3) - 0.5) * r);
            a = ray * smoothstep(A * n, 0.0, r) * 0.9 + smoothstep(A * 0.45, 0.0, r) * 0.35;
          }
          a *= vC.a; if (a < 0.004) discard;
          gl_FragColor = vec4(col, min(a, 1.0));
        }`,
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(g, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
  }

  begin(time: number): void {
    this.n = 0;
    this.material.uniforms.uTime.value = time;
  }

  draw(kind: GroundKind, x: number, z: number, angle: number, a: number, b: number, t: number, color: number, alpha: number, o: { power?: number; y?: number; dir?: number } = {}): void {
    if (this.n >= MAX) return;
    const i = this.n++;
    const extent = kind === 'ring' ? a + b : kind === 'line' ? Math.max(a, b) : kind === 'aim' ? a + 0.4 : a;
    this.a.set([x, z, extent + 0.25, angle], i * 4);
    this.b.set([GROUND[kind], a, b, t], i * 4);
    col.set(color).multiplyScalar(o.power ?? 1);
    this.c.set([col.r, col.g, col.b, alpha], i * 4);
    this.d.set([o.y ?? 0.045 + i * 0.0006, o.dir ?? 0], i * 2);
  }

  end(): void {
    this.geo.instanceCount = this.n;
    this.mesh.visible = this.n > 0;
    if (!this.n) return;
    for (const at of this.attrs) {
      at.clearUpdateRanges();
      at.addUpdateRange(0, this.n * at.itemSize);
      at.needsUpdate = true;
    }
  }
}
