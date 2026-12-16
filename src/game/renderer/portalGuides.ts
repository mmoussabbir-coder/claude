// In-game portal guides: a player should know where a portal leads before stepping in, and whether
// it is a one-way trip (see portals.ts for the links).
//
// - Always: a portal that leads to an exit-only portal carries a one-way sign above it.
// - When Nova comes near a portal that can be entered: a dashed arc to its destination (or, if the
//   destination is off screen, an arrow at the screen's edge pointing to it), corner brackets on the
//   destination, and what kind of trip it is: two-way, loop or one way (no way back through it).
// - Near an exit-only portal: "exit only".
// Drawn in world coordinates, above the lightmap. Plain helper, not attached to the renderer.

import { t as tr } from '../i18n';
import { PORTAL_CHANNELS, portalTrip, type PortalNode } from '../portals';
import type { GameSimulation } from '../simulation';
import { TILE_SIZE } from '../types';
import { tracePortalSymbol } from './portalSymbols';

/** Guides fade in from this distance to Nova (px) and are full from NEAR_FULL. */
const NEAR_START = 250;
const NEAR_FULL = 110;

const centreOf = (n: PortalNode) => ({ x: (n.col + 0.5) * TILE_SIZE, y: (n.row + 0.5) * TILE_SIZE });

function pill(c: CanvasRenderingContext2D, text: string, x: number, y: number, color: string, alpha: number, size = 10): number {
  c.font = `800 ${size}px "JetBrains Mono", monospace`;
  const w = c.measureText(text).width + 14;
  const h = size + 8;
  c.globalAlpha = alpha;
  c.fillStyle = 'rgba(6, 10, 22, 0.88)';
  c.strokeStyle = color;
  c.lineWidth = 1.2;
  c.beginPath();
  c.roundRect(x - w / 2, y - h / 2, w, h, h / 2);
  c.fill();
  c.stroke();
  c.fillStyle = color;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, x, y + 0.5);
  return w;
}

/** Arrow ending in a bar: "this way only". */
function oneWayGlyph(c: CanvasRenderingContext2D, x: number, y: number, color: string, alpha: number): void {
  c.globalAlpha = alpha;
  c.fillStyle = 'rgba(6, 10, 22, 0.88)';
  c.strokeStyle = color;
  c.lineWidth = 1.4;
  c.beginPath();
  c.roundRect(x - 15, y - 9, 30, 18, 9);
  c.fill();
  c.stroke();
  c.lineWidth = 2;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(x - 8, y);
  c.lineTo(x + 5, y);
  c.moveTo(x + 1, y - 4);
  c.lineTo(x + 5, y);
  c.lineTo(x + 1, y + 4);
  c.moveTo(x + 9, y - 5);
  c.lineTo(x + 9, y + 5);
  c.stroke();
}

function brackets(c: CanvasRenderingContext2D, x: number, y: number, color: string, alpha: number, time: number): void {
  const r = 34 + Math.sin(time * 5) * 3;
  const l = 10;
  c.globalAlpha = alpha;
  c.strokeStyle = color;
  c.lineWidth = 2.4;
  c.lineCap = 'round';
  c.beginPath();
  for (const [sx, sy] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]) {
    c.moveTo(x + sx * r, y + sy * (r - l));
    c.lineTo(x + sx * r, y + sy * r);
    c.lineTo(x + sx * (r - l), y + sy * r);
  }
  c.stroke();
}

