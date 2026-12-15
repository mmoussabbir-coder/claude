// Carryable electric tubes: grab, place, rotate, ghost preview, mouse drag.
// Methods of GameSimulation, attached to its prototype in ../simulation.ts.

import { Rotation, TILE_SIZE, TileType, WireType, ZONES } from '../types';
import { getCellPortMask, isCarryableWire, isConductiveCell, isElectricTube, PORT_D, PORT_L, PORT_R, PORT_U } from '../wiring';
import type { GameSimulation, InputState, TubeGhostState } from '../simulation';
import { clamp } from './helpers';

export function rotatePlacedTubeAt(this: GameSimulation, col: number, row: number): boolean {
  if (col <= 0 || col >= this.level.cols - 1 || row <= 0 || row >= this.level.rows - 1) return false;
  if (!isElectricTube(this.wires[row][col])) return false;
  const theme = ZONES[this.level.zone];
  const idx = row * this.level.cols + col;
  const prevPow = this.powered[idx] === 1;
  const curRot = (this.rotations[row]?.[col] ?? 0) & 3;
  const curVis = this.tubeRotateAnimMap.get(idx) ?? curRot * Math.PI * 0.5;
  this.tubeRotateAnimMap.set(idx, curVis - Math.PI * 0.5);
  this.rotations[row][col] = (curRot + 1) & 3;
  this.recomputeWiring();
  const nowPow = this.powered[idx] === 1;
  this.audio?.tubeRotate();
  if (nowPow && !prevPow) this.audio?.powerUp();

  const sx = (col + 0.5) * TILE_SIZE;
  const sy = (row + 0.5) * TILE_SIZE;
  this.addShockwave(sx, sy, 92, nowPow ? theme.accent : '#57d2ff', 360);
  this.spawnParticles(sx, sy, 14, nowPow ? theme.accent : '#57d2ff', 150, 0.36, 3.2, 20);
  this.showToast(
    nowPow && !prevPow
      ? 'Tube électrique aligné — Circuit alimenté !'
      : `Tube électrique pivoté à ${((curRot + 1) & 3) * 90}°`
  );
  return true;
}

/* =========================================================================
   MAGNETIC CONDUIT CARRY & SNAP (EFFORTLESS ELECTRIC TUBE RELOCATION)
   Supports both [G] Pick Up / Snap-Place (+ [C] Rotate) AND Direct Mouse Drag!
   ========================================================================= */
export function canPlaceTubeAt(this: GameSimulation, col: number, row: number): boolean {
  if (col <= 0 || col >= this.level.cols - 1 || row <= 0 || row >= this.level.rows - 1) return false;
  if (this.wires[row][col] !== WireType.NONE) return false;
  const t = this.tiles[row][col];
  return t === TileType.AIR || t === TileType.ANTIGRAV || t === TileType.ONEWAY || t === TileType.WATER;
}

export function getTubePortMaskFor(this: GameSimulation, wt: WireType, rot: Rotation): number {
  if (wt === WireType.CAPACITOR) return PORT_U | PORT_R | PORT_D | PORT_L;
  if (wt === WireType.TUBE_STRAIGHT) return rot % 2 === 0 ? PORT_L | PORT_R : PORT_U | PORT_D;
  if (wt === WireType.TUBE_ELBOW) {
    if (rot === 0) return PORT_U | PORT_R;
    if (rot === 1) return PORT_R | PORT_D;
    if (rot === 2) return PORT_D | PORT_L;
    return PORT_L | PORT_U;
  }
  if (wt === WireType.TUBE_TEE) {
    if (rot === 0) return PORT_L | PORT_U | PORT_R;
    if (rot === 1) return PORT_U | PORT_R | PORT_D;
    if (rot === 2) return PORT_R | PORT_D | PORT_L;
    return PORT_D | PORT_L | PORT_U;
  }
  return 0;
}

export function evaluateTubeGhost(this: GameSimulation, col: number, row: number, wt: WireType, rot: Rotation): TubeGhostState {
  const valid = this.canPlaceTubeAt(col, row);
  let alignedMask = 0;
  let wouldEnergize = false;
  const capCharge = wt === WireType.CAPACITOR ? (this.player.carriedTube?.charge ?? 0) : 0;
  if (valid) {
    const myMask = this.getTubePortMaskFor(wt, rot);
    const dirs: Array<[number, number, number, number]> = [
      [0, -1, PORT_U, PORT_D],
      [1, 0, PORT_R, PORT_L],
      [0, 1, PORT_D, PORT_U],
      [-1, 0, PORT_L, PORT_R],
    ];
    for (const [dx, dy, outBit, inBit] of dirs) {
      if ((myMask & outBit) === 0) continue;
      const nc = col + dx;
      const nr = row + dy;
      if (nc < 0 || nc >= this.level.cols || nr < 0 || nr >= this.level.rows) continue;
      const nbMask = getCellPortMask(this.tiles, this.wires, this.rotations, nc, nr);
      if ((nbMask & inBit) !== 0) {
        alignedMask |= outBit;
        if (this.powered[nr * this.level.cols + nc] === 1) {
          wouldEnergize = true;
        } else if (capCharge > 0.01 && isConductiveCell(this.tiles, this.wires, nc, nr)) {
          wouldEnergize = true;
        }
      }
    }
  }
  return { col, row, valid, alignedMask, wouldEnergize };
}

