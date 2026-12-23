// Tile solidity, collision resolution, raycasts and small geometry helpers.
// Methods of GameSimulation, attached to its prototype in ../simulation.ts.

import { Rotation, TILE_SIZE, TileType } from '../types';
import type { GameSimulation, InputState } from '../simulation';
import { clamp } from './helpers';


export function getNeighborCellInfo(this: GameSimulation, c: number, r: number): { tile: TileType; rot: Rotation; inNeighbor: boolean } | null {
  if (!this.worldMode || this.edgeNeighbors.length === 0) return null;
  const gCol = this.worldCol + c;
  const gRow = this.worldRow + r;
  for (const nb of this.edgeNeighbors) {
    const lc = gCol - nb.worldCol;
    const lr = gRow - nb.worldRow;
    if (lc >= 0 && lc < nb.cols && lr >= 0 && lr < nb.rows) {
      let tile = (nb.tiles[lr]?.[lc] ?? TileType.SOLID) as TileType;
      if (tile === TileType.CRACK) {
        const delta = this.neighborDeltas[nb.roomId];
        if (delta?.brokenCrackCells?.includes(lr * nb.cols + lc)) {
          tile = TileType.AIR;
        }
      }
      const rot = ((nb.rotations?.[lr]?.[lc] ?? 0) & 3) as Rotation;
      return { tile, rot, inNeighbor: true };
    }
  }
  return null;
}

/** Checks whether a Mag-Grip tile is embedded into surrounding SOLID/ICE floor/wall blocks rather than floating as a thin strip. */
export function isEmbeddedSticky(this: GameSimulation, c: number, r: number): boolean {
  if (c < 0 || c >= this.level.cols || r < 0 || r >= this.level.rows) return true;
  const isWall = (cc: number, rr: number): boolean => {
    if (cc < 0 || cc >= this.level.cols || rr < 0 || rr >= this.level.rows) return false;
    const nt = this.tiles[rr][cc];
    return nt === TileType.SOLID || nt === TileType.ICE;
  };
  return isWall(c - 1, r) || isWall(c + 1, r) || isWall(c, r - 1) || isWall(c, r + 1);
}

export function isTileSolid(this: GameSimulation, c: number, r: number, forCrate = false): boolean {
  if (c < 0 || c >= this.level.cols || r < 0 || r >= this.level.rows) {
    const nbCell = this.getNeighborCellInfo(c, r);
    if (!nbCell) return true;
    const nt = nbCell.tile;
    if (nt === TileType.BOUNCE && nbCell.rot === 0 && !forCrate) return false;
    if ((nt === TileType.CONVEY_L || nt === TileType.CONVEY_R) && !forCrate) return false;
    return (
      nt === TileType.SOLID ||
      nt === TileType.ICE ||
      nt === TileType.STICKY ||
      nt === TileType.BOUNCE ||
      nt === TileType.CONVEY_L ||
      nt === TileType.CONVEY_R ||
      nt === TileType.CRACK ||
      nt === TileType.SWITCH_TRIG ||
      nt === TileType.FALL ||
      nt === TileType.WIND ||
      (nt === TileType.WATER && this.isCellFrozen(c, r))
    );
  }
  const t = this.tiles[r][c];
  const idx = r * this.level.cols + c;
  if (this.cryoPistonSolidSet.has(idx)) {
    return true;
  }
  if (
    t === TileType.SOLID ||
    t === TileType.ICE ||
    t === TileType.CRACK ||
    t === TileType.SWITCH_TRIG ||
    t === TileType.ELECTRO_WALL ||
    t === TileType.CRYO_PISTON ||
    // A wind turbine is a solid block; its stream blows from its face.
    t === TileType.WIND
  ) {
    return true;
  }
  if (t === TileType.DREAM) {
    return forCrate || (this.player.dashTimer <= 0 && !this.player.inDreamBlock);
  }
  if (t === TileType.BEAT_A) {
    return this.beatPhaseOn && (forCrate || !this.beatGhostSet.has(idx));
  }
  if (t === TileType.BEAT_B) {
    return !this.beatPhaseOn && (forCrate || !this.beatGhostSet.has(idx));
  }
  if (t === TileType.GLASS) {
    const gb = this.glassBlocks.find((b) => b.col === c && b.row === r);
    return !gb || gb.state !== 'shattered';
  }
  if (t === TileType.STICKY) {
    return forCrate || this.isEmbeddedSticky(c, r);
  }
  if (t === TileType.BOUNCE) {
    const rot = (this.rotations[r]?.[c] ?? 0) & 3;
    return forCrate || rot !== 0;
  }
  if (t === TileType.CONVEY_L || t === TileType.CONVEY_R) {
    return forCrate;
  }
  if (t === TileType.SWITCH_A) {
    return this.switchBlockOn && (forCrate || !this.switchGhostSet.has(idx));
  }
  if (t === TileType.SWITCH_B) {
    return !this.switchBlockOn && (forCrate || !this.switchGhostSet.has(idx));
  }
  if (t === TileType.FACE_FRONT) return this.worldSide === 0;
  if (t === TileType.FACE_BACK) return this.worldSide === 1;
  if (t === TileType.WATER && this.isCellFrozen(c, r)) return true;
  if (t === TileType.E_GATE) {
    return (this.gateOpenMap.get(idx) ?? 0) < 0.72;
  }
  if (t === TileType.BRIDGE) {
    return (this.bridgeChargeMap.get(idx) ?? 0) > 0.45;
  }
  if (t === TileType.KEY_DOOR) {
    return !this.unlockedKeyDoors.has(idx);
  }
  if (forCrate && t === TileType.LASER_GATE && this.laserActive) {
    return true;
  }
  return false;
}

