import type { Field } from './field';

const UNREACHED = 1e9;
const STEPS: [number, number, number][] = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, 1.414],
  [1, -1, 1.414],
  [-1, 1, 1.414],
  [-1, -1, 1.414],
];

/** One-metre grid holding the walking distance from every cell to a goal. */
export class NavGrid {
  readonly nx: number;
  readonly nz: number;
  readonly open: Uint8Array;
  readonly cost: Float32Array;
  private heap: number[] = [];
  private keys: Float32Array;

  constructor(
    private readonly field: Field,
    private readonly clearance = 0.42,
  ) {
    this.nx = Math.ceil(field.width);
    this.nz = Math.ceil(field.depth);
    this.open = new Uint8Array(this.nx * this.nz);
    this.cost = new Float32Array(this.nx * this.nz).fill(UNREACHED);
    this.keys = new Float32Array(this.nx * this.nz);
    this.refresh();
  }

  /** Re-reads the walls, then marks extra cells blocked (closed doors). */
  refresh(blocked?: (x: number, z: number) => boolean): void {
    for (let iz = 0; iz < this.nz; iz++) {
      for (let ix = 0; ix < this.nx; ix++) {
        const x = ix + 0.5;
        const z = iz + 0.5;
        this.open[iz * this.nx + ix] = this.field.sample(x, z) > this.clearance && !blocked?.(x, z) ? 1 : 0;
      }
    }
  }

  private index(x: number, z: number): number {
    const ix = Math.min(this.nx - 1, Math.max(0, Math.floor(x)));
    const iz = Math.min(this.nz - 1, Math.max(0, Math.floor(z)));
    return iz * this.nx + ix;
  }

  isOpen(x: number, z: number): boolean {
    return this.open[this.index(x, z)] === 1;
  }

  distanceAt(x: number, z: number): number {
    const c = this.cost[this.index(x, z)];
    if (c < UNREACHED) return c;
    // The body may stand in a cell that is technically too close to a wall.
    let best = UNREACHED;
    for (const [dx, dz] of STEPS) best = Math.min(best, this.cost[this.index(x + dx, z + dz)]);
    return best >= UNREACHED ? Infinity : best + 1;
  }

  /** Dijkstra outward from the goal, up to a walking distance limit. */
  solve(gx: number, gz: number, limit = Infinity): void {
    this.cost.fill(UNREACHED);
    this.heap.length = 0;
    let start = this.index(gx, gz);
    if (!this.open[start]) {
      let best = Infinity;
      for (let dz = -3; dz <= 3; dz++) {
        for (let dx = -3; dx <= 3; dx++) {
          const i = this.index(gx + dx, gz + dz);
          const d = dx * dx + dz * dz;
          if (this.open[i] && d < best) {
            best = d;
            start = i;
          }
        }
      }
      if (best === Infinity) return;
    }
    this.cost[start] = 0;
    this.push(start, 0);
    while (this.heap.length) {
      const i = this.pop();
      const base = this.cost[i];
      if (base > limit) break;
      const ix = i % this.nx;
      const iz = (i / this.nx) | 0;
      for (const [dx, dz, w] of STEPS) {
        const jx = ix + dx;
        const jz = iz + dz;
        if (jx < 0 || jz < 0 || jx >= this.nx || jz >= this.nz) continue;
        const j = jz * this.nx + jx;
        if (!this.open[j]) continue;
        if (dx && dz && (!this.open[iz * this.nx + jx] || !this.open[jz * this.nx + ix])) continue;
        const c = base + w;
        if (c < this.cost[j] - 1e-4) {
          this.cost[j] = c;
          this.push(j, c);
        }
      }
    }
  }

  /** Unit direction toward the goal, or false when it cannot be reached. */
  direction(x: number, z: number, out: { x: number; z: number }): boolean {
    const ix = Math.floor(x);
    const iz = Math.floor(z);
    let best = this.distanceAt(x, z);
    if (!Number.isFinite(best)) return false;
    let bx = 0;
    let bz = 0;
    for (let dz = -2; dz <= 2; dz++) {
      for (let dx = -2; dx <= 2; dx++) {
        if (!dx && !dz) continue;
        const jx = ix + dx;
        const jz = iz + dz;
        if (jx < 0 || jz < 0 || jx >= this.nx || jz >= this.nz) continue;
        const c = this.cost[jz * this.nx + jx];
        if (c >= best) continue;
        const cx = jx + 0.5;
        const cz = jz + 0.5;
        if ((Math.abs(dx) > 1 || Math.abs(dz) > 1) && !this.field.clear(x, z, cx, cz, this.clearance * 0.8)) continue;
        best = c;
        bx = cx - x;
        bz = cz - z;
      }
    }
    const l = Math.hypot(bx, bz);
    if (l < 1e-4) return false;
    out.x = bx / l;
    out.z = bz / l;
    return true;
  }

  private push(i: number, key: number): void {
    const h = this.heap;
    this.keys[i] = key;
    h.push(i);
    let c = h.length - 1;
    while (c > 0) {
      const p = (c - 1) >> 1;
      if (this.keys[h[p]] <= this.keys[h[c]]) break;
      [h[p], h[c]] = [h[c], h[p]];
      c = p;
    }
  }

  private pop(): number {
    const h = this.heap;
    const top = h[0];
    const last = h.pop()!;
    if (h.length) {
      h[0] = last;
      let p = 0;
      for (;;) {
        const l = p * 2 + 1;
        if (l >= h.length) break;
        const r = l + 1;
        const c = r < h.length && this.keys[h[r]] < this.keys[h[l]] ? r : l;
        if (this.keys[h[p]] <= this.keys[h[c]]) break;
        [h[p], h[c]] = [h[c], h[p]];
        p = c;
      }
    }
    return top;
  }
}
