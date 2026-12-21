// AI and behaviour of the "tether" enemy.
// Returns true when the shared steps (conveyor push, contact damage) must be skipped.

import { TILE_SIZE } from '../../types';
import { getTetherAnchors } from '../../enemyRendererNew';
import type { GameSimulation, EnemyEntity } from '../../simulation';
import { clamp } from '../helpers';

export function updateTether(this: GameSimulation, e: EnemyEntity, dt: number, isAlerted: boolean): boolean {
  const p = this.nearestLivingPlayer(e.x, e.y);
  // UNIT X-16 · THE TETHER (Dyade de Coupure — 3 HP · Standoff patrol, crisp 2-pattern attacks, responsive COUPURE!)
  const tetherDt = dt * (this.isFrozenAt(e.x, e.y) ? 0.5 : 1);
  const worldW = this.level.cols * TILE_SIZE;
  const worldH = this.level.rows * TILE_SIZE;
  const clampX = (v: number) => clamp(v, TILE_SIZE + 32, worldW - TILE_SIZE - 32);
  const clampY = (v: number) => clamp(v, TILE_SIZE + 32, worldH - TILE_SIZE - 32);
  const clampMidX = (v: number) => clamp(v, TILE_SIZE + 96, worldW - TILE_SIZE - 96);
  const clampMidY = (v: number) => clamp(v, TILE_SIZE + 96, worldH - TILE_SIZE - 96);
  const [nA, nB] = e.tetherNodes;
  if (nA && nB) {
    // Decay sweep ribbon, traveling BLINDÉ wave & retracting whips
    if (e.tetherSweepRibbon) {
      e.tetherSweepRibbon.life -= tetherDt;
      if (e.tetherSweepRibbon.life <= 0) e.tetherSweepRibbon = null;
    }
    if (e.tetherWaveProg > 0) {
      e.tetherWaveProg += tetherDt * 3.4;
      if (e.tetherWaveProg >= 1) e.tetherWaveProg = 0;
    }
    for (let wi = e.tetherWhips.length - 1; wi >= 0; wi--) {
      const w = e.tetherWhips[wi];
      const anchorNode = wi === 0 ? nA : nB;
      w.ax = anchorNode.x;
      w.ay = anchorNode.y;
      w.tipX += (w.ax - w.tipX) * Math.min(1, tetherDt * 8.5) + w.vx * tetherDt;
      w.tipY += (w.ay - w.tipY) * Math.min(1, tetherDt * 8.5) + w.vy * tetherDt;
      w.vx *= Math.pow(0.12, tetherDt);
      w.vy *= Math.pow(0.12, tetherDt);
      w.life -= tetherDt;
      if (w.life <= 0) e.tetherWhips.splice(wi, 1);
    }

    if (e.state === 'sweep') {
      e.tetherCordActive = true;
      e.tetherTension += (0.15 - e.tetherTension) * Math.min(1, tetherDt * 5);
      // Hold a readable 165px standoff beside Nova instead of drifting onto the player!
      const tetherLos = this.hasLineOfSight(e.x, e.y, p.x, p.y);
      const leashX = isAlerted ? 520 : 280;
      const leashY = isAlerted ? 420 : 250;
      const rawAimX = isAlerted ? e.alertTargetX : tetherLos ? p.x : e.baseX;
      const rawAimY = isAlerted ? e.alertTargetY : tetherLos ? p.y : e.baseY;
      const standoffSide = e.x <= rawAimX ? -1 : 1;
      const desiredCx = tetherLos || isAlerted
        ? clamp(rawAimX + standoffSide * 165, e.baseX - leashX, e.baseX + leashX)
        : e.baseX;
      const desiredCy = clamp(rawAimY, e.baseY - leashY, e.baseY + leashY);
      const swayX = Math.sin(this.worldTime * 1.55) * 20;
      const swayY = Math.cos(this.worldTime * 2.0) * 12;
      const midX = clampMidX(desiredCx + swayX);
      const midY = clampMidY(desiredCy + swayY);
      // Rigid 128px vertical span around shared clamped center (prevents node collapse against floors/ceilings)
      nA.tx = midX;
      nA.ty = clampY(midY - 64);
      nB.tx = midX;
      nB.ty = clampY(midY + 64);
      e.timer -= tetherDt;
      if (e.timer <= 0 && e.returnGraceTimer <= 0 && tetherLos && Math.hypot(p.x - e.x, p.y - e.y) < (isAlerted ? 760 : 580)) {
        e.state = 'scissor';
        e.timer = 0.95; // Fair 0.95s scissor anticipation with visible dashed magenta corridor!
        const pat = e.patternIndex % 2;
        e.patternIndex++;
        const dirX = e.x <= p.x ? 1 : -1;
        const dirY = e.y <= p.y ? 1 : -1;
        const tgtX = clampMidX(p.x);
        const tgtY = clampMidY(p.y);
        if (pat === 0) {
          // Pattern 0: Horizontal Sweep across player elevation (vertical cord, 128px span)
          const startX = clampX(tgtX - dirX * 116);
          const endX = clampX(tgtX + dirX * 116);
          e.tetherCutStartA = { x: startX, y: clampY(tgtY - 64) };
          e.tetherCutStartB = { x: startX, y: clampY(tgtY + 64) };
          e.tetherCutEndA = { x: endX, y: clampY(tgtY - 64) };
          e.tetherCutEndB = { x: endX, y: clampY(tgtY + 64) };
        } else {
          // Pattern 1: Vertical Drop/Rise across player X (horizontal cord, 128px span)
          const startY = clampY(tgtY - dirY * 106);
          const endY = clampY(tgtY + dirY * 106);
          e.tetherCutStartA = { x: clampX(tgtX - 64), y: startY };
          e.tetherCutStartB = { x: clampX(tgtX + 64), y: startY };
          e.tetherCutEndA = { x: clampX(tgtX - 64), y: endY };
          e.tetherCutEndB = { x: clampX(tgtX + 64), y: endY };
        }
        this.audio?.tetherScissor();
      }
    } else if (e.state === 'scissor') {
      e.tetherCordActive = true;
      e.tetherTension = clamp(e.tetherTension + tetherDt * 1.35, 0, 1);
      if (e.tetherCutStartA && e.tetherCutStartB) {
        nA.tx = e.tetherCutStartA.x;
        nA.ty = e.tetherCutStartA.y;
        nB.tx = e.tetherCutStartB.x;
        nB.ty = e.tetherCutStartB.y;
      }
      e.timer -= tetherDt;
      if (e.timer <= 0) {
        e.state = 'guillotine';
        e.tetherCutDur = 0.78;
        e.timer = e.tetherCutDur;
        e.tetherCutStartA = { x: nA.x, y: nA.y };
        e.tetherCutStartB = { x: nB.x, y: nB.y };
        this.audio?.tetherSlice();
        if (e.tetherCutEndA && e.tetherCutEndB) {
          e.tetherSweepRibbon = {
            ax0: nA.x,
            ay0: nA.y,
            bx0: nB.x,
            by0: nB.y,
            ax1: nA.x,
            ay1: nA.y,
            bx1: nB.x,
            by1: nB.y,
            life: 0.78,
            maxLife: 0.78,
          };
        }
      }
    } else if (e.state === 'guillotine') {
      e.tetherCordActive = true;
      e.tetherTension = 1;
      e.timer -= tetherDt;
      if (e.tetherCutStartA && e.tetherCutStartB && e.tetherCutEndA && e.tetherCutEndB) {
        const dur = Math.max(0.1, e.tetherCutDur || 0.78);
        const prog = clamp(1 - Math.max(0, e.timer) / dur, 0, 1);
        const ease = prog < 0.5 ? 2 * prog * prog : 1 - Math.pow(-2 * prog + 2, 2) / 2;
        const sMidX = (e.tetherCutStartA.x + e.tetherCutStartB.x) * 0.5;
        const sMidY = (e.tetherCutStartA.y + e.tetherCutStartB.y) * 0.5;
        const eMidX = (e.tetherCutEndA.x + e.tetherCutEndB.x) * 0.5;
        const eMidY = (e.tetherCutEndA.y + e.tetherCutEndB.y) * 0.5;
        const hAx = (e.tetherCutStartA.x - e.tetherCutStartB.x) * 0.5;
        const hAy = (e.tetherCutStartA.y - e.tetherCutStartB.y) * 0.5;
        const curCenter = { x: (nA.x + nB.x) * 0.5, y: (nA.y + nB.y) * 0.5 };
        const wantCx = sMidX + (eMidX - sMidX) * ease;
        const wantCy = sMidY + (eMidY - sMidY) * ease;
        this.movePosSlide(curCenter, clampX(wantCx), clampY(wantCy), 12);
        nA.x = clampX(curCenter.x + hAx);
        nA.y = clampY(curCenter.y + hAy);
        nB.x = clampX(curCenter.x - hAx);
        nB.y = clampY(curCenter.y - hAy);
        nA.tx = nA.x;
        nA.ty = nA.y;
        nB.tx = nB.x;
        nB.ty = nB.y;
      }
      if (e.tetherSweepRibbon) {
        e.tetherSweepRibbon.ax1 = nA.x;
        e.tetherSweepRibbon.ay1 = nA.y;
        e.tetherSweepRibbon.bx1 = nB.x;
        e.tetherSweepRibbon.by1 = nB.y;
      }
      if (e.timer <= 0) {
        e.state = 'sweep';
        e.timer = 1.9;
        e.returnGraceTimer = 0.72;
        e.tetherCutStartA = null;
        e.tetherCutStartB = null;
        e.tetherCutEndA = null;
        e.tetherCutEndB = null;
      }
    } else if (e.state === 'rupture') {
      e.tetherCordActive = false;
      e.tetherTension = 0;
      // Anchor nodes neatly side-by-side around center during Rupture so chaining 3 hits is crystal clear!
      const rMidX = clampMidX((nA.x + nB.x) * 0.5);
      const rMidY = clampMidY((nA.y + nB.y) * 0.5);
      nA.tx = clampX(rMidX - 56);
      nA.ty = rMidY;
      nB.tx = clampX(rMidX + 56);
      nB.ty = rMidY;
      e.timer -= tetherDt;
      if (e.timer <= 0) {
        e.state = 'sweep';
        e.tetherCordActive = true;
        e.timer = 1.95;
        e.returnGraceTimer = 0.72;
      }
    }

    // Smooth CAPPED node physics & jaw spring (strictly <= 360px/s during scissor setup)
    const follow = e.state === 'scissor' ? 8.5 : e.returnGraceTimer > 0 ? 4.0 : e.state === 'rupture' ? 4.4 : 5.4;
    const maxNodeSpd = e.state === 'scissor' ? 360 : e.returnGraceTimer > 0 ? 185 : e.state === 'rupture' ? 210 : 250;
    const targetOpen = e.state === 'rupture' ? 6.0 : 0;
    for (const nd of e.tetherNodes) {
      if (e.state !== 'guillotine') {
        const [nx, ny] = this.moveTowards2D(nd.x, nd.y, nd.tx, nd.ty, follow, maxNodeSpd, tetherDt);
        this.movePosSlide(nd, nx, ny, 13);
      }
      // Damped harmonic spring on jaw opening
      const force = (targetOpen - nd.open) * 180 - nd.openVel * 16;
      nd.openVel += force * tetherDt;
      nd.open = clamp(nd.open + nd.openVel * tetherDt, 0, 7.5);
    }

    // Orient mirrored nodes along the tether normal
    const dxN = nB.x - nA.x;
    const dyN = nB.y - nA.y;
    const baseAng = Math.atan2(dyN, dxN) - Math.PI * 0.5;
    nA.ang = baseAng;
    nB.ang = baseAng;
    e.x = (nA.x + nB.x) * 0.5;
    e.y = (nA.y + nB.y) * 0.5;

    // 1. Plasma Cord interaction: Dash across the exposed cord -> COUPURE! (Non-lethal during 'scissor' staging or returnGrace!)
    let severedThisFrame = false;
    if (e.tetherCordActive) {
      const anc = getTetherAnchors(e.tetherNodes);
      if (anc) {
        const distCord = this.distPointToSegment(p.x, p.y, anc.ax, anc.ay, anc.bx, anc.by);
        const crossed = this.segmentsIntersect(p.prevX, p.prevY, p.x, p.y, anc.ax, anc.ay, anc.bx, anc.by);
        const nearNodeA = Math.hypot(p.x - nA.x, p.y - nA.y) < 22;
        const nearNodeB = Math.hypot(p.x - nB.x, p.y - nB.y) < 22;
        if (!nearNodeA && !nearNodeB && (distCord < 30 || crossed)) {
          if (p.dashTimer > 0) {
            // COUPURE! Sever plasma filament into 2 retracting whips, expose cyan capacitors, and reset Dash!
            severedThisFrame = true;
            e.tetherCordActive = false;
            e.state = 'rupture';
            e.timer = 3.5;
            e.returnGraceTimer = 0;
            e.invulnTimer = 0.12;
            p.dashCd = 0; // Immediate Dash follow-up into exposed cyan nodes!
            e.tetherCutStartA = null;
            e.tetherCutStartB = null;
            e.tetherCutEndA = null;
            e.tetherCutEndB = null;
            const midX = (anc.ax + anc.bx) * 0.5;
            const midY = (anc.ay + anc.by) * 0.5;
            e.tetherWhips = [
              { ax: anc.ax, ay: anc.ay, tipX: midX, tipY: midY, vx: -anc.ny * 120, vy: anc.nx * 120, life: 0.42, maxLife: 0.42, phase: 0 },
              { ax: anc.bx, ay: anc.by, tipX: midX, tipY: midY, vx: anc.ny * 120, vy: -anc.nx * 120, life: 0.42, maxLife: 0.42, phase: 2.3 },
            ];
            const rMidX = clampMidX(midX);
            const rMidY = clampMidY(midY);
            nA.tx = clampX(rMidX - 56);
            nA.ty = rMidY;
            nB.tx = clampX(rMidX + 56);
            nB.ty = rMidY;
            p.invuln = Math.max(p.invuln, 0.42);
            this.hitstop = 0.042;
            this.trauma = Math.min(1, this.trauma + 0.48);
            this.audio?.tetherCut();
            this.addShockwave(midX, midY, 130, '#38f9d7', 480);
            this.spawnParticles(midX, midY, 20, '#38f9d7', 250, 0.42, 3.6, 20, 'spark');
            this.spawnParticles(midX, midY, 14, '#e040fb', 210, 0.38, 3.2, 40, 'shard');
            this.addFloatingText(midX, midY - 22, 'COUPURE!', '#38f9d7', 1.15);
            this.showToast('COUPURE ! Cordon coupé + Dash rechargé — Frappez un cœur cyan !');
          } else if (e.state !== 'scissor' && e.returnGraceTimer <= 0 && this.hasLineOfSight((anc.ax + anc.bx) * 0.5, (anc.ay + anc.by) * 0.5, p.x, p.y)) {
            this.damagePlayer(false, p);
          }
        }
      }
    }

    // 2. Wing-Sled Node collision (Alpha or Beta — passive setup/rupture/return contact is non-lethal!)
    if (!severedThisFrame) for (let ni = 0; ni < 2; ni++) {
      const nd = e.tetherNodes[ni];
      const nodeHitRad = e.state === 'rupture' ? 44 : 34;
      if (Math.hypot(p.x - nd.x, p.y - nd.y) < nodeHitRad) {
        if (p.dashTimer > 0) {
          if (e.state !== 'rupture') {
            // BLINDÉ while plasma cord is intact — shockwave travels along cord to partner!
            const away = p.x >= nd.x ? 1 : -1;
            p.dashTimer = 0;
            p.vx = away * 320;
            p.vy = -210;
            p.invuln = Math.max(p.invuln, 0.42);
            e.tetherWaveProg = 0.01;
            e.tetherWaveFrom = ni;
            e.blockFlash = 0.34;
            this.hitstop = 0.045;
            this.trauma = Math.min(1, this.trauma + 0.35);
            this.audio?.armoredParry();
            this.addShockwave(nd.x, nd.y, 82, '#e040fb', 380);
            this.spawnParticles(nd.x, nd.y, 16, '#e040fb', 220, 0.35, 3.4, 40, 'spark');
            this.addFloatingText(nd.x, nd.y - 24, 'BLINDÉ', '#e040fb', 0.95);
            this.showToast('BLINDÉ — Dash across X-16 plasma cord to sever it first!');
            break;
          } else if (e.invulnTimer <= 0) {
            // CRITIQUE! Open mint-cyan capacitor struck!
            e.hp -= 1;
            e.hitFlash = 0.22;
            e.invulnTimer = 0.24;
            p.dashTimer = 0;
            p.vx = -(p.dashDirX || p.facing) * 145;
            p.vy = -110 * p.gravDir;
            p.invuln = Math.max(p.invuln, 0.48);
            this.hitstop = 0.058;
            this.trauma = Math.min(1, this.trauma + 0.58);
            if (e.hp > 0) {
              p.dashCd = 0; // Smooth chain-dash follow-up while rupture stays open!
              e.timer = Math.max(e.timer, 1.5);
              this.audio?.bossHit();
              this.addShockwave(nd.x, nd.y, 125, '#38f9d7', 460);
              this.spawnParticles(nd.x, nd.y, 24, '#38f9d7', 260, 0.46, 3.8, 40, 'shard');
              this.addFloatingText(nd.x, nd.y - 26, 'CRITIQUE!', '#38f9d7', 1.15);
              this.showToast(`CRITIQUE ! Cœur X-16 touché (${e.hp}/${e.maxHp} PV) — Enchaînez !`);
            } else {
              e.alive = false;
              e.koTimer = 0.42;
              this.score += 650;
              this.audio?.destroy();
              this.addShockwave(nA.x, nA.y, 145, '#38f9d7', 500);
              this.addShockwave(nB.x, nB.y, 145, '#e040fb', 480);
              this.spawnEnemyExplosion(nA.x, nA.y, '#38f9d7', '#e040fb', false);
              this.spawnEnemyExplosion(nB.x, nB.y, '#e040fb', '#38f9d7', false);
              this.addFloatingText(e.x, e.y - 30, '+650', '#38f9d7', 1.25);
              this.showToast('Unit X-16 THE TETHER neutralized! (+650)');
            }
            break;
          }
        } else if (e.state !== 'scissor' && e.state !== 'rupture' && e.returnGraceTimer <= 0 && this.hasLineOfSight(nd.x, nd.y, p.x, p.y)) {
          this.damagePlayer(false, p);
          break;
        }
      }
    }
  }
  return true;
}
