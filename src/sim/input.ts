/** One step of intent. The input layer turns any device into this; tests and the bot write it directly. */
export interface PlayerInput {
  /** Desired movement in world space, length 0..1. */
  mx: number;
  mz: number;
  /** World angle the player is aiming at. */
  aim: number;
  /** True when the aim is deliberate (mouse or right stick) and not just the walking direction. */
  aimed: boolean;
  light: boolean;
  heavy: boolean;
  heavyHeld: boolean;
  blockHeld: boolean;
  dodge: boolean;
  /** 0 = none, otherwise the skill slot 1..3. */
  skill: number;
  interact: boolean;
  potion: boolean;
  tonic: boolean;
  swap: boolean;
  /** Pressed: lock on to the nearest enemy, or let go. */
  lock: boolean;
  /** -1 or 1 picks the next enemy that way while locked on. */
  lockTurn: number;
}

export const idleInput = (): PlayerInput => ({
  mx: 0,
  mz: 0,
  aim: 0,
  aimed: false,
  light: false,
  heavy: false,
  heavyHeld: false,
  blockHeld: false,
  dodge: false,
  skill: 0,
  interact: false,
  potion: false,
  tonic: false,
  swap: false,
  lock: false,
  lockTurn: 0,
});