export function getThinSolidRect(this: GameSimulation, col: number, row: number, rot: Rotation): { x0: number; y0: number; x1: number; y1: number } {
  const x = col * TILE_SIZE;
  const y = row * TILE_SIZE;
  const thick = 18;
  const r = rot & 3;
  if (r === 1) return { x0: x + TILE_SIZE - thick, y0: y, x1: x + TILE_SIZE, y1: y + TILE_SIZE };
  if (r === 2) return { x0: x, y0: y + TILE_SIZE - thick, x1: x + TILE_SIZE, y1: y + TILE_SIZE };
  if (r === 3) return { x0: x, y0: y, x1: x + thick, y1: y + TILE_SIZE };
  return { x0: x, y0: y, x1: x + TILE_SIZE, y1: y + thick };
}

export function getThinSolidAt(this: GameSimulation, c: number, r: number, isPlayer: boolean): { x0: number; y0: number; x1: number; y1: number } | null {
  if (c >= 0 && c < this.level.cols && r >= 0 && r < this.level.rows) {
    if (this.tiles[r][c] !== TileType.THIN_SOLID) return null;
    return this.getThinSolidRect(c, r, ((this.rotations[r]?.[c] ?? 0) & 3) as Rotation);
  }
  if (isPlayer) {
    const nb = this.getNeighborCellInfo(c, r);
    if (nb && nb.tile === TileType.THIN_SOLID) {
      return this.getThinSolidRect(c, r, nb.rot);
    }
  }
  return null;
}

export function segmentIntersectsAabb(this: GameSimulation, 
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  rx0: number,
  ry0: number,
  rx1: number,
  ry1: number
): number | null {
  // Ignore geometry strictly enclosing ray origin so an adjacent actor is not self-occluded
  if (x0 > rx0 && x0 < rx1 && y0 > ry0 && y0 < ry1) return null;
  const dx = x1 - x0;
  const dy = y1 - y0;
  let tMin = 0;
  let tMax = 1;
  if (Math.abs(dx) < 1e-6) {
    if (x0 < rx0 || x0 > rx1) return null;
  } else {
    const inv = 1 / dx;
    let t1 = (rx0 - x0) * inv;
    let t2 = (rx1 - x0) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }
  if (Math.abs(dy) < 1e-6) {
    if (y0 < ry0 || y0 > ry1) return null;
  } else {
    const inv = 1 / dy;
    let t1 = (ry0 - y0) * inv;
    let t2 = (ry1 - y0) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }
  return tMin >= 0 && tMin <= 1 ? tMin : null;
}

export function checkDynamicOrThinPointHit(this: GameSimulation, x: number, y: number, pad = 0): { hit: boolean; color?: string } {
  const c = Math.floor(x / TILE_SIZE);
  const r = Math.floor(y / TILE_SIZE);
  for (let rr = r - 1; rr <= r + 1; rr++) {
    for (let cc = c - 1; cc <= c + 1; cc++) {
      const rect = this.getThinSolidAt(cc, rr, false);
      if (rect && x >= rect.x0 - pad && x <= rect.x1 + pad && y >= rect.y0 - pad && y <= rect.y1 + pad) {
        return { hit: true, color: '#9ab0ff' };
      }
    }
  }
  for (const mp of this.platforms) {
    const hw = mp.w * 0.5 + pad;
    const hh = mp.h * 0.5 + pad;
    if (Math.abs(x - mp.x) <= hw && Math.abs(y - mp.y) <= hh) {
      return { hit: true, color: '#38f9d7' };
    }
  }
  for (const cr of this.crates) {
    const hw = cr.w * 0.5 + pad;
    const hh = cr.h * 0.5 + pad;
    if (Math.abs(x - cr.x) <= hw && Math.abs(y - cr.y) <= hh) {
      return { hit: true, color: '#ffd166' };
    }
  }
  return { hit: false };
}

export function checkDynamicOrThinSegmentHit(this: GameSimulation, x0: number, y0: number, x1: number, y1: number, margin = 0): number | null {
  let bestT: number | null = null;
  const minC = Math.max(0, Math.floor(Math.min(x0, x1) / TILE_SIZE) - 1);
  const maxC = Math.min(this.level.cols - 1, Math.floor(Math.max(x0, x1) / TILE_SIZE) + 1);
  const minR = Math.max(0, Math.floor(Math.min(y0, y1) / TILE_SIZE) - 1);
  const maxR = Math.min(this.level.rows - 1, Math.floor(Math.max(y0, y1) / TILE_SIZE) + 1);
  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      if (this.tiles[r][c] !== TileType.THIN_SOLID) continue;
      const rect = this.getThinSolidRect(c, r, ((this.rotations[r]?.[c] ?? 0) & 3) as Rotation);
      const t = this.segmentIntersectsAabb(x0, y0, x1, y1, rect.x0 - margin, rect.y0 - margin, rect.x1 + margin, rect.y1 + margin);
      if (t !== null && t > 0.002 && (bestT === null || t < bestT)) {
        bestT = t;
      }
    }
  }
  for (const mp of this.platforms) {
    const hw = mp.w * 0.5 + margin;
    const hh = mp.h * 0.5 + margin;
    const t = this.segmentIntersectsAabb(x0, y0, x1, y1, mp.x - hw, mp.y - hh, mp.x + hw, mp.y + hh);
    if (t !== null && t > 0.002 && (bestT === null || t < bestT)) {
      bestT = t;
    }
  }
  for (const cr of this.crates) {
    const hw = cr.w * 0.5 + margin;
    const hh = cr.h * 0.5 + margin;
    const t = this.segmentIntersectsAabb(x0, y0, x1, y1, cr.x - hw, cr.y - hh, cr.x + hw, cr.y + hh);
    if (t !== null && t > 0.002 && (bestT === null || t < bestT)) {
      bestT = t;
    }
  }
  return bestT;
}

