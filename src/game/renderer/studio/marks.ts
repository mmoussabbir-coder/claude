// What the play does not show and the maker needs: where players start, how far a platform goes, where the wind stops,
// which cell starts a scene. And the pen that draws the tools so that they read on any paper.

import { TILE_SIZE as T, TileType, WireType, type LevelData, type Rotation } from '../../types';
import { tileReach } from '../../reach';
import { clamp } from '../helpers';
import { drawStudioReachPreview, PISTON_STOPS, studioReachCells, WIND_STOPS } from '../tiles';
import type { Ctx, StudioView, ToolInks } from './look';

export const SLOT_COLORS = ['#ff4d5a', '#ff9429', '#ffe033', '#2ee56e', '#22e6f0', '#4f8cff', '#b366ff', '#ff66c4'];

/** A pen for the tools. In the first look it changes nothing; in the others each line lies on a dark one. */
export interface Pen {
  /** Strokes the current path. */
  stroke(): void;
  rect(x: number, y: number, w: number, h: number): void;
  /** The colour of a tool in this look, given its colour in the first one. */
  ink(neon: string): string;
  tint(neon: string): string;
}

export function penFor(ctx: Ctx, inks: ToolInks | null, zoom: number): Pen {
  if (!inks) return { stroke: () => ctx.stroke(), rect: (x, y, w, h) => ctx.strokeRect(x, y, w, h), ink: (c) => c, tint: (c) => c };
  const twice = (draw: () => void) => {
    const [c, w, a] = [ctx.strokeStyle, ctx.lineWidth, ctx.globalAlpha];
    ctx.strokeStyle = inks.halo;
    ctx.lineWidth = w + 2.6 / zoom;
    ctx.globalAlpha = a * 0.85;
    draw();
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.globalAlpha = a;
    draw();
  };
  return {
    stroke: () => twice(() => ctx.stroke()),
    rect: (x, y, w, h) => twice(() => ctx.strokeRect(x, y, w, h)),
    ink: () => inks.line,
    tint: () => inks.tint,
  };
}

/** A small label that keeps its size on the screen. */
export function tag(ctx: Ctx, text: string, x: number, y: number, color: string, zoom: number, align: 'center' | 'left' = 'center'): void {
  const px = 1 / Math.max(0.55, zoom);
  ctx.save();
  ctx.font = `700 ${11 * px}px "JetBrains Mono", monospace`;
  const w = ctx.measureText(text).width + 10 * px;
  const h = 17 * px;
  const x0 = align === 'left' ? x : x - w / 2;
  ctx.fillStyle = 'rgba(12, 14, 24, 0.92)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4 * px;
  ctx.beginPath();
  ctx.roundRect(x0, y - h / 2, w, h, 4 * px);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x0 + 5 * px, y + 0.5 * px);
  ctx.restore();
}

/** Two hairlines side by side: the light one shows on dark ground, the dark one on light ground. */
export function drawGrid(ctx: Ctx, inks: ToolInks, zoom: number, dpr: number, c0: number, c1: number, r0: number, r1: number): void {
  const px = 1 / (zoom * dpr);
  for (const [color, off] of [[inks.gridDark, px], [inks.gridLight, 0]] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let c = c0; c <= c1; c++) ctx.rect(c * T + off, r0 * T, px, (r1 - r0) * T);
    for (let r = r0; r <= r1; r++) ctx.rect(c0 * T, r * T + off, (c1 - c0) * T, px);
    ctx.fill();
  }
}

