// Walking, then running. On the ground Nova starts at a walk; if the direction stays held, the speed grows on itself
// (slowly at first, then faster and faster) until she runs. In the air nothing changes: a jump from a standstill
// reaches as far as it always did, and she lands with the speed she had.

import type { PlayerState } from '../simulation';

export const WALK_SPEED = 130;
export const RUN_SPEED = 325;
/** Where the exponential starts from, under the walk: the closer to WALK_SPEED, the longer she walks. */
const BASE = 104;
const GROWTH = 4.1;
/** What is left of the run when she turns round: a stride or two, not the whole walk again. */
const TURN_KEEP = 0.5;
/** How fast the run is lost once the key is let go. */
const LOSS = 1500;

/** The speed her legs give her this frame, on ordinary ground. */
export function stepStride(p: PlayerState, ix: number, dt: number): number {
  if (ix === 0) {
    p.stride = Math.max(WALK_SPEED, p.stride - LOSS * dt);
    return p.stride;
  }
  if (p.strideDir !== ix) {
    p.stride = WALK_SPEED + (p.stride - WALK_SPEED) * TURN_KEEP;
    p.strideDir = ix;
  }
  if (p.grounded) p.stride += (p.stride - BASE) * GROWTH * dt;
  // Speed she already has, from a jump, a dash or a belt, is hers.
  if (p.vx * ix > p.stride) p.stride = p.vx * ix;
  p.stride = Math.min(RUN_SPEED, p.stride);
  return p.stride;
}

/** 0 at a walk, 1 at a run: how far the legs have gone from one to the other. */
export const runAmount = (vx: number): number => Math.max(0, Math.min(1, (Math.abs(vx) - WALK_SPEED - 15) / (RUN_SPEED - WALK_SPEED - 55)));

/** How fast the legs turn, in radians a second: a walk takes shorter steps than a run. */
export const cadence = (vx: number): number => Math.abs(vx) * (0.062 - 0.014 * runAmount(vx));
