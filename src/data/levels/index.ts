import { ARENA } from '../arena';
import type { LevelDef } from '../types';
import { GALLEON } from './galleon';
import { SHORE } from './shore';
import { VILLAGE } from './village';

/** Every place in the game, in story order. */
export const LEVELS: Record<string, LevelDef> = Object.fromEntries([SHORE, VILLAGE, GALLEON, ARENA].map((l) => [l.id, l]));
