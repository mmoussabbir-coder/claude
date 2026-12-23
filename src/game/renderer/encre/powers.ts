// Powers and devices in the notebook's hand (when and where: ../powers.ts). The rules of the page hold here too:
// white under a black line helps her, red kills and nothing else does, thin ink only informs.

import type { Powers, Spot } from '../powers';
import { arcPts, INK, noise1, PAGES, RED, Rng, shape, stroke, strokePath, WHITE, type Ctx, type Page, type Pt } from './ink';
import { drawNova } from './nova';
import { drawRopeTo, keycap } from './objects';
import { take } from './sprites';

let page: Page = PAGES[0];
/** The paper everything is drawn on now. */
export const usePage = (p: Page): void => void (page = p);
export const pageNow = (): Page => page;

const TAU = Math.PI * 2;
/** Several strokes of one colour in one go. */
function strokes(c: Ctx, col: string, list: ReadonlyArray<readonly [Pt[], number]>, r: Rng, taper = 0.1, taperEnd = taper): void {
  c.fillStyle = col;
  c.beginPath();
  for (const [pts, w] of list) strokePath(c, pts, w, r, { taper, taperEnd, wob: 0.6 });
  c.fill();
}
/** White paint with the black of the pen round it. */
function painted(c: Ctx, list: ReadonlyArray<readonly [Pt[], number]>, seed: number, taper = 0.1, taperEnd = taper, paint = WHITE): void {
  strokes(c, INK, list.map(([p, w]) => [p, w + 4.4] as const), new Rng(seed), taper, taperEnd);
  strokes(c, paint, list, new Rng(seed), taper, taperEnd);
}
/** Short strokes one after the other from a to b, walking that way. */
function walk(a: Spot, b: Spot, step: number, len: number, speed: number, w: number, skip = 30): Array<readonly [Pt[], number]> {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy) || 1;
  const out: Array<readonly [Pt[], number]> = [];
  for (let q = skip + (((speed % step) + step) % step); q < d - skip; q += step) {
    const e = Math.min(d - skip, q + len);
    out.push([[[a.x + (dx / d) * q, a.y + (dy / d) * q], [a.x + (dx / d) * e, a.y + (dy / d) * e]], w]);
  }
  return out;
}
/** Barbs of the pen on a line: they say which way it pulls. */
function barbs(a: Spot, b: Spot, step: number, size: number, speed: number, w: number, skip: number): Array<readonly [Pt[], number]> {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy) || 1;
  const ux = dx / d;
  const uy = dy / d;
  const out: Array<readonly [Pt[], number]> = [];
  for (let q = skip + (((speed % step) + step) % step); q < d - skip; q += step) {
    const x = a.x + ux * q;
    const y = a.y + uy * q;
    out.push([[[x - ux * size - uy * size, y - uy * size + ux * size], [x, y], [x - ux * size + uy * size, y - uy * size - ux * size]], w]);
  }
  return out;
}

