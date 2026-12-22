// Backdrop pass: zone backdrops, ambient particles, vignette, light sprites.
// Methods of GravityRenderer, attached to its prototype in ../renderer.ts.

import { ZONES, ZoneId, ZoneTheme } from '../types';
import type { GravityRenderer } from '../renderer';
import { drawStormLightningBackdrop } from './atmosphere';
import { drawScenery, sceneryOf } from './scenery';
import { buildBespokeZoneBackdrop } from './zoneWorlds';

export function initAmbientParticles(this: GravityRenderer): void {
  const glyphs = ['0', '1', '01', 'A4', 'F0', '7C', '□', '▪'];
  for (let i = 0; i < 40; i++) {
    this.bgParticles.push({
      x: Math.random() * 3200,
      y: Math.random() * 1200,
      vx: -4 + Math.random() * 8,
      vy: -10 - Math.random() * 14,
      glyph: glyphs[i % glyphs.length],
      size: 9 + (i % 3) * 2,
      alpha: 0.16 + Math.random() * 0.22,
      phase: Math.random() * 6.28,
    });
  }
  for (let i = 0; i < 14; i++) {
    this.fgParticles.push({
      x: Math.random() * 3200,
      y: Math.random() * 1200,
      vx: -10 + Math.random() * 20,
      vy: -20 - Math.random() * 20,
      glyph: glyphs[(i * 3) % glyphs.length],
      size: 13 + (i % 3) * 3,
      alpha: 0.14 + Math.random() * 0.16,
      phase: Math.random() * 6.28,
    });
  }
}

export function buildBrushedMetal(this: GravityRenderer): CanvasPattern | null {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  if (!g) return null;
  let seed = 2049;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (let y = 0; y < 128; y += 2) {
    const v = Math.floor(180 + rnd() * 75);
    g.fillStyle = `rgba(${v},${v},${Math.min(255, v + 12)},0.32)`;
    g.fillRect(0, y, 128, 1);
  }
  for (let i = 0; i < 400; i++) {
    const x = (rnd() * 128) | 0;
    const y = (rnd() * 128) | 0;
    g.fillStyle = rnd() > 0.5 ? 'rgba(210,235,255,0.22)' : 'rgba(8,12,28,0.28)';
    g.fillRect(x, y, 2, 1);
  }
  return this.tileCacheCtx.createPattern(c, 'repeat');
}

export function prewarmZoneBackdrop(this: GravityRenderer, zoneId: ZoneId): void {
  if (sceneryOf(zoneId)) return;
  this.ensureZoneBackdrop(zoneId);
}

