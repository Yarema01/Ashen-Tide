import { PROP_COLLIDERS } from '../data/props';
import type { DoorDef, EdgeKind, LevelDef, PropDef } from '../data/types';
import { clamp, hashString, Rng } from '../core/math';
import { buildField, Field, insideShape, shapeDistance } from './field';
import { NavGrid } from './nav';

export interface PlacedProp {
  type: string;
  x: number;
  z: number;
  rot: number;
  s: number;
}

export interface Door {
  def: DoorDef;
  open: boolean;
  /** Animation amount: 0 closed, 1 open. */
  swing: number;
}

/** Geometry that never changes while playing. Shared between visits. */
export interface LevelStatic {
  def: LevelDef;
  /** Walls only: drives terrain and foam. */
  base: Field;
  /** Walls plus solid scenery: drives collision. */
  field: Field;
  props: PlacedProp[];
}

const cache = new Map<string, LevelStatic>();

export function edgeAt(def: LevelDef, x: number, z: number): EdgeKind {
  for (const e of def.edges) if (insideShape(e.shape, x, z)) return e.kind;
  return def.edge;
}

function carveProp(f: Field, p: PlacedProp): void {
  const c = PROP_COLLIDERS[p.type];
  if (!c) return;
  if ('r' in c) {
    const r = c.r * p.s;
    f.carve((x, z) => Math.hypot(x - p.x, z - p.z) - r, p.x, p.z, r + 4);
  } else {
    const shape = { k: 'r' as const, x: p.x, z: p.z, w: c.w * p.s, h: c.h * p.s, rot: p.rot };
    f.carve((x, z) => shapeDistance(shape, x, z), p.x, p.z, Math.hypot(shape.w, shape.h) / 2 + 4);
  }
}

const propRadius = (type: string, s: number): number => {
  const c = PROP_COLLIDERS[type];
  if (!c) return 0;
  return ('r' in c ? c.r : Math.hypot(c.w, c.h) / 2) * s;
};

function importantPoints(def: LevelDef): { x: number; z: number; r: number }[] {
  const pts: { x: number; z: number; r: number }[] = [];
  const add = (list: { x: number; z: number }[], r: number): void => list.forEach((p) => pts.push({ x: p.x, z: p.z, r }));
  add(Object.values(def.spawns), 2.2);
  add(def.doors, 3);
  add(def.chests, 2);
  add(def.keys, 2);
  add(def.lamps, 2.6);
  add(def.notes, 1.6);
  add(def.npcs, 2);
  add(def.enemies, 1.2);
  add(def.exits, 3.5);
  for (const p of def.puzzles) {
    if (p.t === 'sequence') add(p.bells, 2);
    else if (p.t === 'pods') add(p.pods, 2);
    else {
      add(p.mirrors, 2);
      add([p.source, p.target], 2);
    }
  }
  return pts;
}

export function buildLevel(def: LevelDef): LevelStatic {
  const known = cache.get(def.id);
  if (known && known.def === def) return known;
  const base = buildField(def);
  const field = base.clone();
  const props: PlacedProp[] = [];
  const place = (p: PropDef): void => {
    const placed = { type: p.type, x: p.x, z: p.z, rot: p.rot ?? 0, s: p.s ?? 1 };
    props.push(placed);
    carveProp(field, placed);
  };
  def.props.forEach(place);

  const rng = new Rng(def.seed * 7919 + hashString(def.id));
  const keep = importantPoints(def);
  const near = new Map<number, PlacedProp[]>();
  const cell = (x: number, z: number): number => Math.floor(z / 4) * 4096 + Math.floor(x / 4);
  const remember = (p: PlacedProp): void => {
    const k = cell(p.x, p.z);
    const list = near.get(k);
    if (list) list.push(p);
    else near.set(k, [p]);
  };
  props.forEach(remember);
  for (const rule of def.scatter) {
    const tries = Math.round((rule.density * def.size[0] * def.size[1]) / 100);
    for (let i = 0; i < tries; i++) {
      const x = rng.range(0.5, def.size[0] - 0.5);
      const z = rng.range(0.5, def.size[1] - 0.5);
      const rot = rng.range(0, Math.PI * 2);
      const s = rng.range(rule.scale?.[0] ?? 0.8, rule.scale?.[1] ?? 1.2);
      const d = base.sample(x, z);
      if (d < rule.sdf[0] || d > rule.sdf[1]) continue;
      if (rule.edge && edgeAt(def, x, z) !== rule.edge) continue;
      if (rule.zone && !insideShape(rule.zone, x, z)) continue;
      const r = propRadius(rule.type, s);
      // Solid scenery must leave room to walk past it.
      if (r > 0 && d > -r && d < r + 1.5) continue;
      if (d > -1 && keep.some((k) => Math.hypot(k.x - x, k.z - z) < (r > 0 ? k.r + r : k.r * 0.5))) continue;
      const gap = rule.spacing ?? (r > 0 ? 1.1 : 0.25);
      let crowded = false;
      const reach = r > 0 || rule.spacing ? 2 : 1;
      for (let cz = -reach; cz <= reach && !crowded; cz++) {
        for (let cx = -reach; cx <= reach && !crowded; cx++) {
          for (const o of near.get(cell(x + cx * 4, z + cz * 4)) ?? []) {
            const need = r + propRadius(o.type, o.s) + (r > 0 && propRadius(o.type, o.s) > 0 && d > 0 ? 1.6 : gap);
            if (Math.hypot(o.x - x, o.z - z) < need) {
              crowded = true;
              break;
            }
          }
        }
      }
      if (crowded) continue;
      const placed = { type: rule.type, x, z, rot, s };
      props.push(placed);
      remember(placed);
      if (d > -2) carveProp(field, placed);
    }
  }
  const built = { def, base, field, props };
  cache.set(def.id, built);
  return built;
}

