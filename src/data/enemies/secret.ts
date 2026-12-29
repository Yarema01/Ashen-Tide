import type { EnemyDef, EnemyMove } from '../types';
import { ICE_ENEMIES } from './ice';
import { SHORE_ENEMIES } from './shore';

/** The two hidden bosses. They fight with moves of other bosses. The numbers to tune are here. */
const SECRET = {
  wrecker: { hp: 2600, damage: 1.25 },
  huntress: { hp: 4200, damage: 0.7 },
};

/** The named moves of another boss, with the damage of every blow changed. */
function borrow(from: EnemyDef, ids: string[], k: number): EnemyMove[] {
  return from.moves.filter((m) => ids.includes(m.id)).map((m) => ({ ...m, beats: m.beats.map((b) => (b.dmg ? { ...b, dmg: Math.round(b.dmg * k) } : b)) }));
}

const captain = SHORE_ENEMIES.find((e) => e.id === 'captain')!;
const yrsa = ICE_ENEMIES.find((e) => e.id === 'yrsa')!;

export const SECRET_ENEMIES: EnemyDef[] = [
  {
    ...captain, id: 'wrecker', name: 'Red Osk', model: 'wrecker', hp: SECRET.wrecker.hp, xp: 500, gold: [260, 320],
    boss: {
      title: 'the Wrecker King', intro: 'Every wreck on this coast is mine. So are you.', outro: 'No more false lights on the rocks.',
      phases: [
        { at: 1, moves: ['cutlass', 'rush', 'pistol', 'anchor'] },
        { at: 0.6, moves: ['cutlass', 'rush', 'anchorRing', 'broadside', 'grapeshot'], speed: 1.2, opener: 'broadside', line: 'Fire everything! Sink the whole beach!' },
      ],
    },
    moves: borrow(captain, ['cutlass', 'rush', 'pistol', 'anchor', 'anchorRing', 'broadside', 'grapeshot'], SECRET.wrecker.damage),
  },
  {
    ...yrsa, id: 'huntress', name: 'Sefa', model: 'huntress', hp: SECRET.huntress.hp, xp: 900, gold: [380, 440],
    drops: [{ id: 'rootsilver', chance: 1, n: 5 }],
    boss: {
      title: 'the Pale Huntress', intro: 'I have been so quiet. How did you find me?', outro: 'The wood forgets her name, and then remembers it.',
      phases: [
        { at: 1, moves: ['stabs', 'sweep', 'cast', 'run'] },
        { at: 0.5, moves: ['frenzy', 'volley', 'run', 'cast'], speed: 1.15, opener: 'volley', line: 'Good. Now I can stop holding back.' },
      ],
    },
    moves: borrow(yrsa, ['stabs', 'sweep', 'cast', 'volley', 'run', 'frenzy'], SECRET.huntress.damage),
  },
];
