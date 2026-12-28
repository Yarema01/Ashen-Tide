import * as THREE from 'three';

/** Uniforms shared by every lit material and updated once per frame. */
export const shared = {
  uTime: { value: 0 },
  /** The point walls and trees must not hide. */
  uFocus: { value: new THREE.Vector3() },
  uCut: { value: 3.4 },
  uWind: { value: 0.12 },
};

export interface LitOptions {
  /** Becomes see-through between the camera and the player. */
  occlude?: boolean;
  wind?: boolean;
  /** Adds flash, dissolve and rim light, each with its own uniforms. */
  character?: boolean;
  /** Procedural surface pattern painted in world space. */
  pattern?: 'none' | 'planks' | 'stones' | 'soil' | 'sand' | 'grass';
  wall?: boolean;
  side?: THREE.Side;
}

export interface CharacterUniforms {
  uFlash: { value: number };
  uFlashColor: { value: THREE.Color };
  uDissolve: { value: number };
  uDissolveColor: { value: THREE.Color };
  uRim: { value: THREE.Color };
  uTint: { value: THREE.Color };
}

const NOISE = /* glsl */ `
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
`;

const PATTERNS: Record<NonNullable<LitOptions['pattern']>, string> = {
  none: 'return 1.0;',
  planks: /* glsl */ `
    float row = floor(p.y / 0.46); float off = h21(vec2(row, 3.1)) * 3.0;
    float col = floor((p.x + off) / 2.9);
    float w = max(fwidth(p.y), 0.004) * 1.2;
    float fy = fract(p.y / 0.46) * 0.46; float ly = smoothstep(0.0, w + 0.018, min(fy, 0.46 - fy));
    float fx = fract((p.x + off) / 2.9) * 2.9; float lx = smoothstep(0.0, w + 0.018, min(fx, 2.9 - fx));
    float grain = vnoise(vec2(p.x * 1.7 + row * 7.0, p.y * 16.0));
    return (0.78 + 0.34 * h21(vec2(row, col))) * (0.45 + 0.55 * min(lx, ly)) * (0.88 + 0.2 * grain);`,
  stones: /* glsl */ `
    float row = floor(p.y / 1.15); float off = mod(row, 2.0) * 0.75 + h21(vec2(row, 1.7)) * 0.4;
    float col = floor((p.x + off) / 1.5);
    float w = max(fwidth(p.y), 0.004) * 1.2;
    float fy = fract(p.y / 1.15) * 1.15; float ly = smoothstep(0.0, w + 0.045, min(fy, 1.15 - fy));
    float fx = fract((p.x + off) / 1.5) * 1.5; float lx = smoothstep(0.0, w + 0.045, min(fx, 1.5 - fx));
    return (0.8 + 0.32 * h21(vec2(row, col))) * (0.5 + 0.5 * min(lx, ly)) * (0.88 + 0.22 * vnoise(p * 3.0));`,
  soil: /* glsl */ `
    float a = vnoise(p * 0.9) * 0.5 + vnoise(p * 3.1) * 0.3 + vnoise(p * 9.0) * 0.2;
    float vein = smoothstep(0.09, 0.0, abs(vnoise(p * 0.55 + 7.0) - 0.5));
    return (0.72 + 0.5 * a) * (1.0 - 0.3 * vein);`,
  sand: /* glsl */ `
    float r = sin((p.x * 0.75 + p.y * 0.4) * 5.0 + vnoise(p * 0.5) * 9.0);
    return 0.93 + 0.05 * r * smoothstep(0.35, 0.7, vnoise(p * 0.23)) + 0.1 * (vnoise(p * 2.4) - 0.5) + 0.07 * (vnoise(p * 14.0) - 0.5);`,
  grass: /* glsl */ `
    return 0.8 + 0.28 * vnoise(p * 0.7) + 0.16 * (vnoise(p * vec2(9.0, 5.0)) - 0.3);`,
};

