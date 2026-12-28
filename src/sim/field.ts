import type { Shape } from '../data/types';
import { clamp, fbm2 } from '../core/math';

/** Signed distance to a shape: negative inside. */
export function shapeDistance(s: Shape, x: number, z: number): number {
  switch (s.k) {
    case 'c':
      return Math.hypot(x - s.x, z - s.z) - s.r;
    case 'r': {
      let dx = x - s.x;
      let dz = z - s.z;
      if (s.rot) {
        const c = Math.cos(s.rot);
        const n = Math.sin(s.rot);
        const rx = dx * c - dz * n;
        dz = dx * n + dz * c;
        dx = rx;
      }
      const qx = Math.abs(dx) - s.w / 2;
      const qz = Math.abs(dz) - s.h / 2;
      return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0);
    }
    case 'p': {
      let best = Infinity;
      for (let i = 0; i + 1 < s.pts.length; i++) {
        const [ax, az] = s.pts[i];
        const [bx, bz] = s.pts[i + 1];
        const ex = bx - ax;
        const ez = bz - az;
        const t = clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1), 0, 1);
        best = Math.min(best, Math.hypot(x - ax - ex * t, z - az - ez * t));
      }
      return best - s.r;
    }
  }
}

export const insideShape = (s: Shape, x: number, z: number): boolean => shapeDistance(s, x, z) <= 0;

/**
 * Walkable space as a sampled signed distance field.
 * Positive = distance to the nearest wall, negative = inside a wall.
 */
export class Field {
  readonly res = 0.5;
  readonly nx: number;
  readonly nz: number;
  data: Float32Array;

  constructor(
    readonly width: number,
    readonly depth: number,
  ) {
    this.nx = Math.round(width / this.res) + 1;
    this.nz = Math.round(depth / this.res) + 1;
    this.data = new Float32Array(this.nx * this.nz);
  }

  clone(): Field {
    const f = new Field(this.width, this.depth);
    f.data = this.data.slice();
    return f;
  }

  sample(x: number, z: number): number {
    const gx = clamp(x / this.res, 0, this.nx - 1.001);
    const gz = clamp(z / this.res, 0, this.nz - 1.001);
    const ix = gx | 0;
    const iz = gz | 0;
    const fx = gx - ix;
    const fz = gz - iz;
    const i = iz * this.nx + ix;
    const d = this.data;
    const a = d[i] + (d[i + 1] - d[i]) * fx;
    const b = d[i + this.nx] + (d[i + this.nx + 1] - d[i + this.nx]) * fx;
    return a + (b - a) * fz;
  }

  /** Direction pointing away from the nearest wall. */
  gradient(x: number, z: number, out: { x: number; z: number }): void {
    const e = 0.35;
    const gx = this.sample(x + e, z) - this.sample(x - e, z);
    const gz = this.sample(x, z + e) - this.sample(x, z - e);
    const l = Math.hypot(gx, gz);
    if (l < 1e-5) {
      out.x = 0;
      out.z = 0;
    } else {
      out.x = gx / l;
      out.z = gz / l;
    }
  }

  /** Cuts an obstacle out of the walkable space. */
  carve(dist: (x: number, z: number) => number, x: number, z: number, reach: number): void {
    const x0 = Math.max(0, Math.floor((x - reach) / this.res));
    const x1 = Math.min(this.nx - 1, Math.ceil((x + reach) / this.res));
    const z0 = Math.max(0, Math.floor((z - reach) / this.res));
    const z1 = Math.min(this.nz - 1, Math.ceil((z + reach) / this.res));
    for (let iz = z0; iz <= z1; iz++) {
      for (let ix = x0; ix <= x1; ix++) {
        const i = iz * this.nx + ix;
        const d = dist(ix * this.res, iz * this.res);
        if (d < this.data[i]) this.data[i] = d;
      }
    }
  }

