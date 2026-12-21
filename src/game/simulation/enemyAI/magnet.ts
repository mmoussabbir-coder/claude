// AI and behaviour of the "magnet" enemy.
// Returns true when the shared steps (conveyor push, contact damage) must be skipped.

import { TILE_SIZE } from '../../types';
import type { GameSimulation, EnemyEntity } from '../../simulation';
import { clamp } from '../helpers';

export function updateMagnet(this: GameSimulation, e: EnemyEntity, dt: number, isAlerted: boolean): boolean {
  const p = this.nearestLivingPlayer(e.x, e.y);
  // Unit M-11: Dipole Magnet — Balanced 440px Pull -> Repulse Blast -> Generous 1.25s Cyan Counter Window
  e.rotorAngle += dt * (e.state === 'attract' ? 8.0 : e.state === 'repulse' ? 1.5 : 2.6);
  e.ringAngle2 -= dt * (e.state === 'attract' ? 6.4 : 2.0);
  const dx = p.x - e.x;
  const dy = p.y - e.y;
  const dist = Math.hypot(dx, dy);
  const detectRange = isAlerted ? 540 : 440;

  if (e.state === 'active') {
    e.shellOpen += (0 - e.shellOpen) * Math.min(1, dt * 7);
    if (isAlerted) {
      const tx = e.alertTargetX;
      const ty = Math.max(TILE_SIZE * 1.8, e.alertTargetY - 46);
      const tdx = tx - e.x;
      const tdy = ty - e.y;
      const td = Math.hypot(tdx, tdy);
      if (td > 40) {
        const nx = e.x + (tdx / td) * Math.min(td, 130 * dt);
        const ny = e.y + (tdy / td) * Math.min(td, 130 * dt);
        this.movePosSlide(e, nx, ny, 16);
      }
    } else {
      const [mx, my] = this.moveTowards2D(
        e.x,
        e.y,
        e.x,
        e.baseY + Math.sin(this.worldTime * 2.4 + e.baseX * 0.01) * 12,
        5,
        150,
        dt
      );
      this.movePosSlide(e, mx, my, 16);
    }
    e.timer -= dt;
    if (e.timer <= 0 && dist < detectRange && (isAlerted || this.hasLineOfSight(e.x, e.y, p.x, p.y))) {
      e.state = 'attract';
      e.timer = 1.75;
      if (dist < 680) this.audio?.magnetPull();
    }
  } else if (e.state === 'attract') {
    e.shellOpen += (-5 - e.shellOpen) * Math.min(1, dt * 10);
    e.timer -= dt;
    // Emit inward magnetic spark stream toward dipole core (only with LOS!)
    const hasLosMag = this.hasLineOfSight(e.x, e.y, p.x, p.y);
    if (dist < 440 && hasLosMag && Math.random() < 0.55) {
      this.spawnParticles(p.x, p.y, 1, '#ff2a85', 145, 0.25, 3.0, 0);
    }
    // Pull nearby undocked crates smoothly toward M-11
    for (const cr of this.crates) {
      if (cr.dockedPlateId) continue;
      const cdx = cr.x - e.x;
      const cdy = cr.y - e.y;
      const cd = Math.hypot(cdx, cdy);
      if (cd > 36 && cd < 420 && this.hasLineOfSight(e.x, e.y, cr.x, cr.y)) {
        const cRatio = clamp(1 - cd / 440, 0.3, 1);
        cr.vx -= (cdx / cd) * 1050 * cRatio * dt;
        cr.vy -= (cdy / cd) * (cr.floating ? 920 : 720) * cRatio * dt;
      }
    }
    if (e.timer <= 0) {
      if (dist < 480 && (isAlerted || hasLosMag)) {
        e.state = 'repulse';
        e.timer = 1.25; // Fair cyan counter-Dash window!
        // Moderate radial magnetic repulse blast pushes player back without excessive knockback
        if (dist < 290 && hasLosMag && p.dashTimer <= 0 && p.slingshotTimer <= 0) {
          const dSafe = Math.max(1, dist);
          const blast = clamp(1.12 - dist / 340, 0.48, 1.0);
          p.vx = (dx / dSafe) * 490 * blast;
          p.vy = (dy / dSafe) * 280 * blast - 210 * p.gravDir;
          p.grounded = false;
          this.trauma = Math.min(1, this.trauma + 0.32);
        }
        for (const cr of this.crates) {
          if (cr.dockedPlateId) continue;
          const cdx = cr.x - e.x;
          const cdy = cr.y - e.y;
          const cd = Math.hypot(cdx, cdy);
          if (cd > 1 && cd < 300) {
            cr.vx += (cdx / cd) * 440;
            cr.vy += (cdy / cd) * 240 - 150;
          }
        }
        this.enemyWaves.push({
          x: e.x,
          y: e.y,
          r: 18,
          maxR: 260,
          color: '#38f9d7',
          speed: 440,
          alpha: 0.92,
          pushForce: 460,
        });
        this.spawnParticles(e.x, e.y, 20, '#38f9d7', 230, 0.42, 3.4, 0);
        if (dist < 680) this.audio?.magnetRepulse();
      } else {
        // Player stayed outside engagement range -> reset armored cleanly
        e.state = 'active';
        e.timer = 1.55;
      }
    }
  } else if (e.state === 'repulse') {
    // Depolarized open cyan dipole core! Counter-Dash punish window!
    e.shellOpen += (12 - e.shellOpen) * Math.min(1, dt * 13);
    e.timer -= dt;
    if (e.timer <= 0) {
      e.state = 'active';
      e.timer = 1.75;
    }
  }
  return false;
}
