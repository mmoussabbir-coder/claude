// Every other moving or changing tile of the campaign, printed. Same code as the rest: a square of key ink holds,
// blue and round helps, red with teeth kills. What is not there yet is only its cut line.

import { TileType, WireType, type Rotation, type ZoneTheme } from '../../types';
import { ORBIT_RADIUS, type OrbitState } from '../../simulation/orbit';
import { PORTAL_CHANNELS, readPortal } from '../../portals';
import { tracePortalSymbol } from '../portalSymbols';
import type { GravityRenderer } from '../../renderer';
import { dye } from '../dye';
import { drawWiringLayer as drawMachineWiring, teslaCircuitMask } from '../wiring';
import { BLACK, BLUE, RED, WHITE, clamp01, inks, noticeFont, T, type Ctx } from './ink';

const TAU = Math.PI * 2;

function disc(c: Ctx, x: number, y: number, r: number, fill: string): void {
  c.fillStyle = fill;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
}

function ring(c: Ctx, x: number, y: number, r: number, inner: number, fill: string): void {
  c.fillStyle = fill;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.arc(x, y, inner, 0, TAU, true);
  c.fill();
}

/** Runs `draw` in a tile's own frame, turned by quarter turns: 0,0 to T,T with "up" away from its base. */
function turned(c: Ctx, x: number, y: number, rot: number, draw: () => void): void {
  c.save();
  c.translate(x + T / 2, y + T / 2);
  c.rotate((rot * Math.PI) / 2);
  c.translate(-T / 2, -T / 2);
  draw();
  c.restore();
}

/** The cut line of something that is not printed at the moment. */
function cutLine(c: Ctx, x: number, y: number, w: number, h: number, color: string): void {
  c.save();
  c.strokeStyle = color;
  c.lineWidth = 3;
  c.setLineDash([9, 7]);
  c.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
  c.restore();
}

/* ------------------------------------------------------------------- solid parts */

/** Blocks only from one side: that side is a full line, the rest is slats. */
export function drawOneWayTile(c: Ctx, x: number, y: number, rot: Rotation): void {
  const k = inks();
  turned(c, x, y, rot, () => {
    c.fillStyle = k.key;
    c.fillRect(0, 0, T, 9);
    for (let i = 0; i < 4; i++) c.fillRect(4 + i * 16, 13, 8, 8);
  });
}

export function drawThinSolidTile(c: Ctx, x: number, y: number, _col: number, _row: number, _tiles: number[][], _rot: number[][] | undefined, rot: Rotation): void {
  turned(c, x, y, rot, () => {
    c.fillStyle = inks().key;
    c.fillRect(0, 0, T, 18);
  });
}

/** The belt: two lines and the slats between them, running the way it carries. */
export function drawConveyorTile(c: Ctx, x: number, y: number, col: number, row: number, tiles: number[][], dir: 1 | -1, time: number, speed = 1): void {
  const k = inks();
  const same = tiles[row]?.[col];
  c.fillStyle = k.key;
  c.fillRect(x, y, T, T);
  c.save();
  c.beginPath();
  c.rect(x, y + 7, T, 20);
  c.clip();
  c.fillStyle = k.w;
  const gap = 32;
  const off = (((time * 110 * speed * dir) % gap) + gap) % gap;
  for (let u = -gap; u < T + gap; u += gap) {
    const ux = x + u + off;
    c.beginPath();
    c.moveTo(ux, y + 7);
    c.lineTo(ux + 13, y + 7);
    c.lineTo(ux + 13 + dir * 11, y + 17);
    c.lineTo(ux + 13, y + 27);
    c.lineTo(ux, y + 27);
    c.lineTo(ux + dir * 11, y + 17);
    c.fill();
  }
  c.restore();
  c.fillStyle = k.key;
  if (tiles[row]?.[col - 1] !== same) c.fillRect(x, y, 7, T);
  if (tiles[row]?.[col + 1] !== same) c.fillRect(x + T - 7, y, 7, T);
}

