// Visual feedback: particles, shockwaves, floating text, squash, antenna, toasts.
// Methods of GameSimulation, attached to its prototype in ../simulation.ts.

import { TILE_SIZE, TileType } from '../types';
import type { GameSimulation, ParticleKind, PlayerState } from '../simulation';
import { MAX_PARTICLES } from '../simulation';
import { clamp } from './helpers';

export function showToast(this: GameSimulation, msg: string): void {
  this.toastMessage = msg;
  this.toastTimer = 2.6;
}

export function spawnParticles(this: GameSimulation, 
  x: number,
  y: number,
  count: number,
  color: string,
  speed = 150,
  life = 0.42,
  size = 3.5,
  grav = 140,
  kind: ParticleKind = 'spark',
  drag = 0.98
): void {
  for (let i = 0; i < count; i++) {
    const slot = this.particles[this.particleCursor];
    this.particleCursor = (this.particleCursor + 1) % MAX_PARTICLES;
    const a = Math.random() * Math.PI * 2;
    const s = (0.25 + Math.random() * 0.85) * speed;
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.vx = Math.cos(a) * s;
    slot.vy = Math.sin(a) * s;
    slot.life = life;
    slot.maxLife = life;
    slot.color = color;
    slot.size = size * (0.6 + Math.random() * 0.7);
    slot.grav = grav;
    slot.kind = kind;
    slot.drag = drag;
    slot.rot = Math.random() * Math.PI * 2;
    slot.vrot = (Math.random() - 0.5) * 9;
  }
}

export function spawnDirectionalParticles(this: GameSimulation, 
  x: number,
  y: number,
  dirAngle: number,
  spreadRad: number,
  count: number,
  color: string,
  speed = 160,
  life = 0.36,
  size = 3.2,
  grav = 120,
  kind: ParticleKind = 'spark'
): void {
  for (let i = 0; i < count; i++) {
    const slot = this.particles[this.particleCursor];
    this.particleCursor = (this.particleCursor + 1) % MAX_PARTICLES;
    const a = dirAngle + (Math.random() - 0.5) * spreadRad;
    const s = (0.35 + Math.random() * 0.75) * speed;
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.vx = Math.cos(a) * s;
    slot.vy = Math.sin(a) * s;
    slot.life = life * (0.75 + Math.random() * 0.45);
    slot.maxLife = slot.life;
    slot.color = color;
    slot.size = size * (0.65 + Math.random() * 0.6);
    slot.grav = grav;
    slot.kind = kind;
    slot.drag = kind === 'smoke' ? 0.92 : 0.97;
    slot.rot = Math.random() * Math.PI * 2;
    slot.vrot = (Math.random() - 0.5) * 8;
  }
}

export function addFloatingText(this: GameSimulation, x: number, y: number, text: string, color: string, scale = 1): void {
  if (this.floatingTexts.length > 36) this.floatingTexts.shift();
  this.floatingTexts.push({
    x,
    y,
    vy: -56,
    text,
    color,
    scale,
    life: 0.95,
    maxLife: 0.95,
  });
}

export function spawnEnemyExplosion(this: GameSimulation, x: number, y: number, primaryCol: string, secondaryCol: string, heavy = false): void {
  const pieces = heavy ? 16 : 7;
  for (let i = 0; i < pieces; i++) {
    const ang = (i / pieces) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
    const spd = (heavy ? 180 : 120) + Math.random() * (heavy ? 240 : 150);
    if (this.enemyDebris.length > 90) this.enemyDebris.shift();
    this.enemyDebris.push({
      x: x + (Math.random() - 0.5) * 14,
      y: y + (Math.random() - 0.5) * 14,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - (heavy ? 160 : 110),
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 14,
      w: (heavy ? 7 : 5) + Math.random() * 6,
      h: (heavy ? 4 : 3) + Math.random() * 4,
      color: i % 3 === 0 ? primaryCol : i % 3 === 1 ? '#8fa3cf' : secondaryCol,
      life: (heavy ? 0.95 : 0.62) + Math.random() * 0.25,
      maxLife: heavy ? 1.15 : 0.85,
    });
  }
  this.spawnParticles(x, y, heavy ? 22 : 10, '#64748b', heavy ? 140 : 95, 0.7, heavy ? 8 : 5.5, -45, 'smoke', 0.92);
  this.spawnParticles(x, y, heavy ? 26 : 12, primaryCol, heavy ? 310 : 220, 0.45, heavy ? 4.2 : 3.2, 60, 'spark', 0.96);
}

