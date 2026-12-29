import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Builder, keepGeometry } from '../geo';
import { makeLit, type CharacterUniforms } from '../materials';

// ---------------------------------------------------------------- numbers to tune
/** How rounded the parts of people and monsters are: 0 is sharp boxes, 0.5 is as round as they go. */
const ROUND = 0.34;

const rounded = new Map<string, THREE.BufferGeometry>();
function roundedBox(w: number, h: number, d: number, hang: boolean): THREE.BufferGeometry {
  const key = `${w},${h},${d},${hang}`;
  let g = rounded.get(key);
  if (!g) {
    g = new RoundedBoxGeometry(w, h, d, 1, Math.min(w, h, d) * ROUND);
    if (hang) g.translate(0, -h / 2, 0);
    rounded.set(key, g);
  }
  return g;
}

interface BoneDef {
  name: string;
  parent: number;
  pos: [number, number, number];
  world: [number, number, number];
}

/** Builder that also knows joints. Parts are placed relative to the current joint. */
export class RigBuilder extends Builder {
  readonly defs: BoneDef[] = [];
  private current = 0;
  protected override person = true;

  joint(name: string, parent: string | null, x: number, y: number, z: number): this {
    const p = parent === null ? -1 : this.index(parent);
    const base = p < 0 ? [0, 0, 0] : this.defs[p].world;
    this.defs.push({ name, parent: p, pos: [x, y, z], world: [base[0] + x, base[1] + y, base[2] + z] });
    this.current = this.defs.length - 1;
    return this;
  }

  override box(w: number, h: number, d: number, o: Parameters<Builder['add']>[1]): this {
    return this.add(roundedBox(w, h, d, false), o);
  }

  override limb(w: number, h: number, d: number, o: Parameters<Builder['add']>[1]): this {
    return this.add(roundedBox(w, h, d, true), o);
  }

  /** Selects the joint that following parts belong to. */
  on(name: string): this {
    this.current = this.index(name);
    return this;
  }

  index(name: string): number {
    const i = this.defs.findIndex((d) => d.name === name);
    if (i < 0) throw new Error(`Unknown joint: ${name}`);
    return i;
  }

  override add(source: THREE.BufferGeometry, o: Parameters<Builder['add']>[1]): this {
    const w = this.defs[this.current].world;
    const start = this.pos.length;
    super.add(source, { ...o, bone: this.current });
    for (let i = start; i < this.pos.length; i += 3) {
      this.pos[i] += w[0];
      this.pos[i + 1] += w[1];
      this.pos[i + 2] += w[2];
    }
    return this;
  }

  finish(): RigTemplate {
    const g = this.build();
    const n = this.bones.length;
    const idx = new Uint16Array(n * 4);
    const wgt = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      idx[i * 4] = this.bones[i];
      wgt[i * 4] = 1;
    }
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(idx, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(wgt, 4));
    return { geometry: g, defs: this.defs };
  }
}

export interface RigTemplate {
  geometry: THREE.BufferGeometry;
  defs: BoneDef[];
}

/** One live copy of a rig: its own skeleton and material, shared geometry. */
export class Rig {
  readonly root = new THREE.Group();
  readonly mesh: THREE.SkinnedMesh;
  readonly bones: Record<string, THREE.Bone> = {};
  readonly rest: Record<string, [number, number, number]> = {};
  readonly uniforms: CharacterUniforms;
  private readonly material: THREE.MeshLambertMaterial;

  constructor(template: RigTemplate) {
    this.material = makeLit({ character: true });
    this.uniforms = this.material.userData.own as CharacterUniforms;
    const list: THREE.Bone[] = [];
    for (const d of template.defs) {
      const b = new THREE.Bone();
      b.name = d.name;
      b.position.set(...d.pos);
      b.rotation.order = 'YXZ';
      if (d.parent >= 0) list[d.parent].add(b);
      list.push(b);
      this.bones[d.name] = b;
      this.rest[d.name] = d.pos;
    }
    this.mesh = new THREE.SkinnedMesh(template.geometry, this.material);
    list.filter((_, i) => template.defs[i].parent < 0).forEach((b) => this.mesh.add(b));
    this.mesh.updateMatrixWorld(true);
    this.mesh.bind(new THREE.Skeleton(list), new THREE.Matrix4());
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    // Bounds of the bind pose do not cover a lunging swordsman; the view culls actors itself.
    this.mesh.frustumCulled = false;
    this.root.add(this.mesh);
  }

  dispose(): void {
    this.material.dispose();
    this.mesh.skeleton.dispose();
  }
}

const templates = new Map<string, RigTemplate>();
export function rigTemplate(key: string, make: () => RigTemplate): RigTemplate {
  let t = templates.get(key);
  if (!t) {
    t = make();
    keepGeometry(t.geometry);
    templates.set(key, t);
  }
  return t;
}
