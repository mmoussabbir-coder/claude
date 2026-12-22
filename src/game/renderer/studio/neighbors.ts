// The rooms that touch the one on the table, each in its own look, dimmed: one sees what the edges must meet.

import { TILE_SIZE as T, ZONES, type LevelData } from '../../types';
import { computeRoomPreviewSignature, type EditorRenderOverlay, type GravityRenderer } from '../../renderer';
import type { Ctx } from './look';
import { tag } from './marks';

interface Picture {
  level: LevelData;
  sig: string;
  cv: HTMLCanvasElement;
}
const pictures = new Map<string, Picture>();
const TILE_PX = 24;
let last = 0;

/** At most one picture is made per call, and none while the hand or the sheets of the room are at work. */
export function drawNeighbors(r: GravityRenderer, ctx: Ctx, o: EditorRenderOverlay, zoom: number, busy: boolean): void {
  if (!o.edgeNeighbors?.length || o.worldCol === undefined || o.worldRow === undefined) return;
  const now = performance.now();
  let mayPaint = !busy && now - last > 60;
  const W = o.level.cols * T;
  const H = o.level.rows * T;
  for (const nb of o.edgeNeighbors) {
    const x = (nb.worldCol - o.worldCol) * T;
    const y = (nb.worldRow - o.worldRow) * T;
    const w = nb.cols * T;
    const h = nb.rows * T;
    const level = o.neighborLevels?.get(nb.roomId);
    let pic = pictures.get(nb.roomId);
    if (level && mayPaint && pic?.level !== level) {
      const sig = computeRoomPreviewSignature(level);
      if (pic?.sig === sig) pic.level = level;
      else {
        const cv = pic?.cv ?? document.createElement('canvas');
        r.pictureRenderer().renderRoomPreviewToCanvas(cv, level, TILE_PX, sig);
        pic = { level, sig, cv };
        pictures.delete(nb.roomId);
        pictures.set(nb.roomId, pic);
        if (pictures.size > 16) pictures.delete(pictures.keys().next().value!);
        mayPaint = false;
        last = performance.now();
      }
    }
    ctx.save();
    ctx.globalAlpha = 0.42;
    if (pic) ctx.drawImage(pic.cv, x, y, w, h);
    else {
      ctx.fillStyle = ZONES[nb.zone].wall;
      ctx.fillRect(x, y, w, h);
    }
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1.5 / zoom;
    ctx.setLineDash([8 / zoom, 6 / zoom]);
    ctx.strokeRect(x, y, w, h);
    ctx.restore();
    // Its name, just outside the shared edge.
    const right = x >= W;
    const left = x + w <= 0;
    const name = nb.roomName.split(' — ').pop() ?? nb.roomName;
    if (right || left) {
      const yy = Math.max(y, 0) + 16 / zoom;
      ctx.save();
      ctx.font = `700 ${11 / Math.max(0.55, zoom)}px "JetBrains Mono", monospace`;
      const tw = ctx.measureText(`← ${name}`).width + 10 / zoom;
      ctx.restore();
      tag(ctx, right ? `${name} →` : `← ${name}`, right ? W + 10 / zoom : -10 / zoom - tw, yy, '#dfe8ff', zoom, 'left');
    } else tag(ctx, y < 0 ? `↑ ${name}` : `↓ ${name}`, Math.max(x, 0) + 14 / zoom, y < 0 ? -16 / zoom : H + 16 / zoom, '#dfe8ff', zoom, 'left');
  }
}
