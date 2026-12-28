import type { Builder } from './geo';
import type { LitOptions } from './materials';

export interface PropLight {
  color: number;
  intensity: number;
  range: number;
  y: number;
  flicker?: number;
}

export interface PropModel {
  build(b: Builder, variant: number): void;
  variants?: number;
  mat?: LitOptions;
  light?: PropLight;
  shadow?: boolean;
  /** Emits this kind of particle while on screen. */
  emit?: 'flame' | 'smoke' | 'motes';
}

export const WOOD = 0x7a5a3c;
export const WOOD_DARK = 0x54402c;
export const WOOD_PALE = 0xa58c6a;
export const IRON = 0x4a4f55;
export const ROCK = 0x6d7377;
export const TALL: LitOptions = { occlude: true, wind: true };
export const SOLID: LitOptions = { occlude: true };
