// How the "cutter" enemy moves and attacks. What touches it, and what a dash does to it, is in zones.ts.

import type { EnemyEntity, GameSimulation } from '../../simulation';
import { clamp } from '../helpers';
import { calm, haste, warned } from './common';

const PATROL = 125;
const RUSH = 640;
const WARNING = 0.5;

/** A saw on its line, floor or ceiling, that it never leaves. Sees her near the line: spins up, tears along it, then sticks: strike it then. */
export function updateCutter(this: GameSimulation, e: EnemyEntity, dt: number, alerted: boolean): void {
  const p = this.nearestLivingPlayer(e.x, e.y);
  e.bladeAngle += dt * e.bladeSpeed * e.facing;
  const turn = (speed: number, spread: number) => {
    const k = Math.min(1, dt * 9);
    e.bladeSpeed += (speed - e.bladeSpeed) * k;
    e.bladeSpread += (spread - e.bladeSpread) * k;
    e.shellOpen += (Math.max(0, spread) - e.shellOpen) * k;
  };
  e.y = e.baseY;
  if (e.ribbon.length > 0 && e.state !== 'slash') e.ribbon.pop();
  if (e.state === 'arm') {
    turn(30, -2.5);
    if (warned(e, dt * haste(alerted), WARNING)) {
      e.state = 'slash';
      e.chargeAmt = 0;
      e.ribbon = [{ x: e.x, y: e.y }];
      this.audio?.cutterSlash();
    }
  } else if (e.state === 'slash') {
    turn(34, -2);
    const to = e.strikeTarget?.x ?? e.x;
    const left = to - e.x;
    const go = Math.min(Math.abs(left), RUSH * dt);
    e.x += Math.sign(left) * go;
    e.ribbon.unshift({ x: e.x, y: e.y });
    if (e.ribbon.length > 16) e.ribbon.pop();
    if (Math.abs(left) <= go + 0.5) {
      calm(e, 'overheat', 1.05);
      e.slashTarget = null;
      this.addShockwave(e.x, e.y, 76, '#38f9d7', 340);
      this.spawnParticles(e.x, e.y, 12, '#38f9d7', 160, 0.35, 3, 20);
    }
  } else if (e.state === 'overheat') {
    turn(0, 11);
    e.timer -= dt;
    if (e.timer <= 0) calm(e, 'active', 0.8);
  } else {
    turn(6.4, 0);
    e.timer -= dt;
    if (alerted && Math.abs(e.alertTargetX - e.x) > 20) e.facing = e.alertTargetX >= e.x ? 1 : -1;
    e.x += e.facing * PATROL * (alerted ? 1.5 : 1) * dt;
    if (e.x <= e.homeMinX) e.facing = 1;
    if (e.x >= e.homeMaxX) e.facing = -1;
    e.x = clamp(e.x, e.homeMinX, e.homeMaxX);
    e.vx = e.facing * PATROL;
    const dx = p.x - e.x;
    const away = (e.y - p.y) * e.surface;
    if (e.timer <= 0 && Math.abs(dx) < 320 && Math.abs(dx) > 10 && away > -40 && away < 120 && this.hasLineOfSight(e.x, e.y, p.x, p.y)) {
      e.state = 'arm';
      e.timer = WARNING;
      e.facing = dx >= 0 ? 1 : -1;
      const x = clamp(e.x + e.facing * 420, e.homeMinX, e.homeMaxX);
      e.strikeTarget = { x, y: e.y };
      e.slashTarget = { x, y: e.y, surf: e.surface };
      this.audio?.cutterArm();
    }
  }
}
