// AI and behaviour of the "shield" enemy.
// Returns true when the shared steps (conveyor push, contact damage) must be skipped.

import { TILE_SIZE, TileType } from '../../types';
import type { GameSimulation, EnemyEntity } from '../../simulation';

export function updateShield(this: GameSimulation, e: EnemyEntity, dt: number, isAlerted: boolean): boolean {
  const p = this.nearestLivingPlayer(e.x, e.y);
  // Unit SH-05: Heavy Obsidian Monolith — pursues detected player steadily, damages AND shoves on impact!
  const tgtX = isAlerted ? e.alertTargetX : p.x;
  const tgtY = isAlerted ? e.alertTargetY : p.y;
  const dx = tgtX - e.x;
  const dy = tgtY - e.y;
  const dist = Math.hypot(dx, dy);
  const curRow = Math.floor(e.y / TILE_SIZE);

  if (isAlerted || (dist < 480 && this.hasLineOfSight(e.x, e.y, p.x, p.y))) {
    e.state = 'guard';
    e.aegisPower = Math.min(1, e.aegisPower + dt * 4);
    const desiredDir: 1 | -1 = dx >= 0 ? 1 : -1;
    if (desiredDir !== e.facing) {
      // Player flanked behind SH-05: 0.58s turn delay preserves rear-core Dash punish window!
      e.turnDelayTimer += dt * (isAlerted ? 1.35 : 1);
      if (e.turnDelayTimer >= 0.58) {
        e.facing = desiredDir;
        e.turnDelayTimer = 0;
      }
    } else {
      e.turnDelayTimer = 0;
      // March actively toward target to close distance and bash Nova back!
      if (Math.abs(dx) > 10) {
        const marchSpd = isAlerted ? 125 : 96;
        const stepX = e.x + e.facing * Math.min(Math.abs(dx), marchSpd * dt);
        const aheadCol = Math.floor((stepX + e.facing * 24) / TILE_SIZE);
        const aheadTile = this.tiles[curRow]?.[aheadCol] ?? TileType.SOLID;
        const hazardAhead =
          aheadTile === TileType.SPIKE ||
          aheadTile === TileType.PLASMA ||
          aheadTile === TileType.WATER ||
          aheadTile === TileType.LASER_GATE;
        if (!this.isTileSolid(aheadCol, curRow, false) && !hazardAhead && this.isTileSolid(aheadCol, curRow + 1, true)) {
          e.x = stepX;
        }
      }
    }
  } else {
    // Calm slow hover patrol
    e.state = 'active';
    e.turnDelayTimer = 0;
    e.aegisPower = Math.max(0.7, e.aegisPower - dt * 1.2);
    const spd = Math.abs(e.vx) || 44;
    const nextX = e.x + e.facing * spd * dt;
    const aheadCol = Math.floor((nextX + e.facing * 24) / TILE_SIZE);
    const aheadTile = this.tiles[curRow]?.[aheadCol] ?? TileType.SOLID;
    const hazardAhead =
      aheadTile === TileType.SPIKE ||
      aheadTile === TileType.PLASMA ||
      aheadTile === TileType.WATER ||
      aheadTile === TileType.LASER_GATE;
    const floorBelow = this.isTileSolid(aheadCol, curRow + 1, true);
    const wallAhead = this.isTileSolid(aheadCol, curRow, false);
    if (wallAhead || hazardAhead || !floorBelow) {
      e.facing = e.facing === 1 ? -1 : 1;
    } else {
      e.x = nextX;
    }
  }
  return false;
}
