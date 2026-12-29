import * as THREE from 'three';
import { fbm2, hash2, lerp, noise2, smoothstep } from '../core/math';
import type { EdgeKind } from '../data/types';
import { shapeDistance, type Field } from '../sim/field';
import type { LevelStatic } from '../sim/level';
import { sceneryMaterial, shared } from './materials';
import type { Theme } from './themes';

export const WATER_Y = -0.34;
const MARGIN = 34;
// ---------------------------------------------------------------- numbers to tune
/** Height of one rock ledge on a cliff, in metres. */
const LEDGE = 1.25;
/** How strongly cliffs are cut into ledges, 0..1. */
const LEDGE_SHARP = 0.9;
/** How far rock faces bulge in and out, in metres. */
const ROUGH = 0.18;

/** Cuts raised rock into ledges and roughens it. Low ground is left alone, so nothing walkable moves. */
function carve(p: THREE.Vector3): THREE.Vector3 {
  const k = smoothstep(0.15, 1.1, p.y);
  if (k <= 0) return p;
  const { x, y, z } = p;
  const lift = noise2(x * 0.25, z * 0.25, 31) * 0.6;
  const at = (y + lift) / LEDGE;
  const step = (Math.floor(at) + smoothstep(0.3, 0.75, at - Math.floor(at))) * LEDGE - lift;
  return new THREE.Vector3(
    x + noise2(x * 0.9, z * 0.9 + y * 0.6, 32) * ROUGH * k,
    lerp(y, step, LEDGE_SHARP * k) + noise2(x * 1.7, z * 1.7, 34) * 0.12 * k,
    z + noise2(x * 0.9 + y * 0.6, z * 0.9, 33) * ROUGH * k,
  );
}

class Mesher {
  pos: number[] = [];
  col: number[] = [];
  private readonly c = new THREE.Color();

  tri(a: THREE.Vector3Like, b: THREE.Vector3Like, c: THREE.Vector3Like, color: THREE.Color, ka = 1, kb = ka, kc = ka): void {
    this.pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    for (const k of [ka, kb, kc]) {
      this.c.copy(color).multiplyScalar(k);
      this.col.push(this.c.r, this.c.g, this.c.b);
    }
  }

  mesh(material: THREE.Material, cast: boolean): THREE.Mesh | null {
    if (!this.pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('glow', new THREE.Float32BufferAttribute(new Float32Array(this.pos.length / 3), 1));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, material);
    m.castShadow = cast;
    m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    return m;
  }
}

/** Distance field continued past the edge of the grid. */
function far(f: Field, x: number, z: number): number {
  const ox = Math.max(0, -x, x - f.width);
  const oz = Math.max(0, -z, z - f.depth);
  return f.sample(x, z) - Math.hypot(ox, oz);
}

/** Smooth blend weights of the edge kinds around a point. */
function edgeMix(level: LevelStatic, x: number, z: number): Record<EdgeKind, number> {
  const mix: Record<EdgeKind, number> = { sea: 0, cliff: 0, woods: 0, wall: 0, void: 0 };
  let left = 1;
  for (const e of level.def.edges) {
    const wobble = noise2(x * 0.18, z * 0.18, 5) * 2.2;
    const w = smoothstep(2.2, -2.2, shapeDistance(e.shape, x, z) + wobble) * left;
    mix[e.kind] += w;
    left -= w;
    if (left < 0.01) break;
  }
  mix[level.def.edge] += left;
  return mix;
}

export function groundHeight(level: LevelStatic, x: number, z: number): number {
  const d = far(level.base, x, z);
  if (d > 0.4) return noise2(x * 0.4, z * 0.4, 9) * 0.03;
  const mix = edgeMix(level, x, z);
  const o = -d;
  let y = 0;
  if (mix.sea > 0) y += mix.sea * -(smoothstep(-0.4, 2.2, o) * 0.55 + smoothstep(1.5, 11, o) * 2.4);
  if (mix.cliff > 0) {
    const lumps = fbm2(x * 0.22, z * 0.22, 21);
    y += mix.cliff * (smoothstep(-0.1, 1.5, o) * (2.7 + lumps * 1.7) + smoothstep(1.5, 12, o) * (3 + lumps * 2.5));
  }
  if (mix.woods > 0) y += mix.woods * (smoothstep(-0.2, 2.5, o) * 0.55 + smoothstep(2, 14, o) * 1.6 + noise2(x * 0.3, z * 0.3, 4) * 0.25 * smoothstep(0, 2, o));
  return y;
}

