// AI and behaviour of the "sentinel" enemy.
// Returns true when the shared steps (conveyor push, contact damage) must be skipped.

import { TILE_SIZE, TileType } from '../../types';
import type { GameSimulation, EnemyEntity } from '../../simulation';

export function updateSentinel(this: GameSimulation, e: EnemyEntity, dt: number, isAlerted: boolean): boolean {
  // Unit S-04: Hovering magnetic glider — sprints straight to Alarm-announced position!
  const baseSpd = Math.abs(e.vx) || 85;
  if (isAlerted && Math.abs(e.alertTargetX - e.x) > 18) {
    const wantDir = e.alertTargetX >= e.x ? 1 : -1;
    e.vx = wantDir * baseSpd;
    e.facing = wantDir;
  }
  const moveMul = isAlerted ? 1.85 : 1;
  const nextX = e.x + e.vx * moveMul * dt;
  const aheadCol = Math.floor((nextX + Math.sign(e.vx) * 22) / TILE_SIZE);
  const curRow = Math.floor(e.y / TILE_SIZE);
  const aheadTile = this.tiles[curRow]?.[aheadCol] ?? TileType.SOLID;
  const hazardAhead =
    aheadTile === TileType.SPIKE ||
    aheadTile === TileType.PLASMA ||
    aheadTile === TileType.WATER ||
    aheadTile === TileType.LASER_GATE;
  const floorBelow = this.isTileSolid(aheadCol, curRow + 1, true);
  const wallAhead = this.isTileSolid(aheadCol, curRow, false);
  if (wallAhead || hazardAhead || !floorBelow) {
    if (!isAlerted) {
      e.vx *= -1;
      e.facing = e.vx > 0 ? 1 : -1;
    }
  } else {
    e.x = nextX;
  }
  return false;
}
