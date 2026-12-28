import * as THREE from 'three';
import { hash2 } from '../core/math';
import { SURFACES, type Surface } from './surfaces';

export interface PartOptions {
  at?: [number, number, number];
  rot?: [number, number, number];
  scale?: [number, number, number] | number;
  color: number;
  /** Self-illumination, picked up by bloom. */
  glow?: number;
  /** Darkening toward the bottom of the part, 0..1. */
  shade?: number;
  /** Random brightness per face. */
  jitter?: number;
  bone?: number;
  /** How much the wind moves the top of the part. */
  sway?: number;
  /** Shrinks the top (+y) face, for boxes. */
  taper?: [number, number];
  /** Surface texture. Left out, it follows from the colour: brown is wood, green is leaves, grey is stone. */
  tex?: Surface | 'none';
}

const hsl = { h: 0, s: 0, l: 0 };
const METALS = new Set([0x4a4f55, 0x565d63, 0x5b6166, 0x474d52, 0xe8b84a, 0xa07c42, 0x3f4448, 0xb9c2c6]);

function surfaceOf(color: number, person: boolean): Surface | 'none' {
  if (METALS.has(color)) return 'metal';
  tmpColor.set(color).getHSL(hsl, THREE.SRGBColorSpace);
  const hue = hsl.h * 360;
  if (hsl.s < 0.16) return person ? 'metal' : hsl.l > 0.8 ? 'cloth' : 'stone';
  // Skin stays smooth.
  if (person) return hue > 8 && hue < 45 && hsl.l > 0.6 ? 'none' : 'cloth';
  if (hue > 12 && hue < 52) return hsl.l > 0.74 ? 'cloth' : 'wood';
  return hue >= 52 && hue < 175 ? 'leaf' : hsl.l < 0.45 ? 'stone' : 'cloth';
}

const tmpColor = new THREE.Color();
const v = new THREE.Vector3();
const m = new THREE.Matrix4();
const q = new THREE.Quaternion();
const e = new THREE.Euler();
const s = new THREE.Vector3();
const t = new THREE.Vector3();

/** Collects simple shapes into one vertex-coloured, faceted geometry. */
export class Builder {
  protected pos: number[] = [];
  protected col: number[] = [];
  protected glow: number[] = [];
  protected sway: number[] = [];
  protected bones: number[] = [];
  protected surf: number[] = [];
  /** People wear cloth and metal; the world is made of wood, stone and leaves. */
  protected person = false;
  private faces = 0;

  add(source: THREE.BufferGeometry, o: PartOptions): this {
    const g = source.index ? source.toNonIndexed() : source;
    const p = g.getAttribute('position');
    const sc = o.scale ?? 1;
    m.compose(
      t.set(...(o.at ?? [0, 0, 0])),
      q.setFromEuler(e.set(...(o.rot ?? [0, 0, 0]))),
      typeof sc === 'number' ? s.set(sc, sc, sc) : s.set(...sc),
    );
    g.computeBoundingBox();
    const lo = g.boundingBox!.min.y;
    const hi = g.boundingBox!.max.y;
    const kind = o.tex ?? ((o.glow ?? 0) > 0.35 ? 'none' : surfaceOf(o.color, this.person));
    const layer = kind === 'none' ? 1 : SURFACES.indexOf(kind) + 2;
    // Texture runs along the longest side, and starts somewhere else on every part.
    const size = [0, 1, 2].map((k) => (g.boundingBox!.max.getComponent(k) - g.boundingBox!.min.getComponent(k)) * s.getComponent(k));
    const long = size.indexOf(Math.max(...size));
    const shift = hash2(this.faces, 11, 9) * 5;
    tmpColor.set(o.color);
    const jitter = o.jitter ?? 0.07;
    const shade = o.shade ?? 0.18;
    for (let i = 0; i < p.count; i++) {
      if (i % 3 === 0) this.faces++;
      const f = 1 + (hash2(this.faces, 7, 3) - 0.5) * 2 * jitter;
      const h = hi > lo ? (p.getY(i) - lo) / (hi - lo) : 1;
      const k = f * (1 - shade * (1 - h));
      let px = p.getX(i);
      let pz = p.getZ(i);
      if (o.taper) {
        px *= 1 + (o.taper[0] - 1) * h;
        pz *= 1 + (o.taper[1] - 1) * h;
      }
      v.set(px, p.getY(i), pz).applyMatrix4(m);
      this.pos.push(v.x, v.y, v.z);
      this.col.push(tmpColor.r * k, tmpColor.g * k, tmpColor.b * k);
      this.glow.push(o.glow ?? 0);
      this.sway.push((o.sway ?? 0) * h);
      this.bones.push(o.bone ?? 0);
      const l = [px * s.x, p.getY(i) * s.y, pz * s.z];
      this.surf.push(l[(long + 2) % 3] + shift, l[long] + shift * 1.7, l[(long + 1) % 3], layer);
    }
    return this;
  }