export function addShockwave(this: GameSimulation, x: number, y: number, maxR: number, color: string, speed = 460): void {
  this.shockwaves.push({ x, y, r: 8, maxR, color, speed, alpha: 0.95 });
}

export function applySquash(this: GameSimulation, sx: number, sy: number, target?: PlayerState): void {
  const p = target ?? this.player;
  p.sx = sx;
  p.sy = sy;
}

export function emitBlockSparks(this: GameSimulation, x: number, y: number, color = '#38f9d7'): void {
  this.spawnParticles(x, y, 7, color, 145, 0.24, 2.5, 40);
  if (this.bulletBlockSfxCd <= 0) {
    this.bulletBlockSfxCd = 0.07;
    this.audio?.bulletBlock();
  }
}

export function resetAntenna(this: GameSimulation, target?: PlayerState): void {
  const p = target ?? this.player;
  p.antenna = [];
  for (let i = 0; i < 4; i++) {
    p.antenna.push({
      x: p.x - i * 5,
      y: p.y - 22 - i * 4,
      ox: p.x - i * 5,
      oy: p.y - 22 - i * 4,
    });
  }
}

export function updateVerletAntenna(this: GameSimulation, dt: number, target?: PlayerState): void {
  const p = target ?? this.player;
  const ax = p.x - p.facing * 6;
  const ay = p.y - p.visualFlip * (p.h * 0.45);
  const nodes = p.antenna;
  if (nodes.length !== 4) return;
  nodes[0].x = ax;
  nodes[0].y = ay;

  const damp = p.inZeroG ? 0.94 : 0.88;
  const gravY = p.inZeroG ? Math.sin(this.worldTime * 3.2) * 35 : -p.gravDir * 310;
  const dragX = -p.vx * 0.5 - p.facing * (p.inZeroG ? 8 : 24);

  for (let i = 1; i < 4; i++) {
    const n = nodes[i];
    const vx = (n.x - n.ox) * damp;
    const vy = (n.y - n.oy) * damp;
    n.ox = n.x;
    n.oy = n.y;
    n.x += vx + dragX * dt * dt * 5;
    n.y += vy + gravY * dt * dt;
  }

  const seg = 6.2;
  for (let it = 0; it < 5; it++) {
    nodes[0].x = ax;
    nodes[0].y = ay;
    for (let i = 1; i < 4; i++) {
      const prev = nodes[i - 1];
      const curr = nodes[i];
      const dx = curr.x - prev.x;
      const dy = curr.y - prev.y;
      const d = Math.hypot(dx, dy) || 0.001;
      const diff = (d - seg) / d;
      curr.x -= dx * diff;
      curr.y -= dy * diff;
    }
  }
}

