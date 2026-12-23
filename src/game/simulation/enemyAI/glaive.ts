// How the "glaive" enemy moves and attacks. What touches it, and what a dash does to it, is in zones.ts.

import type { EnemyEntity, GameSimulation } from '../../simulation';
import { clamp } from '../helpers';
import { bladeAt, calm, destroyEnemy, haste, warned } from './common';

const WARNING = 0.55;
const FLIGHT = 1.7;
const REACH = 360;

/** Throws one blade that goes to where she stood and comes back. Dash into the blade: it goes home, and breaks its master. */
export function updateGlaive(this: GameSimulation, e: EnemyEntity, dt: number, alerted: boolean): void {
  const p = this.nearestLivingPlayer(e.x, e.y);
  const sees = Math.hypot(p.x - e.x, p.y - e.y) < 440 && this.hasLineOfSight(e.x, e.y, p.x, p.y);
  e.y = e.surface > 0 ? e.floorY - 20 : e.floorY + 20;
  e.glaiveLookY = clamp(((p.y - e.y) * e.surface) / 180, -1, 1);
  if (e.state !== 'guiding' && e.state !== 'windup' && sees) e.facing = p.x >= e.x ? 1 : -1;
  const lean = e.state === 'windup' ? -0.24 : e.state === 'guiding' ? 0.12 : 0;
  e.glaiveLean += (lean - e.glaiveLean) * Math.min(1, dt * 12);
  e.glaiveCharge = e.chargeAmt;
  if (e.state === 'ready') {
    e.glaiveArmed = true;
    e.timer -= dt * haste(alerted);
    if (e.timer > 0 || !sees) return;
    const ang = Math.atan2(p.y - e.y, p.x - e.x);
    const far = Math.min(REACH, Math.hypot(p.x - e.x, p.y - e.y) + 40);
    const hit = this.raycastSolid(e.x, e.y, ang, far);
    e.state = 'windup';
    e.timer = WARNING;
    e.facing = p.x >= e.x ? 1 : -1;
    e.strikeTarget = { x: hit.x, y: hit.y };
    this.audio?.blinkerPing();
    return;
  }
  if (e.state === 'windup') {
    if (!warned(e, dt, WARNING)) return;
    const to = e.strikeTarget ?? { x: e.x + e.facing * 200, y: e.y };
    e.state = 'guiding';
    e.chargeAmt = 0;
    e.glaiveArmed = false;
    e.glaiveBoomerangs = [{
      x: e.x, y: e.y, startX: e.x, startY: e.y, ctrlX: e.x, ctrlY: e.y, apexX: to.x, apexY: to.y, vx: 0, vy: 0, curveSign: e.facing * e.surface > 0 ? 1 : -1, scale: 1, spin: 0,
      state: 'OUTBOUND', delayTimer: 0, t: 0, outDur: FLIGHT / 2, apexTimer: 0, apexNotified: false, retDur: FLIGHT / 2, retCtrlOffset: 0, isCyan: false, freezeTimer: 0, freezeMax: 1, life: 3.5, trail: [],
    }];
    this.audio?.glaiveThrow(false);
  }
  for (let i = e.glaiveBoomerangs.length - 1; i >= 0; i--) {
    const b = e.glaiveBoomerangs[i];
    // Caught in the cold while its master is not: it waits there, and hurts nobody.
    const held = this.isFrozenAt(b.x, b.y);
    b.spin += dt * (held ? 0 : 20);
    b.trail.unshift({ x: b.x, y: b.y });
    if (b.trail.length > 12) b.trail.pop();
    if (b.state === 'DEFLECTED') {
      const d = Math.hypot(e.x - b.x, e.y - b.y) || 1;
      b.isCyan = true;
      b.x += ((e.x - b.x) / d) * Math.min(d, 1000 * dt);
      b.y += ((e.y - b.y) / d) * Math.min(d, 1000 * dt);
      if (d < 30) {
        e.glaiveBoomerangs.splice(i, 1);
        destroyEnemy(this, e, p);
        return;
      }
      continue;
    }
    if (!held) {
      b.t += dt / FLIGHT;
      Object.assign(b, bladeAt(b, Math.min(1, b.t)));
      if (b.t > 0.5 && b.state === 'OUTBOUND') {
        b.state = 'RETURN';
        this.audio?.glaiveApex();
      }
    }
    for (const pl of this.livingPlayers()) {
      if (Math.hypot(pl.x - b.x, pl.y - b.y) > 32) continue;
      if (pl.dashTimer > 0) {
        b.state = 'DEFLECTED';
        this.refillDash(true, pl);
        pl.dashCd = 0;
        this.hitstop = 0.05;
        this.audio?.armoredParry();
        this.addShockwave(b.x, b.y, 90, '#38f9d7', 420);
        break;
      }
      if (!held) this.damagePlayer(false, pl);
    }
    if (b.t >= 1) {
      e.glaiveBoomerangs.splice(i, 1);
      this.audio?.glaiveCatch();
    }
  }
  if (e.glaiveBoomerangs.length === 0) calm(e, 'ready', 0.9);
}
