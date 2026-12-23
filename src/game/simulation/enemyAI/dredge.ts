// How the "dredge" enemy moves and attacks. What touches it, and what a dash does to it, is in zones.ts.

import type { EnemyEntity, GameSimulation } from '../../simulation';
import { clamp } from '../helpers';
import { calm, haste, warned } from './common';

const SWIM = 150;
const WARNING = 0.6;
const FALL = 1500;
const HEIGHT = 168;
const RISE = Math.sqrt(2 * FALL * HEIGHT);

/** Swims in the ground, only its fin showing. Someone stands above: the ground cracks there, and it leaps out, straight up. Strike it in the air. */
export function updateDredge(this: GameSimulation, e: EnemyEntity, dt: number, alerted: boolean): void {
  const p = this.nearestLivingPlayer(e.x, e.y);
  const s = e.surface;
  const under = e.floorY + s * 8;
  e.dredgeSurfaceY = e.floorY;
  e.dredgeTailWag = Math.sin(this.worldTime * (e.state === 'breach' ? 14 : 7.5)) * 5;
  e.dredgeFinFlare += ((e.state === 'breach' ? 5 : 0) - e.dredgeFinFlare) * Math.min(1, dt * 9);
  const lay = () => {
    e.dredgeAngle = e.facing > 0 ? 0 : Math.PI;
    e.dredgeFlipY = s * e.facing > 0 ? 1 : -1;
  };
  if (e.state === 'swim') {
    e.x += e.facing * SWIM * dt;
    if (e.x <= e.homeMinX) e.facing = 1;
    if (e.x >= e.homeMaxX) e.facing = -1;
    e.x = clamp(e.x, e.homeMinX, e.homeMaxX);
    e.vx = e.facing * SWIM;
    e.y = under;
    lay();
    e.dredgeTrail.unshift({ x: e.x, y: e.floorY - s * 3 });
    if (e.dredgeTrail.length > 10) e.dredgeTrail.pop();
    e.timer -= dt * haste(alerted);
    const up = (e.floorY - p.y) * s;
    if (e.timer <= 0 && Math.abs(p.x - e.x) < 230 && up > 0 && up < 240 && this.hasLineOfSight(e.x, e.floorY - s * 18, p.x, p.y)) {
      e.state = 'telegraph';
      e.timer = e.dredgeTelegraphMax = WARNING;
      e.dredgeTelegraphX = clamp(p.x, e.homeMinX, e.homeMaxX);
      e.strikeTarget = { x: e.dredgeTelegraphX, y: e.floorY - s * HEIGHT };
      this.audio?.dredgeSonar();
    }
  } else if (e.state === 'telegraph') {
    e.x += (e.dredgeTelegraphX - e.x) * Math.min(1, dt * 14);
    if (!warned(e, dt, WARNING)) return;
    e.state = 'breach';
    e.chargeAmt = 0;
    e.strikeTarget = null;
    e.x = e.dredgeTelegraphX;
    e.vy = -s * RISE;
    e.dredgeTrail = [{ x: e.x, y: e.y }];
    this.spawnParticles(e.x, e.floorY, 16, '#ff3cac', 200, 0.34, 3.2, 160);
    this.audio?.dredgeBreach(false);
  } else {
    e.vy += s * FALL * dt;
    const y = e.y + e.vy * dt;
    if (e.vy * s < 0 && !this.isCircleFree(e.x, y - s * 14, 10) && Math.abs(y - e.floorY) > 40) e.vy = 0;
    else e.y = y;
    e.dredgeAngle = e.vy >= 0 ? Math.PI / 2 : -Math.PI / 2;
    e.dredgeFlipY = e.facing;
    e.dredgeTrail.unshift({ x: e.x, y: e.y });
    if (e.dredgeTrail.length > 13) e.dredgeTrail.pop();
    if (e.vy * s > 0 && (e.y - under) * s >= 0) {
      calm(e, 'swim', 1.35);
      e.y = under;
      e.vy = 0;
      e.dredgeTrail = [];
      lay();
      this.spawnParticles(e.x, e.floorY, 12, '#ff3cac', 160, 0.3, 3, 160);
      this.audio?.dredgeDive();
    }
  }
}
