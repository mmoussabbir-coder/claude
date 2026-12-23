// How the "sentinel" enemy moves and attacks. What touches it, and what a dash does to it, is in zones.ts.

import type { EnemyEntity, GameSimulation } from '../../simulation';
import { calm, haste, warned, wayAhead } from './common';

const WALK = 85;
const RUSH = 340;
const WARNING = 0.45;

/** Goes to and fro on the ground. Sees her straight ahead: takes its run, rushes to the end of the ground, and is out of breath. */
export function updateSentinel(this: GameSimulation, e: EnemyEntity, dt: number, alerted: boolean): void {
  const p = this.nearestLivingPlayer(e.x, e.y);
  if (e.state === 'windup') {
    if (warned(e, dt * haste(alerted), WARNING)) calm(e, 'charge', 0);
    return;
  }
  if (e.state === 'tired') {
    e.timer -= dt;
    if (e.timer <= 0) {
      calm(e, 'active', 0);
      e.facing = e.facing === 1 ? -1 : 1;
    }
    return;
  }
  const rush = e.state === 'charge';
  if (!rush && alerted && Math.abs(e.alertTargetX - e.x) > 18) e.facing = e.alertTargetX >= e.x ? 1 : -1;
  const speed = rush ? RUSH : WALK * (alerted ? 1.85 : 1);
  if (wayAhead(this, e.x + e.facing * speed * dt, e, e.facing, 22)) e.x += e.facing * speed * dt;
  else if (rush) calm(e, 'tired', 0.75);
  else if (!alerted) e.facing = e.facing === 1 ? -1 : 1;
  e.vx = e.facing * speed;
  if (rush || e.state !== 'active') return;
  const dx = (p.x - e.x) * e.facing;
  if (dx > 24 && dx < 270 && Math.abs(p.y - e.y) < 52 && this.hasLineOfSight(e.x, e.y, p.x, p.y)) {
    e.state = 'windup';
    e.timer = WARNING;
    this.audio?.blinkerPing();
  }
}
