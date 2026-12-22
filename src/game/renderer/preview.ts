// Room preview thumbnails for the world map and atlas.
// Methods of GravityRenderer, attached to its prototype in ../renderer.ts.

import { LevelData, TILE_SIZE, ZONES } from '../types';
import type { GravityRenderer } from '../renderer';
import { computeRoomPreviewSignature } from '../renderer';
import { styleOfRoom } from '../style';
import { paintRoomWhole } from './studio/board';

/** The rooms of a map wear different looks: their pictures are made by a renderer of their own, so that the one on screen keeps its sheets. */
let painter: GravityRenderer | null = null;
export function pictureRenderer(this: GravityRenderer): GravityRenderer {
  return (painter ??= new (this.constructor as new () => GravityRenderer)());
}

export function computeEffectivePreviewTilePx(this: GravityRenderer, level: LevelData, requestedTilePx = 24): number {
  const maxDim = Math.max(1, level.cols, level.rows);
  return Math.max(10, Math.min(requestedTilePx, Math.floor(1536 / maxDim)));
}

export function hasCachedRoomPreview(this: GravityRenderer, level: LevelData, sig: string, requestedTilePx = 24): boolean {
  const effTilePx = this.computeEffectivePreviewTilePx(level, requestedTilePx);
  const cached = this.previewCache.get(level.id);
  return Boolean(cached && cached.sig === sig && cached.tilePx === effTilePx);
}

/**
 * Renders a cached real-game snapshot of a room using the exact in-game auto-tiled walls,
 * special blocks, BFS wiring/tubes, moving platforms, and all 20 vector enemies + boss for World Atlas.
 */
export function renderRoomPreviewToCanvas(this: GravityRenderer, 
  canvas: HTMLCanvasElement,
  level: LevelData,
  tilePx = 24,
  precomputedSig?: string
): void {
  const effTilePx = this.computeEffectivePreviewTilePx(level, tilePx);
  const outW = Math.max(1, level.cols * effTilePx);
  const outH = Math.max(1, level.rows * effTilePx);
  if (canvas.width !== outW || canvas.height !== outH) {
    canvas.width = outW;
    canvas.height = outH;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const sig = precomputedSig ?? computeRoomPreviewSignature(level);
  let cached = this.previewCache.get(level.id);

  if (!cached || cached.sig !== sig || cached.tilePx !== effTilePx) {
    const theme = ZONES[level.zone];
    const off = cached?.canvas ?? document.createElement('canvas');
    if (off.width !== outW || off.height !== outH) {
      off.width = outW;
      off.height = outH;
    }
    const octx = off.getContext('2d');
    if (octx && !paintInLook(this, octx, level, effTilePx / TILE_SIZE)) {
      const grad = octx.createLinearGradient(0, 0, 0, outH);
      grad.addColorStop(0, theme.voidDeep);
      grad.addColorStop(1, theme.tint);
      octx.fillStyle = grad;
      octx.fillRect(0, 0, outW, outH);

      // Subtle interior ambient ribs
      octx.fillStyle = theme.wallCore;
      octx.globalAlpha = 0.22;
      for (let x = effTilePx * 4; x < outW; x += effTilePx * 10) {
        octx.fillRect(x, 0, effTilePx * 0.7, outH);
      }
      octx.globalAlpha = 1;

      // Render directly at target scale into real world tile coordinates (TILE_SIZE = 64)
      const scale = effTilePx / TILE_SIZE;
      const previewTime = 0.85;
      octx.save();
      octx.scale(scale, scale);

      for (let r = 0; r < level.rows; r++) {
        for (let c = 0; c < level.cols; c++) {
          this.drawTileCellToContext(
            octx,
            level.tiles,
            level.cols,
            level.rows,
            c,
            r,
            c * TILE_SIZE,
            r * TILE_SIZE,
            theme,
            true
          );
        }
      }

      this.drawSpecialTilesRange(octx, level, theme, previewTime, 0, level.cols - 1, 0, level.rows - 1);
      this.drawWiringPreviewRange(octx, level, sig, theme, previewTime, 0, level.cols - 1, 0, level.rows - 1);
      this.drawStaticEntitiesRange(octx, level, theme, previewTime, 0, level.cols - 1, 0, level.rows - 1);
      octx.restore();
    }

    if (cached) this.previewCache.delete(level.id);
    cached = { canvas: off, sig, tilePx: effTilePx };
    this.previewCache.set(level.id, cached);

    while (this.previewCache.size > 48) {
      const oldestKey = this.previewCache.keys().next().value;
      if (oldestKey === undefined) break;
      this.previewCache.delete(oldestKey);
    }
  } else {
    // Refresh LRU order on cache hit
    this.previewCache.delete(level.id);
    this.previewCache.set(level.id, cached);
  }

  ctx.clearRect(0, 0, outW, outH);
  ctx.drawImage(cached.canvas, 0, 0, outW, outH);
}

/** The room in its own look. False for the first look, and for a half-built room that cannot be shown yet. */
function paintInLook(r: GravityRenderer, ctx: CanvasRenderingContext2D, level: LevelData, scale: number): boolean {
  const look = styleOfRoom(level);
  if (look === 'neon') {
    r.wear('neon');
    return false;
  }
  try {
    const rd = r.pictureRenderer();
    rd.wear(look);
    paintRoomWhole(rd, ctx, level, scale);
    return true;
  } catch {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    return false;
  }
}