  box(w: number, h: number, d: number, o: PartOptions): this {
    return this.add(cached(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), o);
  }
  /** Box whose origin is the middle of its top face, for limbs that hang from a joint. */
  limb(w: number, h: number, d: number, o: PartOptions): this {
    return this.add(cached(`l${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d).translate(0, -h / 2, 0)), o);
  }
  cyl(top: number, bottom: number, h: number, seg: number, o: PartOptions): this {
    return this.add(cached(`c${top},${bottom},${h},${seg}`, () => new THREE.CylinderGeometry(top, bottom, h, seg, 1)), o);
  }
  cone(r: number, h: number, seg: number, o: PartOptions): this {
    return this.add(cached(`k${r},${h},${seg}`, () => new THREE.ConeGeometry(r, h, seg, 1)), o);
  }
  ico(r: number, detail: number, o: PartOptions): this {
    return this.add(cached(`i${r},${detail}`, () => new THREE.IcosahedronGeometry(r, detail)), o);
  }
  oct(r: number, o: PartOptions): this {
    return this.add(cached(`o${r}`, () => new THREE.OctahedronGeometry(r, 0)), o);
  }
  torus(r: number, tube: number, seg: number, o: PartOptions, arc = Math.PI * 2): this {
    return this.add(cached(`t${r},${tube},${seg},${arc}`, () => new THREE.TorusGeometry(r, tube, 5, seg, arc)), o);
  }

  /** Icosahedron with its corners pushed around: rocks, bushes, tree crowns. */
  lump(r: number, detail: number, rough: number, seed: number, o: PartOptions): this {
    return this.add(
      cached(`r${r},${detail},${rough},${seed}`, () => {
        const g = new THREE.IcosahedronGeometry(r, detail);
        const p = g.getAttribute('position');
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i);
          const y = p.getY(i);
          const z = p.getZ(i);
          const k = 1 + (hash2(Math.round(x * 97) + Math.round(y * 31), Math.round(z * 89), seed) - 0.5) * 2 * rough;
          p.setXYZ(i, x * k, y * k, z * k);
        }
        return g;
      }),
      o,
    );
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('glow', new THREE.Float32BufferAttribute(this.glow, 1));
    g.setAttribute('surf', new THREE.Float32BufferAttribute(this.surf, 4));
    if (this.sway.some((x) => x > 0)) g.setAttribute('sway', new THREE.Float32BufferAttribute(this.sway, 1));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
}

const shapes = new Map<string, THREE.BufferGeometry>();
/** Marks a shape as kept between levels, so that releasing a level leaves it alone. */
export function keepGeometry(g: THREE.BufferGeometry): THREE.BufferGeometry {
  g.userData.shared = true;
  return g;
}

/** Frees the graphics memory of everything under a node: shapes that are not kept, and textures made for one level. */
export function release(root: THREE.Object3D): void {
  root.traverse((o) => {
    const m = o as THREE.InstancedMesh;
    if (m.isInstancedMesh) m.dispose();
    if (m.geometry && !m.geometry.userData.shared) m.geometry.dispose();
    const own = (m.material as THREE.ShaderMaterial | undefined)?.uniforms ?? {};
    for (const u of Object.values(own)) if (u.value instanceof THREE.DataTexture) u.value.dispose();
  });
}

function cached(key: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let g = shapes.get(key);
  if (!g) {
    g = make();
    if (g.index) g = g.toNonIndexed();
    shapes.set(key, g);
  }
  return g;
}
