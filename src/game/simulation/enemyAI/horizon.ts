// AI and behaviour of the "horizon" enemy.
// Returns true when the shared steps (conveyor push, contact damage) must be skipped.

import { TILE_SIZE } from '../../types';
import type { GameSimulation, EnemyEntity } from '../../simulation';
import { clamp } from '../helpers';

export function updateHorizon(this: GameSimulation, e: EnemyEntity, dt: number, isAlerted: boolean): boolean {
  const p = this.nearestLivingPlayer(e.x, e.y);
  // UNIT Z-22 · HORIZON (Challenging Apex Zero-G Anomaly — 3 HP · Precision Rotating Gate + Tide Lockout + Repositioning!)
  const worldW = this.level.cols * TILE_SIZE;
  const worldH = this.level.rows * TILE_SIZE;
  const rage = 3 - e.hp;
  // Tactical hover & smooth repositioning (converges toward Alarm-announced coordinates when alerted!)
  if (isAlerted) {
    e.horizonTargetX = clamp(e.alertTargetX, TILE_SIZE + 120, worldW - TILE_SIZE - 120);
    e.horizonTargetY = clamp(e.alertTargetY - 32, TILE_SIZE + 95, worldH - TILE_SIZE - 110);
  }
  const bobY = Math.sin(this.worldTime * (2.3 + rage * 0.5) + e.baseX * 0.01) * (10 + rage * 3);
  const [hx, hy] = this.moveTowards2D(e.x, e.y, e.horizonTargetX, e.horizonTargetY + bobY, 3.4, 185, dt);
  this.movePosSlide(e, hx, hy, 20);

  e.horizonOuterRot += dt * (1.35 + rage * 0.55);
  e.horizonInnerRot -= dt * (2.05 + rage * 0.65);
  e.horizonGateAngle = (e.horizonGateAngle + dt * e.horizonGateDir * (0.78 + rage * 0.34)) % (Math.PI * 2);
  e.horizonRingExpand += (0 - e.horizonRingExpand) * Math.min(1, dt * 6);
  e.horizonSlingshotFlash = Math.max(0, e.horizonSlingshotFlash - dt * 2.5);
  e.horizonInvertedTimer = Math.max(0, e.horizonInvertedTimer - dt);
  e.horizonGateLockedTimer = Math.max(0, e.horizonGateLockedTimer - dt);
  const gateLocked = e.state === 'telegraph' || e.horizonGateLockedTimer > 0;

  // Escalating Spiral Tide Blade Attack Cycle + Phase 2/3 Polarity Inversion & Gravity Snap!
  const distPlayer = Math.hypot(p.x - e.x, p.y - e.y);
  const detectRange = isAlerted ? 640 : 520;
  if (e.state === 'active') {
    e.horizonTelegraphProg = 0;
    e.timer -= dt;
    if (e.timer <= 0 && distPlayer < detectRange && (isAlerted || this.hasLineOfSight(e.x, e.y, p.x, p.y))) {
      e.state = 'telegraph';
      e.timer = Math.max(0.42, 0.52 - rage * 0.04);
    }
  } else if (e.state === 'telegraph') {
    e.timer -= dt;
    const dur = Math.max(0.42, 0.52 - rage * 0.04);
    e.horizonTelegraphProg = clamp(1 - e.timer / dur, 0, 1);
    e.horizonRingExpand += (-3.5 - e.horizonRingExpand) * Math.min(1, dt * 9);
    if (e.timer <= 0) {
      e.state = 'active';
      e.timer = Math.max(0.95, 1.5 - rage * 0.25);
      e.horizonGateLockedTimer = 0.65 + rage * 0.12; // Gate stays sealed briefly during blade burst!
      e.horizonRingExpand = 10;
      e.horizonTelegraphProg = 0;
      const bladeCount = rage === 0 ? 3 : rage === 1 ? 5 : 6;
      const baseA = Math.atan2(p.y - e.y, p.x - e.x);
      for (let bi = 0; bi < bladeCount; bi++) {
        const a = baseA + (bi * Math.PI * 2) / bladeCount;
        e.horizonBlades.push({
          x: e.x + Math.cos(a) * 26,
          y: e.y + Math.sin(a) * 26,
          angle: a,
          dist: 26,
          speed: 195 + rage * 34,
          spin: (1.75 + rage * 0.25) * (bi % 2 === 0 ? 1 : -1),
          life: 2.0,
          maxLife: 2.0,
          trail: [],
        });
      }
      this.audio?.horizonTide();
      // Phase 2/3: frequent polarity inversion + radial Gravity Snap shockwave!
      e.attackToggle = (e.attackToggle + 1) % 2;
      if (e.hp <= 2 && (e.attackToggle === 1 || e.hp === 1)) {
        e.horizonInvertedTimer = 2.1;
        this.audio?.horizonInvert();
        this.enemyWaves.push({
          x: e.x,
          y: e.y,
          r: 22,
          maxR: e.horizonFieldR + 45,
          color: '#ff2a85',
          speed: 360,
          alpha: 0.92,
          pushForce: 320,
        });
      }
    }
  }

  // Update Spiral Tide Blades
  for (let bi = e.horizonBlades.length - 1; bi >= 0; bi--) {
    const b = e.horizonBlades[bi];
    b.life -= dt;
    b.dist += b.speed * dt;
    b.angle += b.spin * dt;
    b.x = e.x + Math.cos(b.angle) * b.dist;
    b.y = e.y + Math.sin(b.angle) * b.dist;
    b.trail.unshift({ x: b.x, y: b.y });
    if (b.trail.length > 8) b.trail.pop();
    const dynBladeHit = this.checkDynamicOrThinPointHit(b.x, b.y, 4);
    if (this.isTileSolid(Math.floor(b.x / TILE_SIZE), Math.floor(b.y / TILE_SIZE), false) || dynBladeHit.hit) {
      this.spawnParticles(b.x, b.y, 6, dynBladeHit.hit ? (dynBladeHit.color ?? '#38f9d7') : '#ff2a85', 110, 0.24, 2.6, 0);
      if (dynBladeHit.hit) this.emitBlockSparks(b.x, b.y, dynBladeHit.color);
      e.horizonBlades.splice(bi, 1);
      continue;
    }
    if (b.life <= 0) {
      e.horizonBlades.splice(bi, 1);
      continue;
    }
    if (p.dashTimer <= 0 && p.slingshotTimer <= 0 && Math.hypot(p.x - b.x, p.y - b.y) < 17 && this.hasLineOfSight(b.x, b.y, p.x, p.y)) {
      this.damagePlayer(false, p);
      e.horizonBlades.splice(bi, 1);
    }
  }

  // 1. Precision Cyan Slingshot Gate Arc Entry (must be OPEN and aimed INWARD!) -> Launch HYPER-FRONDE!
  if (p.dashTimer > 0 && p.slingshotTimer <= 0) {
    const prevDist = Math.hypot(p.prevX - e.x, p.prevY - e.y);
    const curDist = Math.hypot(p.x - e.x, p.y - e.y);
    const nearGateRing =
      (prevDist >= e.horizonFieldR - 22 && curDist <= e.horizonFieldR + 22) ||
      Math.abs(curDist - e.horizonFieldR) < 22;
    if (nearGateRing) {
      const pAng = Math.atan2(p.y - e.y, p.x - e.x);
      const diff = Math.abs(this.angleDiff(pAng, e.horizonGateAngle));
      const toCenterX = (e.x - p.x) / Math.max(1, curDist);
      const toCenterY = (e.y - p.y) / Math.max(1, curDist);
      const inwardDot = p.dashDirX * toCenterX + p.dashDirY * toCenterY;
      if (diff <= e.horizonGateHalfSpan + 0.1 && inwardDot > 0.15) {
        if (gateLocked) {
          // Sealed magenta gate during Tide Surge -> bounces player back!
          p.dashTimer = 0;
          p.vx = -toCenterX * 320;
          p.vy = -toCenterY * 260;
          p.invuln = Math.max(p.invuln, 0.35);
          this.hitstop = 0.035;
          this.audio?.armoredParry();
          this.addShockwave(p.x, p.y, 84, '#ff2a85', 380);
          this.showToast('VERROUILLÉ — Attends la fin de la vague (Portail Cyan) !');
        } else {
          p.slingshotTimer = 0.38;
          p.slingshotTargetId = e.id;
          p.slingshotTrail = [{ x: p.x, y: p.y }];
          p.dashTimer = 0;
          p.invuln = Math.max(p.invuln, 0.55);
          e.horizonSlingshotFlash = 1.0;
          this.hitstop = 0.032;
          this.trauma = Math.min(1, this.trauma + 0.28);
          this.audio?.horizonSlingshot();
          this.addShockwave(p.x, p.y, 110, '#38f9d7', 460);
          this.spawnParticles(p.x, p.y, 18, '#38f9d7', 220, 0.38, 3.4, 0);
          this.showToast('FRONDE ! Hyper-launch locked onto Z-22 Spire!');
        }
      }
    }
  }

  // 2. Spire Core Impact
  if (Math.hypot(p.x - e.x, p.y - e.y) < e.radius + 18) {
    if (p.slingshotTimer > 0 && p.slingshotTargetId === e.id && e.invulnTimer <= 0) {
      // HYPER-FRONDE CRITICAL STRIKE!
      e.hp -= 1;
      e.hitFlash = 0.24;
      e.invulnTimer = 0.45;
      e.horizonRingExpand = 13;
      e.horizonSlingshotFlash = 1.0;
      // Clear only inner blades near the Spire so outer spiral blades still require awareness!
      e.horizonBlades = e.horizonBlades.filter((bl) => Math.hypot(bl.x - e.x, bl.y - e.y) > 95);
      // Reverse gate spin, jump gate to opposite side & lock briefly while Horizon repositions!
      e.horizonGateDir = (e.horizonGateDir * -1) as 1 | -1;
      e.horizonGateAngle = (e.horizonGateAngle + Math.PI) % (Math.PI * 2);
      e.horizonGateLockedTimer = 0.75;
      const shiftSign = p.x >= e.baseX ? -1 : 1;
      e.horizonTargetX = clamp(e.baseX + shiftSign * 85, TILE_SIZE + 120, worldW - TILE_SIZE - 120);
      e.horizonTargetY = clamp(e.baseY + (e.hp === 1 ? -34 : 26), TILE_SIZE + 95, worldH - TILE_SIZE - 110);

      const dirLen = Math.max(1, Math.hypot(p.vx, p.vy));
      p.vx = (p.vx / dirLen) * 340;
      p.vy = (p.vy / dirLen) * 340;
      p.slingshotTimer = 0;
      p.slingshotTargetId = null;
      p.dashCd = 0; // Immediate Dash Reset!
      p.invuln = Math.max(p.invuln, 0.65);
      this.hitstop = 0.075;
      this.trauma = Math.min(1, this.trauma + 0.65);
      this.audio?.horizonCrit();
      this.addShockwave(e.x, e.y, 175, '#38f9d7', 520);
      this.spawnParticles(e.x, e.y, 30, '#38f9d7', 290, 0.52, 4.2, 10);
      this.spawnParticles(e.x, e.y, 16, '#ffffff', 240, 0.36, 3.2, 0);

      if (e.hp > 0) {
        // Counter-retaliation pulse on entering Phase 2 / Phase 3!
        e.horizonInvertedTimer = 1.9;
        this.showToast(`FRONDE CRITIQUE ! Z-22 Phase ${4 - e.hp} engagée ! (${e.hp}/${e.maxHp} HP)`);
      } else {
        e.alive = false;
        e.koTimer = 0.45;
        this.score += 750;
        this.audio?.destroy();
        this.addShockwave(e.x, e.y, 240, '#e040fb', 560);
        this.showToast('Unit Z-22 HORIZON collapsed! (+750)');
      }
    } else if (p.dashTimer > 0) {
      // Normal dash without Hyper-Fronde -> BLINDÉ!
      const away = p.x >= e.x ? 1 : -1;
      p.dashTimer = 0;
      p.vx = away * 320;
      p.vy = -210;
      p.invuln = Math.max(p.invuln, 0.42);
      e.blockFlash = 0.34;
      this.hitstop = 0.045;
      this.trauma = Math.min(1, this.trauma + 0.35);
      this.audio?.armoredParry();
      this.addShockwave(e.x, e.y, 88, '#e040fb', 380);
      this.spawnParticles(e.x, e.y, 16, '#e040fb', 220, 0.35, 3.4, 40);
      this.showToast('BLINDÉ — Dash through the Cyan Slingshot Gate Arc to launch FRONDE!');
    } else if (p.slingshotTimer <= 0 && this.hasLineOfSight(e.x, e.y, p.x, p.y)) {
      this.damagePlayer(false, p);
    }
  }
  return true;
}
