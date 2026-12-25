// What stands behind the playfield: one large thing per room, drawn in diluted ink so it never competes with
// what holds. Most of the paper stays bare.

import type { GameSimulation } from '../../simulation';
import { TILE_SIZE as T, TileType } from '../../types';
import { arcPts, curvePts, hatch, line, mix, noise1, Rng, shape, stroke, strokePath, type Ctx, type Page, type Pt } from './ink';
import { drawNova, type Pose } from './nova';
import { isMass, tileAt, type Area, type Grid } from './walls';

/** A piece of the scenery that moves: drawn once, then turned about its pivot. */
export interface Mover {
  cv: HTMLCanvasElement;
  /** Pivot, in the room; and where that pivot is on the picture. */
  x: number;
  y: number;
  ox: number;
  oy: number;
  turn: Turn;
}

/** How it moves; kept as plain words, because a worker may be the one who draws it. */
export type Turn = readonly ['lift' | 'wheel' | 'still'] | readonly ['pendulum', number];
export function angleOf(t: Turn, s: GameSimulation): number {
  if (t[0] === 'lift') return 0.016 * Math.sin(s.worldTime * 0.7) + 0.009 * Math.sin(s.worldTime * 0.43);
  if (t[0] === 'wheel') return s.worldTime * 0.05;
  if (t[0] === 'pendulum') return (s.beatPhaseOn ? 1 : -1) * t[1] * Math.cos((Math.PI * Math.min(s.beatTimer, s.beatPeriod)) / Math.max(0.01, s.beatPeriod));
  return 0;
}

interface Room {
  movers: Mover[];
  k: number;
  c: Ctx;
  g: Grid;
  a: Area;
  p: Page;
  r: Rng;
  W: number;
  H: number;
  M: number;
}

/** The emptiest place able to hold a drawing of w x h tiles, nearest to the wanted spot (0..1). */
function clearing(o: Room, w: number, h: number, wantX: number, wantY: number): { x: number; y: number } {
  const { a, g } = o;
  let best = { x: wantX * o.W, y: wantY * o.H, s: -1e9 };
  for (let row = 0; row <= a.rows - h; row++)
    for (let col = 0; col <= a.cols - w; col++) {
      let air = 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!isMass(tileAt(g, a.col0 + col + x, a.row0 + row + y))) air++;
      const cx = (col + w / 2) / a.cols;
      const cy = (row + h / 2) / a.rows;
      const s = air / (w * h) - Math.hypot(cx - wantX, cy - wantY) * 0.55;
      if (s > best.s) best = { x: (col + w / 2) * T, y: (row + h / 2) * T, s };
    }
  return best;
}

export function* bakeScene(c: Ctx, g: Grid, a: Area, p: Page, M: number, k: number, movers: Mover[]): Generator<void> {
  const o: Room = { movers, k, c, g, a, p, r: new Rng('b' + a.id), W: a.cols * T, H: a.rows * T, M };
  c.fillStyle = p.paper;
  c.fillRect(-M, 0, o.W + 2 * M, o.H);
  yield;
  yield* (SCENES[a.zone] ?? SCENES[0])(o);
}

/** Draws a moving piece on its own canvas. `f` receives a room whose origin is the pivot. */
function mover(o: Room, x: number, y: number, x0: number, y0: number, w: number, h: number, turn: Turn, f: (q: Room) => void): void {
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(w * o.k);
  cv.height = Math.ceil(h * o.k);
  const c = cv.getContext('2d')!;
  c.scale(o.k, o.k);
  c.translate(-x0, -y0);
  f({ ...o, c });
  o.movers.push({ cv, x, y, ox: -x0, oy: -y0, turn });
}

const flat = (c: Ctx, pts: readonly Pt[], col: string) => {
  c.fillStyle = col;
  c.beginPath();
  pts.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
  c.closePath();
  c.fill();
};

/** One pass of a wide brush across the page: long soft edges, dry in places at its end. */
function band(o: Room, y: number, h: number, col: string, seed: number): void {
  const { c, W, M } = o;
  const edge = (k: number, off: number) => {
    const q: Pt[] = [];
    for (let x = -M - 60; x <= W + M + 60; x += 40) q.push([x, y + off + noise1(x * 0.0021 + 3, seed + k) * h * 0.34 + noise1(x * 0.0075, seed + k + 9) * h * 0.09]);
    return q;
  };
  flat(c, [...edge(0, -h / 2), ...edge(1, h / 2).reverse()], col);
}

/** A sphere engraved with lines that bend round it. */
function sphere(o: Room, x: number, y: number, R: number, col: string, gap: number, wmax: number, light = -0.7): void {
  const { c, r } = o;
  c.save();
  c.beginPath();
  c.arc(x, y, R, 0, 7);
  c.clip();
  c.fillStyle = col;
  c.beginPath();
  for (let u = -0.98; u < 1; u += gap / R) {
    const pts: Pt[] = [];
    const wid: number[] = [];
    for (let i = 0; i <= 40; i++) {
      const v = -1 + i / 20;
      const px = u * Math.sqrt(Math.max(0, 1 - v * v));
      const qx = px * Math.cos(light) - v * Math.sin(light);
      const qy = px * Math.sin(light) + v * Math.cos(light);
      pts.push([x + qx * R, y + qy * R]);
      wid.push(Math.max(0, u * 1.15 + 0.12 + noise1(i * 0.4, Math.round(u * 999)) * 0.08) * wmax);
    }
    for (let i = 0; i < 40; i++) {
      if (wid[i] < 0.25) continue;
      const nx = Math.cos(light) * 0.5;
      const ny = Math.sin(light) * 0.5;
      const [ax, ay] = pts[i];
      const [bx, by] = pts[i + 1];
      c.moveTo(ax + nx * wid[i], ay + ny * wid[i]);
      c.lineTo(bx + nx * wid[i + 1], by + ny * wid[i + 1]);
      c.lineTo(bx - nx * wid[i + 1], by - ny * wid[i + 1]);
      c.lineTo(ax - nx * wid[i], ay - ny * wid[i]);
    }
  }
  c.fill();
  c.restore();
  stroke(c, arcPts(x, y, R, R, 0.3, 6.45), 3.6, col, r, { wob: 0.8 });
}

/* -------------------------------------------------------------- 1. The Fall */

/**
 * The chasm: two cliffs of ice, bare paper between them, the lift that never came back up. And in the ice,
 * paler than it, the ones who fell before her, still falling.
 */
