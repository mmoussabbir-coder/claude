// What holds: solid black ink, cut in section. Baked per room, for each direction of gravity (the shadows
// cast in the playfield are hatched the other way when the page is turned).

import { TILE_SIZE as T, TileType } from '../../types';
import { hatch, line, mix, noise1, noise2, RED, RED_DEEP, Rng, stroke, strokePath, type Ctx, type Page, type Pt } from './ink';
import { drawChamber } from './rooms';

export interface Area {
  id: string;
  zone: number;
  col0: number;
  row0: number;
  cols: number;
  rows: number;
}

export interface Grid {
  tiles: number[][];
  rot: number[][];
  cols: number;
  rows: number;
}

/** Everything drawn as one black mass. */
export const isMass = (t: number | undefined) => t === undefined || t === TileType.SOLID;
/** What stops the light and closes a corner (the ice too). */
const isFull = (t: number | undefined) => isMass(t) || t === TileType.ICE || t === TileType.STICKY;

export const tileAt = (g: Grid, c: number, r: number): number | undefined => (r < 0 || r >= g.rows || c < 0 || c >= g.cols ? undefined : g.tiles[r]?.[c]);

const Q = 4; // cells of the distance field per tile

/** Distance (px) from any point of the area to the nearest open air, up to 5 tiles. */
function distanceField(g: Grid, a: Area): { at: (x: number, y: number) => number } {
  const w = a.cols * Q;
  const h = a.rows * Q;
  const d = new Float32Array(w * h).fill(1e4);
  const cell = T / Q;
  for (let r = -5; r < a.rows + 5; r++)
    for (let c = -5; c < a.cols + 5; c++) {
      if (isMass(tileAt(g, a.col0 + c, a.row0 + r))) continue;
      const x0 = Math.max(0, (c - 5) * Q);
      const x1 = Math.min(w - 1, (c + 6) * Q);
      const y0 = Math.max(0, (r - 5) * Q);
      const y1 = Math.min(h - 1, (r + 6) * Q);
      const inner =
        !isMass(tileAt(g, a.col0 + c - 1, a.row0 + r)) && !isMass(tileAt(g, a.col0 + c + 1, a.row0 + r)) && !isMass(tileAt(g, a.col0 + c, a.row0 + r - 1)) && !isMass(tileAt(g, a.col0 + c, a.row0 + r + 1));
      if (inner) {
        for (let y = Math.max(0, r * Q); y < Math.min(h, (r + 1) * Q); y++) for (let x = Math.max(0, c * Q); x < Math.min(w, (c + 1) * Q); x++) d[y * w + x] = 0;
        continue;
      }
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const px = (x + 0.5) * cell;
          const py = (y + 0.5) * cell;
          const dx = Math.max(c * T - px, 0, px - (c + 1) * T);
          const dy = Math.max(r * T - py, 0, py - (r + 1) * T);
          const v = Math.hypot(dx, dy);
          const i = y * w + x;
          if (v < d[i]) d[i] = v;
        }
    }
  const get = (x: number, y: number) => d[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))];
  return {
    at: (x, y) => {
      const fx = x / cell - 0.5;
      const fy = y / cell - 0.5;
      const ix = Math.floor(fx);
      const iy = Math.floor(fy);
      const u = fx - ix;
      const v = fy - iy;
      return (get(ix, iy) * (1 - u) + get(ix + 1, iy) * u) * (1 - v) + (get(ix, iy + 1) * (1 - u) + get(ix + 1, iy + 1) * u) * v;
    },
  };
}

/**
 * The black masses, the small rooms inside them, the ice and the spikes. `c` is in area pixels.
 * `still`: each piece is drawn from its own place, so that changing one cell leaves the rest of the wall as it was
 * (the level editor draws a wall again after every change).
 */
