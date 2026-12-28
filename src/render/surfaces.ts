import * as THREE from 'three';

/** Surface textures. The order is the layer in the texture array. */
export const SURFACES = ['wood', 'stone', 'cloth', 'metal', 'leaf', 'planks', 'flags', 'soil', 'sand', 'grass', 'strata', 'masonry'] as const;
export type Surface = (typeof SURFACES)[number];

/** Metres covered by one repeat. */
export const TILE: Record<Surface, number> = { wood: 1.6, stone: 2.6, cloth: 0.9, metal: 1.1, leaf: 1.4, planks: 4, flags: 4.4, soil: 4, sand: 4.6, grass: 3.6, strata: 6, masonry: 4 };
/** Height of the relief in metres. */
export const RELIEF: Record<Surface, number> = { wood: 0.014, stone: 0.04, cloth: 0.006, metal: 0.005, leaf: 0.03, planks: 0.03, flags: 0.05, soil: 0.07, sand: 0.035, grass: 0.022, strata: 0.16, masonry: 0.07 };

const SIZE = 512;

/** Every noise here repeats after a whole number of cells, so the tiles have no seams. */
const COMMON = /* glsl */ `
  uint hu(ivec2 q, int s){ uvec2 u = uvec2(q + s * 71) * uvec2(1597334673u, 3812015801u); uint n = (u.x ^ u.y) * 1597334673u; n ^= n >> 15; return n * 2246822519u; }
  float hs(vec2 c, vec2 per, int s){ return float(hu(ivec2(mod(c, per)), s) >> 8) / 16777215.0; }
  float ns(vec2 p, vec2 per, int s){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.);
    return mix(mix(hs(i, per, s), hs(i + vec2(1,0), per, s), f.x), mix(hs(i + vec2(0,1), per, s), hs(i + vec2(1,1), per, s), f.x), f.y); }
  float fb(vec2 u, vec2 f, int s){ float a = 0.0, k = 0.5; for (int i = 0; i < 5; i++) { a += k * ns(u * f, f, s + i); f *= 2.0; k *= 0.5; } return a / 0.97; }
  // Distance to the nearest and second nearest point, and that cell's own random number.
  vec3 vo(vec2 p, vec2 per, int s){ vec2 i = floor(p), f = fract(p); vec3 r = vec3(9.0, 9.0, 0.0);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y); vec2 o = vec2(hs(i + g, per, s), hs(i + g, per, s + 1)); float d = length(g + o - f);
      if (d < r.x) r = vec3(d, r.x, hs(i + g, per, s + 2)); else if (d < r.y) r.y = d; }
    return r; }
  float cracks(vec2 u, vec2 f, int s, float w){ vec2 q = u * f + (fb(u, f, s + 9) - 0.5) * 1.1; vec3 v = vo(q, f, s); return smoothstep(w, 0.0, v.y - v.x); }
  // Blocks in rows: x = distance to the joint in metres, yz = random numbers of the block, w = how far up the block.
  vec4 blocks(vec2 u, float rows, float cols, float size, int s){
    float row = floor(u.y * rows); float x = fract(u.x + hs(vec2(row, 3.0), vec2(rows, 97.0), s)) * cols; float col = floor(x);
    vec2 cell = vec2(fract(x), fract(u.y * rows)); vec2 half2 = 0.5 * size / vec2(cols, rows);
    vec2 id = vec2(col, row); float r1 = hs(id, vec2(cols, rows), s + 1); float r2 = hs(id, vec2(cols, rows), s + 2);
    vec2 e = half2 - abs(cell - 0.5) * 2.0 * half2; e += (fb(u, vec2(14.0), s + 5) - 0.5) * 0.05;
    float round2 = 0.09; vec2 c = max(round2 - e, 0.0); float d = min(min(e.x, e.y), round2 - length(c));
    return vec4(d, r1, r2, cell.y); }
`;

