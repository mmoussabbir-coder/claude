// How the "shield" enemy moves and attacks. What touches it, and what a dash does to it, is in zones.ts.

import type { EnemyEntity, GameSimulation } from '../../simulation';
import { calm, wayAhead } from './common';

/** How long it takes to turn round: the moment to strike its back. */
const TURN = 0.6;

/** Walks to her behind its shield. Slow to turn: get behind it. */
export function updateShield(this: GameSimulation, e: EnemyEntity, dt: number, alerted: boolean): void {
  const p = this.nearestLivingPlayer(e.x, e.y);
  const tx = alerted ? e.alertTargetX : p.x;
  const step = (speed: number): boolean => {
    const d = e.facing * speed * dt;
    if (!wayAhead(this, e.x + d, e, e.facing, 24)) return false;
    e.x += d;
    return true;
  };
  if (alerted || (Math.hypot(p.x - e.x, p.y - e.y) < 420 && this.hasLineOfSight(e.x, e.y, p.x, p.y))) {
    e.state = 'guard';
    e.aegisPower = Math.min(1, e.aegisPower + dt * 4);
    const want = tx >= e.x ? 1 : -1;
    if (want !== e.facing && Math.abs(tx - e.x) > 6) {
      e.turnDelayTimer += dt;
      e.chargeAmt = Math.min(1, e.turnDelayTimer / TURN);
      if (e.turnDelayTimer >= TURN) {
        e.facing = want;
        e.turnDelayTimer = 0;
      }
    } else {
      e.turnDelayTimer = 0;
      e.chargeAmt = 0;
      if (Math.abs(tx - e.x) > 10) step(alerted ? 125 : 96);
    }
    return;
  }
  if (e.state !== 'active') calm(e, 'active', 0);
  e.turnDelayTimer = 0;
  e.aegisPower = Math.max(0.7, e.aegisPower - dt * 1.2);
  if (!step(44)) e.facing = e.facing === 1 ? -1 : 1;
}