export function* bakeWalls(c: Ctx, g: Grid, a: Area, page: Page, still = false): Generator<void> {
  const r = new Rng('w' + a.id);
  const pin = (x: number, y: number, kind: number) => {
    if (still) r.pin(x, y, kind);
  };
  const at = (col: number, row: number) => tileAt(g, a.col0 + col, a.row0 + row);

  // 1. Black.
  c.fillStyle = page.ink;
  for (let row = 0; row < a.rows; row++) {
    let run = -1;
    for (let col = 0; col <= a.cols; col++) {
      const s = col < a.cols && isMass(at(col, row));
      if (s && run < 0) run = col;
      if (!s && run >= 0) {
        c.fillRect(run * T, row * T, (col - run) * T, T);
        run = -1;
      }
    }
  }
  yield;

  // 2. The edge: one stroke per straight run, wavering by less than a pixel, so the cut looks drawn and
  // still stands exactly where it blocks.
  c.beginPath();
  const edge = (x0: number, y0: number, x1: number, y1: number) => strokePath(c, [[x0, y0], [x1, y1]], 5, r, { taper: 0, wob: 0.9, vary: 0.3 });
  for (let row = 0; row < a.rows; row++)
    for (const up of [true, false]) {
      let run = -1;
      for (let col = 0; col <= a.cols; col++) {
        const s = col < a.cols && isMass(at(col, row)) && !isMass(at(col, up ? row - 1 : row + 1));
        if (s && run < 0) run = col;
        if (!s && run >= 0) {
          const y = up ? row * T + 2.2 : (row + 1) * T - 2.2;
          pin(run, row, up ? 0 : 1);
          edge(run * T, y, col * T, y);
          run = -1;
        }
      }
    }
  for (let col = 0; col < a.cols; col++)
    for (const left of [true, false]) {
      let run = -1;
      for (let row = 0; row <= a.rows; row++) {
        const s = row < a.rows && isMass(at(col, row)) && !isMass(at(left ? col - 1 : col + 1, row));
        if (s && run < 0) run = row;
        if (!s && run >= 0) {
          const x = left ? col * T + 2.2 : (col + 1) * T - 2.2;
          pin(col, run, left ? 2 : 3);
          edge(x, run * T, x, row * T);
          run = -1;
        }
      }
    }
  c.fill();
  yield;
  liner(c, g, a, page, r, pin);
  yield;

  // 3. Small rooms where the wall is thick enough to keep a black band all round them. Half-tile grid,
  // storeys two half-tiles high, so floors line up from one room to the next.
  const df = distanceField(g, a);
  yield;
  const U = T / 2;
  const nc = a.cols * 2;
  const nr = a.rows * 2;
  const taken = new Uint8Array(nc * nr);
  const free = (u: number, v: number) => u >= 0 && v >= 0 && u < nc && v < nr && !taken[v * nc + u] && df.at((u + 0.5) * U, (v + 0.5) * U) > 34 && df.at(u * U + 3, v * U + 3) > 17 && df.at((u + 1) * U - 3, (v + 1) * U - 3) > 17 && df.at((u + 1) * U - 3, v * U + 3) > 17 && df.at(u * U + 3, (v + 1) * U - 3) > 17;
  const chambers: Array<{ x: number; y: number; w: number; h: number; lit: number }> = [];
  pin(0, 0, 4);
  const seed = r.int(0, 9999);
  // Rooms gather in parts of the wall and leave the rest black: a mass needs somewhere to be only a mass.
  for (let v = 0; v < nr; v++)
    for (let u = 0; u < nc; u++) {
      if (!free(u, v)) continue;
      pin(u, v, 5);
      const wMax = r.int(3, 9);
      let w = 1;
      while (w < wMax && free(u + w, v)) w++;
      const hMax = r.chance(0.3) ? 6 : 4;
      let h = 1;
      const rowFree = (k: number) => {
        for (let i = 0; i < w; i++) if (!free(u + i, v + k)) return false;
        return true;
      };
      while (h < hMax && rowFree(h)) h++;
      if (w < 2 || h < 2) continue;
      if (h % 2 && h > 2) h--;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) taken[(v + y) * nc + u + x] = 1;
      const big = noise2(u * 0.09, v * 0.13, seed) < -0.3;
      if (big || r.chance(0.1)) continue;
      const m = 5;
      chambers.push({ x: u * U + m, y: v * U + m + 2, w: w * U - m * 2, h: h * U - m * 2 - 2, lit: r.chance(0.4) ? 1 : r.range(0, 0.5) });
    }

  // 4. The matter of the wall itself: a few engraved lines left in reserve, only deep inside.
  pin(0, 0, 6);
  yield* matter(c, a, page, df, r);
  for (const k of chambers) {
    c.fillStyle = page.ink;
    c.fillRect(k.x - 9, k.y - 9, k.w + 18, k.h + 18);
  }
  for (const k of chambers) {
    pin(k.x, k.y, 7);
    drawChamber(c, page, a.zone, k.x, k.y, k.w, k.h, k.lit, r);
    yield;
  }

  // 5. Ice, then spikes on top.
  drawIce(c, g, a, page, r, pin);
  yield;
  for (let row = 0; row < a.rows; row++)
    for (let col = 0; col < a.cols; col++) if (at(col, row) === TileType.SPIKE) {
      pin(col, row, 9);
      drawSpike(c, col * T, row * T, (g.rot[a.row0 + row]?.[a.col0 + col] ?? 0) & 3, r);
    }
}

type Pin = (x: number, y: number, kind: number) => void;

