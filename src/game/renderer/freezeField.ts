// Cryo Freeze [E] circle: what lies inside it is frozen, and it moves with the player who cast it.
// The bright arc on the ring is the time left (full at the cast, empty at the end). In the last
// FREEZE_WARN_TIME seconds the circle blinks faster and faster, cracks open along the ring and its
// crystals melt, so the player sees that the ice is about to give way.

import { FREEZE_DURATION, FREEZE_RADIUS, FREEZE_WARN_TIME } from '../types';
import { clamp } from './helpers';

/** 0 while the freeze is steady, rising to 1 at the moment it ends. */
export function freezeThawWarning(left: number): number {
  return left > 0 && left < FREEZE_WARN_TIME ? 1 - left / FREEZE_WARN_TIME : 0;
}

/** Blink factor of the thaw warning: 1 when steady, pulsing faster as the end nears. */
export function freezeThawBlink(left: number): number {
  const warn = freezeThawWarning(left);
  if (warn <= 0) return 1;
  // The phase runs on the time left, so the pulse speeds up (about 3 Hz to 9 Hz) and every
  // circle and tile with the same time left blinks together.
  const elapsed = FREEZE_WARN_TIME - left;
  const phase = elapsed * (16 + 14 * elapsed);
  return 0.2 + 0.8 * (0.5 + 0.5 * Math.cos(phase));
}

export function drawFreezeField(c: CanvasRenderingContext2D, x: number, y: number, left: number, timeSec: number): void {
  if (left <= 0) return;
  const R = FREEZE_RADIUS;
  const frac = clamp(left / FREEZE_DURATION, 0, 1);
  const warn = freezeThawWarning(left);
  const blink = freezeThawBlink(left);

  c.save();
  // Frosted air inside the circle: clear around the player, colder towards the edge.
  const g = c.createRadialGradient(x, y, R * 0.45, x, y, R);
  g.addColorStop(0, 'rgba(127, 240, 255, 0)');
  g.addColorStop(0.8, `rgba(127, 240, 255, ${(0.08 * blink).toFixed(3)})`);
  g.addColorStop(1, `rgba(190, 248, 255, ${(0.2 * blink).toFixed(3)})`);
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, R, 0, Math.PI * 2);
  c.fill();

  // Dim track of the whole ring, then the bright arc of the time left (starts at the top, clockwise).
  c.lineCap = 'round';
  c.strokeStyle = `rgba(127, 240, 255, ${(0.32 * blink).toFixed(3)})`;
  c.lineWidth = 2;
  c.beginPath();
  c.arc(x, y, R, 0, Math.PI * 2);
  c.stroke();
  const start = -Math.PI / 2;
  const end = start + frac * Math.PI * 2;
  // Towards the end the arc whitens, like ice turning to slush.
  const rgb = `${Math.round(127 + 128 * warn)}, ${Math.round(240 + 15 * warn)}, 255`;
  c.strokeStyle = `rgba(${rgb}, ${(0.2 * blink).toFixed(3)})`;
  c.lineWidth = 12;
  c.beginPath();
  c.arc(x, y, R, start, end);
  c.stroke();
  c.strokeStyle = `rgba(${rgb}, ${(0.95 * blink).toFixed(3)})`;
  c.lineWidth = 4 + 2 * warn;
  c.beginPath();
  c.arc(x, y, R, start, end);
  c.stroke();

  // Ice crystals riding the ring; they shrink away (melt) during the warning.
  const crystals = 10;
  const size = 5 * (1 - 0.75 * warn);
  c.fillStyle = `rgba(224, 250, 255, ${(0.8 * blink).toFixed(3)})`;
  for (let i = 0; i < crystals; i++) {
    const a = timeSec * 0.35 + (i * Math.PI * 2) / crystals;
    const cx = x + Math.cos(a) * R;
    const cy = y + Math.sin(a) * R;
    c.beginPath();
    c.moveTo(cx, cy - size * 1.4);
    c.lineTo(cx + size, cy);
    c.lineTo(cx, cy + size * 1.4);
    c.lineTo(cx - size, cy);
    c.closePath();
    c.fill();
  }

  // Cracks splitting the ring open, more and longer as the end nears.
  if (warn > 0) {
    const cracks = 16;
    const shown = Math.ceil(cracks * Math.min(1, 0.3 + warn));
    c.strokeStyle = `rgba(255, 255, 255, ${(0.95 * blink).toFixed(3)})`;
    c.lineWidth = 2.2;
    c.beginPath();
    for (let i = 0; i < shown; i++) {
      // Spread the first cracks around the whole ring rather than bunched on one side.
      const slot = (i * 7) % cracks;
      const a = (slot * Math.PI * 2) / cracks + 0.21;
      const len = 16 + 30 * warn;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      // A short zigzag across the ring, perpendicular to it.
      const x0 = x + ca * (R - len * 0.5);
      const y0 = y + sa * (R - len * 0.5);
      const x2 = x + ca * (R + len * 0.5);
      const y2 = y + sa * (R + len * 0.5);
      const kink = 5 * (i % 2 === 0 ? 1 : -1);
      c.moveTo(x0, y0);
      c.lineTo((x0 + x2) / 2 - sa * kink, (y0 + y2) / 2 + ca * kink);
      c.lineTo(x2, y2);
    }
    c.stroke();
  }
  c.restore();
}