const LAYERS: Record<Surface, string> = {
  wood: /* glsl */ `
    float w = fb(u, vec2(5.0, 2.0), 1); float g = ns(vec2(u.x * 40.0 + w * 9.0, u.y * 3.0), vec2(40.0, 3.0), 2); float f = ns(vec2(u.x * 150.0 + w * 9.0, u.y * 7.0), vec2(150.0, 7.0), 3);
    float split = smoothstep(0.07, 0.0, abs(ns(vec2(u.x * 12.0 + w * 4.0, u.y * 2.0), vec2(12.0, 2.0), 4) - 0.5)) * smoothstep(0.45, 0.7, ns(u * vec2(6.0, 5.0), vec2(6.0, 5.0), 5));
    vec3 k = vo(u * vec2(4.0, 2.0), vec2(4.0, 2.0), 6); float knot = step(0.72, k.z) * smoothstep(0.16, 0.05, k.x);
    c = vec3(0.7 + 0.42 * g + 0.2 * f) * mix(vec3(0.92, 0.98, 1.04), vec3(1.1, 1.0, 0.86), w); c *= 1.0 - 0.55 * split - 0.4 * knot; h = 0.35 * g + 0.35 * f + 0.3 - 0.5 * split;`,
  stone: /* glsl */ `
    float a = fb(u, vec2(4.0), 1); float b = fb(u, vec2(17.0), 7); float k = cracks(u, vec2(4.0), 13, 0.05); float pit = smoothstep(0.3, 0.12, ns(u * 46.0, vec2(46.0), 3));
    float lichen = smoothstep(0.62, 0.74, fb(u, vec2(7.0), 21)) * (0.6 + 0.4 * ns(u * 60.0, vec2(60.0), 4));
    c = vec3(0.62 + 0.5 * a + 0.26 * b) * mix(vec3(0.94, 0.99, 1.06), vec3(1.07, 1.0, 0.92), fb(u, vec2(3.0), 31)); c = mix(c, vec3(1.2, 1.22, 0.92), lichen * 0.4); c *= 1.0 - 0.45 * k - 0.22 * pit; h = 0.6 * a + 0.4 * b - 0.35 * k - 0.2 * pit;`,
  cloth: /* glsl */ `
    float t = sin(u.x * 6.2832 * 44.0) * sin(u.y * 6.2832 * 44.0); float a = fb(u, vec2(3.0, 2.0), 1); float s = ns(vec2(u.x * 70.0, u.y * 5.0), vec2(70.0, 5.0), 2);
    c = vec3(0.78 + 0.34 * a + 0.08 * t + 0.1 * s) * mix(vec3(1.0), vec3(1.06, 1.0, 0.9), smoothstep(0.5, 0.75, fb(u, vec2(4.0), 9))); h = 0.4 + 0.3 * t + 0.3 * a;`,
  metal: /* glsl */ `
    float a = fb(u, vec2(3.0), 1); float s1 = smoothstep(0.75, 0.95, ns(vec2(u.x * 5.0 + u.y * 3.0, u.y * 90.0), vec2(5.0, 90.0), 2)); float s2 = smoothstep(0.8, 0.95, ns(vec2(u.x * 80.0, u.y * 4.0 + u.x * 4.0), vec2(80.0, 4.0), 3));
    float rust = smoothstep(0.58, 0.74, fb(u, vec2(5.0), 11)); c = vec3(0.82 + 0.3 * a + 0.22 * s1 + 0.18 * s2); c = mix(c, vec3(1.08, 0.82, 0.62), rust * 0.6); h = 0.5 + 0.3 * a - 0.2 * max(s1, s2) + 0.2 * rust;`,
  leaf: /* glsl */ `
    float t = fb(u, vec2(4.0), 9); float w = fb(u, vec2(6.0), 2); vec2 q = u + (w - 0.5) * 0.12;
    float a = ns(q * vec2(30.0, 13.0), vec2(30.0, 13.0), 1); float b = ns(q.yx * vec2(26.0, 11.0) + 0.5, vec2(26.0, 11.0), 3); float l = max(a, b * 0.95);
    c = vec3(0.62 + 0.5 * smoothstep(0.25, 0.9, l) + 0.16 * t) * mix(vec3(0.92, 0.99, 1.02), vec3(1.14, 1.05, 0.8), smoothstep(0.45, 0.95, l) * 0.6 + t * 0.4); h = 0.7 * smoothstep(0.2, 0.9, l) + 0.3 * t;`,
  planks: /* glsl */ `
    float row = floor(u.y * 8.0); float x = fract(u.x + hs(vec2(row, 1.0), vec2(8.0, 9.0), 1)) * 2.0; vec2 id = vec2(floor(x), row); vec2 per = vec2(2.0, 8.0); float r = hs(id, per, 2), r2 = hs(id, per, 3);
    vec2 cell = vec2(fract(x) * 2.0, fract(u.y * 8.0) * 0.5); vec2 e = min(cell, vec2(2.0, 0.5) - cell); float w = fb(u, vec2(3.0, 9.0), 4);
    e -= (ns(u * vec2(40.0, 8.0), vec2(40.0, 8.0), 5) - 0.5) * 0.012; float gap = smoothstep(0.022, 0.006, min(e.x, e.y));
    float g = ns(vec2(u.x * 5.0 + r * 5.0, u.y * 88.0 + w * 7.0), vec2(5.0, 88.0), 6); float f = ns(vec2(u.x * 14.0, u.y * 230.0 + w * 7.0), vec2(14.0, 230.0), 7);
    vec2 np = vec2(e.x - 0.07, abs(cell.y - 0.25) - 0.14); float nail = smoothstep(0.02, 0.012, length(np)); float worn = smoothstep(0.5, 0.8, fb(u, vec2(5.0), 8)); float stain = smoothstep(0.55, 0.75, fb(u, vec2(3.0), 15));
    c = vec3(0.62 + 0.42 * r) * mix(vec3(0.93, 1.0, 1.06), vec3(1.1, 1.0, 0.88), r2) * (0.76 + 0.32 * g + 0.16 * f); c *= 1.0 + 0.16 * worn - 0.24 * stain; c *= 1.0 - 0.8 * gap; c = mix(c, vec3(0.42, 0.4, 0.42), nail * 0.8);
    h = 0.55 + 0.1 * r + 0.16 * g + 0.1 * f + 0.1 * smoothstep(0.0, 0.08, min(e.x, e.y)) - 0.6 * gap - 0.1 * nail;`,
  flags: /* glsl */ `
    vec4 b = blocks(u, 4.0, 3.0, 4.4, 1); float a = fb(u, vec2(9.0), 9); float d = smoothstep(0.012, 0.06, b.x); float k = cracks(u, vec2(3.0), 21, 0.022) * step(0.76, b.z); float moss = fb(u, vec2(5.0), 41);
    c = vec3(0.68 + 0.34 * b.y) * mix(vec3(0.92, 0.98, 1.08), vec3(1.1, 1.0, 0.88), b.z) * (0.72 + 0.5 * a); c *= 1.0 + 0.16 * smoothstep(0.13, 0.05, b.x) * d; c *= 1.0 - 0.5 * k;
    vec3 joint = mix(vec3(0.42, 0.4, 0.4), vec3(0.5, 0.62, 0.34), smoothstep(0.38, 0.6, moss)); c = mix(joint * (0.7 + 0.5 * a), c, d); c = mix(c, vec3(0.62, 0.76, 0.44) * (0.6 + 0.7 * a), smoothstep(0.62, 0.78, moss) * 0.6);
    h = d * (0.6 + 0.15 * b.y) + 0.25 * a - 0.3 * k;`,
  soil: /* glsl */ `
    float a = fb(u, vec2(5.0), 1); float b = fb(u, vec2(22.0), 8); vec3 p = vo(u * 17.0, vec2(17.0), 3); float ps = 0.06 + 0.24 * pow(fract(p.z * 61.0), 2.0); float s = step(0.84, p.z) * smoothstep(ps, ps * 0.75, p.x);
    vec2 q = u * vec2(3.0) + (a - 0.5) * 1.6; float root = smoothstep(0.035, 0.0, abs(ns(q, vec2(3.0), 17) - 0.5)) * smoothstep(0.4, 0.6, fb(u, vec2(4.0), 19));
    c = vec3(0.5 + 0.6 * a + 0.32 * b) * mix(vec3(0.95, 1.0, 1.0), vec3(1.12, 1.0, 0.86), fb(u, vec2(3.0), 23)); c = mix(c, vec3(0.7 + 0.6 * fract(p.z * 23.0)) * vec3(1.0, 1.02, 1.05), s * 0.7); c = mix(c, vec3(0.6, 0.48, 0.38), root * 0.7);
    h = 0.5 * a + 0.25 * b + s * 0.3 * (1.0 - p.x) + 0.3 * root;`,
  sand: /* glsl */ `
    float a = fb(u, vec2(4.0), 1); float r = sin(6.2832 * (u.y * 13.0 + u.x * 4.0) + (fb(u, vec2(3.0), 5) - 0.5) * 16.0); float m = smoothstep(0.36, 0.6, fb(u, vec2(3.0), 11)); float g = ns(u * 210.0, vec2(210.0), 2);
    vec3 p = vo(u * 13.0, vec2(13.0), 3); float ps = 0.05 + 0.12 * fract(p.z * 53.0); float peb = step(0.9, p.z) * smoothstep(ps, ps * 0.7, p.x); vec3 q = vo(u * 34.0, vec2(34.0), 6); float bit = step(0.9, q.z) * smoothstep(0.2, 0.1, q.x);
    c = vec3(0.84 + 0.2 * a + 0.13 * (g - 0.5) + 0.055 * r * m) * mix(vec3(0.97, 1.0, 1.02), vec3(1.05, 1.0, 0.92), a); c = mix(c, vec3(0.62, 0.66, 0.7) * (0.7 + 0.6 * fract(p.z * 37.0)), peb * 0.85); c = mix(c, vec3(1.26, 1.2, 1.12), bit * step(0.95, q.z) * 0.8); c *= 1.0 - 0.28 * bit * step(q.z, 0.95);
    h = 0.42 + 0.2 * r * m + 0.25 * a + 0.05 * g + peb * 0.4 * (1.0 - p.x / ps * 0.6) + bit * 0.12;`,
  grass: /* glsl */ `
    float w = fb(u, vec2(4.0), 1); vec3 cl = vo(u * 9.0 + (w - 0.5), vec2(9.0), 3);
    float b1 = ns(vec2(u.x * 120.0 + u.y * 30.0 + w * 9.0, u.y * 34.0), vec2(120.0, 34.0), 5); float b2 = ns(vec2(u.x * 96.0 - u.y * 32.0 + w * 9.0, u.y * 28.0), vec2(96.0, 28.0), 6); float b = max(b1, b2);
    vec3 fl = vo(u * 13.0, vec2(13.0), 8); float dot2 = step(0.94, fl.z) * smoothstep(0.13, 0.08, fl.x); float bare = smoothstep(0.62, 0.74, fb(u, vec2(3.0), 13));
    c = vec3(0.62 + 0.36 * b) * mix(vec3(0.86, 1.0, 0.92), vec3(1.14, 1.05, 0.78), 0.6 * cl.z + 0.4 * smoothstep(0.6, 0.95, b)); c *= 0.84 + 0.26 * w; c = mix(c, vec3(0.98, 0.84, 0.72) * (0.6 + 0.5 * fb(u, vec2(24.0), 15)), bare * 0.65); c = mix(c, vec3(1.7, 1.6, 1.25), dot2 * 0.85);
    h = b * 0.7 * (1.0 - bare * 0.7) + 0.3 * cl.z;`,
  strata: /* glsl */ `
    float w = fb(u, vec2(3.0, 2.0), 1); float y = u.y * 11.0 + (w - 0.5) * 3.2; float l = ns(vec2(u.x * 3.0, y), vec2(3.0, 11.0), 3); float l2 = ns(vec2(u.x * 6.0, u.y * 34.0 + (w - 0.5) * 6.0), vec2(6.0, 34.0), 4); float a = fb(u, vec2(12.0), 6); float k = cracks(u, vec2(5.0, 3.0), 15, 0.05);
    c = vec3(0.5 + 0.36 * l + 0.2 * l2 + 0.36 * a) * mix(vec3(0.92, 0.98, 1.08), vec3(1.12, 1.0, 0.86), l); c *= 1.0 - 0.5 * k; c = mix(c, vec3(0.72, 0.86, 0.56), smoothstep(0.6, 0.76, fb(u, vec2(5.0), 25)) * 0.45); h = 0.45 * l + 0.2 * l2 + 0.35 * a - 0.3 * k;`,
  masonry: /* glsl */ `
    vec4 b = blocks(u, 8.0, 4.0, 4.0, 1); float a = fb(u, vec2(11.0), 9); float d = smoothstep(0.006, 0.045, b.x); float k = cracks(u, vec2(4.0), 21, 0.04) * step(0.62, b.z);
    c = vec3(0.64 + 0.42 * b.y) * mix(vec3(0.92, 0.98, 1.08), vec3(1.1, 1.0, 0.88), b.z) * (0.7 + 0.52 * a); c *= 0.9 + 0.18 * b.w; c *= 1.0 - 0.5 * k; c = mix(vec3(0.38, 0.37, 0.38) * (0.7 + 0.5 * a), c, d); h = d * (0.5 + 0.3 * b.y) + 0.25 * a - 0.25 * k;`,
};

