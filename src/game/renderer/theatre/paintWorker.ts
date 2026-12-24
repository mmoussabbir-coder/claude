// The painters of the model theatre, away from the thread that draws the game: they paint the room that comes next, and
// the walls just out of view, while she plays. painter.ts gives the orders and hangs what comes back.

import './workerPage';
import type { GameSimulation } from '../../simulation';
import { TILE_SIZE as T, type ZoneId } from '../../types';
import { bakeBackstage, backGel, paintBack } from './backstage';
import { canvas, setDensity } from './bake';
import { gelAt, gelOfRoom } from './finish';
import { bakeSet } from './set';
import { paintFace, paintGlass } from './walls';

export interface Region { id: string; zone: ZoneId; localCol0: number; localRow0: number; cols: number; rows: number }
export type Order =
  | { n: 0; fonts: ReadonlyArray<readonly [string, ArrayBuffer]> }
  | { n: number; density: number; set: { id: string; zone: ZoneId; w: number; h: number; viewW: number; viewH: number; side: 0 | 1 } }
  | { n: number; density: number; wall: { c0: number; r0: number; c1: number; r1: number; behind: boolean; zone: ZoneId; level: { id: string; zone: ZoneId }; regions: Region[]; tiles: number[][] } };
/** `strips`: the picture cut in upright bands, so that the page takes them to the graphics card one at a time. */
export interface Picture { w: number; h: number; strips: ImageBitmap[] }
export type Delivery = { n: number; ready?: boolean; back?: Picture; near?: Picture; size?: [number, number, number, number]; face?: ImageBitmap };

const scope = self as unknown as { onmessage: ((e: MessageEvent<Order>) => void) | null; postMessage(m: Delivery, transfer?: Transferable[]): void; fonts: FontFaceSet };
const STRIP = 512;
const bitmap = (cv: HTMLCanvasElement): ImageBitmap => (cv as unknown as OffscreenCanvas).transferToImageBitmap();

function cut(cv: HTMLCanvasElement): Picture {
  const strips: ImageBitmap[] = [];
  for (let x = 0; x < cv.width; x += STRIP) {
    const [s, g] = canvas(Math.min(STRIP, cv.width - x), cv.height);
    g.drawImage(cv, -x, 0);
    strips.push(bitmap(s));
  }
  return { w: cv.width, h: cv.height, strips };
}

scope.onmessage = async ({ data: o }) => {
  if ('fonts' in o) {
    for (const [name, bytes] of o.fonts) scope.fonts.add(await new FontFace(name, bytes).load());
    scope.postMessage({ n: 0, ready: true });
    return;
  }
  setDensity(o.density);
  if ('set' in o) {
    const { id, zone, w, h, viewW, viewH, side } = o.set;
    const work = (side ? bakeBackstage : bakeSet)(id, gelOfRoom(id, zone), w, h, viewW, viewH);
    let r = work.next();
    while (!r.done) r = work.next();
    const back = cut(r.value.back);
    const near = cut(r.value.near);
    scope.postMessage({ n: o.n, back, near, size: [r.value.bw, r.value.bh, r.value.nw, r.value.nh] }, [...back.strips, ...near.strips]);
    return;
  }
  const { c0, r0, c1, r1, behind, zone, level, regions, tiles } = o.wall;
  const sim = { tiles, level, continuousRegions: regions, getZoneAtCell: () => zone } as unknown as GameSimulation;
  const [cv, g] = canvas((c1 - c0) * T * o.density, (r1 - r0) * T * o.density);
  g.scale(o.density, o.density);
  if (behind) paintBack(g, sim, backGel(gelAt(sim, c0, r0)), c0, r0, c1, r1);
  else paintFace(g, sim, c0, r0, c1, r1);
  paintGlass(g, sim, c0, r0, c1, r1);
  const face = bitmap(cv);
  scope.postMessage({ n: o.n, face }, [face]);
};
