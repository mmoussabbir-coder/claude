// Dream blocks: which sides of a cell are the outer edge of its block (used to draw joined blocks).

import { TileType } from '../types';

/** Which sides of a dream tile are the block's outer edge (bit set = no dream tile on that side). */
export const DREAM_TOP = 1;
export const DREAM_RIGHT = 2;
export const DREAM_BOTTOM = 4;
export const DREAM_LEFT = 8;

export function dreamEdgeMask(tiles: number[][], col: number, row: number): number {
  const isDream = (c: number, r: number) => tiles[r]?.[c] === TileType.DREAM;
  return (
    (isDream(col, row - 1) ? 0 : DREAM_TOP) |
    (isDream(col + 1, row) ? 0 : DREAM_RIGHT) |
    (isDream(col, row + 1) ? 0 : DREAM_BOTTOM) |
    (isDream(col - 1, row) ? 0 : DREAM_LEFT)
  );
}

/** Nova's pull on a dream block's grid: strength 1 while she flies through it, less when beside it. */
export interface DreamWell {
  x: number;
  y: number;
  strength: number;
}
