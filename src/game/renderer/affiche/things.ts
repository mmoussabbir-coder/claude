// Tiles and objects, as printed things. One rule reads them all, in any chapter's colours:
//   square holds (key ink), round helps (blue), pointed kills (red and white teeth).
// These functions take the place of the GravityRenderer methods of the same name (see index.ts).

import { drawLetter } from '../letters';
import type { GrappleNodeEntity, GameSimulation, PlayerState } from '../../simulation';
import type { GrappleState } from '../../simulation/grapple';
import type { AnchorLook } from '../grapple';
import { TileType, type Rotation, type StoryProp, type ZoneTheme } from '../../types';
import { t as tr } from '../../i18n';
import { drawNova, STAND } from './nova';
import { BLACK, BLUE, RED, WHITE, clamp01, inks, noticeFont, typeFont, T, type Ctx } from './ink';

const TAU = Math.PI * 2;

const hash = (a: number, b: number): number => {
  let h = Math.imul(a + 11, 374761393) + Math.imul(b + 7, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

function disc(c: Ctx, x: number, y: number, r: number, color: string): void {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
}

/* ---------------------------------------------------------------- what kills */

const TEETH = 2;
/** Teeth: folded paper, white on one side and red on the other, on a red strip. The only points in the game. */
export function drawSpikeTile(c: Ctx, x: number, y: number, rot: Rotation, _theme?: ZoneTheme, _time = 0): void {
  c.save();
  c.translate(x + T / 2, y + T / 2);
  c.rotate((rot * Math.PI) / 2);
  c.translate(-T / 2, -T / 2);
  const w = T / TEETH;
  const col = Math.round(x / T);
  const row = Math.round(y / T);
  const tops: number[] = [];
  for (let i = 0; i < TEETH; i++) tops.push(24 + Math.round(hash(col * TEETH + i, row) * 6));
  const base = T - 8;
  c.fillStyle = BLACK;
  c.beginPath();
  for (let i = 0; i < TEETH; i++) {
    c.moveTo(i * w - 1, base);
    c.lineTo(i * w + w / 2, tops[i] - 6);
    c.lineTo(i * w + w + 1, base);
  }
  c.fill();
  c.fillStyle = RED;
  c.fillRect(0, base, T, 8);
  c.beginPath();
  for (let i = 0; i < TEETH; i++) {
    c.moveTo(i * w + 1.5, base + 1);
    c.lineTo(i * w + w / 2, tops[i]);
    c.lineTo(i * w + w - 1.5, base + 1);
  }
  c.fill();
  c.fillStyle = WHITE;
  c.beginPath();
  for (let i = 0; i < TEETH; i++) {
    c.moveTo(i * w + 1.5, base + 1);
    c.lineTo(i * w + w / 2, tops[i]);
    c.lineTo(i * w + w / 2 - 1.5, base + 1);
  }
  c.fill();
  c.restore();
}

/* ---------------------------------------------------------------- what holds */

/** Walls that a dash breaks: key ink torn in four, the paper showing through the tear. */
export function drawCrackedWallTile(c: Ctx, x: number, y: number, col: number, row: number, tiles: number[][]): void {
  const k = inks();
  const same = (dc: number, dr: number) => tiles[row + dr]?.[col + dc] === TileType.CRACK;
  c.save();
  c.translate(x, y);
  c.fillStyle = k.w;
  c.fillRect(0, 0, T, T);
  const mx = 24 + hash(col, row) * 16;
  const my = 24 + hash(row, col) * 16;
  const l = 18 + hash(col, row + 3) * 28;
  const r = 18 + hash(col + 1, row + 3) * 28;
  const t = 18 + hash(col, row + 9) * 28;
  const b = 18 + hash(col, row + 10) * 28;
  const g = 3.4;
  c.fillStyle = k.key;
  const piece = (pts: number[], dx: number, dy: number) => {
    c.beginPath();
    for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i] + dx, pts[i + 1] + dy);
    c.closePath();
    c.fill();
  };
  const e = 5;
  const L = same(-1, 0) ? 0 : e;
  const R = same(1, 0) ? T : T - e;
  const U = same(0, -1) ? 0 : e;
  const D = same(0, 1) ? T : T - e;
  piece([L, U, t, U, mx - 7, my * 0.55, mx, my, l * 0.6, l - 5, L, l], -g / 2 + g / 2, 0);
  piece([t + g, U, R, U, R, r - g, mx + 16, my + 3, mx + g + 1, my - g, mx - 3, my * 0.55], 0, 0);
  piece([L, l + g, l * 0.6, l + g - 4, mx - 1, my + g + 1, mx + 6, my + 14, b, D, L, D], 0, 0);
  piece([mx + g + 2, my + g + 1, mx + 16, my + 3 + g, R, r + g, R, D, b + g, D, mx + 10, my + 14], 0, 0);
  // Edge of the block: solid, but cut like a coupon.
  c.strokeStyle = k.key;
  c.lineWidth = 4;
  c.setLineDash([9, 6]);
  c.beginPath();
  if (!same(0, -1)) { c.moveTo(0, 2); c.lineTo(T, 2); }
  if (!same(0, 1)) { c.moveTo(0, T - 2); c.lineTo(T, T - 2); }
  if (!same(-1, 0)) { c.moveTo(2, 0); c.lineTo(2, T); }
  if (!same(1, 0)) { c.moveTo(T - 2, 0); c.lineTo(T - 2, T); }
  c.stroke();
  c.restore();
}

