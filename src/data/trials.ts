export type TrialMode = 'rush' | 'survival';

/** Brannagh's pit. All numbers that decide how hard it is and what it pays. */
export const TRIALS = {
  /** Seconds to breathe before each boss or wave. */
  rest: 4,
  rush: {
    /** Bosses in the order they come. Only those already beaten in the story take part. */
    bosses: ['captain', 'mother', 'keeper', 'yrsa', 'ilvane'],
    /** Share of health and flask charges given back after each boss. */
    heal: 0.25,
    flask: 1,
    gold: 140,
  },
  survival: {
    heal: 0.2,
    /** One flask charge comes back after every this many waves. */
    flaskEvery: 2,
    /** Gold for a wave is `gold` plus `goldPerWave` for each wave before it. */
    gold: 20,
    goldPerWave: 6,
    /** Points to buy enemies with, see `CAST`. */
    budget: 4,
    budgetPerWave: 1.1,
    maxEnemies: 8,
    /** Added to the health and damage of enemies with each wave. */
    hpPerWave: 0.05,
    dmgPerWave: 0.03,
    /** A big one comes with every this many waves. */
    bigEvery: 5,
  },
};

/** Who can turn up in the endless fight, what they cost, and from which wave on. */
export const CAST: { type: string; cost: number; from: number; big?: boolean }[] = [
  { type: 'wolf', cost: 1, from: 1 }, { type: 'archer', cost: 1.2, from: 1 }, { type: 'thornling', cost: 0.8, from: 1 },
  { type: 'shade', cost: 2, from: 2 }, { type: 'lancer', cost: 2, from: 3 }, { type: 'wisp', cost: 1.6, from: 4 },
  { type: 'icehound', cost: 1.5, from: 5 }, { type: 'whaleman', cost: 2, from: 5 }, { type: 'rimecrab', cost: 2, from: 6 },
  { type: 'choirguard', cost: 2.4, from: 7 }, { type: 'acolyte', cost: 2, from: 8 }, { type: 'jelly', cost: 1.6, from: 8 },
  { type: 'brute', cost: 4, from: 1, big: true }, { type: 'sentinel', cost: 5, from: 6, big: true }, { type: 'wight', cost: 5, from: 6, big: true }, { type: 'templar', cost: 6, from: 11, big: true },
];

/**
 * New Game+: how much stronger enemies are on the second voyage, by region (1 shore, 2 forest, 3 the rest).
 * The hero keeps everything, so the first places need the biggest push. Every voyage after that adds `more`.
 */
export const NEXT_VOYAGE: { regions: Record<1 | 2 | 3, { hp: number; dmg: number; xp: number; gold: number }>; more: { hp: number; dmg: number } } = {
  regions: {
    1: { hp: 4.2, dmg: 2.7, xp: 3.6, gold: 2.5 },
    2: { hp: 2.4, dmg: 1.8, xp: 2.1, gold: 1.6 },
    3: { hp: 1.55, dmg: 1.35, xp: 1.3, gold: 1.3 },
  },
  more: { hp: 0.25, dmg: 0.12 },
};