function* fall(o: Room): Generator<void> {
  const { c, p, r, W, H, M } = o;
  const gapX = clearing(o, 7, 9, r.pick([0.34, 0.66]), 0.45).x;
  const ice = mix(p.wash1, p.wash2, 0.75);
  for (const side of [-1, 1]) {
    // The lip of the cliff, broken in big steps that lean over the void.
    const lip: Pt[] = [];
    let x = gapX + side * r.range(300, 380);
    for (let y = -30; y < H + 40; ) {
      lip.push([x, y]);
      y += r.range(130, 260);
      x += side * r.range(-60, 80);
      if (r.chance(0.55)) lip.push([x - side * r.range(24, 62), y - r.range(4, 26)]);
    }
    lip.push([x, H + 40]);
    const out = side < 0 ? -M : W + M;
    const wall: Pt[] = [...lip, [out, H + 40], [out, -30]];
    flat(c, wall, ice);
    c.save();
    c.beginPath();
    wall.forEach((q) => c.lineTo(q[0], q[1]));
    c.closePath();
    c.clip();
    const lipX = (y: number) => {
      for (let i = 1; i < lip.length; i++) if (y <= lip[i][1]) return lip[i - 1][0] + ((lip[i][0] - lip[i - 1][0]) * (y - lip[i - 1][1])) / Math.max(1, lip[i][1] - lip[i - 1][1]);
      return lip[lip.length - 1][0];
    };
    // The frozen ones.
    const depth = Math.abs(out - gapX);
    const n = Math.max(1, Math.round((depth * H) / 700000));
    for (let i = 0; i < n; i++) {
      const s = r.range(3, 4.4);
      const y = ((i + r.range(0.25, 0.75)) / n) * H;
      const fx = lipX(y) + side * r.range(170, Math.max(200, Math.min(620, depth - 380)));
      c.save();
      c.translate(fx, y);
      c.rotate(r.range(0.5, 2.7) * (i % 2 ? -1 : 1));
      c.scale(s, s);
      const pose: Pose = { facing: side, flip: 1, tilt: 0, state: r.pick(['run', 'idle', 'run']), run: 1.2, vx: 325, vy: 0, sx: 1, sy: 1, dash: true, charge: false, time: 0, take: i % 3 };
      drawNova(c, 0, 0, { ...pose, eyes: 'shut', ink: mix(ice, p.wash3, 0.75), white: mix(p.paper, '#ffffff', 0.3) }, ice);
      c.restore();
    }
    yield;
    // Shade gathers behind the lip, in strokes that fall straight down.
    hatch(c, Math.min(...lip.map((q) => q[0])) - 340, 0, Math.max(...lip.map((q) => q[0])) + 340, H, Math.PI / 2 - side * 0.05, 12, 9.5, mix(p.wash3, p.far, 0.45), r, (qx, qy) => {
      const d = (qx - lipX(qy)) * side;
      return d < 0 ? 0 : 1.05 - d / (190 + noise1(qy * 0.006, side + 5) * 110);
    }, { step: 14, wob: 2 });
    yield;
    // Long faults, and the light that slides along them.
    for (let i = 0; i < 5; i++) {
      const y = r.range(0, H);
      const x0 = lipX(y);
      const f: Pt[] = [[x0, y], [x0 + side * r.range(90, 160), y + r.range(30, 90)], [x0 + side * r.range(260, 420), y + r.range(50, 190)]];
      stroke(c, f, 3, p.far, r, { taper: 0, taperEnd: 0.8, wob: 2 });
      stroke(c, f.map((q) => [q[0], q[1] + 6] as Pt), 6, p.paper, r, { taper: 0, taperEnd: 0.8, wob: 2 });
    }
    c.restore();
    stroke(c, lip, 5, p.far, r, { taper: 0, wob: 1.6, vary: 0.6 });
    yield;
  }
  lift(o, gapX, H * r.range(0.4, 0.52));
  yield;
}

function lift(o: Room, x: number, y: number): void {
  const { c, p, r } = o;
  // Three cables. Only one still holds.
  stroke(c, curvePts([[x - 34, -10], [x - 40, y * 0.3], [x - 58, y * 0.5], [x - 38, y * 0.62]]), 2.6, p.far, r, { taper: 0.1 });
  stroke(c, curvePts([[x + 40, -10], [x + 38, y * 0.2], [x + 60, y * 0.32]]), 2.6, p.far, r, { taper: 0.1 });
  mover(o, x, 0, -130, -10, 260, y + 170, ['lift'], (q) => cage(q, y));
}

function cage(o: Room, y: number): void {
  const { c, p, r } = o;
  const F = p.far;
  const x = 0;
  stroke(c, [[x + 2, -10], [x, y - 92]], 3.4, F, r, { taper: 0, wob: 0.8 });
  c.save();
  c.translate(x, y - 92);
  c.rotate(0.13);
  const w = 124;
  const h = 176;
  stroke(c, [[0, 0], [-w / 2 + 6, 26]], 3, F, r);
  stroke(c, [[0, 0], [w / 2 - 6, 26]], 3, F, r);
  c.fillStyle = p.paper;
  c.fillRect(-w / 2, 26, w, h);
  c.fillStyle = F;
  c.fillRect(-w / 2 - 6, 24, w + 12, 13);
  c.fillRect(-w / 2 - 6, h + 20, w + 12, 14);
  hatch(c, 4, 38, w / 2 - 6, h + 18, 1.57, 9, 5, F, r, (qx) => 0.25 + qx / w, { step: 12 });
  stroke(c, [[-w / 2 + 3, 30], [-w / 2 + 3, h + 24]], 6, F, r, { taper: 0 });
  stroke(c, [[w / 2 - 3, 30], [w / 2 - 3, h + 24]], 6, F, r, { taper: 0 });
  stroke(c, [[2, 38], [2, h + 20]], 3.4, F, r, { taper: 0 });
  // Folding gate, half open.
  for (let i = 0; i < 4; i++) {
    const gx = -w / 2 + 8 + i * 9;
    stroke(c, [[gx, 38], [gx, h + 20]], 2, F, r, { taper: 0 });
  }
  for (let k = 0; k < 9; k++) stroke(c, [[-w / 2 + 6, 44 + k * 18], [-w / 2 + 38, 54 + k * 18]], 1.6, F, r);
  c.restore();
}