/** The two families are printed in turn: one is solid ink, the other only its cut line. */
export function drawSwitchBlockTile(c: Ctx, x: number, y: number, isA: boolean, solid: boolean, _ghost: boolean, _time: number, _flash: number, morph = 1): void {
  const k = inks();
  const u = clamp01(morph);
  const level = solid ? u : 1 - u;
  if (level < 1) cutLine(c, x, y, T, T, k.key);
  if (level > 0) {
    c.fillStyle = k.key;
    c.fillRect(x, y + T * (1 - level), T, T * level);
  }
  // A: one square hole. B: two bars.
  c.fillStyle = solid ? k.a : k.key;
  if (isA) c.fillRect(x + 22, y + 22, 20, 20);
  else {
    c.fillRect(x + 18, y + 18, 9, 28);
    c.fillRect(x + 37, y + 18, 9, 28);
  }
}

/** What turns the page: a disc cut in two, the family now printed on its blue side. */
export function drawSwitchTriggerTile(c: Ctx, x: number, y: number, isOn: boolean, _time: number, flash: number): void {
  const cx = x + T / 2;
  const cy = y + T / 2;
  const turn = (isOn ? 0 : Math.PI) + (flash > 0 ? clamp01(flash / 0.42) * Math.PI : 0);
  disc(c, cx, cy, 28, WHITE);
  disc(c, cx, cy, 24, BLACK);
  c.save();
  c.translate(cx, cy);
  c.rotate(turn);
  c.fillStyle = BLUE;
  c.beginPath();
  c.arc(0, 0, 24, Math.PI / 2, (Math.PI * 3) / 2);
  c.fill();
  c.fillStyle = WHITE;
  c.fillRect(-16, -5, 10, 10);
  c.fillRect(6, -8, 4, 16);
  c.fillRect(13, -8, 4, 16);
  c.restore();
}

/** A pane: bare paper with a cut across. It gives once. */
export function drawCryoGlassTile(c: Ctx, x: number, y: number, state: 'solid' | 'cracking' | 'shattered', crack: number, _frozen: boolean, time: number): void {
  const k = inks();
  if (state === 'shattered') {
    cutLine(c, x + 8, y + 8, T - 16, T - 16, k.ab);
    return;
  }
  const j = state === 'cracking' ? Math.sin(time * 95) * 2.2 : 0;
  c.fillStyle = k.key;
  c.fillRect(x + j, y, T, T);
  c.fillStyle = k.w;
  c.fillRect(x + 5 + j, y + 5, T - 10, T - 10);
  c.fillStyle = k.a;
  c.beginPath();
  c.moveTo(x + 44 + j, y + 5);
  c.lineTo(x + 54 + j, y + 5);
  c.lineTo(x + 5 + j, y + 54);
  c.lineTo(x + 5 + j, y + 44);
  c.fill();
  if (crack > 0) {
    c.strokeStyle = k.key;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(x + 32, y);
    c.lineTo(x + 24, y + 22);
    c.lineTo(x + 40, y + 34);
    c.lineTo(x + 28, y + T);
    c.moveTo(x + 40, y + 34);
    c.lineTo(x + T, y + 28);
    c.stroke();
  }
}

/** A cold press: its ram is a block of ice as long as its row of notches. */
export function drawCryoPistonTile(c: Ctx, x: number, y: number, rot: Rotation, ext: number, reach: number): void {
  const k = inks();
  turned(c, x, y, rot, () => {
    c.fillStyle = k.key;
    c.fillRect(0, 0, T, T);
    c.fillStyle = ext > 0.05 ? BLUE : k.w;
    c.fillRect(7, 0, T - 14, 9);
    const n = Math.max(1, Math.round(reach));
    c.fillStyle = k.w;
    for (let i = 0; i < n; i++) c.fillRect(T / 2 + (i - (n - 1) / 2) * 12 - 4, 34, 8, 16);
  });
}

export function drawCryoPistonShaft(c: Ctx, col: number, row: number, rot: Rotation, ext: number, cells: number): void {
  const k = inks();
  const len = ext * cells * T;
  if (len <= 1) return;
  turned(c, col * T, row * T, rot, () => {
    c.fillStyle = k.key;
    c.fillRect(0, -len, T, len);
    c.fillStyle = k.w;
    c.fillRect(5, -len + 5, T - 10, len - 5);
    c.fillStyle = k.b;
    for (let v = 30; v < len; v += T) c.fillRect(5, -v, T - 10, 9);
  });
}