/** A footbridge that gives way: a perforated strip, the kind you tear off. */
export function drawFallTile(c: Ctx, x: number, y: number, alpha = 1, shaking = false, ghostOnly = false, time = 0, col = 0): void {
  const k = inks();
  c.save();
  c.translate(x, y);
  if (ghostOnly) {
    c.strokeStyle = k.key;
    c.lineWidth = 2.5;
    c.setLineDash([3, 7]);
    c.strokeRect(2, 1.5, T - 4, 15);
    c.restore();
    return;
  }
  if (shaking) c.translate(Math.sin(time * 46 + col) * 1.8, Math.abs(Math.cos(time * 39 + col)) * 2);
  else if (alpha < 0.99) {
    const drop = 1 - alpha;
    c.translate(T / 2, 0);
    c.rotate((col % 2 ? -1 : 1) * drop * 0.9);
    c.translate(-T / 2, 0);
    c.scale(1, Math.max(0.05, alpha));
  }
  c.fillStyle = k.key;
  c.fillRect(0, 0, T, 18);
  c.fillStyle = shaking ? WHITE : k.stock;
  c.beginPath();
  for (let i = 0; i < 4; i++) {
    c.moveTo(8 + i * 16 + 4, 9.5);
    c.arc(8 + i * 16, 9.5, 4, 0, TAU);
  }
  c.fill();
  // Where this section tears from the next one.
  c.fillStyle = k.stock;
  for (let i = 0; i < 3; i++) c.fillRect(T - 1.4, 1 + i * 6, 2.8, 3);
  c.restore();
}

/** Blocks that beat: printed, then only their outline. The ink climbs back up just before the change. */
export function drawBeatBlockTile(c: Ctx, x: number, y: number, isA: boolean, solid: boolean, _ghost: boolean, _time: number, beatTimer: number, beatPeriod: number): void {
  const k = inks();
  const left = Math.max(0, beatPeriod - beatTimer);
  const warn = left < 0.42 ? 1 - left / 0.42 : 0;
  const digit = (color: string) => {
    c.fillStyle = color;
    c.font = typeFont(46, 0);
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.fillText(isA ? '1' : '2', T / 2 + (isA ? -2 : 0), T / 2 + 17);
  };
  c.save();
  c.translate(x, y);
  if (solid) {
    c.fillStyle = k.key;
    c.fillRect(0, 0, T, T);
    // About to go: it empties from the top.
    if (warn > 0) {
      c.fillStyle = k.deep;
      c.fillRect(6, 6, T - 12, (T - 12) * warn);
    }
    digit(isA ? k.w : k.a);
  } else {
    if (warn > 0) {
      c.fillStyle = k.ab;
      c.fillRect(0, T * (1 - warn), T, T * warn);
    }
    c.strokeStyle = k.key;
    c.lineWidth = 3;
    c.setLineDash([11, 9]);
    c.strokeRect(3, 3, T - 6, T - 6);
    c.setLineDash([]);
    c.font = typeFont(46, 0);
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.lineWidth = 2.5;
    c.lineJoin = 'round';
    c.strokeText(isA ? '1' : '2', T / 2 + (isA ? -2 : 0), T / 2 + 17);
  }
  c.restore();
}