/* --------------------------------------------------------------- 2. The Lab */

/** A pendulum as tall as the room, and the arc it has been marking. */
function* lab(o: Room): Generator<void> {
  const { c, p, r, W, H } = o;
  const s = clearing(o, 8, 8, 0.42, 0.55);
  const px = s.x + 190;
  const py = -260;
  const R = 122;
  const len = Math.min(H * 0.66, s.y + 60) - py;
  const a = 0.21;
  // Tall panes behind: three pale rectangles, nothing in them.
  for (let i = -1; i < 3; i++) {
    const x = px - 760 + i * 520;
    c.fillStyle = p.wash1;
    c.fillRect(x, 120, 300, H);
    stroke(c, [[x, 116], [x, H]], 2.2, p.wash3, r, { taper: 0 });
    stroke(c, [[x + 300, 116], [x + 300, H]], 2.2, p.wash3, r, { taper: 0 });
    stroke(c, [[x - 6, 120], [x + 306, 120]], 2.6, p.wash3, r, { taper: 0.02 });
    hatch(c, x, 120, x + 300, H, 0.95, 15, 5, p.wash2, r, (qx, qy) => 0.9 - (qx - x) / 260 - qy / (H * 2), { step: 18 });
  }
  yield;
  // The arc and its divisions.
  const A = (k: number, d: number): Pt => [px - Math.sin(k) * d, py + Math.cos(k) * d];
  const L2 = len + R + 34;
  const arc: Pt[] = [];
  for (let k = -0.46; k <= 0.46; k += 0.02) arc.push(A(k, L2));
  stroke(c, arc, 3, p.far, r, { taper: 0.05 });
  for (let i = -22; i <= 22; i++) {
    const k = i * 0.0205;
    const big = i % 5 === 0;
    const q = A(k, L2);
    const e = A(k, L2 + (big ? 30 : 14));
    line(c, q[0], q[1], e[0], e[1], big ? 3 : 1.7, p.far, r, { taper: 0.1 });
  }
  // The two ends of its swing, in dashes: the beat of the room falls there.
  for (const k of [-a, a]) {
    const q = A(k, len);
    c.fillStyle = p.wash3;
    c.beginPath();
    for (let i = 0; i < 22; i++) strokePath(c, arcPts(q[0], q[1], R, R, i * 0.2856, i * 0.2856 + 0.16, 4), 2, r, { taper: 0.2 });
    c.fill();
  }
  yield;
  // It keeps the time of the blocks: at one end when the single stroke turns black, at the other for the double.
  mover(o, px, py, -R - 24, -4, R * 2 + 48, len + R + 40, ['pendulum', a], (q) => {
    stroke(q.c, [[0, 0], [0, len - R]], 6, p.far, r, { taper: 0, wob: 0.6 });
    q.c.fillStyle = p.paper;
    q.c.beginPath();
    q.c.arc(0, len, R, 0, 7);
    q.c.fill();
    sphere(q, 0, len, R, p.far, 9, 7.4, 0.6);
    q.c.fillStyle = p.far;
    q.c.fillRect(-17, len - R - 16, 34, 22);
    flat(q.c, [[-9, len + R - 2], [9, len + R - 2], [0, len + R + 28]], p.far);
  });
  yield;
  void W;
}

/* -------------------------------------------------------------- 3. The Core */

function wheel(o: Room, R: number): void {
  const { c, p, r } = o;
  const x = 0;
  const y = 0;
  c.fillStyle = p.wash1;
  c.beginPath();
  c.arc(x, y, R, 0, 7);
  c.fill();
  c.fillStyle = p.paper;
  c.beginPath();
  c.arc(x, y, R * 0.8, 0, 7);
  c.fill();
  // Teeth.
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2 + 0.03;
    const w = 0.045;
    const q = (k: number, d: number): Pt => [x + Math.cos(a + k) * d, y + Math.sin(a + k) * d];
    flat(c, [q(-w, R - 4), q(-w * 0.7, R + 40), q(w * 0.7, R + 40), q(w, R - 4)], p.wash2);
    stroke(c, [q(-w, R), q(-w * 0.7, R + 40), q(w * 0.7, R + 40), q(w, R)], 2.4, p.wash3, r, { taper: 0.03 });
  }
  stroke(c, arcPts(x, y, R, R, 0, 6.3), 3.4, p.far, r, { taper: 0 });
  stroke(c, arcPts(x, y, R * 0.8, R * 0.8, 0, 6.3), 2.6, p.far, r, { taper: 0 });
  // Six spokes, cast thick then thin, each with its shaded side.
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.24;
    c.save();
    c.translate(x, y);
    c.rotate(a);
    const sp: Pt[] = [...curvePts([[70, -46], [170, -20], [R * 0.8, -30]], 10), ...curvePts([[R * 0.8, 30], [170, 20], [70, 46]], 10)];
    flat(c, sp, p.wash1);
    hatch(c, 70, 0, R * 0.8, 34, 0.03, 7, 5, p.far, r, (_qx, qy) => qy / 34, { step: 14, wob: 0.6 });
    stroke(c, sp.slice(0, 11), 2.6, p.far, r, { taper: 0.03 });
    stroke(c, sp.slice(11), 3.6, p.far, r, { taper: 0.03 });
    c.restore();
  }
  }

function hub(o: Room): void {
  const { c, p, r } = o;
  const x = 0;
  const y = 0;
  c.fillStyle = p.paper;
  c.beginPath();
  c.arc(x, y, 104, 0, 7);
  c.fill();
  sphere(o, x, y, 104, p.far, 9, 6.5, 0.6);
  c.fillStyle = p.paper;
  c.beginPath();
  c.arc(x, y, 42, 0, 7);
  c.fill();
  stroke(c, arcPts(x, y, 42, 42, 0, 6.3), 4, p.far, r, { taper: 0 });
  for (let i = 0; i < 8; i++) {
    c.fillStyle = p.far;
    c.beginPath();
    c.arc(x + Math.cos(i * 0.785) * 74, y + Math.sin(i * 0.785) * 74, 7, 0, 7);
    c.fill();
  }
  }