/** Safely displaces an entity (e.g. from conveyor belt or moving platform) without clipping into solid tiles or THIN_SOLID beams */
export function moveEntityClamped(this: GameSimulation, 
  ent: { x: number; y: number; w: number; h: number },
  dx: number,
  dy: number,
  isPlayer: boolean
): void {
  const hw = ent.w * 0.5;
  const hh = ent.h * 0.5;

  if (dx !== 0) {
    const prevX = ent.x;
    ent.x += dx;
    const topR = Math.floor((ent.y - hh + 4) / TILE_SIZE);
    const botR = Math.floor((ent.y + hh - 4) / TILE_SIZE);
    if (dx > 0) {
      const rightC = Math.floor((ent.x + hw) / TILE_SIZE);
      for (let r = topR; r <= botR; r++) {
        if (r < 0 || r >= this.level.rows) continue;
        if (this.isTileSolid(rightC, r, !isPlayer)) {
          ent.x = rightC * TILE_SIZE - hw - 0.01;
          break;
        }
      }
      const leftC0 = Math.floor((ent.x - hw) / TILE_SIZE);
      for (let r = topR; r <= botR; r++) {
        for (let c = leftC0; c <= rightC; c++) {
          const rect = this.getThinSolidAt(c, r, isPlayer);
          if (
            rect &&
            ent.y + hh - 4 > rect.y0 &&
            ent.y - hh + 4 < rect.y1 &&
            ent.x + hw > rect.x0 &&
            ent.x - hw < rect.x1 &&
            prevX + hw <= rect.x0 + 16
          ) {
            ent.x = rect.x0 - hw - 0.01;
          }
        }
      }
    } else {
      const leftC = Math.floor((ent.x - hw) / TILE_SIZE);
      for (let r = topR; r <= botR; r++) {
        if (r < 0 || r >= this.level.rows) continue;
        if (this.isTileSolid(leftC, r, !isPlayer)) {
          ent.x = (leftC + 1) * TILE_SIZE + hw + 0.01;
          break;
        }
      }
      const rightC0 = Math.floor((ent.x + hw) / TILE_SIZE);
      for (let r = topR; r <= botR; r++) {
        for (let c = leftC; c <= rightC0; c++) {
          const rect = this.getThinSolidAt(c, r, isPlayer);
          if (
            rect &&
            ent.y + hh - 4 > rect.y0 &&
            ent.y - hh + 4 < rect.y1 &&
            ent.x + hw > rect.x0 &&
            ent.x - hw < rect.x1 &&
            prevX - hw >= rect.x1 - 16
          ) {
            ent.x = rect.x1 + hw + 0.01;
          }
        }
      }
    }
  }

  if (dy !== 0) {
    const prevY = ent.y;
    ent.y += dy;
    const leftC = Math.floor((ent.x - hw + 4) / TILE_SIZE);
    const rightC = Math.floor((ent.x + hw - 4) / TILE_SIZE);
    if (dy > 0) {
      const botRow = Math.floor((ent.y + hh) / TILE_SIZE);
      for (let c = leftC; c <= rightC; c++) {
        if (c < 0 || c >= this.level.cols || botRow < 0 || botRow >= this.level.rows) continue;
        if (this.isTileSolid(c, botRow, !isPlayer)) {
          ent.y = botRow * TILE_SIZE - hh - 0.01;
          break;
        }
      }
      const topRow0 = Math.floor((ent.y - hh) / TILE_SIZE);
      for (let r = topRow0; r <= botRow; r++) {
        for (let c = leftC; c <= rightC; c++) {
          const rect = this.getThinSolidAt(c, r, isPlayer);
          if (
            rect &&
            ent.x + hw - 4 > rect.x0 &&
            ent.x - hw + 4 < rect.x1 &&
            ent.y + hh > rect.y0 &&
            ent.y - hh < rect.y1 &&
            prevY + hh <= rect.y0 + 16
          ) {
            ent.y = rect.y0 - hh - 0.01;
          }
        }
      }
    } else {
      const topRow = Math.floor((ent.y - hh) / TILE_SIZE);
      for (let c = leftC; c <= rightC; c++) {
        if (c < 0 || c >= this.level.cols || topRow < 0 || topRow >= this.level.rows) continue;
        if (this.isTileSolid(c, topRow, !isPlayer)) {
          ent.y = (topRow + 1) * TILE_SIZE + hh + 0.01;
          break;
        }
      }
      const botRow0 = Math.floor((ent.y + hh) / TILE_SIZE);
      for (let r = topRow; r <= botRow0; r++) {
        for (let c = leftC; c <= rightC; c++) {
          const rect = this.getThinSolidAt(c, r, isPlayer);
          if (
            rect &&
            ent.x + hw - 4 > rect.x0 &&
            ent.x - hw + 4 < rect.x1 &&
            ent.y + hh > rect.y0 &&
            ent.y - hh < rect.y1 &&
            prevY - hh >= rect.y1 - 16
          ) {
            ent.y = rect.y1 + hh + 0.01;
          }
        }
      }
    }
  }
}

