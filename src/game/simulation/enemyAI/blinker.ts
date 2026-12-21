// AI and behaviour of the "blinker" enemy.
// Returns true when the shared steps (conveyor push, contact damage) must be skipped.

import { TILE_SIZE } from '../../types';
import type { GameSimulation, EnemyEntity } from '../../simulation';
import { clamp } from '../helpers';

export function updateBlinker(this: GameSimulation, e: EnemyEntity, dt: number, isAlerted: boolean): boolean {
  const p = this.nearestLivingPlayer(e.x, e.y);
  // Unit B-07: Split-shell phase warper — warps toward Alarm-announced position when alerted!
  e.timer -= dt * (isAlerted ? 1.4 : 1);
  const curA = e.anchors[e.anchorIdx];
  if (e.state === 'active') {
    if (!isAlerted) {
      e.x = curA.x + Math.cos(this.worldTime * 2.2 + e.anchorIdx) * 10;
      e.y = curA.y + Math.sin(this.worldTime * 3.1 + e.anchorIdx) * 8;
    }
    if (e.timer <= 0 && (e.anchors.length > 1 || isAlerted)) {
      e.state = 'telegraph';
      e.timer = isAlerted ? 0.72 : 1.05;
      e.nextAnchorIdx = (e.anchorIdx + 1) % e.anchors.length;
      if (Math.abs(e.x - p.x) < 680) this.audio?.blinkerPing();
    }
  } else {
    e.x += (Math.random() - 0.5) * 3;
    e.y += (Math.random() - 0.5) * 3;
    if (e.timer <= 0) {
      this.spawnParticles(e.x, e.y, 12, '#e879f9', 160, 0.34, 3.2, 0);
      this.addShockwave(e.x, e.y, 60, '#e879f9', 320);
      if (isAlerted) {
        const warpX = clamp(e.alertTargetX + (e.x < e.alertTargetX ? -78 : 78), TILE_SIZE * 1.5, (this.level.cols - 1.5) * TILE_SIZE);
        const warpY = clamp(e.alertTargetY - 36, TILE_SIZE * 1.5, (this.level.rows - 2.2) * TILE_SIZE);
        if (this.isCircleFree(warpX, warpY, 14)) {
          e.x = warpX;
          e.y = warpY;
        } else {
          e.anchorIdx = e.nextAnchorIdx;
          e.x = e.anchors[e.anchorIdx].x;
          e.y = e.anchors[e.anchorIdx].y;
        }
      } else {
        e.anchorIdx = e.nextAnchorIdx;
        e.x = e.anchors[e.anchorIdx].x;
        e.y = e.anchors[e.anchorIdx].y;
      }
      e.state = 'active';
      e.timer = isAlerted ? 1.45 : 2.0;
      e.vulnTimer = 0.7; // Cyan post-blink stabilization window!
      this.spawnParticles(e.x, e.y, 14, '#4ef2d2', 180, 0.36, 3.5, 0);
      this.addShockwave(e.x, e.y, 72, '#4ef2d2', 360);
      if (Math.abs(e.x - p.x) < 680) this.audio?.blinkerWarp();
    }
  }
  return false;
}