/** The great wheel of the forge, cut by the edge of the page. */
function* core(o: Room): Generator<void> {
  const { H } = o;
  const s = clearing(o, 10, 8, 0.6, 0.5);
  const x = s.x;
  const y = s.y + 60;
  const R = 430;
  const cx = x;
  const cy = y;
  // It turns, one tooth a second; its light does not turn with it.
  mover(o, cx, cy, -R - 46, -R - 46, 2 * R + 92, 2 * R + 92, ['wheel'], (q) => wheel(q, R));
  yield;
  mover(o, cx, cy, -112, -112, 224, 224, ['still'], (q) => hub(q));
  yield;
  void H;
}

/* ------------------------------------------------------------ 4. Point Zero */

/** Outside. The page is washed in blue, and the planet is what the brush went round. */
function* outside(o: Room): Generator<void> {
  const { c, p, r, W, H, M } = o;
  const s = clearing(o, 9, 7, 0.62, 0.42);
  const R = 340;
  const x = s.x;
  const y = s.y + 70;
  c.fillStyle = mix(p.paper, p.ink, 0.16);
  c.fillRect(-M, 0, W + 2 * M, H);
  // The wash was laid in wide horizontal strokes; their edges show.
  for (let i = 0; i < 9; i++) {
    const wy = (i / 9) * H + r.range(-20, 20);
    band(o, wy, r.range(90, 170), i % 2 ? mix(p.paper, p.ink, 0.21) : mix(p.paper, p.ink, 0.11), i * 31 + 7);
  }
  yield;
  // Stars: specks of paper the wash missed.
  c.fillStyle = mix(p.paper, '#ffffff', 0.62);
  for (let i = 0; i < 90; i++) {
    const sx = r.range(-M, W + M);
    const sy = r.range(0, H);
    if (Math.hypot(sx - x, sy - y) < R + 40) continue;
    c.beginPath();
    c.arc(sx, sy, r.next() ** 3 * 4 + 1, 0, 7);
    c.fill();
  }
  c.fillStyle = mix(p.paper, '#ffffff', 0.45);
  c.beginPath();
  c.arc(x, y, R, 0, 7);
  c.fill();
  yield;
  sphere(o, x, y, R, p.far, 13, 11, 0.55);
  yield;
  // Its ring, passing in front.
  c.save();
  c.translate(x, y);
  c.rotate(-0.34);
  for (const [k, w, col] of [[1.62, 17, mix(p.paper, '#ffffff', 0.45)], [1.62, 2.4, p.far], [1.5, 2, p.far], [1.75, 3, p.far]] as const) stroke(c, arcPts(0, 0, R * k, R * k * 0.2, -0.32, Math.PI + 0.32, 60), w, col, r, { taper: 0.12, wob: 1 });
  c.restore();
  yield;
}

/* ----------------------------------------------------------- 12. The Moorings */

/** The last ship, still tied; and at the end of the quay the one who holds the rope. */
function* quay(o: Room): Generator<void> {
  const { c, p, r, W, H, M } = o;
  // A low sun: bare circle in a wash of evening.
  const sx = W * 0.3;
  const sy = H * 0.5;
  for (let i = 0; i < 7; i++) {
    const wy = 60 + i * 150 + r.range(-16, 16);
    band(o, wy, 80 + i * 12, i % 2 ? p.wash1 : mix(p.paper, p.wash1, 0.5), i * 31 + 7);
  }
  c.fillStyle = mix(p.paper, '#ffffff', 0.5);
  c.beginPath();
  c.arc(sx, sy, 190, 0, 7);
  c.fill();
  yield;
  // The hull, seen from below the bow.
  const fl = H * 0.86;
  const bow = W * 0.47;
  const hull: Pt[] = [...curvePts([[bow - 60, 40], [bow + 40, H * 0.36], [bow + 110, H * 0.62], [bow + 300, fl + 40]], 16), [W + M, fl + 40], [W + M, -10], [bow - 78, -10]];
  flat(c, hull, p.wash2);
  c.save();
  c.beginPath();
  hull.forEach((q) => c.lineTo(q[0], q[1]));
  c.clip();
  hatch(c, bow - 80, 0, W + M, fl + 40, 1.42, 15, 9, p.wash3, r, (qx, qy) => (qx - bow) / 1100 + (qy / H) * 0.55 - 0.18 + noise1(qx * 0.004, 5) * 0.12, { step: 18, wob: 2 });
  yield;
  // Plates and rivets, a row of portholes, one lit.
  for (let i = 1; i < 6; i++) {
    const y = i * 150 - 30;
    stroke(c, curvePts([[bow - 60, y - 24], [W * 0.75, y], [W + M, y - 18]]), 2, p.far, r, { taper: 0.02 });
  }
  for (let i = 0; i < 7; i++) {
    const x = bow + 210 + i * 132;
    const y = 228 + i * 2;
    c.fillStyle = i === 2 ? mix(p.paper, '#ffffff', 0.6) : p.far;
    c.beginPath();
    c.arc(x, y, 25, 0, 7);
    c.fill();
    stroke(c, arcPts(x, y, 33, 33, 0, 6.4), 4, p.far, r, { taper: 0 });
  }
  c.restore();
  stroke(c, hull.slice(0, 17), 5, p.far, r, { taper: 0.02, wob: 1 });
  yield;
  // Hawsers: from the hawse-hole down to the quay.
  const eye: Pt = [bow + 120, 330];
  c.fillStyle = p.far;
  c.beginPath();
  c.ellipse(eye[0], eye[1], 24, 32, 0.2, 0, 7);
  c.fill();
  const K = 2.5;
  const hx = W * 0.132;
  const hy = fl + 2 - 23.4 * K;
  const hand: Pt = [hx + 21 * K, hy + 3];
  rope(o, [eye, [(eye[0] + hand[0]) / 2 + 90, fl - 30], hand], 9);
  // The slack behind her goes round the bollard.
  rope(o, [hand, [hx - 40, fl - 70], [W * 0.055, fl - 26]], 9);
  c.fillStyle = p.far;
  c.fillRect(W * 0.055 - 17, fl - 40, 34, 42);
  c.fillRect(W * 0.055 - 25, fl - 50, 50, 14);
  c.save();
  c.translate(hx, hy);
  c.scale(K, K);
  drawNova(c, 0, 0, { facing: 1, flip: 1, tilt: -0.34, state: 'push', run: 0, vx: 0, vy: 0, sx: 1, sy: 1, dash: true, charge: false, time: 0, take: 0, ink: p.far, white: mix(p.paper, '#ffffff', 0.5) }, p.wash1);
  c.restore();
  yield;
}

