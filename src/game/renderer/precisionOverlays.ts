// Screen and world overlays for the precision campaign: chapter airlocks, the airlock iris, and short
// juice events (death, flip, crystal). Plain functions called from renderSimulation / drawPlayerLayer.

import type { GameSimulation, FxEvent, PortalSeamSide } from '../simulation';
import { ZONES } from '../types';
import { getPortalSeams } from '../portalSeams';
import { sectorLabel } from '../i18n';

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeOut = (v: number) => 1 - (1 - v) * (1 - v);
const fxAge = (sim: GameSimulation, e: FxEvent) => sim.worldTime - e.t0;

/* ------------------------------------------------------------- airlocks */

/** Yellow/black hazard stripes in a rectangle. */
function drawHazardStripes(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.fillStyle = '#141a30';
  c.fillRect(x, y, w, h);
  c.fillStyle = color;
  for (let o = -h - w; o < w + h; o += 10) {
    c.beginPath();
    if (w < h) {
      c.moveTo(x, y + o);
      c.lineTo(x + w, y + o - w);
      c.lineTo(x + w, y + o - w + 5);
      c.lineTo(x, y + o + 5);
    } else {
      c.moveTo(x + o, y + h);
      c.lineTo(x + o + h, y);
      c.lineTo(x + o + h + 5, y);
      c.lineTo(x + o + 5, y + h);
    }
    c.closePath();
    c.fill();
  }
  c.restore();
}

/** Swirling elliptical portal in the destination chapter's accent color. */
export function drawPortalVortex(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string, time: number): void {
  c.save();
  c.shadowColor = color;
  c.shadowBlur = 30 + 10 * Math.sin(time * 2.4);
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx + 4, ry + 4, 0, 0, Math.PI * 2);
  c.fill();
  c.shadowBlur = 0;
  c.fillStyle = '#07051a';
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
  c.save();
  c.clip();
  c.translate(x, y);
  c.scale(rx / ry, 1);
  const R = ry;
  const g = c.createRadialGradient(0, 0, 0, 0, 0, R);
  g.addColorStop(0, '#04020c');
  g.addColorStop(0.5, '#0c0824');
  g.addColorStop(0.88, `${color}aa`);
  g.addColorStop(1, color);
  c.fillStyle = g;
  c.fillRect(-R, -R, R * 2, R * 2);
  c.lineCap = 'round';
  for (let arm = 0; arm < 5; arm++) {
    const a0 = time * (1.6 + arm * 0.12) + (arm * Math.PI * 2) / 5;
    c.strokeStyle = arm % 2 === 0 ? `${color}cc` : 'rgba(255,255,255,0.45)';
    c.lineWidth = 3 - arm * 0.35;
    c.beginPath();
    for (let s = 0; s <= 24; s++) {
      const u = s / 24;
      const a = a0 + u * 3.4;
      const d = R * (0.92 - u * 0.8);
      if (s === 0) c.moveTo(Math.cos(a) * d, Math.sin(a) * d);
      else c.lineTo(Math.cos(a) * d, Math.sin(a) * d);
    }
    c.stroke();
  }
  for (let i = 0; i < 14; i++) {
    const u = (time * 0.55 + i / 14) % 1;
    const a = i * 2.4 + time * 1.3;
    const d = R * (1 - u) * 0.95;
    c.globalAlpha = 0.9 * (1 - u);
    c.fillStyle = i % 3 === 0 ? '#ffffff' : color;
    c.fillRect(Math.cos(a) * d - 1.5, Math.sin(a) * d - 1.5, 3, 3);
  }
  c.globalAlpha = 1;
  c.restore();
  c.strokeStyle = '#ffffff';
  c.globalAlpha = 0.55 + 0.25 * Math.sin(time * 3.1);
  c.lineWidth = 2;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.stroke();
  c.restore();
}