export function resolveGridCollisions(this: GameSimulation, 
  ent: { x: number; y: number; w: number; h: number; vx: number; vy: number; grounded?: boolean },
  dt: number,
  isPlayer: boolean,
  input?: InputState
): {
  touchedFloorTile: TileType;
  floorCol: number;
  floorRow: number;
  bounceLaunchX: number;
  bounceLaunchY: number;
  bounceCol: number;
  bounceRow: number;
} {
  const hw = ent.w * 0.5;
  const hh = ent.h * 0.5;
  const gDir = isPlayer ? this.player.gravDir : 1;
  let touchedFloorTile = TileType.AIR;
  let floorCol = -1;
  let floorRow = -1;
  let anyGrounded = false;
  let bounceLaunchX = 0;
  let bounceLaunchY = 0;
  let bounceCol = -1;
  let bounceRow = -1;
  // First selector Nova is pressed against during this move (see the end of this function).
  let switchTouch: { c: number; r: number } | null = null;
  // The selector among the cells Nova is pressed against. The loops below stop at the first solid cell
  // they meet, which may be the block next to the selector: touching both still touches the selector.
  const selectorAmong = (c0: number, c1: number, r0: number, r1: number): { c: number; r: number } | null => {
    for (let r = Math.max(0, r0); r <= Math.min(this.level.rows - 1, r1); r++)
      for (let c = Math.max(0, c0); c <= Math.min(this.level.cols - 1, c1); c++)
        if (this.tiles[r][c] === TileType.SWITCH_TRIG) return { c, r };
    return null;
  };

  // Velocity sub-stepping prevents tunneling during high-speed Dash (820px/s) or Bounce (920px/s)
  const maxDisp = Math.max(Math.abs(ent.vx * dt), Math.abs(ent.vy * dt));
  const steps = Math.min(6, Math.max(1, Math.ceil(maxDisp / 14)));
  const subDt = dt / steps;

  for (let s = 0; s < steps; s++) {
    // Axis X
    const subPrevX = ent.x;
    ent.x += ent.vx * subDt;
    const topR = Math.floor((ent.y - hh + 4) / TILE_SIZE);
    const botR = Math.floor((ent.y + hh - 4) / TILE_SIZE);

    if (ent.vx > 0) {
      const rightC = Math.floor((ent.x + hw) / TILE_SIZE);
      for (let r = topR; r <= botR; r++) {
        const inCur = r >= 0 && r < this.level.rows && rightC >= 0 && rightC < this.level.cols;
        const nbInfo = !inCur && isPlayer ? this.getNeighborCellInfo(rightC, r) : null;
        if (!inCur && !nbInfo) continue;
        const t = inCur ? this.tiles[r][rightC] : nbInfo!.tile;
        const rot = inCur ? (((this.rotations[r]?.[rightC] ?? 0) & 3) as Rotation) : nbInfo!.rot;
        if (inCur && isPlayer && this.player.dashTimer > 0 && this.player.dashDirX > 0.25 && this.isDashBreakable(rightC, r)) {
          this.dashBreakAt(rightC, r);
          continue;
        }
        if (inCur && isPlayer && t === TileType.KEY_DOOR && !this.unlockedKeyDoors.has(r * this.level.cols + rightC)) {
          if (this.unlockKeyDoorColumn(rightC, r)) continue;
        }
        // 4-Way One-Way Barrier facing LEFT (rot === 3): pass moving LEFT, solid wall blocking rightward entry
        if (t === TileType.ONEWAY && rot === 3 && subPrevX + hw <= rightC * TILE_SIZE + 14) {
          ent.x = rightC * TILE_SIZE - hw - 0.01;
          ent.vx = isPlayer ? 0 : -ent.vx * 0.3;
          break;
        }
        // Compact floor Bounce Pad (rot=0, bottom 24px): walking straight onto pad launches Nova upward cleanly
        if (inCur && t === TileType.BOUNCE && rot === 0 && ent.y + hh > r * TILE_SIZE + 38) {
          bounceLaunchY = -920;
          bounceCol = rightC;
          bounceRow = r;
        }
        if (this.isTileSolid(rightC, r, !isPlayer)) {
          // Celeste-style vertical corner nudge (10px) so grazing a ledge lip during horizontal Dash glides smoothly
          if (isPlayer && this.player.dashTimer > 0 && Math.abs(this.player.dashDirY) < 0.25 && topR !== botR) {
            const curCol = Math.floor(ent.x / TILE_SIZE);
            const topSolid = this.isTileSolid(rightC, topR, false);
            const botSolid = this.isTileSolid(rightC, botR, false);
            if (botSolid && !topSolid && !this.isTileSolid(curCol, topR, false) && (ent.y + hh) - botR * TILE_SIZE <= 10) {
              ent.y = botR * TILE_SIZE - hh - 0.2;
              break;
            }
            if (topSolid && !botSolid && !this.isTileSolid(curCol, botR, false) && (topR + 1) * TILE_SIZE - (ent.y - hh) <= 10) {
              ent.y = (topR + 1) * TILE_SIZE + hh + 0.2;
              break;
            }
          }
          ent.x = rightC * TILE_SIZE - hw - 0.01;
          ent.vx = isPlayer ? 0 : -ent.vx * 0.3;
          if (isPlayer) switchTouch ??= selectorAmong(rightC, rightC, topR, botR);
          // Rotated Bounce Pad facing LEFT (rot=3) launches entity LEFT when hit from left side
          if (inCur && t === TileType.BOUNCE && rot === 3) {
            bounceLaunchX = -780;
            bounceCol = rightC;
            bounceRow = r;
          }
          if (isPlayer && this.player.dashTimer > 0 && Math.abs(this.player.dashDirX) > 0.25 && subPrevX + hw <= rightC * TILE_SIZE + 8) {
            this.player.dashTimer = 0;
          }
          break;
        }
      }
      // Thin Solid 18px 4-edge slab collision (X rightward)
      const thinC0 = Math.floor((ent.x - hw) / TILE_SIZE);
      const thinC1 = Math.floor((ent.x + hw) / TILE_SIZE);
      for (let r = topR; r <= botR; r++) {
        for (let c = thinC0; c <= thinC1; c++) {
          const rect = this.getThinSolidAt(c, r, isPlayer);
          if (
            rect &&
            ent.y + hh - 4 > rect.y0 &&
            ent.y - hh + 4 < rect.y1 &&
            ent.x + hw > rect.x0 &&
            ent.x - hw < rect.x1 &&
            subPrevX + hw <= rect.x0 + 16
          ) {
            ent.x = rect.x0 - hw - 0.01;
            ent.vx = isPlayer ? 0 : -ent.vx * 0.3;
          }
        }
      }
    } else if (ent.vx < 0) {
      const leftC = Math.floor((ent.x - hw) / TILE_SIZE);
      for (let r = topR; r <= botR; r++) {
        const inCur = r >= 0 && r < this.level.rows && leftC >= 0 && leftC < this.level.cols;
        const nbInfo = !inCur && isPlayer ? this.getNeighborCellInfo(leftC, r) : null;
        if (!inCur && !nbInfo) continue;
        const t = inCur ? this.tiles[r][leftC] : nbInfo!.tile;
        const rot = inCur ? (((this.rotations[r]?.[leftC] ?? 0) & 3) as Rotation) : nbInfo!.rot;
        if (inCur && isPlayer && this.player.dashTimer > 0 && this.player.dashDirX < -0.25 && this.isDashBreakable(leftC, r)) {
          this.dashBreakAt(leftC, r);
          continue;
        }
        if (inCur && isPlayer && t === TileType.KEY_DOOR && !this.unlockedKeyDoors.has(r * this.level.cols + leftC)) {
          if (this.unlockKeyDoorColumn(leftC, r)) continue;
        }
        // 4-Way One-Way Barrier facing RIGHT (rot === 1): pass moving RIGHT, solid wall blocking leftward entry
        if (t === TileType.ONEWAY && rot === 1 && subPrevX - hw >= (leftC + 1) * TILE_SIZE - 14) {
          ent.x = (leftC + 1) * TILE_SIZE + hw + 0.01;
          ent.vx = isPlayer ? 0 : -ent.vx * 0.3;
          break;
        }
        // Compact floor Bounce Pad (rot=0, bottom 24px): walking straight onto pad launches Nova upward cleanly
        if (inCur && t === TileType.BOUNCE && rot === 0 && ent.y + hh > r * TILE_SIZE + 38) {
          bounceLaunchY = -920;
          bounceCol = leftC;
          bounceRow = r;
        }
        if (this.isTileSolid(leftC, r, !isPlayer)) {
          // Celeste-style vertical corner nudge (10px) when grazing a ledge lip during leftward horizontal Dash
          if (isPlayer && this.player.dashTimer > 0 && Math.abs(this.player.dashDirY) < 0.25 && topR !== botR) {
            const curCol = Math.floor(ent.x / TILE_SIZE);
            const topSolid = this.isTileSolid(leftC, topR, false);
            const botSolid = this.isTileSolid(leftC, botR, false);
            if (botSolid && !topSolid && !this.isTileSolid(curCol, topR, false) && (ent.y + hh) - botR * TILE_SIZE <= 10) {
              ent.y = botR * TILE_SIZE - hh - 0.2;
              break;
            }
            if (topSolid && !botSolid && !this.isTileSolid(curCol, botR, false) && (topR + 1) * TILE_SIZE - (ent.y - hh) <= 10) {
              ent.y = (topR + 1) * TILE_SIZE + hh + 0.2;
              break;
            }
          }
          ent.x = (leftC + 1) * TILE_SIZE + hw + 0.01;
          ent.vx = isPlayer ? 0 : -ent.vx * 0.3;
          if (isPlayer) switchTouch ??= selectorAmong(leftC, leftC, topR, botR);
          // Rotated Bounce Pad facing RIGHT (rot=1) launches entity RIGHT when hit from right side
          if (inCur && t === TileType.BOUNCE && rot === 1) {
            bounceLaunchX = 780;
            bounceCol = leftC;
            bounceRow = r;
          }
          if (isPlayer && this.player.dashTimer > 0 && Math.abs(this.player.dashDirX) > 0.25 && subPrevX - hw >= (leftC + 1) * TILE_SIZE - 8) {
            this.player.dashTimer = 0;
          }
          break;
        }
      }
      // Thin Solid 18px 4-edge slab collision (X leftward)
      const thinC0 = Math.floor((ent.x - hw) / TILE_SIZE);
      const thinC1 = Math.floor((ent.x + hw) / TILE_SIZE);
      for (let r = topR; r <= botR; r++) {
        for (let c = thinC0; c <= thinC1; c++) {
          const rect = this.getThinSolidAt(c, r, isPlayer);
          if (
            rect &&
            ent.y + hh - 4 > rect.y0 &&
            ent.y - hh + 4 < rect.y1 &&
            ent.x + hw > rect.x0 &&
            ent.x - hw < rect.x1 &&
            subPrevX - hw >= rect.x1 - 16
          ) {
            ent.x = rect.x1 + hw + 0.01;
            ent.vx = isPlayer ? 0 : -ent.vx * 0.3;
          }
        }
      }
    }

    // Axis Y
    const subPrevY = ent.y;
    ent.y += ent.vy * subDt;
    const leftC = Math.floor((ent.x - hw + 4) / TILE_SIZE);
    const rightC = Math.floor((ent.x + hw - 4) / TILE_SIZE);

    if (ent.vy >= 0) {
      const botRow = Math.floor((ent.y + hh) / TILE_SIZE);
      for (let c = leftC; c <= rightC; c++) {
        const inCur = c >= 0 && c < this.level.cols && botRow >= 0 && botRow < this.level.rows;
        const nbInfo = !inCur && isPlayer ? this.getNeighborCellInfo(c, botRow) : null;
        if (!inCur && !nbInfo) continue;
        const t = inCur ? this.tiles[botRow][c] : nbInfo!.tile;
        const rot = inCur ? (((this.rotations[botRow]?.[c] ?? 0) & 3) as Rotation) : nbInfo!.rot;
        if (inCur && isPlayer && (this.player.slamming || (this.player.dashTimer > 0 && this.player.dashDirY > 0.25)) && this.isDashBreakable(c, botRow)) {
          this.dashBreakAt(c, botRow);
          continue;
        }
        if (inCur && isPlayer && t === TileType.KEY_DOOR && !this.unlockedKeyDoors.has(botRow * this.level.cols + c)) {
          if (this.unlockKeyDoorColumn(c, botRow)) continue;
        }
        if (this.isTileSolid(c, botRow, !isPlayer)) {
          // Head-nudge corner correction when jumping downward in inverted gravity
          if (isPlayer && gDir === -1 && !this.player.inZeroG && this.player.dashTimer <= 0 && ent.vy > 0 && leftC !== rightC) {
            const leftSolid = this.isTileSolid(leftC, botRow, false);
            const rightSolid = this.isTileSolid(rightC, botRow, false);
            if (leftSolid && !rightSolid && (leftC + 1) * TILE_SIZE - (ent.x - hw) <= 8) {
              ent.x = (leftC + 1) * TILE_SIZE + hw + 0.2;
              break;
            }
            if (rightSolid && !leftSolid && (ent.x + hw) - rightC * TILE_SIZE <= 8) {
              ent.x = rightC * TILE_SIZE - hw - 0.2;
              break;
            }
          }
          ent.y = botRow * TILE_SIZE - hh - 0.01;
          ent.vy = isPlayer ? 0 : -ent.vy * 0.25;
          if (isPlayer) switchTouch ??= selectorAmong(leftC, rightC, botRow, botRow);
          if (inCur && t === TileType.BOUNCE && rot === 0) {
            bounceLaunchY = isPlayer && this.player.slamming ? -1200 : -920;
            bounceCol = c;
            bounceRow = botRow;
          }
          if (gDir === 1) {
            anyGrounded = true;
            touchedFloorTile = t;
            floorCol = clamp(c, 0, this.level.cols - 1);
            floorRow = clamp(botRow, 0, this.level.rows - 1);
          }
          break;
        }
        // Compact floor Bounce Pad (rot === 0): lower 24px pad top sits at botRow * TILE_SIZE + 40
        if (t === TileType.BOUNCE && rot === 0) {
          const padTopY = botRow * TILE_SIZE + 40;
          if (ent.y + hh >= padTopY && subPrevY + hh <= padTopY + 18) {
            ent.y = padTopY - hh - 0.01;
            ent.vy = 0;
            if (inCur) {
              bounceLaunchY = isPlayer && this.player.slamming ? -1200 : -920;
              bounceCol = c;
              bounceRow = botRow;
            }
            break;
          }
        }
        // 4-Way One-Way Up, Crumble Bridge Slab, Slim Conveyor/Sticky top-deck, OR Suspension Bridge (only BRIDGE_DECK drops on Down!)
        const isTopOneWay = t === TileType.ONEWAY && rot === 0;
        const isTopBridge = t === TileType.BRIDGE_DECK && rot !== 2 && gDir === 1;
        const isTopCrumble =
          inCur &&
          t === TileType.FALL &&
          this.crumbles.find((b) => b.col === c && b.row === botRow)?.state !== 'fallen';
        const isTopSlimDeck =
          t === TileType.CONVEY_L ||
          t === TileType.CONVEY_R ||
          (t === TileType.STICKY && !this.isEmbeddedSticky(c, botRow));
        if (isTopOneWay || isTopBridge || isTopCrumble || isTopSlimDeck) {
          const canDrop = isPlayer && isTopBridge && (gDir === 1 || this.player.inZeroG);
          const wantsDrop = canDrop && (input?.down || this.player.dropThroughTimer > 0);
          if (wantsDrop) {
            if (isPlayer && input?.down) {
              this.player.dropThroughTimer = Math.max(this.player.dropThroughTimer, 0.18);
            }
          } else if (subPrevY + hh <= botRow * TILE_SIZE + 14) {
            ent.y = botRow * TILE_SIZE - hh - 0.01;
            ent.vy = 0;
            if (gDir === 1) {
              anyGrounded = true;
              touchedFloorTile = t;
              floorCol = clamp(c, 0, this.level.cols - 1);
              floorRow = clamp(botRow, 0, this.level.rows - 1);
            }
            if (inCur && t === TileType.BRIDGE_DECK) {
              this.bridgeSagMap.set(botRow * this.level.cols + c, 4.5);
            }
            break;
          }
        }
      }
      // Thin Solid 18px 4-edge slab collision (Y downward)
      const thinR0 = Math.floor((ent.y - hh) / TILE_SIZE);
      const thinR1 = Math.floor((ent.y + hh) / TILE_SIZE);
      for (let r = thinR0; r <= thinR1; r++) {
        for (let c = leftC; c <= rightC; c++) {
          const rect = this.getThinSolidAt(c, r, isPlayer);
          if (
            rect &&
            ent.x + hw - 4 > rect.x0 &&
            ent.x - hw + 4 < rect.x1 &&
            ent.y + hh > rect.y0 &&
            ent.y - hh < rect.y1 &&
            subPrevY + hh <= rect.y0 + 16
          ) {
            ent.y = rect.y0 - hh - 0.01;
            ent.vy = isPlayer ? 0 : -ent.vy * 0.25;
            if (gDir === 1) {
              anyGrounded = true;
              touchedFloorTile = TileType.THIN_SOLID;
              floorCol = clamp(c, 0, this.level.cols - 1);
              floorRow = clamp(r, 0, this.level.rows - 1);
            }
          }
        }
      }
    } else if (ent.vy < 0) {
      const topRow = Math.floor((ent.y - hh) / TILE_SIZE);
      for (let c = leftC; c <= rightC; c++) {
        const inCur = c >= 0 && c < this.level.cols && topRow >= 0 && topRow < this.level.rows;
        const nbInfo = !inCur && isPlayer ? this.getNeighborCellInfo(c, topRow) : null;
        if (!inCur && !nbInfo) continue;
        const t = inCur ? this.tiles[topRow][c] : nbInfo!.tile;
        const rot = inCur ? (((this.rotations[topRow]?.[c] ?? 0) & 3) as Rotation) : nbInfo!.rot;
        if (inCur && isPlayer && this.player.dashTimer > 0 && this.player.dashDirY < -0.25 && this.isDashBreakable(c, topRow)) {
          this.dashBreakAt(c, topRow);
          continue;
        }
        if (inCur && isPlayer && t === TileType.KEY_DOOR && !this.unlockedKeyDoors.has(topRow * this.level.cols + c)) {
          if (this.unlockKeyDoorColumn(c, topRow)) continue;
        }
        if (this.isTileSolid(c, topRow, !isPlayer)) {
          // Head-nudge corner correction when jumping upward in normal gravity
          if (isPlayer && gDir === 1 && !this.player.inZeroG && this.player.dashTimer <= 0 && leftC !== rightC) {
            const leftSolid = this.isTileSolid(leftC, topRow, false);
            const rightSolid = this.isTileSolid(rightC, topRow, false);
            if (leftSolid && !rightSolid && (leftC + 1) * TILE_SIZE - (ent.x - hw) <= 8) {
              ent.x = (leftC + 1) * TILE_SIZE + hw + 0.2;
              break;
            }
            if (rightSolid && !leftSolid && (ent.x + hw) - rightC * TILE_SIZE <= 8) {
              ent.x = rightC * TILE_SIZE - hw - 0.2;
              break;
            }
          }
          ent.y = (topRow + 1) * TILE_SIZE + hh + 0.01;
          ent.vy = isPlayer ? 0 : -ent.vy * 0.25;
          if (isPlayer) switchTouch ??= selectorAmong(leftC, rightC, topRow, topRow);
          if (t === TileType.BOUNCE && rot === 2) {
            bounceLaunchY = 920;
            bounceCol = c;
            bounceRow = topRow;
          }
          if (gDir === -1) {
            anyGrounded = true;
            touchedFloorTile = t;
            floorCol = c;
            floorRow = topRow;
          }
          break;
        }
        // 4-Way One-Way Down (no Up drop-through!), Crumble Bridge underside (20px thin deck in Gravity Flip), OR Inverted Bridge Deck
        const isBotOneWay = t === TileType.ONEWAY && rot === 2;
        const isBotBridge = t === TileType.BRIDGE_DECK && rot === 2 && gDir === -1;
        const crumbleDeckBotY = topRow * TILE_SIZE + 20;
        const isBotCrumble =
          inCur &&
          t === TileType.FALL &&
          gDir === -1 &&
          this.crumbles.find((b) => b.col === c && b.row === topRow)?.state !== 'fallen';
        if (isBotOneWay || isBotBridge) {
          const canDrop = isPlayer && isBotBridge && (gDir === -1 || this.player.inZeroG);
          const wantsDrop = canDrop && (input?.up || this.player.dropThroughTimer > 0);
          if (wantsDrop) {
            if (isPlayer && input?.up) {
              this.player.dropThroughTimer = Math.max(this.player.dropThroughTimer, 0.18);
            }
          } else if (subPrevY - hh >= (topRow + 1) * TILE_SIZE - 14) {
            ent.y = (topRow + 1) * TILE_SIZE + hh + 0.01;
            ent.vy = 0;
            if (gDir === -1) {
              anyGrounded = true;
              touchedFloorTile = t;
              floorCol = c;
              floorRow = topRow;
            }
            if (t === TileType.BRIDGE_DECK) {
              this.bridgeSagMap.set(topRow * this.level.cols + c, 4.5);
            }
            break;
          }
        } else {
          const isBotSlimDeck =
            gDir === -1 &&
            (t === TileType.CONVEY_L ||
              t === TileType.CONVEY_R ||
              (t === TileType.STICKY && !this.isEmbeddedSticky(c, topRow)));
          const thinBotY = t === TileType.STICKY ? topRow * TILE_SIZE + 16 : crumbleDeckBotY;
          if ((isBotCrumble || isBotSlimDeck) && subPrevY - hh >= thinBotY - 12 && ent.y - hh <= thinBotY) {
            ent.y = thinBotY + hh + 0.01;
            ent.vy = 0;
            anyGrounded = true;
            touchedFloorTile = t;
            floorCol = c;
            floorRow = topRow;
            break;
          }
        }
      }
      // Thin Solid 18px 4-edge slab collision (Y upward)
      const thinR0 = Math.floor((ent.y - hh) / TILE_SIZE);
      const thinR1 = Math.floor((ent.y + hh) / TILE_SIZE);
      for (let r = thinR0; r <= thinR1; r++) {
        for (let c = leftC; c <= rightC; c++) {
          const rect = this.getThinSolidAt(c, r, isPlayer);
          if (
            rect &&
            ent.x + hw - 4 > rect.x0 &&
            ent.x - hw + 4 < rect.x1 &&
            ent.y + hh > rect.y0 &&
            ent.y - hh < rect.y1 &&
            subPrevY - hh >= rect.y1 - 16
          ) {
            ent.y = rect.y1 + hh + 0.01;
            ent.vy = isPlayer ? 0 : -ent.vy * 0.25;
            if (gDir === -1) {
              anyGrounded = true;
              touchedFloorTile = TileType.THIN_SOLID;
              floorCol = clamp(c, 0, this.level.cols - 1);
              floorRow = clamp(r, 0, this.level.rows - 1);
            }
          }
        }
      }
    }
  }

  // Standing in a floor pad's cell without falling or walking into it (a conveyor set Nova down
  // there, or she stopped on it): the pad still fires. Its 24 px pad fills the cell's bottom.
  if (bounceLaunchY === 0 && bounceLaunchX === 0 && gDir === 1 && anyGrounded) {
    const r = Math.floor((ent.y + hh - 1) / TILE_SIZE);
    const c0 = Math.floor((ent.x - hw + 2) / TILE_SIZE);
    const c1 = Math.floor((ent.x + hw - 2) / TILE_SIZE);
    for (let c = c0; c <= c1 && r >= 0 && r < this.level.rows; c++) {
      if (c < 0 || c >= this.level.cols || this.tiles[r][c] !== TileType.BOUNCE) continue;
      if (((this.rotations[r]?.[c] ?? 0) & 3) !== 0 || ent.y + hh <= r * TILE_SIZE + 38) continue;
      bounceLaunchY = isPlayer && this.player.slamming ? -1200 : -920;
      bounceCol = c;
      bounceRow = r;
      break;
    }
  }

  // Selectors fire once when Nova starts touching one (landing on it, running or jumping into it).
  // While she stays against it nothing more happens: to fire it again she leaves it and comes back.
  // Only the live game move counts (cutscene moves pass no input).
  if (isPlayer && input) {
    if (switchTouch && !this.switchContact) this.triggerSwitchBlocks(switchTouch.c, switchTouch.r);
    this.switchContact = switchTouch !== null;
  }

  if (ent.grounded !== undefined) ent.grounded = anyGrounded;
  return { touchedFloorTile, floorCol, floorRow, bounceLaunchX, bounceLaunchY, bounceCol, bounceRow };
}

