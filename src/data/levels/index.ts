import { ARENA } from '../arena';
import type { LevelDef } from '../types';
import { FOREST } from './forest';
import { GALLEON } from './galleon';
import { HOLLOW } from './hollow';
import { SHORE } from './shore';
import { VILLAGE } from './village';

/** Every place in the game, in story order. */
export const LEVELS: Record<string, LevelDef> = Object.fromEntries([SHORE, VILLAGE, GALLEON, FOREST, HOLLOW, ARENA].map((l) => [l.id, l]));
