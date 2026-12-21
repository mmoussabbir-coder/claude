// Cryo Freeze [E]: pressing E freezes what lies within FREEZE_RADIUS of the player at that moment.
// The circle flashes on screen right after the cast, then goes. In the last FREEZE_WARN_TIME seconds
// the frozen tiles blink and crack, and a melting snowflake over the player's head counts down, so the
// player sees that the ice is about to give way.

import { FREEZE_DURATION, FREEZE_RADIUS, FREEZE_WARN_TIME } from '../types';

/** 0 while the freeze is steady, rising to 1 at the moment it ends. */
export function freezeThawWarning(left: number): number {
  return left > 0 && left < FREEZE_WARN_TIME ? 1 - left / FREEZE_WARN_TIME : 0;
}

/** Blink factor of the thaw warning: 1 when steady, pulsing faster as the end nears. */
export function freezeThawBlink(left: number): number {
  const warn = freezeThawWarning(left);
  if (warn <= 0) return 1;
  // The phase runs on the time left, so the pulse speeds up (about 3 Hz to 9 Hz) and every
  // tile with the same time left blinks together with the snowflake.
  const elapsed = FREEZE_WARN_TIME - left;
  const phase = elapsed * (16 + 14 * elapsed);
  return 0.2 + 0.8 * (0.5 + 0.5 * Math.cos(phase));
}

/** How long the circle stays on screen after the cast, fading out. */
const CAST_FLASH_TIME = 0.7;

/**
 * The circle that was frozen, shown only right after the cast so the player sees what the freeze reached,
 * then faded away (it would hide the level if it stayed).
 */
export function drawFreezeField(c: CanvasRenderingContext2D, x: number, y: number, left: number, timeSec: number): void {
  const age = FREEZE_DURATION - left;
  if (left <= 0 || age >= CAST_FLASH_TIME) return;
  const fade = 1 - age / CAST_FLASH_TIME;
  const a = fade * fade;
  const R = FREEZE_RADIUS;

  c.save();
  // Frosted air inside the circle: clear around the player, colder towards the edge.
  const g = c.createRadialGradient(x, y, R * 0.45, x, y, R);
  g.addColorStop(0, 'rgba(127, 240, 255, 0)');
  g.addColorStop(0.8, `rgba(127, 240, 255, ${(0.1 * a).toFixed(3)})`);
  g.addColorStop(1, `rgba(190, 248, 255, ${(0.24 * a).toFixed(3)})`);
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, R, 0, Math.PI * 2);
  c.fill();

  c.strokeStyle = `rgba(190, 248, 255, ${(0.9 * a).toFixed(3)})`;
  c.lineWidth = 3;
  c.beginPath();
  c.arc(x, y, R, 0, Math.PI * 2);
  c.stroke();

  // Ice crystals on the ring.
  const crystals = 10;
  c.fillStyle = `rgba(224, 250, 255, ${(0.9 * a).toFixed(3)})`;
  for (let i = 0; i < crystals; i++) {
    const ang = timeSec * 0.35 + (i * Math.PI * 2) / crystals;
    const cx = x + Math.cos(ang) * R;
    const cy = y + Math.sin(ang) * R;
    c.beginPath();
    c.moveTo(cx, cy - 7);
    c.lineTo(cx + 5, cy);
    c.lineTo(cx, cy + 7);
    c.lineTo(cx - 5, cy);
    c.closePath();
    c.fill();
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