export function raycastSolid(this: GameSimulation, x0: number, y0: number, ang: number, maxDist = 420): { x: number; y: number; hit: boolean } {
  const step = 12;
  const dx = Math.cos(ang);
  const dy = Math.sin(ang);
  const worldW = this.level.cols * TILE_SIZE;
  const worldH = this.level.rows * TILE_SIZE;
  let lastX = x0;
  let lastY = y0;
  let tileHit = false;
  let tileHitDist = maxDist;
  for (let d = step; d <= maxDist; d += step) {
    const nx = x0 + dx * d;
    const ny = y0 + dy * d;
    if (nx < TILE_SIZE || nx > worldW - TILE_SIZE || ny < TILE_SIZE || ny > worldH - TILE_SIZE) {
      tileHit = true;
      tileHitDist = Math.hypot(lastX - x0, lastY - y0);
      break;
    }
    const c = Math.floor(nx / TILE_SIZE);
    const r = Math.floor(ny / TILE_SIZE);
    if (this.isTileSolid(c, r, false)) {
      tileHit = true;
      tileHitDist = Math.hypot(lastX - x0, lastY - y0);
      break;
    }
    lastX = nx;
    lastY = ny;
  }
  const endX = x0 + dx * maxDist;
  const endY = y0 + dy * maxDist;
  const dynT = this.checkDynamicOrThinSegmentHit(x0, y0, endX, endY, 0);
  if (dynT !== null) {
    const dynDist = dynT * maxDist;
    if (!tileHit || dynDist < tileHitDist) {
      return { x: x0 + dx * dynDist, y: y0 + dy * dynDist, hit: true };
    }
  }
  if (tileHit) return { x: lastX, y: lastY, hit: true };
  return { x: lastX, y: lastY, hit: false };
}

