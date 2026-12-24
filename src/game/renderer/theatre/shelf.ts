// What the painters of the second, third and fourth chapters all use: labels, lamps, dresses, ropes, birds, and pieces
// that move.

import type { Ctx } from './bake';
import { still } from '../pen';
import { mix, rgba, type Gel } from './gels';
import { Shop } from './pieces';

const TAU = Math.PI * 2;
export const at = (x: number, y: number, k: number, l: readonly number[]): number[] => l.map((v, i) => (i % 2 ? y + v * k : x + v * k));
export function word(s: Shop, t: string, x: number, y: number, size: number, a = 0.8, c?: string): void {
  s.g.fillStyle = c ? s.col(c) : s.ink(a);
  s.g.font = `700 ${size}px "League Gothic", sans-serif`;
  s.g.textAlign = 'center';
  s.g.textBaseline = 'middle';
  s.g.fillText(t, x, y);
}
export function hand(s: Shop, t: string, x: number, y: number, size: number, turn = 0): void {
  s.g.save();
  s.g.translate(x, y);
  s.g.rotate(turn);
  s.g.fillStyle = s.ink(0.85);
  s.g.font = `${size}px "La Belle Aurore", cursive`;
  s.g.textAlign = 'center';
  s.g.fillText(t, 0, 0);
  s.g.restore();
}
/** A lamp on its wire, under a hat of tin. */
export function pendant(s: Shop, x: number, y: number, c = '#5f7f78', r = 250): void {
  s.glow(x, y + 10, r, '255,214,140', 0.62);
  s.wire(x, y - 40, 2.4);
  s.b.egg(s.mat('#ffe9b0'), x, y + 2, 12, 14, 0, { shade: 2 });
  s.shape(c, [x - 46, y, x - 46, y, x - 30, y - 24, x - 10, y - 36, x + 10, y - 36, x + 30, y - 24, x + 46, y, x + 46, y], { shade: 7, far: 0.5 });
}
/** A dress on its hanger. `holes`: what the moths had of it. */
export function dress(s: Shop, x: number, y: number, h: number, c: string, holes = 0): void {
  const w = h * 0.34;
  s.pen([x, y - 26, x + 8, y - 34, x + 2, y - 42, x - 5, y - 36], 4, 0.95);
  s.pen([x - w * 0.55, y + 4, x, y - 20, x + w * 0.55, y + 4], 5, 0.9, '#c99a5a');
  s.shape(c, [x - w * 0.5, y, x - w * 0.18, y - 6, x, y + 10, x + w * 0.18, y - 6, x + w * 0.5, y, x + w * 0.44, y + h * 0.16, x + w * 0.3, y + h * 0.34, x + w * 0.66, y + h * 0.72, x + w * 0.86, y + h, x + w * 0.4, y + h * 0.95, x, y + h, x - w * 0.4, y + h * 0.95, x - w * 0.86, y + h, x - w * 0.66, y + h * 0.72, x - w * 0.3, y + h * 0.34, x - w * 0.44, y + h * 0.16], { shade: 9 });
  s.pen([x - w * 0.3, y + h * 0.34, x, y + h * 0.37, x + w * 0.3, y + h * 0.34], 7, 0.85, mix(c, '#ffe6b0', 0.6));
  for (const q of [-0.36, -0.08, 0.24]) s.pen([x + w * q * 0.5, y + h * 0.42, x + w * q, y + h * 0.7, x + w * q * 1.4, y + h * 0.93], 4, 0.35);
  for (let i = 0; i < holes; i++) {
    const v = 0.44 + s.rnd() * 0.44;
    s.b.egg([s.col('#1c1220', 0.1), 'K', 'k'], x + (s.rnd() - 0.5) * w * v * 1.2, y + h * v, 6 + s.rnd() * 9, 7 + s.rnd() * 9, s.rnd(), { shade: 0, rim: 0, line: 0.6 });
  }
}
export function pipe(s: Shop, p: readonly number[], w: number, c = '#b98a5a'): void {
  for (let i = 0; i + 3 < p.length; i += 2) {
    const [x0, y0, x1, y1] = [p[i], p[i + 1], p[i + 2], p[i + 3]];
    s.b.limb(s.mat(c), [x0, y0, w, x1, y1, w], { shade: w * 0.35 });
    const l = Math.hypot(x1 - x0, y1 - y0);
    for (let d = 70; d < l - 30; d += 190) {
      const [px, py] = [x0 + ((x1 - x0) * d) / l, y0 + ((y1 - y0) * d) / l];
      const up = Math.abs(y1 - y0) > Math.abs(x1 - x0);
      s.b.solid(s.mat(mix(c, '#ffffff', 0.18)), up ? [px - w * 0.8, py - 9, px + w * 0.8, py - 9, px + w * 0.8, py + 9, px - w * 0.8, py + 9] : [px - 9, py - w * 0.8, px + 9, py - w * 0.8, px + 9, py + w * 0.8, px - 9, py + w * 0.8], { shade: 4 });
    }
  }
}
export function crescent(s: Shop, x: number, y: number, r: number, c = '#f4d98a'): void {
  s.wire(x, y - r);
  s.glow(x, y, r * 3, '255,226,150', 0.4);
  const p: number[] = [];
  for (let i = 0; i <= 14; i++) p.push(x + Math.cos(-1.9 + (i / 14) * 4.6) * -r, y + Math.sin(-1.9 + (i / 14) * 4.6) * r);
  for (let i = 14; i >= 0; i--) p.push(x - r * 0.42 + Math.cos(-1.7 + (i / 14) * 4.1) * -r * 0.74, y + Math.sin(-1.7 + (i / 14) * 4.1) * r * 0.76);
  s.board(c, p, { shade: r * 0.14 });
}
export const placed = (g: Ctx, x: number, y: number, a: number, draw: () => void): void => {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  draw();
  g.restore();
};
/** Something drawn live: painted once, then only moved. */
const pieces = new Map<string, HTMLCanvasElement>();
export function painted(g: Ctx, key: string, w: number, h: number, gel: Gel, paint: (s: Shop) => void, air = 0.08): void {
  let cv = pieces.get(key);
  if (!cv) {
    cv = document.createElement('canvas');
    cv.width = w * 1.5;
    cv.height = h * 1.5;
    const c = cv.getContext('2d')!;
    c.scale(1.5, 1.5);
    c.translate(w / 2, h / 2);
    paint(new Shop(c, gel, w, h, 0, 0, air, 5));
    pieces.set(key, still(cv));
  }
  g.drawImage(cv, -w / 2, -h / 2, w, h);
}
/** A rope hanging from the flies, thick enough to be one. */
export function rope(s: Shop, x: number, y0: number, y1: number, w = 7, c = '#cfae78'): void {
  s.b.limb(s.mat(c), [x, y0, w, x + 1, y1, w], { shade: w * 0.3 });
  for (let y = y0 + 6; y < y1 - 6; y += 15) s.pen([x - w * 0.8, y + 5, x + w * 0.8, y], 2, 0.42);
}
/** A parcel label on its string. */
export function ticket(s: Shop, x: number, y: number, t: string, turn = 0.05, size = 26): void {
  s.g.save();
  s.g.translate(x, y);
  s.g.rotate(turn);
  const w = t.length * size * 0.42 + 34;
  s.pen([0, -size * 1.5, 2, -size * 0.7], 2.6, 0.8);
  s.board('#f3e6c6', [-w / 2 + 10, -size * 0.8, w / 2, -size * 0.8, w / 2, size * 0.8, -w / 2 + 10, size * 0.8, -w / 2, 0], { shade: 3, far: 0.4 });
  s.b.dot(s.ink(0.9), -w / 2 + 11, 0, 4);
  word(s, t, 6, 1, size, 0.88);
  s.g.restore();
}
/** A bird cut out of thin board. `up`: where its wing is, −1 to 1. */
export function bird(s: Shop, x: number, y: number, k: number, c: string, up: number, left = false): void {
  const m = left ? -1 : 1;
  const p = (l: number[]): number[] => l.map((v, i) => (i % 2 ? y + v * k : x + v * k * m));
  s.board(mix(c, '#2a2038', 0.3), p([-10, -4, -34, -30 * up - 14, -58, -44 * up - 8, -28, 2]), { shade: 3, far: 0.4 });
  s.shape(c, p([-74, -10, -46, -6, -20, -14, 14, -18, 36, -26, 52, -18, 48, -4, 26, 10, -8, 14, -40, 6, -72, 10]), { shade: 6, far: 0.4 });
  s.b.solid(s.mat('#f0a83c'), p([50, -18, 74, -12, 50, -8]), { shade: 0 });
  s.b.dot('#17101a', x + 40 * k * m, y - 17 * k, 3.6 * k);
  s.board(mix(c, '#ffffff', 0.16), p([-26, -8, 8, -10, -16, -44 * up - 14, -46, -64 * up - 8, -60, -52 * up - 2]), { shade: 5, far: 0.3 });
}
/** A window of the house over the way; `who` stands behind the curtain. */
export function flatWindow(s: Shop, x: number, y: number, w: number, h: number, lit: boolean, who = 0): void {
  s.rect('#d8c6a4', x - w / 2 - 9, y - h - 9, w + 18, h + 18, { shade: 4, far: 0.4 });
  const p = s.rect(lit ? '#ffd890' : '#33405c', x - w / 2, y - h, w, h, { flat: true, shade: lit ? 4 : 9, rim: 0 });
  if (lit) s.glow(x, y - h / 2, w * 1.5, '255,206,120', 0.35);
  s.b.inside(p, () => {
    if (who === 1) s.b.blob([s.ink(0.7), 'K', 'k'], [x - 26, y + 4, x - 24, y - 34, x - 12, y - 48, x - 15, y - 66, x, y - 78, x + 15, y - 66, x + 12, y - 48, x + 24, y - 34, x + 26, y + 4], { shade: 0, rim: 0, line: 0 });
    if (who === 2) {
      s.b.blob([s.ink(0.8), 'K', 'k'], [x - 28, y + 2, x - 26, y - 26, x - 6, y - 36, x + 8, y - 52, x + 10, y - 66, x + 16, y - 56, x + 26, y - 57, x + 32, y - 66, x + 33, y - 46, x + 22, y - 34, x + 26, y + 2], { shade: 0, rim: 0, line: 0 });
      s.pen([x - 24, y - 6, x - 40, y - 14, x - 36, y - 34], 7, 0.8);
    }
    for (const q of [-1, 1]) s.b.blob(s.mat(lit ? '#f0b070' : '#4a5878'), [x + q * w * 0.52, y - h - 4, x + q * w * 0.16, y - h - 4, x + q * w * 0.26, y - h * 0.5, x + q * w * 0.4, y + 4, x + q * w * 0.52, y + 4], { shade: 3, line: 0.6 });
  });
  s.rect('#c9b48e', x - w / 2 - 16, y + 4, w + 32, 12, { shade: 3, far: 0.3 });
}
/** Washing, not all of it anybody's size. */
export function line(s: Shop, x0: number, y0: number, x1: number, y1: number, what: readonly (readonly [string, string])[]): void {
  const sag = (u: number): number => y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * 34;
  s.pen([x0, y0, (x0 + x1) / 2, sag(0.5) + 6, x1, y1], 3.4, 0.9, '#efe2c4');
  what.forEach(([k, c], i) => {
    const u = (i + 0.7) / (what.length + 0.4);
    const x = x0 + (x1 - x0) * u;
    const y = sag(u);
    if (k === 'shirt') s.shape(c, at(x, y, 1, [-30, 0, -58, 34, -44, 48, -26, 32, -28, 92, 28, 92, 26, 32, 44, 48, 58, 34, 30, 0, 0, 9]), { shade: 6, far: 0.6 });
    else if (k === 'long') s.shape(c, at(x, y, 1, [-24, 0, -30, 70, -34, 132, -8, 134, 0, 48, 8, 134, 34, 132, 30, 70, 24, 0]), { shade: 6, far: 0.6 });
    else if (k === 'sheet') s.shape(c, at(x, y, 1, [-54, 0, -54, 0, -50, 60, -56, 118, -20, 110, 14, 120, 54, 112, 50, 60, 54, 0, 54, 0]), { shade: 8, far: 0.6 });
    else for (const q of [-13, 13]) s.shape(c, at(x + q, y, 1, [-9, 0, 9, 0, 8, 38, 24, 48, 22, 60, -6, 60, -10, 44]), { shade: 3, far: 0.5 });
    for (const q of k === 'sock' ? [-13, 13] : [-22, 22]) s.b.limb(s.mat('#d9a86a'), [x + q, y - 9, 3.4, x + q, y + 9, 3.4], { shade: 0 });
  });
}
