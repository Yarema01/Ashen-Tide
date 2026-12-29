import { describe, expect, it } from 'vitest';
import { TRACKS } from '../../src/audio/music';
import { ENEMIES } from '../../src/data/enemies';
import { LEVELS } from '../../src/data/levels';

describe('music', () => {
  const levels = Object.values(LEVELS);

  it('gives every place a track of its own', () => {
    const used = levels.filter((l) => l.id !== 'arena').map((l) => l.music);
    for (const name of used) expect(TRACKS[name], name).toBeDefined();
    expect(new Set(used).size).toBe(used.length);
  });

  it('gives every boss a theme of its own', () => {
    for (const e of Object.values(ENEMIES)) if (e.boss) expect(TRACKS[e.id], e.id).toBeDefined();
  });
});
