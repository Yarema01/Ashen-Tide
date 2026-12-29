import * as THREE from 'three';
import type { Theme } from '../themes';

const SHAFTS = 16;
/** Distance to the edge of the walkable ground; below zero is outside. */
const INSIDE = 'uniform sampler2D field; uniform vec2 size; float inside(vec2 p){ vec2 q = clamp(p, vec2(0.0), size); return texture2D(field, q / size).r - length(p - q); }';

/** Low mist and slanting light. Both belong to the world, but only the part around the camera is drawn. */
export class Air {
  readonly group = new THREE.Group();
  private readonly mist: THREE.Mesh[] = [];
  private readonly mistMat: THREE.ShaderMaterial;
  private readonly shafts: THREE.Mesh;
  private readonly shaftMat: THREE.ShaderMaterial;
  private amount = { mist: 0, shafts: 0 };
  on = true;
  private readonly place = { field: { value: null as THREE.DataTexture | null }, size: { value: new THREE.Vector2(1, 1) } };

  constructor() {
    this.mistMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color() }, uAmount: { value: 0 }, uCenter: { value: new THREE.Vector3() }, ...this.place },
      vertexShader: 'varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform float uTime; uniform vec3 uColor; uniform float uAmount; uniform vec3 uCenter; varying vec3 vP; ${INSIDE}
        float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
        void main(){
          vec2 p = vP.xz * 0.16 + vP.y * 3.7; vec2 t = vec2(uTime * 0.045, uTime * 0.02);
          vec2 w = vec2(vnoise(p * 1.3 + t * 2.0), vnoise(p * 1.3 + 9.0 - t)) * 1.4;
          float n = vnoise(p + w + t) * 0.55 + vnoise(p * 2.3 + w * 1.5 - t * 1.6) * 0.3 + vnoise(p * 5.1 + t * 3.0) * 0.15;
          float away = distance(vP.xz, uCenter.xz);
          // Thin around the player, so nothing important is ever hidden.
          float a = smoothstep(0.5, 0.88, n) * uAmount * 0.5 * smoothstep(1.5, 9.0, away) * smoothstep(29.0, 20.0, away) * smoothstep(0.0, 1.6, inside(vP.xz));
          if (a < 0.004) discard;
          gl_FragColor = vec4(uColor, a);
        }`,
      transparent: true, depthWrite: false,
    });
    for (const y of [0.45, 1.05]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), this.mistMat);
      m.position.y = y;
      m.renderOrder = 3;
      m.frustumCulled = false;
      this.mist.push(m);
      this.group.add(m);
    }
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const seed = new Float32Array(SHAFTS * 4);
    for (let i = 0; i < seed.length; i++) seed[i] = Math.abs(Math.sin(i * 91.7 + 3) * 4375.5) % 1;
    g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4));
    g.instanceCount = SHAFTS;
    this.shaftMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color() }, uAmount: { value: 0 }, uCenter: { value: new THREE.Vector3() }, uDir: { value: new THREE.Vector3(0, 1, 0) }, ...this.place },
      vertexShader: /* glsl */ `
        attribute vec4 seed; uniform float uTime; uniform vec3 uCenter; uniform vec3 uDir; varying vec2 vUv; varying float vA; varying float vS; ${INSIDE}
        void main(){
          float box = 40.0; vec2 o = uCenter.xz - box * 0.5; vec2 b = o + mod(seed.xy * box * 3.0 - o, box);
          vec3 side = normalize(cross(uDir, cameraPosition - vec3(b.x, 2.0, b.y)));
          vec3 p = vec3(b.x, 0.0, b.y) + uDir * position.y * 11.0 + side * position.x * (0.5 + seed.z * 1.3) * (1.0 + position.y * 0.5);
          vUv = vec2(position.x, position.y); vS = seed.w * 30.0;
          vA = (0.45 + 0.55 * sin(uTime * (0.16 + seed.w * 0.2) + seed.z * 40.0)) * smoothstep(20.0, 13.0, distance(b, uCenter.xz)) * step(0.5, inside(b));
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor; uniform float uAmount; uniform float uTime; varying vec2 vUv; varying float vA; varying float vS;
        void main(){
          float side = 1.0 - abs(vUv.x); float rays = 0.7 + 0.3 * sin(vUv.x * 7.0 + vS) * sin(vUv.x * 13.0 + vS * 2.0 + uTime * 0.2);
          float a = smoothstep(0.0, 0.9, side) * smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.45, vUv.y) * rays * max(vA, 0.0) * uAmount;
          gl_FragColor = vec4(uColor * a, 0.0);
        }`,
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    this.shafts = new THREE.Mesh(g, this.shaftMat);
    this.shafts.frustumCulled = false;
    this.shafts.renderOrder = 18;
    this.group.add(this.shafts);
  }

  /** Keeps mist and light inside the level. Takes over the texture. */
  setLevel(field: THREE.DataTexture, size: [number, number]): void {
    this.place.field.value?.dispose();
    this.place.field.value = field;
    this.place.size.value.set(...size);
  }

  setTheme(t: Theme): void {
    this.amount = { mist: t.air.mist[1], shafts: t.air.shafts[1] };
    this.mistMat.uniforms.uColor.value.set(t.air.mist[0]);
    this.shaftMat.uniforms.uColor.value.set(t.air.shafts[0]);
    this.shaftMat.uniforms.uDir.value.set(t.sun.dir[0] * 0.8, t.sun.dir[1], t.sun.dir[2] * 0.8).normalize();
  }

  update(time: number, x: number, z: number): void {
    const { mist, shafts } = this.amount;
    this.mist.forEach((m, i) => {
      m.visible = this.on && mist > 0;
      m.position.set(x, i ? 1.05 : 0.45, z);
    });
    this.shafts.visible = this.on && shafts > 0;
    for (const [m, a] of [[this.mistMat, mist], [this.shaftMat, shafts]] as const) {
      m.uniforms.uTime.value = time;
      m.uniforms.uCenter.value.set(x, 0, z);
      m.uniforms.uAmount.value = a;
    }
  }
}
