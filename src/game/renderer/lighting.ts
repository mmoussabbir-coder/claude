// Lighting passes: light collection, lightmap, bloom, emissive, shadows, foreground.
// Methods of GravityRenderer, attached to its prototype in ../renderer.ts.

import { ABILITY_LABELS, GameSimulation } from '../simulation';
import { PORTAL_CHANNELS, readPortal } from '../portals';
import { Rotation, TILE_SIZE, TileType, WireType, ZONES, ZoneTheme } from '../types';
import { getCellPortMask, isElectricTube, PORT_D, PORT_L, PORT_R, PORT_U } from '../wiring';
import type { GravityRenderer } from '../renderer';
import { clamp } from './helpers';
import { artA, drawNovaAEmissive } from './artA';

export function pushLight(this: GravityRenderer, x: number, y: number, radius: number, color: string, intensity: number): void {
  if (this.lightCount >= this.lightPool.length) return;
  const slot = this.lightPool[this.lightCount++];
  slot.x = x;
  slot.y = y;
  slot.radius = radius;
  slot.color = color;
  slot.intensity = intensity;
}

export function renderPass4Lightmap(this: GravityRenderer, 
  ctx: CanvasRenderingContext2D,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  ambientHex: string,
  zoom = 1
): void {
  const scale = 0.25;
  const bw = Math.max(1, Math.ceil(viewW * scale));
  const bh = Math.max(1, Math.ceil(viewH * scale));
  if (this.lightCanvas.width !== bw || this.lightCanvas.height !== bh) {
    this.lightCanvas.width = bw;
    this.lightCanvas.height = bh;
  }

  const lctx = this.lightCtx;
  lctx.globalCompositeOperation = 'source-over';
  lctx.globalAlpha = 1;
  lctx.fillStyle = ambientHex;
  lctx.fillRect(0, 0, bw, bh);

  lctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < this.lightCount; i++) {
    const lt = this.lightPool[i];
    const sx = (lt.x - camX) * zoom;
    const sy = (lt.y - camY) * zoom;
    const r = lt.radius * zoom;
    if (sx + r < 0 || sx - r > viewW || sy + r < 0 || sy - r > viewH) continue;
    if (lt.intensity <= 0.01) continue;
    const sp = this.getLightSprite(lt.color);
    lctx.globalAlpha = Math.min(1, lt.intensity);
    lctx.drawImage(sp, (sx - r) * scale, (sy - r) * scale, r * 2 * scale, r * 2 * scale);
  }

  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(this.lightCanvas, 0, 0, viewW, viewH);
  ctx.restore();
}

/** Zero-filter bilinear dual-downscale Emissive Bloom (fast & portable 60 FPS everywhere!) */
export function renderPass5Bloom(this: GravityRenderer, 
  ctx: CanvasRenderingContext2D,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  drawEmissive: (c: CanvasRenderingContext2D) => void
): void {
  const qW = Math.max(1, Math.ceil(viewW * 0.25));
  const qH = Math.max(1, Math.ceil(viewH * 0.25));
  const eW = Math.max(1, Math.ceil(viewW * 0.125));
  const eH = Math.max(1, Math.ceil(viewH * 0.125));

  if (this.bloomQuarter.width !== qW || this.bloomQuarter.height !== qH) {
    this.bloomQuarter.width = qW;
    this.bloomQuarter.height = qH;
    this.bloomEighth.width = eW;
    this.bloomEighth.height = eH;
  }

  const qCtx = this.bloomQuarterCtx;
  qCtx.setTransform(1, 0, 0, 1, 0, 0);
  qCtx.clearRect(0, 0, qW, qH);
  qCtx.save();
  qCtx.scale(0.25, 0.25);
  qCtx.translate(-camX, -camY);
  drawEmissive(qCtx);
  qCtx.restore();

  // Downsample 1/4 -> 1/8 for smooth hardware-free Gaussian-like bloom halo
  const eCtx = this.bloomEighthCtx;
  eCtx.clearRect(0, 0, eW, eH);
  eCtx.imageSmoothingEnabled = true;
  eCtx.drawImage(this.bloomQuarter, 0, 0, eW, eH);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.imageSmoothingEnabled = true;
  ctx.globalAlpha = 0.42;
  ctx.drawImage(this.bloomEighth, 0, 0, viewW, viewH);
  ctx.globalAlpha = 0.24;
  ctx.drawImage(this.bloomQuarter, 0, 0, viewW, viewH);
  ctx.restore();
}