/** A second, thin line kept in reserve just inside the cut: the skin of the station. It breaks where it likes. */
function liner(c: Ctx, g: Grid, a: Area, page: Page, r: Rng, pin: Pin): void {
  const at = (col: number, row: number) => isMass(tileAt(g, a.col0 + col, a.row0 + row));
  const IN = 11;
  c.fillStyle = page.reserveDim;
  c.beginPath();
  const put = (x0: number, y0: number, x1: number, y1: number) => {
    pin(x0, y0, x0 === x1 ? 11 : 10);
    const L = Math.hypot(x1 - x0, y1 - y0);
    let d = 0;
    while (d < L) {
      const n = Math.min(L - d, r.range(90, 420));
      const p = (k: number): Pt => [x0 + ((x1 - x0) * k) / L, y0 + ((y1 - y0) * k) / L];
      if (n > 14) strokePath(c, [p(d), p(d + n)], 2.1, r, { taper: 0.03, wob: 0.7, vary: 0.35 });
      d += n + r.range(6, 46);
    }
  };
  for (let row = 0; row < a.rows; row++)
    for (const s of [-1, 1]) {
      let run = -1;
      for (let col = 0; col <= a.cols; col++) {
        const e = col < a.cols && at(col, row) && !at(col, row + s);
        if (e && run < 0) run = col;
        if (!e && run >= 0) {
          const y = s < 0 ? row * T + IN : (row + 1) * T - IN;
          // Follow the corner: in by the same margin when the wall ends, out when it turns inward.
          put(run * T + (at(run - 1, row) ? -IN : IN), y, col * T + (at(col, row) ? IN : -IN), y);
          run = -1;
        }
      }
    }
  for (let col = 0; col < a.cols; col++)
    for (const s of [-1, 1]) {
      let run = -1;
      for (let row = 0; row <= a.rows; row++) {
        const e = row < a.rows && at(col, row) && !at(col + s, row);
        if (e && run < 0) run = row;
        if (!e && run >= 0) {
          const x = s < 0 ? col * T + IN : (col + 1) * T - IN;
          put(x, run * T + (at(col, run - 1) ? -IN : IN), x, row * T + (at(col, row) ? IN : -IN));
          run = -1;
        }
      }
    }
  c.fill();
}

/** What the wall is made of, chapter by chapter: ice cleaves, brick is laid, stacks are ruled... */
function* matter(c: Ctx, a: Area, page: Page, df: { at: (x: number, y: number) => number }, r: Rng): Generator<void> {
  const W = a.cols * T;
  const H = a.rows * T;
  const seed = r.int(0, 9999);
  const col = page.reserveDim;
  const inside = (x: number, y: number) => Math.min(1, Math.max(0, (df.at(x, y) - 30) / 60));
  if (a.zone === 3 || a.zone === 5) {
    // Refractory brick, some courses only.
    c.fillStyle = mix(page.ink, page.paper, 0.3);
    c.beginPath();
    for (let row = 0; row * 22 < H; row++)
      for (let x = (row % 2) * 24; x < W; x += 48) {
        const y = row * 22;
        if (inside(x + 24, y + 11) < 0.55 || noise2(x * 0.004, y * 0.007, seed) < 0.05) continue;
        strokePath(c, [[x + 4, y + 20], [x + 45, y + 20]], 1.7, r, { wob: 0.6 });
        if (r.chance(0.7)) strokePath(c, [[x + 46, y + 2], [x + 46, y + 19]], 1.6, r, { wob: 0.5 });
      }
    c.fill();
  } else {
    const ang = a.zone === 0 || a.zone === 2 ? 1.15 : a.zone === 10 ? 0.02 : a.zone === 4 ? -0.78 : 0.78;
    hatch(c, 0, 0, W, H, ang, 13, 3.4, col, r, (x, y) => inside(x, y) * (0.42 + noise2(x * 0.0045, y * 0.006, seed) * 0.95), { step: 14, wob: 2.4, lift: 0.1 });
  }
  yield;
}

