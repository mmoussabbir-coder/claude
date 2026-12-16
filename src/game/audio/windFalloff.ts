// How loud a sound source in the room is from a distance, as a 0…1 "nearness": wind turbines (the
// wind ambience) and beat blocks (their swap tick).
//
// It follows the way sound fades in the open: inversely with distance, around a reference distance
// (where it is at half), so walking up to a source makes it grow steadily instead of jumping from
// silent to full over a few steps. A soft window fades it to silence at its hearing range, so it
// never cuts off abruptly, and it tops out at 1 right next to the source.

/** 0…1 nearness at `distanceTiles`: half at `refTiles` (+1), silent from `hearTiles`. */
export function soundNearness(distanceTiles: number, refTiles: number, hearTiles: number): number {
  if (!Number.isFinite(distanceTiles) || distanceTiles >= hearTiles) return 0;
  const d = Math.max(0, distanceTiles - 1);
  const inverse = refTiles / (refTiles + d);
  // Fade the last stretch smoothly to zero (smoothstep over the outer 40 % of the range).
  const u = Math.min(1, Math.max(0, (hearTiles - distanceTiles) / (hearTiles * 0.4)));
  return inverse * u * u * (3 - 2 * u);
}

/** Farthest distance (tiles) a turbine can be heard from (half as loud at 4 tiles). */
export const WIND_HEAR_TILES = 16;

/** 0…1: how loud the nearest turbine is, from the distance (tiles) between Nova and its centre. */
export function windNearness(distanceTiles: number): number {
  return soundNearness(distanceTiles, 3, WIND_HEAR_TILES);
}

/** Farthest distance (tiles) a beat block's tick can be heard from: a small click, heard close. */
export const BEAT_HEAR_TILES = 12;

/** 0…1: how loud the beat blocks tick, from the distance (tiles) to the nearest one (half at 3). */
export function beatNearness(distanceTiles: number): number {
  return soundNearness(distanceTiles, 2, BEAT_HEAR_TILES);
}