export function updateVisualFX(this: GameSimulation, dt: number): void {
  this.gateSfxCd = Math.max(0, this.gateSfxCd - dt);
  this.bridgeSfxCd = Math.max(0, this.bridgeSfxCd - dt);
  this.bulletBlockSfxCd = Math.max(0, this.bulletBlockSfxCd - dt);
  if (this.shardComboTimer > 0) {
    this.shardComboTimer = Math.max(0, this.shardComboTimer - dt);
    if (this.shardComboTimer <= 0) this.shardComboCount = 0;
  }

  for (let i = 0; i < MAX_PARTICLES; i++) {
    const pt = this.particles[i];
    if (!pt.active) continue;
    pt.life -= dt;
    if (pt.life <= 0) {
      pt.active = false;
      continue;
    }
    if (pt.drag !== 1) {
      const dMul = Math.pow(pt.drag, dt * 60);
      pt.vx *= dMul;
      pt.vy *= dMul;
    }
    pt.vy += pt.grav * dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.rot += pt.vrot * dt;
  }
  const safeDt = Math.max(0, dt);
  for (let i = this.shockwaves.length - 1; i >= 0; i--) {
    const sw = this.shockwaves[i];
    sw.r = Math.max(0, sw.r + sw.speed * safeDt);
    sw.alpha = Math.max(0, 1 - sw.r / Math.max(1, sw.maxR));
    if (sw.r >= sw.maxR) this.shockwaves.splice(i, 1);
  }
  for (let i = this.afterimages.length - 1; i >= 0; i--) {
    this.afterimages[i].alpha -= safeDt * 3.8;
    if (this.afterimages[i].alpha <= 0) this.afterimages.splice(i, 1);
  }

  // Floating score / status popups
  for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
    const ft = this.floatingTexts[i];
    ft.life -= safeDt;
    if (ft.life <= 0) {
      this.floatingTexts.splice(i, 1);
      continue;
    }
    ft.y += ft.vy * safeDt;
    ft.vy *= Math.pow(0.92, safeDt * 60);
  }

  // Water splash rings
  for (let i = this.waterSplashes.length - 1; i >= 0; i--) {
    const ws = this.waterSplashes[i];
    ws.r = Math.max(0, ws.r + 110 * safeDt);
    ws.alpha = Math.max(0, 1 - ws.r / Math.max(1, ws.maxR));
    if (ws.r >= ws.maxR) this.waterSplashes.splice(i, 1);
  }

  // Tumbling metallic enemy KO debris
  for (let i = this.enemyDebris.length - 1; i >= 0; i--) {
    const db = this.enemyDebris[i];
    db.life -= dt;
    if (db.life <= 0) {
      this.enemyDebris.splice(i, 1);
      continue;
    }
    db.vy += 680 * dt;
    db.x += db.vx * dt;
    db.y += db.vy * dt;
    db.rot += db.vrot * dt;
  }

  // Switch trigger -> block energy link pulses
  for (let i = this.switchLinkPulses.length - 1; i >= 0; i--) {
    const lp = this.switchLinkPulses[i];
    lp.t += dt;
    if (lp.t >= lp.dur) this.switchLinkPulses.splice(i, 1);
  }

  // Fullscreen & HUD transient timers
  this.damageVignetteAlpha = Math.max(0, this.damageVignetteAlpha - dt * 1.45);
  this.chromaticFlash = Math.max(0, this.chromaticFlash - dt * 2.6);
  this.slowEndFlash = Math.max(0, this.slowEndFlash - dt * 2.2);
  this.freezeEndFlash = Math.max(0, this.freezeEndFlash - dt * 2.2);
  this.waterFreezeWave = Math.max(0, this.waterFreezeWave - dt * 1.6);
  this.switchMorphProg = Math.min(1, this.switchMorphProg + dt * 5.0);
  if (this.unlockBannerTimer > 0) {
    this.unlockBannerTimer = Math.max(0, this.unlockBannerTimer - dt);
    if (this.unlockBannerTimer <= 0) this.unlockBannerKey = null;
  }
  if (this.sectorBanner) {
    this.sectorBanner.timer -= dt;
    if (this.sectorBanner.timer <= 0) this.sectorBanner = null;
  }
  if (this.portalWarpAnim) {
    this.portalWarpAnim.timer += dt;
    if (this.portalWarpAnim.timer >= this.portalWarpAnim.dur) this.portalWarpAnim = null;
  }

  // Smooth Power Switch lever lerp & Electric Tube 90° rotation lerp
  for (const [idx, v] of this.leverAnimMap.entries()) {
    const tgt = this.activeSwitches.has(idx) ? 1 : 0;
    const next = v + (tgt - v) * Math.min(1, dt * 14);
    if (Math.abs(tgt - next) < 0.004) this.leverAnimMap.set(idx, tgt);
    else this.leverAnimMap.set(idx, next);
  }
  for (const [idx, visAng] of this.tubeRotateAnimMap.entries()) {
    const col = idx % this.level.cols;
    const row = (idx - col) / this.level.cols;
    const tgtAng = ((this.rotations[row]?.[col] ?? 0) & 3) * Math.PI * 0.5;
    const diff = tgtAng - visAng;
    if (Math.abs(diff) < 0.01) this.tubeRotateAnimMap.delete(idx);
    else this.tubeRotateAnimMap.set(idx, visAng + diff * Math.min(1, dt * 18));
  }

  // Laser gate smooth power-off fade + crumble respawn pop
  for (const [idx, cur] of this.laserAnimMap.entries()) {
    const tgt = this.laserActive ? 1 : 0;
    const next = cur + (tgt - cur) * Math.min(1, dt * 10);
    if (Math.abs(tgt - next) < 0.005) this.laserAnimMap.delete(idx);
    else this.laserAnimMap.set(idx, next);
  }
  for (const [idx, pVal] of this.crumbleRespawnMap.entries()) {
    const next = pVal + dt * 3.4;
    if (next >= 1) this.crumbleRespawnMap.delete(idx);
    else this.crumbleRespawnMap.set(idx, next);
  }

  // Ambient Plasma embers & Water bubbles inside visible viewport
  if (Math.random() < 0.45) {
    const c0 = clamp(Math.floor(this.camera.x / TILE_SIZE), 0, this.level.cols - 1);
    const c1 = clamp(Math.floor((this.camera.x + this.camera.w) / TILE_SIZE), 0, this.level.cols - 1);
    const r0 = clamp(Math.floor(this.camera.y / TILE_SIZE), 0, this.level.rows - 1);
    const r1 = clamp(Math.floor((this.camera.y + this.camera.h) / TILE_SIZE), 0, this.level.rows - 1);
    for (let sample = 0; sample < 2; sample++) {
      const sc = c0 + Math.floor(Math.random() * Math.max(1, c1 - c0 + 1));
      const sr = r0 + Math.floor(Math.random() * Math.max(1, r1 - r0 + 1));
      const st = this.tiles[sr]?.[sc];
      if (st === TileType.PLASMA) {
        this.spawnParticles(
          (sc + 0.15 + Math.random() * 0.7) * TILE_SIZE,
          (sr + 0.35) * TILE_SIZE,
          1,
          Math.random() < 0.5 ? '#ff7b00' : '#ff2a78',
          45,
          0.55,
          2.6,
          -85,
          'spark',
          0.96
        );
      } else if (st === TileType.WATER && !this.isCellFrozen(sc, sr)) {
        this.spawnParticles(
          (sc + 0.15 + Math.random() * 0.7) * TILE_SIZE,
          (sr + 0.85) * TILE_SIZE,
          1,
          '#7dd3fc',
          28,
          0.65,
          2.5,
          -55,
          'bubble',
          0.97
        );
      }
    }
  }

  // Key flights: 1) curved arc to keyhole (0..0.38), 2) slide into keyhole (0.38..0.58), 3) turn key inside lock (0.58..1.0)
  for (let i = this.keyFlights.length - 1; i >= 0; i--) {
    const kf = this.keyFlights[i];
    kf.t += dt;
    const u = clamp(kf.t / kf.dur, 0, 1);
    if (u < 0.38) {
      const uFly = u / 0.38;
      const ease = 1 - Math.pow(1 - uFly, 2.1);
      const inv = 1 - ease;
      const destX = kf.targetX;
      const destY = kf.targetY - 14;
      const ctrlX = (kf.startX + destX) * 0.5;
      const ctrlY = Math.min(kf.startY, destY) - 48;
      kf.curX = inv * inv * kf.startX + 2 * inv * ease * ctrlX + ease * ease * destX;
      kf.curY = inv * inv * kf.startY + 2 * inv * ease * ctrlY + ease * ease * destY;
      if (Math.random() < 0.55) {
        this.spawnParticles(kf.curX, kf.curY, 1, '#ffd166', 45, 0.24, 2.4, 20);
      }
    } else if (u < 0.58) {
      const uIns = (u - 0.38) / 0.2;
      const ease = uIns * uIns * (3 - 2 * uIns);
      kf.curX = kf.targetX;
      kf.curY = kf.targetY - 14 * (1 - ease);
      if (u >= 0.56 && !kf.lockTurnPlayed) {
        kf.lockTurnPlayed = true;
        this.audio?.keyLockTurn();
        this.spawnParticles(kf.targetX, kf.targetY, 10, '#ffd166', 115, 0.35, 2.6, 0);
      }
    } else {
      kf.curX = kf.targetX;
      kf.curY = kf.targetY;
      if (!kf.lockTurnPlayed) {
        kf.lockTurnPlayed = true;
        this.audio?.keyLockTurn();
        this.spawnParticles(kf.targetX, kf.targetY, 10, '#ffd166', 115, 0.35, 2.6, 0);
      }
      if (Math.random() < 0.45) {
        this.spawnParticles(kf.targetX, kf.targetY, 1, '#ffe599', 80, 0.26, 2.2, 0);
      }
    }
    if (u >= 1) {
      this.completeKeyDoorUnlock(kf.targetCol, kf.targetRow);
      this.keyFlights.splice(i, 1);
    }
  }

  // Continuous vault door slide-open animation (0 -> 1 smoothly over ~1.1s)
  for (const [idx, v] of this.keyDoorAnimMap.entries()) {
    if (v < 1) {
      this.keyDoorAnimMap.set(idx, Math.min(1, v + dt * 0.92));
    }
  }

  // Smooth pickup swoop animations toward nearest living Nova
  for (let i = this.pickupBurstAnims.length - 1; i >= 0; i--) {
    const pb = this.pickupBurstAnims[i];
    pb.t += dt;
    const u = clamp(pb.t / pb.dur, 0, 1);
    const ease = u * u * (3 - 2 * u);
    const arcLift = Math.sin(u * Math.PI) * 24;
    const tgtP = this.nearestLivingPlayer(pb.startX, pb.startY);
    pb.x = pb.startX + (tgtP.x - pb.startX) * ease;
    pb.y = pb.startY + (tgtP.y - pb.startY) * ease - arcLift;
    if (u >= 1) this.pickupBurstAnims.splice(i, 1);
  }

  // Continuous checkpoint activation unfold (0 -> 1)
  for (const cp of this.checkpoints) {
    const cur = this.checkpointDeployMap.get(cp.id) ?? (cp.active ? 1 : 0);
    const tgt = cp.active ? 1 : 0;
    if (Math.abs(tgt - cur) > 0.002) {
      this.checkpointDeployMap.set(cp.id, cur + (tgt - cur) * Math.min(1, dt * 3.8));
    } else {
      this.checkpointDeployMap.set(cp.id, tgt);
    }
  }

  // Smooth spring plunger depression on Pressure Plates
  for (const pl of this.plates) {
    const cur = this.plateDepressMap.get(pl.id) ?? 0;
    const tgt = pl.pressed || pl.latchedByCrate ? 1 : 0;
    if (Math.abs(tgt - cur) > 0.002) {
      this.plateDepressMap.set(pl.id, cur + (tgt - cur) * Math.min(1, dt * 11.5));
    } else {
      this.plateDepressMap.set(pl.id, tgt);
    }
  }

  // Tumbling debris chunks from shattered CRACK walls
  for (let i = this.crackBreakAnims.length - 1; i >= 0; i--) {
    const cb = this.crackBreakAnims[i];
    cb.life -= dt;
    if (cb.life <= 0) {
      this.crackBreakAnims.splice(i, 1);
      continue;
    }
    cb.vy += 680 * dt;
    cb.x += cb.vx * dt;
    cb.y += cb.vy * dt;
    cb.rot += cb.vrot * dt;
  }
}