/** Fan in the wall: the plate, its cut out blades, and the lip on the side it blows to. */
export function drawWindTurbineTile(c: Ctx, x: number, y: number, rot: Rotation, time: number, frozen: boolean): void {
  const k = inks();
  c.save();
  c.translate(x + T / 2, y + T / 2);
  c.rotate((rot * Math.PI) / 2);
  c.fillStyle = k.key;
  c.fillRect(-T / 2, -T / 2, T, T);
  disc(c, 0, 2, 25, k.stock);
  c.save();
  c.translate(0, 2);
  c.rotate(frozen ? 0.4 : time * 9);
  c.fillStyle = k.key;
  c.beginPath();
  for (let b = 0; b < 4; b++) {
    const a = (b * Math.PI) / 2;
    c.moveTo(0, 0);
    c.arc(0, 0, 24.5, a, a + 0.8);
  }
  c.fill();
  disc(c, 0, 0, 7, k.w);
  c.restore();
  c.fillStyle = k.w;
  for (let i = 0; i < 4; i++) c.fillRect(-26 + i * 14, -T / 2, 10, 5);
  c.restore();
}

/** Moving air: long thin strips sliding away from the fan, over exactly the cells it reaches. */
export function windStrips(c: Ctx, col: number, row: number, rot: number, len: number, time: number): void {
  if (!len) return;
  const k = inks();
  const [dx, dy] = ([[0, -1], [1, 0], [0, 1], [-1, 0]] as const)[rot & 3];
  c.save();
  c.translate((col + 0.5) * T, (row + 0.5) * T);
  c.rotate(Math.atan2(dy, dx));
  c.beginPath();
  c.rect(T / 2, -T / 2, len * T, T);
  c.clip();
  const gap = 300;
  c.fillStyle = k.key;
  for (let lane = 0; lane < 2; lane++) {
    const l = 96 + hash(col + lane * 5, row) * 90;
    const off = ((time * 420 + hash(col * 7 + lane, row * 3) * gap) % gap) - gap;
    for (let u = off; u < len * T + gap; u += gap) c.fillRect(T / 2 + u, -17 + lane * 32, l, 4.5);
  }
  c.restore();
}

/* ---------------------------------------------------------------- what helps */

/** Blue disc on its white trap. */
function token(c: Ctx, r: number): void {
  // White in the middle: only Nova's head is a solid blue disc.
  disc(c, 0, 0, r + 4, WHITE);
  disc(c, 0, 0, r, BLUE);
  disc(c, 0, 0, r - 4, WHITE);
}

function spentToken(c: Ctx, r: number, prog: number): void {
  c.strokeStyle = inks().key;
  c.lineWidth = 2.5;
  c.setLineDash([4, 6]);
  c.beginPath();
  c.arc(0, 0, r, 0, TAU);
  c.stroke();
  c.setLineDash([]);
  c.strokeStyle = BLUE;
  c.lineWidth = 6;
  c.beginPath();
  c.arc(0, 0, r - 5, -Math.PI / 2, -Math.PI / 2 + TAU * clamp01(prog));
  c.stroke();
}

export function drawDashCrystalVisual(c: Ctx, cx: number, cy: number, active: boolean, prog: number, time: number, kind: 'dash' | 'gravity' = 'dash'): void {
  if (kind === 'gravity') {
    drawGravityCrystalVisual(c, cx, cy, active, prog, time);
    return;
  }
  c.save();
  c.translate(cx, cy + (active ? Math.sin(time * 3.4 + cx * 0.03) * 4 : 0));
  if (active) {
    token(c, 21);
    // Three strokes catching up on one another: the dash.
    c.fillStyle = BLUE;
    c.fillRect(-13, -10, 13, 5.5);
    c.fillRect(-11, -2.75, 26, 5.5);
    c.fillRect(-13, 4.5, 13, 5.5);
  } else spentToken(c, 19, prog);
  c.restore();
}

/** Half blue, half white, turned over twice a second or so: one reversal of gravity. */
export function drawGravityCrystalVisual(c: Ctx, cx: number, cy: number, active: boolean, prog: number, time: number): void {
  c.save();
  c.translate(cx, cy + (active ? Math.sin(time * 3.2 + cx * 0.03) * 4 : 0));
  if (active) {
    token(c, 21);
    const u = (time * 0.5) % 1;
    const turn = u < 0.14 ? (u / 0.14) * Math.PI : 0;
    c.rotate(turn);
    c.fillStyle = BLUE;
    c.beginPath();
    c.arc(0, 0, 17.5, 0, Math.PI);
    c.fill();
  } else spentToken(c, 19, prog);
  c.restore();
}

