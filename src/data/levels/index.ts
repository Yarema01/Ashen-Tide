import { ARENA } from '../arena';
import type { LevelDef } from '../types';

export const LEVELS: Record<string, LevelDef> = Object.fromEntries([ARENA].map((l) => [l.id, l]));
