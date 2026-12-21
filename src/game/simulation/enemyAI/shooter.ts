// AI and behaviour of the "shooter" enemy.
// Returns true when the shared steps (conveyor push, contact damage) must be skipped.

import { TILE_SIZE } from '../../types';
import { getShooterPivot, getShooterRailMuzzle } from '../../enemyRendererWave2';
import type { GameSimulation, Shockwave, EnemyEntity } from '../../simulation';
import { clamp } from '../helpers';

export function updateShooter(this: GameSimulation, e: EnemyEntity, dt: number, isAlerted: boolean): boolean {
  const p = this.nearestLivingPlayer(e.x, e.y);
  // Unit R-08 · THE SHOOTER (Artilleur Tri-Rail):
  // Patrols floor -> Lock (0.65s dashed laser) -> 3-shot staggered Tri-Rail Burst (140ms) -> 0.85s Mint-Cyan Cooling CRIT window!
  const edt = dt * (this.isFrozenAt(e.x, e.y) ? 0.35 : 1);
  const piv = getShooterPivot(e.x, e.floorY, e.shooterHoverY);
  const dxP = p.x - piv.x;
  const dyP = p.y - piv.y;
  const distP = Math.hypot(dxP, dyP);
  const detectRange = isAlerted ? 640 : 470;
  const maxRad = (28 * Math.PI) / 180;

  // Decay flashes & timers
  e.shooterChromaticTimer = Math.max(0, e.shooterChromaticTimer - dt);
  e.shooterEyeFlare = Math.max(0, e.shooterEyeFlare - edt * 5.2);
  e.shooterCushionMagenta = Math.max(0, e.shooterCushionMagenta - edt * 2.6);
  for (let ri = 0; ri < 3; ri++) {
    e.shooterRailFlash[ri] = Math.max(0, e.shooterRailFlash[ri] - edt * 8.5);
  }

  // Knockback motion decay (clamped safely against walls & ledges)
  if (Math.abs(e.shooterKnockVx) > 2) {
    const knX = e.x + e.shooterKnockVx * edt;
    const knSideCol = Math.floor((knX + Math.sign(e.shooterKnockVx) * 20) / TILE_SIZE);
    const knRow = Math.floor((e.floorY - 22) / TILE_SIZE);
    const knFloorRow = Math.floor((e.floorY + 6) / TILE_SIZE);
    if (!this.isTileSolid(knSideCol, knRow, false) && this.isTileSolid(knSideCol, knFloorRow, true)) {
      e.x = knX;
    }
    e.shooterKnockVx *= Math.exp(-edt * 8.5);
  } else {
    e.shooterKnockVx = 0;
  }

  // Post-Salvo 0.85s Mint-Cyan Cooling Window + Rising Thermal Mist Wisps
  if (e.shooterCoolingTimer > 0) {
    e.shooterCoolingTimer = Math.max(0, e.shooterCoolingTimer - edt);
    e.shooterMistCd -= edt;
    if (e.shooterMistCd <= 0) {
      e.shooterMistCd = 0.065;
      const mMid = getShooterRailMuzzle(
        e.x,
        e.floorY,
        e.shooterHoverY,
        e.facing,
        e.shooterAimPitch,
        e.shooterBodyPitch,
        e.shooterRailSpread,
        e.shooterRailRecoil,
        1
      );
      const tM = Math.random() * 0.72;
      const mx = piv.x + e.facing * 14 + (mMid.x - (piv.x + e.facing * 14)) * tM;
      const my = piv.y + (mMid.y - piv.y) * tM + (Math.random() - 0.5) * 8;
      e.shooterMist.push({
        x: mx,
        y: my,
        vx: (Math.random() - 0.5) * 14 - e.facing * 8,
        vy: -(16 + Math.random() * 20),
        r: 1.8 + Math.random() * 2.2,
        grow: 7.5,
        life: 0.48 + Math.random() * 0.32,
        maxLife: 0.8,
      });
    }
  }
  e.shooterCoolingMix += ((e.shooterCoolingTimer > 0 ? 1 : 0) - e.shooterCoolingMix) * Math.min(1, edt * 12);

  // State targets
  let tgtHover = 8.0 + Math.sin(this.worldTime * 2.4) * 1.4;
  let tgtBodyPitch = 0;
  let tgtSpread = 0;
  let tgtRailEnergy = 0;
  let tgtSlit = 0;
  let desiredVx = 0;
  let trackPlayer = false;

  if (e.state === 'idle') {
    desiredVx = e.facing * 58;
    tgtBodyPitch = 0.045;
    e.shooterIdleScanTimer -= edt;
    if (e.shooterIdleScanTimer <= 0) {
      e.shooterIdleScanTimer = 1.9 + Math.random() * 2.2;
      e.shooterIdleGoalY = (Math.random() - 0.5) * 0.22;
    }
    // Detect player inside corridor range with clear line of sight & engage VISÉE (lock)
    if (distP < detectRange && Math.abs(dyP) < 250 && this.hasLineOfSight(piv.x, piv.y, p.x, p.y)) {
      if (Math.abs(dxP) > 10) e.facing = dxP >= 0 ? 1 : -1;
      e.state = 'lock';
      e.timer = 0.65;
      e.shooterCoolingTimer = 0;
      e.shooterRailSpreadVel += 12;
      if (distP < 680) this.audio?.shooterLock();
    }
  } else if (e.state === 'lock') {
    trackPlayer = true;
    if (Math.abs(dxP) > 16) e.facing = dxP >= 0 ? 1 : -1;
    tgtSpread = 1.0;
    tgtRailEnergy = 0.82;
    tgtSlit = 0.86;
    tgtHover = 7.4 + Math.sin(this.worldTime * 5.2) * 0.7;
    e.timer -= edt;
    if (distP > detectRange + 150 || !this.hasLineOfSight(piv.x, piv.y, p.x, p.y)) {
      e.state = 'idle';
    } else if (e.timer <= 0) {
      e.state = 'burst';
      e.shooterBurstStep = 0;
      e.shooterBurstTimer = 0.04;
      e.shooterRailSpreadVel += 14;
    }
  } else if (e.state === 'burst') {
    if (e.shooterCoolingTimer > 0) {
      // 0.85s Mint-Cyan Thermal Cooling Window (CRIT opening!)
      tgtSpread = 0.62;
      tgtRailEnergy = 0;
      tgtSlit = 0.14;
      tgtHover = 8.4 + Math.sin(this.worldTime * 3.0) * 0.9;
      if (e.shooterCoolingTimer <= 0.01) {
        if (distP < detectRange + 60 && Math.abs(dyP) < 270 && this.hasLineOfSight(piv.x, piv.y, p.x, p.y)) {
          if (Math.abs(dxP) > 14) e.facing = dxP >= 0 ? 1 : -1;
          e.state = 'lock';
          e.timer = 0.65;
          e.shooterRailSpreadVel += 12;
          if (distP < 680) this.audio?.shooterLock();
        } else {
          e.state = 'idle';
        }
      }
    } else {
      trackPlayer = true;
      tgtSpread = 1.0;
      tgtRailEnergy = 1.0;
      tgtSlit = 0.95;
      tgtHover = 7.0;
      e.shooterBurstTimer -= edt;
      if (e.shooterBurstTimer <= 0) {
        const railIdx = (e.shooterBurstStep % 3) as 0 | 1 | 2;
        const m = getShooterRailMuzzle(
          e.x,
          e.floorY,
          e.shooterHoverY,
          e.facing,
          e.shooterAimPitch,
          e.shooterBodyPitch,
          e.shooterRailSpread,
          e.shooterRailRecoil,
          railIdx
        );
        const boltSpeed = 415;
        e.shooterBolts.push({
          x: m.x,
          y: m.y,
          vx: Math.cos(m.ang) * boltSpeed,
          vy: Math.sin(m.ang) * boltSpeed,
          ang: m.ang,
          life: 1.5,
          trail: [{ x: m.x, y: m.y }],
        });
        // Independent damped spring kickback on the fired rail + body counter-recoil
        e.shooterRailRecoil[railIdx] = 6.4;
        e.shooterRailRecoilVel[railIdx] = 42;
        e.shooterRailFlash[railIdx] = 1.0;
        e.shooterEyeFlare = 1.0;
        e.shooterCushionMagenta = 1.0;
        e.shooterBodyPitchVel -= 2.4;
        e.shooterHoverVel -= 18;
        e.shooterRings.push({
          x: m.x,
          y: m.y,
          ang: m.ang,
          r: 2.2,
          maxR: 13.5,
          alpha: 0.95,
        });
        this.spawnParticles(e.x - e.facing * 4, e.floorY - 1.5, 3, '#f0abfc', 85, 0.24, 1.8, 95);
        if (distP < 720) this.audio?.shooterShot(railIdx);

        e.shooterBurstStep++;
        if (e.shooterBurstStep >= 3) {
          e.shooterCoolingTimer = 0.85;
          e.shooterBurstStep = 0;
          e.shooterBurstTimer = 0.42;
          if (distP < 720) this.audio?.shooterCool();
        } else {
          e.shooterBurstTimer = 0.14; // Exact 140ms stagger Top -> Mid -> Bot
        }
      }
    }
  } else if (e.state === 'hit') {
    e.timer -= edt;
    const decay = Math.exp(-Math.max(0, 0.52 - e.timer) * 3.0);
    tgtSpread = 1.15 * decay;
    tgtHover = 9.0;
    if (e.timer <= 0) {
      e.state = distP < detectRange ? 'lock' : 'idle';
      e.timer = 0.65;
      e.shooterBurstStep = 0;
    }
  }

  // Floor patrol with wall + ledge bounds check
  e.vx += (desiredVx - e.vx) * Math.min(1, edt * 8);
  if (Math.abs(e.vx) > 1.5) {
    const nextX = e.x + e.vx * edt;
    const dirMove = Math.sign(e.vx);
    const aheadCol = Math.floor((nextX + dirMove * 24) / TILE_SIZE);
    const bodyRow = Math.floor((e.floorY - 22) / TILE_SIZE);
    const floorRow = Math.floor((e.floorY + 6) / TILE_SIZE);
    const wallAhead = this.isTileSolid(aheadCol, bodyRow, false);
    const floorBelow = this.isTileSolid(aheadCol, floorRow, true);
    if (wallAhead || !floorBelow) {
      e.facing = e.facing === 1 ? -1 : 1;
      e.vx = 0;
    } else {
      e.x = nextX;
      if (Math.abs(e.vx) > 28) {
        e.shooterFloorSparkCd -= edt;
        if (e.shooterFloorSparkCd <= 0) {
          e.shooterFloorSparkCd = 0.16;
          this.spawnParticles(e.x - e.facing * 5, e.floorY - 1.2, 1, '#38f6d2', 52, 0.22, 1.6, 95);
        }
      }
    }
  }

  // Smooth elevation pitch aiming (±28°)
  if (trackPlayer) {
    const fwd = dxP * e.facing;
    if (fwd > -18) {
      e.shooterAimPitchTarget = clamp(Math.atan2(dyP, Math.max(24, fwd)), -maxRad, maxRad);
    }
  } else if (e.state === 'idle') {
    e.shooterAimPitchTarget = e.shooterIdleGoalY;
  }
  e.shooterAimPitch += (e.shooterAimPitchTarget - e.shooterAimPitch) * Math.min(1, edt * 11);

  // Damped springs for hover, counter-recoil, cowl split & all 3 rails
  e.shooterHoverVel += ((tgtHover - e.shooterHoverY) * 160 - e.shooterHoverVel * 13) * edt;
  e.shooterHoverY = clamp(e.shooterHoverY + e.shooterHoverVel * edt, 2.0, 16.0);

  e.shooterBodyPitchVel += ((tgtBodyPitch - e.shooterBodyPitch) * 135 - e.shooterBodyPitchVel * 11.5) * edt;
  e.shooterBodyPitch = clamp(e.shooterBodyPitch + e.shooterBodyPitchVel * edt, -0.26, 0.24);

  e.shooterShellSplitVel += ((0 - e.shooterShellSplit) * 185 - e.shooterShellSplitVel * 11.5) * edt;
  e.shooterShellSplit = clamp(e.shooterShellSplit + e.shooterShellSplitVel * edt, 0, 9.0);

  e.shooterRailSpreadVel += ((tgtSpread - e.shooterRailSpread) * 165 - e.shooterRailSpreadVel * 12) * edt;
  e.shooterRailSpread = clamp(e.shooterRailSpread + e.shooterRailSpreadVel * edt, -0.1, 1.8);

  for (let ri = 0; ri < 3; ri++) {
    e.shooterRailRecoilVel[ri] += ((0 - e.shooterRailRecoil[ri]) * 210 - e.shooterRailRecoilVel[ri] * 13) * edt;
    e.shooterRailRecoil[ri] = clamp(e.shooterRailRecoil[ri] + e.shooterRailRecoilVel[ri] * edt, -2.5, 13.5);
  }

  e.shooterRailEnergy += (tgtRailEnergy - e.shooterRailEnergy) * Math.min(1, edt * 13);
  e.shooterSlitNarrow += (tgtSlit - e.shooterSlitNarrow) * Math.min(1, edt * 13);

  // Gaze tracking & natural blink in idle
  e.shooterGazeX += (0.55 - e.shooterGazeX) * Math.min(1, edt * 12);
  const tgtGazeY = clamp(e.shooterAimPitch / maxRad, -0.9, 0.9);
  e.shooterGazeY += (tgtGazeY - e.shooterGazeY) * Math.min(1, edt * 12);

  if (e.state === 'idle') {
    if (e.shooterBlinkTimer > 0) e.shooterBlinkTimer = Math.max(0, e.shooterBlinkTimer - edt);
    else {
      e.shooterNextBlink -= edt;
      if (e.shooterNextBlink <= 0) {
        e.shooterBlinkTimer = 0.12;
        e.shooterNextBlink = 2.6 + Math.random() * 3.0;
      }
    }
  } else {
    e.shooterBlinkTimer = 0;
  }

  // Sync world Y to hovering cowl pivot
  e.y = e.floorY - e.shooterHoverY - 22;

  // Compute raycast-clipped targeting laser sight during lock & active burst
  if (e.state === 'lock' || (e.state === 'burst' && e.shooterCoolingTimer <= 0)) {
    const m = getShooterRailMuzzle(
      e.x,
      e.floorY,
      e.shooterHoverY,
      e.facing,
      e.shooterAimPitch,
      e.shooterBodyPitch,
      e.shooterRailSpread,
      e.shooterRailRecoil,
      1
    );
    const solidHit = this.raycastSolid(m.x, m.y, m.ang, 460);
    let endX = solidHit.x;
    let endY = solidHit.y;
    // Also clip laser cleanly against player AABB if closer than wall
    const cos = Math.cos(m.ang);
    const sin = Math.sin(m.ang);
    const bestSolidT = Math.hypot(endX - m.x, endY - m.y);
    const tx1 = (p.x - 14 - m.x) / (Math.abs(cos) > 1e-5 ? cos : 1e-5);
    const tx2 = (p.x + 14 - m.x) / (Math.abs(cos) > 1e-5 ? cos : 1e-5);
    const ty1 = (p.y - 20 - m.y) / (Math.abs(sin) > 1e-5 ? sin : 1e-5);
    const ty2 = (p.y + 20 - m.y) / (Math.abs(sin) > 1e-5 ? sin : 1e-5);
    const tMin = Math.max(Math.min(tx1, tx2), Math.min(ty1, ty2));
    const tMax = Math.min(Math.max(tx1, tx2), Math.max(ty1, ty2));
    if (tMax >= 0 && tMin <= tMax && tMin > 0 && tMin < bestSolidT) {
      endX = m.x + cos * tMin;
      endY = m.y + sin * tMin;
    }
    e.shooterLaserStart = { x: m.x, y: m.y };
    e.shooterLaserEnd = { x: endX, y: endY };
  } else {
    e.shooterLaserStart = null;
    e.shooterLaserEnd = null;
  }

  // Update Plasma Bolts (solid wall/floor/ceiling splash + player hit check)
  for (let bi = e.shooterBolts.length - 1; bi >= 0; bi--) {
    const b = e.shooterBolts[bi];
    b.x += b.vx * edt;
    b.y += b.vy * edt;
    b.trail.unshift({ x: b.x, y: b.y });
    if (b.trail.length > 10) b.trail.pop();
    b.life -= edt;

    const bc = Math.floor(b.x / TILE_SIZE);
    const br = Math.floor(b.y / TILE_SIZE);
    const dynBoltHit = this.checkDynamicOrThinPointHit(b.x, b.y, 4);
    if (this.isTileSolid(bc, br, false) || dynBoltHit.hit) {
      this.spawnParticles(b.x, b.y, 7, dynBoltHit.hit ? (dynBoltHit.color ?? '#38f9d7') : '#f0abfc', 135, 0.28, 2.2, 220);
      this.spawnParticles(b.x, b.y, 4, '#38f6d2', 95, 0.24, 1.8, 180);
      if (dynBoltHit.hit) this.emitBlockSparks(b.x, b.y, dynBoltHit.color);
      e.shooterBolts.splice(bi, 1);
      continue;
    }
    // Piloted or Deployed Shield SH-05 intercepts & reflects Shooter R-08 Tri-Rail Bolts!
    let blockedByShield = false;
    for (const s of this.enemies) {
      if (!s.alive || s.kind !== 'shield') continue;
      if (!this.players.some((pl) => pl.hackedEnemyId === s.id) && s.shieldBulwarkTimer <= 0) continue;
      if (Math.hypot(b.x - (s.x + s.facing * 14), b.y - s.y) < 38) {
        if (s.shieldBulwarkTimer > 0 || s.shieldParryTimer > 0) {
          this.reflectProjectileFromShield(s, b.x, b.y, b.vx, b.vy);
        } else {
          s.blockFlash = 0.28;
          s.blockRipple = 1.0;
          this.audio?.armoredParry();
          this.spawnParticles(b.x, b.y, 10, '#38f9d7', 160, 0.25, 2.8, 0);
        }
        e.shooterBolts.splice(bi, 1);
        blockedByShield = true;
        break;
      }
    }
    if (blockedByShield) continue;
    // Player collision (dodgeable by jump, dash, or gravity flip)
    if (Math.abs(b.x - p.x) < 16 && Math.abs(b.y - p.y) < 21) {
      this.spawnParticles(b.x, b.y, 10, '#f0abfc', 165, 0.3, 2.6, 120);
      e.shooterBolts.splice(bi, 1);
      if (p.dashTimer <= 0) {
        this.damagePlayer(false, p);
      }
      continue;
    }
    if (b.life <= 0) e.shooterBolts.splice(bi, 1);
  }

  // Update Muzzle Shockwave Rings
  for (let ri = e.shooterRings.length - 1; ri >= 0; ri--) {
    const mr = e.shooterRings[ri];
    mr.r += (mr.maxR - mr.r) * Math.min(1, edt * 15);
    mr.alpha -= edt * 5.2;
    if (mr.alpha <= 0.01) e.shooterRings.splice(ri, 1);
  }

  // Update Cooling Mist Wisps
  for (let mi = e.shooterMist.length - 1; mi >= 0; mi--) {
    const ms = e.shooterMist[mi];
    ms.x += ms.vx * edt;
    ms.y += ms.vy * edt;
    ms.r += ms.grow * edt;
    ms.life -= edt;
    if (ms.life <= 0) e.shooterMist.splice(mi, 1);
  }
  return false;
}
