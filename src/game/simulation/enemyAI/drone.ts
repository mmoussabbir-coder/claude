// How the "drone" enemy moves and attacks. What touches it, and what a dash does to it, is in zones.ts.

import { TILE_SIZE } from '../../types';
import type { EnemyEntity, GameSimulation } from '../../simulation';
import { clamp } from '../helpers';
import { haste, warned } from './common';

const WARNING = 0.6;
/** For this long before the shot, the aim no longer follows her. */
const LOCK = 0.22;

/** Flies along a lying eight. Its lamp shines down: whoever is in the light is aimed at, then shot at once. */
export function updateDrone(this: GameSimulation, e: EnemyEntity, dt: number, alerted: boolean): void {
  const p = this.nearestLivingPlayer(e.x, e.y);
  const quick = haste(alerted);
  const dx = p.x - e.x;
  const dy = p.y - e.y;
  if (e.state === 'telegraph') {
    if (!e.aimLocked) {
      e.aimAngle = Math.atan2(dy, dx);
      e.aimLocked = e.timer <= LOCK;
    }
    e.strikeTarget = this.raycastSolid(e.x, e.y, e.aimAngle, 420);
    if (!warned(e, dt * quick, WARNING)) return;
    e.state = 'active';
    e.timer = e.waveTimer;
    e.chargeAmt = 0;
    e.strikeTarget = null;
    e.aimLocked = false;
    e.fireCooldown = 1.9 / quick;
    e.recoil = 1;
    const [vx, vy] = [Math.cos(e.aimAngle), Math.sin(e.aimAngle)];
    this.projectiles.push({ x: e.x + vx * 18, y: e.y + vy * 18, vx: vx * 330, vy: vy * 330, life: 2.2, radius: 5.5 });
    this.audio?.droneShot(clamp((e.x - p.x) / 640, -1, 1) * 0.8);
    return;
  }
  if (alerted) {
    const tx = e.alertTargetX;
    const ty = Math.max(TILE_SIZE * 1.6, e.alertTargetY - 82);
    const d = Math.hypot(tx - e.x, ty - e.y);
    if (d > 26) this.movePosSlide(e, e.x + ((tx - e.x) / d) * Math.min(d, 205 * dt), e.y + ((ty - e.y) / d) * Math.min(d, 205 * dt), 15);
    e.facing = dx >= 0 ? 1 : -1;
  } else {
    e.timer += dt;
    const [x, y] = this.moveTowards2D(e.x, e.y, e.baseX + Math.sin(e.timer * 1.45) * 105, e.baseY + Math.sin(e.timer * 2.9) * 26, 4.2, 185, dt);
    this.movePosSlide(e, x, y, 15);
    e.facing = Math.cos(e.timer * 1.45) >= 0 ? 1 : -1;
  }
  e.fireCooldown = Math.max(0, e.fireCooldown - dt);
  const lit = alerted ? Math.hypot(dx, dy) < 520 : dy > 10 && dy < 290 && Math.abs(dx) < 26 + dy * 0.62;
  if (lit && e.fireCooldown <= 0 && this.hasLineOfSight(e.x, e.y, p.x, p.y)) {
    e.waveTimer = e.timer;
    e.state = 'telegraph';
    e.timer = WARNING;
    this.audio?.blinkerPing();
  }
}
