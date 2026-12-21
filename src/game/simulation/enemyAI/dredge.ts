// AI and behaviour of the "dredge" enemy.
// Returns true when the shared steps (conveyor push, contact damage) must be skipped.

import { TILE_SIZE } from '../../types';
import type { GameSimulation, EnemyEntity } from '../../simulation';
import { clamp } from '../helpers';

export function updateDredge(this: GameSimulation, e: EnemyEntity, dt: number, _isAlerted: boolean): boolean {
  const p = this.nearestLivingPlayer(e.x, e.y);
  const edt = dt;
  // UNIT D-30 · DREDGE (Sub-Surface Hydrodynamic Shark + Ballistic Breaches + Depth Mines)
  const alerted = e.alertedTimer > 0;
  const trackX = alerted ? e.alertTargetX : p.x;
  const trackY = alerted ? e.alertTargetY : p.y;
  const dxP = trackX - e.x;
  const dyP = trackY - e.y;
  const distP = Math.hypot(dxP, dyP);
  const phase = Math.max(0, 4 - e.hp);

  const dredgeLos = this.hasLineOfSight(e.x, e.dredgeSurfaceY - e.surface * 18, p.x, p.y);
  e.dredgeCritFlash = Math.max(0, e.dredgeCritFlash - edt * 1.8);

  const spawnDredgeSplash = (cx: number, surfY: number, surfDir: 1 | -1) => {
    const spd = 310 + phase * 36;
    e.dredgeSplashWaves.push(
      { x: cx - 16, y: surfY - surfDir * 8, vx: -spd, gDir: surfDir, life: 1.05, maxLife: 1.05, pts: [] },
      { x: cx + 16, y: surfY - surfDir * 8, vx: spd, gDir: surfDir, life: 1.05, maxLife: 1.05, pts: [] }
    );
  };

  const scoreDredgeCrit = (viaSlam: boolean) => {
    e.hp -= 1;
    e.hitFlash = 0.24;
    e.dredgeCritFlash = 1.0;
    e.invulnTimer = 0.42;
    e.state = 'stun_recover';
    e.timer = 0.72;
    e.vx = 0;
    e.vy = 0;
    e.dredgeFinVel += 380;
    e.dredgeTailVel += 260;
    e.dredgeSplashWaves = [];
    e.dredgeCrossBlasts = [];

    this.hitstop = 0.08;
    this.trauma = Math.min(1, this.trauma + 0.68);
    this.audio?.dredgeCrit();
    this.addShockwave(e.x, e.y, 155, '#38f9d7', 480);
    this.spawnParticles(e.x, e.y, 30, '#38f9d7', 270, 0.5, 4.0, 0);
    this.spawnParticles(e.x, e.y, 14, '#ff3cac', 220, 0.38, 3.2, 0);

    if (e.hp <= 0) {
      e.alive = false;
      e.koTimer = 0.45;
      this.score += 800;
      this.audio?.destroy();
      this.addShockwave(e.x, e.y, 230, '#38f9d7', 540);
      this.showToast('Unit D-30 DREDGE neutralized! (+800)');
    } else {
      this.showToast(
        viaSlam
          ? `ÉCRASEMENT CRITIQUE ! D-30 fracassé (${e.hp}/${e.maxHp} HP)`
          : `INTERCEPTION CRITIQUE ! Quille D-30 tranchée (${e.hp}/${e.maxHp} HP)`
      );
    }
  };

  const tgtTail = e.state === 'frozen_air' ? 0 : Math.sin(this.worldTime * (e.state === 'breach' ? 14 : 7.5)) * 5.2;
  const tgtFin = e.state === 'frozen_air' ? 4.8 : e.state === 'stun_recover' ? 6.5 : 0;
  e.dredgeTailVel += ((tgtTail - e.dredgeTailWag) * 180 - e.dredgeTailVel * 10) * edt;
  e.dredgeTailWag = clamp(e.dredgeTailWag + e.dredgeTailVel * edt, -10, 10);
  e.dredgeFinVel += ((tgtFin - e.dredgeFinFlare) * 210 - e.dredgeFinVel * 12) * edt;
  e.dredgeFinFlare = clamp(e.dredgeFinFlare + e.dredgeFinVel * edt, -4, 12);

  if (e.state === 'swim') {
    const swimSpd = 195 + phase * 26;
    if (Math.abs(e.vx) < 40) e.vx = e.facing * swimSpd;
    else e.vx = Math.sign(e.vx) * swimSpd;
    e.x += e.vx * edt;
    if (e.x <= e.homeMinX) {
      e.x = e.homeMinX;
      e.vx = Math.abs(swimSpd);
    } else if (e.x >= e.homeMaxX) {
      e.x = e.homeMaxX;
      e.vx = -Math.abs(swimSpd);
    }
    e.facing = e.vx >= 0 ? 1 : -1;
    e.y = e.dredgeSurfaceY + e.surface * 8;
    e.dredgeAngle = e.vx >= 0 ? 0 : Math.PI;
    e.dredgeFlipY = e.surface > 0 ? (e.vx >= 0 ? 1 : -1) : e.vx >= 0 ? -1 : 1;

    e.dredgeTrail.unshift({ x: e.x, y: e.dredgeSurfaceY - e.surface * 3 });
    if (e.dredgeTrail.length > 10) e.dredgeTrail.pop();

    // Drop Depth Mines periodically while patrolling near player (with LOS or alerted)
    if ((distP < 540 && dredgeLos) || alerted) {
      e.dredgeMineTimer -= edt;
      if (e.dredgeMineTimer <= 0 && e.dredgeMines.length < 2) {
        e.dredgeMineTimer = Math.max(1.7, 2.5 - phase * 0.2);
        const mStartY = e.dredgeSurfaceY - e.surface * 22;
        const targetX = clamp((e.x + trackX) * 0.5, e.homeMinX + 24, e.homeMaxX - 24);
        const targetY =
          e.dredgeOppSurfaceY !== null
            ? (e.dredgeSurfaceY + e.dredgeOppSurfaceY) * 0.5 + (Math.random() - 0.5) * 44
            : e.dredgeSurfaceY - e.surface * 105;
        e.dredgeMines.push({
          x: e.x,
          y: mStartY,
          vx: (targetX - e.x) * 1.35,
          vy: (targetY - mStartY) * 1.35,
          rot: 0,
          state: 'HOSTILE',
          timer: 3.1,
          maxTimer: 3.1,
          freezeTimer: 0,
          freezeMax: 2.9,
          life: 3.1,
          trail: [],
        });
      }
    }

    e.timer -= edt;
    if (e.timer <= 0 && ((distP < 500 && dredgeLos) || alerted)) {
      e.state = 'telegraph';
      e.dredgeTelegraphMax = Math.max(0.42, 0.56 - phase * 0.04);
      e.timer = e.dredgeTelegraphMax;
      e.dredgeTelegraphX = clamp(trackX, e.homeMinX + 24, e.homeMaxX - 24);
      e.dredgeBreachChainLeft = phase === 0 ? 1 : phase <= 2 ? 2 : 3;
      this.audio?.dredgeSonar();
    }
  } else if (e.state === 'telegraph') {
    e.x += clamp((e.dredgeTelegraphX - e.x) * 6.5, -240, 240) * edt;
    e.y = e.dredgeSurfaceY + e.surface * 9;
    e.timer -= edt;
    if (e.timer <= 0) {
      e.state = 'breach';
      const breachSpd = 540 + phase * 48;
      const leadX = clamp(trackX - e.x, -180, 180);
      e.vx = leadX * 1.35;
      e.vy = -e.surface * breachSpd;
      e.dredgeFinVel += 180;
      e.dredgeTrail = [{ x: e.x, y: e.y }];
      spawnDredgeSplash(e.x, e.dredgeSurfaceY, e.surface);
      this.spawnParticles(e.x, e.dredgeSurfaceY, 16, '#ff3cac', 200, 0.34, 3.2, 160);
      this.audio?.dredgeBreach(phase >= 2);
    }
  } else if (e.state === 'breach') {
    // Mild ballistic gravity pulling back toward host surface if no ceiling above
    const gravPull = e.dredgeOppSurfaceY === null ? 720 * e.surface : 210 * e.surface;
    e.vy += gravPull * edt;
    e.x += e.vx * edt;
    e.y += e.vy * edt;
    const colB = Math.floor(e.x / TILE_SIZE);
    const rowB = Math.floor(e.y / TILE_SIZE);
    if (this.isTileSolid(colB, rowB, false)) {
      // Re-check whether we plunged into a ceiling/floor surface
      e.vx *= -0.5;
    }
    e.dredgeAngle = Math.atan2(e.vy, e.vx || 1);
    e.dredgeFlipY = Math.cos(e.dredgeAngle) < 0 ? -1 : 1;
    e.dredgeTrail.unshift({ x: e.x, y: e.y });
    if (e.dredgeTrail.length > 13) e.dredgeTrail.pop();

    // Detect plunge into opposite solid surface OR dive back into origin surface
    const reachedOpp =
      e.dredgeOppSurfaceY !== null &&
      ((e.surface > 0 && e.vy < 0 && e.y <= e.dredgeOppSurfaceY + 10) ||
        (e.surface < 0 && e.vy > 0 && e.y >= e.dredgeOppSurfaceY - 10));
    const returnedHome =
      (e.surface > 0 && e.vy > 0 && e.y >= e.dredgeSurfaceY - 6) ||
      (e.surface < 0 && e.vy < 0 && e.y <= e.dredgeSurfaceY + 6);

    if (reachedOpp || returnedHome) {
      if (reachedOpp && e.dredgeOppSurfaceY !== null) {
        const oldSurfY = e.dredgeSurfaceY;
        e.dredgeSurfaceY = e.dredgeOppSurfaceY;
        e.dredgeOppSurfaceY = oldSurfY;
        e.surface = (e.surface * -1) as 1 | -1;
      }
      e.y = e.dredgeSurfaceY + e.surface * 8;
      e.floorY = e.dredgeSurfaceY;
      e.x = clamp(e.x, e.homeMinX, e.homeMaxX);
      e.vy = 0;
      spawnDredgeSplash(e.x, e.dredgeSurfaceY, e.surface);
      this.audio?.dredgeDive();
      e.dredgeBreachChainLeft -= 1;
      if (e.dredgeBreachChainLeft > 0) {
        e.state = 'telegraph';
        e.dredgeTelegraphMax = Math.max(0.36, 0.48 - phase * 0.03);
        e.timer = e.dredgeTelegraphMax;
        e.dredgeTelegraphX = clamp(trackX, e.homeMinX + 24, e.homeMaxX - 24);
        this.audio?.dredgeSonar();
      } else {
        e.state = 'swim';
        e.returnGraceTimer = 0.45;
        e.timer = Math.max(0.9, 1.45 - phase * 0.14);
        e.vx = (dxP >= 0 ? 1 : -1) * (195 + phase * 26);
      }
    }
  } else if (e.state === 'frozen_air') {
    e.vx = 0;
    e.vy = 0;
    e.dredgeFreezeTimer -= edt;
    if (e.dredgeFreezeTimer <= 0) {
      // Thaw and dive back into host surface
      e.state = 'breach';
      e.dredgeBreachChainLeft = 1;
      e.vy = e.surface * 420;
      e.vx = (dxP >= 0 ? 1 : -1) * 90;
    }
  } else if (e.state === 'magnet_slam') {
    e.y += e.vy * edt;
    e.dredgeTrail.unshift({ x: e.x, y: e.y });
    if (e.dredgeTrail.length > 14) e.dredgeTrail.pop();
    const hitOwn =
      (e.dredgeSlamDirY > 0 && e.surface === 1 && e.y >= e.dredgeSurfaceY - 12) ||
      (e.dredgeSlamDirY < 0 && e.surface === -1 && e.y <= e.dredgeSurfaceY + 12);
    const hitOpp =
      e.dredgeOppSurfaceY !== null &&
      ((e.dredgeSlamDirY < 0 && e.surface === 1 && e.y <= e.dredgeOppSurfaceY + 12) ||
        (e.dredgeSlamDirY > 0 && e.surface === -1 && e.y >= e.dredgeOppSurfaceY - 12));
    const colS = Math.floor(e.x / TILE_SIZE);
    const rowS = Math.floor((e.y + e.dredgeSlamDirY * 16) / TILE_SIZE);
    if (hitOwn || hitOpp || this.isTileSolid(colS, rowS, false)) {
      if (hitOpp && e.dredgeOppSurfaceY !== null && !hitOwn) {
        const oldY = e.dredgeSurfaceY;
        e.dredgeSurfaceY = e.dredgeOppSurfaceY;
        e.dredgeOppSurfaceY = oldY;
        e.surface = (e.surface * -1) as 1 | -1;
      }
      e.y = e.dredgeSurfaceY - e.surface * 10;
      scoreDredgeCrit(true);
    }
  } else if (e.state === 'stun_recover') {
    e.timer -= edt;
    const [, ry] = this.moveTowards2D(e.x, e.y, e.x, e.dredgeSurfaceY + e.surface * 8, 4.8, 175, edt);
    e.y = ry;
    if (e.timer <= 0) {
      e.state = 'swim';
      e.returnGraceTimer = 0.45;
      e.timer = Math.max(0.85, 1.3 - phase * 0.12);
      e.vx = (dxP >= 0 ? 1 : -1) * (195 + phase * 26);
    }
  }

  // Update Cross Blasts
  for (let i = e.dredgeCrossBlasts.length - 1; i >= 0; i--) {
    const cb = e.dredgeCrossBlasts[i];
    cb.life -= edt;
    if (
      !cb.isCyan &&
      cb.life > cb.maxLife * 0.45 &&
      p.dashTimer <= 0 &&
      this.hasLineOfSight(cb.x, cb.y, p.x, p.y) &&
      ((Math.abs(p.x - cb.x) < 74 && Math.abs(p.y - cb.y) < 18) ||
        (Math.abs(p.y - cb.y) < 74 && Math.abs(p.x - cb.x) < 18))
    ) {
      this.damagePlayer(false, p);
    }
    if (cb.life <= 0) e.dredgeCrossBlasts.splice(i, 1);
  }

  // Update Surface Splash Waves
  for (let i = e.dredgeSplashWaves.length - 1; i >= 0; i--) {
    const sw = e.dredgeSplashWaves[i];
    sw.x += sw.vx * edt;
    sw.life -= edt;
    sw.pts.unshift({ x: sw.x, y: sw.y });
    if (sw.pts.length > 8) sw.pts.pop();
    const sc = Math.floor(sw.x / TILE_SIZE);
    const sr = Math.floor(sw.y / TILE_SIZE);
    if (Math.hypot(p.x - sw.x, p.y - sw.y) < 20 && p.dashTimer <= 0) {
      this.damagePlayer(false, p);
      e.dredgeSplashWaves.splice(i, 1);
      continue;
    }
    const dynSplashHit = this.checkDynamicOrThinPointHit(sw.x, sw.y, 4);
    if (sw.life <= 0 || this.isTileSolid(sc, sr, false) || dynSplashHit.hit) {
      if (dynSplashHit.hit) this.emitBlockSparks(sw.x, sw.y, dynSplashHit.color);
      e.dredgeSplashWaves.splice(i, 1);
    }
  }

  // Update Depth Mines
  for (let i = e.dredgeMines.length - 1; i >= 0; i--) {
    const m = e.dredgeMines[i];
    m.rot += edt * (m.state === 'FROZEN' ? 0.5 : 2.6);
    if (m.state === 'HOSTILE') {
      m.x += m.vx * edt;
      m.y += m.vy * edt;
      m.vx *= Math.exp(-edt * 2.2);
      m.vy *= Math.exp(-edt * 2.2);
      m.timer -= edt;
      if (m.timer <= 0 || Math.hypot(p.x - m.x, p.y - m.y) < 24) {
        e.dredgeCrossBlasts.push({ x: m.x, y: m.y, life: 0.34, maxLife: 0.34, isCyan: false });
        this.audio?.dredgeMineBlast(false);
        this.spawnParticles(m.x, m.y, 16, '#ff3cac', 220, 0.38, 3.4, 0);
        e.dredgeMines.splice(i, 1);
      }
    } else if (m.state === 'FROZEN') {
      m.freezeTimer -= edt;
      if (m.freezeTimer <= 0) {
        m.state = 'HOSTILE';
        m.timer = 1.6;
      }
    } else if (m.state === 'MAGNETIZED') {
      // Homing cyan torpedo straight into D-30 Dredge!
      const hdx = e.x - m.x;
      const hdy = e.y - m.y;
      const hlen = Math.hypot(hdx, hdy) || 1;
      m.vx = (hdx / hlen) * 1140;
      m.vy = (hdy / hlen) * 1140;
      m.x += m.vx * edt;
      m.y += m.vy * edt;
      m.life -= edt;
      m.trail.unshift({ x: m.x, y: m.y });
      if (m.trail.length > 10) m.trail.pop();

      if (Math.hypot(m.x - e.x, m.y - e.y) < 34) {
        e.dredgeCrossBlasts.push({ x: m.x, y: m.y, life: 0.38, maxLife: 0.38, isCyan: true });
        this.audio?.dredgeMineBlast(true);
        this.spawnParticles(e.x, e.y, 24, '#38f9d7', 240, 0.44, 3.8, 0);
        e.dredgeMines.splice(i, 1);
        if (e.state === 'swim' || e.state === 'telegraph') {
          // Blast submerged D-30 straight out into mid-air frozen stasis!
          e.state = 'frozen_air';
          e.y = e.dredgeSurfaceY - e.surface * 96;
          e.vx = 0;
          e.vy = 0;
          e.dredgeAngle = -0.3 * e.surface;
          e.dredgeFreezeTimer = 2.6;
          e.dredgeFreezeMax = 2.6;
          e.dredgeFinVel += 280;
          this.trauma = Math.min(1, this.trauma + 0.45);
          this.addShockwave(e.x, e.y, 110, '#38f9d7', 420);
          this.showToast('EXPULSÉ EN VOL ! Utilisez Magnet [X/V] ou Dash [Shift] sur D-30 !');
        } else if (e.invulnTimer <= 0) {
          scoreDredgeCrit(false);
        }
        continue;
      }
      if (m.life <= 0) e.dredgeMines.splice(i, 1);
    }
  }

  // Player collision with D-30 DREDGE body / fin
  if (e.alive && Math.hypot(p.x - e.x, p.y - e.y) < 30) {
    const exposedBelly = e.state === 'breach' || e.state === 'frozen_air';
    if (p.dashTimer > 0 && exposedBelly && e.invulnTimer <= 0) {
      p.dashCd = 0;
      p.invuln = Math.max(p.invuln, 0.55);
      p.vx = -p.dashDirX * 220;
      p.vy = -160 * p.gravDir;
      p.dashTimer = 0;
      scoreDredgeCrit(false);
    } else if (p.dashTimer > 0) {
      const away = p.x >= e.x ? 1 : -1;
      p.dashTimer = 0;
      p.vx = away * 310;
      p.vy = -175 * p.gravDir;
      p.invuln = Math.max(p.invuln, 0.42);
      e.dredgeFinVel -= 180;
      this.hitstop = 0.045;
      this.audio?.armoredParry();
      this.spawnParticles(e.x, e.dredgeSurfaceY - e.surface * 10, 14, '#95addb', 200, 0.32, 3.2, 30);
      this.showToast('BLINDÉ — Attendez la Percée (ventre cyan) ou Freeze [E] !');
    } else if (e.state !== 'frozen_air' && e.state !== 'stun_recover' && this.hasLineOfSight(e.x, e.y, p.x, p.y)) {
      this.damagePlayer(false, p);
    }
  }
  return true;
}
