// The grapple in precision rooms: anchors, their rails, the rope, and the line that shows which anchor C will catch.
// The hook (yellow) is a barbed ring, the swing anchor (blue) a ring with a weight hanging under it.
import type { GrappleNodeEntity, PlayerState } from '../simulation';
import type { GrappleState } from '../simulation/grapple';

export type AnchorLook = 'ready' | 'aimed' | 'held' | 'spent';

const HOOK = { main: '#ffc247', pale: '#fff1c9', dark: '#3a2708' };
const SWING = { main: '#57d2ff', pale: '#dff6ff', dark: '#0a2a40' };
const colorsOf = (swing: boolean) => (swing ? SWING : HOOK);

export const anchorColor = (swing: boolean): string => colorsOf(swing).main;

/** The rail of an anchor that travels: a beam, its sleepers, and a buffer at each end. */
export function drawAnchorRail(c: CanvasRenderingContext2D, x: number, y: number, amp: number, swing: boolean): void {
  if (amp <= 0) return;
  c.save();
  c.translate(x, y);
  c.fillStyle = '#141a33';
  c.fillRect(-amp - 22, -5, amp * 2 + 44, 10);
  c.fillStyle = '#4b5a92';
  c.fillRect(-amp - 22, -5, amp * 2 + 44, 2);
  c.fillStyle = 'rgba(144, 241, 255, 0.22)';
  for (let k = -amp; k <= amp + 1; k += 32) c.fillRect(k - 1, -2, 2, 6);
  c.fillStyle = colorsOf(swing).main;
  for (const side of [-1, 1]) c.fillRect(side * (amp + 20) - 3, -11, 6, 22);
  c.restore();
}

