import { describe, expect, it } from 'vitest';
import { FISH, FISHING } from '../../src/data/fishing';
import { newProfile } from '../../src/sim/profile';
import { EMPTY, Rig } from './helpers';

const cast = (): Rig => new Rig(newProfile(), { ...EMPTY, fishing: [{ x: 28, z: 28 }] }).run(0.1).run(0.1, { interact: true });
const line = (r: Rig) => r.w.interactions.fishing.line;
const states = (r: Rig): string[] => r.log.flatMap((e) => (e.e === 'fish' ? [e.state] : []));

describe('fishing', () => {
  it('pays for a fish pulled out in time', () => {
    const r = cast();
    r.until(() => !!line(r)?.bite, {}, FISHING.waitMax + 1).run(0.3, { interact: true });
    expect(states(r)).toEqual(['cast', 'bite', 'caught']);
    expect(FISH.map((f) => f.gold)).toContain(r.w.profile.gold);
    expect(line(r)).toBeNull();
  });

  it('loses the fish when pulled too soon or too late', () => {
    const early = cast().run(0.5).run(0.1, { interact: true });
    expect(states(early)).toEqual(['cast', 'early']);
    const late = cast().run(FISHING.waitMax + FISHING.biteTime + 0.1);
    expect(states(late)).toEqual(['cast', 'bite', 'late']);
    expect(early.w.profile.gold + late.w.profile.gold).toBe(0);
  });

  it('reels in when the hero walks away', () => {
    const r = cast().run(1, { mx: 1 });
    expect(line(r)).toBeNull();
    expect(states(r)).toEqual(['cast']);
  });
});