/** Ice holds and does not grip: bare pale paper behind a heavy contour, with the slip of light down it. */
function drawIce(c: Ctx, g: Grid, a: Area, page: Page, r: Rng, pin: Pin): void {
  const at = (col: number, row: number) => tileAt(g, a.col0 + col, a.row0 + row);
  const ice = (col: number, row: number) => at(col, row) === TileType.ICE;
  const seen = new Set<number>();
  for (let row = 0; row < a.rows; row++)
    for (let col = 0; col < a.cols; col++) {
      if (!ice(col, row) || seen.has(row * 1000 + col)) continue;
      let w = 1;
      while (ice(col + w, row) && !seen.has(row * 1000 + col + w)) w++;
      let h = 1;
      const full = (k: number) => {
        for (let i = 0; i < w; i++) if (!ice(col + i, row + k)) return false;
        return true;
      };
      while (full(h)) h++;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) seen.add((row + y) * 1000 + col + x);
      pin(col, row, 8);
      const x = col * T;
      const y = row * T;
      const W = w * T;
      const H = h * T;
      c.fillStyle = mix(page.paper, '#ffffff', 0.5);
      c.fillRect(x, y, W, H);
      const seed = r.int(0, 9999);
      hatch(c, x + 6, y + 4, x + W - 6, y + H - 4, 1.18, 9, 4.2, mix(page.far, page.ink, 0.35), r, (qx, qy) => {
        const u = (qx - x) / W;
        return (u - 0.62) * 2.1 + noise1(qy * 0.02 + qx * 0.03, seed) * 0.55;
      }, { step: 8 });
      // Slips of light: long blank diagonals already there, plus two hard cracks.
      for (let i = 0; i < Math.max(2, H / 150); i++) {
        const sx = x + r.range(10, W - 40);
        const sy = y + r.range(0, H - 60);
        stroke(c, [[sx, sy], [sx + r.range(8, 24), sy + 28], [sx + r.range(-6, 12), sy + 48], [sx + r.range(16, 34), sy + r.range(70, 110)]].filter((q) => q[1] < y + H - 4) as unknown as Pt[], 2, page.ink, r, { taper: 0.3 });
      }
      c.fillStyle = page.ink;
      c.beginPath();
      const o = { taper: 0, wob: 0.8, vary: 0.3 };
      for (let i = 0; i < w; i++) {
        if (!isFull(at(col + i, row - 1))) strokePath(c, [[x + i * T, y + 3], [x + (i + 1) * T, y + 3]], 6, r, o);
        if (!isFull(at(col + i, row + h))) strokePath(c, [[x + i * T, y + H - 3], [x + (i + 1) * T, y + H - 3]], 6, r, o);
      }
      if (!isFull(at(col - 1, row))) strokePath(c, [[x + 3, y], [x + 3, y + H]], 6, r, o);
      if (!isFull(at(col + w, row))) strokePath(c, [[x + W - 3, y], [x + W - 3, y + H]], 6, r, o);
      c.fill();
    }
}

/** A spike tile: slashes of the red pen, thrown up from the floor. Drawn nowhere else, by nothing else. */
export function drawSpike(c: Ctx, x: number, y: number, rot: number, r: Rng): void {
  c.save();
  c.translate(x + T / 2, y + T / 2);
  c.rotate((rot * Math.PI) / 2);
  c.translate(-T / 2, -T / 2);
  const n = 4;
  for (let i = 0; i < n; i++) {
    const cx = 8 + i * 16 + r.range(-1.5, 1.5);
    const tip = 21 + r.range(-2, 5);
    const lean = r.range(-4.5, 4.5);
    const hw = r.range(6.4, 8);
    // A blade of gouache, loaded at the foot and dry at the point.
    c.fillStyle = RED;
    c.beginPath();
    c.moveTo(cx - hw, T + 1);
    c.quadraticCurveTo(cx - hw * 0.55 + lean * 0.3, 44, cx + lean, tip);
    c.quadraticCurveTo(cx + hw * 0.75 + lean * 0.3, 46, cx + hw, T + 1);
    c.closePath();
    c.fill();
    c.fillStyle = RED_DEEP;
    c.beginPath();
    c.moveTo(cx + hw * 0.1, T + 1);
    c.quadraticCurveTo(cx + hw * 0.4 + lean * 0.3, 48, cx + lean, tip);
    c.quadraticCurveTo(cx + hw * 0.75 + lean * 0.3, 46, cx + hw, T + 1);
    c.closePath();
    c.fill();
  }
  c.restore();
}

/** Shadows the walls cast in the open space: light comes from above on the page, whichever way it is held. */
export function* bakeShade(c: Ctx, g: Grid, a: Area, page: Page, grav: 1 | -1): Generator<void> {
  const r = new Rng('s' + a.id + grav);
  const at = (col: number, row: number) => tileAt(g, a.col0 + col, a.row0 + row);
  const W = a.cols * T;
  const H = a.rows * T;
  const seed = r.int(0, 9999);
  // The architect's shadow: every black mass slid along the light, with a hard edge. Constant depth, so the
  // eye reads how far the walls stand out of the page.
  const lx = -0.64;
  const ly = -0.77 * grav;
  const DEPTH = 82;
  const tone = (x: number, y: number) => {
    if (isFull(at(Math.floor(x / T), Math.floor(y / T)))) return 0;
    for (let d = 6; d <= DEPTH; d += 8) if (isFull(at(Math.floor((x + lx * d) / T), Math.floor((y + ly * d) / T)))) return 1 - (d / DEPTH) * 0.45 + noise1((x - y) * 0.006, seed) * 0.12;
    return 0;
  };
  hatch(c, 0, 0, W, H, Math.atan2(-ly, -lx), 8.6, 4.6, mix(page.far, page.ink, 0.3), r, tone, { step: 8, wob: 0.8, lift: 0.02 });
  yield;
  void line;
}