/** Airlock frames and portals at both ends of every chapter gap (world coordinates). */
export function drawAirlockSeams(c: CanvasRenderingContext2D, sim: GameSimulation, camX: number, camY: number, viewW: number, viewH: number): void {
  if (sim.continuousRegions.length === 0 || !sim.level.precision) return;
  const time = sim.worldTime;
  for (const pair of getPortalSeams(sim)) {
    for (const [side, other] of [
      [pair.a, pair.b],
      [pair.b, pair.a],
    ] as Array<[PortalSeamSide, PortalSeamSide]>) {
      const x = side.x;
      if (x < camX - 120 || x > camX + viewW + 120 || side.y1 < camY - 120 || side.y0 > camY + viewH + 120) continue;
      const zone = other.zone;
      const accent = ZONES[zone].accent;
      const target = sim.continuousRegions.find((r) => r.id === other.regionId);
      c.save();
      c.fillStyle = '#0a0f22';
      c.fillRect(x - 58 - 4, side.y0 - 18, 124, 18);
      drawHazardStripes(c, x - 58, side.y0 - 14, 116, 12, 'rgba(255, 209, 102, 0.85)');
      drawHazardStripes(c, x - 58, side.y1, 116, 9, 'rgba(255, 209, 102, 0.85)');
      c.restore();
      drawPortalVortex(c, x, (side.y0 + side.y1) / 2, 49.92, (side.y1 - side.y0) / 2 + 2, accent, time);
      c.save();
      c.font = '700 11px "JetBrains Mono", monospace';
      c.textAlign = 'center';
      c.textBaseline = 'bottom';
      c.fillStyle = accent;
      c.shadowColor = accent;
      c.shadowBlur = 8;
      c.fillText(`▸ ${sectorLabel(target?.name ?? '', zone) || ZONES[zone].name}`.toUpperCase(), x, side.y0 - 22);
      c.restore();
    }
  }
}

/** Full-screen iris while Nova passes an airlock: grows over the entry portal, shrinks over the exit. */
export function drawPortalJump(c: CanvasRenderingContext2D, sim: GameSimulation, camX: number, camY: number, zoom: number, viewW: number, viewH: number): void {
  const pj = sim.portalJump;
  if (!pj) return;
  const k = pj.t / pj.half;
  const open = k < 1 ? k * k * (3 - 2 * k) : Math.max(0, 1 - (k - 1) * (k - 1) * (3 - 2 * (k - 1)));
  if (open <= 0.001) return;
  const side = k < 1 ? pj.from : pj.to;
  const sx = (side.x - camX) * zoom;
  const sy = ((side.y0 + side.y1) / 2 - camY) * zoom;
  const far = Math.max(Math.hypot(sx, sy), Math.hypot(viewW - sx, sy), Math.hypot(sx, viewH - sy), Math.hypot(viewW - sx, viewH - sy));
  const r = Math.max(4, far * 1.08 * open);
  drawPortalVortex(c, sx, sy, r, r, ZONES[pj.to.zone].accent, sim.worldTime * 2.2);
}

/* ---------------------------------------------------------- fx events */

