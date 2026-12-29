import type { Moveset, WeaponDef, WeaponKind } from './types';

/**
 * Five movesets. A weapon picks one through its `kind`.
 * All times are seconds, angles are degrees, `dmg` multiplies weapon damage per hit.
 */
export const MOVESETS: Record<WeaponKind, Moveset> = {
  longsword: {
    light: [
      { id: 'ls1', anim: 'slashR', windup: 0.12, active: 0.09, recovery: 0.26, chain: 0.07, dmg: 1, poise: 11, guard: 12, stamina: 9, shape: { t: 'arc', range: 2.35, angle: 130 }, lunge: 0.95, knock: 2.6, hitstop: 0.05, shake: 0.14, proc: 1 },
      { id: 'ls2', anim: 'slashL', windup: 0.11, active: 0.09, recovery: 0.28, chain: 0.08, dmg: 1.08, poise: 11, guard: 12, stamina: 9, shape: { t: 'arc', range: 2.35, angle: 130 }, lunge: 0.95, knock: 2.6, hitstop: 0.05, shake: 0.14, proc: 1 },
      { id: 'ls3', anim: 'overhead', windup: 0.19, active: 0.1, recovery: 0.36, chain: 0.16, dmg: 1.55, poise: 19, guard: 20, stamina: 12, shape: { t: 'arc', range: 2.6, angle: 90 }, lunge: 1.35, knock: 5.5, hitstop: 0.08, shake: 0.26, proc: 1 },
    ],
    finisher: { id: 'ls4', anim: 'spin', windup: 0.2, active: 0.16, recovery: 0.42, chain: 0.2, dmg: 2.1, poise: 28, guard: 30, stamina: 15, shape: { t: 'circle', r: 2.8 }, lunge: 0.8, knock: 7, hitstop: 0.1, shake: 0.34, proc: 1.5 },
    heavy: { id: 'lsH', anim: 'thrust', windup: 0.3, active: 0.1, recovery: 0.4, chain: 0.16, dmg: 2.2, poise: 32, guard: 38, stamina: 24, shape: { t: 'line', len: 3.7, width: 1.15 }, lunge: 2.1, knock: 7.5, hitstop: 0.1, shake: 0.36, proc: 1.5 },
    counter: { id: 'lsC', anim: 'counter', windup: 0.09, active: 0.11, recovery: 0.34, chain: 0.14, dmg: 3.4, poise: 46, guard: 60, stamina: 0, shape: { t: 'arc', range: 3, angle: 140 }, lunge: 2.6, knock: 8, hitstop: 0.14, shake: 0.5, proc: 2 },
    guard: { reduction: 0.85, stamina: 0.75, parry: 0.2 },
    moveSpeed: 1,
  },
  twin: {
    light: [
      { id: 'tb1', anim: 'twinR', windup: 0.07, active: 0.07, recovery: 0.2, chain: 0.03, dmg: 0.62, poise: 6, guard: 6, stamina: 6, shape: { t: 'arc', range: 2, angle: 120 }, lunge: 0.85, knock: 1.2, hitstop: 0.028, shake: 0.08, proc: 0.7 },
      { id: 'tb2', anim: 'twinL', windup: 0.06, active: 0.07, recovery: 0.2, chain: 0.03, dmg: 0.62, poise: 6, guard: 6, stamina: 6, shape: { t: 'arc', range: 2, angle: 120 }, lunge: 0.85, knock: 1.2, hitstop: 0.028, shake: 0.08, proc: 0.7 },
      { id: 'tb3', anim: 'twinCross', windup: 0.09, active: 0.09, recovery: 0.24, chain: 0.06, dmg: 0.52, hits: 2, poise: 6, guard: 7, stamina: 8, shape: { t: 'arc', range: 2.15, angle: 110 }, lunge: 1.1, knock: 2.4, hitstop: 0.035, shake: 0.12, proc: 0.7, bleed: 1 },
      { id: 'tb4', anim: 'twinStab', windup: 0.1, active: 0.08, recovery: 0.26, chain: 0.08, dmg: 1.05, poise: 12, guard: 10, stamina: 8, shape: { t: 'line', len: 2.7, width: 1.1 }, lunge: 1.6, knock: 3.6, hitstop: 0.05, shake: 0.16, proc: 1 },
    ],
    finisher: { id: 'tb5', anim: 'twinSpin', windup: 0.13, active: 0.24, recovery: 0.34, chain: 0.12, dmg: 0.6, hits: 3, poise: 9, guard: 9, stamina: 12, shape: { t: 'circle', r: 2.45 }, lunge: 1, knock: 2.8, hitstop: 0.035, shake: 0.16, proc: 0.7, bleed: 1 },
    heavy: { id: 'tbH', anim: 'twinFlurry', windup: 0.2, active: 0.56, recovery: 0.36, chain: 0.12, dmg: 0.46, hits: 7, poise: 6, guard: 5, stamina: 26, shape: { t: 'arc', range: 2.4, angle: 90 }, lunge: 1.5, knock: 0.8, hitstop: 0.02, shake: 0.09, proc: 0.45, bleed: 1 },
    counter: { id: 'tbC', anim: 'twinCross', windup: 0.06, active: 0.14, recovery: 0.26, chain: 0.08, dmg: 1.15, hits: 2, poise: 22, guard: 26, stamina: 0, shape: { t: 'arc', range: 2.6, angle: 140 }, lunge: 2.8, knock: 5, hitstop: 0.09, shake: 0.36, proc: 1.5, bleed: 3 },
    guard: { reduction: 0.6, stamina: 1.05, parry: 0.16 },
    moveSpeed: 1.08,
  },
  great: {
    light: [
      { id: 'gs1', anim: 'greatR', windup: 0.27, active: 0.13, recovery: 0.4, chain: 0.16, dmg: 1, poise: 26, guard: 34, stamina: 15, shape: { t: 'arc', range: 3.1, angle: 150 }, lunge: 1.1, knock: 6.5, hitstop: 0.09, shake: 0.32, proc: 1.4 },
      { id: 'gs2', anim: 'greatL', windup: 0.27, active: 0.13, recovery: 0.42, chain: 0.18, dmg: 1.12, poise: 28, guard: 36, stamina: 15, shape: { t: 'arc', range: 3.1, angle: 150 }, lunge: 1.1, knock: 7, hitstop: 0.09, shake: 0.32, proc: 1.4, superArmor: true },
    ],
    finisher: { id: 'gs3', anim: 'greatSpin', windup: 0.34, active: 0.22, recovery: 0.5, chain: 0.24, dmg: 1.7, poise: 44, guard: 55, stamina: 22, shape: { t: 'circle', r: 3.4 }, lunge: 1.2, knock: 10, hitstop: 0.12, shake: 0.48, proc: 2, superArmor: true },
    heavy: { id: 'gsH', anim: 'greatSlam', windup: 0.34, active: 0.1, recovery: 0.52, chain: 0.26, dmg: 1.45, poise: 38, guard: 44, stamina: 24, shape: { t: 'circle', r: 2.1, ahead: 1.9 }, lunge: 1.1, knock: 7, hitstop: 0.11, shake: 0.46, proc: 1.8, superArmor: true },
    charged: { id: 'gsC', anim: 'greatSlam', windup: 0.16, active: 0.1, recovery: 0.6, chain: 0.32, dmg: 3.1, poise: 90, guard: 999, breaksShield: true, stamina: 34, shape: { t: 'circle', r: 3.2, ahead: 2.1 }, lunge: 1.8, knock: 13, hitstop: 0.17, shake: 0.85, proc: 3, superArmor: true },
    chargeTime: 0.75,
    counter: { id: 'gsR', anim: 'greatR', windup: 0.14, active: 0.13, recovery: 0.42, chain: 0.2, dmg: 2.3, poise: 70, guard: 90, stamina: 0, shape: { t: 'arc', range: 3.4, angle: 170 }, lunge: 2.2, knock: 11, hitstop: 0.16, shake: 0.62, proc: 2, superArmor: true },
    guard: { reduction: 0.92, stamina: 0.6, parry: 0.13 },
    moveSpeed: 0.93,
  },
  harpoon: {
    light: [
      { id: 'hp1', anim: 'spearStab', windup: 0.13, active: 0.08, recovery: 0.27, chain: 0.07, dmg: 0.95, poise: 10, guard: 11, stamina: 9, shape: { t: 'line', len: 3.5, width: 0.95 }, lunge: 0.7, knock: 2.4, hitstop: 0.045, shake: 0.12, proc: 1 },
      { id: 'hp2', anim: 'spearStab2', windup: 0.11, active: 0.08, recovery: 0.28, chain: 0.08, dmg: 1, poise: 10, guard: 11, stamina: 9, shape: { t: 'line', len: 3.5, width: 0.95 }, lunge: 0.8, knock: 2.4, hitstop: 0.045, shake: 0.12, proc: 1 },
      { id: 'hp3', anim: 'spearSweep', windup: 0.2, active: 0.12, recovery: 0.36, chain: 0.15, dmg: 1.35, poise: 20, guard: 18, stamina: 13, shape: { t: 'arc', range: 3.2, angle: 170 }, lunge: 0.6, knock: 6, hitstop: 0.07, shake: 0.24, proc: 1 },
    ],
    finisher: { id: 'hp4', anim: 'spin', windup: 0.2, active: 0.2, recovery: 0.42, chain: 0.2, dmg: 1.85, poise: 28, guard: 28, stamina: 15, shape: { t: 'circle', r: 3.3 }, lunge: 0.5, knock: 8, hitstop: 0.09, shake: 0.32, proc: 1.5 },
    heavy: { id: 'hpH', anim: 'throw', windup: 0.34, active: 0.08, recovery: 0.46, chain: 0.24, dmg: 1.9, poise: 26, guard: 30, stamina: 24, shape: { t: 'line', len: 1.5, width: 1 }, lunge: 0.3, knock: 0, hitstop: 0.05, shake: 0.24, proc: 1.5, throws: { id: 'thrownHarpoon', width: 0.45, pull: 9 } },
    counter: { id: 'hpC', anim: 'thrust', windup: 0.09, active: 0.11, recovery: 0.34, chain: 0.14, dmg: 3.2, poise: 46, guard: 60, stamina: 0, shape: { t: 'line', len: 4.4, width: 1.4 }, lunge: 1.8, knock: 9, hitstop: 0.14, shake: 0.5, proc: 2 },
    guard: { reduction: 0.78, stamina: 0.85, parry: 0.18 },
    moveSpeed: 1.02,
  },
  // Quick, narrow pokes. The heavy attack is a running charge when held.
  spear: {
    light: [
      { id: 'sp1', anim: 'spearStab', windup: 0.09, active: 0.07, recovery: 0.22, chain: 0.04, dmg: 0.78, poise: 8, guard: 9, stamina: 7, shape: { t: 'line', len: 3.1, width: 0.8 }, lunge: 0.8, knock: 1.8, hitstop: 0.035, shake: 0.1, proc: 0.85 },
      { id: 'sp2', anim: 'spearStab2', windup: 0.08, active: 0.07, recovery: 0.22, chain: 0.04, dmg: 0.8, poise: 8, guard: 9, stamina: 7, shape: { t: 'line', len: 3.1, width: 0.8 }, lunge: 0.8, knock: 1.8, hitstop: 0.035, shake: 0.1, proc: 0.85 },
      { id: 'sp3', anim: 'spearStab', windup: 0.15, active: 0.09, recovery: 0.3, chain: 0.12, dmg: 1.35, poise: 17, guard: 18, stamina: 11, shape: { t: 'line', len: 3.4, width: 0.9 }, lunge: 1.5, knock: 5, hitstop: 0.065, shake: 0.22, proc: 1 },
    ],
    finisher: { id: 'sp4', anim: 'spearSweep', windup: 0.18, active: 0.14, recovery: 0.4, chain: 0.18, dmg: 1.8, poise: 28, guard: 30, stamina: 15, shape: { t: 'circle', r: 2.9 }, lunge: 0.8, knock: 8, hitstop: 0.09, shake: 0.32, proc: 1.5 },
    heavy: { id: 'spH', anim: 'thrust', windup: 0.26, active: 0.1, recovery: 0.38, chain: 0.16, dmg: 1.8, poise: 28, guard: 34, stamina: 20, shape: { t: 'line', len: 3.8, width: 0.9 }, lunge: 1.6, knock: 6, hitstop: 0.08, shake: 0.3, proc: 1.3 },
    charged: { id: 'spC', anim: 'thrust', windup: 0.12, active: 0.22, recovery: 0.46, chain: 0.24, dmg: 2.7, poise: 52, guard: 70, stamina: 30, shape: { t: 'line', len: 3.8, width: 1.4 }, lunge: 5, knock: 11, hitstop: 0.13, shake: 0.6, proc: 2 },
    chargeTime: 0.55,
    counter: { id: 'spR', anim: 'thrust', windup: 0.07, active: 0.1, recovery: 0.3, chain: 0.1, dmg: 3, poise: 42, guard: 55, stamina: 0, shape: { t: 'line', len: 4.2, width: 1.1 }, lunge: 2.4, knock: 8, hitstop: 0.13, shake: 0.46, proc: 2 },
    guard: { reduction: 0.75, stamina: 0.85, parry: 0.19 },
    moveSpeed: 1.04,
  },
};

