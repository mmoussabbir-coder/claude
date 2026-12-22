// The grapple is part of the rigging: a pulley to hoist her, a trapeze ring to swing from.

import type { GrappleNodeEntity, PlayerState } from '../../simulation';
import type { GrappleState } from '../../simulation/grapple';
import type { AnchorLook } from '../grapple';
import { BRASS, BRASS_DARK, BRASS_LIGHT, INK } from './gels';

type C = CanvasRenderingContext2D;

export function drawAnchorRail(c: C, x: number, y: number, amp: number): void {
  if (amp <= 0) return;
  c.fillStyle = INK;
  c.fillRect(x - amp - 24, y - 6, amp * 2 + 48, 12);
  c.fillStyle = '#c9b48c';
  c.fillRect(x - amp - 22, y - 4, amp * 2 + 44, 8);
  c.fillStyle = '#fff3d6';
  c.fillRect(x - amp - 22, y - 4, amp * 2 + 44, 2);
}

function rope(c: C, x0: number, y0: number, x1: number, y1: number, w: number, taut = true): void {
  c.lineCap = 'butt';
  const path = () => {
    c.beginPath();
    c.moveTo(x0, y0);
    if (taut) c.lineTo(x1, y1);
    else c.quadraticCurveTo((x0 + x1) / 2 + 10, (y0 + y1) / 2 + 26, x1, y1);
  };
  c.strokeStyle = INK;
  c.lineWidth = w + 2.6;
  path();
  c.stroke();
  c.strokeStyle = '#b8955f';
  c.lineWidth = w;
  path();
  c.stroke();
  c.strokeStyle = '#f0d9ac';
  c.lineWidth = w * 0.8;
  c.setLineDash([4, 5]);
  path();
  c.stroke();
  c.setLineDash([]);
}

export function drawAnchor(c: C, x: number, y: number, swing: boolean, look: AnchorLook, time: number, onRail = false): void {
  const spent = look === 'spent';
  const main = spent ? '#8b8478' : BRASS;
  const hi = spent ? '#aaa294' : BRASS_LIGHT;
  c.save();
  c.translate(x, y);
  c.scale(1.3, 1.3);
  if (look !== 'spent') {
    const g = c.createRadialGradient(0, 0, 6, 0, 0, 44);
    g.addColorStop(0, `rgba(255,222,160,${look === 'ready' ? 0.35 : 0.65})`);
    g.addColorStop(1, 'rgba(255,210,140,0)');
    c.fillStyle = g;
    c.fillRect(-44, -44, 88, 88);
  }
  if (onRail) {
    c.fillStyle = INK;
    c.fillRect(-17, -10, 34, 20);
    c.fillStyle = main;
    c.fillRect(-15, -8, 30, 16);
  }
  if (swing) {
    // a trapeze ring: open, she goes round it
    c.rotate(spent ? 0 : Math.sin(time * 1.9 + x) * 0.16);
    for (const [col, w] of [[INK, 11], [main, 7], [hi, 2.4]] as const) {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.beginPath();
      c.arc(0, 4, 15, 0, 7);
      c.stroke();
    }
    c.fillStyle = INK;
    c.fillRect(-7, -19, 14, 10);
    c.fillStyle = '#d8bd8b';
    c.fillRect(-5.4, -17.4, 10.8, 7);
  } else {
    // a pulley: a wheel between two cheeks, a hook under it
    c.fillStyle = INK;
    c.beginPath();
    c.roundRect(-13, -22, 26, 38, 8);
    c.fill();
    c.fillStyle = spent ? '#6d675d' : BRASS_DARK;
    c.beginPath();
    c.roundRect(-11, -20, 22, 34, 6);
    c.fill();
    c.save();
    c.translate(0, -2);
    c.rotate(spent ? 0 : time * (look === 'held' ? 9 : 0.8));
    c.fillStyle = INK;
    c.beginPath();
    c.arc(0, 0, 14.5, 0, 7);
    c.fill();
    c.fillStyle = main;
    c.beginPath();
    c.arc(0, 0, 12.5, 0, 7);
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 2;
    c.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3;
      c.moveTo(Math.cos(a) * 9, Math.sin(a) * 9);
      c.lineTo(-Math.cos(a) * 9, -Math.sin(a) * 9);
    }
    c.stroke();
    c.fillStyle = hi;
    c.beginPath();
    c.arc(0, 0, 4, 0, 7);
    c.fill();
    c.restore();
    for (const [col, w] of [[INK, 7], [hi, 3.4]] as const) {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(0, 14);
      c.lineTo(0, 18);
      c.arc(0, 24, 6, -Math.PI / 2, Math.PI * 0.8);
      c.stroke();
    }
  }
  if (look === 'aimed') {
    c.setTransform(c.getTransform());
    c.strokeStyle = '#fff6de';
    c.lineWidth = 2.6;
    const r = 31 + Math.sin(time * 9) * 2;
    c.beginPath();
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + Math.PI / 4;
      c.moveTo(Math.cos(a - 0.3) * r, Math.sin(a - 0.3) * r);
      c.arc(0, 0, r, a - 0.3, a + 0.3);
    }
    c.stroke();
  }
  c.restore();
}

