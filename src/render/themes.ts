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
    bloom: 0.5, wind: 0.14,
  },
};
