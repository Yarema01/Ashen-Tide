/** The look of each place. Colours are sRGB hex. */
export interface Theme {
  sky: number;
  fog: [number, number, number];
  hemi: [number, number, number];
  sun: { color: number; intensity: number; dir: [number, number, number] };
  /** Soft light carried by the player so dark places stay readable. */
  carry: { color: number; intensity: number; range: number };
  ground: { base: number; alt: number; edge: number; pattern: 'sand' | 'grass' | 'soil' | 'planks' | 'stones' };
  wall: { face: number; top: number; height: number; pattern: 'planks' | 'stones' | 'soil' };
  cliff: { low: number; high: number };
  water?: { deep: number; shallow: number; foam: number };
  ambient: { kind: 'ash' | 'spray' | 'fireflies' | 'dust' | 'spores' | 'embers'; color: number; count: number };
  grade: { tint: [number, number, number]; saturation: number; contrast: number; exposure: number; vignette: number };
  /** Strength of torches and lanterns; low where daylight is strong. */
  lamps: number;
  bloom: number;
  wind: number;
}

export const THEMES: Record<string, Theme> = {
  shore: {
    sky: 0x8fb0b4, fog: [0x8fb0b4, 30, 78], hemi: [0xc4dcea, 0xa08a70, 2.9],
    sun: { color: 0xffd9a6, intensity: 3.4, dir: [-0.62, 0.85, 0.25] },
    carry: { color: 0xffd9a0, intensity: 0, range: 8 },
    ground: { base: 0xcdb891, alt: 0xb59f7c, edge: 0x93836c, pattern: 'sand' },
    wall: { face: 0x5d6268, top: 0x3c4348, height: 3, pattern: 'stones' },
    cliff: { low: 0x5b5f63, high: 0x7f8a80 },
    water: { deep: 0x1d5560, shallow: 0x58a8a2, foam: 0xe9f5ee },
    ambient: { kind: 'ash', color: 0xd9dcd8, count: 260 },
    grade: { tint: [1.02, 1, 0.97], saturation: 0.98, contrast: 1.04, exposure: 1.12, vignette: 0.3 },
    lamps: 0.22, bloom: 0.5, wind: 0.14,
  },
  village: {
    sky: 0x7d8f98, fog: [0x7d8f98, 32, 80], hemi: [0xb9cbdc, 0x8a785e, 2.3],
    sun: { color: 0xffc58a, intensity: 2.7, dir: [-0.72, 0.68, 0.3] },
    carry: { color: 0xffd9a0, intensity: 0, range: 8 },
    ground: { base: 0x9a9468, alt: 0x8a7a58, edge: 0x7d7056, pattern: 'grass' },
    wall: { face: 0x5d6268, top: 0x3c4348, height: 3, pattern: 'stones' },
    cliff: { low: 0x565a5e, high: 0x74806f },
    water: { deep: 0x1c4c58, shallow: 0x4f9692, foam: 0xe4efe8 },
    ambient: { kind: 'ash', color: 0xd9d2c8, count: 160 },
    grade: { tint: [1.03, 1, 0.96], saturation: 1, contrast: 1.04, exposure: 1.12, vignette: 0.32 },
    lamps: 0.5, bloom: 0.6, wind: 0.1,
  },
  galleon: {
    sky: 0x0b1418, fog: [0x0b1418, 34, 62], hemi: [0x8fb3c4, 0x5a5044, 2.5],
    sun: { color: 0xb9d4e6, intensity: 1.9, dir: [-0.5, 0.95, 0.35] },
    carry: { color: 0xffc98a, intensity: 20, range: 14 },
    ground: { base: 0x8a6f52, alt: 0x75604a, edge: 0x5a4a3a, pattern: 'planks' },
    wall: { face: 0x5e4a38, top: 0x2b2420, height: 2.9, pattern: 'planks' },
    cliff: { low: 0x3b332c, high: 0x4b4238 },
    ambient: { kind: 'dust', color: 0xd8c8a0, count: 120 },
    grade: { tint: [1, 1, 1.02], saturation: 1, contrast: 1.05, exposure: 1.15, vignette: 0.4 },
    lamps: 1, bloom: 0.65, wind: 0.03,
  },
};