export function countBits4(this: GameSimulation, mask: number): number {
  return ((mask & 1) ? 1 : 0) + ((mask & 2) ? 1 : 0) + ((mask & 4) ? 1 : 0) + ((mask & 8) ? 1 : 0);
}

export function updateTubeGhost(this: GameSimulation, input: InputState): void {
  const p = this.player;
  if (!p.carriedTube) {
    p.tubeGhost = null;
    return;
  }
  const actor = this.getActiveActor();
  const { wireType, rotation } = p.carriedTube;
  if (p.mouseDragCell) {
    const { col, row } = p.mouseDragCell;
    const dist = Math.hypot((col + 0.5) * TILE_SIZE - actor.x, (row + 0.5) * TILE_SIZE - actor.y);
    const g = this.evaluateTubeGhost(col, row, wireType, rotation);
    if (dist > 340) g.valid = false;
    p.tubeGhost = g;
    return;
  }

  const pCol = clamp(Math.floor(actor.x / TILE_SIZE), 1, this.level.cols - 2);
  const pRow = clamp(Math.floor(actor.y / TILE_SIZE), 1, this.level.rows - 2);
  const yBias = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const candidates: Array<[number, number]> = [
    [pCol + actor.facing, pRow + yBias],
    [pCol + actor.facing, pRow],
    [pCol, pRow + yBias],
    [pCol, pRow],
    [pCol + actor.facing * 2, pRow],
    [pCol - actor.facing, pRow],
  ];

  // Pick best valid cell — strongly prefers sockets that magnetically align with adjacent conduits/sources/gates!
  let best: TubeGhostState | null = null;
  let bestScore = -1e9;
  const seen = new Set<number>();
  for (let i = 0; i < candidates.length; i++) {
    const c = clamp(candidates[i][0], 1, this.level.cols - 2);
    const r = clamp(candidates[i][1], 1, this.level.rows - 2);
    const key = r * this.level.cols + c;
    if (seen.has(key)) continue;
    seen.add(key);
    const g = this.evaluateTubeGhost(c, r, wireType, rotation);
    if (!g.valid) continue;
    const ports = this.countBits4(g.alignedMask);
    const score = ports * 40 + (g.wouldEnergize ? 25 : 0) - i * 8;
    if (score > bestScore) {
      bestScore = score;
      best = g;
    }
  }
  if (best) {
    p.tubeGhost = best;
  } else {
    const fc = clamp(pCol + actor.facing, 1, this.level.cols - 2);
    const fr = clamp(pRow + yBias, 1, this.level.rows - 2);
    p.tubeGhost = this.evaluateTubeGhost(fc, fr, wireType, rotation);
  }
}

export function refreshCapacitorCells(this: GameSimulation): void {
  this.capacitorCells = [];
  for (let r = 0; r < this.level.rows; r++) {
    for (let c = 0; c < this.level.cols; c++) {
      if (this.wires[r][c] === WireType.CAPACITOR) {
        this.capacitorCells.push({ col: c, row: r, idx: r * this.level.cols + c });
      }
    }
  }
}

export function placeCarriedTubeInto(this: GameSimulation, col: number, row: number): boolean {
  const p = this.player;
  if (!p.carriedTube) return false;
  if (!this.canPlaceTubeAt(col, row)) return false;

  const theme = ZONES[this.level.zone];
  const { wireType, rotation, charge } = p.carriedTube;
  this.wires[row][col] = wireType;
  this.rotations[row][col] = wireType === WireType.CAPACITOR ? 0 : rotation;
  const placedIdx = row * this.level.cols + col;
  if (wireType === WireType.CAPACITOR) {
    if ((charge ?? 0) > 0) this.capacitorCharges.set(placedIdx, charge ?? 0);
    else this.capacitorCharges.delete(placedIdx);
    this.refreshCapacitorCells();
  }
  p.carriedTube = null;
  p.tubeGhost = null;
  p.mouseDragCell = null;

  this.recomputeWiring();
  const isPow = this.powered[placedIdx] === 1;
  this.audio?.tubeSnap();
  if (isPow) this.audio?.powerUp();

  const sx = (col + 0.5) * TILE_SIZE;
  const sy = (row + 0.5) * TILE_SIZE;
  this.addShockwave(sx, sy, 108, isPow ? theme.accent : '#57d2ff', 420);
  this.spawnParticles(sx, sy, 18, isPow ? theme.accent : '#57d2ff', 175, 0.4, 3.4, 20);
  if (wireType === WireType.CAPACITOR) {
    this.showToast(
      isPow
        ? 'Condensateur branché — Circuit alimenté !'
        : 'Condensateur posé — charge conservée'
    );
  } else {
    this.showToast(
      isPow
        ? 'Tube fixé — Circuit alimenté !'
        : 'Tube électrique clipsé dans la prise'
    );
  }
  return true;
}