/** A laid rope: two edges and the slant of its strands. */
function rope(o: Room, pts: readonly Pt[], w: number): void {
  const { c, p, r } = o;
  const q = curvePts(pts, 46);
  stroke(c, q, w, p.paper, r, { taper: 0, wob: 0, vary: 0 });
  stroke(c, q, w, p.far, r, { taper: 0, wob: 0.4, vary: 0.05 });
  c.fillStyle = p.paper;
  c.beginPath();
  for (let i = 1; i < q.length - 1; i++) {
    const a = Math.atan2(q[i + 1][1] - q[i - 1][1], q[i + 1][0] - q[i - 1][0]) + 0.9;
    for (const k of [0, 0.5]) {
      const x = q[i][0] + (q[i + 1][0] - q[i][0]) * k;
      const y = q[i][1] + (q[i + 1][1] - q[i][1]) * k;
      strokePath(c, [[x - Math.cos(a) * w * 0.4, y - Math.sin(a) * w * 0.4], [x + Math.cos(a) * w * 0.4, y + Math.sin(a) * w * 0.4]], 1.8, r, { wob: 0, taper: 0.2 });
    }
  }
  c.fill();
}

/* ---------------------------------------------- the chapters not yet staged */

/** Simple first states: one large motif each, in the same hand. */
function* foundry(o: Room): Generator<void> {
  const { c, p, r } = o;
  const s = clearing(o, 7, 7, 0.55, 0.4);
  const { x, y } = s;
  // A ladle on its chains.
  for (const k of [-150, 150]) for (let i = 0; i * 34 < y; i++) stroke(c, arcPts(x + k, i * 34, i % 2 ? 6 : 12, 20, 0, 6.4), 4, p.far, r, { taper: 0 });
  const pot: Pt[] = [[x - 180, y - 40], [x + 180, y - 40], ...curvePts([[x + 180, y - 40], [x + 165, y + 210], [x + 70, y + 230]], 12), ...curvePts([[x - 70, y + 230], [x - 165, y + 210], [x - 180, y - 40]], 12)];
  shape(c, pot, p.wash1, 4, p.far, r);
  c.save();
  c.beginPath();
  pot.forEach((q) => c.lineTo(q[0], q[1]));
  c.clip();
  hatch(c, x - 180, y - 40, x + 180, y + 240, 1.5, 12, 10, p.far, r, (qx) => (qx - x + 40) / 220, { step: 14 });
  c.restore();
  line(c, x - 206, y - 40, x + 206, y - 40, 13, p.far, r, { taper: 0 });
  yield;
}

function* plant(o: Room): Generator<void> {
  const { c, p, r, H } = o;
  const s = clearing(o, 8, 8, 0.4, 0.5);
  for (let i = 0; i < 3; i++) {
    const x = s.x - 260 + i * 260;
    const y = s.y - 160 + i * 30;
    for (let k = 0; k < 9; k++) {
      c.fillStyle = k % 2 ? p.wash2 : p.wash1;
      c.beginPath();
      c.ellipse(x, y + k * 34, 78 - (k % 2) * 18, 20, 0, 0, 7);
      c.fill();
      stroke(c, arcPts(x, y + k * 34, 78 - (k % 2) * 18, 20, 0, 6.4), 2.8, p.far, r, { taper: 0 });
    }
    line(c, x, y - 24, x + (i - 1) * 30, -10, 4, p.far, r, { taper: 0 });
    line(c, x, y + 296, x, H, 22, p.wash3, r, { taper: 0 });
  }
  yield;
}

function* archives(o: Room): Generator<void> {
  const { c, p, r, W, H } = o;
  // Drawers up to the ceiling; one bay left bare, where the ladder leans.
  const bare = Math.floor(clearing(o, 7, 8, 0.5, 0.5).x / 260);
  for (let i = 0; i * 260 < W; i++) {
    const x = i * 260;
    if (i === bare) {
      line(c, x + 60, H, x + 150, 60, 6, p.far, r, { taper: 0 });
      line(c, x + 120, H, x + 210, 60, 6, p.far, r, { taper: 0 });
      for (let k = 0; k < 24; k++) line(c, x + 64 + k * 3.7, H - 20 - k * 40, x + 126 + k * 3.7, H - 20 - k * 40, 3.4, p.far, r);
      continue;
    }
    c.fillStyle = p.wash1;
    c.fillRect(x + 10, 0, 240, H);
    for (let y = 20; y < H; y += 62) for (let k = 0; k < 3; k++) {
      const open = r.chance(0.03);
      const q: Pt[] = [[x + 20 + k * 76, y], [x + 86 + k * 76, y], [x + 86 + k * 76, y + 48], [x + 20 + k * 76, y + 48]];
      shape(c, q, open ? p.far : null, 1.9, p.wash3, r, 0.5);
      line(c, x + 44 + k * 76, y + 28, x + 62 + k * 76, y + 28, 3.4, p.wash3, r);
    }
    yield;
  }
}

