// How the "lens" enemy moves and attacks. What touches it, and what a dash does to it, is in zones.ts.

import type { EnemyEntity, GameSimulation } from '../../simulation';
import { bouncingRay, calm, haste, warned } from './common';

const WARNING = 0.85;
const LOCK = 0.35;
const BEAM = 0.45;
const BOUNCES = 2;

/** Aims a ray that walls throw back twice. The whole path is drawn before it burns, and no longer moves for the last third. */
export function updateLens(this: GameSimulation, e: EnemyEntity, dt: number, alerted: boolean): void {
  const p = this.nearestLivingPlayer(e.x, e.y);
  e.rotorAngle += dt * 1.45;
  e.y = e.baseY + Math.sin(this.worldTime * 2.2 + e.baseX * 0.01) * 5;
  const spread = (to: number) => (e.shellOpen += (to - e.shellOpen) * Math.min(1, dt * 8));
  /** The two mirrors wait beside it, or stand where the ray turns. */
  const mirrors = (corners: Array<{ x: number; y: number }>) =>
    e.mirrors.forEach((m, i) => {
      const a = e.rotorAngle + i * Math.PI;
      const at = corners[i + 1] ?? { x: e.x + Math.cos(a) * 34, y: e.y + Math.sin(a) * 26 };
      const k = Math.min(1, dt * (corners.length ? 16 : 7));
      m.x += (at.x - m.x) * k;
      m.y += (at.y - m.y) * k;
      m.locked = corners.length > i + 1;
      m.rot = a + Math.PI / 2;
    });
  const trace = () => {
    const pts = bouncingRay(this, e.x, e.y, e.strikeAngle, BOUNCES, 900);
    e.beamSegments = pts.slice(1).map((q, i) => ({ x1: pts[i].x, y1: pts[i].y, x2: q.x, y2: q.y }));
    mirrors(pts.slice(0, -1));
  };
  if (e.state === 'align') {
    spread(2);
    if (e.timer > LOCK) e.strikeAngle = Math.atan2(p.y - e.y, p.x - e.x);
    else if (!e.aimLocked) {
      e.aimLocked = true;
      this.audio?.blinkerPing();
    }
    trace();
    if (warned(e, dt * haste(alerted), WARNING)) {
      e.state = 'fire';
      e.timer = BEAM;
      e.chargeAmt = 0;
      this.audio?.lensFire();
    }
  } else if (e.state === 'fire') {
    spread(4);
    trace();
    for (const pl of this.livingPlayers())
      if (pl.dashTimer <= 0 && pl.invuln <= 0 && e.beamSegments.some((s) => this.distPointToSegment(pl.x, pl.y, s.x1, s.y1, s.x2, s.y2) < 16)) this.damagePlayer(false, pl);
    e.timer -= dt;
    if (e.timer <= 0) {
      calm(e, 'overheat', 1);
      e.beamSegments = [];
    }
  } else {
    spread(e.state === 'overheat' ? 11 : 0);
    e.beamSegments = [];
    mirrors([]);
    e.timer -= dt;
    if (e.timer > 0) return;
    if (e.state === 'overheat') calm(e, 'active', 0.9);
    else if (Math.hypot(p.x - e.x, p.y - e.y) < (alerted ? 620 : 460) && this.hasLineOfSight(e.x, e.y, p.x, p.y)) {
      e.state = 'align';
      e.timer = WARNING;
      this.audio?.lensAlign();
    }
  }
}