/** True when unobstructed air separates (x0, y0) and (x1, y1) with zero solid tiles, thin beams, hover platforms, or crates between them */
export function hasLineOfSight(this: GameSimulation, x0: number, y0: number, x1: number, y1: number): boolean {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dist = Math.hypot(dx, dy);
  if (dist <= 10) return true;
  const inv = 1 / dist;
  const dirX = dx * inv;
  const dirY = dy * inv;
  const worldW = this.level.cols * TILE_SIZE;
  const worldH = this.level.rows * TILE_SIZE;
  const step = 12;
  for (let d = step; d <= dist - 8; d += step) {
    const nx = x0 + dirX * d;
    const ny = y0 + dirY * d;
    if (nx < 0 || nx >= worldW || ny < 0 || ny >= worldH) return false;
    if (this.isTileSolid(Math.floor(nx / TILE_SIZE), Math.floor(ny / TILE_SIZE), false)) return false;
  }
  if (this.checkDynamicOrThinSegmentHit(x0, y0, x1, y1, 0) !== null) return false;
  return true;
}

export function isCircleFree(this: GameSimulation, x: number, y: number, margin: number): boolean {
  const worldW = this.level.cols * TILE_SIZE;
  const worldH = this.level.rows * TILE_SIZE;
  if (
    x - margin < TILE_SIZE ||
    x + margin > worldW - TILE_SIZE ||
    y - margin < TILE_SIZE ||
    y + margin > worldH - TILE_SIZE
  ) {
    return false;
  }
  const c0 = Math.floor((x - margin) / TILE_SIZE);
  const c1 = Math.floor((x + margin) / TILE_SIZE);
  const r0 = Math.floor((y - margin) / TILE_SIZE);
  const r1 = Math.floor((y + margin) / TILE_SIZE);
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      if (this.isTileSolid(c, r, false)) return false;
      const rect = this.getThinSolidAt(c, r, false);
      if (rect && x + margin > rect.x0 && x - margin < rect.x1 && y + margin > rect.y0 && y - margin < rect.y1) {
        return false;
      }
    }
  }
  return true;
}

