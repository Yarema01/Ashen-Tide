import * as THREE from 'three';
import type { Theme } from './themes';

const VERT = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

// ---------------------------------------------------------------- numbers to tune
/** How dark the soft shadow is where things touch each other or the ground. */
const CONTACT = 0.85;
/** How far that shadow reaches, in metres. */
const CONTACT_RADIUS = 0.55;
/** Extra colour strength on top of each place's own. */
const COLOUR = 1.04;

/** Scene to HDR target, bloom chain, then one grading pass to the screen. */
export class Post {
  private scene: THREE.WebGLRenderTarget;
  private down: THREE.WebGLRenderTarget[] = [];
  private up: THREE.WebGLRenderTarget[] = [];
  private readonly quad: THREE.Mesh;
  private readonly quadScene = new THREE.Scene();
  private readonly cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly downMat: THREE.ShaderMaterial;
  private readonly upMat: THREE.ShaderMaterial;
  private readonly finalMat: THREE.ShaderMaterial;
  private width = 1;
  private height = 1;
  bloomOn = true;

  /** Values the game animates. */
  readonly fx = { hurt: 0, death: 0, tide: 0, fade: 1, white: 0, low: 0 };

  constructor(
    private readonly gl: THREE.WebGLRenderer,
    private samples: number,
  ) {
    this.scene = this.makeScene(1, 1);
    this.downMat = new THREE.ShaderMaterial({
      uniforms: { tex: { value: null }, texel: { value: new THREE.Vector2() }, first: { value: 0 } },
      vertexShader: VERT,
      fragmentShader: /* glsl */ `
        uniform sampler2D tex; uniform vec2 texel; uniform float first; varying vec2 vUv;
        void main(){
          vec3 c = texture2D(tex, vUv).rgb * 4.0;
          c += texture2D(tex, vUv + texel * vec2(-1., -1.)).rgb + texture2D(tex, vUv + texel * vec2(1., -1.)).rgb;
          c += texture2D(tex, vUv + texel * vec2(-1., 1.)).rgb + texture2D(tex, vUv + texel * vec2(1., 1.)).rgb;
          c /= 8.0;
          if (first > 0.5) { c = min(c, vec3(12.0)); float l = max(c.r, max(c.g, c.b)); c *= smoothstep(0.85, 1.7, l); }
          gl_FragColor = vec4(c, 1.0);
        }`,
      depthTest: false, depthWrite: false,
    });
    this.upMat = new THREE.ShaderMaterial({
      uniforms: { tex: { value: null }, base: { value: null }, texel: { value: new THREE.Vector2() } },
      vertexShader: VERT,
      fragmentShader: /* glsl */ `
        uniform sampler2D tex; uniform sampler2D base; uniform vec2 texel; varying vec2 vUv;
        void main(){
          vec3 c = texture2D(tex, vUv).rgb * 4.0;
          c += (texture2D(tex, vUv + texel * vec2(-1., 0.)).rgb + texture2D(tex, vUv + texel * vec2(1., 0.)).rgb
              + texture2D(tex, vUv + texel * vec2(0., -1.)).rgb + texture2D(tex, vUv + texel * vec2(0., 1.)).rgb) * 2.0;
          c += texture2D(tex, vUv + texel * vec2(-1., -1.)).rgb + texture2D(tex, vUv + texel * vec2(1., -1.)).rgb
             + texture2D(tex, vUv + texel * vec2(-1., 1.)).rgb + texture2D(tex, vUv + texel * vec2(1., 1.)).rgb;
          gl_FragColor = vec4(c / 16.0 * 0.85 + texture2D(base, vUv).rgb, 1.0);
        }`,
      depthTest: false, depthWrite: false,
    });
    this.finalMat = new THREE.ShaderMaterial({
      uniforms: {
        tex: { value: null }, bloom: { value: null }, depth: { value: null }, uAo: { value: 0 }, uTexel: { value: new THREE.Vector2() }, uNearFar: { value: new THREE.Vector2(0.1, 100) }, uProj: { value: 2 }, uBloom: { value: 0.6 }, uTint: { value: new THREE.Vector3(1, 1, 1) },
        uSat: { value: 1 }, uContrast: { value: 1 }, uExposure: { value: 1 }, uVignette: { value: 0.3 }, uTime: { value: 0 },
        uHurt: { value: 0 }, uDeath: { value: 0 }, uTide: { value: 0 }, uFade: { value: 1 }, uWhite: { value: 0 }, uLow: { value: 0 }, uAspect: { value: 1.7 },
      },
      vertexShader: VERT,
      fragmentShader: /* glsl */ `
        uniform sampler2D tex; uniform sampler2D bloom; uniform sampler2D depth; uniform float uAo; uniform vec2 uTexel; uniform vec2 uNearFar; uniform float uProj; uniform float uBloom; uniform vec3 uTint; uniform float uSat; uniform float uContrast;
        uniform float uExposure; uniform float uVignette; uniform float uTime; uniform float uHurt; uniform float uDeath; uniform float uTide;
        uniform float uFade; uniform float uWhite; uniform float uLow; uniform float uAspect; varying vec2 vUv;
        vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
        float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float dist(vec2 uv){ return uNearFar.x * uNearFar.y / (uNearFar.y - texture2D(depth, uv).r * (uNearFar.y - uNearFar.x)); }
        // Darkens creases. Samples come in opposite pairs, so that flat ground never shades itself.
        float contact(vec2 uv){
          float z = dist(uv);
          float reach = ${CONTACT_RADIUS.toFixed(2)} * uProj * 0.5 / z;
          // An even pattern of turns: much less grainy than plain random numbers.
          float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832;
          float sum = 0.0;
          for (int i = 0; i < 14; i++) {
            float a = turn + float(i) * 2.39996;
            float r = reach * (0.25 + 0.75 * (float(i) + 0.5) / 14.0);
            vec2 o = vec2(cos(a) * r * uTexel.x / uTexel.y, sin(a) * r);
            float z1 = dist(uv + o), z2 = dist(uv - o);
            float bend = (2.0 / z) - 1.0 / z1 - 1.0 / z2;
            float near = smoothstep(1.6, 0.6, max(z - z1, z - z2));
            sum += clamp(-bend * z * z * 0.5 / ${CONTACT_RADIUS.toFixed(2)} - 0.03, 0.0, 1.0) * near;
          }
          return clamp(1.0 - sum / 14.0 * 2.0 * ${CONTACT.toFixed(2)}, 0.35, 1.0);
        }
        void main(){
          vec2 c = vUv - 0.5;
          float edge = dot(c, c) * 2.0;
          vec2 shift = c * edge * (0.006 * uHurt + 0.01 * uTide);
          vec3 col = uTide + uHurt > 0.01
            ? vec3(texture2D(tex, vUv + shift).r, texture2D(tex, vUv).g, texture2D(tex, vUv - shift).b)
            : texture2D(tex, vUv).rgb;
          if (uAo > 0.0) col *= contact(vUv);
          col += texture2D(bloom, vUv).rgb * uBloom;
          col = aces(col * uExposure * 0.92) * uTint;
          float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
          float sat = uSat * ${COLOUR.toFixed(2)} * (1.0 - 0.85 * uDeath) * (1.0 - 0.45 * uTide);
          col = mix(vec3(l), col, sat);
          col = mix(col, col * vec3(0.78, 1.02, 1.12), uTide * 0.8);
          col = min(pow(max(col, vec3(1e-4)) / 0.2, vec3(uContrast)) * 0.2, vec3(1.0));
          float vig = smoothstep(0.25, 1.05, length(c * vec2(uAspect * 0.62, 1.0)) * 1.45);
          col *= 1.0 - vig * (uVignette + 0.35 * uDeath + 0.25 * uTide);
          float pulse = 0.65 + 0.35 * sin(uTime * 5.0);
          col = mix(col, vec3(0.55, 0.02, 0.02), vig * clamp(uHurt * 0.42 + uLow * 0.36 * pulse, 0.0, 0.6));
          col = mix(col, vec3(1.0, 0.97, 0.88), uWhite);
          col *= 1.0 - uFade;
          col = mix(col * 12.92, 1.055 * pow(max(col, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, col));
          col += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * 0.012;
          gl_FragColor = vec4(col, 1.0);
        }`,
      depthTest: false, depthWrite: false,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.finalMat);
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);
  }

