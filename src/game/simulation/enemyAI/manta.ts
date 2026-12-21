// AI and behaviour of the "manta" enemy.
// Returns true when the shared steps (conveyor push, contact damage) must be skipped.

import { TILE_SIZE } from '../../types';
import type { GameSimulation, EnemyEntity } from '../../simulation';
import { clamp } from '../helpers';

export function updateManta(this: GameSimulation, e: EnemyEntity, dt: number, _isAlerted: boolean): boolean {
  const p = this.nearestLivingPlayer(e.x, e.y);
  // Unit H-12: Basin Hunter — Swim -> Lock (dashed parabola) -> Breach -> Cooling (open cyan core!)
  const dx = p.x - e.x;
  const dy = p.y - e.y;
  const frozenWater = this.isFrozenAt(e.x, e.y);

  if (e.state === 'swim') {
    e.wingSpread += (0 - e.wingSpread) * Math.min(1, dt * 8);
    e.breachTarget = null;
    e.timer = Math.max(0, e.timer - dt);
    if (!frozenWater) {
      e.x += e.vx * dt;
      if (e.x <= e.homeMinX) {
        e.x = e.homeMinX;
        e.vx = Math.abs(e.vx) || 105;
      } else if (e.x >= e.homeMaxX) {
        e.x = e.homeMaxX;
        e.vx = -(Math.abs(e.vx) || 105);
      }
      e.facing = e.vx >= 0 ? 1 : -1;
      e.y = e.baseY + Math.sin(this.worldTime * 3.4) * 5;
      if (e.timer <= 0 && Math.abs(dx) < 240 && dy < 45 && dy > -260 && this.hasLineOfSight(e.x, e.waterSurfaceY - 20, p.x, p.y)) {
        e.state = 'lock';
        e.timer = 0.55;
        const targetX = clamp(p.x, e.homeMinX - 80, e.homeMaxX + 80);
        const targetY = Math.min(e.waterSurfaceY - 90, p.y - 24);
        e.breachTarget = { startX: e.x, startY: e.y, x: targetX, y: targetY };
        e.facing = targetX >= e.x ? 1 : -1;
        this.audio?.blinkerPing();
      }
    }
  } else if (e.state === 'lock') {
    e.wingSpread += (-4 - e.wingSpread) * Math.min(1, dt * 10);
    e.y = e.baseY + 8;
    e.timer -= dt;
    if (e.timer <= 0) {
      e.state = 'breach';
      const tx = e.breachTarget ? e.breachTarget.x : p.x;
      e.vx = clamp((tx - e.x) * 1.45, -240, 240);
      e.vy = -590;
      e.facing = e.vx >= 0 ? 1 : -1;
      this.spawnParticles(e.x, e.waterSurfaceY, 14, '#7ff0ff', 190, 0.42, 3.4, 260);
      this.addShockwave(e.x, e.waterSurfaceY, 72, '#38f9d7', 340);
      if (Math.abs(dx) < 620) this.audio?.mantaBreach();
    }
  } else if (e.state === 'breach') {
    e.wingSpread += (2 - e.wingSpread) * Math.min(1, dt * 8);
    e.breachTarget = null;
    e.vy = clamp(e.vy + 1180 * dt, -680, 680);
    const nextX = e.x + e.vx * dt;
    const wallC = Math.floor((nextX + Math.sign(e.vx) * 20) / TILE_SIZE);
    const curR = Math.floor(e.y / TILE_SIZE);
    if (!this.isTileSolid(wallC, curR, false)) e.x = nextX;
    else e.vx *= -0.4;
    e.y += e.vy * dt;
    if (e.vy > 0 && e.y >= e.baseY) {
      e.y = e.baseY;
      e.vx = 0;
      e.vy = 0;
      e.state = 'cooling';
      e.timer = 1.3;
      this.spawnParticles(e.x, e.waterSurfaceY, 12, '#38f9d7', 160, 0.36, 3.2, 220);
    }
  } else if (e.state === 'cooling') {
    e.wingSpread += (11 - e.wingSpread) * Math.min(1, dt * 10);
    // Buoyant cooling posture right at the water meniscus so players can Dash-strike cleanly above water
    e.y = e.waterSurfaceY - 14 + Math.sin(this.worldTime * 4) * 2.5;
    e.timer -= dt;
    if (e.timer <= 0) {
      e.state = 'swim';
      e.vx = e.facing * 105;
      e.timer = 1.25;
    }
  }

  // Update 10-point trailing fluid ribbon spine
  if (e.spine.length === 10) {
    e.spine[0].x = e.x;
    e.spine[0].y = e.y;
    const segLen = 5.2;
    for (let i = 1; i < 10; i++) {
      const prev = e.spine[i - 1];
      const curr = e.spine[i];
      const sdx = curr.x - prev.x;
      const sdy = curr.y - prev.y;
      const d = Math.hypot(sdx, sdy) || 0.001;
      curr.x = prev.x + (sdx / d) * segLen;
      curr.y = prev.y + (sdy / d) * segLen + (e.state === 'swim' ? Math.sin(this.worldTime * 9 - i * 0.65) * 0.45 : 0);
    }
  }
  return false;
}