export function drawPlatformVisual(c: Ctx, x: number, y: number, w: number, h: number): void {
  const k = inks();
  c.fillStyle = k.key;
  c.fillRect(x - w / 2, y - h / 2, w, h);
  c.fillStyle = k.a;
  const n = Math.max(2, Math.round(w / 34));
  for (let i = 0; i < n; i++) disc(c, x - w / 2 + ((i + 0.5) * w) / n, y, Math.min(5, h * 0.24), k.a);
}

/* --------------------------------------------------------------------- what kills */

/** Teeth of an even height along the free side of a killing area. */
function teeth(c: Ctx, x: number, y: number, w: number, h: number, n: number, off: number): void {
  c.beginPath();
  const s = w / n;
  for (let i = -1; i <= n; i++) {
    const u = x + (i + off) * s;
    c.moveTo(u, y);
    c.lineTo(u + s / 2, y - h);
    c.lineTo(u + s, y);
  }
  c.fill();
}

/** Plasma: a red bath whose teeth march along its surface. Water: the second ink, calm, with paper lines. */
export function drawLiquidTile(c: Ctx, x: number, y: number, tiles: number[][], col: number, row: number, isPlasma: boolean, frozen: boolean, time: number): void {
  const k = inks();
  const kind = isPlasma ? TileType.PLASMA : TileType.WATER;
  const top = tiles[row - 1]?.[col] !== kind;
  if (isPlasma) {
    const y0 = top ? y + 20 : y;
    c.save();
    c.beginPath();
    c.rect(x, y, T, T);
    c.clip();
    c.fillStyle = RED;
    c.fillRect(x, y0, T, y + T - y0);
    if (top) {
      const off = (time * 0.8) % 1;
      teeth(c, x, y0 + 0.5, T, 17, 2, off);
      c.fillStyle = WHITE;
      teeth(c, x, y0 + 13, T, 13, 2, off);
      c.fillRect(x, y0 + 12.5, T, 4);
    }
    c.restore();
    return;
  }
  if (frozen) {
    c.fillStyle = k.key;
    c.fillRect(x, y, T, T);
    c.fillStyle = k.w;
    c.fillRect(x, y + 5, T, T - 5);
    return;
  }
  c.fillStyle = k.b;
  c.fillRect(x, y + (top ? 6 : 0), T, T - (top ? 6 : 0));
  // An outline in key ink: a basin of water must not read as part of the lettering.
  c.fillStyle = k.key;
  if (top) c.fillRect(x, y + 6, T, 5);
  if (tiles[row]?.[col - 1] !== kind) c.fillRect(x, y + 6, 4, T - 6);
  if (tiles[row]?.[col + 1] !== kind) c.fillRect(x + T - 4, y + 6, 4, T - 6);
  if (tiles[row + 1]?.[col] !== kind) c.fillRect(x, y + T - 4, T, 4);
  c.fillStyle = k.w;
  const off = (((time * 16 + row * 23) % T) + T) % T;
  c.save();
  c.beginPath();
  c.rect(x, y, T, T);
  c.clip();
  c.fillRect(x - T + off, y + 34, 30, 4);
  c.fillRect(x + off, y + 34, 30, 4);
  c.restore();
}

/** The beam: a red blade toothed on both sides. Off, its cut line. Frozen, a white rail she can ride. */
export function drawLaserGateTile(c: Ctx, x: number, y: number, _col: number, _row: number, _tiles: number[][], rot: Rotation, active: boolean, _theme: ZoneTheme, time = 0, level = active ? 1 : 0, frozen = false): void {
  const k = inks();
  const u = clamp01(level);
  turned(c, x, y, rot % 2, () => {
    if (frozen && u > 0.02) {
      c.fillStyle = k.key;
      c.fillRect(19, 0, 26, T);
      c.fillStyle = WHITE;
      c.fillRect(24, 0, 16, T);
      return;
    }
    if (u <= 0.02) {
      c.fillStyle = RED;
      for (let v = 0; v < T; v += 16) c.fillRect(30, v + 4, 4, 8);
      return;
    }
    c.save();
    c.beginPath();
    c.rect(0, 0, T, T);
    c.clip();
    c.fillStyle = RED;
    c.fillRect(32 - 6 * u, 0, 12 * u, T);
    const off = (time * 60) % 16;
    c.beginPath();
    for (let v = -16 + off; v < T + 16; v += 16) {
      c.moveTo(32 + 5 * u, v);
      c.lineTo(32 + 16 * u, v + 8);
      c.lineTo(32 + 5 * u, v + 16);
      c.moveTo(32 - 5 * u, v);
      c.lineTo(32 - 16 * u, v + 8);
      c.lineTo(32 - 5 * u, v + 16);
    }
    c.fill();
    c.fillStyle = WHITE;
    c.fillRect(32 - 2.5 * u, 0, 5 * u, T);
    c.restore();
  });
}