export function buildOutdoor(level: LevelStatic, theme: Theme): THREE.Group {
  const group = new THREE.Group();
  const [w, h] = level.def.size;
  const x0 = -MARGIN;
  const z0 = -MARGIN;
  const nx = Math.ceil(w + MARGIN * 2);
  const nz = Math.ceil(h + MARGIN * 2);
  const verts: THREE.Vector3[] = [];
  for (let iz = 0; iz <= nz; iz++) {
    for (let ix = 0; ix <= nx; ix++) {
      const x = x0 + ix + (hash2(ix, iz, 1) - 0.5) * 0.62;
      const z = z0 + iz + (hash2(ix, iz, 2) - 0.5) * 0.62;
      verts.push(new THREE.Vector3(x, groundHeight(level, x, z), z));
    }
  }
  const ground = new Mesher();
  const rock = new Mesher();
  const base = new THREE.Color(theme.ground.base);
  const alt = new THREE.Color(theme.ground.alt);
  const edge = new THREE.Color(theme.ground.edge);
  const low = new THREE.Color(theme.cliff.low);
  const high = new THREE.Color(theme.cliff.high);
  const color = new THREE.Color();
  const n = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  let faces = 0;
  const face = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3): void => {
    faces++;
    const cx = (a.x + b.x + c.x) / 3;
    const cy = (a.y + b.y + c.y) / 3;
    const cz = (a.z + b.z + c.z) / 3;
    const d = far(level.base, cx, cz);
    if (d < -32 || cy < -2.6) return;
    n.crossVectors(ab.subVectors(b, a), ac.subVectors(c, a)).normalize();
    const jitter = 1 + (hash2(faces, 3, 8) - 0.5) * 0.1;
    if (n.y < 0.78 && cy > 0.05) {
      color.copy(low).lerp(high, Math.min(1, cy / 5 + noise2(cx * 0.3, cz * 0.3, 6) * 0.2)).multiplyScalar(jitter * 1.05);
      // Darker and lighter bands of stone, one for each ledge.
      color.multiplyScalar(0.86 + hash2(Math.floor(cy / LEDGE), 5, 17) * 0.3);
      rock.tri(a, b, c, color);
      return;
    }
    const patch = smoothstep(-0.2, 0.45, fbm2(cx * 0.09, cz * 0.09, level.def.seed + 3));
    color.copy(base).lerp(alt, patch);
    if (cy > 0.6) color.lerp(high, smoothstep(0.6, 2.2, cy) * 0.75);
    else color.lerp(edge, smoothstep(1.6, -0.6, d) * 0.7);
    ground.tri(a, b, c, color.multiplyScalar(jitter));
  };
  // Faces outside the walkable ground are split in four and carved; the rest stay as they were.
  const shape = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3): void => {
    const d = far(level.base, (a.x + b.x + c.x) / 3, (a.z + b.z + c.z) / 3);
    if (d > 1 || d < -22) {
      face(carve(a), carve(b), carve(c));
      return;
    }
    const mid = (p: THREE.Vector3, q: THREE.Vector3): THREE.Vector3 => carve(p.clone().add(q).multiplyScalar(0.5));
    const ab2 = mid(a, b);
    const bc = mid(b, c);
    const ca = mid(c, a);
    const [ka, kb, kc] = [carve(a), carve(b), carve(c)];
    face(ka, ab2, ca);
    face(ab2, kb, bc);
    face(ca, bc, kc);
    face(ab2, bc, ca);
  };
  for (let iz = 0; iz < nz; iz++) {
    for (let ix = 0; ix < nx; ix++) {
      const i = iz * (nx + 1) + ix;
      const a = verts[i];
      const b = verts[i + 1];
      const c = verts[i + nx + 2];
      const d = verts[i + nx + 1];
      if ((ix + iz) % 2) {
        shape(a, d, b);
        shape(b, d, c);
      } else {
        shape(a, d, c);
        shape(a, c, b);
      }
    }
  }
  const g = ground.mesh(sceneryMaterial({ pattern: theme.ground.pattern, wet: !!theme.water }), false);
  const r = rock.mesh(sceneryMaterial({ occlude: true, pattern: 'strata' }), true);
  if (g) group.add(g);
  if (r) group.add(r);
  if (theme.water) group.add(buildWater(level, theme));
  return group;
}

