// How Léon feels under the hand. Lengths in tiles, times in seconds.
export const T = {
  half: 0.34, tall: 1.25, /** Half of the small box he is when he swims. */ curl: 0.33,
  run: 9.2, accel: 95, brake: 120, airAccel: 68, airBrake: 34,
  gravity: 54, light: 0.52, /** Near the top of a held jump the pull is lighter: time to aim. */ hang: 2.6, fall: 19.5,
  jump: 17.4, cut: 0.42, coyote: 0.1, memory: 0.12,
  slide: 6.2, kickX: 10.6, kickY: 15.6, kickHold: 0.13, grab: 0.09,
  /** Under the snow. */
  swim: 15.5, slow: 7.5, turn: 11, turnSlow: 14, rise: 9, enter: 13,
  /** Out of the snow. */
  burst: 21.2, burstSide: 17.5, burstLight: 0.16, flick: 1.13, flickWindow: 0.1,
  /** The dive in the air: straight, short, once until he lands or finds a flake. */
  lunge: 20, lungeTime: 0.17, lungeAfter: 0.62,
  spikes: 0.2, dead: 0.62,
} as const;