/** The margin: a ruled page as big as the room, a line somebody has crossed out, and what it was written with. */
function* margin(o: Room): Generator<void> {
  const { c, p, r, W, H, M } = o;
  const s = clearing(o, 11, 8, 0.5, 0.55);
  // Ruled lines, and the double line of the margin.
  for (let y = 96; y < H; y += 128) stroke(c, [[-M, y], [W + M, y + r.range(-3, 3)]], 2.2, p.wash2, r, { taper: 0, wob: 1 });
  const mx = Math.max(150, s.x - 560);
  for (const d of [0, 15]) stroke(c, [[mx + d, 0], [mx + d + r.range(-5, 5), H]], d ? 2 : 4, p.wash3, r, { taper: 0, wob: 1 });
  yield;
  // Handwriting nobody can read any more: words of loops sitting on the lines. One line out of three is struck out.
  const hand = (x0: number, y: number, x1: number, big: number, col: string): void => {
    for (let x = x0; x < x1; ) {
      const n = 3 + Math.floor(r.range(0, 6));
      const word: Pt[] = [];
      for (let i = 0; i < n; i++) {
        const kind = r.range(0, 1);
        const up = big * (kind < 0.24 ? 2.1 : 1);
        const low = kind > 0.86 ? big * 1.1 : 0;
        const adv = big * r.range(0.62, 0.9);
        const loop = big * (kind < 0.24 || low ? 0.34 : kind < 0.6 ? 0.3 : 0.08);
        for (let k = 0; k < 14; k++) {
          const a = (k / 14) * Math.PI * 2;
          const v = (1 - Math.cos(a)) / 2;
          word.push([x + (adv * k) / 14 - Math.sin(a) * loop + v * big * 0.3, y - v * up + (low && k > 9 ? Math.sin(((k - 9) / 5) * Math.PI) * low : 0)]);
        }
        x += adv;
      }
      stroke(c, word, big * 0.1, col, r, { taper: 0.03, vary: 0.8, step: 5 });
      x += big * r.range(0.8, 1.2);
    }
  };
  let row = 0;
  for (let y = 224; y < H - 40; y += 256, row++) {
    const x1 = W * r.range(0.72, 0.96);
    hand(mx + 60, y - 6, x1, 46, p.wash2);
    if (row % 3 === 1) for (const k of [0, 1]) stroke(c, curvePts([[mx + 40, y - 30 + k * 12], [(mx + x1) / 2, y - 44 + k * 26], [x1 + 30, y - 22 - k * 14]], 20), 9 - k * 4, p.wash3, r, { taper: 0.04, vary: 0.8 });
    yield;
  }
  const F = p.far;
  for (const s of spots(o, 11, 8, 30, 0.55)) {
    const foot = Math.min(H, s.y + 290);
    // A leaning pile of books, an inkwell, and the pen standing in it.
    let by = foot;
    for (const [w, h, dx, tone] of [[430, 74, -40, p.wash2], [360, 58, 6, mix(p.paper, '#ffffff', 0.4)], [392, 88, -28, p.wash1], [300, 52, 24, p.wash2]] as const) {
      const x = s.x - 120 + dx;
      const tilt = r.range(-5, 5);
      const book: Pt[] = [[x - w / 2, by], [x + w / 2, by], [x + w / 2 + 3, by - h + tilt], [x - w / 2 + 3, by - h - tilt]];
      shape(c, book, tone, 4, F, r);
      // The edge of its pages on the right, the bands of its spine on the left.
      const cut: Pt[] = [[x + w * 0.18, by - 9], [x + w / 2 - 5, by - 9], [x + w / 2 - 3, by - h + 9 + tilt], [x + w * 0.18, by - h + 9]];
      flat(c, cut, mix(p.paper, '#ffffff', 0.3));
      for (let i = 1; i < 6; i++) line(c, cut[0][0] + 4, by - 9 - ((h - 18) * i) / 6, cut[1][0] - 3, by - 9 - ((h - 18) * i) / 6 + r.range(-1, 1), 1.6, p.wash3, r);
      for (const u of [0.1, 0.15, 0.6]) line(c, x - w / 2 + w * u, by - 4, x - w / 2 + w * u + 2, by - h + 4, 3.4, F, r);
      hatch(c, x - w / 2 + 6, by - h * 0.45, x + w * 0.16, by - 6, 0.04, 8, 5, p.wash3, r, (_x, y) => (y - by + h * 0.45) / (h * 0.4), { step: 16 });
      by -= h;
    }
    yield;
    const ix = s.x + 260;
    const jar: Pt[] = [[ix - 96, foot], [ix + 96, foot], ...curvePts([[ix + 100, foot - 20], [ix + 98, foot - 112], [ix + 50, foot - 140]], 8), [ix + 42, foot - 168], [ix - 42, foot - 168], ...curvePts([[ix - 50, foot - 140], [ix - 98, foot - 112], [ix - 100, foot - 20]], 8)];
    // The pen goes in behind the neck.
    c.save();
    c.translate(ix + 6, foot - 120);
    c.rotate(0.3);
    const vane: Pt[] = curvePts([[0, -40], [-46, -190], [-34, -390], [22, -520], [44, -400], [40, -200], [4, -60]], 12);
    shape(c, vane, mix(p.paper, '#ffffff', 0.4), 4, F, r);
    stroke(c, curvePts([[0, 30], [-2, -200], [20, -500]], 16), 7, F, r, { taper: 0.02, taperEnd: 0.6 });
    for (let i = 0; i < 13; i++) { const y = -90 - i * 31; for (const k of [-1, 1]) stroke(c, curvePts([[0, y], [k * 18, y - 26], [k * (34 - i * 0.6), y - 34]], 6), 2.2, i % 4 === 3 ? F : p.wash3, r, { taper: 0.1 }); }
    c.restore();
    shape(c, jar, mix(p.paper, '#ffffff', 0.4), 4.4, F, r);
    c.save();
    c.beginPath();
    jar.forEach((q) => c.lineTo(q[0], q[1]));
    c.clip();
    flat(c, [[ix - 120, foot - 84], ...curvePts([[ix - 100, foot - 86], [ix - 30, foot - 92], [ix + 40, foot - 80], [ix + 120, foot - 86]], 8), [ix + 120, foot + 5], [ix - 120, foot + 5]], F);
    stroke(c, curvePts([[ix - 78, foot - 26], [ix - 82, foot - 70], [ix - 66, foot - 108]], 8), 9, mix(p.paper, '#ffffff', 0.4), r, { taper: 0.3 });
    c.restore();
    shape(c, [[ix - 54, foot - 164], [ix + 54, foot - 164], [ix + 54, foot - 186], [ix - 54, foot - 186]], p.wash2, 4, F, r);
    yield;
  }
}

/** Spots for a big thing about every `each` columns of a long room, never two in the same place. */
function spots(o: Room, w: number, h: number, each: number, wantY = 0.45): Array<{ x: number; y: number }> {
  const n = Math.max(1, Math.round(o.a.cols / each));
  const out: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < n; i++) {
    const s = clearing(o, w, h, (i + 0.5) / n, wantY);
    if (out.every((q) => Math.hypot(q.x - s.x, q.y - s.y) > w * T * 0.85)) out.push(s);
  }
  return out;
}

