// How the "alarm" enemy moves and attacks. What touches it, and what a dash does to it, is in zones.ts.

import type { EnemyEntity, GameSimulation } from '../../simulation';
import { calm, warned } from './common';

const WARNING = 0.55;
const RING = 2.15;
const REACH = 960;

/** Flies to and fro and looks around with a cone of light. Sees her: it rings, and every enemy around comes, faster. Silence it first. */
export function updateAlarm(this: GameSimulation, e: EnemyEntity, dt: number, _alerted: boolean): void {
  const p = this.nearestLivingPlayer(e.x, e.y);
  const dx = p.x - e.x;
  const dy = p.y - e.y;
  const dist = Math.hypot(dx, dy);
  const shell = (to: number) => (e.shellOpen += (to - e.shellOpen) * Math.min(1, dt * 8));
  e.rotorAngle += dt * (e.state === 'alarm' ? 14 : 7.5);
  if (e.state === 'active') {
    shell(0);
    e.waveTimer += dt;
    this.movePosSlide(e, e.baseX + Math.sin(e.waveTimer * 0.95) * 110, e.baseY + Math.sin(e.waveTimer * 1.9) * 18, 16);
    e.aimAngle = Math.PI / 2 + Math.sin(e.waveTimer * 1.25) * 0.46;
    e.facing = Math.cos(e.waveTimer * 0.95) >= 0 ? 1 : -1;
    if (dist < 360 && dy > -18 && Math.abs(this.angleDiff(Math.atan2(dy, dx), e.aimAngle)) < 0.5 && this.hasLineOfSight(e.x, e.y, p.x, p.y)) {
      e.state = 'lock';
      e.timer = WARNING;
      this.audio?.alarmPing();
    }
    return;
  }
  e.aimAngle = Math.atan2(dy, dx);
  if (e.state === 'lock') {
    shell(3);
    if (!warned(e, dt, WARNING)) return;
    e.state = 'alarm';
    e.timer = RING;
    e.chargeAmt = 0;
    e.fireCooldown = 0;
  }
  shell(10);
  e.timer -= dt;
  e.fireCooldown -= dt;
  if (e.fireCooldown <= 0) {
    e.fireCooldown = 0.48;
    const called = this.enemies.filter((a) => a.alive && a.id !== e.id && a.kind !== 'parasite' && Math.hypot(a.x - e.x, a.y - e.y) <= REACH);
    for (const a of called) {
      a.alertedTimer = Math.max(a.alertedTimer, 6);
      a.alertTargetX = p.x;
      a.alertTargetY = p.y;
    }
    e.alarmRelayTargets = called.map((a) => ({ x: a.x, y: a.y }));
    this.enemyWaves.push({ x: e.x, y: e.y, r: 16, maxR: 280, color: '#ff2a78', speed: 350, alpha: 0.92, pushForce: 0 });
    if (dist < 680) this.audio?.alarmWave();
  }
  if (e.timer <= 0) {
    calm(e, 'active', 0);
    e.alarmRelayTargets = [];
  }
}
