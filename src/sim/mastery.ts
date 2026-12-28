import { SKILLS } from '../data/skills';
import type { AttackSlot, HitShape, Moveset, PlayerAttack, WeaponKind, WeaponMod } from '../data/types';

export interface Mastery {
  moves: Moveset;
  crit: number;
  critDamage: number;
  parry: number;
  speed: number;
  leech: number;
}

const longer = (s: HitShape, k: number): HitShape =>
  s.t === 'arc' ? { ...s, range: s.range * k } : s.t === 'line' ? { ...s, len: s.len * k } : { ...s, r: s.r * k, ahead: s.ahead && s.ahead * k };

/** One attack with a weapon skill of rank n laid over it. */
function train(a: PlayerAttack, m: WeaponMod, n: number): PlayerAttack {
  const reach = 1 + (m.reach ?? 0) * n;
  return {
    ...a,
    dmg: a.dmg * (1 + (m.dmg ?? 0) * n),
    poise: a.poise * (1 + (m.poise ?? 0) * n),
    shape: longer(a.shape, reach),
    // A charge that reaches further also carries you further.
    lunge: a.lunge * reach,
    recovery: a.recovery * (1 - (m.quicker ?? 0) * n),
    chain: a.chain * (1 - (m.quicker ?? 0) * n),
    bleed: m.bleed ? (a.bleed ?? 0) + m.bleed * n : a.bleed,
    // More cuts need more time, so the flurry keeps its rhythm.
    hits: m.hits ? (a.hits ?? 1) + m.hits * n : a.hits,
    active: m.hits ? (a.active * ((a.hits ?? 1) + m.hits * n)) / (a.hits ?? 1) : a.active,
    throws: a.throws && m.pull ? { ...a.throws, pull: a.throws.pull + m.pull * n } : a.throws,
    superArmor: m.superArmor || a.superArmor,
  };
}

/** A weapon type's moveset and bonuses once the skills of its own tree are counted. */
export function mastery(ranks: Record<string, number>, kind: WeaponKind, base: Moveset): Mastery {
  const out: Mastery = { moves: base, crit: 0, critDamage: 0, parry: 0, speed: 0, leech: 0 };
  for (const s of Object.values(SKILLS)) {
    const n = s.tree === kind ? (ranks[s.id] ?? 0) : 0;
    const m = s.mod;
    if (!n || !m) continue;
    out.crit += (m.crit ?? 0) * n;
    out.critDamage += (m.critDamage ?? 0) * n;
    out.parry += (m.parry ?? 0) * n;
    out.speed += (m.speed ?? 0) * n;
    out.leech += (m.leech ?? 0) * n;
    const moves = out.moves;
    const on = (slot: AttackSlot, a: PlayerAttack): PlayerAttack => (m.moves?.includes(slot) ? train(a, m, n) : a);
    out.moves = {
      ...moves,
      light: moves.light.map((a) => on('light', a)),
      finisher: on('finisher', moves.finisher),
      heavy: on('heavy', moves.heavy),
      charged: moves.charged && on('charged', moves.charged),
      counter: on('counter', moves.counter),
      chargeTime: moves.chargeTime && moves.chargeTime * (1 - (m.charge ?? 0) * n),
    };
  }
  return out;
}
