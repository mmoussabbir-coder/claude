// The title page. DOUBLURE is built like the station: black masses cut open on small rooms. Under it, on one
// floor, the earlier drafts of Nova, each struck out; and the last one, painted, holding the rope.

import { wornCostume } from '../../doublure/wardrobe';
import { hatch, line, mix, PAGES, Rng, stroke, strokePath, write, type Ctx, type Pt } from './ink';
import { drawNova, type Pose } from './nova';
import { drawRopeTo } from './objects';
import { drawChamber } from './rooms';

const page = PAGES[3];
/** Letters on a 0..100 square; each is a list of closed shapes. Stems are 34 wide. */
const S = 34;
const LETTERS: Record<string, { w: number; p: Pt[][]; rooms: Array<[number, number, number, number]>; hole?: Pt[][] }> = {
  R: { w: 100, p: [[[0, 0], [82, 0], [100, 14], [100, 48], [84, 60], [100, 100], [62, 100], [48, 64], [S, 64], [S, 100], [0, 100]]], hole: [[[S, 24], [66, 24], [66, 42], [S, 42]]], rooms: [[6, 6, 50, 14], [6, 28, 22, 28], [6, 62, 22, 33]] },
  D: { w: 98, p: [[[0, 0], [74, 0], [98, 20], [98, 80], [74, 100], [0, 100]]], hole: [[[S, 27], [62, 27], [62, 73], [S, 73]]], rooms: [[6, 6, 50, 15], [6, 30, 22, 30], [6, 78, 50, 16]] },
  O: { w: 100, p: [[[18, 0], [82, 0], [100, 18], [100, 82], [82, 100], [18, 100], [0, 82], [0, 18]]], hole: [[[S, 28], [66, 28], [66, 72], [S, 72]]], rooms: [[24, 6, 52, 16], [6, 34, 22, 32], [72, 34, 22, 32], [24, 79, 52, 15]] },
  U: { w: 98, p: [[[0, 0], [S, 0], [S, 72], [64, 72], [64, 0], [98, 0], [98, 84], [82, 100], [16, 100], [0, 84]]], rooms: [[6, 6, 22, 28], [6, 40, 22, 26], [70, 6, 22, 40], [22, 79, 54, 15]] },
  B: { w: 98, p: [[[0, 0], [78, 0], [94, 13], [94, 38], [84, 49], [98, 61], [98, 86], [82, 100], [0, 100]]], hole: [[[S, 23], [62, 23], [62, 39], [S, 39]], [[S, 60], [64, 60], [64, 77], [S, 77]]], rooms: [[6, 6, 46, 13], [6, 28, 22, 32], [6, 82, 50, 13]] },
  L: { w: 84, p: [[[0, 0], [S, 0], [S, 72], [84, 72], [84, 100], [0, 100]]], rooms: [[6, 6, 22, 24], [6, 36, 22, 30], [6, 78, 44, 16]] },
  E: { w: 88, p: [[[0, 0], [88, 0], [88, 26], [S, 26], [S, 38], [74, 38], [74, 61], [S, 61], [S, 74], [88, 74], [88, 100], [0, 100]]], rooms: [[6, 6, 46, 14], [6, 30, 22, 38], [6, 79, 46, 15]] },
};
const WORD = 'DOUBLURE';
const GAP = 11;

export interface TitleLayout {
  /** One design pixel, and the size of the page in design pixels (at least 1280 x 720). */
  u: number;
  W: number;
  H: number;
}
export function titleLayout(w: number, h: number): TitleLayout {
  const u = Math.min(w / 1280, h / 720);
  return { u, W: w / u, H: h / u };
}

const FLOOR = 74;
const TOP = 62;
const TALL = 224;
let kept: { key: string; cv: HTMLCanvasElement; hook: Pt } | null = null;

const pose = (o: Partial<Pose>): Pose => ({ facing: 1, flip: 1, tilt: 0, state: 'idle', run: 0, vx: 0, vy: 0, sx: 1, sy: 1, dash: true, charge: false, time: 0, take: 0, ...o });

function trace(c: Ctx | Path2D, q: readonly Pt[]): void {
  q.forEach((v, i) => (i ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1])));
  c.closePath();
}