export function returnCarriedTubeToOrigin(this: GameSimulation): void {
  const ct = this.player.carriedTube;
  if (!ct) return;
  if (this.canPlaceTubeAt(ct.originCol, ct.originRow)) {
    this.wires[ct.originRow][ct.originCol] = ct.wireType;
    this.rotations[ct.originRow][ct.originCol] = ct.wireType === WireType.CAPACITOR ? 0 : ct.originRot;
    if (ct.wireType === WireType.CAPACITOR) {
      const originIdx = ct.originRow * this.level.cols + ct.originCol;
      if ((ct.charge ?? 0) > 0) this.capacitorCharges.set(originIdx, ct.charge ?? 0);
      this.refreshCapacitorCells();
    }
  }
  this.player.carriedTube = null;
  this.player.tubeGhost = null;
  this.player.mouseDragCell = null;
  this.recomputeWiring();
}

/** Keyboard [G]: Pick up nearest Electric Tube or Capacitor OR snap-place currently carried item */
export function triggerGrabOrPlaceTube(this: GameSimulation): boolean {
  if (this.outcome !== 'none') return false;
  const p = this.player;
  const actor = this.getActiveActor();
  if (actor.enemy && !this.canEnemyCarryTube(actor.enemy.kind)) {
    this.showToast('Cette unité ne peut pas transporter de composant électrique');
    return false;
  }

  if (p.carriedTube) {
    if (!p.tubeGhost) {
      this.updateTubeGhost({ left: false, right: false, up: false, down: false, jumpHeld: false });
    }
    if (p.tubeGhost && p.tubeGhost.valid) {
      return this.placeCarriedTubeInto(p.tubeGhost.col, p.tubeGhost.row);
    }
    this.showToast('Aucune prise libre ici — visez une case vide [G]');
    return false;
  }

  // Find nearest Electric Tube or Capacitor within comfortable 102px reach around active actor
  let targetIdx = p.nearTubeIdx;
  if (targetIdx === null) {
    let bestDist = 102;
    for (let r = 1; r < this.level.rows - 1; r++) {
      for (let c = 1; c < this.level.cols - 1; c++) {
        if (!isCarryableWire(this.wires[r][c])) continue;
        const d = Math.hypot(actor.x - (c + 0.5) * TILE_SIZE, actor.y - (r + 0.5) * TILE_SIZE);
        if (d < bestDist) {
          bestDist = d;
          targetIdx = r * this.level.cols + c;
        }
      }
    }
  }
  if (targetIdx === null) return false;

  const col = targetIdx % this.level.cols;
  const row = (targetIdx - col) / this.level.cols;
  const wt = this.wires[row][col] as WireType;
  const rot = ((this.rotations[row]?.[col] ?? 0) & 3) as Rotation;
  const storedCharge = wt === WireType.CAPACITOR ? (this.capacitorCharges.get(targetIdx) ?? 0) : undefined;
  this.wires[row][col] = WireType.NONE;
  this.rotations[row][col] = 0;
  if (wt === WireType.CAPACITOR) {
    this.capacitorCharges.delete(targetIdx);
    this.refreshCapacitorCells();
  }

  p.carriedTube = {
    wireType: wt,
    rotation: rot,
    originCol: col,
    originRow: row,
    originRot: rot,
    viaMouse: false,
    ...(storedCharge !== undefined ? { charge: storedCharge } : {}),
  };
  p.nearTubeIdx = null;
  this.recomputeWiring();
  this.updateTubeGhost({ left: false, right: false, up: false, down: false, jumpHeld: false });
  this.audio?.tubeGrab();
  const sx = (col + 0.5) * TILE_SIZE;
  const sy = (row + 0.5) * TILE_SIZE;
  this.addShockwave(sx, sy, 82, '#57d2ff', 340);
  this.spawnParticles(sx, sy, 14, '#57d2ff', 150, 0.34, 3.0, 0);
  this.showToast(
    wt === WireType.CAPACITOR
      ? `Condensateur saisi (${Math.round((storedCharge ?? 0) * 100)}%) — [G] Fixer`
      : 'Tube électrique magnétisé — [C] Pivoter · [G] Fixer'
  );
  return true;
}