export function drawAnchor(c: CanvasRenderingContext2D, x: number, y: number, swing: boolean, look: AnchorLook, time: number, onRail = false): void {
  const col = colorsOf(swing);
  const spent = look === 'spent';
  c.save();
  c.translate(x, y);
  c.scale(1.3, 1.3);
  if (onRail) {
    c.fillStyle = '#232c55';
    c.strokeStyle = spent ? '#5b6286' : col.main;
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(-24, -10, 48, 20, 6);
    c.fill();
    c.stroke();
  }
  if (!spent) {
    const glow = c.createRadialGradient(0, 0, 6, 0, 0, 46);
    glow.addColorStop(0, swing ? 'rgba(87, 210, 255, 0.42)' : 'rgba(255, 194, 71, 0.42)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    c.globalAlpha = look === 'ready' ? 0.75 : 1;
    c.fillStyle = glow;
    c.beginPath();
    c.arc(0, 0, 46, 0, Math.PI * 2);
    c.fill();
  }
  c.globalAlpha = spent ? 0.45 : 1;
  const line = spent ? '#7a82a8' : col.main;

  if (look === 'aimed') {
    // Four corners closing on the anchor C will catch.
    const r = 31 + Math.sin(time * 9) * 2;
    c.strokeStyle = col.pale;
    c.lineWidth = 2.6;
    c.beginPath();
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + Math.PI / 4;
      c.moveTo(Math.cos(a - 0.34) * r, Math.sin(a - 0.34) * r);
      c.arc(0, 0, r, a - 0.34, a + 0.34);
    }
    c.stroke();
  }

  c.strokeStyle = line;
  c.fillStyle = spent ? '#20253d' : col.dark;
  c.lineWidth = 4;
  c.beginPath();
  c.arc(0, 0, 15, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = line;
  if (swing) {
    // A weight that sways under the ring.
    c.save();
    c.rotate(spent ? 0 : Math.sin(time * 2.2 + x) * 0.42);
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(0, 15);
    c.lineTo(0, 25);
    c.stroke();
    c.beginPath();
    c.arc(0, 29, 5, 0, Math.PI * 2);
    c.fill();
    c.restore();
  } else {
    // Three barbs that turn.
    c.save();
    c.rotate(spent ? 0 : time * 0.9);
    for (let k = 0; k < 3; k++) {
      c.rotate((Math.PI * 2) / 3);
      c.beginPath();
      c.moveTo(-6, -15);
      c.lineTo(6, -15);
      c.lineTo(9, -25);
      c.closePath();
      c.fill();
    }
    c.restore();
  }
  c.fillStyle = spent ? '#454c70' : look === 'held' ? '#ffffff' : col.pale;
  c.beginPath();
  c.arc(0, 0, look === 'held' ? 7 : 5, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

/** The cable an anchor hangs from, up to the ceiling. */
export function drawAnchorCable(c: CanvasRenderingContext2D, x: number, y: number, top: number): void {
  if (y - top < 40) return;
  c.save();
  c.strokeStyle = '#05070f';
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(x, top);
  c.lineTo(x, y - 18);
  c.stroke();
  c.strokeStyle = '#6673b0';
  c.lineWidth = 2;
  c.setLineDash([14, 5]);
  c.stroke();
  c.setLineDash([]);
  c.fillStyle = '#4b5a92';
  c.fillRect(x - 9, top, 18, 6);
  c.restore();
}

/** Dots from Nova to the anchor in reach, and the button to press. */
export function drawAim(c: CanvasRenderingContext2D, p: PlayerState, gn: GrappleNodeEntity, swing: boolean, time: number, key: string): void {
  const col = colorsOf(swing);
  const dx = gn.x - p.x;
  const dy = gn.y - p.y;
  const d = Math.hypot(dx, dy) || 1;
  c.save();
  c.strokeStyle = col.main;
  c.globalAlpha = 0.6;
  c.lineWidth = 3;
  c.lineCap = 'round';
  c.setLineDash([1, 13]);
  c.lineDashOffset = -time * 40;
  c.beginPath();
  c.moveTo(p.x + (dx / d) * 34, p.y + (dy / d) * 34);
  c.lineTo(gn.x - (dx / d) * 40, gn.y - (dy / d) * 40);
  c.stroke();
  c.setLineDash([]);
  c.globalAlpha = 0.95;
  const w = Math.max(30, 14 + key.length * 13);
  c.fillStyle = '#0b1024';
  c.strokeStyle = col.pale;
  c.lineWidth = 2;
  c.beginPath();
  c.roundRect(gn.x - w / 2, gn.y - 80, w, 30, 7);
  c.fill();
  c.stroke();
  c.fillStyle = '#ffffff';
  c.font = '700 19px "JetBrains Mono", ui-monospace, monospace';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(key, gn.x, gn.y - 64);
  c.restore();
}

/** The rope; on a swing, an arrow along the way she would leave if she let go now. */
export function drawRope(c: CanvasRenderingContext2D, p: PlayerState, g: GrappleState): void {
  const col = colorsOf(!!g.swing);
  c.save();
  c.lineCap = 'round';
  const line = (style: string, width: number, alpha: number) => {
    c.strokeStyle = style;
    c.globalAlpha = alpha;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(p.x, p.y);
    c.lineTo(g.x, g.y);
    c.stroke();
  };
  line(col.main, 11, 0.22);
  line('#0b1024', 6, 0.9);
  line(col.main, 3.4, 1);
  c.setLineDash([5, 9]);
  line(col.pale, 1.8, 0.95);
  c.setLineDash([]);
  if (g.swing) {
    const rx = p.x - g.x;
    const ry = p.y - g.y;
    const d = Math.hypot(rx, ry) || 1;
    const dir = Math.sign(g.swing.speed) || 1;
    const speed = Math.abs(g.swing.speed);
    const ux = (-ry / d) * dir;
    const uy = (rx / d) * dir;
    if (speed > 90) {
      const from = 36;
      const to = from + 20 + speed * 0.07;
      c.globalAlpha = Math.min(0.95, 0.25 + speed / 700);
      c.strokeStyle = col.pale;
      c.fillStyle = col.pale;
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(p.x + ux * from, p.y + uy * from);
      c.lineTo(p.x + ux * to, p.y + uy * to);
      c.stroke();
      c.translate(p.x + ux * to, p.y + uy * to);
      c.rotate(Math.atan2(uy, ux));
      c.beginPath();
      c.moveTo(15, 0);
      c.lineTo(-3, -9);
      c.lineTo(-3, 9);
      c.closePath();
      c.fill();
    }
  }
  c.restore();
}