/** Footnotes: the marks that send the reader elsewhere, cut as big as houses, each with its line and its number below. */
function* notes(o: Room): Generator<void> {
  const { c, p, r } = o;
  const white = mix(p.paper, '#ffffff', 0.35);
  const F = p.far;
  const start = Math.floor(r.range(0, 4));
  let n = start;
  for (const s of spots(o, 9, 8, 22)) {
    c.save();
    c.translate(s.x, s.y - 10);
    c.rotate(r.range(-0.09, 0.09));
    // A shadow first: the sign, printed a little beside itself.
    const twice = (q: Pt[], tone: string): void => {
      flat(c, q.map((v) => [v[0] + 16, v[1] + 18] as Pt), p.wash2);
      shape(c, q, tone, 4.4, F, r);
    };
    const kind = n++ % 4;
    if (kind === 0) {
      // The asterisk: six drops around a hole.
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
        const q = (k: number, d: number): Pt => [Math.cos(a) * d - Math.sin(a) * k, Math.sin(a) * d + Math.cos(a) * k];
        const drop = curvePts([q(0, 26), q(-34, 120), q(-58, 206), q(0, 262), q(58, 206), q(34, 120), q(0, 26)], 9);
        twice(drop, i % 2 ? white : p.wash1);
        for (let k = 0; k < 5; k++) line(c, ...q(12 + k * 7, 130 + k * 14), ...q(14 + k * 8, 232 - k * 9), 2, p.wash3, r);
      }
    } else if (kind === 1) {
      // The pointing hand: see below.
      const finger = (x: number, top: number, w: number, end: number): Pt[] => [[x - w, top], ...arcPts(x, end - w, w, w * 1.05, Math.PI, 0, 12), [x + w, top]];
      const thumb: Pt[] = [[-58, -118], [-104, -52], [-138, 34], ...arcPts(-116, 56, 25, 27, Math.PI * 1.1, Math.PI * 0.05, 10), [-72, 6], [-50, -10]];
      twice(thumb, white);
      twice(finger(-32, -40, 32, 292), white);
      const palm: Pt[] = [[-62, -158], [66, -158], [98, -84], [104, 30], [0, 44], [-64, 44], [-70, -84]];
      twice(palm, white);
      flat(c, [[-60, 26], [0, 26], [0, 58], [-60, 58]], white);
      for (const [x, end] of [[84, 104], [52, 118], [20, 122]] as const) shape(c, finger(x, 10, 19, end), white, 4, F, r);
      flat(c, [[3, -6], [101, -6], [101, 22], [3, 22]], white);
      const cuff: Pt[] = [[-90, -266], [92, -266], [80, -150], [-78, -150]];
      twice(cuff, p.wash1);
      hatch(c, -84, -262, 86, -156, 0.9, 12, 6, p.wash3, r, (x) => (x > 6 ? 0.9 : 0), { step: 16 });
      for (const y of [-236, -206, -176]) { c.fillStyle = F; c.beginPath(); c.arc(-52, y, 7, 0, 7); c.fill(); }
      // Folds, the nail, and the shade under the finger.
      for (const [x0, y0, x1, y1] of [[-56, 96, -12, 98], [-55, 108, -10, 109], [-54, 184, -10, 186], [-53, 195, -9, 196], [10, -60, 34, -88], [40, -56, 60, -80]] as const) line(c, x0, y0, x1, y1, 3, p.wash3, r);
      shape(c, [[-46, 246], [-18, 246], ...arcPts(-32, 262, 14, 17, 0, Math.PI, 8)], p.wash1, 3, F, r);
      hatch(c, -20, 60, -2, 240, 0.9, 9, 5, p.wash3, r, () => 0.8, { step: 14 });
    } else if (kind === 2) {
      // The pilcrow: a big belly and two legs.
      const body: Pt[] = [[150, -250], [150, -214], [112, -214], [112, 262], [70, 262], [70, -214], [30, -214], [30, 262], [-12, 262], [-12, 10], ...curvePts([[-12, 10], [-120, -8], [-172, -120], [-120, -232], [-12, -250]], 10)];
      twice(body, white);
      hatch(c, -150, -200, -16, 0, 0.9, 13, 6, p.wash3, r, (x, y) => (Math.hypot((x + 20) / 140, (y + 120) / 120) > 0.62 ? 0.9 : 0), { step: 16 });
    } else {
      // The section mark: two hooks that hold each other.
      const hook = (k: 1 | -1): Pt[] => curvePts([[96 * k, -196 * k], [30 * k, -262 * k], [-88 * k, -226 * k], [-96 * k, -130 * k], [10 * k, -52 * k], [104 * k, 24 * k], [70 * k, 92 * k], [-20 * k, 74 * k]], 12);
      for (const k of [1, -1] as const) stroke(c, hook(k).map((v) => [v[0] + 16, v[1] + 18] as Pt), 50, p.wash2, r, { taper: 0.03 });
      for (const k of [1, -1] as const) { stroke(c, hook(k), 56, F, r, { taper: 0.03, vary: 0.2 }); stroke(c, hook(k), 47, white, r, { taper: 0.03, vary: 0.2 }); }
      for (const k of [1, -1]) { c.fillStyle = F; c.beginPath(); c.arc(92 * k, -188 * k, 36, 0, 7); c.fill(); c.fillStyle = white; c.beginPath(); c.arc(92 * k, -188 * k, 31, 0, 7); c.fill(); }
    }
    c.restore();
    // The rule of the notes, and three lines nobody reads.
    const y = s.y + 306;
    stroke(c, [[s.x - 190, y], [s.x + 40, y + 2]], 4, F, r, { taper: 0.02 });
    for (let k = 0; k < 3; k++) for (let x = s.x - 190; x < s.x + 200 - k * 60; ) { const w = r.range(22, 70); line(c, x, y + 30 + k * 26, x + w, y + 30 + k * 26 + r.range(-1, 1), 7, p.wash2, r); x += w + 14; }
    yield;
  }
}

function* abyss(o: Room): Generator<void> {
  const { c, p, r, W, H } = o;
  // Ribs of something that was here before the station.
  const y0 = H * 0.2;
  stroke(c, curvePts([[W * 0.08, y0 + 160], [W * 0.4, y0 - 120], [W * 0.92, y0 + 60]], 40), 26, p.wash3, r, { taper: 0.2, wob: 2 });
  for (let i = 0; i < 11; i++) {
    const u = 0.14 + i * 0.07;
    const x = W * (0.08 + u * 0.84);
    const y = y0 + 160 * (1 - u) * (1 - u) - 240 * u * (1 - u) + 60 * u * u;
    const l = 300 + Math.sin(u * Math.PI) * 330;
    stroke(c, curvePts([[x, y], [x - 120, y + l * 0.35], [x - 60, y + l]], 20), 19, p.wash2, r, { taper: 0.05, taperEnd: 0.6, wob: 1.5 });
    stroke(c, curvePts([[x + 7, y], [x - 110, y + l * 0.35], [x - 56, y + l]], 20), 3, p.far, r, { taper: 0.1 });
  }
  yield;
}

