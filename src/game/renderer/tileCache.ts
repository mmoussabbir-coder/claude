// Static tile caching: auto-tiling, cached room and world chunk canvases, neighbor rooms.
// Methods of GravityRenderer, attached to its prototype in ../renderer.ts.

import { GameSimulation } from '../simulation';
import { conveyorSpeed } from '../conveyors';
import { LevelData, Rotation, TILE_SIZE, TileType, ZONES, ZoneTheme } from '../types';
import { dreamEdgeMask } from './dreamEdges';
import type { GravityRenderer } from '../renderer';
import { coordHash } from './helpers';
import { tileReach } from '../reach';
import { drawIce, drawTerrainDressing, drawTerrainSolid, terrainOf } from './terrain';
import { staticWindCells } from './tiles';

export function traceChamfer(this: GravityRenderer, 
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  tl: number,
  tr: number,
  br: number,
  bl: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y);
  if (tr) ctx.lineTo(x + w, y + tr);
  ctx.lineTo(x + w, y + h - br);
  if (br) ctx.lineTo(x + w - br, y + h);
  ctx.lineTo(x + bl, y + h);
  if (bl) ctx.lineTo(x, y + h - bl);
  ctx.lineTo(x, y + tl);
  ctx.closePath();
}

export function isStructuralSolid(this: GravityRenderer, tiles: number[][], cols: number, rows: number, c: number, r: number): boolean {
  if (c < 0 || c >= cols || r < 0 || r >= rows) return true;
  const t = tiles[r][c];
  return t === TileType.SOLID || t === TileType.ICE || t === TileType.STICKY;
}

export function rebuildTileCache(this: GravityRenderer, 
  tiles: number[][],
  cols: number,
  rows: number,
  theme: ZoneTheme,
  polished: boolean,
  forceKey?: string,
  rotations?: number[][]
): void {
  const key = forceKey ?? `${theme.id}_${cols}x${rows}_${polished ? 1 : 0}`;
  const snapMeta = `${theme.id}_${cols}x${rows}_${polished ? 1 : 0}`;
  const worldW = cols * TILE_SIZE;
  const worldH = rows * TILE_SIZE;
  if (this.tileCache.width === worldW && this.tileCache.height === worldH && this.tileCacheKey === key && forceKey !== undefined) {
    return;
  }

  // Fast incremental dirty-cell patching for large grids (e.g., 96x36 editor painting)
  if (
    forceKey !== undefined &&
    this.tileCache.width === worldW &&
    this.tileCache.height === worldH &&
    this.tileSnapCols === cols &&
    this.tileSnapRows === rows &&
    this.tileSnapMeta === snapMeta &&
    this.tileSnap.length === cols * rows
  ) {
    const diffs: Array<[number, number]> = [];
    let tooMany = false;
    for (let r = 0; r < rows && !tooMany; r++) {
      const rowArr = tiles[r];
      const base = r * cols;
      for (let c = 0; c < cols; c++) {
        const val = (rowArr[c] ?? 0) & 0xff;
        if (this.tileSnap[base + c] !== val) {
          diffs.push([c, r]);
          if (diffs.length > 160) {
            tooMany = true;
            break;
          }
        }
      }
    }

    if (!tooMany) {
      if (diffs.length > 0) {
        const dirty = new Uint8Array(cols * rows);
        let minC = cols;
        let maxC = -1;
        let minR = rows;
        let maxR = -1;
        for (const [dc, dr] of diffs) {
          this.tileSnap[dr * cols + dc] = (tiles[dr][dc] ?? 0) & 0xff;
          for (let oy = -1; oy <= 1; oy++) {
            const nr = dr + oy;
            if (nr < 0 || nr >= rows) continue;
            for (let ox = -1; ox <= 1; ox++) {
              const nc = dc + ox;
              if (nc < 0 || nc >= cols) continue;
              if (Math.abs(ox) + Math.abs(oy) > 1) continue;
              dirty[nr * cols + nc] = 1;
              if (nc < minC) minC = nc;
              if (nc > maxC) maxC = nc;
              if (nr < minR) minR = nr;
              if (nr > maxR) maxR = nr;
            }
          }
        }
        for (let r = minR; r <= maxR; r++) {
          for (let c = minC; c <= maxC; c++) {
            if (dirty[r * cols + c]) {
              this.tileCacheCtx.clearRect(c * TILE_SIZE, r * TILE_SIZE, TILE_SIZE, TILE_SIZE);
            }
          }
        }
        for (let r = minR; r <= maxR; r++) {
          for (let c = minC; c <= maxC; c++) {
            if (dirty[r * cols + c]) {
              this.drawTileCellToContext(
                this.tileCacheCtx,
                tiles,
                cols,
                rows,
                c,
                r,
                c * TILE_SIZE,
                r * TILE_SIZE,
                theme,
                polished
              );
            }
          }
        }
      }
      this.tileCacheKey = key;
      return;
    }
  }

  this.tileCacheKey = key;
  this.drawAutoTiledGridToCanvas(this.tileCache, this.tileCacheCtx, tiles, cols, rows, theme, polished, rotations);
  if (this.tileSnap.length !== cols * rows) this.tileSnap = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    const rowArr = tiles[r];
    const base = r * cols;
    for (let c = 0; c < cols; c++) {
      this.tileSnap[base + c] = (rowArr[c] ?? 0) & 0xff;
    }
  }
  this.tileSnapCols = cols;
  this.tileSnapRows = rows;
  this.tileSnapMeta = snapMeta;
}

