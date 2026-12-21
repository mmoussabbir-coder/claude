// AI and behaviour of the "drone" enemy.
// Returns true when the shared steps (conveyor push, contact damage) must be skipped.

import { TILE_SIZE } from '../../types';
import type { GameSimulation, EnemyEntity } from '../../simulation';
import { clamp } from '../helpers';

export function updateDrone(this: GameSimulation, e: EnemyEntity, dt: number, isAlerted: boolean): boolean {
  const p = this.nearestLivingPlayer(e.x, e.y);
  // Unit D-02: Orbital probe — flies directly to Alarm-announced coordinates when alerted!
  e.timer += dt * (isAlerted ? 1.35 : 1);
  if (isAlerted) {
    const wantX = e.alertTargetX;
    const wantY = Math.max(TILE_SIZE * 1.6, e.alertTargetY - 82);
    const toX = wantX - e.x;
    const toY = wantY - e.y;
    const toDist = Math.hypot(toX, toY);
    if (toDist > 26) {
      const stepSpd = 205;
      const nx = e.x + (toX / toDist) * Math.min(toDist, stepSpd * dt);
      const ny = e.y + (toY / toDist) * Math.min(toDist, stepSpd * dt);
      this.movePosSlide(e, nx, ny, 15);
    }
    e.facing = p.x >= e.x ? 1 : -1;
  } else {
    const wantX = e.baseX + Math.sin(e.timer * 1.45) * 105;
    const wantY = e.baseY + Math.sin(e.timer * 2.9) * 26;
    const [dxR, dyR] = this.moveTowards2D(e.x, e.y, wantX, wantY, 4.2, 185, dt);
    this.movePosSlide(e, dxR, dyR, 15);
    e.facing = Math.cos(e.timer * 1.45) >= 0 ? 1 : -1;
  }
  e.fireCooldown = Math.max(0, e.fireCooldown - dt);

  const dx = p.x - e.x;
  const dy = p.y - e.y;
  const inCone =
    (isAlerted ? Math.hypot(dx, dy) < 520 : dy > 16 && dy < 280 && Math.abs(dx) < 165) &&
    this.hasLineOfSight(e.x, e.y, p.x, p.y);
  if (inCone && e.fireCooldown <= 0) {
    e.fireCooldown = isAlerted ? 1.35 : 2.35;
    const ang = Math.atan2(dy, dx);
    e.aimAngle = ang;
    this.projectiles.push({
      x: e.x + Math.cos(ang) * 18,
      y: e.y + Math.sin(ang) * 18,
      vx: Math.cos(ang) * (isAlerted ? 345 : 285),
      vy: Math.sin(ang) * (isAlerted ? 345 : 285),
      life: 2.2,
      radius: 5.5,
    });
    this.audio?.droneShot(clamp((e.x - p.x) / 640, -1, 1) * 0.8);
    this.spawnParticles(e.x, e.y + 12, 5, '#e879f9', 100, 0.22, 2.8, 0);
  }
  return false;
}
