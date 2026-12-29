import * as THREE from 'three';
import { RELIEF, SURFACES, TILE, type Surface } from './surfaces';

/** Uniforms shared by every lit material and updated once per frame. */
export const shared = {
  uTime: { value: 0 },
  /** The point walls and trees must not hide. */
  uFocus: { value: new THREE.Vector3() },
  uCut: { value: 3.4 },
  uWind: { value: 0.12 },
  /** All surface textures, painted once by `bakeSurfaces`. */
  uSurf: { value: null as THREE.DataArrayTexture | null },
  /** Strength of the relief; 0 turns it off on low quality. */
  uBump: { value: 1 },
  /** What settles on top of things: moss, sand or ash. The fourth number is how much. */
  /** Shadows of passing clouds. */
  uClouds: { value: 0 },
  uSettle: { value: new THREE.Vector4(0.4, 0.45, 0.3, 0) },
};

export interface LitOptions {
  /** Becomes see-through between the camera and the player. */
  occlude?: boolean;
  wind?: boolean;
  /** Adds flash, dissolve and rim light, each with its own uniforms. */
  character?: boolean;
  /** Surface texture laid over the world: ground, walls and cliffs. Without it, parts use the texture they were built with. */
  pattern?: Surface;
  /** Outdoor ground that is dark and wet along the water. */
  wet?: boolean;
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

/** Picks the flat direction closest to a triangle's own, so that textures on walls are never stretched. */
const PROJECT = /* glsl */ `
vec3 faceNormal(vec3 p){ return normalize(cross(dFdx(p), dFdy(p))); }
vec2 along(vec3 p, vec3 n){
  vec2 a = abs(n.xz); float d1 = abs(n.x + n.z) * 0.7071; float d2 = abs(n.x - n.z) * 0.7071;
  float u = a.y >= max(a.x, max(d1, d2)) ? p.x : a.x >= max(d1, d2) ? p.z : d1 > d2 ? (p.x - p.z) * 0.7071 : (p.x + p.z) * 0.7071;
  return vec2(u, p.y); }
vec3 bump(vec3 pos, vec3 n, vec2 dh, float side){
  vec3 sx = dFdx(pos), sy = dFdy(pos); vec3 r1 = cross(sy, n), r2 = cross(n, sx); float det = dot(sx, r1) * side;
  return normalize(abs(det) * n - sign(det) * (dh.x * r1 + dh.y * r2)); }
`;

const f1 = (n: number): string => n.toFixed(4);

/** Ground, walls and cliffs, textured by their place in the world. Loose ground mixes two sizes so no repeat shows. */
function worldSurface(o: LitOptions, name: Surface): string {
  const loose = name === 'sand' || name === 'grass' || name === 'soil' || name === 'strata' || name === 'stone';
  const layer = f1(SURFACES.indexOf(name));
  const tile = f1(TILE[name]);
  return `
    vec4 surfaceAt(vec2 p, float mixer){
      vec4 a = texture(uSurf, vec3(p / ${tile}, ${layer}));
      ${loose ? `vec4 b = texture(uSurf, vec3(mat2(0.8, 0.6, -0.6, 0.8) * p / ${f1(TILE[name] * 1.37)} + 0.37, ${layer})); a = mix(a, b, mixer);` : ''}
      return a; }
    vec2 surfaceUv(vec3 w){ vec3 n = faceNormal(w); ${o.wall ? 'return along(w, n);' : name === 'strata' ? 'return abs(n.y) > 0.86 ? w.xz : along(w, n);' : 'return w.xz;'} }
  `;
}

/** Lambert shading with vertex colours plus the few extras the game needs. */
export function makeLit(o: LitOptions = {}, share?: CharacterUniforms): THREE.MeshLambertMaterial {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: o.side ?? THREE.FrontSide });
  const own: CharacterUniforms | null = o.character
    ? share ?? {
        uFlash: { value: 0 },
        uFlashColor: { value: new THREE.Color(1, 1, 1) },
        uDissolve: { value: 0 },
        uDissolveColor: { value: new THREE.Color(0.5, 0.9, 1) },
        uRim: { value: new THREE.Color(0.1, 0.13, 0.16) },
        uTint: { value: new THREE.Color(0, 0, 0) },
      }
    : null;
  mat.userData.own = own;
  const pattern = o.pattern ?? null;

  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, shared, own ?? {});
    sh.vertexShader = sh.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute float glow; varying float vGlow; varying vec3 vWorldP;
        ${pattern ? '' : 'attribute vec4 surf; varying vec4 vSurf;'}
        ${o.wind ? 'attribute float sway; uniform float uTime; uniform float uWind;' : ''}`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vGlow = glow;
        ${pattern ? '' : 'vSurf = surf;'}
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
        uniform highp sampler2DArray uSurf; uniform float uBump; uniform vec4 uSettle; uniform float uClouds; uniform float uTime;
        ${pattern ? 'vec2 sP; float sMix;' : 'varying vec4 vSurf; vec2 sP; float sLayer;'}
        ${o.occlude ? 'uniform vec3 uFocus; uniform float uCut;' : ''}
        ${own ? 'uniform float uFlash; uniform vec3 uFlashColor; uniform float uDissolve; uniform vec3 uDissolveColor; uniform vec3 uRim; uniform vec3 uTint;' : ''}
        ${NOISE}
        ${PROJECT}
        ${pattern ? worldSurface(o, pattern) : `const float RELIEF[5] = float[5](${SURFACES.slice(0, 5).map((n) => f1(RELIEF[n])).join(', ')}); const float TILE[5] = float[5](${SURFACES.slice(0, 5).map((n) => f1(TILE[n])).join(', ')});`}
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
        ${
          pattern
            ? `{
                sP = surfaceUv(vWorldP); sMix = smoothstep(0.36, 0.64, vnoise(sP * 0.23 + 11.0));
                diffuseColor.rgb *= surfaceAt(sP, sMix).rgb * 2.0;
                float big = vnoise(sP * 0.11 + 3.0) * 0.6 + vnoise(sP * 0.37) * 0.4;
                diffuseColor.rgb *= (0.84 + 0.32 * big) * mix(vec3(1.0), vec3(1.07, 1.0, 0.88), vnoise(sP * 0.07 + 40.0));
                ${o.wall ? 'diffuseColor.rgb = mix(diffuseColor.rgb, uSettle.rgb * 0.5, uSettle.a * smoothstep(1.1, 0.0, vWorldP.y + (vnoise(sP * 1.7) - 0.5) * 1.4) * 0.55);' : ''}
                ${o.wet ? 'diffuseColor.rgb *= mix(vec3(1.0), vec3(0.56, 0.6, 0.64), smoothstep(0.02, -0.3, vWorldP.y + (vnoise(sP * 0.8) - 0.5) * 0.12));' : ''}
              }`
            : `sLayer = floor(vSurf.w + 0.5) - 2.0;
              if (sLayer >= 0.0) {
                vec3 ln = abs(faceNormal(vSurf.xyz));
                sP = (ln.y > max(ln.x, ln.z) ? vSurf.xz : ln.x > ln.z ? vSurf.zy : vSurf.xy) / TILE[int(sLayer)];
                diffuseColor.rgb *= mix(vec3(1.0), texture(uSurf, vec3(sP, sLayer)).rgb * 2.0, ${own ? '0.62' : '0.9'});
              }
              ${
                own
                  ? ''
                  : `if (vGlow < 0.05) {
                      // Dust and moss lie on what faces up, and things are darker where they meet the ground.
                      float up = smoothstep(0.55, 0.95, abs(faceNormal(vWorldP).y));
                      float lies = sLayer < 0.0 || sLayer > 1.5 ? 0.0 : up * uSettle.a * smoothstep(0.4, 0.8, vnoise(vWorldP.xz * 2.3 + vWorldP.y) * 0.5 + vnoise(vWorldP.xz * 6.0) * 0.3 + vnoise(vWorldP.xz * 15.0) * 0.2);
                      diffuseColor.rgb = mix(diffuseColor.rgb, uSettle.rgb, lies);
                      diffuseColor.rgb *= 0.66 + 0.34 * smoothstep(-0.05, 0.55, vWorldP.y);
                    }`
              }`
        }
        ${own ? 'diffuseColor.rgb = mix(diffuseColor.rgb, uTint, max(uTint.r, max(uTint.g, uTint.b)) * 0.55);' : ''}`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        ${
          pattern
            ? `if (uBump > 0.0) {
                vec2 dx = dFdx(sP), dy = dFdy(sP); float h0 = surfaceAt(sP, sMix).a;
                normal = bump(-vViewPosition, normal, vec2(surfaceAt(sP + dx, sMix).a - h0, surfaceAt(sP + dy, sMix).a - h0) * ${f1(RELIEF[pattern])} * uBump, faceDirection);
              }`
            : `if (uBump > 0.0 && sLayer >= 0.0) {
                vec2 dx = dFdx(sP), dy = dFdy(sP); float h0 = texture(uSurf, vec3(sP, sLayer)).a;
                normal = bump(-vViewPosition, normal, vec2(texture(uSurf, vec3(sP + dx, sLayer)).a - h0, texture(uSurf, vec3(sP + dy, sLayer)).a - h0) * RELIEF[int(sLayer)] * uBump, faceDirection);
              }`
        }`,
      )
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vGlow;`)
      .replace(
        '#include <opaque_fragment>',
        `if (uClouds > 0.0) { vec2 q = vWorldP.xz * 0.055 + uTime * vec2(0.028, 0.016); outgoingLight *= 1.0 - uClouds * smoothstep(0.42, 0.66, vnoise(q) * 0.7 + vnoise(q * 2.7 + 5.0) * 0.3); }
        ${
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