// ---------------------------------------------------------------- dungeons

export function buildIndoor(level: LevelStatic, theme: Theme): THREE.Group {
  const group = new THREE.Group();
  const f = level.base;
  const floor = new Mesher();
  const wall = new Mesher();
  const cap = new Mesher();
  const base = new THREE.Color(theme.ground.base);
  const alt = new THREE.Color(theme.ground.alt);
  const faceColor = new THREE.Color(theme.wall.face);
  const topColor = new THREE.Color(theme.wall.top);
  const H = theme.wall.height;
  const color = new THREE.Color();
  const kindCache = new Map<number, EdgeKind>();
  const kindAt = (ix: number, iz: number, x: number, z: number): EdgeKind => {
    const k = iz * 100000 + ix;
    let v = kindCache.get(k);
    if (!v) {
      const mix = edgeMix(level, x, z);
      v = mix.void > 0.5 ? 'void' : 'wall';
      kindCache.set(k, v);
    }
    return v;
  };
  const P = (x: number, y: number, z: number): THREE.Vector3Like => ({ x, y, z });
  const fan = (out: Mesher, poly: [number, number, number][], y: number, tint: THREE.Color, fade: boolean): void => {
    for (let i = 1; i + 1 < poly.length; i++) {
      const k = (d: number): number => (fade ? Math.exp(Math.min(0, d) * 0.85) : 1);
      out.tri(P(poly[0][0], y, poly[0][1]), P(poly[i][0], y, poly[i][1]), P(poly[i + 1][0], y, poly[i + 1][1]), tint, k(poly[0][2]), k(poly[i][2]), k(poly[i + 1][2]));
    }
  };
  for (let iz = 0; iz < f.nz - 1; iz++) {
    for (let ix = 0; ix < f.nx - 1; ix++) {
      const i = iz * f.nx + ix;
      // Corners in an order that faces up.
      const x = ix * f.res;
      const z = iz * f.res;
      const s = f.res;
      const cs: [number, number, number][] = [
        [x, z, f.data[i]],
        [x, z + s, f.data[i + f.nx]],
        [x + s, z + s, f.data[i + f.nx + 1]],
        [x + s, z, f.data[i + 1]],
      ];
      const best = Math.max(cs[0][2], cs[1][2], cs[2][2], cs[3][2]);
      if (best < -3.2) continue;
      const open: [number, number, number][] = [];
      const solid: [number, number, number][] = [];
      const cuts: [number, number][] = [];
      for (let k = 0; k < 4; k++) {
        const a = cs[k];
        const b = cs[(k + 1) % 4];
        (a[2] > 0 ? open : solid).push(a);
        if (a[2] > 0 !== b[2] > 0) {
          const t = a[2] / (a[2] - b[2]);
          const cut: [number, number, number] = [lerp(a[0], b[0], t), lerp(a[1], b[1], t), 0];
          open.push(cut);
          solid.push(cut);
          cuts.push([cut[0], cut[1]]);
        }
      }
      const kind = best < 0.6 ? kindAt(ix, iz, x, z) : 'wall';
      if (open.length > 2) {
        color.copy(base).lerp(alt, smoothstep(-0.3, 0.5, fbm2(x * 0.14, z * 0.14, level.def.seed)));
        color.multiplyScalar(1 + (hash2(ix, iz, 5) - 0.5) * 0.06);
        // Darken the floor against the walls.
        const near = cs.reduce((m, c) => Math.min(m, c[2]), 99);
        color.multiplyScalar(kind === 'void' ? 1 : 0.62 + 0.38 * smoothstep(-0.2, 1.6, near));
        fan(floor, open, 0, color, false);
      }
      if (solid.length > 2 && kind === 'wall') fan(cap, solid, H, topColor, true);
      for (let k = 0; k + 1 < cuts.length; k += 2) {
        let [a, b] = [cuts[k], cuts[k + 1]];
        // Wind the quad so that it faces the open side.
        const mx = (a[0] + b[0]) / 2;
        const mz = (a[1] + b[1]) / 2;
        const nx = -(b[1] - a[1]);
        const nz = b[0] - a[0];
        const l = Math.hypot(nx, nz) || 1;
        if (f.sample(mx + (nx / l) * 0.2, mz + (nz / l) * 0.2) < f.sample(mx - (nx / l) * 0.2, mz - (nz / l) * 0.2)) [a, b] = [b, a];
        color.copy(faceColor).multiplyScalar(1 + (hash2(ix, iz, 6) - 0.5) * 0.08);
        const top = kind === 'wall' ? H : 0;
        const bottom = kind === 'wall' ? 0 : -3.4;
        const mid = kind === 'wall' ? H * 0.42 : -0.5;
        const k0 = kind === 'wall' ? 0.5 : 0.05;
        const k1 = kind === 'wall' ? 0.92 : 0.7;
        const k2 = kind === 'wall' ? 1.1 : 1;
        const quad = (y0: number, y1: number, ka: number, kb: number): void => {
          wall.tri(P(a[0], y0, a[1]), P(b[0], y0, b[1]), P(b[0], y1, b[1]), color, ka, ka, kb);
          wall.tri(P(a[0], y0, a[1]), P(b[0], y1, b[1]), P(a[0], y1, a[1]), color, ka, kb, kb);
        };
        quad(bottom, mid, k0, k1);
        quad(mid, top, k1, k2);
      }
    }
  }
  const add = (m: THREE.Mesh | null): void => {
    if (m) group.add(m);
  };
  add(floor.mesh(sceneryMaterial({ pattern: theme.ground.pattern }), false));
  add(wall.mesh(sceneryMaterial({ occlude: true, pattern: theme.wall.pattern, wall: true, side: THREE.DoubleSide }), true));
  add(cap.mesh(sceneryMaterial({ occlude: true, pattern: theme.wall.pattern === 'planks' ? 'planks' : theme.wall.pattern === 'soil' ? 'soil' : 'stone' }), true));
  if (theme.water) add(buildWater(level, theme));
  return group;
}