export function ensureZoneBackdrop(this: GravityRenderer, zoneId: ZoneId): void {
  if (this.zoneBuilt === zoneId) return;
  const cached = this.zoneBackdrops.get(zoneId);
  if (cached) {
    this.farCanvas = cached.far;
    this.midCanvas = cached.mid;
    this.nearCanvas = cached.near;
    this.zoneBuilt = zoneId;
    return;
  }
  const bespoke = buildBespokeZoneBackdrop(zoneId, ZONES[zoneId]);
  if (bespoke) {
    this.farCanvas = bespoke.far;
    this.midCanvas = bespoke.mid;
    this.nearCanvas = bespoke.near;
    this.zoneBuilt = zoneId;
    this.zoneBackdrops.set(zoneId, bespoke);
    return;
  }
  this.farCanvas = document.createElement('canvas');
  this.midCanvas = document.createElement('canvas');
  this.nearCanvas = document.createElement('canvas');
  this.zoneBuilt = zoneId;
  const theme = ZONES[zoneId];

  // FAR (1600x900) — includes baked deep void gradient + atmospheric veil
  this.farCanvas.width = 1600;
  this.farCanvas.height = 900;
  const fg = this.farCanvas.getContext('2d')!;
  const sky = fg.createLinearGradient(0, 0, 0, 900);
  sky.addColorStop(0, theme.voidDeep);
  sky.addColorStop(1, theme.tint);
  fg.fillStyle = sky;
  fg.fillRect(0, 0, 1600, 900);

  let seed = 9021 + zoneId * 1337;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < 180; i++) {
    const x = rnd() * 1600;
    const y = rnd() * 900;
    const r = 0.6 + rnd() * 1.4;
    const a = 0.22 + rnd() * 0.55;
    fg.fillStyle = i % 7 === 0 ? theme.accent : '#d8e6ff';
    fg.globalAlpha = a;
    fg.beginPath();
    fg.arc(x, y, r, 0, Math.PI * 2);
    fg.fill();
  }
  fg.globalAlpha = 1;

  // Distant zone-specific celestial / architectural silhouette
  fg.save();
  fg.translate(1080, 290);
  const pg = fg.createRadialGradient(-45, -45, 18, 0, 0, 145);
  pg.addColorStop(0, theme.wallEdge);
  pg.addColorStop(0.55, theme.wall);
  pg.addColorStop(1, theme.voidDeep);
  fg.fillStyle = pg;
  fg.beginPath();
  fg.arc(0, 0, 136, 0, Math.PI * 2);
  fg.fill();
  fg.rotate(-0.24);
  fg.strokeStyle = theme.accent;
  fg.globalAlpha = 0.24;
  fg.lineWidth = 10;
  fg.beginPath();
  fg.ellipse(0, 0, 240, 42, 0, 0, Math.PI * 2);
  fg.stroke();
  fg.restore();

  // Biome-specific far horizon architectural silhouette
  fg.save();
  fg.fillStyle = theme.wallCore;
  fg.strokeStyle = theme.wallEdge;
  fg.globalAlpha = 0.34;
  fg.lineWidth = 2;
  if (zoneId === 2) {
    // Frozen Sector: crystalline ice spires
    for (let sx = 60; sx < 1600; sx += 190) {
      const h = 110 + ((sx * 7) % 140);
      fg.beginPath();
      fg.moveTo(sx, 900);
      fg.lineTo(sx + 48, 900 - h);
      fg.lineTo(sx + 96, 900);
      fg.closePath();
      fg.fill();
      fg.stroke();
    }
  } else if (zoneId === 3 || zoneId === 5) {
    // Magnetic Core / Collapse: industrial smelter towers & furnace slit glows
    for (let sx = 80; sx < 1600; sx += 280) {
      fg.fillRect(sx, 500, 72, 400);
      fg.strokeRect(sx, 500, 72, 400);
      fg.fillRect(sx - 18, 482, 108, 18);
      fg.fillStyle = theme.accent;
      fg.globalAlpha = 0.22;
      fg.fillRect(sx + 16, 528, 40, 6);
      fg.fillRect(sx + 20, 560, 32, 4);
      fg.fillStyle = theme.wallCore;
      fg.globalAlpha = 0.34;
    }
  } else {
    // Orbital / Lab / Zero Point: telemetry monoliths, relay masts & observation slits
    for (let sx = 120; sx < 1600; sx += 310) {
      const top = 440 + ((sx * 13) % 150);
      fg.fillRect(sx, top, 54, 900 - top);
      fg.beginPath();
      fg.moveTo(sx + 27, top);
      fg.lineTo(sx + 27, top - 72);
      fg.stroke();
      fg.fillStyle = theme.accent;
      fg.globalAlpha = 0.16;
      fg.fillRect(sx + 12, top + 24, 30, 5);
      fg.fillStyle = theme.wallCore;
      fg.globalAlpha = 0.34;
    }
  }
  fg.restore();

  fg.save();
  fg.translate(360, 460);
  fg.strokeStyle = theme.wallEdge;
  fg.globalAlpha = 0.24;
  fg.lineWidth = 8;
  fg.beginPath();
  fg.ellipse(0, 0, 200, 58, 0.18, 0, Math.PI * 2);
  fg.stroke();
  fg.restore();

  // Soft lower-horizon aerial perspective mist & veil
  const mist = fg.createLinearGradient(0, 540, 0, 900);
  mist.addColorStop(0, 'rgba(0,0,0,0)');
  mist.addColorStop(1, theme.tint);
  fg.fillStyle = mist;
  fg.globalAlpha = 0.38;
  fg.fillRect(0, 540, 1600, 360);
  fg.fillStyle = theme.tint;
  fg.globalAlpha = 0.18;
  fg.fillRect(0, 0, 1600, 900);
  fg.globalAlpha = 1;

  // MID (1600x900)
  this.midCanvas.width = 1600;
  this.midCanvas.height = 900;
  const mg = this.midCanvas.getContext('2d')!;
  mg.clearRect(0, 0, 1600, 900);
  mg.globalAlpha = 0.54;
  for (let i = 0; i < 4; i++) {
    const x = i * 400 + 40;
    mg.fillStyle = theme.wallCore;
    mg.fillRect(x, 0, 38, 900);
    mg.fillStyle = theme.wall;
    mg.fillRect(x + 34, 0, 4, 900);

    const sy = 150 + (i % 2) * 160;
    mg.fillStyle = theme.voidDeep;
    mg.strokeStyle = theme.wallEdge;
    mg.lineWidth = 2;
    if (zoneId === 1) {
      // Gravity Lab: dual concentric gyro rings inside open bay
      mg.strokeRect(x + 48, sy, 220, 120);
      mg.beginPath();
      mg.arc(x + 158, sy + 60, 44, 0, Math.PI * 2);
      mg.stroke();
      mg.beginPath();
      mg.arc(x + 158, sy + 60, 22, 0, Math.PI * 2);
      mg.stroke();
    } else if (zoneId === 2) {
      // Frozen Sector: pointed ice-cathedral arch & hanging icicles
      mg.beginPath();
      mg.moveTo(x + 48, sy + 160);
      mg.quadraticCurveTo(x + 158, sy - 60, x + 268, sy + 160);
      mg.stroke();
      mg.fillStyle = theme.wallEdge;
      mg.globalAlpha = 0.22;
      for (let ic = 0; ic < 5; ic++) {
        const ix = x + 72 + ic * 42;
        mg.beginPath();
        mg.moveTo(ix, sy + 30);
        mg.lineTo(ix + 10, sy + 30 + 26 + (ic % 2) * 18);
        mg.lineTo(ix + 20, sy + 30);
        mg.closePath();
        mg.fill();
      }
      mg.globalAlpha = 0.54;
    } else if (zoneId === 3 || zoneId === 5) {
      // Magnetic Core / Collapse: glowing induction coils & furnace ribs
      mg.fillRect(x + 48, sy, 220, 120);
      mg.strokeRect(x + 48, sy, 220, 120);
      mg.fillStyle = theme.accent;
      mg.globalAlpha = 0.24;
      for (let sl = 0; sl < 3; sl++) {
        mg.fillRect(x + 76 + sl * 62, sy + 24, 34, 12);
      }
      mg.globalAlpha = 0.54;
    } else if (zoneId === 4) {
      // Zero Point: wide panoramic curved orbital viewport
      mg.beginPath();
      mg.ellipse(x + 158, sy + 60, 108, 52, 0, 0, Math.PI * 2);
      mg.fill();
      mg.stroke();
    } else {
      mg.fillRect(x + 48, sy, 220, 120);
      mg.strokeRect(x + 48, sy, 220, 120);
    }

    mg.strokeStyle = theme.accent;
    mg.globalAlpha = 0.08;
    mg.lineWidth = 1;
    for (let gx = x + 76; gx < x + 268; gx += 28) {
      mg.beginPath();
      mg.moveTo(gx, sy);
      mg.lineTo(gx, sy + 120);
      mg.stroke();
    }
    mg.globalAlpha = 0.54;
  }
  for (const ty of [260, 620]) {
    mg.fillStyle = theme.wallCore;
    mg.fillRect(0, ty, 1600, 16);
    mg.strokeStyle = theme.wall;
    mg.lineWidth = 2.5;
    for (let tx = 0; tx < 1600; tx += 40) {
      mg.beginPath();
      mg.moveTo(tx, ty);
      mg.lineTo(tx + 40, ty + 16);
      mg.moveTo(tx + 40, ty);
      mg.lineTo(tx, ty + 16);
      mg.stroke();
    }
  }
  mg.globalAlpha = 1;

  // NEAR (1600x900)
  this.nearCanvas.width = 1600;
  this.nearCanvas.height = 900;
  const ng = this.nearCanvas.getContext('2d')!;
  ng.clearRect(0, 0, 1600, 900);
  ng.globalAlpha = 0.56;
  for (let i = 0; i < 5; i++) {
    const x = i * 320 + 20;
    ng.fillStyle = theme.voidDeep;
    ng.fillRect(x, 0, 28, 900);
    ng.fillStyle = theme.wallCore;
    ng.fillRect(x + 24, 0, 4, 900);
    ng.strokeStyle = theme.wall;
    ng.lineWidth = 5;
    ng.strokeRect(x + 62, 230, 195, 290);
    ng.strokeStyle = theme.fgDark;
    ng.lineWidth = 3.5;
    ng.beginPath();
    ng.moveTo(x + 28, 120);
    ng.quadraticCurveTo(x + 160, 190, x + 320, 120);
    ng.stroke();
  }
  ng.globalAlpha = 1;
  this.zoneBackdrops.set(zoneId, {
    far: this.farCanvas,
    mid: this.midCanvas,
    near: this.nearCanvas,
  });
}

