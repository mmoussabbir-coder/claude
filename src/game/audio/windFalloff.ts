// How loud a wind turbine sounds from a distance, as a 0…1 "nearness" for the wind ambience.
//
// It follows the way sound fades in the open: inversely with distance, around a reference distance
// (REF tiles, where it is at half), so walking up to a turbine makes it grow steadily instead of
// jumping from silent to full over a few steps. A soft window fades it to silence at HEAR tiles, so
// it never cuts off abruptly, and it tops out at 1 right next to the blades (the mix keeps that top
// level moderate, see setWindAmbience).

/** Distance (tiles) at which a turbine is half as loud as right next to it. */
const REF = 3;
/** Farthest distance (tiles) a turbine can be heard from. */
export const WIND_HEAR_TILES = 16;

/** 0…1: how loud the nearest turbine is, from the distance (tiles) between Nova and its centre. */
export function windNearness(distanceTiles: number): number {
  if (!Number.isFinite(distanceTiles) || distanceTiles >= WIND_HEAR_TILES) return 0;
  const d = Math.max(0, distanceTiles - 1);
  const inverse = REF / (REF + d);
  // Fade the last stretch smoothly to zero (smoothstep over the outer 40 % of the range).
  const u = Math.min(1, Math.max(0, (WIND_HEAR_TILES - distanceTiles) / (WIND_HEAR_TILES * 0.4)));
  const windowGain = u * u * (3 - 2 * u);
  return inverse * windowGain;
}