/** A greased wall: solid, but nothing to hold. Long bare stripes run down its sides. */
export function drawElectroWallTile(c: Ctx, x: number, y: number, col: number, row: number, tiles: TileType[][]): void {
  const k = inks();
  c.fillStyle = k.key;
  c.fillRect(x, y, T, T);
  const same = (cc: number, rr: number) => tiles[rr]?.[cc] === TileType.ELECTRO_WALL || tiles[rr]?.[cc] === TileType.SOLID;
  c.fillStyle = k.w;
  if (!same(col - 1, row)) {
    c.fillRect(x + 4, y, 7, T);
    c.fillRect(x + 16, y, 3, T);
  }
  if (!same(col + 1, row)) {
    c.fillRect(x + T - 11, y, 7, T);
    c.fillRect(x + T - 19, y, 3, T);
  }
}

/** A press gun: a square housing and a barrel. Loaded, it shows its red. */
export function drawTurret(c: Ctx, x: number, y: number, aim: number, loading: boolean, charge: number, recoil: number): void {
  const k = inks();
  c.save();
  c.translate(x, y);
  c.save();
  c.rotate(aim);
  c.fillStyle = WHITE;
  c.fillRect(-4 - recoil * 6, -12, 42, 24);
  c.fillStyle = RED;
  c.fillRect(-recoil * 6, -8, 34, 16);
  c.fillStyle = BLACK;
  c.fillRect(26 - recoil * 6, -8, 8, 16);
  c.restore();
  disc(c, 0, 0, 25, WHITE);
  disc(c, 0, 0, 21, k.key);
  c.fillStyle = RED;
  teeth(c, -12, 7, 24, 12 + (loading ? 4 * clamp01(charge) : 0), 2, 0);
  c.restore();
}

export function drawBullet(c: Ctx, x: number, y: number, vx: number, vy: number, r: number): void {
  c.save();
  c.translate(x, y);
  c.rotate(Math.atan2(vy, vx));
  const part = (s: number, fill: string) => {
    c.fillStyle = fill;
    c.beginPath();
    c.moveTo(r * 1.5 + s, 0);
    c.lineTo(-r * 0.7 - s, -r - s * 0.9);
    c.lineTo(-r * 0.2 - s, 0);
    c.lineTo(-r * 0.7 - s, r + s * 0.9);
    c.fill();
  };
  part(4, WHITE);
  part(0, RED);
  c.restore();
}

/* --------------------------------------------------------------------- what helps */

/** A spring: a blue dome on a coil; it stands up when she is thrown. */
export function drawBouncePadTile(c: Ctx, x: number, y: number, rot: Rotation, _time: number, anim: number): void {
  const k = inks();
  const u = anim > 0 ? clamp01(anim / 0.36) : 0;
  const up = u > 0.72 ? -4 * ((1 - u) / 0.28) : Math.sin(u * Math.PI) * 16;
  turned(c, x, y, rot, () => {
    c.fillStyle = k.key;
    c.fillRect(8, T - 6, T - 16, 6);
    c.fillRect(20, T - 16 - up, 24, 5);
    c.fillRect(20, T - 11 - up / 2, 24, 4);
    const dome = (g: number, fill: string) => {
      c.fillStyle = fill;
      c.beginPath();
      c.ellipse(T / 2, T - 15 - up, 25 + g, 15 + g, 0, Math.PI, TAU);
      c.rect(T / 2 - 25 - g, T - 15.5 - up, 50 + g * 2, 4 + g);
      c.fill();
    };
    dome(4, WHITE);
    dome(0, BLUE);
  });
}

