// Level editor rendering.
// Methods of GravityRenderer, attached to its prototype in ../renderer.ts.

import { LevelData, TILE_SIZE, TileType, ZONES } from '../types';
import { levelPortalNetwork, PORTAL_CHANNELS, type PortalNode } from '../portals';
import { isElectricTube } from '../wiring';
import { styleOfRoom } from '../style';
import { boardOf, STUDIO_LOOKS } from './studio/board';
import { blockPicture } from './studio/icons';
import type { StudioView, ToolInks } from './studio/look';
import { drawGrid, drawHidden, penFor, SLOT_COLORS, type Pen } from './studio/marks';
import { drawNeighbors } from './studio/neighbors';
import type { GravityRenderer, EditorRenderOverlay } from '../renderer';

/* =========================================================================
   LEVEL EDITOR LIVE VIEWPORT RENDERER
   ========================================================================= */
export function renderEditor(this: GravityRenderer, 
  ctx: CanvasRenderingContext2D,
  overlay: EditorRenderOverlay,
  viewW: number,
  viewH: number,
  timeSec: number
): void {
  const {
    level,
    camX,
    camY,
    zoom,
    showGrid,
    showWiring,
    showLighting,
    hoverCol,
    hoverRow,
    selectedItem,
    brushRotation,
    activeTool,
    rectDrag,
  } = overlay;
  const theme = ZONES[level.zone];
  const worldW = level.cols * TILE_SIZE;
  const worldH = level.rows * TILE_SIZE;
  // Cells in view (camera-culled for 60 FPS even at 96x36 max grid!)
  const visC0 = Math.max(0, Math.floor(camX / TILE_SIZE) - 1);
  const visC1 = Math.min(level.cols - 1, Math.ceil((camX + viewW / zoom) / TILE_SIZE) + 1);
  const visR0 = Math.max(0, Math.floor(camY / TILE_SIZE) - 1);
  const visR1 = Math.min(level.rows - 1, Math.ceil((camY + viewH / zoom) / TILE_SIZE) + 1);
  const inks = drawInLook(this, ctx, overlay, viewW, viewH, timeSec);
  const pen = penFor(ctx, inks, zoom);
  if (!inks) drawPlain.call(this, ctx, overlay, viewW, viewH, timeSec, visC0, visC1, visR0, visR1);

  // Editor Grid Overlay (viewport-culled)
  if (showGrid) {
    if (inks) {
      drawGrid(ctx, inks, zoom, ctx.getTransform().a / zoom, visC0, Math.min(level.cols, visC1 + 1), visR0, Math.min(level.rows, visR1 + 1));
    } else {
      const gX0 = visC0 * TILE_SIZE;
      const gX1 = Math.min(level.cols, visC1 + 1) * TILE_SIZE;
      const gY0 = visR0 * TILE_SIZE;
      const gY1 = Math.min(level.rows, visR1 + 1) * TILE_SIZE;
      ctx.strokeStyle = 'rgba(180, 205, 255, 0.14)';
      ctx.lineWidth = 1 / zoom;
      ctx.beginPath();
      for (let c = visC0; c <= Math.min(level.cols, visC1 + 1); c++) {
        ctx.moveTo(c * TILE_SIZE, gY0);
        ctx.lineTo(c * TILE_SIZE, gY1);
      }
      for (let r = visR0; r <= Math.min(level.rows, visR1 + 1); r++) {
        ctx.moveTo(gX0, r * TILE_SIZE);
        ctx.lineTo(gX1, r * TILE_SIZE);
      }
      ctx.stroke();
    }

    // World border highlight
    ctx.strokeStyle = pen.ink(theme.accent);
    ctx.globalAlpha = inks ? 1 : 0.45;
    ctx.lineWidth = 2 / zoom;
    pen.rect(0, 0, worldW, worldH);
    ctx.globalAlpha = 1;
  }

  // Rectangle drag marquee
  if (rectDrag) {
    const minC = Math.min(rectDrag.c0, rectDrag.c1);
    const maxC = Math.max(rectDrag.c0, rectDrag.c1);
    const minR = Math.min(rectDrag.r0, rectDrag.r1);
    const maxR = Math.max(rectDrag.r0, rectDrag.r1);
    ctx.fillStyle = pen.tint('rgba(138, 255, 200, 0.18)');
    ctx.strokeStyle = pen.ink(theme.accent);
    ctx.lineWidth = 2 / zoom;
    ctx.fillRect(minC * TILE_SIZE, minR * TILE_SIZE, (maxC - minC + 1) * TILE_SIZE, (maxR - minR + 1) * TILE_SIZE);
    pen.rect(minC * TILE_SIZE, minR * TILE_SIZE, (maxC - minC + 1) * TILE_SIZE, (maxR - minR + 1) * TILE_SIZE);
  }

  // Track & animate tile placement pop ring in Editor
  const snapMeta = `${level.id}_${level.cols}x${level.rows}`;
  const totalCells = level.cols * level.rows;
  if (this.prevEditorSnapMeta !== snapMeta || this.prevEditorSnap.length !== totalCells) {
    this.prevEditorSnap = new Uint8Array(totalCells);
    for (let r = 0; r < level.rows; r++) {
      for (let c = 0; c < level.cols; c++) {
        this.prevEditorSnap[r * level.cols + c] = ((level.tiles[r]?.[c] ?? 0) ^ ((level.wires[r]?.[c] ?? 0) << 4)) & 0xff;
      }
    }
    this.prevEditorSnapMeta = snapMeta;
    this.editorTilePopMap.clear();
  } else {
    for (let r = 0; r < level.rows; r++) {
      for (let c = 0; c < level.cols; c++) {
        const idx = r * level.cols + c;
        const v = ((level.tiles[r]?.[c] ?? 0) ^ ((level.wires[r]?.[c] ?? 0) << 4)) & 0xff;
        if (this.prevEditorSnap[idx] !== v) {
          this.prevEditorSnap[idx] = v;
          this.editorTilePopMap.set(idx, timeSec);
        }
      }
    }
  }
  for (const [idx, t0] of this.editorTilePopMap.entries()) {
    const age = timeSec - t0;
    if (age < 0 || age > 0.26) {
      this.editorTilePopMap.delete(idx);
      continue;
    }
    const pFrac = age / 0.26;
    const pc = idx % level.cols;
    const pr = (idx - pc) / level.cols;
    const px = pc * TILE_SIZE;
    const py = pr * TILE_SIZE;
    const grow = pFrac * 8;
    ctx.save();
    ctx.globalAlpha = (1 - pFrac) * 0.85;
    ctx.strokeStyle = pen.ink('#8affc8');
    ctx.lineWidth = 2.4 / zoom;
    pen.rect(px - grow * 0.5, py - grow * 0.5, TILE_SIZE + grow, TILE_SIZE + grow);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    ctx.restore();
  }

  // Portal links: always shown, a portal's destination is part of reading the room.
  if (inks) drawHidden(ctx, level, pen, { x: camX, y: camY, w: viewW / zoom, h: viewH / zoom }, zoom, showWiring);
  drawEditorPortalLinks(ctx, level, overlay.portalTargets, zoom, timeSec, pen);

  // Animated dashed signal preview links in Editor (SwitchTrig->A/B, Plate->Laser)
  if (showWiring) {
    const sTrig: Array<{ x: number; y: number }> = [];
    const sBlocks: Array<{ x: number; y: number }> = [];
    const lasers: Array<{ x: number; y: number }> = [];
    for (let r = 0; r < level.rows; r++) {
      for (let c = 0; c < level.cols; c++) {
        const t = level.tiles[r]?.[c];
        const cx = (c + 0.5) * TILE_SIZE;
        const cy = (r + 0.5) * TILE_SIZE;
        if (t === TileType.SWITCH_TRIG) sTrig.push({ x: cx, y: cy });
        else if (t === TileType.SWITCH_A || t === TileType.SWITCH_B) sBlocks.push({ x: cx, y: cy });
        else if (t === TileType.LASER_GATE) lasers.push({ x: cx, y: cy });
      }
    }
    ctx.save();
    ctx.lineCap = 'round';
    ctx.setLineDash([8, 6]);
    ctx.lineDashOffset = -timeSec * 45;

    if (sTrig.length > 0 && sBlocks.length > 0) {
      ctx.strokeStyle = inks ? '#c4b0ff' : '#a78bfa';
      ctx.globalAlpha = inks ? 0.5 : 0.28;
      ctx.lineWidth = 1.6 / zoom;
      for (const tr of sTrig) {
        for (const sb of sBlocks) {
          ctx.beginPath();
          ctx.moveTo(tr.x, tr.y);
          ctx.lineTo(sb.x, sb.y);
          pen.stroke();
        }
      }
    }
    const plates = level.entities.filter((e) => e.kind === 'plate');
    if (plates.length > 0 && lasers.length > 0) {
      ctx.strokeStyle = '#ff6a98';
      ctx.globalAlpha = inks ? 0.5 : 0.28;
      ctx.lineWidth = 1.6 / zoom;
      for (const pl of plates) {
        const px = (pl.col + 0.5) * TILE_SIZE;
        const py = (pl.row + 0.5) * TILE_SIZE;
        for (const ls of lasers) {
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(ls.x, ls.y);
          pen.stroke();
        }
      }
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Live Multiplayer (2–8 players) Spawn Footprint Preview Overlay
  if (overlay.showMpPreview) {
    const p1 = level.entities.find((e) => e.kind === 'spawn');
    const customPads = new Map<number, { col: number; row: number }>();
    for (const e of level.entities) {
      if (e.kind === 'spawn_slot') {
        const slot = Math.max(2, Math.min(8, Math.round(Number(e.playerSlot) || 2)));
        customPads.set(slot, { col: e.col, row: e.row });
      }
    }
    if (p1) {
      const baseX = (p1.col + 0.5) * TILE_SIZE;
      const baseY = (p1.row + 1) * TILE_SIZE - 24;
      const solidAt = (x: number, y: number) => {
        const row = Math.floor(y / TILE_SIZE);
        const lCol = Math.floor((x - 10) / TILE_SIZE);
        const rCol = Math.floor((x + 10) / TILE_SIZE);
        const lt = level.tiles[row]?.[lCol];
        const rt = level.tiles[row]?.[rCol];
        return lt === TileType.SOLID || lt === TileType.CRACK || rt === TileType.SOLID || rt === TileType.CRACK;
      };
      ctx.save();
      const total = 8;
      for (let pi = 0; pi < total; pi++) {
        const slot = pi + 1;
        const pad = customPads.get(slot);
        const step = Math.min(18, 72 / (total - 1));
        const stagger = (pi - (total - 1) * 0.5) * step;
        const px = pad ? (pad.col + 0.5) * TILE_SIZE : baseX + stagger;
        const py = pad ? (pad.row + 1) * TILE_SIZE - 24 : baseY;
        const blocked = solidAt(px, py);
        const color = blocked ? '#ff4b6e' : SLOT_COLORS[pi] ?? '#57d2ff';
        const bob = Math.sin(timeSec * 3 + pi * 0.9) * 2.5;
        if (pad) {
          ctx.strokeStyle = inks ? color : `${color}55`;
          ctx.lineWidth = 1.4 / zoom;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(baseX, baseY);
          ctx.lineTo(px, py);
          pen.stroke();
          ctx.setLineDash([]);
        }
        ctx.fillStyle = `${color}38`;
        ctx.strokeStyle = color;
        ctx.lineWidth = 2 / zoom;
        ctx.beginPath();
        ctx.arc(px, py + bob, 11, 0, Math.PI * 2);
        ctx.fill();
        pen.stroke();
        ctx.fillStyle = '#070b1a';
        ctx.beginPath();
        ctx.roundRect(px - 10, py + bob - 26, 20, 13, 3);
        ctx.fill();
        ctx.fillStyle = color;
        ctx.font = '700 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`P${slot}`, px, py + bob - 16);
      }
      ctx.restore();
    }
  }

  // Active Selected / Inspected Cell highlight in Editor
  if (overlay.selectedCell && overlay.selectedCell.col >= 0 && overlay.selectedCell.row >= 0) {
    const sx = overlay.selectedCell.col * TILE_SIZE;
    const sy = overlay.selectedCell.row * TILE_SIZE;
    ctx.save();
    ctx.strokeStyle = '#38f9d7';
    ctx.fillStyle = pen.tint('rgba(56, 249, 215, 0.14)');
    ctx.lineWidth = 2.8 / zoom;
    ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
    pen.rect(sx + 1, sy + 1, TILE_SIZE - 2, TILE_SIZE - 2);
    ctx.restore();
  }

  // Hover tile cursor + Live Rotated Ghost Preview
  if (hoverCol >= 0 && hoverCol < level.cols && hoverRow >= 0 && hoverRow < level.rows) {
    const hx = hoverCol * TILE_SIZE;
    const hy = hoverRow * TILE_SIZE;
    const hcx = hx + TILE_SIZE * 0.5;
    const hcy = hy + TILE_SIZE * 0.5;
    const isCorner = (hoverCol === 0 || hoverCol === level.cols - 1) && (hoverRow === 0 || hoverRow === level.rows - 1);
    const isBorder = overlay.allowBorderEdit
      ? isCorner
      : hoverCol === 0 || hoverCol === level.cols - 1 || hoverRow === 0 || hoverRow === level.rows - 1;

    if (activeTool === 'select') {
      ctx.save();
      ctx.strokeStyle = pen.ink('#8affc8');
      ctx.fillStyle = pen.tint('rgba(138, 255, 200, 0.10)');
      ctx.lineWidth = 2.2 / zoom;
      ctx.fillRect(hx, hy, TILE_SIZE, TILE_SIZE);
      const clen = 12;
      ctx.beginPath();
      ctx.moveTo(hx + 2, hy + 2 + clen); ctx.lineTo(hx + 2, hy + 2); ctx.lineTo(hx + 2 + clen, hy + 2);
      ctx.moveTo(hx + TILE_SIZE - 2 - clen, hy + 2); ctx.lineTo(hx + TILE_SIZE - 2, hy + 2); ctx.lineTo(hx + TILE_SIZE - 2, hy + 2 + clen);
      ctx.moveTo(hx + TILE_SIZE - 2, hy + TILE_SIZE - 2 - clen); ctx.lineTo(hx + TILE_SIZE - 2, hy + TILE_SIZE - 2); ctx.lineTo(hx + TILE_SIZE - 2 - clen, hy + TILE_SIZE - 2);
      ctx.moveTo(hx + 2 + clen, hy + TILE_SIZE - 2); ctx.lineTo(hx + 2, hy + TILE_SIZE - 2); ctx.lineTo(hx + 2, hy + TILE_SIZE - 2 - clen);
      pen.stroke();
      ctx.restore();
    } else if (activeTool === 'rotate') {
      ctx.strokeStyle = pen.ink('#57d2ff');
      ctx.lineWidth = 2.5 / zoom;
      pen.rect(hx + 2, hy + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      ctx.fillStyle = pen.tint('rgba(87, 210, 255, 0.14)');
      ctx.fillRect(hx, hy, TILE_SIZE, TILE_SIZE);
      ctx.beginPath();
      ctx.arc(hcx, hcy, 15, -Math.PI * 0.65, Math.PI * 0.85);
      pen.stroke();
    } else {
      ctx.strokeStyle = isBorder ? '#ff3e7f' : pen.ink(selectedItem ? selectedItem.accentColor : theme.accent);
      ctx.lineWidth = 2.5 / zoom;
      pen.rect(hx + 1, hy + 1, TILE_SIZE - 2, TILE_SIZE - 2);
      ctx.fillStyle = isBorder ? 'rgba(255, 62, 127, 0.14)' : pen.tint('rgba(138, 255, 200, 0.12)');
      ctx.fillRect(hx, hy, TILE_SIZE, TILE_SIZE);

      // Live ghost preview for rotatable items, Thin Beam & Electric Tubes
      if (!isBorder && selectedItem && (activeTool === 'brush' || activeTool === 'rect')) {
        // In the other looks, the block itself as it will be once placed.
        const ghost = inks && blockPicture(level, selectedItem, selectedItem.rotatable ? brushRotation : 0);
        if (ghost) {
          ctx.globalAlpha = 0.7;
          ctx.drawImage(ghost.cv, hx - 2 * TILE_SIZE, hy - 2 * TILE_SIZE, 5 * TILE_SIZE, 5 * TILE_SIZE);
          ctx.globalAlpha = 1;
        } else if (selectedItem.layer === 'wire' && selectedItem.wireType && isElectricTube(selectedItem.wireType)) {
          ctx.save();
          ctx.globalAlpha = 0.72;
          this.drawElectricTubeCell(ctx, hcx, hcy, selectedItem.wireType, brushRotation, true, timeSec, theme, false);
          ctx.restore();
        } else if (selectedItem.tileType === TileType.THIN_SOLID) {
          this.drawThinSolidTile(
            ctx,
            hx,
            hy,
            hoverCol,
            hoverRow,
            level.tiles,
            level.rotations,
            brushRotation,
            theme,
            0.72
          );
        } else if (selectedItem.rotatable) {
          ctx.save();
          ctx.translate(hcx, hcy);
          ctx.rotate(brushRotation * Math.PI * 0.5);
          ctx.strokeStyle = pen.ink(selectedItem.accentColor);
          ctx.fillStyle = pen.ink(selectedItem.accentColor);
          ctx.globalAlpha = inks ? 1 : 0.72;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(0, -18);
          ctx.lineTo(9, -6);
          ctx.lineTo(-9, -6);
          ctx.closePath();
          if (inks) pen.stroke();
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(0, -6);
          ctx.lineTo(0, 14);
          pen.stroke();
          ctx.restore();
        }
        if (selectedItem.rotatable) {
          const deg = brushRotation * 90;
          ctx.fillStyle = 'rgba(10, 15, 34, 0.88)';
          ctx.fillRect(hx + 2, hy + 2, 28, 13);
          ctx.fillStyle = '#8affc8';
          ctx.font = '700 9.5px monospace';
          ctx.textAlign = 'left';
          ctx.fillText(`${deg}°`, hx + 5, hy + 11.5);
        }
      }
    }

    // Crisp pulsing gamepad reticle so the active tile is unmistakable from across the room
    if (overlay.padCursorActive) {
      const pulse = 0.5 + 0.5 * Math.sin(timeSec * 6.5);
      const pad = (3 + pulse * 3) / zoom;
      const corner = Math.max(10, 14 / Math.max(0.6, zoom));
      ctx.save();
      ctx.strokeStyle = isBorder ? '#ff6b98' : '#38f9d7';
      ctx.globalAlpha = 0.72 + pulse * 0.28;
      ctx.lineWidth = 3 / zoom;
      ctx.shadowColor = isBorder ? '#ff3e7f' : '#38f9d7';
      ctx.shadowBlur = 10;
      const x0 = hx - pad;
      const y0 = hy - pad;
      const x1 = hx + TILE_SIZE + pad;
      const y1 = hy + TILE_SIZE + pad;
      ctx.beginPath();
      ctx.moveTo(x0, y0 + corner); ctx.lineTo(x0, y0); ctx.lineTo(x0 + corner, y0);
      ctx.moveTo(x1 - corner, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1, y0 + corner);
      ctx.moveTo(x1, y1 - corner); ctx.lineTo(x1, y1); ctx.lineTo(x1 - corner, y1);
      ctx.moveTo(x0 + corner, y1); ctx.lineTo(x0, y1); ctx.lineTo(x0, y1 - corner);
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.restore();

  // Optional Lightmap preview in Editor
  if (showLighting && !inks) {
    this.lightCount = 0;
    for (let c = 3; c < level.cols - 2; c += 7) {
      this.pushLight(c * TILE_SIZE, 2 * TILE_SIZE, 340, '#b5d6ff', 0.72);
    }
    for (const e of level.entities) {
      this.pushLight((e.col + 0.5) * TILE_SIZE, (e.row + 0.5) * TILE_SIZE, 170, theme.accent, 0.65);
    }
    this.renderPass4Lightmap(ctx, camX, camY, viewW, viewH, theme.ambientLight, zoom);
  }
}

/** The room in plain, readable blocks: the first look of the game. Leaves `ctx` in world pixels. */
function drawPlain(
  this: GravityRenderer,
  ctx: CanvasRenderingContext2D,
  overlay: EditorRenderOverlay,
  viewW: number,
  viewH: number,
  timeSec: number,
  visC0: number,
  visC1: number,
  visR0: number,
  visR1: number
): void {
  const { level, camX, camY, zoom, showWiring } = overlay;
  const theme = ZONES[level.zone];
  const worldW = level.cols * TILE_SIZE;
  const worldH = level.rows * TILE_SIZE;
  this.wear('neon');
  this.editorBusy = false;

  // Pass 1: Zone Backdrop, left out of the plain view of a room that wears another look
  if (overlay.plain && styleOfRoom(level) !== 'neon') {
    ctx.fillStyle = '#0b1022';
    ctx.fillRect(0, 0, viewW, viewH);
  } else this.renderPass1Backdrop(ctx, camX, camY, viewW, viewH, theme, timeSec, true);

  // Keep tile cache synced only when edits/zone/size/rotations change
  this.rebuildTileCache(level.tiles, level.cols, level.rows, theme, true, overlay.cacheKey, level.rotations);

  ctx.save();
  ctx.scale(zoom, zoom);
  ctx.translate(-camX, -camY);

  // Subtle world bounds backdrop
  ctx.fillStyle = 'rgba(8, 12, 26, 0.35)';
  ctx.fillRect(0, 0, worldW, worldH);

  // Pass 2: Cached Auto-Tiles (clipped to visible camera bounds)
  const csx = Math.max(0, Math.floor(camX));
  const csy = Math.max(0, Math.floor(camY));
  const csw = Math.min(worldW - csx, Math.ceil(viewW / zoom) + 2);
  const csh = Math.min(worldH - csy, Math.ceil(viewH / zoom) + 2);
  if (csw > 0 && csh > 0) {
    ctx.drawImage(this.tileCache, csx, csy, csw, csh, csx, csy, csw, csh);
  }

  // Ghost Neighbor Preview Strips outside borders in Continuous World Studio
  if (overlay.edgeNeighbors && overlay.edgeNeighbors.length > 0 && overlay.worldCol !== undefined && overlay.worldRow !== undefined) {
    const myWC = overlay.worldCol;
    const myWR = overlay.worldRow;
    ctx.save();
    for (const nb of overlay.edgeNeighbors) {
      const nbTheme = ZONES[nb.zone];
      const ox = (nb.worldCol - myWC) * TILE_SIZE;
      const oy = (nb.worldRow - myWR) * TILE_SIZE;
      ctx.globalAlpha = 0.42;
      for (let nr = 0; nr < nb.rows; nr++) {
        for (let nc = 0; nc < nb.cols; nc++) {
          const gx = ox + nc * TILE_SIZE;
          const gy = oy + nr * TILE_SIZE;
          if (gx + TILE_SIZE < -TILE_SIZE * 4 || gx > worldW + TILE_SIZE * 4) continue;
          if (gy + TILE_SIZE < -TILE_SIZE * 4 || gy > worldH + TILE_SIZE * 4) continue;
          const nt = nb.tiles[nr]?.[nc] ?? TileType.AIR;
          if (nt === TileType.AIR) continue;
          ctx.fillStyle =
            nt === TileType.CRACK
              ? '#ff8a5c'
              : nt === TileType.WATER
              ? '#38bdf8'
              : nt === TileType.ONEWAY || nt === TileType.BRIDGE_DECK
              ? nbTheme.accent
              : nbTheme.wall;
          ctx.fillRect(gx, gy, TILE_SIZE, TILE_SIZE);
        }
      }
      ctx.globalAlpha = 0.72;
      ctx.strokeStyle = nbTheme.accent;
      ctx.lineWidth = 2 / zoom;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(ox, oy, nb.cols * TILE_SIZE, nb.rows * TILE_SIZE);
      ctx.setLineDash([]);
      ctx.fillStyle = nbTheme.accent;
      ctx.font = `700 ${Math.round(13 / Math.max(0.5, zoom))}px monospace`;
      ctx.textAlign = 'left';
      const labelX = Math.max(-TILE_SIZE * 3.5, Math.min(worldW + 10, ox + 12));
      const labelY = Math.max(-12, Math.min(worldH + 22, oy + 20));
      ctx.fillText(`→ ${nb.roomName}`, labelX, labelY);
    }
    ctx.restore();
  }

  // Pass 3: Special tiles preview (camera-culled for 60 FPS even at 96x36 max grid!)
  this.drawSpecialTilesRange(ctx, level, theme, timeSec, visC0, visC1, visR0, visR1);

  // Live BFS wiring & Electric Tube preview in editor (cached on cacheKey + viewport-culled!)
  if (showWiring) {
    this.drawWiringPreviewRange(ctx, level, overlay.cacheKey, theme, timeSec, visC0, visC1, visR0, visR1);
  }

  // Placed Entities in editor (viewport-culled & respecting entity.rotation!)
  this.drawStaticEntitiesRange(ctx, level, theme, timeSec, visC0, visC1, visR0, visR1);
}

/**
 * Portal links in the studio (see portals.ts): an arrow from each portal to where it sends, its place
 * in its loop, "SORTIE" on an exit-only portal, a warning on one with nowhere to go, and on a world
 * portal the room it leads to.
 */
function drawEditorPortalLinks(
  ctx: CanvasRenderingContext2D,
  level: LevelData,
  worldTargets: Map<string, string> | undefined,
  zoom: number,
  timeSec: number,
  pen: Pen
): void {
  const net = levelPortalNetwork(level);
  if (net.nodes.length === 0) return;
  const centre = (n: PortalNode) => ({ x: (n.col + 0.5) * TILE_SIZE, y: (n.row + 0.5) * TILE_SIZE });
  const px = 1 / zoom;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Arrows (bent to the left of their direction, so a back-and-forth pair shows two arcs).
  for (const n of net.nodes) {
    if (n.settings.world) continue;
    const d = net.destinationOf(n);
    if (!d || d === n) continue;
    const a = centre(n);
    const b = centre(d);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const bend = Math.min(90, 26 + len * 0.18);
    const cx = (a.x + b.x) / 2 + (dy / len) * bend;
    const cy = (a.y + b.y) / 2 - (dx / len) * bend;
    // Start and stop at the portals' rims.
    const sA = 30 / Math.hypot(cx - a.x, cy - a.y);
    const sB = 30 / Math.hypot(cx - b.x, cy - b.y);
    const ax = a.x + (cx - a.x) * sA;
    const ay = a.y + (cy - a.y) * sA;
    const bx = b.x + (cx - b.x) * sB;
    const by = b.y + (cy - b.y) * sB;
    const col = PORTAL_CHANNELS[n.settings.channel].primary;
    ctx.strokeStyle = col;
    ctx.globalAlpha = 0.75;
    ctx.lineWidth = 2.2 * px;
    ctx.setLineDash([8 * px, 6 * px]);
    ctx.lineDashOffset = -timeSec * 40 * px;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo(cx, cy, bx, by);
    pen.stroke();
    ctx.setLineDash([]);
    // Arrowhead along the curve's end tangent.
    const ang = Math.atan2(by - cy, bx - cx);
    const h = 11 * px;
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx - Math.cos(ang - 0.45) * h, by - Math.sin(ang - 0.45) * h);
    ctx.lineTo(bx - Math.cos(ang + 0.45) * h, by - Math.sin(ang + 0.45) * h);
    ctx.closePath();
    ctx.fill();
  }

  // Badges and labels.
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const label = (text: string, x: number, y: number, color: string) => {
    ctx.font = `700 ${10 * px}px "JetBrains Mono", monospace`;
    const w = ctx.measureText(text).width + 8 * px;
    const h = 14 * px;
    ctx.fillStyle = 'rgba(7, 12, 26, 0.9)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1 * px;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - h / 2, w, h, 3 * px);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fillText(text, x, y + 0.5 * px);
  };
  for (const n of net.nodes) {
    const { x, y } = centre(n);
    const style = PORTAL_CHANNELS[n.settings.channel];
    const badgeX = x + 24;
    const badgeY = y - 24;
    if (n.settings.world) {
      const target = worldTargets?.get(`${n.col},${n.row}`);
      const text = n.settings.exitOnly ? 'MONDE · SORTIE' : target ? `MONDE → ${target}` : 'MONDE → aucune';
      label(text, x, y - 40, target || n.settings.exitOnly ? style.primary : '#ff6a98');
      continue;
    }
    const loop = net.loopOf(n);
    const lonely = !n.settings.exitOnly && net.destinationOf(n) === null;
    if (lonely) {
      ctx.fillStyle = '#ff3e7f';
      ctx.beginPath();
      ctx.arc(badgeX, badgeY, 8 * px, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${11 * px}px "JetBrains Mono", monospace`;
      ctx.fillText('!', badgeX, badgeY + 0.5 * px);
      label('seul', x, y + 40, '#ff6a98');
    } else if (loop.length >= 2) {
      ctx.fillStyle = style.primary;
      ctx.beginPath();
      ctx.arc(badgeX, badgeY, 8 * px, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#07131e';
      ctx.font = `800 ${10 * px}px "JetBrains Mono", monospace`;
      ctx.fillText(String(loop.indexOf(n) + 1), badgeX, badgeY + 0.5 * px);
    }
    if (n.settings.exitOnly) label('SORTIE', x, y + 40, style.primary);
  }
  ctx.restore();
}

/** The looks that could not show a room yet, said once each. */
const failed = new Set<string>();

/**
 * The room in the look it wears, with its neighbours around it. Leaves `ctx` in world pixels and answers with the inks
 * of the tools; null when the room is to be shown in the first look (its own look, or plain blocks asked for).
 */
function drawInLook(r: GravityRenderer, ctx: CanvasRenderingContext2D, o: EditorRenderOverlay, viewW: number, viewH: number, time: number): ToolInks | null {
  const { level, zoom, camX, camY } = o;
  const look = o.plain ? 'neon' : styleOfRoom(level);
  if (look === 'neon') return null;
  const screen = ctx.getTransform();
  const dpr = screen.a;
  const board = boardOf(r);
  try {
    r.wear(look);
    const room = board.open(look, level, o.cacheKey, o.roomNumber ?? 1, o.showWiring);
    const inks = STUDIO_LOOKS[look].inks(room);
    const view: StudioView = { x: camX, y: camY, w: viewW / zoom, h: viewH / zoom };
    ctx.fillStyle = inks.table;
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.save();
    ctx.scale(zoom, zoom);
    // Whole pixels, so that a sheet at the size of the screen is copied as it is.
    ctx.translate(-Math.round(camX * zoom * dpr) / (zoom * dpr), -Math.round(camY * zoom * dpr) / (zoom * dpr));
    drawNeighbors(r, ctx, o, zoom, board.busy);
    board.ground(ctx, view, zoom * dpr);
    board.things(r, ctx, view, zoom * dpr, time);
    r.editorBusy = board.busy;
    return inks;
  } catch (e) {
    // A half-built room may not run yet: plain blocks until it does.
    // It stopped anywhere, maybe several saves deep: more restores than needed do nothing.
    for (let i = 0; i < 16; i++) ctx.restore();
    ctx.setTransform(screen);
    if (!failed.has(look + level.id)) {
      failed.add(look + level.id);
      console.warn('Room shown in plain blocks', e);
    }
    return null;
  }
}
