// What the hand holds in the editor: the chosen cells, the size of what is being drawn, and the four handles that make
// the room larger or smaller. Everything keeps its size on the screen whatever the zoom.

import type { CellArea } from '../../editorSelection';
import { TILE_SIZE as T, type LevelData } from '../../types';
import type { Ctx, StudioView } from './look';
import { tag, type Pen } from './marks';

export type RoomSide = 'left' | 'right' | 'top' | 'bottom';

export interface EditorHands {
  area: CellArea | null;
  /** A rectangle being drawn: only its size is written here. */
  drawn: CellArea | null;
  /** The rectangle will be erased. */
  erases: boolean;
  /** The handle under the mouse, and the cells it adds (or takes away, below zero) while it is pulled. */
  side: RoomSide | null;
  pull: number;
}

export interface EdgeHandle {
  side: RoomSide;
  x: number;
  y: number;
  w: number;
  h: number;
}

const LONG = 64;
const THICK = 10;
const AWAY = 8;

/** The handles in world pixels, each in the middle of the part of its edge that is in view. */
export function edgeHandles(level: Pick<LevelData, 'cols' | 'rows'>, view: StudioView, zoom: number): EdgeHandle[] {
  const [W, H] = [level.cols * T, level.rows * T];
  const [long, thick, away] = [LONG / zoom, THICK / zoom, AWAY / zoom];
  const mid = (from: number, size: number, all: number) => (Math.max(0, from) + Math.min(all, from + size)) / 2 - long / 2;
  const [x, y] = [mid(view.x, view.w, W), mid(view.y, view.h, H)];
  return [
    { side: 'left', x: -away - thick, y, w: thick, h: long },
    { side: 'right', x: W + away, y, w: thick, h: long },
    { side: 'top', x, y: -away - thick, w: long, h: thick },
    { side: 'bottom', x, y: H + away, w: long, h: thick },
  ];
}

const sizeOf = (a: CellArea) => `${a.c1 - a.c0 + 1} × ${a.r1 - a.r0 + 1}`;

export function drawHands(ctx: Ctx, pen: Pen, level: LevelData, hands: EditorHands, view: StudioView, zoom: number, timeSec: number): void {
  const px = 1 / zoom;
  ctx.save();
  if (hands.area) {
    const { c0, r0, c1, r1 } = hands.area;
    const [x, y, w, h] = [c0 * T, r0 * T, (c1 - c0 + 1) * T, (r1 - r0 + 1) * T];
    ctx.fillStyle = 'rgba(138, 255, 200, 0.14)';
    ctx.fillRect(x, y, w, h);
    ctx.lineWidth = 4.5 * px;
    ctx.strokeStyle = 'rgba(7, 19, 30, 0.85)';
    ctx.strokeRect(x, y, w, h);
    ctx.lineWidth = 2 * px;
    ctx.strokeStyle = '#8affc8';
    if (c0 !== c1 || r0 !== r1) {
      ctx.setLineDash([8 * px, 5 * px]);
      ctx.lineDashOffset = -timeSec * 14 * px;
    }
    ctx.strokeRect(x, y, w, h);
    ctx.setLineDash([]);
  }
  if (hands.drawn) {
    const { c0, r0, c1, r1 } = hands.drawn;
    if (hands.erases) {
      ctx.fillStyle = 'rgba(255, 90, 130, 0.35)';
      ctx.fillRect(c0 * T, r0 * T, (c1 - c0 + 1) * T, (r1 - r0 + 1) * T);
    }
    if (c0 !== c1 || r0 !== r1) tag(ctx, sizeOf(hands.drawn), ((c0 + c1 + 1) / 2) * T, r0 * T - 14 * px, hands.erases ? '#ff9db5' : '#8affc8', zoom);
  }
  if (hands.side && hands.pull !== 0) {
    const flat = hands.side === 'left' || hands.side === 'right';
    const first = hands.side === 'left' || hands.side === 'top';
    const [cols, rows] = [level.cols + (flat ? hands.pull : 0), level.rows + (flat ? 0 : hands.pull)];
    const [x, y] = [flat && first ? -hands.pull * T : 0, !flat && first ? -hands.pull * T : 0];
    // The band that comes or goes.
    const band = Math.abs(hands.pull) * T;
    ctx.fillStyle = hands.pull > 0 ? 'rgba(138, 255, 200, 0.3)' : 'rgba(255, 90, 130, 0.4)';
    const out = hands.pull > 0;
    const at = first ? (out ? -band : 0) : (flat ? level.cols : level.rows) * T - (out ? 0 : band);
    if (flat) ctx.fillRect(at, 0, band, level.rows * T);
    else ctx.fillRect(0, at, level.cols * T, band);
    ctx.strokeStyle = '#8affc8';
    ctx.lineWidth = 2.5 * px;
    pen.rect(x, y, cols * T, rows * T);
    const hand = edgeHandles({ cols, rows }, { ...view, x: view.x - x, y: view.y - y }, zoom).find((h) => h.side === hands.side)!;
    // The size stays in view even when the edge is pulled out of it.
    const inView = (v: number, from: number, size: number) => Math.max(from + 60 * px, Math.min(from + size - 60 * px, v));
    tag(ctx, `${cols} × ${rows}`, inView(x + hand.x + hand.w / 2, view.x, view.w), inView(y + hand.y + hand.h / 2, view.y, view.h), '#8affc8', zoom);
  } else {
    for (const h of edgeHandles(level, view, zoom)) {
      const hot = hands.side === h.side;
      ctx.beginPath();
      ctx.roundRect(h.x, h.y, h.w, h.h, (THICK / 2) * px);
      ctx.fillStyle = hot ? '#8affc8' : '#c0cdf0';
      ctx.fill();
      ctx.lineWidth = 2.5 * px;
      ctx.strokeStyle = '#0c1228';
      ctx.stroke();
    }
  }
  ctx.restore();
}