let baked: THREE.DataArrayTexture | null = null;

/** Paints all surface textures once on the graphics card. Colour is stored at half strength, height in alpha. */
export function bakeSurfaces(gl: THREE.WebGLRenderer): THREE.DataArrayTexture {
  if (baked) return baked;
  const target = new THREE.WebGLRenderTarget(SIZE, SIZE, { depthBuffer: false });
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  scene.add(quad);
  const data = new Uint8Array(SIZE * SIZE * 4 * SURFACES.length);
  const layer = new Uint8Array(SIZE * SIZE * 4);
  SURFACES.forEach((name, i) => {
    const m = new THREE.ShaderMaterial({
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `varying vec2 vUv; ${COMMON} void main(){ vec2 u = vUv; vec3 c = vec3(1.0); float h = 0.5; ${LAYERS[name]} gl_FragColor = vec4(clamp(c * 0.5, 0.0, 1.0), clamp(h, 0.0, 1.0)); }`,
      depthTest: false, depthWrite: false, blending: THREE.NoBlending,
    });
    quad.material = m;
    gl.setRenderTarget(target);
    gl.render(scene, camera);
    gl.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, layer);
    data.set(layer, i * layer.length);
    m.dispose();
  });
  gl.setRenderTarget(null);
  quad.geometry.dispose();
  target.dispose();
  const t = new THREE.DataArrayTexture(data, SIZE, SIZE, SURFACES.length);
  t.format = THREE.RGBAFormat;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
  t.needsUpdate = true;
  baked = t;
  return t;
}