  private makeScene(w: number, h: number): THREE.WebGLRenderTarget {
    return new THREE.WebGLRenderTarget(w, h, { depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType), type: THREE.HalfFloatType, samples: this.samples, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  }

  /** Set from the settings: 1 is the picture as it was made. */
  brightness = 1;
  /** 0..1, how much of a white flash is shown. */
  flashes = 1;
  private exposure = 1;

  setTheme(t: Theme): void {
    const u = this.finalMat.uniforms;
    u.uBloom.value = t.bloom;
    u.uTint.value.set(...t.grade.tint);
    u.uSat.value = t.grade.saturation;
    u.uContrast.value = t.grade.contrast;
    this.exposure = t.grade.exposure;
    u.uVignette.value = t.grade.vignette;
  }

  setSamples(n: number): void {
    if (n === this.samples) return;
    this.samples = n;
    this.resize(this.width, this.height);
  }

  resize(w: number, h: number): void {
    this.width = Math.max(2, Math.floor(w));
    this.height = Math.max(2, Math.floor(h));
    this.scene.dispose();
    this.scene = this.makeScene(this.width, this.height);
    [...this.down, ...this.up].forEach((r) => r.dispose());
    this.down = [];
    this.up = [];
    let sw = this.width;
    let sh = this.height;
    for (let i = 0; i < 6; i++) {
      sw = Math.max(2, sw >> 1);
      sh = Math.max(2, sh >> 1);
      const opt = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter } as const;
      this.down.push(new THREE.WebGLRenderTarget(sw, sh, opt));
      if (i < 5) this.up.push(new THREE.WebGLRenderTarget(sw, sh, opt));
    }
    this.finalMat.uniforms.uAspect.value = this.width / this.height;
  }