/** A round cushion that throws her along its cut. */
export function drawTurboBumperTile(c: Ctx, x: number, y: number, rot: Rotation, _time: number, flash: number): void {
  c.save();
  c.translate(x + T / 2, y + T / 2);
  c.rotate([-0.25, 0.25, 0.75, -0.75][rot & 3] * Math.PI);
  const s = 1 + flash * 0.25;
  c.scale(s, s);
  disc(c, 0, 0, 28, WHITE);
  disc(c, 0, 0, 24, BLUE);
  c.fillStyle = WHITE;
  c.fillRect(-16, -5, 18, 10);
  c.beginPath();
  c.moveTo(1, -14);
  c.lineTo(18, 0);
  c.lineTo(1, 14);
  c.fill();
  c.restore();
}

/** Remembers a dash and gives it back: a spool, turning while it unwinds. */
export function drawKineticMemTile(c: Ctx, x: number, y: number, time: number, wave: { vx: number; vy: number; timer: number; maxTimer: number } | null): void {
  c.save();
  c.translate(x + T / 2, y + T / 2);
  disc(c, 0, 0, 29, WHITE);
  disc(c, 0, 0, 25, wave ? BLUE : BLACK);
  c.rotate(wave ? time * 9 : 0);
  c.fillStyle = WHITE;
  for (let i = 0; i < 3; i++) {
    c.rotate(TAU / 3);
    c.beginPath();
    c.arc(0, -14, 5.5, 0, TAU);
    c.fill();
  }
  disc(c, 0, 0, 4, WHITE);
  c.restore();
}

/** The dream: a hole through the sheet, onto a sheet nobody printed. Rows of small washers drift behind the cut. */
export function drawDreamBlockTile(c: Ctx, x: number, y: number, time: number, edges = 15, well: { x: number; y: number; strength: number } | null = null): void {
  c.save();
  c.beginPath();
  c.rect(x, y, T, T);
  c.clip();
  c.fillStyle = BLUE;
  c.fillRect(x, y, T, T);
  c.fillStyle = WHITE;
  c.beginPath();
  const s = 32;
  const drift = (time * 9) % s;
  for (let j = -1; j < 3; j++) {
    for (let i = -1; i < 4; i++) {
      const u = Math.floor(x / s) * s + i * s + drift + (((Math.floor(y / s) + j) % 2) * s) / 2;
      const v = Math.floor(y / s) * s + j * s + 16;
      // They grow where she is.
      const d = well ? Math.hypot(u - well.x, v - well.y) : 999;
      const r = 3.2 + 7 * (well?.strength ?? 0) * clamp01(1 - d / 190);
      c.moveTo(u + r, v);
      c.arc(u, v, r, 0, TAU);
    }
  }
  c.fill();
  const e = 6;
  if (edges & 1) c.fillRect(x, y, T, e);
  if (edges & 2) c.fillRect(x + T - e, y, e, T);
  if (edges & 4) c.fillRect(x, y + T - e, T, e);
  if (edges & 8) c.fillRect(x, y, e, T);
  c.restore();
}