export function renderPass6Foreground(this: GravityRenderer, 
  ctx: CanvasRenderingContext2D,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  theme: ZoneTheme,
  timeSec: number,
  enabled: boolean,
  lowHpRatio: number,
  slowRatio = 0
): void {
  if (!enabled) return;

  // 1. Zone-specific overlay (spaceStrobe / lampFlicker / crystal shimmer)
  const cycle = (timeSec * 0.18) % 1;
  const pulse = Math.pow(Math.max(0, Math.sin(timeSec * 1.15)), 4);
  if (theme.overlayStyle === 'spaceStrobe' || theme.overlayStyle === 'neonFanSign') {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 2; i++) {
      const p = (cycle + i * 0.5) % 1;
      const bx = -280 + p * (viewW + 680);
      const alpha = (0.04 + pulse * 0.04) * Math.sin(p * Math.PI);
      if (alpha <= 0.004) continue;
      const grad = ctx.createLinearGradient(bx, 0, bx + 220, viewH);
      grad.addColorStop(0, theme.accent);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = alpha;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx + 120, 0);
      ctx.lineTo(bx + 360, viewH);
      ctx.lineTo(bx + 185, viewH);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 3. Foreground floating data/dust
  ctx.save();
  for (const d of this.fgParticles) {
    const px = (((d.x + timeSec * d.vx - camX * 1.24) % (viewW + 100)) + (viewW + 100)) % (viewW + 100) - 50;
    const py = (((d.y + timeSec * d.vy - camY * 1.08) % (viewH + 100)) + (viewH + 100)) % (viewH + 100) - 50;
    ctx.globalAlpha = d.alpha;
    ctx.fillStyle = theme.accent;
    if (theme.particleStyle === 'data') {
      ctx.font = `800 ${d.size}px monospace`;
      ctx.fillText(d.glyph, px, py);
    } else {
      ctx.beginPath();
      ctx.arc(px, py, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // 4. Radial vignette
  this.ensureVignette(viewW, viewH);
  ctx.drawImage(this.vignetteCanvas, 0, 0, viewW, viewH);

  // 5. Critical low-HP subtle peripheral pulse
  if (lowHpRatio > 0) {
    ctx.save();
    const g = ctx.createRadialGradient(viewW * 0.5, viewH * 0.5, viewW * 0.25, viewW * 0.5, viewH * 0.5, viewW * 0.65);
    g.addColorStop(0, 'rgba(255,40,80,0)');
    g.addColorStop(1, `rgba(255,40,80,${0.25 * lowHpRatio * (0.6 + 0.4 * Math.sin(timeSec * 8))})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.restore();
  }

  // 6. Chrono Dilation (Slow Time) soft peripheral rim aura & subtle scanline grid
  if (slowRatio > 0) {
    ctx.save();
    const cg = ctx.createRadialGradient(viewW * 0.5, viewH * 0.5, viewW * 0.3, viewW * 0.5, viewH * 0.5, viewW * 0.68);
    cg.addColorStop(0, 'rgba(139, 92, 246, 0)');
    cg.addColorStop(1, `rgba(139, 92, 246, ${0.24 * slowRatio})`);
    ctx.fillStyle = cg;
    ctx.fillRect(0, 0, viewW, viewH);

    ctx.strokeStyle = `rgba(167, 139, 250, ${0.065 * slowRatio})`;
    ctx.lineWidth = 1;
    const offset = (timeSec * 24) % 18;
    ctx.beginPath();
    for (let sy = offset; sy < viewH; sy += 18) {
      ctx.moveTo(0, sy);
      ctx.lineTo(viewW, sy);
    }
    ctx.stroke();
    ctx.restore();
  }
}

export function castShadow(this: GravityRenderer, sim: GameSimulation, cx: number, cy: number, halfH: number, gDir: number) {
  const col = Math.floor(cx / TILE_SIZE);
  if (col < 0 || col >= sim.level.cols) return null;
  const startY = cy + gDir * halfH;
  for (let d = 0; d < 210; d += 8) {
    const py = startY + gDir * d;
    const r = Math.floor(py / TILE_SIZE);
    if (r < 0 || r >= sim.level.rows) break;
    if (sim.isTileSolid(col, r, false) || (sim.tiles[r][col] === TileType.ONEWAY && gDir === 1)) {
      const sy = gDir === 1 ? r * TILE_SIZE : (r + 1) * TILE_SIZE;
      return { y: sy, dist: Math.abs(sy - startY) };
    }
  }
  return null;
}

export function collectSimLights(this: GravityRenderer, 
  sim: GameSimulation,
  theme: ZoneTheme,
  camX: number,
  viewW: number,
  camY: number,
  viewH: number
): void {
  this.lightCount = 0;
  const p = sim.player;
  // Balanced torso-centered fill light so the player's helmet & face stay crisp without glare
  this.pushLight(p.x, p.y, 220, p.freezeTimer > 0 ? '#7ff0ff' : theme.accent, 0.56);

  const { cols, rows } = sim.level;
  const minC = Math.max(0, Math.floor(camX / TILE_SIZE) - 2);
  const maxC = Math.min(cols - 1, Math.ceil((camX + viewW) / TILE_SIZE) + 2);
  const minR = Math.max(0, Math.floor(camY / TILE_SIZE) - 2);
  const maxR = Math.min(rows - 1, Math.ceil((camY + viewH) / TILE_SIZE) + 2);
  const vx0 = camX - 340;
  const vx1 = camX + viewW + 340;
  const vy0 = camY - 340;
  const vy1 = camY + viewH + 340;

  // Ceiling ambient lamps spaced evenly across visible camera window
  const lampStartC = Math.max(3, Math.floor(minC / 8) * 8 + 3);
  const lampRowY = sim.continuousRegions.length > 0 ? Math.max(1.8, minR + 1.8) * TILE_SIZE : 1.8 * TILE_SIZE;
  for (let c = lampStartC; c <= Math.min(cols - 3, maxC); c += 8) {
    this.pushLight(c * TILE_SIZE, lampRowY, 330, '#b5d4ff', 0.58);
  }

  // Viewport-culled powered wiring & terrain lights
  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      const idx = r * cols + c;
      if (sim.powered[idx] && ((c + r) % 2 === 0 || sim.wires[r][c] === WireType.SOURCE || sim.wires[r][c] === WireType.CAPACITOR)) {
        this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 165, theme.accent, 0.42);
      }
      const t = sim.tiles[r][c];
      // Tesla circuits glow along their whole length, so the way the current goes reads in the dark.
      if (t === TileType.TESLA_NODE) this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 190, '#38f9d7', 0.66);
      else if (!sim.powered[idx] && sim.wires[r][c] === WireType.CONDUIT && (c + r) % 2 === 0) this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 125, '#38f9d7', 0.3);
      if (t === TileType.PLASMA && c % 3 === 0) {
        this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 185, theme.danger, 0.62);
      } else if (t === TileType.LASER_GATE && sim.laserActive && r % 2 === 0) {
        this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 180, theme.danger, 0.65);
      } else if (t === TileType.BOUNCE) {
        const boosted = (sim.bounceAnimMap.get(idx) ?? 0) > 0;
        this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, boosted ? 175 : 135, '#00d4ff', boosted ? 0.72 : 0.52);
      } else if (t === TileType.PORTAL_A || t === TileType.PORTAL_B) {
        const pCol = PORTAL_CHANNELS[readPortal(t, sim.rotations[r]?.[c]).channel].primary;
        const flash = (sim.portalFlashMap.get(idx) ?? 0) > 0;
        this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, flash ? 210 : 165, pCol, flash ? 0.78 : 0.62);
      } else if (t === TileType.SWITCH_TRIG) {
        this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 155, sim.switchBlockOn ? '#38f9d7' : '#e040fb', 0.62);
      } else if (t === TileType.SWITCH_A && sim.switchBlockOn) {
        this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 105, '#38f9d7', 0.34);
      } else if (t === TileType.SWITCH_B && !sim.switchBlockOn) {
        this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 105, '#e040fb', 0.34);
      } else if (t === TileType.CRACK) {
        this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 95, '#ff8a5c', 0.28);
      } else if (t === TileType.DREAM) {
        this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 130, '#2dd4bf', 0.3);
      } else if (t === TileType.BEAT_A && sim.beatPhaseOn) {
        this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 110, '#38f9d7', 0.36);
      } else if (t === TileType.BEAT_B && !sim.beatPhaseOn) {
        this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 110, '#ffb703', 0.36);
      } else if (t === TileType.BUMPER) {
        this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 145, '#ffb703', 0.5);
      } else if (t === TileType.ELECTRO_WALL && (c + r) % 2 === 0) {
        this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 115, '#ff3e7f', 0.34);
      } else if (t === TileType.TESLA_NODE) {
        this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 145, '#38f9d7', 0.55);
      } else if (t === TileType.CRYO_PISTON) {
        this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 130, '#7dd3fc', sim.isWaterFrozen() ? 0.62 : 0.34);
      } else if (t === TileType.KINETIC_MEM) {
        this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 135, sim.kineticWave ? '#38f9d7' : '#fbbf24', sim.kineticWave ? 0.58 : 0.36);
      }
    }
  }
  if (sim.chronoAnchor) {
    this.pushLight(sim.chronoAnchor.x, sim.chronoAnchor.y, 165, '#c084fc', 0.65);
  }
  if (sim.teslaSurf) {
    this.pushLight(sim.player.x, sim.player.y, 195, '#38f9d7', 0.82);
  }
  for (const dc of sim.dashCrystals) {
    if (!dc.active || dc.x < vx0 || dc.x > vx1 || dc.y < vy0 || dc.y > vy1) continue;
    this.pushLight(dc.x, dc.y, 130, '#38f9d7', 0.52);
  }
  for (const gn of sim.grappleNodes) {
    if (gn.x < vx0 || gn.x > vx1 || gn.y < vy0 || gn.y > vy1) continue;
    this.pushLight(gn.x, gn.y, 135, '#ffd166', 0.48);
  }

  for (const e of sim.enemies) {
    if (!e.alive) continue;
    if (e.x < vx0 || e.x > vx1 || e.y < vy0 || e.y > vy1) continue;
    if (e.kind === 'boss') {
      const col = e.state === 'overheat' ? '#38f9d7' : e.overdrive ? '#ff2a78' : '#e879f9';
      this.pushLight(e.x, e.y, 260, col, 0.78);
      continue;
    }
    if (e.kind === 'lens') {
      const col = e.state === 'overheat' ? '#38f9d7' : e.state === 'fire' ? '#ff2e97' : '#67f2e8';
      this.pushLight(e.x, e.y, 155, col, e.state === 'fire' ? 0.7 : 0.52);
      for (const m of e.mirrors) {
        this.pushLight(m.x, m.y, 82, '#67f2e8', e.state === 'fire' ? 0.55 : 0.34);
      }
      continue;
    }
    if (e.kind === 'tether') {
      const col = e.state === 'rupture' ? '#38f9d7' : e.state === 'guillotine' ? '#ff2a85' : '#e040fb';
      this.pushLight(e.x, e.y, 165, col, e.state === 'rupture' ? 0.62 : 0.54);
      for (const nd of e.tetherNodes) {
        this.pushLight(nd.x, nd.y, 92, col, e.state === 'rupture' ? 0.58 : 0.42);
      }
      continue;
    }
    if (e.kind === 'lattice') {
      const relay = e.latticeShards[e.latticeRelayIdx];
      if (relay?.alive) {
        this.pushLight(relay.x, relay.y, 150, '#38f9d7', 0.66);
      }
      this.pushLight(e.x, e.y, 130, e.latticePhase === 'strike' ? '#ff2a85' : '#e040fb', 0.44);
      continue;
    }
    if (e.kind === 'horizon') {
      const inv = e.horizonInvertedTimer > 0;
      const gateLocked = e.state === 'telegraph' || e.horizonGateLockedTimer > 0;
      this.pushLight(e.x, e.y, e.horizonFieldR * 1.35, inv ? '#ff2a85' : '#e040fb', inv ? 0.62 : 0.48);
      const gx = e.x + Math.cos(e.horizonGateAngle) * e.horizonFieldR;
      const gy = e.y + Math.sin(e.horizonGateAngle) * e.horizonFieldR;
      this.pushLight(gx, gy, 115, gateLocked ? '#ff2a85' : '#38f9d7', 0.64);
      continue;
    }
    if (e.kind === 'shooter') {
      const isCool = e.shooterCoolingMix > 0.3;
      const isHot = e.state === 'lock' || (e.state === 'burst' && e.shooterCoolingTimer <= 0);
      this.pushLight(
        e.x,
        e.y,
        isCool ? 165 : isHot ? 170 : 135,
        isCool ? '#38f6d2' : isHot ? '#e879f9' : '#8b5cf6',
        isCool || isHot ? 0.62 : 0.44
      );
      for (const b of e.shooterBolts) {
        this.pushLight(b.x, b.y, 82, '#e879f9', 0.46);
      }
      continue;
    }
    const col =
      e.kind === 'shield' ||
      (e.kind === 'blinker' && e.vulnTimer > 0) ||
      (e.kind === 'alarm' && e.state === 'alarm') ||
      (e.kind === 'magnet' && e.state === 'repulse') ||
      (e.kind === 'manta' && e.state === 'cooling') ||
      (e.kind === 'cutter' && e.state === 'overheat') ||
      (e.kind === 'coil' && e.state === 'anchored')
        ? '#38f9d7'
        : (e.kind === 'turret' && e.hp <= 1) ||
          (e.kind === 'alarm' && e.state === 'lock') ||
          (e.kind === 'magnet' && e.state === 'attract') ||
          (e.kind === 'cutter' && (e.state === 'arm' || e.state === 'slash')) ||
          (e.kind === 'coil' && (e.state === 'coil' || e.state === 'strike'))
        ? '#ff2e97'
        : '#e879f9';
    this.pushLight(e.x, e.y, 145, col, 0.54);
  }

  if (sim.player.tubeGhost && sim.player.tubeGhost.valid) {
    this.pushLight(
      (sim.player.tubeGhost.col + 0.5) * TILE_SIZE,
      (sim.player.tubeGhost.row + 0.5) * TILE_SIZE,
      145,
      sim.player.tubeGhost.wouldEnergize ? '#38f9d7' : '#57d2ff',
      0.55
    );
  }

  for (const col of sim.collectibles) {
    if (!col.collected) {
      if (col.x < vx0 || col.x > vx1 || col.y < vy0 || col.y > vy1) continue;
      const cHex = col.kind === 'mega_shard' ? '#fff275' : col.kind === 'key' ? '#ffd166' : theme.accent;
      this.pushLight(col.x, col.y, col.kind === 'mega_shard' ? 150 : 100, cHex, 0.52);
    }
  }

  for (const cp of sim.checkpoints) {
    if (cp.active && cp.x >= vx0 && cp.x <= vx1 && cp.y >= vy0 && cp.y <= vy1) {
      this.pushLight(cp.x, cp.y - 50, 145, theme.accent, 0.6);
    }
  }

  for (const pl of sim.plates) {
    const px = (pl.col + 0.5) * TILE_SIZE;
    const py = pl.rotation === 2 ? pl.row * TILE_SIZE + 10 : (pl.row + 1) * TILE_SIZE - 10;
    if (px < vx0 || px > vx1 || py < vy0 || py > vy1) continue;
    const active = pl.pressed || pl.latchedByCrate;
    this.pushLight(px, py, active ? 135 : 120, active ? '#38f9d7' : '#ff3870', active ? 0.56 : 0.46);
  }

  for (const door of sim.roomDoors) {
    if (door.x < vx0 || door.x > vx1 || door.y < vy0 || door.y > vy1) continue;
    this.pushLight(door.x, door.y, 175, door.targetRoomId ? '#38f9d7' : '#ffd166', 0.65);
  }

  for (const ap of sim.abilityPickups) {
    if (ap.collected) continue;
    if (ap.x < vx0 || ap.x > vx1 || ap.y < vy0 || ap.y > vy1) continue;
    this.pushLight(ap.x, ap.y, 185, ABILITY_LABELS[ap.abilityKey].color, 0.72);
  }

  if (sim.worldMode && sim.edgeNeighbors.length > 0) {
    for (const nb of sim.edgeNeighbors) {
      if (!nb.entities) continue;
      const ox = (nb.worldCol - sim.worldCol) * TILE_SIZE;
      const oy = (nb.worldRow - sim.worldRow) * TILE_SIZE;
      const nbTheme = ZONES[nb.zone];
      const colSet = new Set(sim.neighborDeltas[nb.roomId]?.collectedEntityIds ?? []);
      for (const ent of nb.entities) {
        if (colSet.has(ent.id)) continue;
        const lx = ox + (ent.col + 0.5) * TILE_SIZE;
        const ly = oy + (ent.row + 0.5) * TILE_SIZE;
        if (ent.kind === 'ability_pickup' && ent.abilityKey) {
          this.pushLight(lx, ly, 185, ABILITY_LABELS[ent.abilityKey].color, 0.68);
        } else if (ent.kind === 'checkpoint') {
          this.pushLight(lx, ly - 18, 130, nbTheme.accent, 0.48);
        } else if (ent.kind === 'shard' || ent.kind === 'mega_shard') {
          this.pushLight(lx, ly, ent.kind === 'mega_shard' ? 140 : 95, ent.kind === 'mega_shard' ? '#fff275' : nbTheme.accent, 0.45);
        }
      }
    }
  }

  if (sim.hasExit) {
    this.pushLight(sim.exitPoint.x, sim.exitPoint.y - 52, 270, theme.accent, 0.78);
  }
}

export function drawSimEmissive(this: GravityRenderer, 
  c: CanvasRenderingContext2D,
  sim: GameSimulation,
  theme: ZoneTheme,
  camX: number,
  viewW: number,
  camY: number,
  viewH: number
): void {
  const p = sim.player;
  const pAccent = p.freezeTimer > 0 ? '#7ff0ff' : theme.accent;

  // Player emissives: ONLY antenna tip + thruster flame + tiny chest core (NEVER over the face/visor!)
  if (sim.teslaSurf) {
    // On a wire she is the current: no body, so no antenna or core glow (see teslaForm.ts).
  } else if (artA.enabled) {
    drawNovaAEmissive(c, sim);
  } else if (p.antenna.length === 4) {
    const tip = p.antenna[3];
    c.fillStyle = pAccent;
    c.beginPath();
    c.arc(tip.x, tip.y, 3.6, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = pAccent;
  if (!artA.enabled && !sim.teslaSurf) {
    c.beginPath();
    c.arc(p.x + p.facing * 1, p.y + 2 * p.visualFlip, 2.8, 0, Math.PI * 2);
    c.fill();
  }
  if (p.thrusterOn && !sim.teslaSurf) {
    c.beginPath();
    c.arc(p.x - p.facing * 11, p.y + 12 * p.visualFlip, 6.5, 0, Math.PI * 2);
    c.fill();
  }
  if (p.slingshotTrail.length >= 2) {
    c.strokeStyle = '#38f9d7';
    c.lineWidth = 7;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(p.slingshotTrail[0].x, p.slingshotTrail[0].y);
    for (let i = 1; i < p.slingshotTrail.length; i++) {
      c.lineTo(p.slingshotTrail[i].x, p.slingshotTrail[i].y);
    }
    c.stroke();
  }

  const { cols, rows } = sim.level;
  const minC = Math.max(0, Math.floor(camX / TILE_SIZE) - 2);
  const maxC = Math.min(cols - 1, Math.ceil((camX + viewW) / TILE_SIZE) + 2);
  const minR = Math.max(0, Math.floor(camY / TILE_SIZE) - 2);
  const maxR = Math.min(rows - 1, Math.ceil((camY + viewH) / TILE_SIZE) + 2);
  const vx0 = camX - 240;
  const vx1 = camX + viewW + 240;
  const vy0 = camY - 240;
  const vy1 = camY + viewH + 240;

  for (let r = minR; r <= maxR; r++) {
    for (let col = minC; col <= maxC; col++) {
      const idx = r * cols + col;
      const t = sim.tiles[r][col];
      const wt = sim.wires[r][col];
      const rot = ((sim.rotations[r]?.[col] ?? 0) & 3) as Rotation;
      if (sim.powered[idx]) {
        const cx = (col + 0.5) * TILE_SIZE;
        const cy = (r + 0.5) * TILE_SIZE;
        if (isElectricTube(wt)) {
          const mask = getCellPortMask(sim.tiles, sim.wires, sim.rotations, col, r);
          c.strokeStyle = theme.accent;
          c.lineWidth = 6;
          c.beginPath();
          if (mask & PORT_U) { c.moveTo(cx, cy); c.lineTo(cx, cy - 30); }
          if (mask & PORT_R) { c.moveTo(cx, cy); c.lineTo(cx + 30, cy); }
          if (mask & PORT_D) { c.moveTo(cx, cy); c.lineTo(cx, cy + 30); }
          if (mask & PORT_L) { c.moveTo(cx, cy); c.lineTo(cx - 30, cy); }
          c.stroke();
        } else {
          c.fillStyle = theme.accent;
          const rad = wt === WireType.SOURCE || wt === WireType.CAPACITOR ? 7 : 3.2;
          c.beginPath();
          c.arc(cx, cy, rad, 0, Math.PI * 2);
          c.fill();
        }
      }
      if (t === TileType.LASER_GATE && sim.laserActive) {
        c.fillStyle = theme.danger;
        if (rot % 2 === 1) c.fillRect(col * TILE_SIZE, r * TILE_SIZE + 28, TILE_SIZE, 8);
        else c.fillRect(col * TILE_SIZE + 28, r * TILE_SIZE, 8, TILE_SIZE);
      } else if (t === TileType.PLASMA) {
        c.fillStyle = theme.danger;
        c.fillRect(col * TILE_SIZE, r * TILE_SIZE + 8, TILE_SIZE, 10);
      } else if (t === TileType.BRIDGE && (sim.bridgeChargeMap.get(idx) ?? 0) > 0.1) {
        c.fillStyle = theme.accent;
        c.fillRect(col * TILE_SIZE, r * TILE_SIZE, TILE_SIZE, 7);
      } else if (t === TileType.PORTAL_A || t === TileType.PORTAL_B) {
        c.strokeStyle = PORTAL_CHANNELS[readPortal(t, sim.rotations[r]?.[col]).channel].primary;
        c.lineWidth = 4.5;
        c.beginPath();
        c.arc((col + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 19, 0, Math.PI * 2);
        c.stroke();
      } else if (t === TileType.SWITCH_TRIG) {
        c.strokeStyle = sim.switchBlockOn ? '#38f9d7' : '#e040fb';
        c.lineWidth = 3.2;
        c.strokeRect(col * TILE_SIZE + 4, r * TILE_SIZE + 4, TILE_SIZE - 8, TILE_SIZE - 8);
      } else if ((t === TileType.SWITCH_A && sim.switchBlockOn) || (t === TileType.SWITCH_B && !sim.switchBlockOn)) {
        c.strokeStyle = t === TileType.SWITCH_A ? '#38f9d7' : '#e040fb';
        c.lineWidth = 2.6;
        c.strokeRect(col * TILE_SIZE + 3, r * TILE_SIZE + 3, TILE_SIZE - 6, TILE_SIZE - 6);
      } else if (t === TileType.ONEWAY) {
        const ox = col * TILE_SIZE;
        const oy = r * TILE_SIZE;
        c.save();
        c.translate(ox + TILE_SIZE * 0.5, oy + TILE_SIZE * 0.5);
        c.rotate(rot * Math.PI * 0.5);
        c.fillStyle = 'rgba(87, 210, 255, 0.85)';
        c.fillRect(-28, -32, 56, 3.2);
        c.restore();
      } else if (t === TileType.BRIDGE_DECK) {
        const sag = Math.min(5, sim.bridgeSagMap.get(idx) ?? 0);
        const by = rot === 2 ? (r + 1) * TILE_SIZE - 3 - sag : r * TILE_SIZE + sag;
        c.fillStyle = 'rgba(56, 249, 215, 0.75)';
        c.fillRect(col * TILE_SIZE + 2, by, TILE_SIZE - 4, 2.8);
      } else if (t === TileType.CRACK) {
        c.strokeStyle = 'rgba(255, 138, 92, 0.55)';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(col * TILE_SIZE + 32, r * TILE_SIZE + 14);
        c.lineTo(col * TILE_SIZE + 22, r * TILE_SIZE + 32);
        c.lineTo(col * TILE_SIZE + 46, r * TILE_SIZE + 36);
        c.stroke();
      }
    }
  }

  // Enemy emissives: viewport-culled 1-to-1 selective bloom parity
  for (const e of sim.enemies) {
    if (!e.alive) continue;
    if (e.x < vx0 || e.x > vx1 || e.y < vy0 || e.y > vy1) continue;
    c.save();
    this.drawEnemyEntity(c, e, sim.worldTime, true, 1);
    c.restore();
  }

  for (const w of sim.enemyWaves) {
    c.save();
    c.globalAlpha = clamp(w.alpha * 0.75, 0, 1);
    c.strokeStyle = w.color;
    c.lineWidth = 3;
    if (w.floorOnly) {
      c.beginPath();
      c.arc(w.x, w.y - 14, 13, 0, Math.PI * 2);
      c.stroke();
    } else {
      c.beginPath();
      c.arc(w.x, w.y, w.r, 0, Math.PI * 2);
      c.stroke();
    }
    c.restore();
  }

  if (sim.player.tubeGhost && sim.player.tubeGhost.valid) {
    c.strokeStyle = sim.player.tubeGhost.wouldEnergize ? '#38f9d7' : '#57d2ff';
    c.lineWidth = 3;
    c.strokeRect(
      sim.player.tubeGhost.col * TILE_SIZE + 4,
      sim.player.tubeGhost.row * TILE_SIZE + 4,
      TILE_SIZE - 8,
      TILE_SIZE - 8
    );
  }

  for (const pr of sim.projectiles) {
    c.fillStyle = '#ff3e7f';
    c.beginPath();
    c.arc(pr.x, pr.y, 7, 0, Math.PI * 2);
    c.fill();
  }

  for (const hb of sim.hackBolts) {
    c.fillStyle = '#38f9d7';
    c.beginPath();
    c.arc(hb.x, hb.y, 11, 0, Math.PI * 2);
    c.fill();
  }

  for (const beam of sim.hackBeams) {
    c.strokeStyle = '#38f9d7';
    c.lineWidth = 10;
    for (const seg of beam.segments) {
      c.beginPath();
      c.moveTo(seg.x1, seg.y1);
      c.lineTo(seg.x2, seg.y2);
      c.stroke();
    }
  }

  if (sim.hackedEnemyId !== null) {
    const controlled = sim.enemies.find((en) => en.id === sim.hackedEnemyId && en.alive);
    if (controlled) {
      c.strokeStyle = sim.hackBodyDanger ? '#ff3e7f' : '#38f9d7';
      c.lineWidth = 4;
      if (sim.hackLinkVisualTimer > 0.02 || sim.hackBodyDanger) {
        c.beginPath();
        c.moveTo(sim.player.x, sim.player.y - 6);
        c.lineTo(controlled.x, controlled.y);
        c.stroke();
      }
      c.beginPath();
      c.arc(controlled.x, controlled.y, controlled.radius + 17, 0, Math.PI * 2);
      c.stroke();
    }
  }

  for (const col of sim.collectibles) {
    if (col.collected) continue;
    if (col.x < vx0 || col.x > vx1 || col.y < vy0 || col.y > vy1) continue;
    c.fillStyle = artA.enabled
      ? '#ffb347'
      : col.kind === 'mega_shard' ? '#fff275' : col.kind === 'key' ? '#ffd166' : theme.accent;
    c.beginPath();
    c.arc(col.x, col.y, col.kind === 'mega_shard' ? 12 : 7.5, 0, Math.PI * 2);
    c.fill();
  }

  for (const door of sim.roomDoors) {
    if (door.x < vx0 || door.x > vx1 || door.y < vy0 || door.y > vy1) continue;
    c.fillStyle = door.targetRoomId ? '#38f9d7' : '#ffd166';
    c.beginPath();
    c.arc(door.x, door.y, 16, 0, Math.PI * 2);
    c.fill();
  }

  for (const ap of sim.abilityPickups) {
    if (ap.collected) continue;
    if (ap.x < vx0 || ap.x > vx1 || ap.y < vy0 || ap.y > vy1) continue;
    c.fillStyle = ABILITY_LABELS[ap.abilityKey].color;
    c.beginPath();
    c.arc(ap.x, ap.y, 14, 0, Math.PI * 2);
    c.fill();
  }

  if (sim.hasExit) {
    c.fillStyle = theme.accent;
    c.beginPath();
    c.arc(sim.exitPoint.x, sim.exitPoint.y - 52, 24, 0, Math.PI * 2);
    c.fill();
  }
}
