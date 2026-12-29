import * as THREE from 'three';
import { damp, noise2 } from '../core/math';
import type { LightSource } from './scenery';
import type { Theme } from './themes';

const POOL = 6;
/** Sun against sky light: more sun and less sky gives stronger shapes and shadows. */
const SUN_BOOST = 1.14;
const SKY_SHARE = 0.82;

/** Sun with soft shadows plus a few point lights that travel to the nearest torches. */
export class Lights {
  readonly group = new THREE.Group();
  readonly sun = new THREE.DirectionalLight();
  private readonly hemi = new THREE.HemisphereLight();
  private readonly carry = new THREE.PointLight(0xffffff, 0, 9, 1.6);
  private readonly flashLight = new THREE.PointLight(0xffffff, 0, 12, 1.6);
  private readonly pool: { light: THREE.PointLight; source: LightSource | null; k: number }[] = [];
  private readonly dir = new THREE.Vector3();
  private flashT = 0;
  private flashPower = 0;
  private lamps = 1;
  private base = { hemi: 1, sun: 1, carry: 0 };
  /** 0 = the usual light, 1 = only lamps, embers and what the player carries. */
  dim = 0;
  private dimNow = 0;
  sources: LightSource[] = [];

  constructor() {
    this.sun.castShadow = true;
    const s = this.sun.shadow;
    s.mapSize.set(2048, 2048);
    s.camera.left = s.camera.bottom = -23;
    s.camera.right = s.camera.top = 23;
    s.camera.near = 1;
    s.camera.far = 90;
    s.bias = -0.0006;
    s.normalBias = 0.035;
    s.radius = 2.4;
    this.group.add(this.hemi, this.sun, this.sun.target, this.carry, this.flashLight);
    for (let i = 0; i < POOL; i++) {
      const light = new THREE.PointLight(0xffffff, 0, 10, 1.6);
      this.group.add(light);
      this.pool.push({ light, source: null, k: 0 });
    }
  }

  setTheme(t: Theme): void {
    this.lamps = t.lamps;
    this.hemi.color.set(t.hemi[0]);
    this.hemi.groundColor.set(t.hemi[1]);
    this.base = { hemi: t.hemi[2] * SKY_SHARE, sun: t.sun.intensity * SUN_BOOST, carry: t.carry.intensity };
    this.dim = this.dimNow = 0;
    this.hemi.intensity = this.base.hemi;
    this.sun.color.set(t.sun.color);
    this.sun.intensity = this.base.sun;
    this.dir.set(...t.sun.dir).normalize();
    this.carry.color.set(t.carry.color);
    this.carry.intensity = t.carry.intensity;
    this.carry.distance = t.carry.range;
    for (const p of this.pool) {
      p.source = null;
      p.k = 0;
      p.light.intensity = 0;
    }
  }

  setShadows(size: number): void {
    this.sun.castShadow = size > 0;
    if (size > 0 && this.sun.shadow.mapSize.x !== size) {
      this.sun.shadow.mapSize.set(size, size);
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
    }
  }

  /** Brief flash of light, for parries, explosions and lightning. */
  flash(x: number, y: number, z: number, color: number, power: number, time = 0.16): void {
    this.flashLight.position.set(x, y, z);
    this.flashLight.color.set(color);
    this.flashPower = power;
    this.flashT = time;
  }

  update(dt: number, time: number, x: number, z: number, fx: number, fz: number): void {
    // Snap the shadow frustum to whole texels so edges do not crawl while the camera moves.
    const texel = 46 / (this.sun.shadow.mapSize.x || 2048);
    const tx = Math.round(fx / texel) * texel;
    const tz = Math.round(fz / texel) * texel;
    this.sun.target.position.set(tx, 0, tz);
    this.sun.position.set(tx + this.dir.x * 45, this.dir.y * 45, tz + this.dir.z * 45);
    this.sun.target.updateMatrixWorld();
    // High and towards the camera, so it lights the floor around the player rather than their hair.
    this.carry.position.set(x + 1.6, 4.6, z + 1.6);

    this.dimNow = damp(this.dimNow, this.dim, 1.6, dt);
    const k = this.dimNow;
    this.hemi.intensity = this.base.hemi * (1 - 0.66 * k);
    this.sun.intensity = this.base.sun * (1 - 0.8 * k);
    this.carry.intensity = this.base.carry * (1 + 0.5 * k);

    this.flashT -= dt;
    this.flashLight.intensity = damp(this.flashLight.intensity, this.flashT > 0 ? this.flashPower : 0, this.flashT > 0 ? 60 : 14, dt);

    const near = this.sources
      .map((s) => ({ s, d: Math.hypot(s.x - fx, s.z - fz) - s.range * 0.3 }))
      .filter((o) => o.d < 26)
      .sort((a, b) => a.d - b.d)
      .slice(0, POOL)
      .map((o) => o.s);
    for (const p of this.pool) {
      const keep = p.source && near.includes(p.source);
      p.k = damp(p.k, keep ? 1 : 0, 7, dt);
      if (!keep && p.k < 0.03) {
        p.source = near.find((s) => !this.pool.some((o) => o.source === s)) ?? null;
        if (p.source) {
          p.light.color.set(p.source.color);
          p.light.distance = p.source.range;
        }
      }
      const s = p.source;
      if (!s) {
        p.light.intensity = 0;
        continue;
      }
      p.light.position.set(s.x, s.y, s.z);
      const flick = s.flicker ? 1 + noise2(time * 8, s.x * 3.1, 4) * s.flicker : 1;
      p.light.intensity = s.intensity * this.lamps * p.k * flick;
    }
  }
}