  private pass(mat: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null): void {
    this.quad.material = mat;
    this.gl.setRenderTarget(target);
    this.gl.render(this.quadScene, this.cam);
  }

  render(scene: THREE.Scene, camera: THREE.Camera, time: number): void {
    const { gl } = this;
    gl.setRenderTarget(this.scene);
    gl.render(scene, camera);
    const auto = gl.autoClear;
    gl.autoClear = false;
    const u = this.finalMat.uniforms;
    if (this.bloomOn) {
      let src: THREE.WebGLRenderTarget = this.scene;
      this.down.forEach((d, i) => {
        const m = this.downMat.uniforms;
        m.tex.value = src.texture;
        m.texel.value.set(1 / src.width, 1 / src.height);
        m.first.value = i === 0 ? 1 : 0;
        this.pass(this.downMat, d);
        src = d;
      });
      for (let i = 4; i >= 0; i--) {
        const m = this.upMat.uniforms;
        m.tex.value = src.texture;
        m.base.value = this.down[i].texture;
        m.texel.value.set(1 / src.width, 1 / src.height);
        this.pass(this.upMat, this.up[i]);
        src = this.up[i];
      }
      u.bloom.value = this.up[0].texture;
    } else u.bloom.value = null;
    u.tex.value = this.scene.texture;
    u.depth.value = this.scene.depthTexture;
    // Goes off together with bloom on low quality.
    u.uAo.value = this.bloomOn ? 1 : 0;
    u.uTexel.value.set(1 / this.width, 1 / this.height);
    const p = camera as THREE.PerspectiveCamera;
    u.uNearFar.value.set(p.near, p.far);
    u.uProj.value = p.projectionMatrix.elements[5];
    u.uTime.value = time % 1000;
    u.uHurt.value = this.fx.hurt;
    u.uDeath.value = this.fx.death;
    u.uTide.value = this.fx.tide;
    u.uFade.value = this.fx.fade;
    u.uWhite.value = this.fx.white * this.flashes;
    u.uExposure.value = this.exposure * this.brightness;
    u.uLow.value = this.fx.low;
    this.pass(this.finalMat, null);
    gl.autoClear = auto;
  }

  get target(): THREE.WebGLRenderTarget {
    return this.scene;
  }
}
