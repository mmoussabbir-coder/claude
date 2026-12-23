// How the "tether" enemy moves and attacks. What touches it, and what a dash does to it, is in zones.ts.

import type { EnemyEntity, GameSimulation } from '../../simulation';

const REST = 0.85;
const TURN = 0.5;
/** Length of each arm when nothing is in the way. */
const ARM = 82;

/** Two of them, joined by a cord, turn round one point: a quarter turn, a rest, a quarter turn. A dash through the cord undoes them both. */
export function updateTether(this: GameSimulation, e: EnemyEntity, dt: number, _alerted: boolean): void {
  const [a, b] = e.tetherNodes;
  if (!a || !b) return;
  if (e.timer <= 0 && e.radius !== ARM) {
    // First frame: arms as long as the place allows, on the four sides it stops at.
    e.radius = Math.max(36, Math.min(ARM, ...[0, 1, 2, 3].map((i) => {
      const hit = this.raycastSolid(e.baseX, e.baseY, (i * Math.PI) / 2, ARM + 18);
      return hit.hit ? Math.hypot(hit.x - e.baseX, hit.y - e.baseY) - 8 : ARM;
    })));
  }
  e.timer += dt;
  const beat = REST + TURN;
  const n = Math.floor(e.timer / beat);
  const t = e.timer - n * beat;
  const u = Math.max(0, (t - REST) / TURN);
  const ang = (n + u * u * (3 - 2 * u) + 1) * (Math.PI / 2);
  e.state = u > 0 ? 'turn' : 'rest';
  // The cord tightens before each turn.
  e.chargeAmt = u > 0 ? 0 : Math.max(0, 1 - (REST - t) / 0.4);
  e.tetherTension = u > 0 ? 1 : 0.15 + e.chargeAmt * 0.85;
  e.tetherCordActive = true;
  e.x = e.baseX;
  e.y = e.baseY;
  a.x = a.tx = e.x - Math.cos(ang) * e.radius;
  a.y = a.ty = e.y - Math.sin(ang) * e.radius;
  b.x = b.tx = e.x + Math.cos(ang) * e.radius;
  b.y = b.ty = e.y + Math.sin(ang) * e.radius;
  a.ang = b.ang = ang - Math.PI / 2;
}