export function ensureVignette(this: GravityRenderer, w: number, h: number): void {
  const iw = Math.max(1, Math.floor(w));
  const ih = Math.max(1, Math.floor(h));
  if (this.vigW === iw && this.vigH === ih) return;
  this.vigW = iw;
  this.vigH = ih;
  this.vignetteCanvas.width = iw;
  this.vignetteCanvas.height = ih;
  const g = this.vignetteCanvas.getContext('2d')!;
  const cx = iw * 0.5;
  const cy = ih * 0.5;
  const r = Math.hypot(cx, cy);
  const grad = g.createRadialGradient(cx, cy, r * 0.48, cx, cy, r);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(5, 8, 20, 0.42)');
  g.fillStyle = grad;
  g.fillRect(0, 0, iw, ih);
}

export function getLightSprite(this: GravityRenderer, hex: string): HTMLCanvasElement {
  let sp = this.lightSprites.get(hex);
  if (sp) return sp;
  const sz = 128;
  const half = 64;
  const c = document.createElement('canvas');
  c.width = sz;
  c.height = sz;
  const g = c.getContext('2d')!;
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  const r = (n >> 16) & 255;
  const gr = (n >> 8) & 255;
  const b = n & 255;
  const rad = g.createRadialGradient(half, half, 0, half, half, half);
  rad.addColorStop(0, `rgba(${r},${gr},${b},1)`);
  rad.addColorStop(0.32, `rgba(${r},${gr},${b},0.6)`);
  rad.addColorStop(0.68, `rgba(${r},${gr},${b},0.17)`);
  rad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = rad;
  g.fillRect(0, 0, sz, sz);
  this.lightSprites.set(hex, c);
  return c;
}