/** Lambert shading with vertex colours plus the few extras the game needs. */
export function makeLit(o: LitOptions = {}): THREE.MeshLambertMaterial {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: o.side ?? THREE.FrontSide });
  const own: CharacterUniforms | null = o.character
    ? {
        uFlash: { value: 0 },
        uFlashColor: { value: new THREE.Color(1, 1, 1) },
        uDissolve: { value: 0 },
        uDissolveColor: { value: new THREE.Color(0.5, 0.9, 1) },
        uRim: { value: new THREE.Color(0.1, 0.13, 0.16) },
        uTint: { value: new THREE.Color(0, 0, 0) },
      }
    : null;
  mat.userData.own = own;
  const pattern = o.pattern && o.pattern !== 'none' ? o.pattern : null;

  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, shared, own ?? {});
    sh.vertexShader = sh.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute float glow; varying float vGlow; varying vec3 vWorldP;
        ${o.wind ? 'attribute float sway; uniform float uTime; uniform float uWind;' : ''}`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vGlow = glow;
        ${
          o.wind
            ? `#ifdef USE_INSTANCING
                 float ph = instanceMatrix[3][0] * 0.35 + instanceMatrix[3][2] * 0.27;
               #else
                 float ph = 0.0;
               #endif
               float gust = sin(uTime * 1.3 + ph) * 0.6 + sin(uTime * 2.9 + ph * 2.3) * 0.4;
               transformed.x += gust * sway * uWind; transformed.z += gust * 0.6 * sway * uWind;`
            : ''
        }`,
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec4 wp4 = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          wp4 = instanceMatrix * wp4;
        #endif
        vWorldP = (modelMatrix * wp4).xyz;`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying float vGlow; varying vec3 vWorldP;
        ${o.occlude ? 'uniform vec3 uFocus; uniform float uCut;' : ''}
        ${own ? 'uniform float uFlash; uniform vec3 uFlashColor; uniform float uDissolve; uniform vec3 uDissolveColor; uniform vec3 uRim; uniform vec3 uTint;' : ''}
        ${pattern || own ? NOISE : ''}
        ${pattern ? `float surface(vec2 p){ ${PATTERNS[pattern]} }` : ''}
        ${
          o.occlude
            ? `float bayer(vec2 p){ ivec2 i = ivec2(mod(p, 4.0));
                 int v = i.x + i.y * 4;
                 float t[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
                 return (t[v] + 0.5) / 16.0; }`
            : ''
        }`,
      )
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
        ${
          o.occlude
            ? `{
                vec3 axis = uFocus - cameraPosition; float len = length(axis); axis /= len;
                vec3 rel = vWorldP - cameraPosition; float along = dot(rel, axis);
                float off = length(rel - axis * along);
                float hole = (1.0 - smoothstep(uCut * 0.6, uCut, off)) * smoothstep(len - 0.2, len - 1.4, along) * smoothstep(0.25, 0.8, vWorldP.y);
                if (hole * 0.9 > bayer(gl_FragCoord.xy)) discard;
              }`
            : ''
        }
        ${
          own
            ? `float burn = 0.0;
              if (uDissolve > 0.0) {
                float n = vnoise(vWorldP.xz * 5.0 + vWorldP.y * 4.0) * 0.7 + vnoise(vWorldP.xy * 11.0) * 0.3;
                float edge = n - uDissolve * 1.15 + 0.08;
                if (edge < 0.0) discard;
                burn = 1.0 - smoothstep(0.0, 0.12, edge);
              }`
            : ''
        }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        ${pattern ? (o.wall ? 'diffuseColor.rgb *= surface(vec2(vWorldP.x + vWorldP.z, vWorldP.y));' : 'diffuseColor.rgb *= surface(vWorldP.xz);') : ''}
        ${own ? 'diffuseColor.rgb = mix(diffuseColor.rgb, uTint, max(uTint.r, max(uTint.g, uTint.b)) * 0.55);' : ''}`,
      )
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vGlow;`)
      .replace(
        '#include <opaque_fragment>',
        `${
          own
            ? `float rim = pow(1.0 - saturate(dot(normalize(normal), normalize(vViewPosition))), 2.5);
              outgoingLight += uRim * rim;
              outgoingLight = mix(outgoingLight, uFlashColor, uFlash);
              outgoingLight += uDissolveColor * burn * 3.0;`
            : ''
        }
        #include <opaque_fragment>`,
      );
  };
  mat.customProgramCacheKey = () => JSON.stringify(o);
  return mat;
}

const litCache = new Map<string, THREE.MeshLambertMaterial>();
/** Shared instance for scenery that never changes its uniforms. */
export function sceneryMaterial(o: LitOptions): THREE.MeshLambertMaterial {
  const key = JSON.stringify(o);
  let m = litCache.get(key);
  if (!m) {
    m = makeLit(o);
    litCache.set(key, m);
  }
  return m;
}
