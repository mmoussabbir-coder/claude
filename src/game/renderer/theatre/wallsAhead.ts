// The walls just out of view, painted by the worker (painter.ts) before they are seen.

import type { GameSimulation } from '../../simulation';
import type { Glass } from '../glass';
import { discard, putBack } from '../cut';
import { letGo } from '../memory';
import { canvas } from './bake';
import { onPainterLost, wallPainter } from './painter';
import { CHUNK, getChunk, wanted } from './walls';

/** Pieces the painters are at work on, and what they were made of when they were asked for. */
const ordered = new Map<string, number>();
export const forgetWalls = (): void => ordered.clear();
onPainterLost(forgetWalls);

/** Asks for a piece of wall that will soon be in view. False if there is no painter: the page has to do it. */
export function askChunk(sim: GameSimulation, cc: number, cr: number, behind: boolean, glass: Glass | null): boolean {
  if (!wallPainter.here) return false;
  const sum = wanted(sim, cc, cr, behind);
  const id = `${cc}_${cr}${behind ? 'b' : ''}`;
  if (sum === null || ordered.get(id) === sum || wallPainter.busy >= 3) return true;
  ordered.set(id, sum);
  const { level } = sim;
  const c0 = cc * CHUNK;
  const r0 = cr * CHUNK;
  const c1 = Math.min(level.cols, c0 + CHUNK);
  const r1 = Math.min(level.rows, r0 + CHUNK);
  // With the squares around it, for its edges; rows and columns keep their numbers.
  const tiles: number[][] = [];
  for (let r = Math.max(0, r0 - 4); r < Math.min(level.rows, r1 + 4); r++) {
    const row: number[] = [];
    for (let c = Math.max(0, c0 - 6); c < Math.min(level.cols, c1 + 6); c++) row[c] = sim.tiles[r][c];
    tiles[r] = row;
  }
  const regions = sim.continuousRegions
    .filter((g) => g.localCol0 < c1 + 8 && g.localCol0 + g.cols > c0 - 8)
    .map((g) => ({ id: g.id, zone: g.zone, localCol0: g.localCol0, localRow0: g.localRow0, cols: g.cols, rows: g.rows }));
  wallPainter.order({ wall: { c0, r0, c1, r1, behind, zone: sim.getZoneAtCell(c0, r0), level: { id: level.id, zone: level.zone }, regions, tiles } }, (d) => {
    const keep = (cv: HTMLCanvasElement): void => {
      if (ordered.get(id) === sum) ordered.delete(id);
      // Unless the map changed meanwhile, or the piece came into view and was painted on the spot.
      if (sim.level === level && wanted(sim, cc, cr, behind) === sum) getChunk(sim, cc, cr, behind, cv);
      else letGo(cv);
    };
    const face = d.wall!;
    if (glass?.holds(face.w, face.h)) return glass.receive('theatre', face, false, keep);
    const [cv, g] = canvas(face.w, face.h);
    face.squares.forEach((b, i) => putBack(g, face, i, b));
    discard(face);
    keep(cv);
  });
  return true;
}
