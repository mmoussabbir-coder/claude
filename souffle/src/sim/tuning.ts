// Every number of the movement, in tiles and seconds. The bench lets one change them while playing.
export const T = {
  // Body: half width, half height. Hot she stands taller than a tile, cold she fits under one.
  hw: 0.38,
  hotHh: 0.56,
  coldHh: 0.42,
  headHh: 0.4,
  growSpeed: 9,

  // The generous hand.
  coyote: 0.1,
  buffer: 0.12,
  cornerUp: 0.34,
  cornerSide: 0.3,
  step: 0.09,

  // Hot, on the ground and in the air.
  hotRun: 7.4,
  hotAcc: 62,
  hotTurn: 100,
  hotStop: 72,
  hotOver: 46,
  hotAirAcc: 46,
  hotAirStop: 26,
  hotAirOver: 9,
  hotAirOverIdle: 17,
  crawl: 0.45,

  // Cold.
  coldRun: 8.6,
  coldAcc: 20,
  coldBrake: 17,
  coldStop: 1.6,
  coldPlant: 14,
  coldAirAcc: 17,
  coldAirBrake: 17,
  coldAirDrag: 0.5,
  coldMax: 27,
  slopeG: 33,
  launch: 9,
  bounce: 0.24,
  bounceMin: 6,

  // Up and down.
  gUp: 52,
  gCut: 128,
  gHang: 24,
  hang: 2.6,
  gFall: 56,
  hotJump: 17.9,
  coldJump: 14.6,
  hotFall: 17.5,
  hotFastFall: 23,
  coldFall: 34,
  /** Speed against hard ground, straight into it, that breaks her when cold. */
  shatter: 27.5,

  // Holding on.
  stickVy: -3.5,
  oozeWait: 0.35,
  ooze: 0.9,
  oozeFast: 6.5,
  creep: 2.2,
  wallJumpX: 8.4,
  wallJumpY: 16.6,
  wallJumpLock: 0.11,
  wallMemory: 0.12,

  // The stretch and the sling.
  reach: 2.6,
  reachRate: 6.5,
  reachTurn: 20,
  aimHold: 0.06,
  slingMin: 9,
  slingMax: 20.5,
  slingFree: 0.13,
  slingG: 48,
  assist: 0.16,

  // Glass and water.
  breakSpeed: 11,
  breakKeep: 0.93,
  skipSpeed: 9.5,
  skipKeep: 0.89,
  skipUp: 4.6,
  shockGrace: 0.05,
  waterG: 17,
  waterSink: 5.2,
  waterWalk: 4.4,
  waterAcc: 18,
  waterJump: 11.2,

  // Grates, sand, moving air.
  grateDrag: 7,
  grateMove: 4.2,
  grateSink: 1.6,
  sandRun: 0.5,
  sandDrag: 26,
  fuseTime: 0.1,
  windPull: 60,

  // Death to alive again.
  rebirth: 0.55,
};
/** Thickness of the panes inside their cell: a standing one is in the middle, a lying one is flush with the floor. */
export const PANE_V0 = 0.4, PANE_V1 = 0.6, PANE_H0 = 0, PANE_H1 = 0.2;
