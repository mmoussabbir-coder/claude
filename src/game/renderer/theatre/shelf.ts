// What the painters of the second and third chapters both use: labels, lamps, dresses, pipes, and pieces that move.

import type { Ctx } from './bake';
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
    pieces.set(key, cv);
  }
  g.drawImage(cv, -w / 2, -h / 2, w, h);
}
