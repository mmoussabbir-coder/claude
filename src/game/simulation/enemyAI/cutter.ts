// AI and behaviour of the "cutter" enemy.
// Returns true when the shared steps (conveyor push, contact damage) must be skipped.

import { TILE_SIZE } from '../../types';
import type { GameSimulation, EnemyEntity } from '../../simulation';
import { clamp } from '../helpers';

export function updateCutter(this: GameSimulation, e: EnemyEntity, dt: number, isAlerted: boolean): boolean {
  const p = this.nearestLivingPlayer(e.x, e.y);
  // Unit C-13: Surface Reaper — Aggressive Patrol -> Fast Arm -> High-Speed Slash (780 px/s!) -> Overheat (Cyan Vulnerable!)
  const dx = p.x - e.x;
  const dy = p.y - e.y;
  const dist = Math.hypot(dx, dy);
  const detectRange = isAlerted ? 620 : 490;
  const patrolSpd = isAlerted ? 215 : 165;
  e.bladeAngle += dt * e.bladeSpeed;

  if (e.state === 'active') {
    e.bladeSpeed += (6.4 - e.bladeSpeed) * Math.min(1, dt * 7);
    e.bladeSpread += (0 - e.bladeSpread) * Math.min(1, dt * 8);
    e.shellOpen += (0 - e.shellOpen) * Math.min(1, dt * 8);
    e.slashTarget = null;
    if (e.ribbon.length > 0) e.ribbon.pop();

    if (e.x < e.homeMinX) {
      e.vx = Math.min(patrolSpd, 160);
    } else if (e.x > e.homeMaxX) {
      e.vx = -Math.min(patrolSpd, 160);
    } else if (isAlerted && Math.abs(e.alertTargetX - e.x) > 20) {
      e.vx = (e.alertTargetX >= e.x ? 1 : -1) * 215;
    } else {
      e.vx = (e.vx >= 0 ? 1 : -1) * patrolSpd;
    }
    e.x += e.vx * dt;
    if (!isAlerted) {
      if (e.x <= e.homeMinX && e.vx < 0 && e.x >= e.homeMinX - 8) {
        e.x = e.homeMinX;
        e.vx = patrolSpd;
      } else if (e.x >= e.homeMaxX && e.vx > 0 && e.x <= e.homeMaxX + 8) {
        e.x = e.homeMaxX;
        e.vx = -patrolSpd;
      }
    }
    e.facing = e.vx >= 0 ? 1 : -1;
    e.timer = Math.max(0, e.timer - dt);
    const [, gy] = this.moveTowards2D(e.x, e.y, e.x, e.baseY, 4.2, 160, dt);
    e.y = gy;

    if (e.timer <= 0 && e.returnGraceTimer <= 0 && dist < detectRange && (isAlerted || this.hasLineOfSight(e.x, e.y, p.x, p.y))) {
      e.state = 'arm';
      e.timer = 0.36;
      e.facing = dx >= 0 ? 1 : -1;
      const aimAng = Math.atan2(dy, dx);
      const ray = this.raycastSolid(e.x, e.y, Math.abs(dy) < 56 ? (dx >= 0 ? 0 : Math.PI) : aimAng, 390);
      const tx = clamp(ray.x, Math.min(e.homeMinX, TILE_SIZE + 26), Math.max(e.homeMaxX, (this.level.cols - 1) * TILE_SIZE - 26));
      const ty = clamp(ray.y, TILE_SIZE + 26, (this.level.rows - 1) * TILE_SIZE - 26);
      e.slashTarget = { x: tx, y: ty, surf: e.surface };
      if (dist < 680) this.audio?.cutterArm();
    }
  } else if (e.state === 'arm') {
    e.bladeSpeed += (30 - e.bladeSpeed) * Math.min(1, dt * 12);
    e.bladeSpread += (-2.5 - e.bladeSpread) * Math.min(1, dt * 10);
    e.shellOpen += (0 - e.shellOpen) * Math.min(1, dt * 8);
    e.timer -= dt;
    if (e.timer <= 0) {
      e.state = 'slash';
      e.timer = 0.44;
      e.ribbon = [{ x: e.x, y: e.y }];
      const tgt = e.slashTarget ?? { x: e.x + e.facing * 260, y: e.y, surf: e.surface };
      const sdx = tgt.x - e.x;
      const sdy = tgt.y - e.y;
      const sLen = Math.hypot(sdx, sdy) || 1;
      e.vx = (sdx / sLen) * 780;
      e.vy = (sdy / sLen) * 780;
      if (dist < 680) this.audio?.cutterSlash();
    }
  } else if (e.state === 'slash') {
    e.bladeSpeed = 34;
    e.bladeSpread += (-2 - e.bladeSpread) * Math.min(1, dt * 10);
    const nextX = e.x + e.vx * dt;
    const nextY = e.y + e.vy * dt;
    let hitStop = false;
    if (this.isCircleFree(nextX, nextY, 13)) {
      e.x = nextX;
      e.y = nextY;
    } else {
      hitStop = true;
    }
    e.ribbon.unshift({ x: e.x, y: e.y });
    if (e.ribbon.length > 16) e.ribbon.pop();

    e.timer -= dt;
    const tgt = e.slashTarget;
    const reached = tgt ? Math.hypot(tgt.x - e.x, tgt.y - e.y) < 22 : false;
    if (hitStop || reached || e.timer <= 0) {
      e.state = 'overheat';
      e.timer = 1.15;
      e.vx = 0;
      e.vy = 0;
      e.slashTarget = null;
      this.addShockwave(e.x, e.y, 76, '#38f9d7', 340);
      this.spawnParticles(e.x, e.y, 12, '#38f9d7', 160, 0.35, 3, 20);
    }
  } else if (e.state === 'overheat') {
    e.bladeSpeed += (2.2 - e.bladeSpeed) * Math.min(1, dt * 8);
    e.bladeSpread += (11 - e.bladeSpread) * Math.min(1, dt * 9);
    e.shellOpen += (8 - e.shellOpen) * Math.min(1, dt * 9);
    if (e.ribbon.length > 0) e.ribbon.pop();
    // Smoothly capped glide back to surface height while venting cyan cooling core
    const [, gy] = this.moveTowards2D(e.x, e.y, e.x, e.baseY, 3.8, 155, dt);
    e.y = gy;
    e.timer -= dt;
    if (e.timer <= 0) {
      e.state = 'active';
      e.returnGraceTimer = 0.5;
      e.vx = (e.baseX >= e.x ? 1 : -1) * Math.min(patrolSpd, 160);
      e.timer = 0.85;
    }
  }
  return false;
}