/** The painted sky: a moon with its struts, cardboard stars on threads, and the chart that says where to hang them. */
function* sky(o: Room): Generator<void> {
  const { c, p, r, W, H } = o;
  const white = mix(p.paper, '#ffffff', 0.4);
  const F = p.far;
  const points = (x: number, y: number, R: number, n: number, k: number, turn: number): Pt[] => Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2 + turn; const d = R * (i % 2 ? k : 1); return [x + Math.cos(a) * d, y + Math.sin(a) * d] as Pt; });
  // Never beside a star she can hold on to.
  const starry = (x: number, y: number): boolean => { for (let dr = -4; dr <= 4; dr++) for (let dc = -4; dc <= 4; dc++) if (tileAt(o.g, o.a.col0 + Math.floor(x / T) + dc, o.a.row0 + Math.floor(y / T) + dr) === TileType.STAR) return true; return false; };
  // The chart: small stars joined by ruled lines, from one end of the room to the other.
  let last: Pt | null = null;
  for (let x = r.range(60, 200); x < W; x += r.range(170, 330)) {
    const q: Pt = [x, H * r.range(0.16, 0.72)];
    if (starry(q[0], q[1])) continue;
    if (last && r.chance(0.82)) for (let u = 0.08; u < 0.9; u += 0.09) line(c, last[0] + (q[0] - last[0]) * u, last[1] + (q[1] - last[1]) * u, last[0] + (q[0] - last[0]) * (u + 0.05), last[1] + (q[1] - last[1]) * (u + 0.05), 2.4, p.wash3, r);
    shape(c, points(q[0], q[1], r.range(13, 22), 5, 0.42, 0), white, 2.6, p.wash3, r);
    last = q;
  }
  yield;
  const big = spots(o, 9, 8, 26, 0.42);
  for (let i = 0; i < big.length; i++) {
    const s = big[i];
    if (i % 2 === (o.a.cols % 2)) {
      // The moon, flat, seen a little from behind its own light: a face somebody has painted twice.
      const R = 232;
      const cres = [...arcPts(s.x, s.y, R, R, 0.75, 5.53, 34), ...arcPts(s.x + 92, s.y, R * 0.78, R * 0.8, 5.35, 0.93, 28)];
      for (const [k, e] of [[-0.3, 60], [0.3, 60]] as const) line(c, s.x + k * R - 60, 0, s.x + k * R - 60 + e * 0.1, s.y - R * 0.82, 2.6, F, r);
      flat(c, cres.map((q) => [q[0] + 18, q[1] + 20] as Pt), p.wash2);
      shape(c, cres, white, 4.6, F, r);
      c.save();
      c.beginPath();
      cres.forEach((q) => c.lineTo(q[0], q[1]));
      c.clip();
      hatch(c, s.x - R, s.y - R, s.x + 60, s.y + R, 0.7, 11, 6, p.wash3, r, (x, y) => Math.hypot(x - s.x, y - s.y) / R * 1.9 - 1.1, { step: 16 });
      c.restore();
      const ex = s.x - R * 0.56;
      stroke(c, curvePts([[ex - 34, s.y - 44], [ex, s.y - 28], [ex + 32, s.y - 46]], 8), 6, F, r, { taper: 0.2 });
      for (let k = -1; k < 2; k++) line(c, ex + k * 15, s.y - 32, ex + k * 20, s.y - 12, 3, F, r);
      stroke(c, curvePts([[ex + 40, s.y + 6], [ex + 70, s.y + 34], [ex + 38, s.y + 46]], 8), 4.6, F, r, { taper: 0.1 });
      stroke(c, curvePts([[ex - 10, s.y + 92], [ex + 28, s.y + 106], [ex + 58, s.y + 86]], 8), 6, F, r, { taper: 0.2 });
      c.fillStyle = p.wash2;
      c.beginPath();
      c.arc(ex - 34, s.y + 40, 26, 0, 7);
      c.fill();
    } else {
      // Armillary rings, with a star where the world should be.
      for (const [k, rx] of [[0.3, 300], [-0.5, 246], [1.1, 196]] as const) {
        c.save();
        c.translate(s.x, s.y);
        c.rotate(k);
        stroke(c, arcPts(0, 0, rx, rx * 0.42, 0, 6.35, 70), 17, F, r, { taper: 0 });
        stroke(c, arcPts(0, 0, rx, rx * 0.42, 0, 6.35, 70), 10, white, r, { taper: 0 });
        for (let d = 0; d < 40; d++) { const a = (d / 40) * Math.PI * 2; line(c, Math.cos(a) * (rx - 5), Math.sin(a) * (rx * 0.42 - 5), Math.cos(a) * (rx + 5), Math.sin(a) * (rx * 0.42 + 5), d % 5 ? 1.4 : 3, F, r); }
        c.restore();
      }
      line(c, s.x, 0, s.x, s.y - 90, 2.6, F, r);
      const st = points(s.x, s.y, 92, 5, 0.46, 0.08);
      flat(c, st.map((q) => [q[0] + 10, q[1] + 12] as Pt), p.wash3);
      shape(c, st, white, 4.4, F, r);
      for (let k = 0; k < 5; k++) line(c, s.x, s.y, st[k * 2][0], st[k * 2][1], 2, p.wash3, r);
    }
    yield;
    // Its neighbours, on their threads.
    for (const [dx, dy, R] of [[-420, -60, 44], [380, 40, 56], [520, -120, 34]] as const) {
      const x = s.x + dx + r.range(-30, 30);
      const y = Math.max(70, s.y + dy + r.range(-40, 40));
      if (starry(x, y)) continue;
      line(c, x, 0, x, y - R, 2, p.wash3, r);
      const st = points(x, y, R, 5, 0.45, r.range(-0.2, 0.2));
      flat(c, st.map((q) => [q[0] + 7, q[1] + 8] as Pt), p.wash2);
      shape(c, st, dx > 400 ? p.wash1 : white, 3.4, F, r);
    }
    yield;
  }
}

const SCENES: Record<number, (o: Room) => Generator<void>> = { 0: fall, 1: lab, 2: margin, 3: core, 4: outside, 5: foundry, 6: plant, 7: archives, 8: notes, 9: abyss, 10: quay, 11: sky };