export const WEAPONS: Record<string, WeaponDef> = {
  longsword: { id: 'longsword', name: 'Tidewarden Longsword', kind: 'longsword', desc: 'The blade you washed ashore with. Balanced, honest, quick to answer a parry.', damage: 20, crit: 0.05, runeSlots: 1 },
  twinblades: { id: 'twinblades', name: 'Gull Wing Blades', kind: 'twin', desc: 'A pair of short, hooked blades. Little weight, no mercy: the flurry opens wounds that bleed.', damage: 19, crit: 0.1, runeSlots: 1, price: 180 },
  greatsword: { id: 'greatsword', name: 'Anchor Greatsword', kind: 'great', desc: 'Beaten out of a ship anchor. Hold the heavy attack to charge a slam that breaks shields.', damage: 36, crit: 0.04, runeSlots: 1, price: 320 },
  cutlass: { id: 'cutlass', name: "Captain's Cutlass", kind: 'longsword', desc: 'Salt never dulled it. Neither did drowning.', damage: 24, crit: 0.1, runeSlots: 2, perk: { id: 'tideReach', text: 'The third light attack sends out a short wave.' } },
  thornfangs: { id: 'thornfangs', name: 'Thornmother Fangs', kind: 'twin', desc: 'Two curved thorns that never stopped growing.', damage: 24, crit: 0.12, runeSlots: 2, perk: { id: 'bleedEdge', text: 'Every critical hit adds a bleed stack.' } },
  lampbearer: { id: 'lampbearer', name: 'Lampbearer', kind: 'great', desc: 'Forged from the broken frame of the great lamp. It is still warm.', damage: 48, crit: 0.06, runeSlots: 2, perk: { id: 'emberCore', text: 'Charged slams leave a burning ring.' } },
  whaler: { id: 'whaler', name: "Whaler's Harpoon", kind: 'harpoon', desc: 'Long enough to keep trouble at the far end. The heavy attack throws it through a whole crowd, and the line drags them back to you.', damage: 21, crit: 0.06, runeSlots: 1, price: 260 },
  pike: { id: 'pike', name: 'Warden Pike', kind: 'spear', desc: 'The watch of Saltmere held the shore with these. Quick jabs from out of reach; hold the heavy attack and run the point home.', damage: 20, crit: 0.08, runeSlots: 1, price: 220 },
  marlin: { id: 'marlin', name: 'Marlin Spike', kind: 'spear', desc: 'The long bill of something that hunted ships.', damage: 34, crit: 0.12, runeSlots: 2 },
  hollownote: { id: 'hollownote', name: 'Hollow Note', kind: 'longsword', desc: 'It hums when nobody is near. Forged around the voice of a drowned queen.', damage: 34, crit: 0.1, runeSlots: 2, perk: { id: 'lifeTide', text: 'Putting an enemy to rest heals 5% of your health.' } },
  petrels: { id: 'petrels', name: 'Storm Petrels', kind: 'twin', desc: 'Two blades that never sit quite still in the hand.', damage: 32, crit: 0.13, runeSlots: 2, perk: { id: 'stormStep', text: 'Dodging at the last moment calls lightning on whoever is near.' } },
  maelstrom: { id: 'maelstrom', name: 'Maelstrom', kind: 'great', desc: 'An anchor that remembers going down.', damage: 60, crit: 0.06, runeSlots: 2, perk: { id: 'maelstrom', text: 'Charged slams drag everyone nearby into the blow.' } },
  wreckfang: { id: 'wreckfang', name: 'Wreckfang', kind: 'longsword', desc: 'Red Osk cut a hundred mooring lines with it.', damage: 30, crit: 0.14, runeSlots: 2, perk: { id: 'bleedEdge', text: 'Every critical hit adds a bleed stack.' } },
  palespear: { id: 'palespear', name: 'Pale Spear', kind: 'spear', desc: 'So light that it seems to lead the hand.', damage: 38, crit: 0.14, runeSlots: 2, perk: { id: 'lifeTide', text: 'Putting an enemy to rest heals 5% of your health.' } },
  icebreaker: { id: 'icebreaker', name: 'Icebreaker', kind: 'harpoon', desc: 'Yrsa threw it for forty winters and never once missed.', damage: 36, crit: 0.09, runeSlots: 2, perk: { id: 'rimeThrow', text: 'Throwing it chills everyone it passes through.' } },
};

export const MAX_COMBO_REST = 0.75;