export function drawAnchorCable(c: C, x: number, y: number, top: number): void {
  if (y - top < 30) return;
  rope(c, x, top, x, y - 26, 4);
  c.fillStyle = INK;
  c.fillRect(x - 10, top, 20, 7);
  c.fillStyle = BRASS;
  c.fillRect(x - 8, top, 16, 5);
}

/** Chalk marks from Nova to what C will catch, and the key on a tag. */
export function drawAim(c: C, p: PlayerState, gn: GrappleNodeEntity, _swing: boolean, _time: number, key: string): void {
  const dx = gn.x - p.x;
  const dy = gn.y - p.y;
  const d = Math.hypot(dx, dy) || 1;
  c.save();
  c.strokeStyle = '#fff6de';
  c.globalAlpha = 0.75;
  c.lineWidth = 2.6;
  c.setLineDash([9, 13]);
  c.beginPath();
  c.moveTo(p.x + (dx / d) * 38, p.y + (dy / d) * 38);
  c.lineTo(gn.x - (dx / d) * 42, gn.y - (dy / d) * 42);
  c.stroke();
  c.setLineDash([]);
  c.globalAlpha = 1;
  c.font = '28px "League Gothic", sans-serif';
  const w = Math.max(30, c.measureText(key).width + 20);
  c.fillStyle = INK;
  c.fillRect(gn.x + 38, gn.y - 20, w + 4, 38);
  c.fillStyle = '#efe5cf';
  c.fillRect(gn.x + 40, gn.y - 18, w, 33);
  c.fillStyle = INK;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(key, gn.x + 40 + w / 2, gn.y - 0.5);
  c.restore();
}

export function drawRope(c: C, p: PlayerState, g: GrappleState): void {
  c.save();
  rope(c, p.x, p.y - 12 * p.gravDir, g.x, g.y, 4.4);
  if (g.swing) {
    const rx = p.x - g.x;
    const ry = p.y - g.y;
    const d = Math.hypot(rx, ry) || 1;
    const dir = Math.sign(g.swing.speed) || 1;
    const speed = Math.abs(g.swing.speed);
    if (speed > 90) {
      const ux = (-ry / d) * dir;
      const uy = (rx / d) * dir;
      const a = 40;
      const b = a + 20 + speed * 0.07;
      c.strokeStyle = '#fff6de';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(p.x + ux * a, p.y + uy * a);
      c.lineTo(p.x + ux * b, p.y + uy * b);
      c.lineTo(p.x + ux * (b - 11) - uy * 8, p.y + uy * (b - 11) + ux * 8);
      c.moveTo(p.x + ux * b, p.y + uy * b);
      c.lineTo(p.x + ux * (b - 11) + uy * 8, p.y + uy * (b - 11) - ux * 8);
      c.stroke();
    }
  }
  c.restore();
}

/** The board held up at a lit checkpoint: the map can be opened from here. */
export function drawWarpTag(c: C, x: number, y: number): void {
  c.save();
  c.fillStyle = '#17151a';
  c.fillRect(x - 47, y - 158, 94, 27);
  c.fillStyle = '#efe5cf';
  c.fillRect(x - 45, y - 156, 90, 23);
  c.fillStyle = '#17151a';
  c.font = '20px "League Gothic", sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('Tab : Warp', x, y - 143.5);
  c.restore();
}