/** Converts canvas viewport CSS coords into world tile (col, row) */
export function screenToCell(this: GameSimulation, viewX: number, viewY: number): { col: number; row: number } {
  return {
    col: Math.floor((viewX + this.camera.x) / TILE_SIZE),
    row: Math.floor((viewY + this.camera.y) / TILE_SIZE),
  };
}

/** Direct Mouse Drag: grab an Electric Tube or Capacitor within magnetic reach (4.8 tiles) around active actor */
export function startMouseTubeDrag(this: GameSimulation, col: number, row: number): boolean {
  if (this.outcome !== 'none' || this.player.carriedTube) return false;
  const actor = this.getActiveActor();
  if (actor.enemy && !this.canEnemyCarryTube(actor.enemy.kind)) {
    this.showToast('Cette unité ne peut pas transporter de composant électrique');
    return false;
  }
  if (col <= 0 || col >= this.level.cols - 1 || row <= 0 || row >= this.level.rows - 1) return false;
  const wt = this.wires[row][col] as WireType;
  if (!isCarryableWire(wt)) return false;
  const sx = (col + 0.5) * TILE_SIZE;
  const sy = (row + 0.5) * TILE_SIZE;
  if (Math.hypot(actor.x - sx, actor.y - sy) > 315) {
    this.showToast('Approchez-vous pour déplacer ce composant électrique');
    return false;
  }

  const idx = row * this.level.cols + col;
  const rot = ((this.rotations[row]?.[col] ?? 0) & 3) as Rotation;
  const storedCharge = wt === WireType.CAPACITOR ? (this.capacitorCharges.get(idx) ?? 0) : undefined;
  this.wires[row][col] = WireType.NONE;
  this.rotations[row][col] = 0;
  if (wt === WireType.CAPACITOR) {
    this.capacitorCharges.delete(idx);
    this.refreshCapacitorCells();
  }
  this.player.carriedTube = {
    wireType: wt,
    rotation: rot,
    originCol: col,
    originRow: row,
    originRot: rot,
    viaMouse: true,
    ...(storedCharge !== undefined ? { charge: storedCharge } : {}),
  };
  this.player.mouseDragCell = { col, row };
  this.recomputeWiring();
  this.player.tubeGhost = this.evaluateTubeGhost(col, row, wt, rot);
  this.audio?.tubeGrab();
  this.spawnParticles(sx, sy, 12, '#57d2ff', 140, 0.3, 2.8, 0);
  return true;
}

export function updateMouseTubeDrag(this: GameSimulation, col: number, row: number): void {
  if (!this.player.carriedTube || !this.player.carriedTube.viaMouse) return;
  const actor = this.getActiveActor();
  const c = clamp(col, 1, this.level.cols - 2);
  const r = clamp(row, 1, this.level.rows - 2);
  this.player.mouseDragCell = { col: c, row: r };
  const dist = Math.hypot((c + 0.5) * TILE_SIZE - actor.x, (r + 0.5) * TILE_SIZE - actor.y);
  const g = this.evaluateTubeGhost(c, r, this.player.carriedTube.wireType, this.player.carriedTube.rotation);
  if (dist > 340) g.valid = false;
  this.player.tubeGhost = g;
}

export function endMouseTubeDrag(this: GameSimulation, col: number, row: number): boolean {
  if (!this.player.carriedTube || !this.player.carriedTube.viaMouse) return false;
  const actor = this.getActiveActor();
  const c = clamp(col, 1, this.level.cols - 2);
  const r = clamp(row, 1, this.level.rows - 2);
  const dist = Math.hypot((c + 0.5) * TILE_SIZE - actor.x, (r + 0.5) * TILE_SIZE - actor.y);
  if (dist <= 340 && this.canPlaceTubeAt(c, r)) {
    return this.placeCarriedTubeInto(c, r);
  }
  this.returnCarriedTubeToOrigin();
  this.showToast('Conduit replacé dans son socket d’origine');
  return false;
}

/** Right-Click convenience: rotates carried tube OR any reachable placed tube under cursor around active actor */
export function rotateTubeAtWorldCell(this: GameSimulation, col: number, row: number): boolean {
  if (this.outcome !== 'none') return false;
  if (this.player.carriedTube) {
    this.triggerInteract();
    return true;
  }
  const actor = this.getActiveActor();
  if (actor.enemy && !this.canEnemyCarryTube(actor.enemy.kind)) return false;
  if (col <= 0 || col >= this.level.cols - 1 || row <= 0 || row >= this.level.rows - 1) return false;
  if (!isElectricTube(this.wires[row][col])) return false;
  const sx = (col + 0.5) * TILE_SIZE;
  const sy = (row + 0.5) * TILE_SIZE;
  if (Math.hypot(actor.x - sx, actor.y - sy) > 315) return false;
  return this.rotatePlacedTubeAt(col, row);
}
