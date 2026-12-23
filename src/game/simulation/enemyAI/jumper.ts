// How the "jumper" enemy moves and attacks. What touches it, and what a dash does to it, is in zones.ts.

import { TILE_SIZE } from '../../types';
import type { EnemyEntity, GameSimulation } from '../../simulation';
import { clamp } from '../helpers';
import { calm, haste, warned } from './common';

const WARNING = 0.6;
const RISE = 560;
const FALL = 1280;
/** From the take-off to the same height again. */
const AIR = (2 * RISE) / FALL;
const REACH = 210;

/** The nearest point to her that it can land on, at its own height: it never throws itself into a pit. */
function landing(sim: GameSimulation, e: EnemyEntity, toX: number): number {
  const dir = toX >= e.x ? 1 : -1;
  const row = Math.round(e.floorY / TILE_SIZE);
  for (let d = Math.min(REACH, Math.abs(toX - e.x)); d > 8; d -= 8) {
    const x = e.x + dir * d;
    const c0 = Math.floor((x - 14) / TILE_SIZE);
    const c1 = Math.floor((x + 14) / TILE_SIZE);
    if (sim.isTileSolid(c0, row, false) && sim.isTileSolid(c1, row, false) && sim.isCircleFree(x, e.floorY - 22, 15)) return x;
  }
  return e.x;
}

/** Crouches, shows where it will land, jumps there. */
export function updateJumper(this: GameSimulation, e: EnemyEntity, dt: number, alerted: boolean): void {
  const p = this.nearestLivingPlayer(e.x, e.y);
  const quick = haste(alerted);
  const ease = Math.min(1, dt * 11);
  const shape = (sx: number, sy: number) => {
    e.scaleX += (sx - e.scaleX) * ease;
    e.scaleY += (sy - e.scaleY) * ease;
  };
  if (e.state === 'charge') {
    const done = warned(e, dt * quick, WARNING);
    e.scaleX = 1 + e.chargeAmt * 0.2;
    e.scaleY = 1 - e.chargeAmt * 0.2;
    if (!done) return;
    const to = e.strikeTarget?.x ?? e.x;
    e.state = 'air';
    e.chargeAmt = 0;
    e.vx = (to - e.x) / AIR;
    e.vy = -RISE;
    e.scaleX = 0.8;
    e.scaleY = 1.24;
    e.launchRibbonAlpha = 1;
    this.addShockwave(e.x, e.y + 20, 56, '#e879f9', 260);
    this.audio?.jumperLeap(clamp((e.x - p.x) / 640, -1, 1) * 0.8);
  } else if (e.state === 'air') {
    e.vy = Math.min(740, e.vy + FALL * dt);
    shape(0.86, 1.16);
    const nx = e.x + e.vx * dt;
    if (this.isTileSolid(Math.floor((nx + Math.sign(e.vx) * 20) / TILE_SIZE), Math.floor(e.y / TILE_SIZE), false)) e.vx = 0;
    else e.x = nx;
    const ny = e.y + e.vy * dt;
    const col = Math.floor(e.x / TILE_SIZE);
    const foot = Math.floor((ny + 22) / TILE_SIZE);
    if (e.vy < 0 && this.isTileSolid(col, Math.floor((ny - 22) / TILE_SIZE), false)) e.vy = 20;
    else if (e.vy > 0 && this.isTileSolid(col, foot, false)) {
      e.y = foot * TILE_SIZE - 22;
      e.floorY = foot * TILE_SIZE;
      e.vx = e.vy = 0;
      calm(e, 'land', 0.28);
      e.hackCyanWindowTimer = 1.35;
      e.scaleX = 1.26;
      e.scaleY = 0.76;
      this.addShockwave(e.x, e.floorY, 50, '#4ef2d2', 240);
    } else e.y = ny;
  } else {
    shape(1, 1);
    e.timer -= dt * quick;
    if (e.state === 'land') {
      if (e.timer <= 0) calm(e, 'active', 0.8);
      return;
    }
    const tx = alerted ? e.alertTargetX : p.x;
    const ty = alerted ? e.alertTargetY : p.y;
    if (!alerted && !this.hasLineOfSight(e.x, e.y, p.x, p.y)) return;
    if (Math.abs(tx - e.x) > 12) e.facing = tx >= e.x ? 1 : -1;
    if (e.timer <= 0 && Math.hypot(tx - e.x, ty - e.y) < (alerted ? 900 : 440)) {
      e.state = 'charge';
      e.timer = WARNING;
      e.strikeTarget = { x: landing(this, e, tx), y: e.floorY };
    }
  }
}
