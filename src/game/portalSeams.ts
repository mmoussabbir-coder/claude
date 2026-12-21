// Airlocks between chapters in a precision world.
// Chapters are laid out with a gap of empty columns between them. Wherever the last column of one
// chapter's room and the first column of the next chapter's room are both open on the same rows,
// those rows form an airlock: walking into it carries Nova across the gap (see checkPortalEntry).
// A chapter may also start at another height than the one before ended: then the only opening of the last
// room leads to the only opening of the next one, up or down (see offsetSeam).

import type { PortalSeamPair } from './simulation';
import { ContinuousRoomRegion, TILE_SIZE, TileType } from './types';

/** Largest gap, in columns, that an airlock may bridge. */
export const MAX_SEAM_GAP_COLS = 24;

interface SeamSource {
  continuousRegions: ContinuousRoomRegion[];
  tiles: number[][];
  tilesRevision: number;
}

/** The open runs of a column, over the rows of a region: [first row, row after the last]. */
function openRuns(region: ContinuousRoomRegion, isOpen: (row: number) => boolean): [number, number][] {
  const runs: [number, number][] = [];
  for (let row = region.localRow0; row < region.localRow0 + region.rows; row++) {
    if (!isOpen(row)) continue;
    const last = runs[runs.length - 1];
    if (last && last[1] === row) last[1] = row + 1;
    else runs.push([row, row + 1]);
  }
  return runs;
}

/** The airlock between two rooms that follow each other but share no row: one opening each, of the same height. */
function offsetSeam(a: ContinuousRoomRegion, b: ContinuousRoomRegion, isAir: (row: number, col: number) => boolean): PortalSeamPair | null {
  const aEdgeCol = a.localCol0 + a.cols - 1;
  const out = openRuns(a, (row) => isAir(row, aEdgeCol));
  const into = openRuns(b, (row) => isAir(row, b.localCol0));
  if (out.length !== 1 || into.length !== 1 || out[0][1] - out[0][0] !== into[0][1] - into[0][0]) return null;
  return {
    a: { x: (aEdgeCol + 1) * TILE_SIZE, y0: out[0][0] * TILE_SIZE, y1: out[0][1] * TILE_SIZE, side: 'right', zone: a.zone, regionId: a.id },
    b: { x: b.localCol0 * TILE_SIZE, y0: into[0][0] * TILE_SIZE, y1: into[0][1] * TILE_SIZE, side: 'left', zone: b.zone, regionId: b.id },
  };
}

const cache = new WeakMap<ContinuousRoomRegion[], { rev: number; pairs: PortalSeamPair[] }>();

export function getPortalSeams(src: SeamSource): PortalSeamPair[] {
  const regions = src.continuousRegions;
  const hit = cache.get(regions);
  if (hit && hit.rev === src.tilesRevision) return hit.pairs;

  const tiles = src.tiles;
  const isAir = (row: number, col: number) => tiles[row]?.[col] === TileType.AIR;
  const pairs: PortalSeamPair[] = [];
  for (const a of regions) {
    for (const b of regions) {
      if (a === b || a.zone === b.zone) continue;
      const gap = b.localCol0 - (a.localCol0 + a.cols);
      if (gap < 0 || gap > MAX_SEAM_GAP_COLS) continue;
      const rowFrom = Math.max(a.localRow0, b.localRow0);
      const rowTo = Math.min(a.localRow0 + a.rows, b.localRow0 + b.rows);
      if (rowTo <= rowFrom) {
        const pair = gap > 0 && regions.indexOf(b) === regions.indexOf(a) + 1 ? offsetSeam(a, b, isAir) : null;
        if (pair) pairs.push(pair);
        continue;
      }
      const aEdgeCol = a.localCol0 + a.cols - 1;
      const bEdgeCol = b.localCol0;
      let runStart = -1;
      for (let row = rowFrom; row <= rowTo; row++) {
        const open = row < rowTo && isAir(row, aEdgeCol) && isAir(row, bEdgeCol);
        if (open && runStart < 0) runStart = row;
        if (!open && runStart >= 0) {
          const y0 = runStart * TILE_SIZE;
          const y1 = row * TILE_SIZE;
          pairs.push({
            a: { x: (aEdgeCol + 1) * TILE_SIZE, y0, y1, side: 'right', zone: a.zone, regionId: a.id },
            b: { x: bEdgeCol * TILE_SIZE, y0, y1, side: 'left', zone: b.zone, regionId: b.id },
          });
          runStart = -1;
        }
      }
    }
  }
  cache.set(regions, { rev: src.tilesRevision, pairs });
  return pairs;
}
