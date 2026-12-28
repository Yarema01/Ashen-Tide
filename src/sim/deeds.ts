import { DEEDS, type DeedDef } from '../data/deeds';
import { TRIALS } from '../data/trials';
import { hasFlag, type Profile } from './profile';

/** Writes down every achievement that has just been reached, and returns the new ones. */
export function newDeeds(p: Profile): DeedDef[] {
  const fresh = DEEDS.filter((d) => !p.deeds.includes(d.id) && d.count(p) >= d.of);
  for (const d of fresh) p.deeds.push(d.id);
  return fresh;
}

/** Saves from before the bestiary did not count, but they do know which bosses are at rest. */
export function rememberBosses(p: Profile): void {
  for (const id of TRIALS.rush.bosses) if (hasFlag(p, id) && !p.bestiary[id]) p.bestiary[id] = 1;
}
