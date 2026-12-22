// Lighting passes: light collection, lightmap, bloom, emissive, shadows, foreground.
// Methods of GravityRenderer, attached to its prototype in ../renderer.ts.

import { anchorColor } from './grapple';
import { ABILITY_LABELS, GameSimulation } from '../simulation';
import { PORTAL_CHANNELS, readPortal } from '../portals';
import { Rotation, TILE_SIZE, TileType, WireType, ZONES, ZoneTheme } from '../types';
import { getCellPortMask, isElectricTube, PORT_D, PORT_L, PORT_R, PORT_U } from '../wiring';
import type { GravityRenderer } from '../renderer';
import { clamp } from './helpers';
import { SCENERY_ZONES } from './scenery';
import { artA, drawNovaAEmissive } from './artA';
import { drawWorldAmbientLightning, getLightningPalette } from './atmosphere';
import { tintOf } from './players';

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

  // Subtle ambient wash when distant storm lightning strikes
  if (this.stormFlashAlpha > 0.02) {
    lctx.globalAlpha = Math.min(0.45, this.stormFlashAlpha * 0.42);
    lctx.fillStyle = '#c8e4ff';
    lctx.fillRect(0, 0, bw, bh);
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
  ctx.globalAlpha = 0.54;
  ctx.drawImage(this.bloomEighth, 0, 0, viewW, viewH);
  ctx.globalAlpha = 0.34;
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
  slowRatio = 0,
  gravDir = 1,
  inZeroG = false
): void {
  if (!enabled) return;

  const pal = getLightningPalette(theme.id);
  const compCol = pal.sky;

  // 2. Subtle atmospheric lower mist gradient separating depth planes
  ctx.save();
  const mistH = viewH * 0.22;
  const mg = ctx.createLinearGradient(0, viewH, 0, viewH - mistH);
  mg.addColorStop(0, `${theme.accent}18`);
  mg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = mg;
  ctx.fillRect(0, viewH - mistH, viewW, mistH);
  ctx.restore();

  // 3. Foreground floating luminous motes / ash / snow / data / goldMotes / spores / rain
  const dirScale = inZeroG ? 0.22 : gravDir;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  if (theme.particleStyle === 'rain') {
    ctx.lineCap = 'round';
    for (const d of this.fgParticles) {
      const rx = (((d.x + timeSec * -190 - camX * 1.24) % (viewW + 140)) + (viewW + 140)) % (viewW + 140) - 70;
      const ry = (((d.y + timeSec * (640 + d.size * 22) * dirScale - camY * 1.08) % (viewH + 140)) + (viewH + 140)) % (viewH + 140) - 70;
      const len = 28 + d.size * 2.1;
      ctx.globalAlpha = d.alpha * 1.1;
      ctx.strokeStyle = d.phase > 3.6 ? compCol : theme.accent;
      ctx.lineWidth = 1.65;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - len * 0.26, ry + len * dirScale);
      ctx.stroke();
    }
  } else {
    for (const d of this.fgParticles) {
      const sway =
        theme.particleStyle === 'spores'
          ? Math.sin(timeSec * 1.4 + d.phase) * 20
          : inZeroG
          ? Math.sin(timeSec * 1.6 + d.phase) * 14
          : Math.sin(timeSec * 1.1 + d.phase) * 5;
      const vyMult = theme.particleStyle === 'goldMotes' ? 0.45 : theme.particleStyle === 'spores' ? 0.62 : 1;
      const px = (((d.x + sway + timeSec * d.vx - camX * 1.24) % (viewW + 100)) + (viewW + 100)) % (viewW + 100) - 50;
      const py = (((d.y + timeSec * d.vy * vyMult * dirScale - camY * 1.08) % (viewH + 100)) + (viewH + 100)) % (viewH + 100) - 50;
      const twinkle = 0.55 + 0.45 * Math.sin(timeSec * 3.1 + d.phase * 2.4);
      const col = d.phase > 4.0 ? compCol : theme.accent;
      if (theme.particleStyle === 'data') {
        ctx.globalAlpha = d.alpha * twinkle * 1.15;
        ctx.fillStyle = col;
        ctx.font = `800 ${d.size}px monospace`;
        ctx.fillText(d.glyph, px, py);
      } else if (theme.particleStyle === 'spores') {
        const r = 3.0 + Math.sin(timeSec * 2.4 + d.phase) * 0.9;
        ctx.globalAlpha = d.alpha * twinkle * 0.42;
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(px, py, r * 2.6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = d.alpha * twinkle * 1.25;
        ctx.fillStyle = '#e6fffb';
        ctx.beginPath();
        ctx.arc(px, py, r * 0.72, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const r = theme.particleStyle === 'snow' ? 2.6 : theme.particleStyle === 'goldMotes' ? 2.3 : 2.1;
        ctx.globalAlpha = d.alpha * twinkle * 0.45;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(px, py, r * 3.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = d.alpha * twinkle * 1.3;
        ctx.fillStyle = theme.particleStyle === 'goldMotes' ? '#fff8dc' : '#ffffff';
        ctx.beginPath();
        ctx.arc(px, py, r * 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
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
  const isMp = sim.players.length > 1;
  for (const pl of sim.players) {
    // Layered fill light: wide atmospheric halo + crisp inner helmet/torso read
    const pCol = pl.freezeTimer > 0 ? '#7ff0ff' : isMp ? tintOf(pl) : theme.accent;
    // Where the scenery is light, a strong lamp around her would only wash her out.
    const lamp = SCENERY_ZONES.has(theme.id) ? 0.4 : 1;
    this.pushLight(pl.x, pl.y, pl.bubbleRespawn ? 155 : 255, pCol, (pl.bubbleRespawn ? 0.34 : 0.36) * lamp);
    if (!pl.bubbleRespawn) {
      this.pushLight(pl.x, pl.y - 4 * pl.gravDir, 128, isMp ? tintOf(pl) : '#d8f6ff', 0.42 * lamp);
    }
    if (pl.teslaSurf) {
      this.pushLight(pl.x, pl.y, 195, isMp ? tintOf(pl) : '#38f9d7', 0.82);
    }
    if (pl.tubeGhost && pl.tubeGhost.valid) {
      this.pushLight(
        (pl.tubeGhost.col + 0.5) * TILE_SIZE,
        (pl.tubeGhost.row + 0.5) * TILE_SIZE,
        145,
        pl.tubeGhost.wouldEnergize ? '#38f9d7' : '#57d2ff',
        0.55
      );
    }
  }

  const { cols, rows } = sim.level;
  const minC = Math.max(0, Math.floor(camX / TILE_SIZE) - 2);
  const maxC = Math.min(cols - 1, Math.ceil((camX + viewW) / TILE_SIZE) + 2);
  const minR = Math.max(0, Math.floor(camY / TILE_SIZE) - 2);
  const maxR = Math.min(rows - 1, Math.ceil((camY + viewH) / TILE_SIZE) + 2);
  const vx0 = camX - 340;
  const vx1 = camX + viewW + 340;
  const vy0 = camY - 340;
  const vy1 = camY + viewH + 340;

  const t = sim.worldTime;
  const pal = getLightningPalette(theme.id);
  const stormLift = this.stormFlashAlpha * 0.25;

  // Varied organic skylight & neon/sconce pools with genuine deep shadow pockets between them
  const keyLampColor =
    theme.id === 0 ? '#a8d8ff' :
    theme.id === 1 ? '#c4b5fd' :
    theme.id === 2 ? '#bae6fd' :
    theme.id === 3 ? '#fdba74' :
    theme.id === 4 ? '#99f6e4' :
    theme.id === 5 ? '#fbbf24' :
    theme.id === 6 ? '#ffe28a' :
    theme.id === 7 ? '#2ef2d6' :
    theme.id === 8 ? '#38f9ff' :
    '#f2e8ff';
  const secLampColor =
    theme.id === 0 ? '#ffd4a3' :
    theme.id === 1 ? '#67e8f9' :
    theme.id === 2 ? '#818cf8' :
    theme.id === 3 ? '#fb7185' :
    theme.id === 4 ? '#fcd34d' :
    theme.id === 5 ? '#f43f5e' :
    theme.id === 6 ? '#f97316' :
    theme.id === 7 ? '#ff4fa3' :
    theme.id === 8 ? '#ff3b9a' :
    '#99f6e4';

  const lampStride = theme.id >= 6 ? 8 : 9;
  const shadowCutoff = theme.id >= 6 ? 0.34 : 0.26;
  const lampStartC = Math.max(2, Math.floor(minC / lampStride) * lampStride + 3);
  const baseLampRow = sim.continuousRegions.length > 0 ? Math.max(1.5, minR + 1.5) : 1.5;
  for (let c = lampStartC; c <= Math.min(cols - 2, maxC); c += lampStride) {
    const hVal = Math.sin(c * 127.1 + theme.id * 31.7) * 43758.5453;
    const hFrac = hVal - Math.floor(hVal);
    // Deliberately leave real dark shadowed pockets between pools so spaces never look flat
    if (hFrac < shadowCutoff) continue;
    const isSecondary = hFrac > 0.66;
    const jitterX = (hFrac - 0.5) * 1.4;
    const jitterY = isSecondary ? 4.0 + (hFrac - 0.66) * 7.5 : 0.4 + hFrac * 1.8;
    const rowY = (baseLampRow + jitterY) * TILE_SIZE;
    const flicker = isSecondary
      ? 0.8 + 0.14 * Math.sin(t * 6.4 + c * 3.1) + 0.06 * Math.sin(t * 19.0 + c)
      : 0.88 + 0.12 * Math.sin(t * 1.6 + c * 1.7);
    const rad = isSecondary ? 235 + hFrac * 85 : 315 + hFrac * 130;
    const power = theme.id >= 6 ? (isSecondary ? 0.78 : 0.88) : isSecondary ? 0.62 : 0.72;
    this.pushLight(
      (c + jitterX) * TILE_SIZE,
      rowY,
      rad,
      isSecondary ? secLampColor : keyLampColor,
      power * flicker + stormLift
    );
  }

  // Dramatic soft lighting pulse right under Nova's feet so her aura bounces onto floors & walls
  for (const pl of sim.players) {
    if (pl.bubbleRespawn) continue;
    const auraCol = pl.freezeTimer > 0 ? '#7ff0ff' : pl.dashTimer > 0 ? '#38f9d7' : pl.gravDir === -1 ? '#c08bff' : pal.outer;
    const pulse = 0.92 + 0.08 * Math.sin(t * 4.2 + pl.playerIndex);
    this.pushLight(pl.x, pl.y + pl.gravDir * 14, pl.dashTimer > 0 ? 290 : 220, auraCol, (pl.dashTimer > 0 ? 0.82 : 0.56) * pulse);
  }

  // Viewport-culled powered wiring & terrain lights
  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      const idx = r * cols + c;
      if (sim.powered[idx] && ((c + r) % 2 === 0 || sim.wires[r][c] === WireType.SOURCE || sim.wires[r][c] === WireType.CAPACITOR)) {
        const wPulse = 0.84 + 0.16 * Math.sin(t * 4.5 + c * 0.9 + r * 0.7);
        this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 190, theme.accent, 0.56 * wPulse);
      }
      const tile = sim.tiles[r][c];
      // Tesla circuits glow along their whole length, so the way the current goes reads in the dark.
      if (tile === TileType.TESLA_NODE) this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 190, '#38f9d7', 0.66);
      else if (!sim.powered[idx] && sim.wires[r][c] === WireType.CONDUIT && (c + r) % 2 === 0) this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 125, '#38f9d7', 0.3);
      if (tile === TileType.PLASMA && c % 2 === 0) {
        const pFlick = 0.8 + 0.2 * Math.sin(t * 6.8 + c * 1.9);
        this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 225, theme.danger, 0.84 * pFlick);
      } else if (tile === TileType.LASER_GATE && sim.laserActive && r % 2 === 0) {
        this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 210, theme.danger, 0.82);
      } else if (tile === TileType.BOUNCE) {
        const boosted = (sim.bounceAnimMap.get(idx) ?? 0) > 0;
        this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, boosted ? 210 : 165, '#00d4ff', boosted ? 0.9 : 0.68);
      } else if (tile === TileType.PORTAL_A || tile === TileType.PORTAL_B) {
        const pCol = PORTAL_CHANNELS[readPortal(tile, sim.rotations[r]?.[c]).channel].primary;
        const flash = (sim.portalFlashMap.get(idx) ?? 0) > 0;
        const pBreath = 0.88 + 0.12 * Math.sin(t * 4.8 + idx);
        this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, flash ? 250 : 200, pCol, (flash ? 0.95 : 0.78) * pBreath);
      } else if (tile === TileType.SWITCH_TRIG) {
        this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 190, sim.switchBlockOn ? '#38f9d7' : '#e040fb', 0.78);
      } else if (tile === TileType.SWITCH_A && sim.switchBlockOn) {
        this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 125, '#38f9d7', 0.44);
      } else if (tile === TileType.SWITCH_B && !sim.switchBlockOn) {
        this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 125, '#e040fb', 0.44);
      } else if (tile === TileType.CRACK) {
        this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 115, '#ff8a5c', 0.36);
      } else if (tile === TileType.DREAM) {
        this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 155, '#2dd4bf', 0.42);
      } else if (tile === TileType.BEAT_A && sim.beatPhaseOn) {
        this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 130, '#38f9d7', 0.46);
      } else if (tile === TileType.BEAT_B && !sim.beatPhaseOn) {
        this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 130, '#ffb703', 0.46);
      } else if (tile === TileType.BUMPER) {
        this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 175, '#ffb703', 0.66);
      } else if (tile === TileType.ELECTRO_WALL && (c + r) % 2 === 0) {
        const eFlick = 0.7 + 0.3 * Math.sin(t * 14 + idx * 1.7);
        this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 150, '#ff3e7f', 0.56 * eFlick);
      } else if (tile === TileType.TESLA_NODE) {
        const tFlick = 0.76 + 0.24 * Math.sin(t * 12 + idx * 2.1);
        this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 220, '#38f9d7', 0.85 * tFlick);
      } else if (tile === TileType.CRYO_PISTON) {
        this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 155, '#7dd3fc', sim.isCellFrozen(c, r) ? 0.78 : 0.44);
      } else if (tile === TileType.GLASS && (c + r) % 2 === 0) {
        // Glass glows faintly: a pane has to be seen from far enough to keep running, or to dash.
        this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 120, '#93eaff', 0.4);
      } else if (tile === TileType.STAR) {
        const lit = (sim.starDark.get(idx) ?? 0) <= sim.worldTime;
        this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 230, ((sim.rotations[r]?.[c] ?? 0) & 3) === 1 ? '#fb923c' : '#c4b5fd', lit ? 0.75 : 0.15);
      } else if (tile === TileType.KINETIC_MEM) {
        this.pushLight((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 160, sim.kineticWave ? '#38f9d7' : '#fbbf24', sim.kineticWave ? 0.74 : 0.46);
      }
    }
  }
  if (sim.chronoAnchor) {
    this.pushLight(sim.chronoAnchor.x, sim.chronoAnchor.y, 165, '#c084fc', 0.65);
  }
  for (const dc of sim.dashCrystals) {
    if (!dc.active || dc.x < vx0 || dc.x > vx1 || dc.y < vy0 || dc.y > vy1) continue;
    this.pushLight(dc.x, dc.y, 130, '#38f9d7', 0.52);
  }
  for (const gn of sim.grappleNodes) {
    if (gn.x < vx0 || gn.x > vx1 || gn.y < vy0 || gn.y > vy1) continue;
    this.pushLight(gn.x, gn.y, 150, sim.level.precision ? anchorColor((gn.rotation & 1) === 1) : '#ffd166', 0.5);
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
  const isMp = sim.players.length > 1;
  for (const p of sim.players) {
    if (p.bubbleRespawn) continue;
    const pAccent = p.freezeTimer > 0 ? '#7ff0ff' : isMp ? tintOf(p) : theme.accent;

    // Player emissives: ONLY antenna tip + thruster flame + tiny chest core (NEVER over the face/visor!)
    if (p.teslaSurf) {
      // On a wire she is the current: no body, so no antenna or core glow (see teslaForm.ts).
    } else if (artA.enabled) {
      drawNovaAEmissive(c, sim, p);
    } else if (p.antenna.length === 4) {
      const tip = p.antenna[3];
      c.fillStyle = pAccent;
      c.beginPath();
      c.arc(tip.x, tip.y, 3.6, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = pAccent;
    if (!artA.enabled && !p.teslaSurf) {
      c.beginPath();
      c.arc(p.x + p.facing * 1, p.y + 2 * p.visualFlip, 2.8, 0, Math.PI * 2);
      c.fill();
    }
    if (p.thrusterOn && !p.teslaSurf) {
      c.beginPath();
      c.arc(p.x - p.facing * 11, p.y + 12 * p.visualFlip, 6.5, 0, Math.PI * 2);
      c.fill();
    }
    if (p.slingshotTrail.length >= 2) {
      c.strokeStyle = isMp ? tintOf(p) : '#38f9d7';
      c.lineWidth = 7;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(p.slingshotTrail[0].x, p.slingshotTrail[0].y);
      for (let i = 1; i < p.slingshotTrail.length; i++) {
        c.lineTo(p.slingshotTrail[i].x, p.slingshotTrail[i].y);
      }
      c.stroke();
    }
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
      } else if (t === TileType.TESLA_NODE) {
        c.strokeStyle = '#38f9d7';
        c.lineWidth = 5;
        c.beginPath();
        c.arc((col + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 20, 0, Math.PI * 2);
        c.stroke();
      } else if (t === TileType.ELECTRO_WALL) {
        c.strokeStyle = '#ff3e7f';
        c.lineWidth = 3.2;
        c.strokeRect(col * TILE_SIZE + 4, r * TILE_SIZE + 4, TILE_SIZE - 8, TILE_SIZE - 8);
      } else if (t === TileType.BOUNCE) {
        c.fillStyle = '#00d4ff';
        c.beginPath();
        c.arc((col + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 14, 0, Math.PI * 2);
        c.fill();
      } else if (t === TileType.BUMPER) {
        c.strokeStyle = '#ffb703';
        c.lineWidth = 4;
        c.beginPath();
        c.arc((col + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 18, 0, Math.PI * 2);
        c.stroke();
      }
    }
  }

  // Ambient live lightning bloom (Tesla arcs, energized sources, electro-walls, plasma vents)
  drawWorldAmbientLightning(c, sim, theme, camX, camY, viewW, viewH, true);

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

  for (const pl of sim.players) {
    if (pl.tubeGhost && pl.tubeGhost.valid) {
      c.strokeStyle = pl.tubeGhost.wouldEnergize ? '#38f9d7' : '#57d2ff';
      c.lineWidth = 3;
      c.strokeRect(
        pl.tubeGhost.col * TILE_SIZE + 4,
        pl.tubeGhost.row * TILE_SIZE + 4,
        TILE_SIZE - 8,
        TILE_SIZE - 8
      );
    }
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

  for (const pl of sim.players) {
    if (pl.hackedEnemyId === null) continue;
    const controlled = sim.enemies.find((en) => en.id === pl.hackedEnemyId && en.alive);
    if (controlled) {
      c.strokeStyle = pl.hackBodyDanger ? '#ff3e7f' : sim.players.length > 1 ? (tintOf(pl) || '#38f9d7') : '#38f9d7';
      c.lineWidth = 4;
      if (pl.hackLinkVisualTimer > 0.02 || pl.hackBodyDanger) {
        c.beginPath();
        c.moveTo(pl.x, pl.y - 6);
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

  for (const dc of sim.dashCrystals) {
    if (!dc.active || dc.x < vx0 || dc.x > vx1 || dc.y < vy0 || dc.y > vy1) continue;
    c.fillStyle = '#38f9d7';
    c.beginPath();
    c.arc(dc.x, dc.y, 11, 0, Math.PI * 2);
    c.fill();
  }

  for (const cp of sim.checkpoints) {
    if (!cp.active || cp.x < vx0 || cp.x > vx1 || cp.y < vy0 || cp.y > vy1) continue;
    c.fillStyle = theme.accent;
    c.beginPath();
    c.arc(cp.x, cp.y - 46, 13, 0, Math.PI * 2);
    c.fill();
  }

  for (const ap of sim.abilityPickups) {
    if (ap.collected) continue;
    if (ap.x < vx0 || ap.x > vx1 || ap.y < vy0 || ap.y > vy1) continue;
    c.fillStyle = ABILITY_LABELS[ap.abilityKey].color;
    c.beginPath();
    c.arc(ap.x, ap.y, 16, 0, Math.PI * 2);
    c.fill();
  }

  if (sim.hasExit) {
    c.fillStyle = theme.accent;
    c.beginPath();
    c.arc(sim.exitPoint.x, sim.exitPoint.y - 52, 28, 0, Math.PI * 2);
    c.fill();
  }
}
