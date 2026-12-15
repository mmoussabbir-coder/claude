// Level editor rendering.
// Methods of GravityRenderer, attached to its prototype in ../renderer.ts.

import { TILE_SIZE, TileType, ZONES } from '../types';
import { isElectricTube } from '../wiring';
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

  // Pass 1: Zone Backdrop
  this.renderPass1Backdrop(ctx, camX, camY, viewW, viewH, theme, timeSec, true);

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
  const visC0 = Math.max(0, Math.floor(camX / TILE_SIZE) - 1);
  const visC1 = Math.min(level.cols - 1, Math.ceil((camX + viewW / zoom) / TILE_SIZE) + 1);
  const visR0 = Math.max(0, Math.floor(camY / TILE_SIZE) - 1);
  const visR1 = Math.min(level.rows - 1, Math.ceil((camY + viewH / zoom) / TILE_SIZE) + 1);

  this.drawSpecialTilesRange(ctx, level, theme, timeSec, visC0, visC1, visR0, visR1);

  // Live BFS wiring & Electric Tube preview in editor (cached on cacheKey + viewport-culled!)
  if (showWiring) {
    this.drawWiringPreviewRange(ctx, level, overlay.cacheKey, theme, timeSec, visC0, visC1, visR0, visR1);
  }

  // Placed Entities in editor (viewport-culled & respecting entity.rotation!)
  this.drawStaticEntitiesRange(ctx, level, theme, timeSec, visC0, visC1, visR0, visR1);

  // Editor Grid Overlay (viewport-culled)
  if (showGrid) {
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

    // World border highlight
    ctx.strokeStyle = theme.accent;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 2 / zoom;
    ctx.strokeRect(0, 0, worldW, worldH);
    ctx.globalAlpha = 1;
  }

  // Rectangle drag marquee
  if (rectDrag) {
    const minC = Math.min(rectDrag.c0, rectDrag.c1);
    const maxC = Math.max(rectDrag.c0, rectDrag.c1);
    const minR = Math.min(rectDrag.r0, rectDrag.r1);
    const maxR = Math.max(rectDrag.r0, rectDrag.r1);
    ctx.fillStyle = 'rgba(138, 255, 200, 0.18)';
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 2 / zoom;
    ctx.fillRect(minC * TILE_SIZE, minR * TILE_SIZE, (maxC - minC + 1) * TILE_SIZE, (maxR - minR + 1) * TILE_SIZE);
    ctx.strokeRect(minC * TILE_SIZE, minR * TILE_SIZE, (maxC - minC + 1) * TILE_SIZE, (maxR - minR + 1) * TILE_SIZE);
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
    ctx.strokeStyle = '#8affc8';
    ctx.lineWidth = 2.4 / zoom;
    ctx.strokeRect(px - grow * 0.5, py - grow * 0.5, TILE_SIZE + grow, TILE_SIZE + grow);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    ctx.restore();
  }

  // Animated dashed signal preview links in Editor (Portals A<->A, B<->B, SwitchTrig->A/B, Plate->Laser)
  if (showWiring) {
    const pA: Array<{ x: number; y: number }> = [];
    const pB: Array<{ x: number; y: number }> = [];
    const sTrig: Array<{ x: number; y: number }> = [];
    const sBlocks: Array<{ x: number; y: number }> = [];
    const lasers: Array<{ x: number; y: number }> = [];
    for (let r = 0; r < level.rows; r++) {
      for (let c = 0; c < level.cols; c++) {
        const t = level.tiles[r]?.[c];
        const cx = (c + 0.5) * TILE_SIZE;
        const cy = (r + 0.5) * TILE_SIZE;
        if (t === TileType.PORTAL_A) pA.push({ x: cx, y: cy });
        else if (t === TileType.PORTAL_B) pB.push({ x: cx, y: cy });
        else if (t === TileType.SWITCH_TRIG) sTrig.push({ x: cx, y: cy });
        else if (t === TileType.SWITCH_A || t === TileType.SWITCH_B) sBlocks.push({ x: cx, y: cy });
        else if (t === TileType.LASER_GATE) lasers.push({ x: cx, y: cy });
      }
    }
    ctx.save();
    ctx.lineCap = 'round';
    ctx.setLineDash([8, 6]);
    ctx.lineDashOffset = -timeSec * 45;
    const drawPairs = (pts: Array<{ x: number; y: number }>, col: string) => {
      if (pts.length < 2) return;
      ctx.strokeStyle = col;
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = 2 / zoom;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo((a.x + b.x) * 0.5, Math.min(a.y, b.y) - 42, b.x, b.y);
        ctx.stroke();
      }
    };
    drawPairs(pA, '#38f9d7');
    drawPairs(pB, '#e040fb');
    if (sTrig.length > 0 && sBlocks.length > 0) {
      ctx.strokeStyle = '#a78bfa';
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = 1.6 / zoom;
      for (const tr of sTrig) {
        for (const sb of sBlocks) {
          ctx.beginPath();
          ctx.moveTo(tr.x, tr.y);
          ctx.lineTo(sb.x, sb.y);
          ctx.stroke();
        }
      }
    }
    const plates = level.entities.filter((e) => e.kind === 'plate');
    if (plates.length > 0 && lasers.length > 0) {
      ctx.strokeStyle = '#ff6a98';
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = 1.6 / zoom;
      for (const pl of plates) {
        const px = (pl.col + 0.5) * TILE_SIZE;
        const py = (pl.row + 0.5) * TILE_SIZE;
        for (const ls of lasers) {
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(ls.x, ls.y);
          ctx.stroke();
        }
      }
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Active Selected / Inspected Cell highlight in Editor
  if (overlay.selectedCell && overlay.selectedCell.col >= 0 && overlay.selectedCell.row >= 0) {
    const sx = overlay.selectedCell.col * TILE_SIZE;
    const sy = overlay.selectedCell.row * TILE_SIZE;
    ctx.save();
    ctx.strokeStyle = '#38f9d7';
    ctx.fillStyle = 'rgba(56, 249, 215, 0.14)';
    ctx.lineWidth = 2.8 / zoom;
    ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
    ctx.strokeRect(sx + 1, sy + 1, TILE_SIZE - 2, TILE_SIZE - 2);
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
      ctx.strokeStyle = '#8affc8';
      ctx.fillStyle = 'rgba(138, 255, 200, 0.10)';
      ctx.lineWidth = 2.2 / zoom;
      ctx.fillRect(hx, hy, TILE_SIZE, TILE_SIZE);
      const clen = 12;
      ctx.beginPath();
      ctx.moveTo(hx + 2, hy + 2 + clen); ctx.lineTo(hx + 2, hy + 2); ctx.lineTo(hx + 2 + clen, hy + 2);
      ctx.moveTo(hx + TILE_SIZE - 2 - clen, hy + 2); ctx.lineTo(hx + TILE_SIZE - 2, hy + 2); ctx.lineTo(hx + TILE_SIZE - 2, hy + 2 + clen);
      ctx.moveTo(hx + TILE_SIZE - 2, hy + TILE_SIZE - 2 - clen); ctx.lineTo(hx + TILE_SIZE - 2, hy + TILE_SIZE - 2); ctx.lineTo(hx + TILE_SIZE - 2 - clen, hy + TILE_SIZE - 2);
      ctx.moveTo(hx + 2 + clen, hy + TILE_SIZE - 2); ctx.lineTo(hx + 2, hy + TILE_SIZE - 2); ctx.lineTo(hx + 2, hy + TILE_SIZE - 2 - clen);
      ctx.stroke();
      ctx.restore();
    } else if (activeTool === 'rotate') {
      ctx.strokeStyle = '#57d2ff';
      ctx.lineWidth = 2.5 / zoom;
      ctx.strokeRect(hx + 2, hy + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      ctx.fillStyle = 'rgba(87, 210, 255, 0.14)';
      ctx.fillRect(hx, hy, TILE_SIZE, TILE_SIZE);
      ctx.beginPath();
      ctx.arc(hcx, hcy, 15, -Math.PI * 0.65, Math.PI * 0.85);
      ctx.stroke();
    } else {
      ctx.strokeStyle = isBorder ? '#ff3e7f' : selectedItem ? selectedItem.accentColor : theme.accent;
      ctx.lineWidth = 2.5 / zoom;
      ctx.strokeRect(hx + 1, hy + 1, TILE_SIZE - 2, TILE_SIZE - 2);
      ctx.fillStyle = isBorder ? 'rgba(255, 62, 127, 0.14)' : 'rgba(138, 255, 200, 0.12)';
      ctx.fillRect(hx, hy, TILE_SIZE, TILE_SIZE);

      // Live ghost preview for rotatable items, Thin Beam & Electric Tubes
      if (!isBorder && selectedItem && (activeTool === 'brush' || activeTool === 'rect')) {
        if (selectedItem.layer === 'wire' && selectedItem.wireType && isElectricTube(selectedItem.wireType)) {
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
          ctx.strokeStyle = selectedItem.accentColor;
          ctx.fillStyle = selectedItem.accentColor;
          ctx.globalAlpha = 0.72;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(0, -18);
          ctx.lineTo(9, -6);
          ctx.lineTo(-9, -6);
          ctx.closePath();
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(0, -6);
          ctx.lineTo(0, 14);
          ctx.stroke();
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
  }

  ctx.restore();

  // Optional Lightmap preview in Editor
  if (showLighting) {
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