/** Her held reversal: a second, small washer riding on her shoulder; it jumps when a flip is refused. */
export function drawGravChargeCue(c: Ctx, sim: GameSimulation, x: number, y: number, vFlip: number, player: PlayerState = sim.player): void {
  const shake = player.flipDeniedTimer > 0 ? Math.sin(sim.worldTime * 70) * 5 * (player.flipDeniedTimer / 0.35) : 0;
  if (player.gravCharge <= 0 && !shake) return;
  c.save();
  c.translate(x - player.facing * 25 + shake, y - 26 * vFlip + Math.sin(sim.worldTime * 4) * 2);
  if (player.gravCharge > 0) {
    disc(c, 0, 0, 9.5, WHITE);
    disc(c, 0, 0, 7.5, BLUE);
    c.fillStyle = WHITE;
    c.beginPath();
    c.arc(0, 0, 5, 0, Math.PI);
    c.fill();
  } else {
    c.strokeStyle = BLACK;
    c.lineWidth = 2.5;
    c.beginPath();
    c.arc(0, 0, 8, 0, TAU);
    c.moveTo(-5.5, 5.5);
    c.lineTo(5.5, -5.5);
    c.stroke();
  }
  c.restore();
}

/** Proof stamp. Once she has passed it, the sheet is good to print: copies are pulled from here. */
export function drawCheckpointVisual(c: Ctx, cx: number, floorY: number, isAct: boolean, time: number, _theme?: ZoneTheme, deploy?: number): void {
  const k = inks();
  const on = clamp01(deploy ?? (isAct ? 1 : 0));
  const y = floorY - 72;
  c.save();
  c.fillStyle = k.key;
  c.fillRect(cx - 24, floorY - 7, 48, 7);
  c.fillRect(cx - 4, floorY - 52, 8, 46);
  c.translate(cx, y);
  // Pressed down when it takes.
  const press = on > 0 && on < 1 ? Math.sin(on * Math.PI) * 9 : 0;
  c.translate(0, press);
  c.rotate(-0.2);
  disc(c, 0, 0, 29, WHITE);
  if (on > 0.02) disc(c, 0, 0, 25 * on, BLUE);
  c.strokeStyle = on > 0.5 ? BLUE : k.key;
  c.lineWidth = 4;
  c.beginPath();
  c.arc(0, 0, 24, 0, TAU);
  c.stroke();
  c.fillStyle = on > 0.5 ? WHITE : k.key;
  c.font = typeFont(15.5, 0);
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.fillText('BON', 0, 2.5);
  c.font = noticeFont(8.5);
  c.fillText(isAct ? `${Math.floor(time) % 2 ? '— À TIRER —' : 'À TIRER'}` : 'À TIRER', 0, 13);
  c.restore();
}

/** What is left of other units: a small washer, spinning like a coin. The key keeps its shape. */
export function drawShardOrKeyVisual(c: Ctx, cx: number, cy: number, kind: 'shard' | 'mega_shard' | 'key', time: number, phase: number): void {
  if (kind === 'mega_shard') return drawLetter(c, cx, cy, time);
  c.save();
  c.translate(cx, cy);
  if (kind === 'key') {
    const p = new Path2D();
    p.arc(-9, 0, 9, 0, TAU);
    p.rect(-1, -3, 20, 6);
    p.rect(9, 2, 4, 7);
    p.rect(15, 2, 4, 7);
    c.strokeStyle = WHITE;
    c.lineWidth = 6;
    c.stroke(p);
    c.fillStyle = BLUE;
    c.fill(p);
    disc(c, -9, 0, 3.6, WHITE);
  } else {
    const r = 14;
    const turn = Math.cos(time * 2.2 + phase);
    const sx = Math.max(0.22, Math.abs(turn));
    c.scale(sx, 1);
    disc(c, 0, 0, r + 4, WHITE);
    c.fillStyle = BLUE;
    c.beginPath();
    c.arc(0, 0, r, 0, TAU);
    c.arc(0, 0, r * 0.42, 0, TAU, true);
    c.fill();
  }
  c.restore();
}

/* --------------------------------------------------------------- rope and hooks */