export function movePosSlide(this: GameSimulation, pos: { x: number; y: number }, targetX: number, targetY: number, margin = 16): boolean {
  let moved = false;
  if (this.isCircleFree(targetX, pos.y, margin)) {
    pos.x = targetX;
    moved = true;
  }
  if (this.isCircleFree(pos.x, targetY, margin)) {
    pos.y = targetY;
    moved = true;
  }
  return moved;
}

export function distPointToSegment(this: GameSimulation, px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  if (len2 <= 0.0001) return Math.hypot(px - x1, py - y1);
  const t = clamp(((px - x1) * dx + (py - y1) * dy) / len2, 0, 1);
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

export function segmentsIntersect(this: GameSimulation, 
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  dx: number,
  dy: number
): boolean {
  const ccw = (p1x: number, p1y: number, p2x: number, p2y: number, p3x: number, p3y: number) =>
    (p3y - p1y) * (p2x - p1x) > (p2y - p1y) * (p3x - p1x);
  return (
    ccw(ax, ay, cx, cy, dx, dy) !== ccw(bx, by, cx, cy, dx, dy) &&
    ccw(ax, ay, bx, by, cx, cy) !== ccw(ax, ay, bx, by, dx, dy)
  );
}

export function angleDiff(this: GameSimulation, a: number, b: number): number {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function moveTowards2D(this: GameSimulation, 
  x: number,
  y: number,
  tx: number,
  ty: number,
  rate: number,
  maxSpeed: number,
  dt: number
): [number, number] {
  let dx = (tx - x) * Math.min(1, dt * rate);
  let dy = (ty - y) * Math.min(1, dt * rate);
  const len = Math.hypot(dx, dy);
  const maxStep = maxSpeed * dt;
  if (len > maxStep && len > 0.0001) {
    dx = (dx / len) * maxStep;
    dy = (dy / len) * maxStep;
  }
  return [x + dx, y + dy];
}