/** A star is a point of light: the only halftone that moves. Its ring is where it will hold her. */
export function drawStarTile(c: Ctx, x: number, y: number, time: number, dying: boolean, lit: number, held: OrbitState | null): void {
  const k = inks();
  const on = lit >= 1;
  const left = held ? clamp01(1 - held.time / held.hold) : 1;
  c.save();
  c.translate(x + T / 2, y + T / 2);
  c.save();
  c.rotate(held ? held.spin * time * 2.4 : time * 0.2);
  const n = dying ? 18 : 30;
  c.fillStyle = held ? BLUE : k.w;
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const r = !on ? 2 : held && i / n > left ? 2.5 : 5.5;
    c.moveTo(Math.cos(a) * ORBIT_RADIUS + r, Math.sin(a) * ORBIT_RADIUS);
    c.arc(Math.cos(a) * ORBIT_RADIUS, Math.sin(a) * ORBIT_RADIUS, r, 0, TAU);
  }
  c.fill();
  c.restore();
  if (on) {
    // Two rings of dots round a disc: light, printed.
    c.fillStyle = k.w;
    for (const [m, rad, r] of [[14, 33, 4.4], [20, 46, 2.6]]) {
      c.beginPath();
      for (let i = 0; i < m; i++) {
        const a = (i / m) * TAU + (m === 14 ? 1 : -1) * time * 0.3;
        c.moveTo(Math.cos(a) * rad * (0.7 + 0.3 * left) + r, Math.sin(a) * rad * (0.7 + 0.3 * left));
        c.arc(Math.cos(a) * rad * (0.7 + 0.3 * left), Math.sin(a) * rad * (0.7 + 0.3 * left), r, 0, TAU);
      }
      c.fill();
    }
    disc(c, 0, 0, 24, WHITE);
    disc(c, 0, 0, 20 * (0.55 + 0.45 * left), BLUE);
    if (dying) ring(c, 0, 0, 11, 6, WHITE);
  } else {
    ring(c, 0, 0, 22, 18, k.w);
    c.fillStyle = k.w;
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, 18, -Math.PI / 2, -Math.PI / 2 + TAU * lit);
    c.fill();
  }
  c.restore();
  if (held) {
    // Where she would leave if she let go now.
    const a = Math.atan2(held.ty - held.cy, held.tx - held.cx);
    c.save();
    c.translate(held.tx, held.ty);
    c.rotate(a + (held.spin * Math.PI) / 2);
    c.fillStyle = BLUE;
    for (let i = 0; i < 4; i++) c.fillRect(32 + i * 18, -3, 11, 6);
    c.beginPath();
    c.moveTo(122, 0);
    c.lineTo(104, -11);
    c.lineTo(104, 11);
    c.fill();
    c.restore();
  }
}

/** A door in the paper. The sign in its middle is the sign of the one it leads to. */
export function drawPortalTile(c: Ctx, x: number, y: number, tile: number, value: number | undefined, _time: number, flash: number, recharge = 0): void {
  const portal = readPortal(tile, value);
  const symbol = PORTAL_CHANNELS[portal.channel].symbol;
  const k = inks();
  c.save();
  c.translate(x + T / 2, y + T / 2);
  c.save();
  c.rotate((portal.rot * Math.PI) / 2);
  // The lip it throws her over.
  c.fillStyle = BLUE;
  c.fillRect(-13, -37, 26, 6);
  c.restore();
  const s = 1 + clamp01(flash / 0.44) * 0.2;
  c.scale(s, s);
  disc(c, 0, 0, 30, WHITE);
  disc(c, 0, 0, 26, recharge > 0 ? k.ab : BLUE);
  if (portal.exitOnly) ring(c, 0, 0, 21, 18, WHITE);
  tracePortalSymbol(c, symbol, 12);
  c.fillStyle = WHITE;
  c.fill();
  if (recharge > 0) {
    c.strokeStyle = BLUE;
    c.lineWidth = 6;
    c.beginPath();
    c.arc(0, 0, 23, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - recharge));
    c.stroke();
  }
  c.restore();
}

/** The live line she can ride: one blue rule from node to node, with paper on both sides. */
const inMachineInk = dye(drawMachineWiring as (...a: unknown[]) => unknown, 'affiche');

export function drawWiringLayer(this: GravityRenderer, 
  c: Ctx, tiles: number[][], wires: number[][], _rot: number[][] | undefined, cols: number, rows: number, _powered: Uint8Array,
  _switches: ReadonlySet<number>, _caps: ReadonlyMap<number, number>, time: number, _theme: ZoneTheme, _s: number | null, _t: number | null,
  c0 = 0, c1 = cols - 1, r0 = 0, r1 = rows - 1,
): void {
  // Switches, tubes and capacitors only exist in the player's own worlds: the shared drawing, in these inks.
  if (wires.some((row) => row.some((w) => w !== WireType.NONE && w !== WireType.CONDUIT))) {
    inMachineInk.apply(this, arguments as unknown as unknown[]);
    return;
  }
  const live = teslaCircuitMask(tiles, wires, cols, rows);
  const path = new Path2D();
  let any = false;
  for (let r = Math.max(0, r0); r <= Math.min(rows - 1, r1); r++) {
    for (let col = Math.max(0, c0); col <= Math.min(cols - 1, c1); col++) {
      const wired = wires[r][col] === WireType.CONDUIT;
      if (!wired) continue;
      for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
        const nc = col + dx;
        const nr = r + dy;
        if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
        const node = tiles[nr][nc] === TileType.TESLA_NODE;
        if (!node && (dx < 0 || dy < 0 || wires[nr][nc] !== WireType.CONDUIT)) continue;
        if (live[r * cols + col] !== live[nr * cols + nc]) continue;
        path.moveTo((col + 0.5) * T, (r + 0.5) * T);
        path.lineTo((nc + 0.5) * T, (nr + 0.5) * T);
        any = true;
      }
    }
  }
  if (!any) return;
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.strokeStyle = WHITE;
  c.lineWidth = 15;
  c.stroke(path);
  c.strokeStyle = BLUE;
  c.lineWidth = 8;
  c.stroke(path);
  c.lineCap = 'butt';
  c.strokeStyle = WHITE;
  c.lineWidth = 8;
  c.setLineDash([5, 59]);
  c.lineDashOffset = -time * 120;
  c.stroke(path);
  c.restore();
}