/**
 * Thaw warning over the player's head: a snowflake that blinks and loses its arms, inside a small ring that
 * empties over the last FREEZE_WARN_TIME seconds. `up` is -1 when gravity pulls down (head above), 1 when flipped.
 */
export function drawThawBadge(c: CanvasRenderingContext2D, x: number, y: number, up: 1 | -1, left: number): void {
  const warn = freezeThawWarning(left);
  if (warn <= 0) return;
  const blink = freezeThawBlink(left);
  const bx = x;
  const by = y + up * 52;
  c.save();
  c.lineCap = 'round';
  c.fillStyle = 'rgba(6, 14, 30, 0.6)';
  c.beginPath();
  c.arc(bx, by, 15, 0, Math.PI * 2);
  c.fill();
  // Ring: what is left of the warning time.
  c.strokeStyle = `rgba(255, 255, 255, ${(0.9 * blink).toFixed(3)})`;
  c.lineWidth = 2.5;
  c.beginPath();
  c.arc(bx, by, 15, -Math.PI / 2, -Math.PI / 2 + (1 - warn) * Math.PI * 2);
  c.stroke();
  // Snowflake: six arms, shorter and shorter as it melts.
  const arm = 9 * (1 - 0.55 * warn);
  c.strokeStyle = `rgba(160, 244, 255, ${(0.4 + 0.6 * blink).toFixed(3)})`;
  c.lineWidth = 2;
  c.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + Math.PI / 6;
    const ex = bx + Math.cos(a) * arm;
    const ey = by + Math.sin(a) * arm;
    c.moveTo(bx, by);
    c.lineTo(ex, ey);
    // Little side twigs near the tip.
    const tx = bx + Math.cos(a) * arm * 0.6;
    const ty = by + Math.sin(a) * arm * 0.6;
    c.moveTo(tx, ty);
    c.lineTo(tx + Math.cos(a + 0.9) * arm * 0.35, ty + Math.sin(a + 0.9) * arm * 0.35);
    c.moveTo(tx, ty);
    c.lineTo(tx + Math.cos(a - 0.9) * arm * 0.35, ty + Math.sin(a - 0.9) * arm * 0.35);
  }
  c.stroke();
  // A melt drop falling from the flake.
  const drop = (1 - (left % 0.5) / 0.5) * 10;
  c.fillStyle = `rgba(125, 211, 252, ${(0.8 * (1 - drop / 12)).toFixed(3)})`;
  c.beginPath();
  c.arc(bx, by - up * (arm + 2 + drop), 2, 0, Math.PI * 2);
  c.fill();
  c.restore();
}