/** Everything of the room that the play hides. */
export function drawHidden(ctx: Ctx, level: LevelData, pen: Pen, view: StudioView, zoom: number, wiring: boolean): void {
  const near = (c: number, r: number, pad: number) => (c + pad) * T > view.x && (c - pad) * T < view.x + view.w && (r + pad) * T > view.y && (r - pad) * T < view.y + view.h;
  ctx.save();
  ctx.lineCap = 'round';
  for (const e of level.entities) {
    if (!near(e.col, e.row, 16)) continue;
    const x = e.col * T;
    const y = e.row * T;
    const cx = x + T / 2;
    const cy = y + T / 2;
    const rot = ((e.rotation ?? 0) & 3) as Rotation;
    ctx.setLineDash([]);
    ctx.lineWidth = 2 / zoom;
    if (e.kind === 'spawn') {
      ctx.strokeStyle = '#8affc8';
      pen.rect(x + 3, y + 3, T - 6, T - 6);
      tag(ctx, 'DÉPART', cx, y + T + 12 / zoom, '#8affc8', zoom);
    } else if (e.kind === 'spawn_slot') {
      const slot = clamp(Math.round(Number(e.playerSlot) || 2), 2, 8);
      ctx.strokeStyle = SLOT_COLORS[slot - 1];
      ctx.setLineDash([7, 5]);
      pen.rect(x + 5, y + 5, T - 10, T - 10);
      ctx.setLineDash([]);
      tag(ctx, `JOUEUR ${slot}`, cx, cy, SLOT_COLORS[slot - 1], zoom);
    } else if (e.kind === 'story_trigger') {
      ctx.strokeStyle = '#c99bff';
      ctx.setLineDash([5, 5]);
      pen.rect(x + 5, y + 5, T - 10, T - 10);
      ctx.setLineDash([]);
      tag(ctx, 'HISTOIRE', cx, y - 4 / zoom, '#d9bcff', zoom);
    } else if (e.kind === 'room_door') {
      tag(ctx, e.targetRoomId ? 'PORTE' : 'PORTE · nulle part', cx, y - 10 / zoom, e.targetRoomId ? '#8affc8' : '#ff8aa0', zoom);
    } else if (e.kind === 'plat_h' || e.kind === 'plat_v') {
      const flat = e.kind === 'plat_h';
      const d = clamp(Number(e.moveDist ?? (flat ? 1.3 : 1.85)), 0.2, 12) * T;
      const by = flat ? cy + 16 : cy;
      const ends = flat ? [[cx - d, by], [cx + d, by]] : [[cx, by - d], [cx, by + d]];
      ctx.strokeStyle = pen.ink('#8affc8');
      ctx.setLineDash([8, 7]);
      ctx.beginPath();
      ctx.moveTo(ends[0][0], ends[0][1]);
      ctx.lineTo(ends[1][0], ends[1][1]);
      pen.stroke();
      ctx.setLineDash([]);
      for (const [px, py] of ends) {
        ctx.beginPath();
        if (flat) {
          ctx.moveTo(px, py - 9);
          ctx.lineTo(px, py + 9);
        } else {
          ctx.moveTo(px - 9, py);
          ctx.lineTo(px + 9, py);
        }
        pen.stroke();
      }
      dot(ctx, cx, by, zoom);
    } else if (e.kind === 'plat_arc') {
      const deg = clamp(Number(e.arcDeg ?? 150), 15, 360);
      const mid = [Math.PI / 2, Math.PI, -Math.PI / 2, 0][rot];
      const half = (deg * Math.PI) / 360;
      ctx.strokeStyle = pen.ink('#8affc8');
      ctx.setLineDash([8, 7]);
      ctx.beginPath();
      ctx.arc(cx, cy, clamp(Number(e.arcRadius ?? 2.2), 0.4, 10) * T, mid - half, mid + half);
      pen.stroke();
      ctx.setLineDash([]);
      dot(ctx, cx, cy, zoom);
    }
  }
  const [c0, c1] = [Math.max(0, Math.floor(view.x / T) - 12), Math.min(level.cols - 1, Math.ceil((view.x + view.w) / T) + 12)];
  const [r0, r1] = [Math.max(0, Math.floor(view.y / T) - 12), Math.min(level.rows - 1, Math.ceil((view.y + view.h) / T) + 12)];
  for (let r = r0; r <= r1; r++)
    for (let c = c0; c <= c1; c++) {
      const t = level.tiles[r][c];
      // A cable alone, or inside a wall, hardly shows in the play.
      if (wiring && level.wires[r]?.[c] === WireType.CONDUIT) dot(ctx, (c + 0.5) * T, (r + 0.5) * T, Math.max(1.4, zoom * 1.6), '#7fd8ff');
      if (t !== TileType.WIND && t !== TileType.CRYO_PISTON) continue;
      const value = level.rotations?.[r]?.[c];
      const rot = ((value ?? 0) & 3) as Rotation;
      const reach = tileReach(t, value);
      drawStudioReachPreview(ctx, c, r, rot, studioReachCells(level.tiles, c, r, rot, reach, t === TileType.WIND ? WIND_STOPS : PISTON_STOPS), reach, '186, 230, 253', true);
    }
  ctx.restore();
}

/** The cell a moving thing belongs to: where to click to change it. */
function dot(ctx: Ctx, x: number, y: number, zoom: number, color = '#8affc8'): void {
  ctx.fillStyle = '#0c0e18';
  ctx.beginPath();
  ctx.arc(x, y, 5.5 / zoom, 0, 7);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, 3.2 / zoom, 0, 7);
  ctx.fill();
}
