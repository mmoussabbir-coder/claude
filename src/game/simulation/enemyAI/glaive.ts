// AI and behaviour of the "glaive" enemy.
// Returns true when the shared steps (conveyor push, contact damage) must be skipped.

import { TILE_SIZE, TileType } from '../../types';
import type { GameSimulation, EnemyEntity } from '../../simulation';
import { clamp } from '../helpers';

export function updateGlaive(this: GameSimulation, e: EnemyEntity, dt: number, _isAlerted: boolean): boolean {
  const p = this.nearestLivingPlayer(e.x, e.y);
  const edt = dt;
  // UNIT R-29 · GLAIVE (Oblique Falcon-Chassis + Dynamic Boomerang-Glaive)
  const alerted = e.alertedTimer > 0;
  const trackX = alerted ? e.alertTargetX : p.x;
  const trackY = alerted ? e.alertTargetY : p.y;
  const dxP = trackX - e.x;
  const dyP = trackY - e.y;
  const distP = Math.hypot(dxP, dyP);
  const phase = Math.max(0, 4 - e.hp);

  const glaiveLos = this.hasLineOfSight(e.x, e.y, p.x, p.y);
  e.glaiveCritFlash = Math.max(0, e.glaiveCritFlash - edt * 1.8);
  if (glaiveLos || alerted) e.facing = dxP >= 0 ? 1 : -1;
  const tgtLookY = glaiveLos || alerted ? clamp((dyP * e.surface) / 180, -1, 1) : 0;
  e.glaiveLookY += (tgtLookY - e.glaiveLookY) * Math.min(1, edt * 9);

  // Helper: flip R-29 between floor & ceiling if valid opposite solid exists
  const tryFlipGlaiveSurface = () => {
    const colNow = clamp(Math.floor(e.x / TILE_SIZE), 1, this.level.cols - 2);
    const curRow = clamp(Math.floor(e.y / TILE_SIZE), 1, this.level.rows - 2);
    let foundSurfY: number | null = null;
    if (e.surface > 0) {
      for (let r = curRow - 1; r >= 0; r--) {
        if (this.tiles[r]?.[colNow] === TileType.SOLID) {
          foundSurfY = (r + 1) * TILE_SIZE;
          break;
        }
      }
    } else {
      for (let r = curRow + 1; r < this.level.rows; r++) {
        if (this.tiles[r]?.[colNow] === TileType.SOLID) {
          foundSurfY = r * TILE_SIZE;
          break;
        }
      }
    }
    if (foundSurfY !== null && Math.abs(foundSurfY - e.floorY) >= TILE_SIZE * 2) {
      const newSurf: 1 | -1 = e.surface > 0 ? -1 : 1;
      const sRow = newSurf > 0 ? Math.floor(foundSurfY / TILE_SIZE) : Math.max(0, Math.floor(foundSurfY / TILE_SIZE) - 1);
      const aRow = newSurf > 0 ? Math.max(0, sRow - 1) : Math.min(this.level.rows - 1, sRow + 1);
      if (this.tiles[aRow]?.[colNow] !== TileType.SOLID) {
        e.surface = newSurf;
        e.floorY = foundSurfY;
        let minC = colNow;
        let maxC = colNow;
        while (minC > 1 && this.tiles[sRow]?.[minC - 1] === TileType.SOLID && this.tiles[aRow]?.[minC - 1] !== TileType.SOLID) minC--;
        while (maxC < this.level.cols - 2 && this.tiles[sRow]?.[maxC + 1] === TileType.SOLID && this.tiles[aRow]?.[maxC + 1] !== TileType.SOLID) maxC++;
        e.homeMinX = minC * TILE_SIZE + 28;
        e.homeMaxX = (maxC + 1) * TILE_SIZE - 28;
        this.spawnParticles(e.x, e.y, 12, '#e040fb', 150, 0.3, 3.0, 0);
      }
    }
  };

  // Smooth capped surface y anchoring (anti-snap glide during floor<->ceiling flips)
  const desiredY = e.surface > 0 ? e.floorY - 20 : e.floorY + 20;
  const [, gy] = this.moveTowards2D(e.x, e.y, e.x, desiredY, 7.5, 220, edt);
  e.y = gy;

  let tgtCradle = e.glaiveArmed ? 0 : 4.2;
  let tgtLean = tgtLookY * 0.12;

  if (e.state === 'ready') {
    e.glaiveArmed = true;
    e.glaiveCharge = Math.max(0, e.glaiveCharge - edt * 4);
    // Maintain tactical spacing along host surface (capped anti-snap speed)
    const idealDist = 235;
    let desiredX = e.baseX;
    if (distP < 560 && (alerted || glaiveLos)) {
      const awaySide = dxP > 0 ? -1 : 1;
      desiredX = clamp(trackX + awaySide * idealDist, e.homeMinX, e.homeMaxX);
    }
    const stepVx = clamp((desiredX - e.x) * 2.4, -145, 145);
    e.vx += (stepVx - e.vx) * Math.min(1, edt * 6);
    e.x = clamp(e.x + e.vx * edt, e.homeMinX, e.homeMaxX);

    e.timer -= edt;
    if (e.timer <= 0 && ((distP < 560 && glaiveLos) || alerted)) {
      e.state = 'windup';
      e.timer = Math.max(0.38, 0.48 - phase * 0.03);
      e.glaiveLeanVel -= 2.8;
    }
  } else if (e.state === 'windup') {
    e.vx *= Math.exp(-edt * 10);
    e.glaiveCharge = clamp(1 - e.timer / 0.48, 0, 1);
    tgtLean = -0.24;
    tgtCradle = 1.8;
    e.timer -= edt;
    if (e.timer <= 0) {
      // Launch Boomerang Volley!
      e.state = 'guiding';
      e.glaiveArmed = false;
      e.glaiveCharge = 0;
      e.glaiveRepositionDone = false;
      e.glaiveDartTimer = 0.72;
      e.glaiveCradleVel += 220;
      e.glaiveLeanVel -= 3.6;

      const spawnBoomerang = (curveSign: 1 | -1, reachMult: number, extraScale: number, delay: number) => {
        const dirX = trackX >= e.x ? 1 : -1;
        const rawReach = clamp(Math.abs(trackX - e.x) + (75 + phase * 18) * reachMult, 175, 420);
        const worldW = this.level.cols * TILE_SIZE;
        const worldH = this.level.rows * TILE_SIZE;
        const apexX = clamp(e.x + dirX * rawReach, TILE_SIZE + 36, worldW - TILE_SIZE - 36);
        const apexY = clamp(trackY + curveSign * 24, TILE_SIZE + 36, worldH - TILE_SIZE - 36);
        const ctrlX = (e.x + apexX) * 0.52;
        const ctrlY = clamp((e.y + apexY) * 0.5 + curveSign * 115, TILE_SIZE + 30, worldH - TILE_SIZE - 30);

        e.glaiveBoomerangs.push({
          x: e.x,
          y: e.y,
          startX: e.x,
          startY: e.y,
          ctrlX,
          ctrlY,
          apexX,
          apexY,
          vx: 0,
          vy: 0,
          curveSign,
          scale: extraScale,
          spin: 0,
          state: delay > 0 ? 'DELAY' : 'OUTBOUND',
          delayTimer: delay,
          t: 0,
          outDur: Math.max(0.58, 0.78 - phase * 0.05),
          apexTimer: Math.max(0.32, 0.44 - phase * 0.03),
          apexNotified: false,
          retDur: Math.max(0.64, 0.86 - phase * 0.05),
          retCtrlOffset: -curveSign * 118,
          isCyan: false,
          freezeTimer: 0,
          freezeMax: 2.8,
          life: 3.5,
          trail: [],
        });
      };

      const defaultCurve: 1 | -1 = e.surface > 0 ? -1 : 1;
      if (phase === 0) {
        spawnBoomerang(defaultCurve, 1.0, 1.0, 0);
      } else if (phase === 1) {
        spawnBoomerang(defaultCurve, 1.05, 1.04, 0);
      } else if (phase === 2) {
        spawnBoomerang(-1, 1.05, 1.02, 0);
        spawnBoomerang(1, 0.96, 1.02, 0.26);
      } else {
        spawnBoomerang(-1, 1.12, 1.16, 0);
        spawnBoomerang(1, 1.04, 1.16, 0.22);
      }
      this.audio?.glaiveThrow(phase >= 2);
    }
  } else if (e.state === 'guiding') {
    e.vx *= Math.exp(-edt * 6);
    // Phase 2+: Flip surface once mid-flight to bend return curve + fire a feather dart
    if (phase >= 1 && !e.glaiveRepositionDone && e.glaiveBoomerangs.some((b) => b.state === 'APEX' || b.state === 'RETURN')) {
      e.glaiveRepositionDone = true;
      tryFlipGlaiveSurface();
    }
    if (phase >= 1 && e.glaiveBoomerangs.length > 0) {
      e.glaiveDartTimer -= edt;
      if (e.glaiveDartTimer <= 0 && distP < 540) {
        e.glaiveDartTimer = 1.45;
        const dLen = Math.hypot(dxP, dyP) || 1;
        e.glaiveDarts.push({
          x: e.x + e.facing * 16,
          y: e.y - e.surface * 6,
          vx: (dxP / dLen) * 340,
          vy: (dyP / dLen) * 340,
          life: 1.9,
          trail: [],
        });
        this.audio?.glaiveDart();
      }
    }
    if (e.glaiveBoomerangs.length === 0) {
      e.glaiveArmed = true;
      e.state = 'ready';
      e.timer = Math.max(0.58, 0.96 - phase * 0.1);
    }
  } else if (e.state === 'stun') {
    tgtLean = 0.25;
    tgtCradle = 6.0;
    e.timer -= edt;
    if (e.timer <= 0) {
      e.glaiveArmed = e.glaiveBoomerangs.length === 0;
      e.state = e.glaiveArmed ? 'ready' : 'guiding';
      e.timer = 0.65;
    }
  }

  // Update damped springs for cradle & lean
  e.glaiveCradleVel += ((tgtCradle - e.glaiveCradleSpread) * 210 - e.glaiveCradleVel * 12) * edt;
  e.glaiveCradleSpread = clamp(e.glaiveCradleSpread + e.glaiveCradleVel * edt, -2, 11);
  e.glaiveLeanVel += ((tgtLean - e.glaiveLean) * 160 - e.glaiveLeanVel * 12) * edt;
  e.glaiveLean = clamp(e.glaiveLean + e.glaiveLeanVel * edt, -0.5, 0.5);

  // Update Feather Darts
  for (let i = e.glaiveDarts.length - 1; i >= 0; i--) {
    const dart = e.glaiveDarts[i];
    dart.x += dart.vx * edt;
    dart.y += dart.vy * edt;
    dart.life -= edt;
    dart.trail.unshift({ x: dart.x, y: dart.y });
    if (dart.trail.length > 7) dart.trail.pop();
    const dc = Math.floor(dart.x / TILE_SIZE);
    const dr = Math.floor(dart.y / TILE_SIZE);
    if (Math.hypot(p.x - dart.x, p.y - dart.y) < 17 && p.dashTimer <= 0) {
      this.damagePlayer(false, p);
      e.glaiveDarts.splice(i, 1);
      continue;
    }
    const dynDartHit = this.checkDynamicOrThinPointHit(dart.x, dart.y, 3);
    if (dart.life <= 0 || this.isTileSolid(dc, dr, false) || dynDartHit.hit) {
      if (dynDartHit.hit) this.emitBlockSparks(dart.x, dart.y, dynDartHit.color);
      e.glaiveDarts.splice(i, 1);
    }
  }

  // Update Boomerangs
  for (let i = e.glaiveBoomerangs.length - 1; i >= 0; i--) {
    const bm = e.glaiveBoomerangs[i];
    if (bm.state === 'DELAY') {
      bm.delayTimer -= edt;
      bm.x = e.x;
      bm.y = e.y;
      bm.startX = e.x;
      bm.startY = e.y;
      if (bm.delayTimer <= 0) {
        bm.state = 'OUTBOUND';
        this.audio?.glaiveThrow(true);
      }
      continue;
    }

    if (bm.state === 'OUTBOUND') {
      bm.t += edt / bm.outDur;
      const u = clamp(bm.t, 0, 1);
      const ease = 1 - Math.pow(1 - u, 1.55);
      const inv = 1 - ease;
      const nxB = inv * inv * bm.startX + 2 * inv * ease * bm.ctrlX + ease * ease * bm.apexX;
      const nyB = inv * inv * bm.startY + 2 * inv * ease * bm.ctrlY + ease * ease * bm.apexY;
      const dynBmHit = this.checkDynamicOrThinPointHit(nxB, nyB, 6);
      if (this.isTileSolid(Math.floor(nxB / TILE_SIZE), Math.floor(nyB / TILE_SIZE), false) || dynBmHit.hit) {
        bm.state = 'APEX';
        bm.isCyan = true;
        bm.apexTimer = Math.min(bm.apexTimer, 0.25);
        if (dynBmHit.hit) this.emitBlockSparks(bm.x, bm.y, dynBmHit.color);
        this.spawnParticles(bm.x, bm.y, 6, '#38f9d7', 110, 0.22, 2.6, 0);
      } else {
        bm.x = nxB;
        bm.y = nyB;
      }
      bm.spin -= edt * 22;
      bm.isCyan = u > 0.84;
      bm.trail.unshift({ x: bm.x, y: bm.y });
      if (bm.trail.length > 12) bm.trail.pop();
      if (bm.t >= 1) {
        bm.state = 'APEX';
        bm.isCyan = true;
        if (!bm.apexNotified) {
          bm.apexNotified = true;
          this.audio?.glaiveApex();
          this.addShockwave(bm.x, bm.y, 44, '#38f9d7', 260);
        }
      }
    } else if (bm.state === 'APEX') {
      bm.isCyan = true;
      bm.spin -= edt * 11;
      bm.apexTimer -= edt;
      bm.trail.unshift({ x: bm.x, y: bm.y });
      if (bm.trail.length > 8) bm.trail.pop();
      if (bm.apexTimer <= 0) {
        bm.state = 'RETURN';
        bm.t = 0;
        bm.startX = bm.x;
        bm.startY = bm.y;
      }
    } else if (bm.state === 'RETURN') {
      bm.t += edt / bm.retDur;
      const u = clamp(bm.t, 0, 1);
      const ease = Math.pow(u, 1.25);
      const inv = 1 - ease;
      const rcX = (bm.startX + e.x) * 0.5;
      const rcY = (bm.startY + e.y) * 0.5 + bm.retCtrlOffset;
      bm.x = inv * inv * bm.startX + 2 * inv * ease * rcX + ease * ease * e.x;
      bm.y = inv * inv * bm.startY + 2 * inv * ease * rcY + ease * ease * e.y;
      bm.spin -= edt * 20;
      bm.isCyan = u < 0.45;
      bm.trail.unshift({ x: bm.x, y: bm.y });
      if (bm.trail.length > 12) bm.trail.pop();
      if (u >= 0.96 || Math.hypot(bm.x - e.x, bm.y - e.y) < 22) {
        this.audio?.glaiveCatch();
        e.glaiveCradleVel -= 140;
        e.glaiveBoomerangs.splice(i, 1);
        continue;
      }
    } else if (bm.state === 'FROZEN') {
      bm.isCyan = true;
      bm.freezeTimer -= edt;
      if (bm.freezeTimer <= 0) {
        bm.state = 'RETURN';
        bm.t = 0;
        bm.startX = bm.x;
        bm.startY = bm.y;
      }
    } else if (bm.state === 'DEFLECTED') {
      bm.isCyan = true;
      // Mild homing onto R-29 so deflected blade always feels super crisp!
      const hdx = e.x - bm.x;
      const hdy = e.y - bm.y;
      const hlen = Math.hypot(hdx, hdy) || 1;
      const spd = Math.hypot(bm.vx, bm.vy) || 1180;
      bm.vx = (hdx / hlen) * spd;
      bm.vy = (hdy / hlen) * spd;
      bm.x += bm.vx * edt;
      bm.y += bm.vy * edt;
      bm.spin -= edt * 32;
      bm.life -= edt;
      bm.trail.unshift({ x: bm.x, y: bm.y });
      if (bm.trail.length > 14) bm.trail.pop();

      if (Math.hypot(bm.x - e.x, bm.y - e.y) < 30 && e.invulnTimer <= 0) {
        // RETOUR CRITIQUE! R-29 sliced by its own boomerang!
        e.hp -= 1;
        e.hitFlash = 0.24;
        e.glaiveCritFlash = 1.0;
        e.invulnTimer = 0.35;
        e.state = 'stun';
        e.timer = 0.62;
        e.glaiveCradleVel += 340;
        e.glaiveLeanVel += 4.6;
        e.glaiveBoomerangs.splice(i, 1);
        e.glaiveDarts = [];

        this.hitstop = 0.075;
        this.trauma = Math.min(1, this.trauma + 0.65);
        this.audio?.glaiveCrit();
        this.addShockwave(e.x, e.y, 145, '#38f9d7', 480);
        this.spawnParticles(e.x, e.y, 28, '#38f9d7', 270, 0.5, 4.0, 0);
        this.spawnParticles(e.x, e.y, 14, '#ff3cac', 210, 0.38, 3.2, 0);

        if (e.hp <= 0) {
          e.alive = false;
          e.koTimer = 0.45;
          this.score += 750;
          this.audio?.destroy();
          this.addShockwave(e.x, e.y, 220, '#38f9d7', 540);
          this.showToast('Unit R-29 GLAIVE neutralized! (+750)');
        } else {
          tryFlipGlaiveSurface();
          this.showToast(`RETOUR CRITIQUE ! R-29 tranché (${e.hp}/${e.maxHp} HP)`);
        }
        continue;
      }
      if (bm.life <= 0) {
        e.glaiveBoomerangs.splice(i, 1);
        continue;
      }
    }

    // Player interaction with flying Boomerang
    if (bm.state !== 'DEFLECTED' && e.alive) {
      const distB = Math.hypot(p.x - bm.x, p.y - bm.y);
      if (distB < 28 * bm.scale) {
        const deflectable = bm.isCyan || bm.state === 'APEX' || bm.state === 'FROZEN';
        if (p.dashTimer > 0 && deflectable) {
          const bdx = e.x - bm.x;
          const bdy = e.y - bm.y;
          const blen = Math.hypot(bdx, bdy) || 1;
          bm.state = 'DEFLECTED';
          bm.isCyan = true;
          bm.vx = (bdx / blen) * 1180;
          bm.vy = (bdy / blen) * 1180;
          bm.life = 1.05;
          bm.trail = [{ x: bm.x, y: bm.y }];
          p.dashCd = 0;
          p.invuln = Math.max(p.invuln, 0.46);
          this.hitstop = 0.055;
          this.trauma = Math.min(1, this.trauma + 0.38);
          this.audio?.glaiveDeflect();
          this.addShockwave(bm.x, bm.y, 64, '#38f9d7', 400);
          this.spawnParticles(bm.x, bm.y, 18, '#38f9d7', 240, 0.38, 3.4, 0);
          this.showToast('RETOUR CYAN !');
        } else if (bm.state !== 'FROZEN' && p.dashTimer <= 0 && this.hasLineOfSight(bm.x, bm.y, p.x, p.y)) {
          this.damagePlayer(false, p);
        }
      }
    }
  }

  // Player body collision with R-29 GLAIVE (armored chassis -> BLINDÉ!)
  if (e.alive && Math.hypot(p.x - e.x, p.y - e.y) < e.radius + 15) {
    if (p.dashTimer > 0) {
      const away = p.x >= e.x ? 1 : -1;
      p.dashTimer = 0;
      p.vx = away * 310;
      p.vy = -170 * p.gravDir;
      p.invuln = Math.max(p.invuln, 0.42);
      e.glaiveCradleVel -= 180;
      e.glaiveLeanVel += away * 3.2;
      this.hitstop = 0.045;
      this.audio?.armoredParry();
      this.spawnParticles(e.x, e.y, 14, '#95addb', 200, 0.32, 3.2, 30);
      this.showToast('BLINDÉ — Renvoyez son Boomerang CYAN (Dash [Shift] ou Magnet [X/V]) !');
    } else if (this.hasLineOfSight(e.x, e.y, p.x, p.y)) {
      this.damagePlayer(false, p);
    }
  }
  return true;
}
