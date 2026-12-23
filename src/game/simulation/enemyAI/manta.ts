// How the "manta" enemy moves and attacks. What touches it, and what a dash does to it, is in zones.ts.

import type { EnemyEntity, GameSimulation } from '../../simulation';
import { clamp } from '../helpers';
import { calm, haste, warned } from './common';

const WARNING = 0.6;
const RISE = 640;
const FALL = 1280;
const AIR = (2 * RISE) / FALL;
const SWIM = 105;

/** Swims to and fro. Someone passes above: it dives a little, then leaps out in a curve that ends in its own water. */
export function updateManta(this: GameSimulation, e: EnemyEntity, dt: number, alerted: boolean): void {
  const p = this.nearestLivingPlayer(e.x, e.y);
  const dx = p.x - e.x;
  const open = (to: number, rate: number) => (e.wingSpread += (to - e.wingSpread) * Math.min(1, dt * rate));
  if (e.state === 'swim') {
    open(0, 8);
    e.timer = Math.max(0, e.timer - dt * haste(alerted));
    e.x += e.vx * dt;
    if (e.x <= e.homeMinX || e.x >= e.homeMaxX) {
      e.vx = e.x <= e.homeMinX ? SWIM : -SWIM;
      e.x = clamp(e.x, e.homeMinX, e.homeMaxX);
    }
    e.facing = e.vx >= 0 ? 1 : -1;
    e.y = e.baseY + Math.sin(this.worldTime * 3.4) * 5;
    const above = e.y - p.y;
    if (e.timer <= 0 && Math.abs(dx) < 240 && above > -30 && above < 280 && this.hasLineOfSight(e.x, e.waterSurfaceY - 20, p.x, p.y)) {
      const x = clamp(p.x, Math.max(e.homeMinX, e.x - 240), Math.min(e.homeMaxX, e.x + 240));
      e.state = 'lock';
      e.timer = WARNING;
      e.facing = x >= e.x ? 1 : -1;
      e.strikeTarget = { x, y: e.baseY };
      e.breachTarget = { startX: e.x, startY: e.y, x: (e.x + x) / 2, y: e.baseY - (RISE * RISE) / (2 * FALL) };
      this.audio?.blinkerPing();
    }
  } else if (e.state === 'lock') {
    open(-4, 10);
    e.y = e.baseY + 8;
    if (!warned(e, dt, WARNING)) return;
    e.vx = ((e.strikeTarget?.x ?? e.x) - e.x) / AIR;
    e.vy = -RISE;
    e.y = e.baseY;
    e.state = 'breach';
    e.chargeAmt = 0;
    e.breachTarget = null;
    this.spawnParticles(e.x, e.waterSurfaceY, 14, '#7ff0ff', 190, 0.42, 3.4, 260);
    this.addShockwave(e.x, e.waterSurfaceY, 72, '#38f9d7', 340);
    if (Math.abs(dx) < 620) this.audio?.mantaBreach();
  } else if (e.state === 'breach') {
    open(4, 8);
    e.vy += FALL * dt;
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    // A low ceiling sends it back down.
    if (e.vy < 0 && !this.isCircleFree(e.x, e.y - 12, 10)) e.vy = 0;
    if (e.vy > 0 && e.y >= e.baseY) {
      e.y = e.baseY;
      e.vx = e.vy = 0;
      calm(e, 'cooling', 0.7);
      this.spawnParticles(e.x, e.waterSurfaceY, 12, '#38f9d7', 160, 0.36, 3.2, 220);
    }
  } else {
    open(11, 10);
    e.y = e.waterSurfaceY - 6 + Math.sin(this.worldTime * 4) * 2.5;
    e.timer -= dt;
    if (e.timer <= 0) {
      calm(e, 'swim', 1.3);
      e.vx = e.facing * SWIM;
    }
  }
  if (e.spine.length !== 10) return;
  e.spine[0] = { x: e.x, y: e.y };
  for (let i = 1; i < 10; i++) {
    const a = e.spine[i - 1];
    const b = e.spine[i];
    const d = Math.hypot(b.x - a.x, b.y - a.y) || 0.001;
    b.x = a.x + ((b.x - a.x) / d) * 5.2;
    b.y = a.y + ((b.y - a.y) / d) * 5.2 + (e.state === 'swim' ? Math.sin(this.worldTime * 9 - i * 0.65) * 0.45 : 0);
  }
}