/** Death rings, flip chevrons and crystal sparks around Nova (world coordinates). */
export function drawFxEventsWorld(c: CanvasRenderingContext2D, sim: GameSimulation): void {
  if (sim.fxEvents.length === 0) return;
  const p = sim.player;
  c.save();
  c.lineCap = 'round';
  for (const e of sim.fxEvents) {
    const age = fxAge(sim, e);
    if (age < 0) continue;
    if (e.kind === 'death') {
      const k = clamp01(age / 0.38);
      if (k >= 1) continue;
      const r = 12 + easeOut(k) * 96;
      c.globalCompositeOperation = 'lighter';
      c.lineWidth = 7 * (1 - k) + 1;
      c.globalAlpha = 0.9 * (1 - k);
      c.strokeStyle = e.color;
      c.beginPath();
      c.arc(e.x - 3, e.y, r, 0, Math.PI * 2);
      c.stroke();
      c.strokeStyle = '#38f9d7';
      c.globalAlpha = 0.6 * (1 - k);
      c.beginPath();
      c.arc(e.x + 3, e.y, r * 0.92, 0, Math.PI * 2);
      c.stroke();
      const s = clamp01(age / 0.2);
      if (s < 1) {
        c.strokeStyle = '#ffffff';
        c.globalAlpha = 0.85 * (1 - s);
        c.lineWidth = 3;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + 0.2;
          const r0 = 10 + s * 40;
          const r1 = r0 + 26 * (1 - s) + 6;
          c.beginPath();
          c.moveTo(e.x + Math.cos(a) * r0, e.y + Math.sin(a) * r0);
          c.lineTo(e.x + Math.cos(a) * r1, e.y + Math.sin(a) * r1);
          c.stroke();
        }
      }
      c.globalCompositeOperation = 'source-over';
    } else if (e.kind === 'flip') {
      const k = clamp01(age / 0.34);
      if (k >= 1) continue;
      const dir = e.dir >= 0 ? 1 : -1;
      c.globalCompositeOperation = 'lighter';
      const s = clamp01(age / 0.2);
      if (s < 1) {
        const hw = 26 * (1 - s) + 4;
        const g = c.createLinearGradient(e.x - hw, 0, e.x + hw, 0);
        g.addColorStop(0, 'rgba(192,132,252,0)');
        g.addColorStop(0.5, `rgba(233,213,255,${0.55 * (1 - s)})`);
        g.addColorStop(1, 'rgba(192,132,252,0)');
        c.globalAlpha = 1;
        c.fillStyle = g;
        c.fillRect(e.x - hw, e.y - 1400, hw * 2, 2800);
      }
      c.strokeStyle = e.color;
      c.lineWidth = 4;
      for (let i = 0; i < 3; i++) {
        const u = clamp01(k * 1.25 - i * 0.12);
        if (u <= 0 || u >= 1) continue;
        const cy = e.y + dir * (18 + easeOut(u) * 70 + i * 4);
        const w = 12 - i * 2;
        c.globalAlpha = 0.95 * (1 - u);
        c.beginPath();
        c.moveTo(e.x - w, cy - dir * w * 0.7);
        c.lineTo(e.x, cy);
        c.lineTo(e.x + w, cy - dir * w * 0.7);
        c.stroke();
      }
      c.globalCompositeOperation = 'source-over';
    } else if (e.kind === 'crystal') {
      const k = clamp01(age / 0.3);
      if (k >= 1) continue;
      c.globalCompositeOperation = 'lighter';
      c.strokeStyle = '#ffffff';
      c.lineWidth = 2.5;
      c.globalAlpha = 0.9 * (1 - k);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const r0 = 8 + easeOut(k) * 34;
        const r1 = r0 + 18 * (1 - k);
        c.beginPath();
        c.moveTo(e.x + Math.cos(a) * r0, e.y + Math.sin(a) * r0);
        c.lineTo(e.x + Math.cos(a) * r1, e.y + Math.sin(a) * r1);
        c.stroke();
      }
      c.strokeStyle = e.color;
      c.lineWidth = 5 * (1 - k) + 1;
      c.globalAlpha = 0.95 * (1 - k);
      c.beginPath();
      c.arc(p.x, p.y, 16 + easeOut(k) * 34, 0, Math.PI * 2);
      c.stroke();
      c.globalCompositeOperation = 'source-over';
    }
  }
  c.restore();
}

/** Screen-space part of the fx events: death flash and the flip sweep toward the new floor. */
export function drawFxEventsScreen(
  c: CanvasRenderingContext2D,
  sim: GameSimulation,
  _camX: number,
  camY: number,
  zoom: number,
  viewW: number,
  viewH: number,
  flashScale = 1
): void {
  if (sim.fxEvents.length === 0) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (const e of sim.fxEvents) {
    const age = fxAge(sim, e);
    if (age < 0) continue;
    if (e.kind === 'death') {
      const k = clamp01(age / 0.16);
      if (k >= 1) continue;
      c.globalAlpha = 0.3 * (1 - k) * flashScale;
      c.fillStyle = e.color;
      c.fillRect(0, 0, viewW, viewH);
    } else if (e.kind === 'flip') {
      const dir = e.dir >= 0 ? 1 : -1;
      const sy = (e.y - camY) * zoom;
      const k = clamp01(age / 0.3);
      if (k < 1) {
        const target = dir > 0 ? viewH : 0;
        for (let i = 0; i < 3; i++) {
          const u = clamp01(k * 1.3 - i * 0.15);
          if (u <= 0 || u >= 1) continue;
          const ly = sy + (target - sy) * easeOut(u);
          c.globalAlpha = 0.5 * (1 - u) * flashScale;
          const g = c.createLinearGradient(0, 0, viewW, 0);
          g.addColorStop(0, 'rgba(192,132,252,0)');
          g.addColorStop(0.5, 'rgba(216,180,254,1)');
          g.addColorStop(1, 'rgba(192,132,252,0)');
          c.fillStyle = g;
          c.fillRect(0, ly - 1.5, viewW, 3);
        }
      }
      const glow = clamp01(age / 0.5);
      if (glow < 1) {
        const y0 = dir > 0 ? viewH - 140 : 0;
        const g = c.createLinearGradient(0, dir > 0 ? viewH : 0, 0, dir > 0 ? viewH - 140 : 140);
        g.addColorStop(0, 'rgba(192,132,252,0.5)');
        g.addColorStop(1, 'rgba(192,132,252,0)');
        c.globalAlpha = 0.7 * (1 - glow) * flashScale;
        c.fillStyle = g;
        c.fillRect(0, y0, viewW, 140);
      }
    }
  }
  c.restore();
}