export function drawAnchorRail(c: Ctx, x: number, y: number, amp: number, _swing: boolean): void {
  if (amp <= 0) return;
  const k = inks();
  c.fillStyle = k.key;
  c.fillRect(x - amp - 24, y - 5, amp * 2 + 48, 10);
  for (const side of [-1, 1]) c.fillRect(x + side * (amp + 22) - 5, y - 15, 10, 30);
  c.fillStyle = k.stock;
  for (let u = -amp; u <= amp; u += 32) c.fillRect(x + u - 3, y - 2, 6, 4);
}

export function drawAnchorCable(c: Ctx, x: number, y: number, top: number): void {
  if (y - top < 40) return;
  c.fillStyle = inks().key;
  c.fillRect(x - 2.5, top, 5, y - top - 20);
  c.fillRect(x - 13, top, 26, 8);
}

/** A mooring ring (it pulls), or a ring with its weight (it swings). */
export function drawAnchor(c: Ctx, x: number, y: number, swing: boolean, look: AnchorLook, time: number, _onRail = false): void {
  const k = inks();
  const spent = look === 'spent';
  c.save();
  c.translate(x, y);
  if (spent) {
    c.strokeStyle = k.key;
    c.lineWidth = 3;
    c.setLineDash([5, 7]);
    c.beginPath();
    c.arc(0, 0, 21, 0, TAU);
    c.stroke();
    c.restore();
    return;
  }
  if (swing) {
    c.save();
    c.rotate(look === 'held' ? 0 : Math.sin(time * 2.2 + x) * 0.32);
    c.fillStyle = WHITE;
    c.fillRect(-7, 18, 14, 22);
    disc(c, 0, 42, 13, WHITE);
    c.fillStyle = BLUE;
    c.fillRect(-3, 18, 6, 18);
    disc(c, 0, 42, 9, BLUE);
    c.restore();
  } else {
    // The pull: a square shank above the ring.
    c.fillStyle = WHITE;
    c.fillRect(-12, -36, 24, 18);
    c.fillStyle = BLUE;
    c.fillRect(-8, -32, 16, 16);
  }
  disc(c, 0, 0, 26, WHITE);
  c.fillStyle = BLUE;
  c.beginPath();
  c.arc(0, 0, 22, 0, TAU);
  c.arc(0, 0, look === 'held' ? 6 : 10.5, 0, TAU, true);
  c.fill();
  if (look === 'aimed') {
    const r = 35 + Math.sin(time * 9) * 2.5;
    c.strokeStyle = BLACK;
    c.lineWidth = 5;
    c.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      c.moveTo(Math.cos(a - 0.36) * r, Math.sin(a - 0.36) * r);
      c.arc(0, 0, r, a - 0.36, a + 0.36);
    }
    c.stroke();
  }
  c.restore();
}

/** Laid rope: white, with the twist drawn across it. */
export function ropeLine(c: Ctx, pts: Array<[number, number]>, width: number, light: string, dark: string): void {
  c.save();
  c.lineCap = 'butt';
  c.lineJoin = 'round';
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.strokeStyle = dark;
  c.lineWidth = width + 4;
  c.stroke();
  c.strokeStyle = light;
  c.lineWidth = width;
  c.stroke();
  c.strokeStyle = dark;
  c.lineWidth = width * 0.24;
  c.beginPath();
  let left = 0;
  const step = width * 1.25;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const d = Math.hypot(bx - ax, by - ay) || 1;
    const ux = (bx - ax) / d;
    const uy = (by - ay) / d;
    for (let s = left; s < d; s += step) {
      const x = ax + ux * s;
      const y = ay + uy * s;
      c.moveTo(x - uy * width * 0.5 - ux * width * 0.35, y + ux * width * 0.5 - uy * width * 0.35);
      c.lineTo(x + uy * width * 0.5 + ux * width * 0.35, y - ux * width * 0.5 + uy * width * 0.35);
      left = s + step - d;
    }
  }
  c.stroke();
  c.restore();
}

