// How the "horizon" enemy moves and attacks. What touches it, and what a dash does to it, is in zones.ts.

import type { EnemyEntity, GameSimulation } from '../../simulation';

/** Pull at the rim and at the heart, in px/s². */
const PULL = [260, 620] as const;

/** A hole. Weight stops in its circle and everything falls to the heart. The ring round the heart has one opening, that turns: strike through it. */
export function updateHorizon(this: GameSimulation, e: EnemyEntity, dt: number, _alerted: boolean): void {
  e.x = e.baseX;
  e.y = e.baseY + Math.sin(this.worldTime * 1.8 + e.baseX * 0.01) * 4;
  e.horizonOuterRot += dt * 0.7;
  e.horizonInnerRot -= dt * 1.5;
  e.horizonGateAngle = (e.horizonGateAngle + dt * e.horizonGateDir * 0.85) % (Math.PI * 2);
  e.horizonGateHalfSpan = 0.55;
  e.horizonRingExpand += (0 - e.horizonRingExpand) * Math.min(1, dt * 6);
  for (const p of this.livingPlayers()) {
    if (p.dashTimer > 0) continue;
    const dx = e.x - p.x;
    const dy = e.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 8 || d > e.horizonFieldR || !this.hasLineOfSight(e.x, e.y, p.x, p.y)) continue;
    const k = PULL[1] + (PULL[0] - PULL[1]) * (d / e.horizonFieldR);
    p.vx += (dx / d) * k * dt;
    p.vy += (dy / d) * k * dt;
  }
}
