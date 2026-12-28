/** What the desktop window offers the game. Missing in a browser. See desktop/preload.cjs. */
export interface Desktop {
  toggleFullscreen(): void;
  quit(): void;
}

export const desktop = (globalThis as { desktop?: Desktop }).desktop ?? null;
