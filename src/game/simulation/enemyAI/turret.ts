// How the "turret" enemy moves and attacks. What touches it, and what a dash does to it, is in zones.ts.

import type { EnemyEntity, GameSimulation } from '../../simulation';
import { clamp } from '../helpers';
import { calm, haste, warned } from './common';

const WARNING = 0.56;

/** Fixed to a floor, a wall or a ceiling. Follows her with its barrel, then shoots. */
export function updateTurret(this: GameSimulation, e: EnemyEntity, dt: number, alerted: boolean): void {
  const p = this.nearestLivingPlayer(e.x, e.y);
  const front = [Math.PI / 2, 0, -Math.PI / 2, Math.PI][e.rotation & 3];
  const off = this.angleDiff(Math.atan2(p.y - e.y, p.x - e.x), front);
  const seen = Math.hypot(p.x - e.x, p.y - e.y) < (alerted ? 660 : 480) && Math.abs(off) <= Math.PI * (alerted ? 0.62 : 0.46) && this.hasLineOfSight(e.x, e.y, p.x, p.y);
  if (!seen) {
    e.state = 'cooldown';
    e.chargeAmt = 0;
    e.timer = Math.max(e.timer, 0.7);
    return;
  }
  e.aimAngle = front + off;
  const t = dt * haste(alerted);
  if (e.state === 'cooldown') {
    e.timer -= t;
    if (e.timer <= 0) {
      e.state = 'telegraph';
      e.timer = WARNING;
      this.audio?.blinkerPing();
    }
  } else if (warned(e, t, WARNING)) {
    calm(e, 'cooldown', 1.85);
    e.recoil = 1;
    const speed = alerted ? 405 : 340;
    const [vx, vy] = [Math.cos(e.aimAngle), Math.sin(e.aimAngle)];
    this.projectiles.push({ x: e.x + vx * 24, y: e.y + vy * 24, vx: vx * speed, vy: vy * speed, life: 2.2, radius: 6 });
    this.audio?.turretFire(clamp((e.x - p.x) / 640, -1, 1) * 0.8);
    this.spawnParticles(e.x + vx * 22, e.y + vy * 22, 6, '#e879f9', 130, 0.24, 3, 0);
  }
}