export function drawPortalGuides(
  c: CanvasRenderingContext2D,
  sim: GameSimulation,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number
): void {
  const net = sim.portalNetwork();
  if (net.nodes.length === 0) return;
  const time = sim.worldTime;
  const p = sim.player;
  const margin = 90;
  const inView = (x: number, y: number, m = margin) => x > camX - m && x < camX + viewW + m && y > camY - m && y < camY + viewH + m;

  c.save();
  for (const n of net.nodes) {
    const a = centreOf(n);
    const dest = net.destinationOf(n);
    const style = PORTAL_CHANNELS[n.settings.channel];
    const color = style.primary;

    // Always: a portal leading to an exit-only portal is a one-way trip.
    if (dest && dest.settings.exitOnly && inView(a.x, a.y)) oneWayGlyph(c, a.x, a.y - 46, color, 0.9);

    const dist = Math.hypot(p.x - a.x, p.y - a.y);
    const near = Math.max(0, Math.min(1, (NEAR_START - dist) / (NEAR_START - NEAR_FULL)));
    if (near <= 0 || sim.outcome !== 'none') continue;

    if (n.settings.exitOnly) {
      pill(c, tr('portal.exitOnly').toUpperCase(), a.x, a.y - 46, color, near * 0.95);
      continue;
    }
    if (!dest) continue;

    const b = centreOf(dest);
    // What kind of trip, above the portal (below the one-way sign when there is one).
    const trip = portalTrip(net, n);
    const kind = trip === 'oneWay' ? 'portal.oneWay' : trip === 'twoWay' ? 'portal.twoWay' : 'portal.loop';
    const labelY = a.y - (dest.settings.exitOnly ? 72 : 48);
    pill(c, tr(kind).toUpperCase(), a.x, labelY, color, near * 0.95);
    if (kind === 'portal.oneWay') {
      c.globalAlpha = near * 0.85;
      c.font = '600 9px "JetBrains Mono", monospace';
      c.fillStyle = '#e6edff';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(tr('portal.oneWaySub'), a.x, labelY - 16);
    }

    if (inView(b.x, b.y, -10)) {
      // Destination on screen: dashed arc from the portal to it, brackets on it.
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const bend = Math.min(110, 30 + len * 0.2);
      const cx = (a.x + b.x) / 2 + (dy / len) * bend;
      const cy = (a.y + b.y) / 2 - (dx / len) * bend;
      const sA = 30 / Math.hypot(cx - a.x, cy - a.y);
      const sB = 36 / Math.hypot(cx - b.x, cy - b.y);
      const ax = a.x + (cx - a.x) * sA;
      const ay = a.y + (cy - a.y) * sA;
      const bx = b.x + (cx - b.x) * sB;
      const by = b.y + (cy - b.y) * sB;
      c.globalAlpha = near * 0.55;
      c.strokeStyle = color;
      c.lineWidth = 2;
      c.lineCap = 'round';
      c.setLineDash([7, 7]);
      c.lineDashOffset = -time * 36;
      c.beginPath();
      c.moveTo(ax, ay);
      c.quadraticCurveTo(cx, cy, bx, by);
      c.stroke();
      c.setLineDash([]);
      const ang = Math.atan2(by - cy, bx - cx);
      c.globalAlpha = near * 0.85;
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(bx, by);
      c.lineTo(bx - Math.cos(ang - 0.45) * 10, by - Math.sin(ang - 0.45) * 10);
      c.lineTo(bx - Math.cos(ang + 0.45) * 10, by - Math.sin(ang + 0.45) * 10);
      c.closePath();
      c.fill();
      brackets(c, b.x, b.y, color, near * 0.9, time);
    } else {
      // Destination off screen: an arrow at the screen's edge pointing to it, with the channel symbol.
      const inset = 46;
      const vx = camX + viewW / 2;
      const vy = camY + viewH / 2;
      const dx = b.x - vx;
      const dy = b.y - vy;
      const sx = dx === 0 ? Infinity : (viewW / 2 - inset) / Math.abs(dx);
      const sy = dy === 0 ? Infinity : (viewH / 2 - inset) / Math.abs(dy);
      const s = Math.min(sx, sy);
      const ex = vx + dx * s;
      const ey = vy + dy * s;
      const ang = Math.atan2(dy, dx);
      const pulse = 0.85 + 0.15 * Math.sin(time * 6);
      c.save();
      c.translate(ex, ey);
      c.globalAlpha = near * 0.95;
      c.fillStyle = 'rgba(6, 10, 22, 0.9)';
      c.strokeStyle = color;
      c.lineWidth = 1.6;
      c.beginPath();
      c.arc(0, 0, 17, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      tracePortalSymbol(c, style.symbol, 7);
      c.fillStyle = color;
      c.fill();
      c.rotate(ang);
      c.globalAlpha = near * pulse;
      c.beginPath();
      c.moveTo(29, 0);
      c.lineTo(20, -7);
      c.lineTo(20, 7);
      c.closePath();
      c.fill();
      c.restore();
    }
  }
  c.restore();
}
