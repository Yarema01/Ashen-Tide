import { SKILLS } from '../data/skills';
import { WEAPONS } from '../data/weapons';
import type { WeaponKind } from '../data/types';
import { ARMORS, RUNES } from '../data/items';
import { hasFlag, type Profile } from '../sim/profile';
import * as trade from '../sim/trade';

/** The order a sensible player might take skills in. */
const WISH = ['keenEdge', 'keenEdge', 'whirlwind', 'steadyHands', 'deepBreath', 'flowingCombo', 'cruelStrike', 'waterDash', 'waveSlash', 'whirlwind', 'momentum', 'ironStance', 'mendingCounter', 'cruelStrike', 'keenEdge', 'unbroken', 'secondWind', 'executioner', 'waveSlash', 'slackTide', 'timeSlow'];

/** Spends what the profile holds the way a sensible player would. Used by the bot between levels. */
export function shop(p: Profile, kind: WeaponKind = 'longsword'): void {
  for (let i = 0; i < 40 && p.points > 0; i++) {
    const next = WISH.find((id) => !trade.skillBlock(p, id)) ?? Object.values(SKILLS).find((s) => (!s.mod || s.tree === kind) && !trade.skillBlock(p, s.id))?.id;
    if (!next || !trade.learn(p, next)) break;
  }
  const best = (): number => {
    let found = -1;
    p.weapons.forEach((w, i) => {
      if (WEAPONS[w.id].kind === kind && (found < 0 || WEAPONS[w.id].damage > WEAPONS[p.weapons[found].id].damage)) found = i;
    });
    return found;
  };
  if (best() < 0) {
    const plain = { longsword: 'longsword', twin: 'twinblades', great: 'greatsword', harpoon: 'whaler', spear: 'pike' }[kind];
    if (kind !== 'great' || hasFlag(p, 'captain')) trade.buyWeapon(p, plain);
  }
  for (const id of ['cutlass', 'thornfangs', 'lampbearer', 'marlin']) if (WEAPONS[id].kind === kind) trade.craft(p, id);
  if (best() >= 0) trade.equipWeapon(p, best(), 0);
  p.hand = 0;
  const i = p.equipped[0];
  while (trade.forge(p, i));
  p.weapons[i].runes.forEach((r, slot) => {
    if (r) return;
    const loose = Object.keys(p.runes).filter((id) => p.runes[id] > 0).sort((a, b) => RUNES[b].tier - RUNES[a].tier);
    loose.some((id) => trade.setRune(p, i, slot, id));
  });
  trade.buyCharge(p);
  trade.buyPotency(p);
  const armor = [...p.armors].sort((a, b) => ARMORS[b].defense - ARMORS[a].defense).find((id) => ARMORS[id].weight !== 'heavy' || kind === 'great');
  if (armor) trade.wearArmor(p, armor);
}