export function drawTiledBackdrop(this: GravityRenderer, 
  ctx: CanvasRenderingContext2D,
  img: HTMLCanvasElement,
  camX: number,
  camY: number,
  viewW: number,
  speed: number
): void {
  const w = img.width;
  const ox = -(((camX * speed) % w) + w) % w;
  const oy = Math.min(0, -camY * (speed * 0.42));
  ctx.drawImage(img, ox, oy);
  if (ox + w < viewW) ctx.drawImage(img, ox + w, oy);
}

export function renderPass1Backdrop(this: GravityRenderer, 
  ctx: CanvasRenderingContext2D,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  theme: ZoneTheme,
  timeSec: number,
  enabled: boolean,
  gravDir = 1,
  inZeroG = false
): void {
  ctx.fillStyle = theme.voidDeep;
  ctx.fillRect(0, 0, viewW, viewH);
  // Chapters 1 to 4 have a place of their own (only its sky when the scenery is turned off).
  if (drawScenery(ctx, theme.id, camX, camY, viewW, viewH, timeSec, !enabled)) {
    this.stormFlashAlpha = 0;
    return;
  }
  if (!enabled) return;

  this.ensureZoneBackdrop(theme.id);
  this.drawTiledBackdrop(ctx, this.farCanvas, camX, camY, viewW, 0.15);

  // Living volumetric atmospheric glow clouds & biome energy shimmer behind mid architecture
  const compColor =
    theme.id === 0 ? '#a78bfa' :
    theme.id === 1 ? '#38bdf8' :
    theme.id === 2 ? '#818cf8' :
    theme.id === 3 ? '#f43f5e' :
    theme.id === 4 ? '#38bdf8' :
    theme.id === 5 ? '#ef4444' :
    theme.id === 6 ? '#f59e0b' :
    theme.id === 7 ? '#ff4fa3' :
    theme.id === 8 ? '#ff3b9a' :
    '#99f6e4';

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const cloudDrift = timeSec * 12;
  for (let i = 0; i < 3; i++) {
    const span = viewW + 640;
    const cx = ((((i * 580 + cloudDrift * (0.6 + i * 0.25) - camX * 0.12) % span) + span) % span) - 320;
    const cy = viewH * (0.28 + i * 0.22) + Math.sin(timeSec * 0.35 + i * 2.1) * 32;
    const rad = Math.max(viewW, viewH) * (0.28 + (i % 2) * 0.08);
    const col = i === 1 ? compColor : theme.accent;
    const neb = ctx.createRadialGradient(cx, cy, 12, cx, cy, rad);
    neb.addColorStop(0, col);
    neb.addColorStop(0.45, col);
    neb.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = (theme.id === 3 || theme.id === 5 ? 0.095 : theme.id >= 6 ? 0.068 : 0.075) * (0.85 + 0.15 * Math.sin(timeSec * 0.7 + i * 1.9));
    ctx.fillStyle = neb;
    ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  }

  // Subtle biome-signature horizon glow (warm molten under-glow in Core/Collapse, cool aurora ribbons in others)
  if (theme.id === 3 || theme.id === 5) {
    const heatH = viewH * 0.42;
    const hg = ctx.createLinearGradient(0, viewH, 0, viewH - heatH);
    hg.addColorStop(0, theme.id === 5 ? '#f97316' : '#fb7185');
    hg.addColorStop(0.55, theme.danger);
    hg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.11 + 0.03 * Math.sin(timeSec * 1.6);
    ctx.fillStyle = hg;
    ctx.fillRect(0, viewH - heatH, viewW, heatH);
  } else if (theme.id < 6) {
    // Undulating faint aurora / orbital energy curtains high in the vault
    for (let r = 0; r < 2; r++) {
      const rx = ((r * 680 + Math.sin(timeSec * 0.25 + r * 2.4) * 140 - camX * 0.1) % (viewW + 500) + (viewW + 500)) % (viewW + 500) - 250;
      const rw = 260 + r * 80;
      const ag = ctx.createLinearGradient(rx, 0, rx, viewH * 0.56);
      ag.addColorStop(0, r === 0 ? theme.accent : compColor);
      ag.addColorStop(0.5, theme.accent);
      ag.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.048 + 0.018 * Math.sin(timeSec * 0.9 + r * 1.7);
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.moveTo(rx, 0);
      ctx.lineTo(rx + rw, 0);
      ctx.lineTo(rx + rw + Math.sin(timeSec * 0.5 + r) * 70, viewH * 0.56);
      ctx.lineTo(rx - Math.sin(timeSec * 0.5 + r) * 50, viewH * 0.56);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();

  // Keep stormFlashAlpha cleanly zero (no cheap screen-stuck sky flashes)
  this.stormFlashAlpha = drawStormLightningBackdrop(ctx, viewW, viewH, theme, timeSec, camX);

  this.drawTiledBackdrop(ctx, this.midCanvas, camX, camY, viewW, 0.35);

  // Subtle living distant beacon lights synced to mid-layer monolith spacing (zones 0..5 only; bespoke worlds 6..9 stay clean without overlaid beams)
  if (theme.id < 6) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const beaconSpacing = 400;
    const bStart = Math.floor((camX * 0.35 - 100) / beaconSpacing);
    const bEnd = Math.ceil((camX * 0.35 + viewW + 100) / beaconSpacing);
    for (let b = bStart; b <= bEnd; b++) {
      const bx = b * beaconSpacing - camX * 0.35 + 59;
      const by = 170 + (Math.abs(b) % 2) * 160;
      const blink = 0.5 + 0.5 * Math.sin(timeSec * (1.8 + (Math.abs(b) % 3) * 0.45) + b * 1.9);
      const col = Math.abs(b) % 3 === 0 ? theme.danger : theme.accent;
      ctx.globalAlpha = 0.18 + 0.45 * blink * blink;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(bx, by, 3.2 + blink * 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.08 * blink;
      ctx.beginPath();
      ctx.arc(bx, by, 18, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  this.drawTiledBackdrop(ctx, this.nearCanvas, camX, camY, viewW, 0.65);

  // Atmospheric background particles (supports dust, snow, data, goldMotes, spores & diagonal rain)
  const dirScale = inZeroG ? 0.24 : gravDir;
  ctx.save();
  if (theme.particleStyle === 'rain') {
    // Sleek neon-catching rain streaks anchored to world parallax
    ctx.lineCap = 'round';
    for (const d of this.bgParticles) {
      const rx = (((d.x + timeSec * -110 - camX * 0.85) % (viewW + 120)) + (viewW + 120)) % (viewW + 120) - 60;
      const ry = (((d.y + timeSec * (440 + d.size * 18) * dirScale - camY * 0.85) % (viewH + 120)) + (viewH + 120)) % (viewH + 120) - 60;
      const len = 18 + d.size * 1.7;
      ctx.globalAlpha = d.alpha * 0.9;
      ctx.strokeStyle = d.phase > 4.2 ? compColor : d.phase > 2.2 ? theme.accent : '#c7d2fe';
      ctx.lineWidth = d.phase > 5.0 ? 1.6 : 1.05;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - len * 0.26, ry + len * dirScale);
      ctx.stroke();
    }
  } else {
    for (const d of this.bgParticles) {
      const sway =
        theme.particleStyle === 'spores'
          ? Math.sin(timeSec * 1.2 + d.phase) * 16
          : inZeroG
          ? Math.sin(timeSec * 1.4 + d.phase) * 10
          : Math.sin(timeSec * 0.9 + d.phase) * 3.5;
      const vyMult = theme.particleStyle === 'goldMotes' ? 0.45 : theme.particleStyle === 'spores' ? 0.6 : 1;
      const px = (((d.x + sway + timeSec * d.vx - camX * 0.85) % (viewW + 80)) + (viewW + 80)) % (viewW + 80) - 40;
      const py = (((d.y + timeSec * d.vy * vyMult * dirScale - camY * 0.85) % (viewH + 80)) + (viewH + 80)) % (viewH + 80) - 40;
      const twinkle = 0.55 + 0.45 * Math.sin(timeSec * 2.6 + d.phase * 2.1);
      const col = theme.particleStyle === 'snow' ? '#e0faff' : d.phase > 4.2 ? compColor : theme.accent;
      if (theme.particleStyle === 'data') {
        ctx.globalAlpha = d.alpha * twinkle;
        ctx.font = `700 ${d.size}px monospace`;
        ctx.fillStyle = col;
        ctx.fillText(d.glyph, px, py);
      } else if (theme.particleStyle === 'spores') {
        const r = 2.6 + Math.sin(timeSec * 2.2 + d.phase) * 0.8;
        ctx.globalAlpha = d.alpha * twinkle * 0.35;
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(px, py, r * 2.4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = d.alpha * twinkle * 1.15;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      } else if (theme.particleStyle === 'goldMotes') {
        const r = 1.6 + (d.size % 2) * 0.9;
        ctx.globalAlpha = d.alpha * twinkle * 0.45;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(px, py, r * 3.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = d.alpha * twinkle * 1.3;
        ctx.fillStyle = '#fff8dc';
        ctx.beginPath();
        ctx.arc(px, py, r * 0.85, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const r = theme.particleStyle === 'snow' ? 2.4 : 1.9;
        ctx.globalAlpha = d.alpha * twinkle * 0.35;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(px, py, r * 3.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = d.alpha * twinkle * 1.15;
        ctx.fillStyle = d.phase > 5.0 ? '#ffffff' : col;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}
