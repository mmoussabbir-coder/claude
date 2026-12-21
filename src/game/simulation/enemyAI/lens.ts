// AI and behaviour of the "lens" enemy.
// Returns true when the shared steps (conveyor push, contact damage) must be skipped.

import { TILE_SIZE } from '../../types';
import type { GameSimulation, EnemyEntity } from '../../simulation';

export function updateLens(this: GameSimulation, e: EnemyEntity, dt: number, isAlerted: boolean): boolean {
  const p = this.nearestLivingPlayer(e.x, e.y);
  // Unit L-14: Refracting Prism — Idle Orbit -> Align (0.40s track + 0.28s HARD LOCK!) -> Fire (Fast 480px 0.72 rad/s sweep) -> Overheat
  const dx = p.x - e.x;
  const dy = p.y - e.y;
  const dist = Math.hypot(dx, dy);
  e.rotorAngle += dt * 1.45;
  this.movePosSlide(e, e.x, e.baseY + Math.sin(this.worldTime * 2.2 + e.baseX * 0.01) * 8, 16);

  const buildBeam = (baseExitAng: number, sweepOffset: number) => {
    if (e.mirrors.length < 2) return;
    const m0 = e.mirrors[0];
    const m1 = e.mirrors[1];
    const exitAng = baseExitAng + sweepOffset;
    const endRaw = this.raycastSolid(m1.x, m1.y, exitAng, 480);
    const endPt = this.clipRayAgainstShieldBulwarks(m1.x, m1.y, endRaw.x, endRaw.y);
    e.beamSegments = [
      { x1: e.x, y1: e.y, x2: m0.x, y2: m0.y },
      { x1: m0.x, y1: m0.y, x2: m1.x, y2: m1.y },
      { x1: m1.x, y1: m1.y, x2: endPt.x, y2: endPt.y },
    ];
    // Orient mirror normals to bisect incoming/outgoing rays
    const in0 = Math.atan2(e.y - m0.y, e.x - m0.x);
    const out0 = Math.atan2(m1.y - m0.y, m1.x - m0.x);
    m0.rot = (in0 + out0) * 0.5 + Math.PI * 0.5;
    const in1 = Math.atan2(m0.y - m1.y, m0.x - m1.x);
    m1.rot = (in1 + exitAng) * 0.5 + Math.PI * 0.5;
  };

  if (e.state === 'active') {
    e.shellOpen += (0 - e.shellOpen) * Math.min(1, dt * 8);
    e.beamSegments = [];
    e.aimLocked = false;
    if (isAlerted) {
      const tx = e.alertTargetX;
      const ty = Math.max(TILE_SIZE * 1.8, e.alertTargetY - 78);
      const tdx = tx - e.x;
      const tdy = ty - e.y;
      const td = Math.hypot(tdx, tdy);
      if (td > 65) {
        const nx = e.x + (tdx / td) * Math.min(td, 155 * dt);
        const ny = e.y + (tdy / td) * Math.min(td, 155 * dt);
        const prevY = e.y;
        this.movePosSlide(e, nx, ny, 16);
        if (e.y !== prevY) e.baseY = e.y;
      }
    }
    for (let i = 0; i < e.mirrors.length; i++) {
      const a = e.rotorAngle + i * Math.PI;
      const rawTx = e.x + Math.cos(a) * 66;
      const rawTy = e.y + Math.sin(a) * 44;
      const mRay = this.raycastSolid(e.x, e.y, Math.atan2(rawTy - e.y, rawTx - e.x), Math.hypot(rawTx - e.x, rawTy - e.y));
      e.mirrors[i].x += (mRay.x - e.mirrors[i].x) * Math.min(1, dt * 7);
      e.mirrors[i].y += (mRay.y - e.mirrors[i].y) * Math.min(1, dt * 7);
      e.mirrors[i].rot = a + Math.PI * 0.5;
      e.mirrors[i].locked = false;
    }
    e.timer -= dt;
    if (e.timer <= 0 && dist < (isAlerted ? 580 : 440) && (isAlerted || this.hasLineOfSight(e.x, e.y, p.x, p.y))) {
      e.state = 'align';
      e.timer = 0.68; // Snappy 0.40s mirror alignment -> 0.28s HARD LOCK before firing!
      e.aimLocked = false;
      e.patternIndex = (e.patternIndex + 1) % 2;
      const dir = dx >= 0 ? 1 : -1;
      const sign = e.patternIndex === 0 ? 1 : -1;
      const r0 = this.raycastSolid(e.x, e.y, Math.atan2(sign * -76, dir * 88), 115);
      const r1 = this.raycastSolid(e.x, e.y, Math.atan2(sign * 68, dir * 104), 135);
      if (e.mirrors.length >= 2) {
        e.mirrors[0].tx = r0.x;
        e.mirrors[0].ty = r0.y;
        e.mirrors[1].tx = r1.x;
        e.mirrors[1].ty = r1.y;
        e.strikeAngle = Math.atan2(p.y - r1.y, p.x - r1.x) - 0.22;
      }
      if (dist < 650) this.audio?.lensAlign();
    }
  } else if (e.state === 'align') {
    e.shellOpen += (2 - e.shellOpen) * Math.min(1, dt * 8);
    for (const m of e.mirrors) {
      const [mx, my] = this.moveTowards2D(m.x, m.y, m.tx, m.ty, 13, 380, dt);
      m.x = mx;
      m.y = my;
      m.locked = true;
    }
    // Track player close offset during first 0.40s, then HARD LOCK exit angle for final 0.28s!
    if (e.timer > 0.28) {
      if (e.mirrors.length >= 2) {
        const m1 = e.mirrors[1];
        e.strikeAngle = Math.atan2(p.y - m1.y, p.x - m1.x) - 0.22;
      }
    } else if (!e.aimLocked) {
      e.aimLocked = true;
      if (dist < 650) this.audio?.blinkerPing();
    }
    buildBeam(e.strikeAngle, 0);
    e.timer -= dt;
    if (e.timer <= 0) {
      e.state = 'fire';
      e.timer = 0.96;
      e.aimAngle = 0; // Starts right on the locked preview line & sweeps rapidly across player's axis!
      if (dist < 650) this.audio?.lensFire();
    }
  } else if (e.state === 'fire') {
    e.shellOpen += (4 - e.shellOpen) * Math.min(1, dt * 8);
    e.aimAngle += dt * 0.72;
    buildBeam(e.strikeAngle, e.aimAngle);
    // Point-to-segment lethal check against non-dashing player
    if (p.dashTimer <= 0 && p.invuln <= 0) {
      for (const seg of e.beamSegments) {
        if (this.distPointToSegment(p.x, p.y, seg.x1, seg.y1, seg.x2, seg.y2) < 16) {
          this.damagePlayer(false, p);
          break;
        }
      }
    }
    e.timer -= dt;
    if (e.timer <= 0) {
      e.state = 'overheat';
      e.timer = 1.12;
      e.aimLocked = false;
      e.beamSegments = [];
      for (const m of e.mirrors) m.locked = false;
      this.addShockwave(e.x, e.y, 82, '#38f9d7', 350);
    }
  } else if (e.state === 'overheat') {
    e.shellOpen += (11 - e.shellOpen) * Math.min(1, dt * 9);
    for (let i = 0; i < e.mirrors.length; i++) {
      const a = e.rotorAngle * 0.5 + i * Math.PI;
      e.mirrors[i].x += (e.x + Math.cos(a) * 86 - e.mirrors[i].x) * Math.min(1, dt * 5);
      e.mirrors[i].y += (e.y + Math.sin(a) * 58 - e.mirrors[i].y) * Math.min(1, dt * 5);
    }
    e.timer -= dt;
    if (e.timer <= 0) {
      e.state = 'active';
      e.timer = 1.15;
    }
  }
  return false;
}