/** Glue: round drops of it, pressed in white along the sides one can hang from. */
export function drawGlue(c: Ctx, x: number, y: number, open: { n: boolean; e: boolean; s: boolean; w: boolean }): void {
  c.fillStyle = WHITE;
  c.beginPath();
  for (let i = 0; i < 4; i++) {
    const at = 8 + i * 16;
    const r = i % 2 ? 7 : 5;
    for (const [on, cx, cy] of [[open.n, at, 9], [open.s, at, T - 9], [open.w, 9, at], [open.e, T - 9, at]] as const) {
      if (!on) continue;
      c.moveTo(x + cx + r, y + cy);
      c.arc(x + cx, y + cy, r, 0, 7);
    }
  }
  c.fill();
}

export function drawTeslaNodeTile(c: Ctx, x: number, y: number, _time: number, live: boolean): void {
  disc(c, x + T / 2, y + T / 2, 25, WHITE);
  disc(c, x + T / 2, y + T / 2, 21, BLUE);
  c.fillStyle = WHITE;
  const s = live ? 8 : 6;
  c.fillRect(x + T / 2 - s, y + T / 2 - s, s * 2, s * 2);
}

/** A new part in its box. */
export function drawAbilityCapsule(c: Ctx, cx: number, cy: number): void {
  c.fillStyle = WHITE;
  c.fillRect(cx - 27, cy - 27, 54, 54);
  c.fillStyle = BLACK;
  c.fillRect(cx - 23, cy - 23, 46, 46);
  disc(c, cx, cy, 17, BLUE);
  disc(c, cx, cy, 6, WHITE);
}

/** The way out: a round hole in the last sheet, bare paper behind it. */
export function drawExitPortal(c: Ctx, x: number, floorY: number, _time: number, _theme: ZoneTheme, live: boolean): void {
  const k = inks();
  c.fillStyle = k.key;
  c.fillRect(x - 40, floorY - 8, 80, 8);
  disc(c, x, floorY - 56, 52, k.key);
  disc(c, x, floorY - 56, 44, live ? WHITE : k.ab);
}

/** "TAB" by a passed stamp. */
export function drawWarpKey(c: Ctx, x: number, y: number): void {
  c.fillStyle = BLACK;
  c.fillRect(x - 25, y - 11, 50, 22);
  c.fillStyle = WHITE;
  c.font = noticeFont(14);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('TAB', x, y + 1);
}

/** A slam: the bar she becomes for an instant. */
export function drawSlam(c: Ctx, x: number, y: number, dir: number): void {
  c.fillStyle = WHITE;
  c.fillRect(x - 5, y - dir * 48 - 22, 10, 44);
  c.fillRect(x - 19, y - dir * 40 - 15, 6, 30);
  c.fillRect(x + 13, y - dir * 40 - 15, 6, 30);
}

/** The cold round her: a ring of paper; inside it, water is a floor. */
export function drawCold(c: Ctx, x: number, y: number, r: number, left: number): void {
  c.save();
  c.strokeStyle = WHITE;
  c.lineWidth = left < 1.2 && Math.floor(left * 8) % 2 ? 2 : 6;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.stroke();
  c.restore();
}
