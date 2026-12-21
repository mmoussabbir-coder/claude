// AI and behaviour of the "pendulum" enemy.
// Returns true when the shared steps (conveyor push, contact damage) must be skipped.

import { TILE_SIZE } from '../../types';
import type { GameSimulation, EnemyEntity } from '../../simulation';
import { clamp } from '../helpers';

export function updatePendulum(this: GameSimulation, e: EnemyEntity, dt: number, _isAlerted: boolean): boolean {
  const p = this.nearestLivingPlayer(e.x, e.y);
  const edt = dt;
  // UNIT V-18 · THE PENDULUM (Adaptive Ceiling-Rail Gravitational Scythe-Bob)
  const alerted = e.alertedTimer > 0;
  const trackX = alerted ? e.alertTargetX : p.x;
  const trackY = alerted ? e.alertTargetY : p.y;
  const dxP = trackX - e.x;
  const dyP = trackY - e.pendPivotY;
  const distP = Math.hypot(dxP, dyP);

  e.pendChromaticTimer = Math.max(0, e.pendChromaticTimer - edt);
  e.pendPerturbTimer = Math.max(0, e.pendPerturbTimer - edt);
  e.pendPivotRipple = Math.max(0, e.pendPivotRipple - edt * 4.4);
  e.pendBobRipple = Math.max(0, e.pendBobRipple - edt * 4.4);
  e.pendBobVib = Math.max(0, e.pendBobVib - edt * 5.0);
  e.pendAttackCd = Math.max(0, e.pendAttackCd - edt);

  // Situation-Aware Adaptive Attack Radius:
  // Probe straight down & flanking sweep angles from current pivot to prevent wall/floor clipping
  // AND dynamically adjust reach to match player's actual elevation/radial distance!
  const downHit = this.raycastSolid(e.x, e.pendPivotY + 6, Math.PI * 0.5, 580);
  const localFloorY = downHit.hit
    ? Math.floor((downHit.y + 12) / TILE_SIZE) * TILE_SIZE
    : e.floorY;
  e.floorY = localFloorY;
  const flankL = this.raycastSolid(e.x, e.pendPivotY + 6, Math.PI * 0.5 + 0.62, 540);
  const flankR = this.raycastSolid(e.x, e.pendPivotY + 6, Math.PI * 0.5 - 0.62, 540);
  const clearDown = localFloorY - e.pendPivotY - 24;
  const clearFlank = Math.min(
    Math.hypot(flankL.x - e.x, flankL.y - e.pendPivotY),
    Math.hypot(flankR.x - e.x, flankR.y - e.pendPivotY)
  ) - 18;
  const safeMaxArm = clamp(Math.min(clearDown, Math.max(92, clearFlank)), 76, 460);

  if (e.state === 'oscillate' || e.state === 'zenith') {
    const desiredArm =
      distP < 640 || alerted
        ? clamp(distP, 80, safeMaxArm)
        : clamp(safeMaxArm * 0.82, 80, safeMaxArm);
    e.pendTargetArmLen = desiredArm;
    const adaptRate = e.state === 'zenith' ? 5.6 : 3.8;
    e.pendBaseArmLen += (e.pendTargetArmLen - e.pendBaseArmLen) * Math.min(1, edt * adaptRate);
  } else {
    // Still enforce strict floor safety clamp
    e.pendBaseArmLen = Math.min(e.pendBaseArmLen, safeMaxArm + 6);
  }

  let tgtCowlLift = 0;
  let tgtClutchDrop = 0;
  let tgtArmStretch = 0;
  let tgtOpticTight = 0;
  let tgtShiver = 0;

  if (e.state === 'oscillate') {
    // Smooth capped rail glide tracking player X along ceiling rail (anti-snap!)
    const clampedGoal = clamp(trackX, e.pendRailMinX + 34, e.pendRailMaxX - 34);
    const desiredVx = distP < 640 || alerted ? clamp((clampedGoal - e.x) * 2.0, -96, 96) : clamp((e.baseX - e.x) * 1.4, -56, 56);
    e.vx += (desiredVx - e.vx) * Math.min(1, edt * 5.2);
    e.x = clamp(e.x + e.vx * edt, e.pendRailMinX + 26, e.pendRailMaxX - 26);

    // Natural self-sustaining pendulum oscillation (~±36°)
    const desiredAmp = 0.63;
    const gravTerm = -16.5 * Math.sin(e.pendTheta);
    const energy = 0.5 * e.pendOmega * e.pendOmega + 16.5 * (1 - Math.cos(e.pendTheta));
    const targetEnergy = 16.5 * (1 - Math.cos(desiredAmp));
    const pump = clamp((targetEnergy - energy) * 0.42, -2.6, 2.2) * Math.sign(e.pendOmega || 1);
    const railCoupling = -e.vx * 0.011 * Math.cos(e.pendTheta);
    e.pendOmega += (gravTerm + pump + railCoupling - 0.55 * e.pendOmega) * edt;
    e.pendTheta = clamp(e.pendTheta + e.pendOmega * edt, -1.48, 1.48);

    // Trigger ZÉNITH hoist when player is within sweep reach and clear line of sight
    if (e.pendAttackCd <= 0 && (distP < Math.max(360, e.pendBaseArmLen + 165) || (alerted && distP < 640)) && (alerted || this.hasLineOfSight(e.x, e.pendPivotY + 20, p.x, p.y))) {
      e.state = 'zenith';
      e.pendZenithDur = 0.68;
      e.timer = e.pendZenithDur;
      e.pendSweepDir = Math.abs(dxP) > 12 ? (dxP >= 0 ? 1 : -1) : e.pendTheta >= 0 ? -1 : 1;
      e.pendSweepVeil = [];
      this.audio?.pendulumZenith();
    }
  } else if (e.state === 'zenith') {
    e.vx *= Math.exp(-edt * 10);
    const targetTheta = -e.pendSweepDir * 1.257; // ±72°
    const prog = clamp(1 - e.timer / Math.max(0.01, e.pendZenithDur), 0, 1);
    const angAcc = (targetTheta - e.pendTheta) * 58 - e.pendOmega * 10.5;
    e.pendOmega += angAcc * edt;
    e.pendTheta = clamp(e.pendTheta + e.pendOmega * edt, -1.48, 1.48);
    tgtOpticTight = 0.92;
    tgtShiver = 0.35 + prog * 0.85;
    tgtArmStretch = -4.0 * prog;

    e.timer -= edt;
    if (e.timer <= 0) {
      e.state = 'sweep';
      e.timer = 0;
      e.pendNadirTriggered = false;
      e.pendSweepVeil = [];
      e.pendOmega = e.pendSweepDir * 6.5;
      e.pendArmStretchVel += 88;
      this.audio?.pendulumWhip();
    }
  } else if (e.state === 'sweep') {
    e.vx *= Math.exp(-edt * 12);
    const prevTheta = e.pendTheta;
    const drive = e.pendSweepDir * (e.pendPerturbTimer > 0 ? 8.5 : 26.5) * Math.cos(e.pendTheta * 0.55);
    const grav = -21.5 * Math.sin(e.pendTheta);
    e.pendOmega += (drive + grav - 0.35 * e.pendOmega) * edt;
    const minSpd = e.pendPerturbTimer > 0 ? 4.0 : 6.1;
    if (Math.sign(e.pendOmega) === e.pendSweepDir && Math.abs(e.pendOmega) < minSpd) {
      e.pendOmega = e.pendSweepDir * minSpd;
    }
    e.pendTheta += e.pendOmega * edt;

    tgtOpticTight = 1.0;
    tgtArmStretch = 9.5 * Math.pow(Math.cos(e.pendTheta), 2);
    tgtShiver = 0.35;

    const armL = e.pendBaseArmLen + e.pendArmStretch;
    const pivX = e.x + e.pendPivotOx;
    const pivY = e.pendPivotY + e.pendPivotOy;
    e.pendSweepVeil.unshift({
      ox: pivX + Math.sin(e.pendTheta) * (armL + 12.5),
      oy: pivY + Math.cos(e.pendTheta) * (armL + 12.5),
      ix: pivX + Math.sin(e.pendTheta) * (armL - 11.0),
      iy: pivY + Math.cos(e.pendTheta) * (armL - 11.0),
      life: 0.28,
      maxLife: 0.28,
    });
    if (e.pendSweepVeil.length > 18) e.pendSweepVeil.pop();

    // Nadir crossing -> spawn floor-skimming shockwaves if blade passes close to floor!
    if (!e.pendNadirTriggered && prevTheta * e.pendTheta <= 0) {
      e.pendNadirTriggered = true;
      const nadirY = pivY + armL + 12;
      if (nadirY >= e.floorY - 46) {
        for (const dir of [-1, 1] as const) {
          e.pendShockwaves.push({
            x: e.x + dir * 16,
            y: e.floorY,
            startX: e.x,
            dir,
            speed: dir === e.pendSweepDir ? 285 : 210,
            maxDist: dir === e.pendSweepDir ? 265 : 190,
            alpha: 1.0,
            hitPlayer: false,
          });
        }
        this.spawnParticles(e.x, e.floorY - 3, 14, '#ff3cac', 210, 0.36, 3.2, 160);
        this.trauma = Math.min(1, this.trauma + 0.32);
        this.audio?.pendulumNadir();
      }
    }

    if (e.pendTheta * e.pendSweepDir >= 1.275) {
      e.pendTheta = e.pendSweepDir * 1.275;
      e.state = 'stall';
      e.timer = 1.6;
      e.pendOmega *= 0.14;
      e.pendCowlVel -= 48;
      e.pendClutchVel += 88;
      this.audio?.pendulumClutch();
    }
  } else if (e.state === 'stall') {
    e.vx *= Math.exp(-edt * 10);
    const stallAngle = e.pendSweepDir * 1.22 + Math.sin(this.worldTime * 4.8) * 0.045;
    e.pendOmega += ((stallAngle - e.pendTheta) * 45 - e.pendOmega * 9.5) * edt;
    e.pendTheta = clamp(e.pendTheta + e.pendOmega * edt, -1.48, 1.48);
    tgtCowlLift = 3.5;
    tgtClutchDrop = 9.5;
    tgtOpticTight = 0.14;

    e.pendSteamCd -= edt;
    if (e.pendSteamCd <= 0) {
      e.pendSteamCd = 0.07;
      e.pendSteamWisps.push({
        x: e.x + e.pendPivotOx + (Math.random() - 0.5) * 14,
        y: e.pendPivotY + e.pendPivotOy + 5.5 + e.pendClutchDrop,
        vx: (Math.random() - 0.5) * 16,
        vy: 14 + Math.random() * 20,
        r: 1.9 + Math.random() * 2.1,
        grow: 7.5,
        life: 0.5 + Math.random() * 0.28,
        maxLife: 0.78,
      });
    }

    e.timer -= edt;
    if (e.timer <= 0) {
      e.state = 'oscillate';
      e.pendAttackCd = Math.max(0.85, 1.45 - (4 - e.hp) * 0.16);
      e.pendOmega = -e.pendSweepDir * 2.2;
    }
  } else if (e.state === 'hit') {
    e.timer -= edt;
    const decay = clamp(e.timer / 0.82, 0, 1);
    tgtCowlLift = 3.6 * decay;
    tgtClutchDrop = 9.5 * decay;
    tgtShiver = 1.1 * decay;
    const gravAcc = -20.0 * Math.sin(e.pendTheta) - 1.3 * e.pendOmega;
    e.pendOmega += gravAcc * edt;
    e.pendTheta = clamp(e.pendTheta + e.pendOmega * edt, -1.52, 1.52);
    if (e.timer <= 0) {
      e.state = 'oscillate';
      e.pendAttackCd = 0.95;
    }
  }

  // Damped spring integration
  e.pendCowlVel += ((tgtCowlLift - e.pendCowlLift) * 180 - e.pendCowlVel * 11.5) * edt;
  e.pendCowlLift = clamp(e.pendCowlLift + e.pendCowlVel * edt, -2, 10);
  e.pendClutchVel += ((tgtClutchDrop - e.pendClutchDrop) * 175 - e.pendClutchVel * 11.2) * edt;
  e.pendClutchDrop = clamp(e.pendClutchDrop + e.pendClutchVel * edt, -2, 16);
  e.pendPivotOvx += (-e.pendPivotOx * 175 - e.pendPivotOvx * 11.0) * edt;
  e.pendPivotOvy += (-e.pendPivotOy * 175 - e.pendPivotOvy * 11.0) * edt;
  e.pendPivotOx = clamp(e.pendPivotOx + e.pendPivotOvx * edt, -26, 26);
  e.pendPivotOy = clamp(e.pendPivotOy + e.pendPivotOvy * edt, -14, 14);
  e.pendArmStretchVel += ((tgtArmStretch - e.pendArmStretch) * 165 - e.pendArmStretchVel * 11.5) * edt;
  e.pendArmStretch = clamp(e.pendArmStretch + e.pendArmStretchVel * edt, -10, 20);

  const tgtBend = clamp(-e.pendOmega * 3.8, -26, 26);
  e.pendTorsionBend += (tgtBend - e.pendTorsionBend) * Math.min(1, edt * 14);
  const physExp = clamp((e.pendClutchDrop - 1.5) / 7.5, 0, 1);
  e.pendCoreExposure +=
    ((e.state === 'stall' ? Math.max(0.75, physExp) : physExp) - e.pendCoreExposure) * Math.min(1, edt * 15);
  const tgtTrack = clamp((trackX - e.x) / 110, -1, 1);
  e.pendOpticTrack += (tgtTrack - e.pendOpticTrack) * Math.min(1, edt * 13);
  e.pendOpticTight += (tgtOpticTight - e.pendOpticTight) * Math.min(1, edt * 14);
  e.pendShiver += (tgtShiver - e.pendShiver) * Math.min(1, edt * 14);

  // Update Sweep Veil, Shockwaves, and Steam Wisps
  for (let i = e.pendSweepVeil.length - 1; i >= 0; i--) {
    e.pendSweepVeil[i].life -= edt;
    if (e.pendSweepVeil[i].life <= 0) e.pendSweepVeil.splice(i, 1);
  }
  for (let i = e.pendSteamWisps.length - 1; i >= 0; i--) {
    const w = e.pendSteamWisps[i];
    w.x += w.vx * edt;
    w.y += w.vy * edt;
    w.r += w.grow * edt;
    w.life -= edt;
    if (w.life <= 0) e.pendSteamWisps.splice(i, 1);
  }
  for (let i = e.pendShockwaves.length - 1; i >= 0; i--) {
    const w = e.pendShockwaves[i];
    w.x += w.dir * w.speed * edt;
    const traveled = Math.abs(w.x - w.startX);
    w.alpha = clamp(1 - Math.pow(traveled / w.maxDist, 1.45), 0, 1);
    const colW = Math.floor(w.x / TILE_SIZE);
    const rowW = Math.floor((w.y - 6) / TILE_SIZE);
    if (!w.hitPlayer && Math.abs(p.x - w.x) < 18 && Math.abs(p.y + p.h * 0.5 - w.y) < 22 && p.dashTimer <= 0 && this.hasLineOfSight(w.x, w.y - 12, p.x, p.y)) {
      w.hitPlayer = true;
      this.damagePlayer(false, p);
    }
    if (traveled >= w.maxDist || this.isTileSolid(colW, rowW, false) || this.checkDynamicOrThinPointHit(w.x, w.y - 12, 2).hit) {
      e.pendShockwaves.splice(i, 1);
    }
  }

  // Compute live pivot, clutch core, and crescent bob world positions
  const pivX = e.x + e.pendPivotOx;
  const pivY = e.pendPivotY + e.pendPivotOy;
  const coreX = pivX;
  const coreY = pivY + 5.5 + e.pendClutchDrop;
  const armL = e.pendBaseArmLen + e.pendArmStretch;
  const bobX = pivX + Math.sin(e.pendTheta) * armL;
  const bobY = pivY + Math.cos(e.pendTheta) * armL;
  e.y = pivY;

  // Player collision with Pivot / Exposed Cyan Clutch Core
  const distCore = Math.hypot(p.x - coreX, p.y - coreY);
  const vulnerableCore = e.state === 'stall' || e.pendCoreExposure > 0.45;
  if (distCore < 32) {
    if (p.dashTimer > 0 && vulnerableCore && e.invulnTimer <= 0) {
      const pushDir = p.dashDirX !== 0 ? Math.sign(p.dashDirX) : p.x < coreX ? 1 : -1;
      e.hp -= 1;
      e.hitFlash = 0.24;
      e.invulnTimer = 0.42;
      e.pendChromaticTimer = 0.17;
      e.pendSweepVeil = [];
      e.pendPivotOvx += pushDir * 135;
      e.pendPivotOvy -= 44;
      e.pendCowlVel -= 95;
      e.pendClutchVel += 125;
      e.pendOmega = clamp(-pushDir * 9.0, -10.2, 10.2);
      e.pendArmStretchVel += 80;
      e.state = 'hit';
      e.timer = 0.82;

      p.dashTimer = 0;
      p.dashCd = 0;
      p.vx = -pushDir * 240;
      p.vy = p.gravDir * 120;
      p.invuln = Math.max(p.invuln, 0.55);
      this.hitstop = 0.075;
      this.trauma = Math.min(1, this.trauma + 0.6);
      this.audio?.pendulumCrit();
      this.addShockwave(coreX, coreY, 130, '#38f9d7', 460);
      this.spawnParticles(coreX, coreY, 26, '#38f9d7', 260, 0.48, 4.0, 10);
      this.spawnParticles(coreX, coreY, 12, '#ff3cac', 210, 0.36, 3.2, 0);

      if (e.hp <= 0) {
        e.alive = false;
        e.koTimer = 0.45;
        this.score += 700;
        this.audio?.destroy();
        this.addShockwave(coreX, coreY, 210, '#38f9d7', 520);
        this.showToast('Unit V-18 PENDULUM neutralized! (+700)');
      } else {
        this.showToast(`CRITIQUE ! Embrayage V-18 fracturé (${e.hp}/${e.maxHp} HP)`);
      }
    } else if (p.dashTimer > 0) {
      const pushDir = p.dashDirX !== 0 ? Math.sign(p.dashDirX) : p.x < pivX ? 1 : -1;
      e.pendPivotRipple = 1.0;
      e.pendPivotOvx += pushDir * 44;
      e.pendOmega = clamp(e.pendOmega - pushDir * 2.0, -8.5, 8.5);
      p.dashTimer = 0;
      p.vx = -pushDir * 280;
      p.vy = p.gravDir * 140;
      p.invuln = Math.max(p.invuln, 0.4);
      this.hitstop = 0.04;
      this.audio?.armoredParry();
      this.spawnParticles(pivX, pivY, 14, '#e8f8ff', 200, 0.32, 3.2, 30);
      this.showToast('BLINDÉ — Attendez DÉCROCHAGE (noyau cyan) pour frapper le pivot !');
    }
  }

  // Player collision with Crescent Scythe-Bob (armored on dash -> imparts real angular torque impulse!)
  const distBob = Math.hypot((p.x - bobX) * 0.85, p.y - bobY);
  if (distBob < 30 && e.alive) {
    if (p.dashTimer > 0) {
      const pushDir = p.dashDirX !== 0 ? Math.sign(p.dashDirX) : p.x < bobX ? 1 : -1;
      e.pendBobRipple = 1.0;
      e.pendBobVib = 1.0;
      e.pendOmega = clamp(e.pendOmega + pushDir * 4.6, -8.5, 8.5);
      e.pendArmStretchVel += 38;
      p.dashTimer = 0;
      p.vx = -pushDir * 300;
      p.vy = -170 * p.gravDir;
      p.invuln = Math.max(p.invuln, 0.42);
      this.hitstop = 0.045;
      this.trauma = Math.min(1, this.trauma + 0.3);
      this.audio?.armoredParry();
      this.spawnParticles(bobX, bobY, 16, '#f0abfc', 210, 0.34, 3.4, 30);
      this.showToast('BLINDÉ — Balancier repoussé ! Visez le noyau cyan au plafond !');
    } else if (this.hasLineOfSight(bobX, bobY, p.x, p.y)) {
      this.damagePlayer(false, p);
    }
  }
  return true;
}