export interface Mover {
  x: number;
  z: number;
  r: number;
}

/** One visit to a level: static geometry plus doors. */
export class Level {
  readonly def: LevelDef;
  readonly field: Field;
  readonly base: Field;
  readonly props: PlacedProp[];
  readonly nav: NavGrid;
  readonly doors: Door[];
  private readonly g = { x: 0, z: 0 };

  constructor(def: LevelDef) {
    const s = buildLevel(def);
    this.def = def;
    this.field = s.field;
    this.base = s.base;
    this.props = s.props;
    this.doors = def.doors.map((d) => ({ def: d, open: false, swing: 0 }));
    this.nav = new NavGrid(this.field);
  }

  door(id: string): Door | undefined {
    return this.doors.find((d) => d.def.id === id);
  }

  setDoor(door: Door, open: boolean): void {
    if (door.open === open) return;
    door.open = open;
    this.refreshNav();
  }

  refreshNav(): void {
    const shut = this.doors.filter((d) => !d.open);
    this.nav.refresh((x, z) => shut.some((d) => doorDistance(d.def, x, z) < 0.45));
  }

  /** Moves a body, sliding along walls and closed doors. Returns true if it touched something. */
  move(b: Mover, dx: number, dz: number): boolean {
    const len = Math.hypot(dx, dz);
    const parts = Math.max(1, Math.ceil(len / 0.3));
    let touched = false;
    for (let i = 0; i < parts; i++) {
      b.x += dx / parts;
      b.z += dz / parts;
      if (this.push(b)) touched = true;
    }
    return touched;
  }

  /** Pushes a body out of walls and closed doors. */
  push(b: Mover): boolean {
    let touched = false;
    for (let k = 0; k < 4; k++) {
      const d = this.field.sample(b.x, b.z);
      if (d >= b.r - 1e-3) break;
      this.field.gradient(b.x, b.z, this.g);
      if (this.g.x === 0 && this.g.z === 0) break;
      const step = Math.min(0.5, b.r - d);
      b.x += this.g.x * step;
      b.z += this.g.z * step;
      touched = true;
    }
    for (const door of this.doors) {
      if (door.open) continue;
      const d = doorDistance(door.def, b.x, b.z);
      if (d >= b.r) continue;
      const nx = -Math.sin(-door.def.rot);
      const nz = Math.cos(door.def.rot);
      const side = (b.x - door.def.x) * nx + (b.z - door.def.z) * nz >= 0 ? 1 : -1;
      b.x += nx * side * (b.r - d);
      b.z += nz * side * (b.r - d);
      touched = true;
    }
    return touched;
  }

  /** Straight line free of walls and closed doors. */
  clear(ax: number, az: number, bx: number, bz: number, clearance = 0.05): boolean {
    for (const door of this.doors) if (!door.open && crossesDoor(door.def, ax, az, bx, bz)) return false;
    return this.field.clear(ax, az, bx, bz, clearance);
  }

  /** Nearest standable point to the one given. */
  settle(x: number, z: number, r: number): { x: number; z: number } {
    const b = { x: clamp(x, 1, this.def.size[0] - 1), z: clamp(z, 1, this.def.size[1] - 1), r };
    for (let i = 0; i < 40 && this.field.sample(b.x, b.z) < r; i++) this.push(b);
    return { x: b.x, z: b.z };
  }
}

export function doorDistance(d: DoorDef, x: number, z: number): number {
  return shapeDistance({ k: 'r', x: d.x, z: d.z, w: d.w, h: 0.5, rot: d.rot }, x, z);
}

function crossesDoor(d: DoorDef, ax: number, az: number, bx: number, bz: number): boolean {
  const ux = Math.cos(d.rot);
  const uz = -Math.sin(d.rot);
  const nx = -uz;
  const nz = ux;
  const sa = (ax - d.x) * nx + (az - d.z) * nz;
  const sb = (bx - d.x) * nx + (bz - d.z) * nz;
  if (sa > 0 === sb > 0) return false;
  const t = sa / (sa - sb);
  const along = (ax + (bx - ax) * t - d.x) * ux + (az + (bz - az) * t - d.z) * uz;
  return Math.abs(along) <= d.w / 2 + 0.05;
}
