/** The look of each place. Colours are sRGB hex. */
export interface Theme {
  sky: number;
  fog: [number, number, number];
  hemi: [number, number, number];
  sun: { color: number; intensity: number; dir: [number, number, number] };
  /** Soft light carried by the player so dark places stay readable. */
  carry: { color: number; intensity: number; range: number };
  ground: { base: number; alt: number; edge: number; pattern: 'sand' | 'grass' | 'soil' | 'planks' | 'flags' };
  wall: { face: number; top: number; height: number; pattern: 'planks' | 'masonry' | 'soil' };
  cliff: { low: number; high: number };
  /** What lies on top of things here, and how much of it. */
  settle: [color: number, amount: number];
  water?: { deep: number; shallow: number; foam: number };
  /** Mist and light shafts as colour and strength, shadows of clouds, and falling leaves per second. */
  air: { mist: [number, number]; shafts: [number, number]; clouds: number; leaves: number };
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
    wall: { face: 0x5d6268, top: 0x3c4348, height: 3, pattern: 'masonry' },
    cliff: { low: 0x5b5f63, high: 0x7f8a80 },
    settle: [0xbfae8a, 0.45],
    air: { mist: [0xdfe6e2, 0.16], shafts: [0xffe2b0, 0], clouds: 0.26, leaves: 0 },
    water: { deep: 0x1d5560, shallow: 0x58a8a2, foam: 0xe9f5ee },
    ambient: { kind: 'ash', color: 0xd9dcd8, count: 260 },
    grade: { tint: [1.02, 1, 0.97], saturation: 0.98, contrast: 1.04, exposure: 1.12, vignette: 0.3 },
    lamps: 0.22, bloom: 0.5, wind: 0.14,
  },
  village: {
    sky: 0x7d8f98, fog: [0x7d8f98, 32, 80], hemi: [0xb9cbdc, 0x8a785e, 2.3],
    sun: { color: 0xffc58a, intensity: 2.7, dir: [-0.72, 0.68, 0.3] },
    carry: { color: 0xffd9a0, intensity: 0, range: 8 },
    ground: { base: 0x84935c, alt: 0x8f8258, edge: 0x7d7056, pattern: 'grass' },
    wall: { face: 0x5d6268, top: 0x3c4348, height: 3, pattern: 'masonry' },
    cliff: { low: 0x565a5e, high: 0x74806f },
    settle: [0x74874a, 0.55],
    air: { mist: [0xd6dcd8, 0.14], shafts: [0xffd9a0, 0], clouds: 0.26, leaves: 1.2 },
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
    settle: [0x4f6a58, 0.3],
    air: { mist: [0x5f8a8a, 0.2], shafts: [0xa8d4e0, 0.16], clouds: 0, leaves: 0 },
    ambient: { kind: 'dust', color: 0xd8c8a0, count: 120 },
    grade: { tint: [1, 1, 1.02], saturation: 1, contrast: 1.05, exposure: 1.15, vignette: 0.4 },
    lamps: 1, bloom: 0.65, wind: 0.03,
  },
  forest: {
    sky: 0x5a7480, fog: [0x5d7a84, 21, 56], hemi: [0xa9c4d0, 0x5f5a48, 2.3],
    sun: { color: 0xffe6b8, intensity: 2.5, dir: [-0.45, 0.95, 0.3] },
    carry: { color: 0xffd9a0, intensity: 5, range: 10 },
    ground: { base: 0x7a7050, alt: 0x646a48, edge: 0x4a5a42, pattern: 'grass' },
    wall: { face: 0x4a4136, top: 0x2a2f26, height: 3, pattern: 'soil' },
    cliff: { low: 0x4d534c, high: 0x5f6f58 },
    settle: [0x5f7a3a, 0.8],
    air: { mist: [0xb4ccc8, 0.27], shafts: [0xffe6a8, 0.2], clouds: 0.3, leaves: 6 },
    water: { deep: 0x17474c, shallow: 0x3f8c80, foam: 0xbfeadb },
    ambient: { kind: 'fireflies', color: 0xd8ff8a, count: 190 },
    grade: { tint: [0.99, 1.0, 1.02], saturation: 0.98, contrast: 1.06, exposure: 1.14, vignette: 0.42 },
    lamps: 0.8, bloom: 0.75, wind: 0.09,
  },
  hollow: {
    sky: 0x0b1512, fog: [0x0b1512, 34, 62], hemi: [0x9fb8b4, 0x5a4a44, 2.3],
    sun: { color: 0xc8dcd0, intensity: 1.6, dir: [-0.45, 0.95, 0.4] },
    carry: { color: 0xffcf95, intensity: 20, range: 14 },
    ground: { base: 0x76604f, alt: 0x64574f, edge: 0x43382f, pattern: 'soil' },
    wall: { face: 0x664a38, top: 0x241c18, height: 3, pattern: 'soil' },
    cliff: { low: 0x3b332c, high: 0x4b4238 },
    settle: [0x6f8a4a, 0.45],
    air: { mist: [0x7fb890, 0.22], shafts: [0xc8f0c0, 0.12], clouds: 0, leaves: 0 },
    ambient: { kind: 'spores', color: 0xa8f0c0, count: 170 },
    grade: { tint: [1.0, 1.0, 1.0], saturation: 1.05, contrast: 1.05, exposure: 1.15, vignette: 0.42 },
    lamps: 1, bloom: 0.8, wind: 0.04,
  },
  lighthouse: {
    sky: 0x2b3350, fog: [0x2f3856, 26, 70], hemi: [0xb2bcd4, 0x5c564e, 2.5],
    sun: { color: 0xdde2f4, intensity: 2.5, dir: [-0.55, 0.85, 0.35] },
    carry: { color: 0xffd0a0, intensity: 9, range: 12 },
    ground: { base: 0x8c8578, alt: 0x7a7870, edge: 0x5a5c60, pattern: 'flags' },
    wall: { face: 0x4a4e60, top: 0x262a38, height: 3, pattern: 'masonry' },
    cliff: { low: 0x45474f, high: 0x646872 },
    settle: [0x9a9ca8, 0.5],
    air: { mist: [0xa4b0d0, 0.34], shafts: [0xd0dcff, 0], clouds: 0.34, leaves: 0 },
    water: { deep: 0x10203c, shallow: 0x37587c, foam: 0xc8d8f0 },
    ambient: { kind: 'ash', color: 0xc9cbdc, count: 330 },
    grade: { tint: [1, 0.99, 1.04], saturation: 1, contrast: 1.05, exposure: 1.18, vignette: 0.4 },
    lamps: 1, bloom: 0.75, wind: 0.2,
  },
  stair: {
    sky: 0x0b0d18, fog: [0x0b0d18, 36, 66], hemi: [0xb2b8cc, 0x5a544c, 2.4],
    sun: { color: 0xd8dcec, intensity: 1.9, dir: [-0.5, 0.95, 0.35] },
    carry: { color: 0xffce98, intensity: 20, range: 14 },
    ground: { base: 0x8a8276, alt: 0x7a746c, edge: 0x55525a, pattern: 'flags' },
    wall: { face: 0x5f6072, top: 0x1e2030, height: 3.1, pattern: 'masonry' },
    cliff: { low: 0x33364a, high: 0x474b62 },
    settle: [0x6f7288, 0.35],
    air: { mist: [0x7078a8, 0.16], shafts: [0xc8d0ff, 0.12], clouds: 0, leaves: 0 },
    ambient: { kind: 'embers', color: 0xffc27a, count: 110 },
    grade: { tint: [1.01, 0.99, 1.03], saturation: 1.02, contrast: 1.05, exposure: 1.16, vignette: 0.42 },
    lamps: 1, bloom: 0.8, wind: 0.05,
  },
  /** The White Reach, and below it the cave of the Icehold. */
  ice: {
    sky: 0xa9bfcc, fog: [0xa9bfcc, 24, 66], hemi: [0xc4dcf0, 0x8796a4, 2.3],
    sun: { color: 0xfff0dc, intensity: 2.7, dir: [-0.68, 0.7, 0.28] },
    carry: { color: 0xffd9a0, intensity: 2, range: 9 },
    ground: { base: 0xc9d6de, alt: 0xb2c5d1, edge: 0x86a5b6, pattern: 'sand' },
    wall: { face: 0x7f9fb2, top: 0x4c6676, height: 3, pattern: 'masonry' },
    cliff: { low: 0x6d8799, high: 0xc6d6e0 },
    settle: [0xeaf2f6, 0.95],
    air: { mist: [0xe8f1f6, 0.3], shafts: [0xffffff, 0], clouds: 0.22, leaves: 0 },
    water: { deep: 0x123a50, shallow: 0x5da3b8, foam: 0xf2fafc },
    ambient: { kind: 'ash', color: 0xffffff, count: 400 },
    grade: { tint: [0.98, 1, 1.03], saturation: 0.96, contrast: 1.06, exposure: 1.02, vignette: 0.32 },
    lamps: 0.45, bloom: 0.5, wind: 0.2,
  },
  icehold: {
    sky: 0x0b1822, fog: [0x0b1822, 34, 64], hemi: [0xa4cae0, 0x4a5a68, 2.4],
    sun: { color: 0xd0eaff, intensity: 1.8, dir: [-0.5, 0.95, 0.35] },
    carry: { color: 0xffd0a0, intensity: 18, range: 14 },
    ground: { base: 0x8fa9b8, alt: 0x7893a5, edge: 0x4e6778, pattern: 'soil' },
    wall: { face: 0x6b92aa, top: 0x1b2f3d, height: 3, pattern: 'soil' },
    cliff: { low: 0x33495a, high: 0x4b667a },
    settle: [0xdcebf3, 0.7],
    air: { mist: [0x9fcbe0, 0.2], shafts: [0xc8ecff, 0.16], clouds: 0, leaves: 0 },
    ambient: { kind: 'dust', color: 0xe6f6ff, count: 170 },
    grade: { tint: [0.98, 1, 1.03], saturation: 1.02, contrast: 1.05, exposure: 1.14, vignette: 0.42 },
    lamps: 1, bloom: 0.75, wind: 0.04,
  },
  sunken: {
    sky: 0x06202a, fog: [0x06202a, 32, 62], hemi: [0x8fd0d4, 0x4a4460, 2.3],
    sun: { color: 0xb4f0ec, intensity: 1.8, dir: [-0.42, 0.95, 0.38] },
    carry: { color: 0xffd8b0, intensity: 17, range: 14 },
    ground: { base: 0x75918e, alt: 0x7d7a92, edge: 0x3f5a62, pattern: 'flags' },
    wall: { face: 0x4f7a80, top: 0x122a34, height: 3.1, pattern: 'masonry' },
    cliff: { low: 0x23404a, high: 0x3a5c66 },
    settle: [0x4f8a78, 0.5],
    air: { mist: [0x5fb4b8, 0.22], shafts: [0xa0fff0, 0.22], clouds: 0, leaves: 0 },
    ambient: { kind: 'spores', color: 0x9ff4f0, count: 190 },
    grade: { tint: [0.97, 1.01, 1.03], saturation: 1.06, contrast: 1.05, exposure: 1.15, vignette: 0.44 },
    lamps: 1, bloom: 0.85, wind: 0.07,
  },
};
