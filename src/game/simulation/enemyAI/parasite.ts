// How the "parasite" enemy moves and attacks. What touches it, and what a dash does to it, is in zones.ts.

import type { EnemyEntity, GameSimulation } from '../../simulation';
import { calm, warned } from './common';

export const SHOCK_RADIUS = 78;
const REST = 1.5;
const WARNING = 0.7;
const SHOCK = 0.32;

/** Sits on a cable and drinks its current. In rhythm, it lets go of all it drank: keep out of the circle on that beat. */
export function updateParasite(this: GameSimulation, e: EnemyEntity, dt: number, _alerted: boolean): void {
  if (e.state === 'telegraph') {
    if (warned(e, dt, WARNING)) {
      calm(e, 'burst', SHOCK);
      const p = this.nearestLivingPlayer(e.x, e.y);
      if (Math.hypot(p.x - e.x, p.y - e.y) < 520) this.audio?.lensFire();
    }
  } else if (e.state === 'burst') {
    e.timer -= dt;
    for (const p of this.livingPlayers())
      if (p.dashTimer <= 0 && Math.hypot(p.x - e.x, p.y - e.y) < SHOCK_RADIUS + 10 && this.hasLineOfSight(e.x, e.y, p.x, p.y)) this.damagePlayer(false, p);
    if (e.timer <= 0) calm(e, 'active', REST);
  } else {
    e.timer -= dt;
    if (e.timer <= 0) {
      e.state = 'telegraph';
      e.timer = WARNING;
    }
  }
}
