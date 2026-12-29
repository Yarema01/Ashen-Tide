import * as THREE from 'three';
import { clamp, damp, noise2 } from '../core/math';

export const CAMERA_YAW = Math.PI / 4;
const PITCH = (50 * Math.PI) / 180;
/** How far the camera sits from the player, in metres. Smaller shows people bigger. */
const DISTANCE = 23.5;

/** Fixed-angle follow camera. It pans, zooms a little and shakes, but never rotates. */
export class CameraRig {
  readonly camera = new THREE.PerspectiveCamera(30, 16 / 9, 1, 160);
  readonly focus = new THREE.Vector3();
  zoom = 1;
  shakeScale = 1;
  /** The player's own choice of distance: above 1 is nearer. */
  distance = 1;
  private trauma = 0;
  private kickX = 0;
  private kickZ = 0;
  private lookX = 0;
  private lookZ = 0;
  private readonly offset = new THREE.Vector3(Math.sin(CAMERA_YAW) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(CAMERA_YAW) * Math.cos(PITCH));
  /** When set, the camera glides here instead of following the player. */
  target: { x: number; z: number; zoom: number } | null = null;

  shake(amount: number): void {
    this.trauma = Math.min(1, this.trauma + amount);
  }

  /** Short push in the direction of a blow. */
  kick(dx: number, dz: number, amount: number): void {
    this.kickX += dx * amount * this.shakeScale;
    this.kickZ += dz * amount * this.shakeScale;
  }

  snap(x: number, z: number): void {
    this.focus.set(x, 0, z);
    this.lookX = this.lookZ = 0;
    this.trauma = 0;
  }

  update(dt: number, x: number, z: number, lookX: number, lookZ: number, zoom: number, time: number): void {
    const t = this.target;
    this.lookX = damp(this.lookX, t ? 0 : lookX, 3.2, dt);
    this.lookZ = damp(this.lookZ, t ? 0 : lookZ, 3.2, dt);
    const rate = t ? 2.6 : 9;
    this.focus.x = damp(this.focus.x, (t ? t.x : x) + this.lookX, rate, dt);
    this.focus.z = damp(this.focus.z, (t ? t.z : z) + this.lookZ, rate, dt);
    this.zoom = damp(this.zoom, t ? t.zoom : zoom, 2.4, dt);
    this.trauma = Math.max(0, this.trauma - dt * 1.9);
    this.kickX = damp(this.kickX, 0, 14, dt);
    this.kickZ = damp(this.kickZ, 0, 14, dt);
    const s = this.trauma * this.trauma * this.shakeScale;
    const f = time * 27;
    const sx = noise2(f, 1.3, 1) * s * 0.75;
    const sy = noise2(f, 7.7, 2) * s * 0.75;
    const cam = this.camera;
    const d = DISTANCE / clamp(this.zoom * (this.target ? 1 : this.distance), 0.5, 2.5);
    cam.position.set(this.focus.x + this.offset.x * d + this.kickX, 0.9 + this.offset.y * d, this.focus.z + this.offset.z * d + this.kickZ);
    cam.lookAt(this.focus.x + this.kickX, 0.9, this.focus.z + this.kickZ);
    cam.translateX(sx);
    cam.translateY(sy);
    cam.rotateZ(noise2(f, 3.1, 3) * s * 0.025);
    cam.updateMatrixWorld();
  }

  resize(aspect: number): void {
    this.camera.aspect = aspect;
    // Keep narrow windows playable by widening the lens instead of cropping the sides.
    this.camera.fov = aspect < 1.4 ? Math.min(52, (30 * 1.4) / aspect) : 30;
    this.camera.updateProjectionMatrix();
  }
}
