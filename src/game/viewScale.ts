// How far the game camera is zoomed out.
//
// The world used to be drawn at one screen pixel per world pixel, so a 1080p screen showed about 17
// rows of tiles: barely one room, and nothing of what lies around it. The play canvas now shows a
// fixed number of rows whatever the window height (as console platformers do), and never zooms in.

import { TILE_SIZE } from './types';

/**
 * Rows of tiles visible from top to bottom of the screen: the height of a campaign room, so a whole
 * room fits without the world looking far away (20 rows felt too zoomed out in a small window).
 */
export const VISIBLE_ROWS = 16;
/** Never shrink the world below this (very short windows would make Nova tiny). */
const MIN_SCALE = 0.6;

/** Screen px per world px for a play canvas this tall (css px). */
export function viewScaleFor(cssHeight: number): number {
  if (!(cssHeight > 0)) return 1;
  return Math.max(MIN_SCALE, Math.min(1, cssHeight / (VISIBLE_ROWS * TILE_SIZE)));
}

let current = 1;

/** The scale the play canvas uses right now (set by its resize handler). */
export function getViewScale(): number {
  return current;
}

export function setViewScale(scale: number): void {
  current = scale > 0 ? scale : 1;
}
