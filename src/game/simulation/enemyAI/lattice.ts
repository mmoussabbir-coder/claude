// How the "lattice" enemy moves and attacks. What touches it, and what a dash does to it, is in zones.ts.

import type { EnemyEntity, GameSimulation } from '../../simulation';

const CLOSED = 1.6;
const WARNING = 0.45;
const OPEN = 1.15;
const NEAR = 44;
const FAR = 112;

/** Four splinters turn round a heart. Closed, they send a dash back; then the ring opens wide: that is the way in. */
export function updateLattice(this: GameSimulation, e: EnemyEntity, dt: number, _alerted: boolean): void {
  e.timer += dt;
  const t = e.timer % (CLOSED + WARNING + OPEN);
  const was = e.latticePhase;
  e.latticePhase = t < CLOSED ? 'orbit' : t < CLOSED + WARNING ? 'telegraph' : 'strike';
  if (was !== e.latticePhase && e.latticePhase === 'strike') {
    const p = this.nearestLivingPlayer(e.x, e.y);
    if (Math.hypot(p.x - e.x, p.y - e.y) < 520) this.audio?.latticeShift();
  }
  e.chargeAmt = e.latticePhase === 'telegraph' ? (t - CLOSED) / WARNING : 0;
  // They press together for a moment, then spring out.
  const want = e.latticePhase === 'strike' && t < CLOSED + WARNING + OPEN - 0.3 ? FAR : NEAR - e.chargeAmt * 8;
  e.x = e.baseX;
  e.y = e.baseY;
  e.latticeFormation = 'DIAMOND';
  e.latticeRelayIdx = -1;
  e.latticeJump = null;
  e.latticeTethers = e.latticePhase === 'strike' ? [] : e.latticeShards.map((_, i) => ({ a: i, b: (i + 1) % e.latticeShards.length, lethal: false }));
  e.latticeShards.forEach((s, i) => {
    s.hitFlash = Math.max(0, s.hitFlash - dt);
    if (!s.stageX) s.stageX = NEAR;
    s.stageX += (want - s.stageX) * Math.min(1, dt * 11);
    const a = e.timer * 1.15 + (i * Math.PI * 2) / e.latticeShards.length;
    s.x = s.tx = e.x + Math.cos(a) * s.stageX;
    s.y = s.ty = e.y + Math.sin(a) * s.stageX;
    s.ang = a;
    s.finOffset = (s.stageX - NEAR) * 0.08;
    s.trail.unshift({ x: s.x, y: s.y });
    if (s.trail.length > 9) s.trail.pop();
  });
}