export function drawTileCellToContext(this: GravityRenderer, 
  ctx: CanvasRenderingContext2D,
  tiles: number[][],
  cols: number,
  rows: number,
  c: number,
  r: number,
  x: number,
  y: number,
  theme: ZoneTheme,
  polished: boolean
): void {
  const t = tiles[r][c];
  if (t === TileType.AIR) {
    if (!polished) return;
    const n = this.isStructuralSolid(tiles, cols, rows, c, r - 1);
    const e = this.isStructuralSolid(tiles, cols, rows, c + 1, r);
    const s = this.isStructuralSolid(tiles, cols, rows, c, r + 1);
    const w = this.isStructuralSolid(tiles, cols, rows, c - 1, r);
    if (!n && !e && !s && !w) return;
    if (n) {
      const drop = ctx.createLinearGradient(x, y, x, y + 15);
      drop.addColorStop(0, 'rgba(3, 6, 16, 0.44)');
      drop.addColorStop(0.55, 'rgba(3, 6, 16, 0.16)');
      drop.addColorStop(1, 'rgba(3, 6, 16, 0)');
      ctx.fillStyle = drop;
      ctx.fillRect(x, y, TILE_SIZE, 15);
    }
    if (w) {
      const aoL = ctx.createLinearGradient(x, y, x + 9, y);
      aoL.addColorStop(0, 'rgba(3, 6, 16, 0.28)');
      aoL.addColorStop(1, 'rgba(3, 6, 16, 0)');
      ctx.fillStyle = aoL;
      ctx.fillRect(x, y, 9, TILE_SIZE);
    }
    if (e) {
      const aoR = ctx.createLinearGradient(x + TILE_SIZE, y, x + TILE_SIZE - 9, y);
      aoR.addColorStop(0, 'rgba(3, 6, 16, 0.28)');
      aoR.addColorStop(1, 'rgba(3, 6, 16, 0)');
      ctx.fillStyle = aoR;
      ctx.fillRect(x + TILE_SIZE - 9, y, 9, TILE_SIZE);
    }
    // Concave corner contact pockets where walls meet floors or ceilings
    const cornerAo = (cx: number, cy: number, rx: number, ry: number, rw: number, rh: number) => {
      const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, 15);
      rg.addColorStop(0, 'rgba(3, 6, 16, 0.34)');
      rg.addColorStop(1, 'rgba(3, 6, 16, 0)');
      ctx.fillStyle = rg;
      ctx.fillRect(rx, ry, rw, rh);
    };
    if (s && w) cornerAo(x, y + TILE_SIZE, x, y + TILE_SIZE - 15, 15, 15);
    if (s && e) cornerAo(x + TILE_SIZE, y + TILE_SIZE, x + TILE_SIZE - 15, y + TILE_SIZE - 15, 15, 15);
    if (n && w) cornerAo(x, y, x, y, 15, 15);
    if (n && e) cornerAo(x + TILE_SIZE, y, x + TILE_SIZE - 15, y, 15, 15);
    if (terrainOf(theme.id)) {
      const wall = (rr: number) => rr >= 0 && rr < rows && tiles[rr][c] === TileType.SOLID;
      drawTerrainDressing(ctx, c, r, x, y, theme.id, wall(r - 1), wall(r + 1));
    }
    return;
  }
  if (t !== TileType.SOLID && t !== TileType.ICE && t !== TileType.STICKY) return;
  const isIce = t === TileType.ICE;
  const isSticky = t === TileType.STICKY;

  if (!polished) {
    if (isSticky) {
      ctx.fillStyle = '#0e281f';
      ctx.fillRect(x, y, TILE_SIZE, 16);
      ctx.fillStyle = '#8affc8';
      ctx.fillRect(x, y, TILE_SIZE, 3);
      return;
    }
    ctx.fillStyle = isIce ? '#3fa9d4' : theme.wall;
    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
    ctx.strokeStyle = isIce ? '#9befff' : theme.wallEdge;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
    return;
  }

  const n = this.isStructuralSolid(tiles, cols, rows, c, r - 1);
  const e = this.isStructuralSolid(tiles, cols, rows, c + 1, r);
  const s = this.isStructuralSolid(tiles, cols, rows, c, r + 1);
  const w = this.isStructuralSolid(tiles, cols, rows, c - 1, r);

  if (isSticky) {
    const leftNonStickyFloor =
      c > 0 && (tiles[r][c - 1] === TileType.SOLID || tiles[r][c - 1] === TileType.ICE);
    const rightNonStickyFloor =
      c < cols - 1 && (tiles[r][c + 1] === TileType.SOLID || tiles[r][c + 1] === TileType.ICE);
    const topSolidFloor =
      r > 0 && (tiles[r - 1][c] === TileType.SOLID || tiles[r - 1][c] === TileType.ICE);
    const botSolidFloor =
      r < rows - 1 && (tiles[r + 1][c] === TileType.SOLID || tiles[r + 1][c] === TileType.ICE);
    const embeddedInFloor = leftNonStickyFloor || rightNonStickyFloor || topSolidFloor || botSolidFloor;
    const stickyL = c > 0 && tiles[r][c - 1] === TileType.STICKY;
    const stickyR = c < cols - 1 && tiles[r][c + 1] === TileType.STICKY;

    if (embeddedInFloor) {
      // Blend body seamlessly into surrounding architectural floor/wall so only the grip surface layer shows!
      const ch = 8;
      const tl = !n && !w ? ch : 0;
      const tr = !n && !e ? ch : 0;
      const br = !s && !e ? ch : 0;
      const bl = !s && !w ? ch : 0;
      ctx.save();
      this.traceChamfer(ctx, x, y, TILE_SIZE, TILE_SIZE, tl, tr, br, bl);
      ctx.clip();
      const bodyG = ctx.createLinearGradient(x, y, x, y + TILE_SIZE);
      bodyG.addColorStop(0, theme.wallEdge);
      bodyG.addColorStop(0.24, theme.wall);
      bodyG.addColorStop(1, theme.wallCore);
      ctx.fillStyle = bodyG;
      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      if (this.brushedPattern) {
        ctx.globalAlpha = 0.1;
        ctx.fillStyle = this.brushedPattern;
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }

    // Draw ONLY a sleek razor-clean Mag-Grip surface trim wrapping exposed top/bottom/outer corner edges!
    const drawStrip = (sy: number, stripH: number, onBottomFace: boolean) => {
      ctx.save();
      const padL = stickyL || embeddedInFloor ? 0 : 1;
      const padR = stickyR || embeddedInFloor ? 0 : 1;
      const sw = TILE_SIZE - padL - padR;
      const g = ctx.createLinearGradient(x, sy, x, sy + stripH);
      g.addColorStop(0, onBottomFace ? '#228b22' : '#74f24b');
      g.addColorStop(0.55, '#46c93a');
      g.addColorStop(1, onBottomFace ? '#74f24b' : '#185e24');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(x + padL, sy, sw, stripH, stickyL || embeddedInFloor ? 0 : 3);
      ctx.fill();

      // Crisp neon top highlight line
      ctx.fillStyle = '#c8ff96';
      ctx.fillRect(x + padL + 1, onBottomFace ? sy + stripH - 2 : sy, sw - 2, 2);

      // Micro magnetic grip studs sticking slightly along traction surface
      ctx.fillStyle = '#eaffd6';
      const studY = onBottomFace ? sy + stripH : sy - 2;
      for (let gx = x + 6; gx < x + TILE_SIZE - 5; gx += 12) {
        ctx.fillRect(gx, studY, 4, 2);
      }
      ctx.restore();
    };

    if (!embeddedInFloor) {
      drawStrip(y, 9, false);
    } else {
      if (!n) drawStrip(y, 7, false);
      if (!s) drawStrip(y + TILE_SIZE - 7, 7, true);
      // Cleanly wrap outer exposed vertical corners (matches reference screenshot!)
      if (!w) {
        ctx.fillStyle = '#4ad13e';
        ctx.fillRect(x, y, 6, TILE_SIZE);
        ctx.fillStyle = '#c8ff96';
        ctx.fillRect(x, y, 2, TILE_SIZE);
      }
      if (!e) {
        ctx.fillStyle = '#4ad13e';
        ctx.fillRect(x + TILE_SIZE - 6, y, 6, TILE_SIZE);
        ctx.fillStyle = '#c8ff96';
        ctx.fillRect(x + TILE_SIZE - 2, y, 2, TILE_SIZE);
      }
    }
    return;
  }

  const ch = 8;
  const tl = !n && !w ? ch : 0;
  const tr = !n && !e ? ch : 0;
  const br = !s && !e ? ch : 0;
  const bl = !s && !w ? ch : 0;

  ctx.save();
  this.traceChamfer(ctx, x, y, TILE_SIZE, TILE_SIZE, tl, tr, br, bl);
  ctx.clip();

  if (isIce || terrainOf(theme.id)) {
    if (isIce) drawIce(ctx, c, r, x, y, { n, e, s, w });
    else drawTerrainSolid(ctx, tiles, c, r, x, y, theme.id, { n, e, s, w });
    ctx.restore();
    return;
  }

  const isCore = n && e && s && w;
  const grad = ctx.createLinearGradient(x, y, x, y + TILE_SIZE);
  if (isIce) {
    grad.addColorStop(0, '#78f0ff');
    grad.addColorStop(0.45, '#2b8db8');
    grad.addColorStop(1, '#124663');
  } else if (isCore) {
    grad.addColorStop(0, theme.wallCore);
    grad.addColorStop(1, theme.voidDeep);
  } else {
    grad.addColorStop(0, theme.wallEdge);
    grad.addColorStop(0.22, theme.wall);
    grad.addColorStop(1, theme.wallCore);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

  if (this.brushedPattern && !isIce) {
    ctx.globalAlpha = 0.1;
    ctx.fillStyle = this.brushedPattern;
    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
    ctx.globalAlpha = 1;
  }

  const h = coordHash(c, r);
  const variant = h & 3;
  ctx.strokeStyle = 'rgba(10, 14, 34, 0.5)';
  ctx.lineWidth = 1.5;

  if (isIce) {
    // Crystalline sapphire prism sheen & frost fracture facets
    ctx.fillStyle = 'rgba(225, 254, 255, 0.16)';
    ctx.beginPath();
    ctx.moveTo(x + 4, y + 4);
    ctx.lineTo(x + 34, y + 4);
    ctx.lineTo(x + 12, y + 42);
    ctx.lineTo(x + 4, y + 26);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(228, 254, 255, 0.56)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x + 10, y + 18);
    ctx.lineTo(x + 28, y + 7);
    ctx.moveTo(x + 26, y + 50);
    ctx.lineTo(x + 56, y + 22);
    ctx.moveTo(x + 18, y + 36);
    ctx.lineTo(x + 38, y + 28);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.65;
    ctx.fillRect(x + 14 + (variant * 9), y + 12, 2.5, 2.5);
    ctx.fillRect(x + 44, y + 38 - (variant * 4), 2, 2);
    ctx.globalAlpha = 1;
  } else if (variant === 0) {
    ctx.strokeRect(x + 7, y + 7, TILE_SIZE - 14, TILE_SIZE - 14);
    ctx.fillStyle = 'rgba(180, 200, 255, 0.24)';
    for (const [rx, ry] of [[12, 12], [52, 12], [12, 52], [52, 52]]) {
      ctx.beginPath();
      ctx.arc(x + rx, y + ry, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (variant === 1) {
    ctx.fillStyle = 'rgba(11, 15, 34, 0.52)';
    ctx.fillRect(x + 12, y + 16, TILE_SIZE - 24, 32);
    ctx.fillStyle = 'rgba(160, 185, 255, 0.2)';
    for (let sy = 20; sy <= 42; sy += 7) {
      ctx.fillRect(x + 15, y + sy, TILE_SIZE - 30, 2);
    }
  } else if (variant === 2) {
    ctx.beginPath();
    ctx.moveTo(x + 4, y + 32);
    ctx.lineTo(x + TILE_SIZE - 4, y + 32);
    ctx.stroke();
    ctx.fillStyle = theme.accent;
    ctx.globalAlpha = 0.22;
    ctx.fillRect(x + 43, y + 13, 8, 4);
    ctx.globalAlpha = 1;
  } else {
    ctx.strokeRect(x + 9, y + 9, 25, TILE_SIZE - 18);
    ctx.beginPath();
    ctx.moveTo(x + 44, y + 16);
    ctx.lineTo(x + 52, y + 16);
    ctx.lineTo(x + 52, y + 48);
    ctx.stroke();
  }

  if (n) {
    const ao = ctx.createLinearGradient(x, y, x, y + 10);
    ao.addColorStop(0, 'rgba(5, 8, 20, 0.48)');
    ao.addColorStop(1, 'rgba(5, 8, 20, 0)');
    ctx.fillStyle = ao;
    ctx.fillRect(x, y, TILE_SIZE, 10);
  }
  if (s) {
    const ao = ctx.createLinearGradient(x, y + TILE_SIZE, x, y + TILE_SIZE - 10);
    ao.addColorStop(0, 'rgba(5, 8, 20, 0.52)');
    ao.addColorStop(1, 'rgba(5, 8, 20, 0)');
    ctx.fillStyle = ao;
    ctx.fillRect(x, y + TILE_SIZE - 10, TILE_SIZE, 10);
  }
  if (w) {
    const aoW = ctx.createLinearGradient(x, y, x + 6, y);
    aoW.addColorStop(0, 'rgba(5, 8, 20, 0.34)');
    aoW.addColorStop(1, 'rgba(5, 8, 20, 0)');
    ctx.fillStyle = aoW;
    ctx.fillRect(x, y, 6, TILE_SIZE);
  }
  if (e) {
    const aoE = ctx.createLinearGradient(x + TILE_SIZE, y, x + TILE_SIZE - 6, y);
    aoE.addColorStop(0, 'rgba(5, 8, 20, 0.34)');
    aoE.addColorStop(1, 'rgba(5, 8, 20, 0)');
    ctx.fillStyle = aoE;
    ctx.fillRect(x + TILE_SIZE - 6, y, 6, TILE_SIZE);
  }

  const edgeCol = isIce ? '#9df5ff' : isSticky ? '#a8ff60' : theme.wallEdge;
  const lipCol = isIce ? '#e4feff' : isSticky ? '#d9ffaa' : theme.wallLip;
  if (!n) {
    ctx.fillStyle = edgeCol;
    ctx.fillRect(x, y, TILE_SIZE, 7);
    ctx.fillStyle = lipCol;
    ctx.fillRect(x, y, TILE_SIZE, 2.4);
    ctx.fillStyle = isIce ? 'rgba(255, 255, 255, 0.42)' : 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(x, y, TILE_SIZE, 1);
  }
  if (!s) {
    ctx.fillStyle = theme.wallCore;
    ctx.fillRect(x, y + TILE_SIZE - 6, TILE_SIZE, 6);
    ctx.fillStyle = edgeCol;
    ctx.fillRect(x, y + TILE_SIZE - 2, TILE_SIZE, 2);
  }
  if (!w) {
    ctx.fillStyle = edgeCol;
    ctx.fillRect(x, y, 3, TILE_SIZE);
  }
  if (!e) {
    ctx.fillStyle = edgeCol;
    ctx.fillRect(x + TILE_SIZE - 3, y, 3, TILE_SIZE);
  }
  ctx.restore();

  if (polished && t === TileType.SOLID && r > 0 && r < rows - 1 && c > 0 && c < cols - 1) {
    if (tiles[r - 1][c] !== TileType.SOLID && h % 3 === 0) {
      ctx.fillStyle = theme.wallEdge;
      ctx.fillRect(x + 12, y - 3, TILE_SIZE - 24, 3);
    }
    if (tiles[r + 1][c] !== TileType.SOLID && h % 4 === 1) {
      ctx.strokeStyle = theme.voidDeep;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(x + 10, y + TILE_SIZE);
      ctx.quadraticCurveTo(x + 32, y + TILE_SIZE + 11, x + 54, y + TILE_SIZE);
      ctx.stroke();
    }
  }
}

export function drawAutoTiledGridToCanvas(this: GravityRenderer, 
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  tiles: number[][],
  cols: number,
  rows: number,
  theme: ZoneTheme,
  polished: boolean,
  _rotations?: number[][]
): void {
  const worldW = cols * TILE_SIZE;
  const worldH = rows * TILE_SIZE;
  if (canvas.width !== worldW || canvas.height !== worldH) {
    canvas.width = worldW;
    canvas.height = worldH;
  }
  ctx.clearRect(0, 0, worldW, worldH);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      this.drawTileCellToContext(ctx, tiles, cols, rows, c, r, c * TILE_SIZE, r * TILE_SIZE, theme, polished);
    }
  }
}

export function invalidateWorldCaches(this: GravityRenderer): void {
  this.roomTileCaches.clear();
  this.worldChunkCaches.clear();
  this.previewCache.clear();
  this.tileSnapMeta = '';
  this.editorWireKey = '';
}

export function getOrBuildWorldChunkCanvas(this: GravityRenderer, 
  sim: GameSimulation,
  chunkCol: number,
  chunkRow: number,
  polished: boolean
): HTMLCanvasElement {
  const CHUNK_TILES = 16;
  const id = `${chunkCol}_${chunkRow}`;
  const key = `${sim.level.id}_${sim.level.updatedAt ?? 0}_${id}_${polished ? 1 : 0}`;
  const existing = this.worldChunkCaches.get(id);
  if (existing && existing.key === key) {
    return existing.canvas;
  }

  const c0 = chunkCol * CHUNK_TILES;
  const r0 = chunkRow * CHUNK_TILES;
  const c1 = Math.min(sim.level.cols, c0 + CHUNK_TILES);
  const r1 = Math.min(sim.level.rows, r0 + CHUNK_TILES);
  const cw = Math.max(1, (c1 - c0) * TILE_SIZE);
  const ch = Math.max(1, (r1 - r0) * TILE_SIZE);

  const off = document.createElement('canvas');
  off.width = cw;
  off.height = ch;
  const octx = off.getContext('2d')!;
  for (let r = r0; r < r1; r++) {
    for (let c = c0; c < c1; c++) {
      const cellTheme = ZONES[sim.getZoneAtCell(c, r)];
      this.drawTileCellToContext(
        octx,
        sim.tiles,
        sim.level.cols,
        sim.level.rows,
        c,
        r,
        (c - c0) * TILE_SIZE,
        (r - r0) * TILE_SIZE,
        cellTheme,
        polished
      );
    }
  }
  this.worldChunkCaches.set(id, { canvas: off, key });
  return off;
}

export function drawContinuousWorldChunks(this: GravityRenderer, 
  ctx: CanvasRenderingContext2D,
  sim: GameSimulation,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  polished: boolean
): void {
  const CHUNK_TILES = 16;
  const CHUNK_PX = CHUNK_TILES * TILE_SIZE;
  const maxChunkC = Math.max(0, Math.ceil(sim.level.cols / CHUNK_TILES) - 1);
  const maxChunkR = Math.max(0, Math.ceil(sim.level.rows / CHUNK_TILES) - 1);
  const cc0 = Math.max(0, Math.floor(camX / CHUNK_PX));
  const cc1 = Math.min(maxChunkC, Math.floor((camX + viewW) / CHUNK_PX));
  const cr0 = Math.max(0, Math.floor(camY / CHUNK_PX));
  const cr1 = Math.min(maxChunkR, Math.floor((camY + viewH) / CHUNK_PX));

  for (let cr = cr0; cr <= cr1; cr++) {
    for (let cc = cc0; cc <= cc1; cc++) {
      const chunkCanvas = this.getOrBuildWorldChunkCanvas(sim, cc, cr, polished);
      const wx = cc * CHUNK_PX;
      const wy = cr * CHUNK_PX;
      ctx.drawImage(chunkCanvas, wx - camX, wy - camY);
    }
  }

  // Lookahead prewarm: silently prepare 1 off-screen neighboring chunk per frame ahead of Nova!
  let prewarmed = 0;
  const lookC0 = Math.max(0, cc0 - 1);
  const lookC1 = Math.min(maxChunkC, cc1 + 1);
  const lookR0 = Math.max(0, cr0 - 1);
  const lookR1 = Math.min(maxChunkR, cr1 + 1);
  for (let cr = lookR0; cr <= lookR1 && prewarmed < 1; cr++) {
    for (let cc = lookC0; cc <= lookC1 && prewarmed < 1; cc++) {
      const id = `${cc}_${cr}`;
      const key = `${sim.level.id}_${sim.level.updatedAt ?? 0}_${id}_${polished ? 1 : 0}`;
      const cached = this.worldChunkCaches.get(id);
      if (!cached || cached.key !== key) {
        this.getOrBuildWorldChunkCanvas(sim, cc, cr, polished);
        prewarmed++;
      }
    }
  }
}

export function prewarmWorldRoom(this: GravityRenderer, roomId: string, level: LevelData, polished: boolean): void {
  // The drawn looks prepare their own rooms.
  if (this.look !== 'neon') return;
  const theme = ZONES[level.zone];
  this.prewarmZoneBackdrop(level.zone);
  this.getOrBuildRoomTileCanvas(roomId, level.tiles, level.cols, level.rows, theme, polished, level.rotations);
}

export function getOrBuildRoomTileCanvas(this: GravityRenderer, 
  roomId: string,
  tiles: number[][],
  cols: number,
  rows: number,
  theme: ZoneTheme,
  polished: boolean,
  rotations?: number[][]
): HTMLCanvasElement {
  const cacheKey = `${roomId}_${theme.id}_${cols}x${rows}_${polished ? 1 : 0}`;
  const existing = this.roomTileCaches.get(roomId);
  if (existing && existing.key === cacheKey) {
    return existing.canvas;
  }
  const off = document.createElement('canvas');
  const offCtx = off.getContext('2d')!;
  this.drawAutoTiledGridToCanvas(off, offCtx, tiles, cols, rows, theme, polished, rotations);
  this.roomTileCaches.set(roomId, { canvas: off, key: cacheKey });
  return off;
}

export function drawNeighborRoomsLive(this: GravityRenderer, 
  ctx: CanvasRenderingContext2D,
  sim: GameSimulation,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  polished: boolean
): void {
  const freezeOn = sim.anyFreezeActive();
  for (const nb of sim.edgeNeighbors) {
    const ox = (nb.worldCol - sim.worldCol) * TILE_SIZE;
    const oy = (nb.worldRow - sim.worldRow) * TILE_SIZE;
    const nw = nb.cols * TILE_SIZE;
    const nh = nb.rows * TILE_SIZE;
    if (ox + nw < camX - 32 || ox > camX + viewW + 32 || oy + nh < camY - 32 || oy > camY + viewH + 32) {
      continue;
    }

    const nbTheme = ZONES[nb.zone];
    const delta = sim.neighborDeltas[nb.roomId];
    const brokenSet = new Set(delta?.brokenCrackCells ?? []);
    const collectedSet = new Set(delta?.collectedEntityIds ?? []);
    const nbCanvas = this.getOrBuildRoomTileCanvas(
      nb.roomId,
      nb.tiles,
      nb.cols,
      nb.rows,
      nbTheme,
      polished,
      nb.rotations
    );

    // Draw neighbor cached structural terrain clipped nicely into view
    const visLeft = Math.max(0, Math.floor(camX - ox));
    const visTop = Math.max(0, Math.floor(camY - oy));
    const visRight = Math.min(nw, Math.ceil(camX + viewW - ox));
    const visBot = Math.min(nh, Math.ceil(camY + viewH - oy));
    if (visRight > visLeft && visBot > visTop) {
      ctx.drawImage(
        nbCanvas,
        visLeft,
        visTop,
        visRight - visLeft,
        visBot - visTop,
        ox + visLeft - camX,
        oy + visTop - camY,
        visRight - visLeft,
        visBot - visTop
      );
    }

    // Draw neighbor dynamic tiles & props in exact screen offset
    const minC = Math.max(0, Math.floor((camX - ox) / TILE_SIZE) - 1);
    const maxC = Math.min(nb.cols - 1, Math.ceil((camX + viewW - ox) / TILE_SIZE) + 1);
    const minR = Math.max(0, Math.floor((camY - oy) / TILE_SIZE) - 1);
    const maxR = Math.min(nb.rows - 1, Math.ceil((camY + viewH - oy) / TILE_SIZE) + 1);

    ctx.save();
    ctx.translate(ox - camX, oy - camY);
    for (let r = minR; r <= maxR; r++) {
      for (let c = minC; c <= maxC; c++) {
        const t = nb.tiles[r]?.[c] ?? TileType.AIR;
        const idx = r * nb.cols + c;
        const x = c * TILE_SIZE;
        const y = r * TILE_SIZE;
        const rot = ((nb.rotations?.[r]?.[c] ?? 0) & 3) as Rotation;
        // Freezes are kept in this room's cells; the neighbour's cell (c, r) is (c + dCol, r + dRow) here.
        const waterFrozen = freezeOn && sim.isCellFrozen(c + nb.worldCol - sim.worldCol, r + nb.worldRow - sim.worldRow);
        if (t === TileType.CRACK && !brokenSet.has(idx)) {
          this.drawCrackedWallTile(ctx, x, y, c, r, nb.tiles, nbTheme, sim.worldTime);
        } else if (t === TileType.ONEWAY) {
          this.drawOneWayTile(ctx, x, y, rot, nbTheme, sim.worldTime);
        } else if (t === TileType.THIN_SOLID) {
          this.drawThinSolidTile(ctx, x, y, c, r, nb.tiles, nb.rotations, rot, nbTheme);
        } else if (t === TileType.BRIDGE_DECK) {
          this.drawBridgeDeckTile(ctx, x, y, c, r, rot, nb.tiles, nbTheme, 0, sim.worldTime);
        } else if (t === TileType.BOUNCE) {
          this.drawBouncePadTile(ctx, x, y, rot, sim.worldTime, 0);
        } else if (t === TileType.CONVEY_L || t === TileType.CONVEY_R) {
          this.drawConveyorTile(ctx, x, y, c, r, nb.tiles, t === TileType.CONVEY_R ? 1 : -1, sim.worldTime, conveyorSpeed(nb.rotations?.[r]?.[c]));
        } else if (t === TileType.LASER_GATE) {
          this.drawLaserGateTile(ctx, x, y, c, r, nb.tiles, rot, sim.laserActive, nbTheme, sim.worldTime, sim.laserActive ? 1 : 0, waterFrozen);
        } else if (t === TileType.KEY_DOOR) {
          this.drawKeyDoorTile(ctx, x, y, c, r, nb.tiles, rot, undefined, sim.worldTime);
        } else if (t === TileType.E_GATE) {
          this.drawEGateTile(ctx, x, y, c, r, nb.tiles, rot, 0, false, nbTheme, sim.worldTime);
        } else if (t === TileType.BRIDGE) {
          this.drawBridgeBeamTile(ctx, x, y, c, r, nb.tiles, 0.8, nbTheme, sim.worldTime);
        } else if (t === TileType.FALL) {
          this.drawFallTile(ctx, x, y, 1, false, false, sim.worldTime, c);
        } else if (t === TileType.ANTIGRAV) {
          ctx.fillStyle = 'rgba(138, 255, 200, 0.065)';
          ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        } else if (t === TileType.WATER) {
          ctx.fillStyle = waterFrozen ? 'rgba(130, 240, 255, 0.85)' : 'rgba(42, 165, 232, 0.42)';
          ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        } else if (t === TileType.PLASMA) {
          ctx.fillStyle = 'rgba(255, 62, 127, 0.88)';
          ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        } else if (t === TileType.SPIKE) {
          ctx.fillStyle = nbTheme.danger;
          ctx.fillRect(x + 8, y + TILE_SIZE - 16, TILE_SIZE - 16, 16);
        } else if (t === TileType.DREAM) {
          this.drawDreamBlockTile(ctx, x, y, sim.worldTime, dreamEdgeMask(nb.tiles, c, r));
        } else if (t === TileType.WIND) {
          this.drawWindTurbineTile(ctx, x, y, rot, sim.worldTime, waterFrozen, staticWindCells(nb.tiles, nb.rotations, c, r));
        } else if (t === TileType.BEAT_A || t === TileType.BEAT_B) {
          const isA = t === TileType.BEAT_A;
          const solid = isA ? sim.beatPhaseOn : !sim.beatPhaseOn;
          this.drawBeatBlockTile(ctx, x, y, isA, solid, false, sim.worldTime, sim.beatTimer, sim.beatPeriod);
        } else if (t === TileType.BUMPER) {
          this.drawTurboBumperTile(ctx, x, y, rot, sim.worldTime, 0);
        } else if (t === TileType.GLASS) {
          this.drawCryoGlassTile(ctx, x, y, 'solid', 0, waterFrozen, sim.worldTime);
        } else if (t === TileType.ELECTRO_WALL) {
          this.drawElectroWallTile(ctx, x, y, c, r, nb.tiles, sim.worldTime);
        } else if (t === TileType.TESLA_NODE) {
          this.drawTeslaNodeTile(ctx, x, y, sim.worldTime, false);
        } else if (t === TileType.CRYO_PISTON) {
          this.drawCryoPistonTile(ctx, x, y, rot, waterFrozen ? 1 : 0, tileReach(t, nb.rotations?.[r]?.[c]), sim.worldTime, false);
        } else if (t === TileType.KINETIC_MEM) {
          this.drawKineticMemTile(ctx, x, y, sim.worldTime, null);
        } else if (t === TileType.STAR) {
          this.drawStarTile(ctx, x, y, sim.worldTime, rot === 1, 1, null);
        }
      }
    }

    if (nb.entities) {
      for (const ent of nb.entities) {
        if (collectedSet.has(ent.id)) continue;
        const ex = (ent.col + 0.5) * TILE_SIZE;
        const ey = (ent.row + 0.5) * TILE_SIZE;
        if (ent.kind === 'checkpoint') {
          this.drawCheckpointVisual(ctx, ex, (ent.row + 1) * TILE_SIZE, false, sim.worldTime, nbTheme);
        } else if (ent.kind === 'ability_pickup' && ent.abilityKey) {
          this.drawAbilityCapsule(ctx, ex, ey + Math.sin(sim.worldTime * 3.2) * 5, ent.abilityKey, sim.worldTime);
        } else if (ent.kind === 'shard' || ent.kind === 'mega_shard') {
          const sc = ent.kind === 'mega_shard' ? 1.55 : 1;
          ctx.save();
          ctx.translate(ex, ey);
          ctx.scale(sc, sc);
          ctx.fillStyle = ent.kind === 'mega_shard' ? '#fff275' : nbTheme.accent;
          ctx.beginPath();
          ctx.moveTo(0, -13); ctx.lineTo(9, 0); ctx.lineTo(0, 13); ctx.lineTo(-9, 0); ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
    }
    ctx.restore();
  }
}

/** Helper computing longitudinal autotile connectivity along local tile Y axis (vertical when rot even, horizontal when rot odd) */
export function getAxisRunInfo(this: GravityRenderer, 
  tiles: number[][],
  col: number,
  row: number,
  tileType: TileType,
  rot: Rotation,
  skipSet?: Set<number>
): { hasTop: boolean; hasBot: boolean; runIndex: number; runLen: number } {
  const rows = tiles.length;
  const cols = tiles[0]?.length ?? 0;
  const stepC = rot % 2 === 1 ? -1 : 0;
  const stepR = rot % 2 === 1 ? 0 : 1;
  // Wait: after +90deg rotation (rot odd), local TOP (y=0 -> -y) faces +X (col+1) and local BOT (+y) faces -X (col-1)
  const matches = (cc: number, rr: number): boolean => {
    if (rr < 0 || rr >= rows || cc < 0 || cc >= cols) return false;
    if (tiles[rr]?.[cc] !== tileType) return false;
    if (skipSet && skipSet.has(rr * cols + cc)) return false;
    return true;
  };
  let prevSteps = 0;
  while (prevSteps < 12 && matches(col - stepC * (prevSteps + 1), row - stepR * (prevSteps + 1))) {
    prevSteps++;
  }
  let nextSteps = 0;
  while (nextSteps < 12 && matches(col + stepC * (nextSteps + 1), row + stepR * (nextSteps + 1))) {
    nextSteps++;
  }
  return {
    hasTop: prevSteps > 0,
    hasBot: nextSteps > 0,
    runIndex: prevSteps,
    runLen: prevSteps + 1 + nextSteps,
  };
}