export function drawRope(c: Ctx, p: PlayerState, g: GrappleState): void {
  const d = Math.hypot(g.x - p.x, g.y - p.y) || 1;
  const hx = p.x + ((g.x - p.x) / d) * 26;
  const hy = p.y + ((g.y - p.y) / d) * 26;
  ropeLine(c, [[hx, hy], [g.x, g.y]], 8, WHITE, BLACK);
  if (g.swing) {
    const dir = Math.sign(g.swing.speed) || 1;
    const speed = Math.abs(g.swing.speed);
    if (speed > 90) {
      const ux = (-(p.y - g.y) / d) * dir;
      const uy = ((p.x - g.x) / d) * dir;
      const len = 14 + speed * 0.06;
      c.save();
      c.translate(p.x + ux * 38, p.y + uy * 38);
      c.rotate(Math.atan2(uy, ux));
      c.fillStyle = WHITE;
      c.fillRect(-3, -7, len + 20, 14);
      c.fillStyle = BLUE;
      c.fillRect(0, -3.5, len, 7);
      disc(c, len + 6, 0, 8, BLUE);
      c.restore();
    }
  }
}

/** Dots to the ring in reach, and the key to press, on a label. */
export function drawAim(c: Ctx, p: PlayerState, gn: GrappleNodeEntity, _swing: boolean, time: number, key: string): void {
  const dx = gn.x - p.x;
  const dy = gn.y - p.y;
  const d = Math.hypot(dx, dy) || 1;
  c.save();
  c.fillStyle = BLACK;
  c.beginPath();
  for (let s = 40 + ((time * 40) % 18); s < d - 44; s += 18) {
    const x = p.x + (dx / d) * s;
    const y = p.y + (dy / d) * s;
    c.moveTo(x + 3.2, y);
    c.arc(x, y, 3.2, 0, TAU);
  }
  c.fill();
  c.font = typeFont(22, 0);
  const w = Math.max(38, c.measureText(key).width + 20);
  c.translate(gn.x, gn.y - 72);
  c.fillStyle = BLACK;
  c.fillRect(-w / 2, -17, w, 34);
  c.fillStyle = WHITE;
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.fillText(key, 0, 8.5);
  c.restore();
}

/* ------------------------------------------------------------------ the story */

/** A notice on its stand, or an earlier unit lying where she stopped. */
export function drawStoryProp(c: Ctx, sim: GameSimulation, prop: StoryProp, x: number, y: number, read: boolean): void {
  const k = inks();
  c.save();
  c.translate(x, y);
  if (prop === 'terminal') {
    c.fillStyle = k.key;
    c.fillRect(-4, -44, 8, 44);
    c.fillRect(-18, -6, 36, 6);
    c.translate(0, -62);
    c.rotate(-0.09);
    c.fillStyle = k.key;
    c.fillRect(-27, -31, 54, 62);
    c.fillStyle = WHITE;
    c.fillRect(-22, -26, 44, 52);
    c.fillStyle = k.key;
    c.fillRect(-17, -20, 22, 9);
    for (let i = 0; i < 4; i++) c.fillRect(-17, -5 + i * 7, i === 3 ? 16 : 34, 3);
    if (!read) disc(c, 14, -16, 6 + (Math.sin(sim.worldTime * 4) > 0 ? 1.5 : 0), BLUE);
  } else {
    // Pressed in one ink, on her side, the hole of her head shut.
    c.translate(-6, -13);
    c.rotate(-Math.PI / 2 + 0.06);
    drawNova(c, { ...STAND, gx: 0.2, gy: 0.9, open: read ? 0.12 : 0.5, f1x: -7, f2x: 8, f2y: 19, bend: 0.4, hby: 14, hbx: -14 }, 0, 0, 1, 1, { head: k.b, coat: k.key });
  }
  c.restore();
}

export function drawReadPrompt(c: Ctx, x: number, y: number, time: number): void {
  const label = tr('prompt.read').replace(/^[^\p{L}]+/u, '');
  c.save();
  c.font = noticeFont(17);
  const w = Math.ceil(c.measureText(label).width) + 52;
  c.translate(x, y + Math.round(Math.sin(time * 4) * 2));
  c.fillStyle = BLACK;
  c.fillRect(-w / 2, -17, w, 34);
  c.fillStyle = BLUE;
  c.fillRect(-w / 2, -17, 34, 34);
  c.fillStyle = WHITE;
  c.beginPath();
  c.moveTo(-w / 2 + 17, -10);
  c.lineTo(-w / 2 + 26, 1);
  c.lineTo(-w / 2 + 8, 1);
  c.fill();
  c.fillRect(-w / 2 + 14, 0, 6, 9);
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.fillText(label, -w / 2 + 43, 1);
  c.restore();
}
