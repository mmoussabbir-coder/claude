// Electric wiring and tube drawing.
// Methods of GravityRenderer, attached to its prototype in ../renderer.ts.

import { LevelData, Rotation, TILE_SIZE, TileType, WireType, ZoneTheme } from '../types';
import { computeWiringPower, getCellPortMask, isElectricTube, PORT_D, PORT_L, PORT_R, PORT_U } from '../wiring';
import type { GravityRenderer } from '../renderer';
import { clamp } from './helpers';

export function drawElectricTubeCell(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  wt: WireType,
  rot: Rotation,
  powered: boolean,
  worldTime: number,
  theme: ZoneTheme,
  showRotatePrompt: boolean
): void {
  const mask =
    wt === WireType.TUBE_STRAIGHT
      ? rot % 2 === 0
        ? PORT_L | PORT_R
        : PORT_U | PORT_D
      : wt === WireType.TUBE_ELBOW
      ? rot === 0
        ? PORT_U | PORT_R
        : rot === 1
        ? PORT_R | PORT_D
        : rot === 2
        ? PORT_D | PORT_L
        : PORT_L | PORT_U
      : rot === 0
      ? PORT_L | PORT_U | PORT_R
      : rot === 1
      ? PORT_U | PORT_R | PORT_D
      : rot === 2
      ? PORT_R | PORT_D | PORT_L
      : PORT_D | PORT_L | PORT_U;

  const dirs: Array<[number, number, number]> = [
    [0, -1, PORT_U],
    [1, 0, PORT_R],
    [0, 1, PORT_D],
    [-1, 0, PORT_L],
  ];
  const openDirs = dirs.filter(([, , bit]) => (mask & bit) !== 0);

  const traceTubePath = () => {
    c.beginPath();
    if (wt === WireType.TUBE_STRAIGHT) {
      if (rot % 2 === 0) {
        c.moveTo(cx - 32, cy);
        c.lineTo(cx + 32, cy);
      } else {
        c.moveTo(cx, cy - 32);
        c.lineTo(cx, cy + 32);
      }
    } else if (wt === WireType.TUBE_ELBOW && openDirs.length === 2) {
      const [dx0, dy0] = openDirs[0];
      const [dx1, dy1] = openDirs[1];
      c.moveTo(cx + dx0 * 32, cy + dy0 * 32);
      c.quadraticCurveTo(cx, cy, cx + dx1 * 32, cy + dy1 * 32);
    } else {
      for (const [dx, dy] of openDirs) {
        c.moveTo(cx, cy);
        c.lineTo(cx + dx * 32, cy + dy * 32);
      }
    }
  };

  c.save();
  c.lineCap = 'butt';
  c.lineJoin = 'round';

  // 1. Heavy anodized outer steel jacket
  c.strokeStyle = '#111830';
  c.lineWidth = 20;
  traceTubePath();
  c.stroke();

  // 2. Metallic rim bevel
  c.strokeStyle = '#334473';
  c.lineWidth = 16.5;
  traceTubePath();
  c.stroke();

  // 3. Translucent borosilicate glass chamber
  c.strokeStyle = powered ? 'rgba(18, 44, 58, 0.96)' : '#0c1328';
  c.lineWidth = 12.5;
  traceTubePath();
  c.stroke();

  // 4. Inner electric core (glowing animated plasma vs dim copper filament)
  if (powered) {
    c.strokeStyle = theme.accent;
    c.globalAlpha = 0.42;
    c.lineWidth = 9.5;
    traceTubePath();
    c.stroke();

    c.globalAlpha = 0.95;
    c.strokeStyle = theme.accent;
    c.lineWidth = 4.6;
    traceTubePath();
    c.stroke();

    // White-hot high-voltage plasma filament
    c.strokeStyle = '#f0fffc';
    c.lineWidth = 1.9;
    c.setLineDash([7, 5]);
    c.lineDashOffset = -worldTime * 48;
    traceTubePath();
    c.stroke();
    c.setLineDash([]);
  } else {
    c.strokeStyle = '#364575';
    c.lineWidth = 2.6;
    c.setLineDash([4, 4]);
    traceTubePath();
    c.stroke();
    c.setLineDash([]);
  }

  // 5. Subtle glass specular highlight
  c.save();
  c.translate(-1.5, -2);
  c.strokeStyle = 'rgba(215, 240, 255, 0.24)';
  c.lineWidth = 1.8;
  traceTubePath();
  c.stroke();
  c.restore();

  // 6. Central rotary coupling collar (signals rotatable mechanical junction!)
  c.fillStyle = '#192242';
  c.strokeStyle = powered ? theme.accent : '#4a5c91';
  c.lineWidth = 1.8;
  c.beginPath();
  c.arc(cx, cy, wt === WireType.TUBE_TEE ? 9.5 : 8, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = powered ? '#ffffff' : '#4a5c91';
  c.beginPath();
  c.arc(cx, cy, powered ? 3.2 : 2.2, 0, Math.PI * 2);
  c.fill();

  // 7. Heavy flanged connector cuffs at every open port edge
  for (const [dx, dy] of openDirs) {
    c.save();
    c.translate(cx + dx * 28, cy + dy * 28);
    if (dy !== 0) c.rotate(Math.PI * 0.5);
    c.fillStyle = '#243059';
    c.strokeStyle = powered ? theme.accent : '#51649c';
    c.lineWidth = 1.3;
    c.beginPath();
    c.roundRect(-4, -12, 8, 24, 2);
    c.fill();
    c.stroke();
    // Port status LED pin
    c.fillStyle = powered ? theme.accent : '#ff3e7f';
    c.fillRect(-1.5, -6, 3, 3);
    c.fillRect(-1.5, 3, 3, 3);
    c.restore();

    // Traveling electric orb along powered arm
    if (powered) {
      const orbT = (worldTime * 2.4 + (cx + cy) * 0.01) % 1;
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(cx + dx * 28 * orbT, cy + dy * 28 * orbT, 2.7, 0, Math.PI * 2);
      c.fill();
    }
  }

  // 8. Interactive diegetic [C] ROTATE · [G] MOVE badge when player stands next to tube
  if (showRotatePrompt) {
    const fy = cy - 42 + Math.sin(worldTime * 5) * 2.5;
    c.fillStyle = 'rgba(10, 15, 34, 0.94)';
    c.strokeStyle = '#57d2ff';
    c.lineWidth = 1.5;
    c.beginPath();
    c.roundRect(cx - 72, fy - 11, 144, 22, 6);
    c.fill();
    c.stroke();
    c.fillStyle = '#e6f9ff';
    c.font = '700 10px monospace';
    c.textAlign = 'center';
    c.fillText('[C] ROTATE · [G] MOVE', cx, fy + 3.5);
  }

  c.restore();
}

/** Wire cells joined to a Tesla node (a Tesla circuit), cached per wiring grid. */
const teslaMasks = new WeakMap<number[][], { tiles: number[][]; mask: Uint8Array }>();

export function teslaCircuitMask(tiles: number[][], wires: number[][], cols: number, rows: number): Uint8Array {
  const hit = teslaMasks.get(wires);
  if (hit && hit.tiles === tiles) return hit.mask;
  const mask = new Uint8Array(cols * rows);
  const stack: number[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      if (tiles[r][c] === TileType.TESLA_NODE) {
        mask[r * cols + c] = 1;
        stack.push(r * cols + c);
      }
  while (stack.length) {
    const i = stack.pop()!;
    const c = i % cols;
    const r = (i - c) / cols;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nc = c + dc;
      const nr = r + dr;
      if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
      const j = nr * cols + nc;
      if (mask[j] || (wires[nr][nc] ?? 0) === WireType.NONE) continue;
      mask[j] = 1;
      stack.push(j);
    }
  }
  teslaMasks.set(wires, { tiles, mask });
  return mask;
}

interface TeslaSegment {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  inRock: boolean;
  seed: number;
}

/**
 * Tesla rails between cell centres: always live, so the player can read the whole circuit before
 * dashing in. Cyan core in a soft halo, sparks running along it; where it runs inside the rock it sits in
 * a dark groove cut into the wall. All grooves first, then all cores, so the rail reads as one line.
 */
function drawTeslaRails(c: CanvasRenderingContext2D, segments: TeslaSegment[], worldTime: number): void {
  if (!segments.length) return;
  c.lineCap = 'round';
  const path = (s: TeslaSegment) => {
    c.beginPath();
    c.moveTo(s.x0, s.y0);
    c.lineTo(s.x1, s.y1);
  };
  for (const s of segments) {
    path(s);
    c.strokeStyle = s.inRock ? 'rgba(3, 8, 14, 0.92)' : 'rgba(6, 16, 26, 0.85)';
    c.lineWidth = s.inRock ? 22 : 15;
    c.stroke();
  }
  for (const s of segments) {
    path(s);
    const hum = 0.5 + 0.5 * Math.sin(worldTime * 3.1 + s.seed * 0.7);
    c.strokeStyle = `rgba(56, 249, 215, ${(0.16 + hum * 0.1).toFixed(3)})`;
    c.lineWidth = 13;
    c.stroke();
  }
  for (const s of segments) {
    path(s);
    c.strokeStyle = '#38f9d7';
    c.lineWidth = 5;
    c.stroke();
    c.strokeStyle = 'rgba(224, 255, 250, 0.8)';
    c.lineWidth = 1.8;
    c.stroke();
  }
  // Two sparks per segment, flowing at their own pace.
  for (const s of segments) {
    for (let k = 0; k < 2; k++) {
      const t = (worldTime * 1.7 + s.seed * 0.37 + k * 0.5) % 1;
      c.fillStyle = k === 0 ? '#ffffff' : 'rgba(186, 255, 245, 0.8)';
      c.beginPath();
      c.arc(s.x0 + (s.x1 - s.x0) * t, s.y0 + (s.y1 - s.y0) * t, k === 0 ? 4 : 2.8, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.lineCap = 'butt';
}
export function drawWiringLayer(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  tiles: number[][],
  wires: number[][],
  rotations: number[][] | undefined,
  cols: number,
  rows: number,
  powered: Uint8Array,
  activeSwitches: ReadonlySet<number>,
  capacitorCharges: ReadonlyMap<number, number>,
  worldTime: number,
  theme: ZoneTheme,
  nearSwitchIdx: number | null,
  nearTubeIdx: number | null,
  cMin = 0,
  cMax = cols - 1,
  rMin = 0,
  rMax = rows - 1,
  leverAnimMap?: ReadonlyMap<number, number>,
  tubeRotateAnimMap?: ReadonlyMap<number, number>
): void {
  const portDirs: Array<[number, number, number, number]> = [
    [1, 0, PORT_R, PORT_L],
    [-1, 0, PORT_L, PORT_R],
    [0, 1, PORT_D, PORT_U],
    [0, -1, PORT_U, PORT_D],
  ];

  const tesla = teslaCircuitMask(tiles, wires, cols, rows);
  const teslaSegments: TeslaSegment[] = [];
  const isRock = (cc: number, rr: number) => tiles[rr]?.[cc] === TileType.SOLID;
  const startR = Math.max(0, rMin);
  const endR = Math.min(rows - 1, rMax);
  const startC = Math.max(0, cMin);
  const endC = Math.min(cols - 1, cMax);

  for (let r = startR; r <= endR; r++) {
    for (let col = startC; col <= endC; col++) {
      const wt = wires[r][col];
      if (wt === WireType.NONE || wt === WireType.BRIDGE_NODE) continue;
      const cx = (col + 0.5) * TILE_SIZE;
      const cy = (r + 0.5) * TILE_SIZE;
      const idx = r * cols + col;
      const pow = powered[idx] === 1;

      if (isElectricTube(wt)) {
        const rot = ((rotations?.[r]?.[col] ?? 0) & 3) as Rotation;
        const animAng = tubeRotateAnimMap?.get(idx);
        if (animAng !== undefined) {
          const delta = animAng - rot * Math.PI * 0.5;
          c.save();
          c.translate(cx, cy);
          c.rotate(delta);
          this.drawElectricTubeCell(c, 0, 0, wt, rot, pow, worldTime, theme, nearTubeIdx === idx);
          c.restore();
        } else {
          this.drawElectricTubeCell(
            c,
            cx,
            cy,
            wt,
            rot,
            pow,
            worldTime,
            theme,
            nearTubeIdx === idx
          );
        }
        continue;
      }

      if (tesla[idx]) {
        // Right and down to any circuit cell; left and up only to a node (nodes have no wire of their own).
        for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
          const nc = col + dx;
          const nr = r + dy;
          if (nc < 0 || nr < 0 || nc >= cols || nr >= rows || !tesla[nr * cols + nc]) continue;
          if ((dx < 0 || dy < 0) && tiles[nr][nc] !== TileType.TESLA_NODE) continue;
          teslaSegments.push({ x0: cx, y0: cy, x1: (nc + 0.5) * TILE_SIZE, y1: (nr + 0.5) * TILE_SIZE, inRock: isRock(col, r) || isRock(nc, nr), seed: col * 3 + r * 7 + dx + dy * 2 });
        }
        continue;
      }

      const myMask = getCellPortMask(tiles, wires, rotations, col, r);
      for (const [dx, dy, outBit, inBit] of portDirs) {
        if ((myMask & outBit) === 0) continue;
        const nc = col + dx;
        const nr = r + dy;
        if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
        const nbMask = getCellPortMask(tiles, wires, rotations, nc, nr);
        if ((nbMask & inBit) === 0) continue;

        const tx = cx + dx * 32;
        const ty = cy + dy * 32;
        c.strokeStyle = '#121830';
        c.lineWidth = 10;
        c.beginPath();
        c.moveTo(cx, cy);
        c.lineTo(tx, ty);
        c.stroke();

        c.strokeStyle = pow ? theme.accent : '#323c6e';
        c.lineWidth = pow ? 3.5 : 2;
        c.beginPath();
        c.moveTo(cx, cy);
        c.lineTo(tx, ty);
        c.stroke();

        if (pow) {
          const t = (worldTime * 2.2 + (col + r) * 0.25) % 1;
          c.fillStyle = '#ffffff';
          c.beginPath();
          c.arc(cx + (tx - cx) * t, cy + (ty - cy) * t, 2.5, 0, Math.PI * 2);
          c.fill();
        }
      }

      if (wt === WireType.SOURCE) {
        c.save();
        c.translate(cx, cy);
        c.fillStyle = theme.wallCore;
        c.strokeStyle = theme.wallEdge;
        c.lineWidth = 3;
        c.beginPath();
        c.arc(0, 0, 20, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.rotate(worldTime * 2.1);
        c.strokeStyle = theme.accent;
        c.lineWidth = 2.8;
        for (let i = 0; i < 3; i++) {
          c.beginPath();
          c.arc(0, 0, 13, i * 2.09, i * 2.09 + 1.1);
          c.stroke();
        }
        c.fillStyle = '#ffffff';
        c.beginPath();
        c.arc(0, 0, 5.5, 0, Math.PI * 2);
        c.fill();
        c.restore();
      } else if (wt === WireType.CAPACITOR) {
        const charge = capacitorCharges.get(idx) ?? 0;
        const activeSup = charge > 0.01;
        const lowWarn = charge > 0.01 && charge < 0.25 && Math.sin(worldTime * 14) > 0;
        c.save();
        c.translate(cx, cy);
        c.fillStyle = theme.wallCore;
        c.strokeStyle = lowWarn ? '#ffb703' : activeSup ? '#38f9d7' : theme.wallEdge;
        c.lineWidth = activeSup ? 2.8 : 2.2;
        c.beginPath();
        c.roundRect(-20, -22, 40, 44, 6);
        c.fill();
        c.stroke();
        if (activeSup) {
          c.strokeStyle = lowWarn
            ? 'rgba(255, 183, 3, 0.72)'
            : `rgba(56, 249, 215, ${(0.35 + 0.25 * Math.sin(worldTime * 6)).toFixed(2)})`;
          c.lineWidth = 1.4;
          c.beginPath();
          c.roundRect(-24, -26, 48, 52, 8);
          c.stroke();
        }
        const fillH = 34 * clamp(charge, 0, 1);
        c.fillStyle = lowWarn ? '#ffb703' : activeSup ? '#38f9d7' : theme.accent;
        c.fillRect(-12, 17 - fillH, 24, fillH);
        // Rising charge bubbles inside charged fluid
        if (fillH > 6) {
          for (let b = 0; b < 3; b++) {
            const bp = (worldTime * 1.4 + b * 0.33 + idx * 0.1) % 1;
            const bx = -7 + b * 7 + Math.sin(worldTime * 5 + b) * 1.8;
            const by = 15 - bp * Math.max(4, fillH - 3);
            c.fillStyle = 'rgba(255, 255, 255, 0.65)';
            c.beginPath();
            c.arc(bx, by, 1.5, 0, Math.PI * 2);
            c.fill();
          }
        }
        // Subtle inner charge ticks
        c.strokeStyle = 'rgba(8, 14, 30, 0.55)';
        c.lineWidth = 1.2;
        for (const ty of [-6, 4]) {
          c.beginPath();
          c.moveTo(-12, ty);
          c.lineTo(12, ty);
          c.stroke();
        }
        if (nearTubeIdx === idx) {
          const fy = -42 + Math.sin(worldTime * 5) * 2.5;
          c.fillStyle = 'rgba(10, 15, 34, 0.94)';
          c.strokeStyle = '#38f9d7';
          c.lineWidth = 1.5;
          c.beginPath();
          c.roundRect(-48, fy - 11, 96, 22, 6);
          c.fill();
          c.stroke();
          c.fillStyle = '#e6fffb';
          c.font = '700 10px monospace';
          c.textAlign = 'center';
          c.fillText('[G] MOVE', 0, fy + 3.5);
        }
        c.restore();
      } else if (wt === WireType.SWITCH) {
        const isOn = activeSwitches.has(idx);
        const leverLerp = leverAnimMap?.get(idx) ?? (isOn ? 1 : 0);
        const swy = (r + 1) * TILE_SIZE;
        c.save();
        c.translate(cx, swy);
        c.fillStyle = theme.wallCore;
        c.strokeStyle = theme.wallEdge;
        c.lineWidth = 2;
        c.beginPath();
        c.roundRect(-18, -12, 36, 12, 3);
        c.fill();
        c.stroke();
        c.save();
        c.translate(0, -10);
        c.rotate(-0.45 + leverLerp * 0.9);
        c.strokeStyle = '#b4c4f5';
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(0, -24);
        c.stroke();
        c.fillStyle = isOn ? theme.accent : theme.danger;
        c.beginPath();
        c.arc(0, -26, 6, 0, Math.PI * 2);
        c.fill();
        c.restore();

        if (nearSwitchIdx === idx) {
          const fy = -58 + Math.sin(worldTime * 5) * 3;
          c.fillStyle = 'rgba(10, 15, 34, 0.92)';
          c.strokeStyle = theme.accent;
          c.lineWidth = 1.5;
          c.beginPath();
          c.roundRect(-52, fy - 12, 104, 24, 6);
          c.fill();
          c.stroke();
          c.fillStyle = '#effff8';
          c.font = '700 11px monospace';
          c.textAlign = 'center';
          c.fillText(isOn ? '[C] CUT POWER' : '[C] ENERGIZE', 0, fy + 4);
        }
        c.restore();
      }
    }
  }
  drawTeslaRails(c, teslaSegments, worldTime);
}

export function drawWiringPreviewRange(this: GravityRenderer, 
  ctx: CanvasRenderingContext2D,
  level: LevelData,
  cacheKey: string,
  theme: ZoneTheme,
  timeSec: number,
  visC0: number,
  visC1: number,
  visR0: number,
  visR1: number
): void {
  const total = level.cols * level.rows;
  if (this.editorWireBuf.length !== total) this.editorWireBuf = new Uint8Array(total);
  if (this.editorWireKey !== cacheKey) {
    this.editorWireKey = cacheKey;
    this.editorCapsCache.clear();
    this.editorSwitchCache.clear();
    for (let r = 0; r < level.rows; r++) {
      for (let c = 0; c < level.cols; c++) {
        const wt = level.wires[r][c];
        if (wt === WireType.CAPACITOR) this.editorCapsCache.set(r * level.cols + c, 1);
        else if (wt === WireType.SWITCH) this.editorSwitchCache.add(r * level.cols + c);
      }
    }
    computeWiringPower({
      cols: level.cols,
      rows: level.rows,
      tiles: level.tiles,
      wires: level.wires,
      rotations: level.rotations,
      activeSwitches: this.editorSwitchCache,
      activePlates: [],
      aliveParasites: [],
      capacitorCharges: this.editorCapsCache,
      outPowered: this.editorWireBuf,
    });
  }
  this.drawWiringLayer(
    ctx,
    level.tiles,
    level.wires,
    level.rotations,
    level.cols,
    level.rows,
    this.editorWireBuf,
    this.editorSwitchCache,
    this.editorCapsCache,
    timeSec,
    theme,
    null,
    null,
    visC0,
    visC1,
    visR0,
    visR1
  );
}