export const ENCRE_POWERS: Powers = {
  // Sketched and not inked: the draft of somebody.
  figure(c, x, y, facing, grav, time) {
    drawNova(c, x, y, { facing, flip: grav, tilt: 0, state: 'idle', run: 0, vx: 0, vy: 0, sx: 1, sy: 1, dash: false, charge: false, time: 0, take: take(time), line: page.ink, lw: 0.8 }, page.paper);
  },
  clock(c, x, y, left, last, time) {
    shape(c, arcPts(x, y, 14, 14, 0, 6.2, 22), WHITE, last && Math.floor(time * 8) % 2 ? 5.4 : 3.2, INK, new Rng(4 + take(time)), 0.6);
    // What is gone is inked over.
    if (left < 0.99) {
      c.fillStyle = INK;
      c.beginPath();
      c.moveTo(x, y);
      c.arc(x, y, 11.5, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - left));
      c.fill();
    }
    strokes(c, INK, [[[[x, y - 14], [x, y - 20]], 4]], new Rng(2), 0);
  },
  key: (c, x, y, label) => keycap(c, x, y, label),
  invite(c, x, y, up, time) {
    const b = Math.sin(time * 3.2 + x) * 3;
    // An hourglass: it will hold on for a while.
    const p: Pt[] = [[-8, -11], [8, -11], [1.4, 0], [8, 11], [-8, 11], [-1.4, 0]];
    shape(c, p.map(([px, py]): Pt => [x + px, y + up * (6 + b) + py]), WHITE, 2.8, INK, new Rng(5), 0.5);
    strokes(c, INK, [[[[x - 10, y + up * (6 + b) - 12], [x + 10, y + up * (6 + b) - 12]], 3.4], [[[x - 10, y + up * (6 + b) + 12], [x + 10, y + up * (6 + b) + 12]], 3.4]], new Rng(6), 0);
  },
  pair(c, a, b, held, time) {
    const mid: Pt = [(a.x + b.x) / 2, Math.min(a.y, b.y) - 40];
    const pts: Pt[] = [];
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      pts.push([(1 - u) ** 2 * a.x + 2 * u * (1 - u) * mid[0] + u * u * b.x, (1 - u) ** 2 * a.y + 2 * u * (1 - u) * mid[1] + u * u * b.y]);
    }
    if (held) painted(c, [[pts, 4]], 3, 0);
    else strokes(c, page.ink, pts.flatMap((q, i) => (i % 2 && i < 24 ? [[[q, pts[i + 1]], 3] as const] : [])), new Rng(3 + take(time)));
    for (const s of [a, b]) shape(c, arcPts(s.x, s.y, 8, 8, 0, 6.2, 16), held ? WHITE : page.paper, 3, page.ink, new Rng(7), 0.5);
  },
  track(c, x, y, r, a0, a1, at) {
    const rail = arcPts(x, y, r, r, a0, a1, Math.max(16, Math.round((r * (a1 - a0)) / 14)));
    strokes(c, page.ink, [[rail, 2.4]], new Rng(Math.round(x)), 0);
    const ticks: Array<readonly [Pt[], number]> = [];
    const n = Math.round((r * (a1 - a0)) / 38);
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      ticks.push([[[x + Math.cos(a) * (r - 5), y + Math.sin(a) * (r - 5)], [x + Math.cos(a) * (r + 5), y + Math.sin(a) * (r + 5)]], 2]);
    }
    strokes(c, page.ink, ticks, new Rng(9), 0);
    strokes(c, page.ink, [[[[x, y], [at.x, at.y]], 5]], new Rng(11), 0);
    shape(c, arcPts(x, y, 10, 10, 0, 6.2, 18), page.paper, 5, page.ink, new Rng(12), 0.5);
  },
  slow(c, x, y, left, time) {
    // Sixteen strokes round her, struck off one by one.
    const on: Array<readonly [Pt[], number]> = [];
    const off: Array<readonly [Pt[], number]> = [];
    for (let i = 0; i < 16; i++) {
      const a = -Math.PI / 2 + (i / 16) * TAU;
      const go = i / 16 >= 1 - left;
      const r0 = go ? 56 : 60;
      const r1 = go ? (i % 4 ? 67 : 73) : 64;
      (go ? on : off).push([[[x + Math.cos(a) * r0, y + Math.sin(a) * r0], [x + Math.cos(a) * r1, y + Math.sin(a) * r1]], go ? 4 : 2]);
    }
    strokes(c, page.ink, off, new Rng(1), 0);
    painted(c, on, 2 + take(time), 0);
  },
  slowed(c, x, y, r, time) {
    const list: Array<readonly [Pt[], number]> = [];
    for (let i = 0; i < 4; i++) list.push([arcPts(x, y, r, r, i * 1.571 - time * 0.5, i * 1.571 - time * 0.5 + 0.7, 7), 3]);
    painted(c, list, 5, 0.2);
  },
  frozen(c, x, y, r) {
    const list: Array<readonly [Pt[], number]> = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + 0.2;
      const l = 7 + ((i * 7) % 5) * 2;
      list.push([[[x + Math.cos(a) * (r - 6), y + Math.sin(a) * (r - 6)], [x + Math.cos(a) * (r + l), y + Math.sin(a) * (r + l)]], 7]);
    }
    painted(c, list, 8, 0, 0.9);
  },
  spotted(c, x, y, r, k) {
    const list: Array<readonly [Pt[], number]> = [];
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI / 2 + (i / 9) * TAU;
      const r0 = r + k * 20;
      list.push([[[x + Math.cos(a) * r0, y + Math.sin(a) * r0], [x + Math.cos(a) * (r0 + 16 * (1 - k * 0.6)), y + Math.sin(a) * (r0 + 16 * (1 - k * 0.6))]], 5 * (1 - k * 0.6)]);
    }
    strokes(c, RED, list, new Rng(3), 0.05, 0.7);
  },
  told(c, x, y, time) {
    const r = new Rng(3 + take(time));
    for (const [col, w] of [[WHITE, 6], [RED, 0]] as const) {
      stroke(c, [[x + 1, y - 13], [x - 1, y + 3]], 6 + w, col, r, { taper: 0, taperEnd: w ? 0 : 0.4, wob: 0.4 });
      c.beginPath();
      c.arc(x - 1, y + 11, 3.4 + w / 2, 0, TAU);
      c.fill();
    }
  },
  relay: (c, a, b, time) => strokes(c, RED, walk(a, b, 24, 13, time * 90, 3.4, 26), new Rng(6), 0.15),
  drag(c, a, b, strength, time) {
    strokes(c, RED, barbs(a, b, 30, 8 + strength * 4, time * 190, 3 + strength * 2, 30), new Rng(6), 0.3);
    strokes(c, RED, [[[[a.x, a.y], [b.x, b.y]], 1.6]], new Rng(7), 0);
  },
  sling(c, pts, ink) {
    const line = pts.map((p): Pt => [p.x, p.y]);
    painted(c, [[line, 11]], 4, 0.05, 0.95, ink ?? WHITE);
  },
  shot(c, x, y, vx, vy, r) {
    const s = Math.hypot(vx, vy) || 1;
    stroke(c, [[x + (vx / s) * r, y + (vy / s) * r], [x - (vx / s) * 40, y - (vy / s) * 40]], r * 2.2, RED, new Rng(3), { taper: 0.05, taperEnd: 0.8, wob: 0 });
  },
  bolt(c, b) {
    const s = Math.hypot(b.vx, b.vy) || 1;
    painted(c, [[[[b.x + (b.vx / s) * 12, b.y + (b.vy / s) * 12], [b.x - (b.vx / s) * 42, b.y - (b.vy / s) * 42]], 9]], 3, 0.1, 0.9);
  },
  wave(c, w) {
    const k = Math.min(1, w.alpha);
    if (w.floorOnly) {
      // A breaker running along the floor.
      const d = w.dirX ?? 1;
      const at = (q: ReadonlyArray<Pt>): Pt[] => q.map(([px, py]): Pt => [w.x + d * px, w.y + py]);
      const body = at([[-34, 2], [-22, -12], [-8, -34], [8, -42], [20, -36], [22, -28], [12, -28], [8, -18], [13, 2]]);
      shape(c, body, RED, 0, null, new Rng(3), 1.4);
      strokes(c, page.ink, [[at([[-46, 0], [-30, -14], [-15, -36], [6, -50]]), 3]], new Rng(4), 0.3);
      return;
    }
    // It pushes; only the lethal ones are red.
    const col = w.lethal ? RED : page.ink;
    const seed = Math.round(w.maxR);
    for (const [r, weight] of [[w.r, 6], [w.r - 13, 2.4]] as const) {
      if (r < 6) continue;
      const n = 40;
      const pts: Pt[] = [];
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * TAU;
        const q = r * (1 + noise1((i % n) * 0.9, seed) * 0.025);
        pts.push([w.x + Math.cos(a) * q, w.y + Math.sin(a) * q]);
      }
      stroke(c, pts, weight * (0.35 + 0.65 * k), col, new Rng(seed), { taper: 0, wob: 0, vary: 0.5 });
    }
  },
  thread(c, a, b) {
    c.save();
    c.strokeStyle = page.ink;
    c.lineWidth = 2.8;
    c.lineCap = 'round';
    c.setLineDash([1, 9]);
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 + 12, b.x, b.y);
    c.stroke();
    c.restore();
  },
  lock(c, x, y, k) {
    const turned = Math.max(0, (k - 0.58) / 0.42);
    const r = 24 + turned * 14;
    painted(c, [0, 1, 2, 3].map((i) => [arcPts(x, y, r, r, i * 1.571 + turned * 2, i * 1.571 + turned * 2 + 0.9, 8), 4 * (1 - turned * 0.6)] as const), 4, 0.2);
  },
  cold(c, x, y, r, flash) {
    // One loaded brush of white, thrown round in a single gesture: it thins as it dries.
    const w = 13 * flash;
    painted(c, [0, 1, 2].map((i) => [arcPts(x, y, r, r, i * 2.094 + 0.2, i * 2.094 + 2.2, 30), w] as const), 6, 0.25);
    const list: Array<readonly [Pt[], number]> = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU + 0.1;
      const l = 12 + ((i * 5) % 7) * 4;
      list.push([[[x + Math.cos(a) * (r - 8), y + Math.sin(a) * (r - 8)], [x + Math.cos(a) * (r - 8 - l), y + Math.sin(a) * (r - 8 - l)]], 5 * flash]);
    }
    strokes(c, page.ink, list, new Rng(9), 0.05, 0.9);
  },
  thaw(c, x, y, left) {
    // A flake that loses its arms.
    const list: Array<readonly [Pt[], number]> = [];
    const n = Math.max(1, Math.ceil(left * 6));
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (i / 6) * TAU;
      const [u, v] = [Math.cos(a), Math.sin(a)];
      list.push([[[x, y], [x + u * 15, y + v * 15]], 3.6]);
      list.push([[[x + u * 9 - v * 5 + u * 4, y + v * 9 + u * 5 + v * 4], [x + u * 8, y + v * 8], [x + u * 9 + v * 5 + u * 4, y + v * 9 - u * 5 + v * 4]], 2.4]);
    }
    painted(c, list, 3 + (Math.floor(left * 12) % 2), 0.05);
  },
  grind(c, x, y, grav, time) {
    const r = Math.floor(time * 20) % 5;
    const list: Array<readonly [Pt[], number]> = [];
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (0.08 + (i / 6) * 0.84);
      const l = 12 + ((i * 3 + r * 2) % 5) * 5;
      list.push([[[x + Math.cos(a) * 12, y + grav * Math.sin(a) * 4], [x + Math.cos(a) * (12 + l), y + grav * Math.sin(a) * (4 + l * 0.7)]], 4]);
    }
    painted(c, list, r, 0.05, 0.9);
  },
  pogo(c, x, y, grav, k, ink) {
    // The swing of the foot, one brush stroke.
    const r = 30 + k * 10;
    const pts = arcPts(x, y - grav * 16, r, r * 0.95, 0.12 * Math.PI, 0.88 * Math.PI, 14).map(([px, py]): Pt => [px, grav > 0 ? py : 2 * (y - grav * 16) - py]);
    painted(c, [[pts, 12 * (1 - k)]], 5, 0.45, 0.45, ink ?? WHITE);
  },
  slam(c, x, y, grav, time) {
    const r = new Rng(Math.floor(time * 30));
    const list: Array<readonly [Pt[], number]> = [];
    for (let i = -2; i <= 2; i++) {
      const a = r.range(30, 46) + (i ? 0 : 8);
      list.push([[[x + i * 11, y - grav * a], [x + i * 11, y - grav * (a + r.range(60, 120))]], r.range(3, 6)]);
    }
    strokes(c, page.ink, list, r, 0.02, 0.9);
    painted(c, [[[[x - 22, y + grav * 34], [x, y + grav * 50], [x + 22, y + grav * 34]], 6]], 4, 0.4);
  },
  slide(c, x, y, grav, time) {
    const r = new Rng(Math.floor(time * 14));
    strokes(c, page.ink, [0, 1, 2].map((i) => [[[x + r.range(-3, 3), y - grav * (6 + i * 14)], [x + r.range(-3, 3), y - grav * (16 + i * 14 + r.range(0, 9))]], 3.4 - i * 0.7] as const), r, 0.05, 0.7);
  },
  magnet(c, x, y, pull, to, time) {
    if (to) {
      const list = pull ? barbs(to, { x, y }, 34, 9, time * 120, 4.4, 34) : barbs({ x, y }, to, 34, 9, time * 120, 4.4, 34);
      strokes(c, page.ink, [[[[x, y], [to.x, to.y]], 2]], new Rng(3), 0);
      painted(c, list, 4, 0.2);
      return;
    }
    const u = (time * 1.6) % 1;
    const list: Array<readonly [Pt[], number]> = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.39;
      const r = pull ? 74 - u * 24 : 50 + u * 24;
      const s = pull ? 8 : -8;
      const [cx, cy] = [x + Math.cos(a) * r, y + Math.sin(a) * r];
      const at = (o: number, q: number): Pt => [cx + Math.cos(a) * o - Math.sin(a) * q, cy + Math.sin(a) * o + Math.cos(a) * q];
      list.push([[at(s, -8), at(0, 0), at(s, 8)], 4 * Math.min(1, u * 5, (1 - u) * 4)]);
    }
    painted(c, list, 5, 0.2);
  },
  rope: (c, a, b) => drawRopeTo(c, a.x, a.y, b.x, b.y, page.paper),
  arrive(c, x, y, left) {
    // Brush strokes coming down from the top of the page, ending where she stands.
    painted(c, [-1, 0, 1].map((i) => [[[x + i * 20, y - 260 + (1 - left) * 200], [x + i * 20, y - 34 + Math.abs(i) * 14]], (i ? 6 : 10) * left] as const), 6, 0.7, 0.1);
    painted(c, [[arcPts(x, y + 24, 34 * (1.4 - left * 0.4), 8, 0.1, 6.1, 26), 3 * left]], 7, 0.3);
  },
  splash(c, x, y, r, left) {
    const list: Array<readonly [Pt[], number]> = [[arcPts(x, y, r, r * 0.3, 3.3, 6.1, 16), 5 * left], [arcPts(x, y, r, r * 0.3, 0.3, 2.8, 16), 5 * left]];
    if (r > 20) list.push([arcPts(x, y, r * 0.55, r * 0.17, 3.5, 5.9, 10), 3.4 * left]);
    for (const s of [-1, -0.4, 0.35, 1]) list.push([[[x + s * r * 0.7, y - 6 - r * (0.3 + 0.3 * (1 - Math.abs(s)))], [x + s * r * 0.9, y - 14 - r * (0.5 + 0.4 * (1 - Math.abs(s)))]], 4 * left]);
    painted(c, list, 4, 0.2);
  },
  link(c, a, b, k) {
    strokes(c, page.ink, walk(a, b, 20, 10, 0, 2.6 * (1 - k * 0.7), 12), new Rng(3));
    const [x, y] = [a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k];
    shape(c, arcPts(x, y, 7, 7, 0, 6.2, 14), WHITE, 3, INK, new Rng(3), 0.4);
  },
  warp(c, x, y, into, k) {
    const r = into ? 46 * (1 - k) + 6 : 10 + k * 46;
    const spin = (into ? 1 : -1) * k * 3;
    painted(c, [0, 1, 2].map((i) => [[...Array(9)].map((_, j): Pt => {
      const a = i * 2.094 + spin + j * 0.2;
      return [x + Math.cos(a) * r * (0.45 + j * 0.07), y + Math.sin(a) * r * (0.45 + j * 0.07)];
    }), 7 * (1 - k * 0.7)] as const), 5, 0.6, 0.1);
  },
  current(c, p, time) {
    // Carried by the current: she is only a line of ink.
    const s = p.teslaSurf;
    if (!s) return;
    for (const [len, w, col] of [[60, 16, WHITE], [52, 8, INK]] as const) stroke(c, [[p.x - s.dirX * len, p.y - s.dirY * len], [p.x, p.y]], w, col, new Rng(Math.floor(time * 20) % 4), { taper: 0.6, taperEnd: 0.05, wob: 4 });
  },
  hurt(c, w, h, dx, _dy, k) {
    // The red pen, along the edge it came from.
    const r = new Rng(7);
    const left = dx < 0;
    for (let i = 0; i < 5; i++) {
      const y = h * (0.1 + i * 0.2) + r.range(-20, 20);
      const l = (70 + r.next() * 120) * k;
      stroke(c, [[left ? -8 : w + 8, y], [left ? l : w - l, y + r.range(-26, 26)]], 26 * k, RED, r, { taper: 0, taperEnd: 0.9, wob: 2 });
    }
  },
};
