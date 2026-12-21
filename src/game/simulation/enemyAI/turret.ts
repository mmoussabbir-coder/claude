// AI and behaviour of the "turret" enemy.
// Returns true when the shared steps (conveyor push, contact damage) must be skipped.

import type { GameSimulation, EnemyEntity } from '../../simulation';
import { clamp } from '../helpers';

export function updateTurret(this: GameSimulation, e: EnemyEntity, dt: number, isAlerted: boolean): boolean {
  const p = this.nearestLivingPlayer(e.x, e.y);
  // Unit T-03: 2-HP Rotatable Wall/Ceiling/Floor Turret (Damaged 1-HP or Alerted fires faster & wider!)
  const damaged = e.hp === 1;
  if (damaged && Math.random() < 0.14) {
    this.spawnParticles(e.x - 10, e.y + 6, 1, '#ff2266', 110, 0.25, 2.4, 240);
  }
  const baseAim =
    e.rotation === 0
      ? Math.PI * 0.5
      : e.rotation === 1
      ? 0
      : e.rotation === 2
      ? -Math.PI * 0.5
      : Math.PI;
  const dist = Math.hypot(p.x - e.x, p.y - e.y);
  const rawAng = Math.atan2(p.y - e.y, p.x - e.x);
  const angDiff = Math.atan2(Math.sin(rawAng - baseAim), Math.cos(rawAng - baseAim));
  const maxRange = isAlerted ? 660 : 480;
  const maxArc = isAlerted ? Math.PI * 0.62 : Math.PI * 0.46;
  if (dist < maxRange && Math.abs(angDiff) <= maxArc && this.hasLineOfSight(e.x, e.y, p.x, p.y)) {
    e.aimAngle = baseAim + clamp(angDiff, -maxArc, maxArc);
    e.timer -= dt * (isAlerted ? 1.45 : 1);
    if (e.state === 'cooldown' && e.timer <= 0) {
      e.state = 'telegraph';
      e.timer = damaged ? 0.42 : 0.56;
      e.chargeAmt = 0;
      this.audio?.blinkerPing();
    } else if (e.state === 'telegraph') {
      e.chargeAmt = clamp(1 - e.timer / (damaged ? 0.42 : 0.56), 0, 1);
      if (e.timer <= 0) {
        e.state = 'cooldown';
        e.timer = damaged ? 1.2 : 1.85;
        e.chargeAmt = 0;
        e.recoil = 1;
        const spd = damaged || isAlerted ? 405 : 340;
        this.projectiles.push({
          x: e.x + Math.cos(e.aimAngle) * 24,
          y: e.y + Math.sin(e.aimAngle) * 24,
          vx: Math.cos(e.aimAngle) * spd,
          vy: Math.sin(e.aimAngle) * spd,
          life: 2.2,
          radius: 6,
        });
        this.audio?.turretFire(clamp((e.x - p.x) / 640, -1, 1) * 0.8);
        this.spawnParticles(
          e.x + Math.cos(e.aimAngle) * 22,
          e.y + Math.sin(e.aimAngle) * 22,
          6,
          damaged ? '#ff2266' : '#e879f9',
          130,
          0.24,
          3,
          0
        );
      }
    }
  } else {
    e.state = 'cooldown';
    e.chargeAmt = 0;
    e.timer = Math.max(e.timer, 0.7);
  }
  return false;
}