// ---------------------------------------------------------------- water

export function fieldTexture(f: Field): THREE.DataTexture {
  const half = new Uint16Array(f.data.length);
  for (let i = 0; i < half.length; i++) half[i] = THREE.DataUtils.toHalfFloat(f.data[i]);
  const t = new THREE.DataTexture(half, f.nx, f.nz, THREE.RedFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

function buildWater(level: LevelStatic, theme: Theme): THREE.Mesh {
  const [w, h] = level.def.size;
  const c = (hex: number): THREE.Color => new THREE.Color(hex);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: shared.uTime, field: { value: fieldTexture(level.base) }, size: { value: new THREE.Vector2(w, h) },
      deep: { value: c(theme.water!.deep) }, shallow: { value: c(theme.water!.shallow) }, foam: { value: c(theme.water!.foam) },
      fogColor: { value: c(theme.fog[0]) }, fogRange: { value: new THREE.Vector2(theme.fog[1], theme.fog[2]) },
      light: { value: Math.min(1.25, 0.35 + theme.sun.intensity * 0.32) },
      sun: { value: new THREE.Vector3(...theme.sun.dir).normalize() }, sunColor: { value: c(theme.sun.color) },
    },
    vertexShader: /* glsl */ `varying vec3 vP; varying float vD; void main(){ vec4 p = modelMatrix * vec4(position, 1.0); vP = p.xyz; vec4 v = viewMatrix * p; vD = -v.z; gl_Position = projectionMatrix * v; }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform sampler2D field; uniform vec2 size; uniform vec3 deep; uniform vec3 shallow; uniform vec3 foam;
      uniform vec3 fogColor; uniform vec2 fogRange; uniform float light; uniform vec3 sun; uniform vec3 sunColor; varying vec3 vP; varying float vD;
      float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
        return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
      float wave(vec2 p){ return vnoise(p * 0.55 + vec2(uTime * 0.22, uTime * 0.13)) * 0.6 + vnoise(p * 1.3 - vec2(uTime * 0.31, -uTime * 0.2)) * 0.4; }
      void main(){
        vec2 p = vP.xz;
        vec2 q = clamp(p, vec2(0.0), size);
        float s = -texture2D(field, q / size).r + length(p - q);
        float n = vnoise(p * 0.8 + uTime * 0.15);
        vec3 col = mix(shallow, deep, smoothstep(0.6, 9.0, s + n * 1.5));
        // Soft swell: the slope of the wave height, with a little bending so that it never looks like a grid.
        vec2 c0 = p + (vec2(vnoise(p * 0.45), vnoise(p * 0.45 + 31.7)) - 0.5) * 1.6;
        float hx = wave(c0 + vec2(0.45, 0.0)) - wave(c0 - vec2(0.45, 0.0));
        float hz = wave(c0 + vec2(0.0, 0.45)) - wave(c0 - vec2(0.0, 0.45));
        vec3 nrm = normalize(vec3(-hx * 1.4, 1.0, -hz * 1.4));
        vec3 view = normalize(cameraPosition - vP);
        col *= 0.82 + 0.45 * clamp(dot(nrm, sun), 0.0, 1.0);
        col += sunColor * pow(clamp(dot(reflect(-sun, nrm), view), 0.0, 1.0), 90.0) * 0.34 * light;
        col += shallow * pow(1.0 - clamp(dot(nrm, view), 0.0, 1.0), 3.0) * 0.5;
        // Light caught in the shallows, and small sharp glints further out.
        vec2 cw = p * 0.9 + vec2(vnoise(p * 0.7 + uTime * 0.25), vnoise(p * 0.7 + 17.0 - uTime * 0.2)) * 1.5;
        float net = 1.0 - abs(vnoise(cw + uTime * 0.12) - vnoise(cw * 1.3 + 8.0 - uTime * 0.15)) * 2.0;
        col += mix(shallow, foam, 0.5) * pow(clamp(net, 0.0, 1.0), 9.0) * smoothstep(5.5, 0.8, s) * 0.3;
        float tw = vnoise(p * 7.0 + uTime * 0.9) * vnoise(p * 9.0 - uTime * 1.1); col += sunColor * smoothstep(0.62, 0.8, tw) * 0.8 * light * smoothstep(1.0, 4.0, s);
        // Foam: a steady line on the shore and bands that roll in.
        float band = fract(s * 0.26 + uTime * 0.13 + n * 0.35);
        float roll = smoothstep(0.86, 0.97, band) * smoothstep(1.0, 0.985, band) * smoothstep(6.5, 1.5, s) * smoothstep(0.32, 0.6, vnoise(p * 1.6 + uTime * 0.2));
        float line = smoothstep(1.5 + 0.35 * sin(uTime * 0.8 + n * 6.0), 1.0, s + n * 0.5);
        float lace = 0.45 + 0.75 * smoothstep(0.3, 0.6, vnoise(p * 3.4 + n * 2.0 + uTime * 0.1) * 0.6 + vnoise(p * 8.0 - uTime * 0.16) * 0.4);
        float f = clamp(max(roll * 0.85, line * 0.9) * lace, 0.0, 1.0);
        col = mix(col, foam, f) * light;
        float a = mix(0.72, 0.97, smoothstep(0.8, 5.0, s));
        float fog = smoothstep(fogRange.x, fogRange.y, vD);
        gl_FragColor = vec4(mix(col, fogColor, fog), max(a, f));
      }`,
    transparent: true,
    depthWrite: false,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w + 400, h + 400).rotateX(-Math.PI / 2), mat);
  m.position.set(w / 2, WATER_Y, h / 2);
  m.renderOrder = -1;
  m.updateMatrix();
  m.matrixAutoUpdate = false;
  return m;
}
