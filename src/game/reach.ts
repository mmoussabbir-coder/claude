// Reach of a wind turbine (how many blocks its stream pushes) and of a cryo piston (how many ice
// blocks it pushes out), set per cell in the studio.
//
// Stored like the conveyor speed, above the rotation bits of the cell's rotation value (bits 2–5),
// so it travels with the room through world compile, resize, copies, rotation and saved edits.
// Code 0 is the old fixed reach (4 for wind, 3 for a piston), so every room made before this
// setting plays exactly as it did.

import { TileType } from './types';

const REACH_SHIFT = 2;
const REACH_MASK = 15 << REACH_SHIFT;

export interface ReachSpec {
  /** Reach when nothing is set (the reach before this setting existed). */
  def: number;
  min: number;
  max: number;
}

/** Wind turbine: blocks of air in front of it that push (its own cell pushes too). */
export const WIND_REACH: ReachSpec = { def: 4, min: 1, max: 12 };
/** Cryo piston: ice blocks it pushes out when Cryo [E] is on. */
export const PISTON_REACH: ReachSpec = { def: 3, min: 1, max: 8 };

/** The reach setting of a tile type, or null if it has none. */
export function reachSpec(tile: TileType | number | undefined): ReachSpec | null {
  if (tile === TileType.WIND) return WIND_REACH;
  if (tile === TileType.CRYO_PISTON) return PISTON_REACH;
  return null;
}

function clampReach(spec: ReachSpec, n: number): number {
  return Math.max(spec.min, Math.min(spec.max, Math.round(n)));
}

/** Reach of a wind or piston cell from its rotation value (its default when unset). */
export function tileReach(tile: TileType | number | undefined, value: number | undefined): number {
  const spec = reachSpec(tile);
  if (!spec) return 0;
  const code = (Math.trunc(Number(value) || 0) & REACH_MASK) >> REACH_SHIFT;
  return code === 0 ? spec.def : clampReach(spec, code);
}

/** Same rotation value with another reach (the default is stored as "unset"). */
export function withReach(tile: TileType | number | undefined, value: number | undefined, n: number): number {
  const base = Math.trunc(Number(value) || 0) & ~REACH_MASK;
  const spec = reachSpec(tile);
  if (!spec) return base;
  const r = clampReach(spec, n);
  return r === spec.def ? base : base | (r << REACH_SHIFT);
}
