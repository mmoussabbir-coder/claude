// Backdrop pass: zone backdrops, ambient particles, vignette, light sprites.
// Methods of GravityRenderer, attached to its prototype in ../renderer.ts.

import { ZONES, ZoneId, ZoneTheme } from '../types';
import type { GravityRenderer } from '../renderer';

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

  // Distant celestial / cavern silhouette monument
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
  fg.globalAlpha = 0.22;
  fg.lineWidth = 12;
  fg.beginPath();
  fg.ellipse(0, 0, 240, 42, 0, 0, Math.PI * 2);
  fg.stroke();
  fg.restore();

  fg.save();
  fg.translate(360, 460);
  fg.strokeStyle = theme.wallEdge;
  fg.globalAlpha = 0.3;
  fg.lineWidth = 10;
  fg.beginPath();
  fg.ellipse(0, 0, 200, 58, 0.18, 0, Math.PI * 2);
  fg.stroke();
  fg.restore();

  // Bake soft atmospheric fog veil directly into far layer
  fg.fillStyle = theme.tint;
  fg.globalAlpha = 0.18;
  fg.fillRect(0, 0, 1600, 900);
  fg.globalAlpha = 1;

  // MID (1600x900)
  this.midCanvas.width = 1600;
  this.midCanvas.height = 900;
  const mg = this.midCanvas.getContext('2d')!;
  mg.clearRect(0, 0, 1600, 900);
  mg.globalAlpha = 0.72;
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
    mg.fillRect(x + 48, sy, 220, 120);
    mg.strokeRect(x + 48, sy, 220, 120);

    mg.strokeStyle = theme.accent;
    mg.globalAlpha = 0.1;
    mg.lineWidth = 1;
    for (let gx = x + 76; gx < x + 268; gx += 28) {
      mg.beginPath();
      mg.moveTo(gx, sy);
      mg.lineTo(gx, sy + 120);
      mg.stroke();
    }
    mg.globalAlpha = 0.72;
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
  ng.globalAlpha = 0.78;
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
  enabled: boolean
): void {
  ctx.fillStyle = theme.voidDeep;
  ctx.fillRect(0, 0, viewW, viewH);
  if (!enabled) return;

  this.ensureZoneBackdrop(theme.id);
  this.drawTiledBackdrop(ctx, this.farCanvas, camX, camY, viewW, 0.15);
  this.drawTiledBackdrop(ctx, this.midCanvas, camX, camY, viewW, 0.35);
  this.drawTiledBackdrop(ctx, this.nearCanvas, camX, camY, viewW, 0.65);

  // Atmospheric background particles
  ctx.save();
  for (const d of this.bgParticles) {
    const px = (((d.x + timeSec * d.vx - camX * 0.85) % (viewW + 80)) + (viewW + 80)) % (viewW + 80) - 40;
    const py = (((d.y + timeSec * d.vy - camY * 0.85) % (viewH + 80)) + (viewH + 80)) % (viewH + 80) - 40;
    ctx.globalAlpha = d.alpha;
    if (theme.particleStyle === 'data') {
      ctx.font = `700 ${d.size}px monospace`;
      ctx.fillStyle = theme.accent;
      ctx.fillText(d.glyph, px, py);
    } else {
      ctx.fillStyle = theme.particleStyle === 'snow' ? '#e0faff' : theme.accent;
      ctx.beginPath();
      ctx.arc(px, py, theme.particleStyle === 'snow' ? 2.2 : 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}
