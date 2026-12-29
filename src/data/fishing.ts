/** Fishing. The numbers to tune are here. */
export const FISHING = {
  /** Shortest and longest wait for a bite, in seconds. */
  waitMin: 2,
  waitMax: 5,
  /** How long you have to press the button once a fish bites, in seconds. */
  biteTime: 0.9,
  /** Walking this far from the spot reels the line in, in metres. */
  leash: 1,
};

/** `chance` is a share of all bites: a fish with 6 bites twice as often as one with 3. `gold` is paid on the catch. */
export const FISH = [
  { id: 'herring', name: 'Grey Herring', chance: 6, gold: 5 },
  { id: 'cod', name: 'Rock Cod', chance: 3, gold: 12 },
  { id: 'eel', name: 'Lantern Eel', chance: 1, gold: 40 },
];