  /** True when a straight walk of the given clearance hits no wall. */
  clear(ax: number, az: number, bx: number, bz: number, clearance = 0.05): boolean {
    const total = Math.hypot(bx - ax, bz - az);
    if (total < 1e-4) return this.sample(ax, az) > clearance;
    const ux = (bx - ax) / total;
    const uz = (bz - az) / total;
    let t = 0;
    while (t < total) {
      const d = this.sample(ax + ux * t, az + uz * t);
      if (d <= clearance) return false;
      t += Math.max(0.15, d - clearance);
    }
    return true;
  }
}

export interface FieldSource {
  size: [number, number];
  walk: Shape[];
  solid: Shape[];
  seed: number;
  rough: number;
}

export function buildField(src: FieldSource): Field {
  const f = new Field(src.size[0], src.size[1]);
  const { nx, nz, res } = f;
  const raw = new Float32Array(nx * nz);
  for (let iz = 0; iz < nz; iz++) {
    for (let ix = 0; ix < nx; ix++) {
      const x = ix * res;
      const z = iz * res;
      let d = -Infinity;
      for (const s of src.walk) d = Math.max(d, -shapeDistance(s, x, z));
      if (src.rough > 0 && d > -8 && d < 8) d += fbm2(x * 0.16, z * 0.16, src.seed) * src.rough;
      for (const s of src.solid) d = Math.min(d, shapeDistance(s, x, z));
      if (ix === 0 || iz === 0 || ix === nx - 1 || iz === nz - 1) d = Math.min(d, -0.5);
      raw[iz * nx + ix] = d;
    }
  }
  f.data = redistance(raw, nx, nz, res);
  return f;
}

/** Turns any implicit function into a true distance field (fast sweeping). */
function redistance(raw: Float32Array, nx: number, nz: number, h: number): Float32Array {
  const n = nx * nz;
  const d = new Float32Array(n).fill(1e6);
  const frozen = new Uint8Array(n);
  const cross = (a: number, b: number): number => (a > 0 !== b > 0 ? (Math.abs(a) / (Math.abs(a) + Math.abs(b) || 1)) * h : Infinity);
  for (let iz = 0; iz < nz; iz++) {
    for (let ix = 0; ix < nx; ix++) {
      const i = iz * nx + ix;
      const v = raw[i];
      let dx = Infinity;
      let dz = Infinity;
      if (ix > 0) dx = Math.min(dx, cross(v, raw[i - 1]));
      if (ix < nx - 1) dx = Math.min(dx, cross(v, raw[i + 1]));
      if (iz > 0) dz = Math.min(dz, cross(v, raw[i - nx]));
      if (iz < nz - 1) dz = Math.min(dz, cross(v, raw[i + nx]));
      if (dx === Infinity && dz === Infinity) continue;
      let q: number;
      if (dx === Infinity) q = dz;
      else if (dz === Infinity) q = dx;
      else if (dx < 1e-6 || dz < 1e-6) q = 0;
      else q = 1 / Math.sqrt(1 / (dx * dx) + 1 / (dz * dz));
      d[i] = q;
      frozen[i] = 1;
    }
  }
  const relax = (ix: number, iz: number): void => {
    const i = iz * nx + ix;
    if (frozen[i]) return;
    const a = Math.min(ix > 0 ? d[i - 1] : 1e6, ix < nx - 1 ? d[i + 1] : 1e6);
    const b = Math.min(iz > 0 ? d[i - nx] : 1e6, iz < nz - 1 ? d[i + nx] : 1e6);
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    let u = lo + h;
    if (u > hi) {
      const s = lo + hi;
      u = (s + Math.sqrt(Math.max(0, s * s - 2 * (lo * lo + hi * hi - h * h)))) / 2;
    }
    if (u < d[i]) d[i] = u;
  };
  for (let pass = 0; pass < 2; pass++) {
    for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) relax(ix, iz);
    for (let iz = 0; iz < nz; iz++) for (let ix = nx - 1; ix >= 0; ix--) relax(ix, iz);
    for (let iz = nz - 1; iz >= 0; iz--) for (let ix = nx - 1; ix >= 0; ix--) relax(ix, iz);
    for (let iz = nz - 1; iz >= 0; iz--) for (let ix = 0; ix < nx; ix++) relax(ix, iz);
  }
  for (let i = 0; i < n; i++) if (raw[i] <= 0) d[i] = -d[i];
  return d;
}