function bake(c: Ctx, W: number, H: number): Pt {
  const r = new Rng('title');
  c.fillStyle = page.paper;
  c.fillRect(0, 0, W, H);
  const total = [...WORD].reduce((s, l) => s + LETTERS[l].w, 0) + GAP * (WORD.length - 1);
  const kx = (W - 96) / total;
  const ky = TALL / 100;
  const all = new Path2D();
  const put: Array<{ x: number; l: (typeof LETTERS)[string]; at: (q: Pt) => Pt }> = [];
  let x = 48;
  for (const ch of WORD) {
    const l = LETTERS[ch];
    const x0 = x;
    // No two letters stand quite at the same height.
    const dy = r.range(-5, 5);
    const at = (q: Pt): Pt => [x0 + q[0] * kx, TOP + dy + q[1] * ky];
    for (const s of l.p) trace(all, s.map(at));
    for (const s of l.hole ?? []) trace(all, s.map(at));
    put.push({ x: x0, l, at });
    x += (l.w + GAP) * kx;
  }
  // Their shadow on the page, as in the rooms.
  hatch(c, 0, TOP - 10, W, TOP + TALL + 70, Math.atan2(0.77, 0.64), 6.4, 3.4, mix(page.far, page.ink, 0.35), r, (qx, qy) => {
    const m = c.getTransform();
    const hit = (d: number) => c.isPointInPath(all, (qx - 0.64 * d) * m.a, (qy - 0.77 * d) * m.a, 'evenodd');
    if (hit(0)) return 0;
    for (let d = 4; d <= 54; d += 5) if (hit(d)) return 1 - d / 110;
    return 0;
  }, { step: 5, wob: 0.6, lift: 0.01 });
  c.fillStyle = page.ink;
  c.fill(all, 'evenodd');
  for (const { l, at } of put) {
    c.fillStyle = page.ink;
    c.beginPath();
    for (const s of [...l.p, ...(l.hole ?? [])]) {
      const q = s.map(at);
      q.forEach((v, i) => strokePath(c, [v, q[(i + 1) % q.length]], 4, r, { taper: 0, wob: 1.1, vary: 0.5 }));
    }
    c.fill();
    for (const [i, [rx, ry, rw, rh]] of l.rooms.entries()) {
      const [ax, ay] = at([rx, ry]);
      const w = rw * kx;
      const h = rh * ky;
      const s = 0.4;
      c.save();
      c.translate(ax, ay);
      c.scale(s, s);
      drawChamber(c, page, 3, 0, 0, w / s, h / s, (i + Math.round(ax)) % 3 === 0 ? 1 : 0.35, r);
      c.restore();
    }
  }
  // The rest of the name is in her hand.
  write(c, 'La', 60, 58, 84, '#d9261c', { rot: -0.06, weight: 3.2 });

  // One floor for everybody.
  const fy = H - FLOOR;
  c.fillStyle = page.ink;
  c.fillRect(0, fy, W, FLOOR);
  c.beginPath();
  strokePath(c, [[-10, fy + 1], [W + 10, fy + 1]], 5, r, { taper: 0, wob: 1.2 });
  c.fill();
  line(c, 0, fy + 11, W, fy + 11, 1.6, page.reserveDim, r, { taper: 0, wob: 0.6 });

  // The drafts.
  const first = 410;
  const n = Math.max(5, Math.floor((W - 250 - first) / 100));
  const step = (W - 240 - first) / n;
  const states = ['idle', 'jump', 'idle', 'skid', 'idle', 'fall', 'run', 'idle'];
  for (let i = 0; i < n; i++) {
    const px = first + i * step + r.range(-5, 5);
    const s = 1.92;
    c.save();
    c.translate(px, fy - 23.6 * s);
    c.scale(s, s);
    drawNova(c, 0, 0, pose({ line: page.far, state: states[i % states.length], run: 1.1, take: i % 3 }), page.paper);
    c.restore();
    const cy = fy - 58;
    const a = r.range(-0.12, 0.12);
    stroke(c, [[px - 42, cy + 46 + a * 40], [px, cy + r.range(-6, 6)], [px + 44, cy - 50 - a * 40]], 9, '#d9261c', r, { taper: 0.06, taperEnd: 0.4, wob: 2.4, vary: 0.45 });
    write(c, `n° ${i + 1}`, px - 14, fy - 122, 26, page.far, { rot: r.range(-0.08, 0.05), weight: 0.5 });
  }
  // Where her rope is tied: the foot of the last letter.
  const y = put[put.length - 1];
  return y.at([64, 99]);
}

export function renderTitle(ctx: Ctx, w: number, h: number, time: number): void {
  const { u, W, H } = titleLayout(w, h);
  const k = ctx.getTransform().a * u;
  const ready = document.fonts.check('30px "La Belle Aurore"');
  if (!ready) void document.fonts.load('30px "La Belle Aurore"');
  const key = `${Math.round(W)}x${Math.round(H)}|${k.toFixed(3)}|${ready}`;
  if (!kept || kept.key !== key) {
    const cv = document.createElement('canvas');
    cv.width = Math.ceil(W * k);
    cv.height = Math.ceil(H * k);
    const c = cv.getContext('2d')!;
    c.scale(k, k);
    kept = { key, cv, hook: bake(c, W, H) };
  }
  ctx.save();
  ctx.scale(u, u);
  ctx.drawImage(kept.cv, 0, 0, kept.cv.width / k, kept.cv.height / k);
  // The last one. She breathes, looks about, and holds on.
  const s = 2.7;
  const nx = kept.hook[0] - 19 * s + Math.sin(time * 0.9) * 1.5;
  const ny = H - FLOOR - 23.6 * s;
  drawRopeTo(ctx, kept.hook[0], kept.hook[1], nx + 19.6 * s, ny - 24 * s, page.paper);
  ctx.save();
  ctx.translate(nx, ny);
  ctx.scale(s, s);
  drawNova(ctx, 0, 0, pose({ time, state: 'hold', take: Math.floor(time * 3) % 3, robe: wornCostume() }), page.paper);
  ctx.restore();
  ctx.restore();
}
