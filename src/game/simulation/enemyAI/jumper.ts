// AI and behaviour of the "jumper" enemy.
// Returns true when the shared steps (conveyor push, contact damage) must be skipped.

import { TILE_SIZE } from '../../types';
import type { GameSimulation, EnemyEntity } from '../../simulation';
import { clamp } from '../helpers';

export function updateJumper(this: GameSimulation, e: EnemyEntity, dt: number, isAlerted: boolean): boolean {
  const p = this.nearestLivingPlayer(e.x, e.y);
  // Unit J-04: Kinetic charging parabolic leaper — leaps aggressively toward Alarm-announced position!
  const tgtX = isAlerted ? e.alertTargetX : p.x;
  const tgtY = isAlerted ? e.alertTargetY : p.y;
  if (e.state === 'active') {
    e.scaleX += (1 - e.scaleX) * Math.min(1, dt * 11);
    e.scaleY += (1 - e.scaleY) * Math.min(1, dt * 11);
    e.chargeAmt = 0;
    e.timer -= dt * (isAlerted ? 1.45 : 1);
    const dx = tgtX - e.x;
    const canSee = isAlerted || this.hasLineOfSight(e.x, e.y, p.x, p.y);
    if (canSee && Math.abs(dx) > 12) e.facing = dx >= 0 ? 1 : -1;
    if (canSee && e.timer <= 0 && Math.hypot(dx, tgtY - e.y) < (isAlerted ? 920 : 580)) {
      e.state = 'charge';
      e.timer = isAlerted ? 0.42 : 0.55;
      e.chargeAmt = 0;
    }
  } else if (e.state === 'charge') {
    const chargeDur = isAlerted ? 0.42 : 0.55;
    e.timer -= dt;
    e.chargeAmt = clamp(1 - e.timer / chargeDur, 0, 1);
    e.scaleX = 1 + e.chargeAmt * 0.18;
    e.scaleY = 1 - e.chargeAmt * 0.18;
    if (e.timer <= 0) {
      e.state = 'air';
      const dx = tgtX - e.x;
      const dir = Math.abs(dx) > 12 ? (dx >= 0 ? 1 : -1) : e.facing;
      e.facing = dir;
      const desiredSpd = clamp(Math.abs(dx) * 1.25, 145, isAlerted ? 360 : 260);
      e.vx = dir * desiredSpd;
      e.vy = -560;
      e.scaleX = 0.8;
      e.scaleY = 1.24;
      e.chargeAmt = 0;
      e.launchRibbonAlpha = 1;
      this.addShockwave(e.x, e.y + 20, 56, '#e879f9', 260);
      this.spawnParticles(e.x, e.y + 18, 10, '#e879f9', 150, 0.3, 3.2, 60);
      if (Math.abs(e.x - p.x) < 620) this.audio?.jumperLeap(clamp((e.x - p.x) / 640, -1, 1) * 0.8);
    }
  } else if (e.state === 'air') {
    e.vy = clamp(e.vy + 1280 * dt, -700, 740);
    e.scaleX += (0.86 - e.scaleX) * Math.min(1, dt * 8);
    e.scaleY += (1.16 - e.scaleY) * Math.min(1, dt * 8);

    const nextX = e.x + e.vx * dt;
    const wallCol = Math.floor((nextX + Math.sign(e.vx) * 20) / TILE_SIZE);
    const curRow = Math.floor(e.y / TILE_SIZE);
    if (this.isTileSolid(wallCol, curRow, false)) {
      e.vx *= -0.5;
    } else {
      e.x = nextX;
    }

    const nextY = e.y + e.vy * dt;
    const headRow = Math.floor((nextY - 22) / TILE_SIZE);
    const footRow = Math.floor((nextY + 22) / TILE_SIZE);
    const midCol = Math.floor(e.x / TILE_SIZE);

    if (e.vy < 0 && this.isTileSolid(midCol, headRow, false)) {
      e.vy = 20;
    } else if (e.vy > 0 && this.isTileSolid(midCol, footRow, false)) {
      e.y = footRow * TILE_SIZE - 22;
      e.floorY = footRow * TILE_SIZE;
      e.vx = 0;
      e.vy = 0;
      e.state = 'land';
      e.timer = 0.28;
      e.hackCyanWindowTimer = 1.35; // Landing recovery opens cyan Neural Hack window!
      e.scaleX = 1.26;
      e.scaleY = 0.76;
      this.addShockwave(e.x, e.floorY, 50, '#4ef2d2', 240);
      this.spawnParticles(e.x, e.floorY - 2, 8, '#4ef2d2', 110, 0.26, 2.8, 120);
    } else {
      e.y = nextY;
    }
  } else if (e.state === 'land') {
    e.timer -= dt;
    e.scaleX += (1 - e.scaleX) * Math.min(1, dt * 12);
    e.scaleY += (1 - e.scaleY) * Math.min(1, dt * 12);
    if (e.timer <= 0) {
      e.state = 'active';
      e.timer = isAlerted ? 0.55 : 0.95;
    }
  }
  return false;
}
