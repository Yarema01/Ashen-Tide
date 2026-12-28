import { ARENA } from '../arena';
import type { LevelDef } from '../types';
import { FOREST } from './forest';
import { GALLEON } from './galleon';
import { GULLROCK } from './gullrock';
import { HOLLOW } from './hollow';
import { ICEHOLD } from './icehold';
import { LIGHTHOUSE } from './lighthouse';
import { PIT } from './pit';
import { REACH } from './reach';
import { SHORE } from './shore';
import { STAIR } from './stair';
import { VAEL } from './vael';
import { VILLAGE } from './village';

/** Every place in the game, in story order, then the second voyage. */
export const LEVELS: Record<string, LevelDef> = Object.fromEntries([SHORE, VILLAGE, GALLEON, FOREST, HOLLOW, LIGHTHOUSE, STAIR, GULLROCK, REACH, ICEHOLD, VAEL, PIT, ARENA].map((l) => [l.id, l]));
