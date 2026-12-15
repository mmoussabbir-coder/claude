// Airlocks between chapters in a precision world.
// Chapters are laid out with a gap of empty columns between them. Wherever the last column of one
// chapter's room and the first column of the next chapter's room are both open on the same rows,
// those rows form an airlock: walking into it carries Nova across the gap (see checkPortalEntry).

import type { PortalSeamPair } from './simulation';
import { ContinuousRoomRegion, TILE_SIZE, TileType } from './types';

/** Largest gap, in columns, that an airlock may bridge. */
export const MAX_SEAM_GAP_COLS = 24;

interface SeamSource {
  continuousRegions: ContinuousRoomRegion[];
  tiles: number[][];
  tilesRevision: number;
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
      if (rowTo <= rowFrom) continue;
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
