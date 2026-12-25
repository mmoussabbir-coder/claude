// The night around him, and the storm. No grey laid over the picture: the side of a black stick, stroke after stroke, turning round whatever gives light.
import type { View } from '../chalk/index.ts';
import { noise } from '../chalk/hand.ts';
import { ink, PAPER, type Colour, type Pen } from '../chalk/pen.ts';
import type { Theme } from '../chalk/sky.ts';
import type { World } from '../sim/world.ts';
import type { Glow } from './show.ts';

const DUSK: Colour = ink('#28445f'), GAP = 0.52;
/** Everything beyond the light is hatched away; near the edge the strokes get thin and let something through. They stay where they are on the paper: only the light moves. */
export function veil(pen: Pen, w: World, T: Theme, far: number, x: number, y: number, glows: readonly Glow[], t: number, cam: View, half: number): void {
  const L: number[] = [x, y, far * (1 + 0.012 * Math.sin(t * 2.3))], see = (X: number, Y: number, r: number) => { if (Math.abs(X - cam.x) < half + r + 2 && Math.abs(Y - cam.y) < 8 + r + 2) L.push(X, Y, r); };
  for (const d of w.room.things) if (d.kind === 'lamp' && w.flakes.has(d.id)) see(d.x, d.y - 1.7, 5.2 + 0.12 * Math.sin(t * 6 + d.x)); for (const g of glows) if (g[2] > 2.5) see(g[0], g[1], g[2] * 0.95); see(w.at.x, w.at.y - 0.9, 2.1);
  const storm = T.kind === 'storm', x0 = Math.floor((cam.x - half - 1) / 0.9), x1 = Math.ceil((cam.x + half + 1) / 0.9), y0 = Math.floor((cam.y - 7.9) / GAP), y1 = Math.ceil((cam.y + 7.9) / GAP);
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
    const n = noise(i * 3.7 + 0.5, j * 5.3 + 0.5), X = (i + (j & 1) * 0.5 + 0.3 * n) * 0.9, Y = j * GAP + 0.2 * noise(i * 2.9 + 0.5, j * 7.1 + 0.5); let best = 99, bx = 0, by = 0; for (let k = 0; k < L.length; k += 3) { const dx = X - L[k], dy = Y - L[k + 1], d = Math.sqrt(dx * dx + dy * dy) - L[k + 2]; if (d < best) { best = d; bx = dx; by = dy; } }
    const e = best + 0.8 * n; if (e < -1.3) continue; const f = Math.min(1, (e + 1.3) / 2.3), a = Math.atan2(by, bx) + 1.57 + 0.35 * n; pen.stroke(X, Y, a, 0.40 + 0.42 * f, 0.07 + 0.80 * f * f, PAPER, 0.6 + 0.4 * f, i * 0.7 + j);
    // further out, a few strokes of dark blue keep the black from being empty; the last of the light catches on the rim
    if (e > 0.6 && ((i * 5 + j * 11) & 15) < 3) pen.stroke(X, Y, storm ? 2.18 : a, 0.3 + 0.3 * Math.abs(n), 0.05, DUSK, 0.95, i); else if (e > -0.9 && e < 0.3 && n > 0.2) pen.stroke(X - bx * 0.03, Y - by * 0.03, a, 0.16, 0.05, storm ? T.warm : T.cold, 0.55, i + j);
  }
  pen.lift();
}
/** The storm of the mountain: flakes torn sideways, near ones and far ones, in gusts. Thinner around the middle of the picture, so that one always sees what he does. */
export function gale(pen: Pen, T: Theme, t: number, cam: View, half: number, much = 340): void {
  const W = 2 * half + 12, H = 18, A = 2.55 + 0.12 * Math.sin(t * 0.4), ux = Math.cos(A), uy = Math.sin(A), run = t + 0.35 * Math.sin(t * 0.9);
  for (let i = 0; i < much; i++) { const near = 0.75 + (i % 5) * 0.12, v = 11 + (i % 7) * 2.2, g = 0.5 + 0.5 * noise(t * 0.8 + (i % 3) * 5, i % 3), sway = 0.35 * Math.sin(t * 2.3 + i * 1.7), X = ((((i * 7.31 + ux * v * run - cam.x * near) % W) + W) % W) - W / 2, Y = ((((i * 3.77 + uy * v * run + sway - cam.y * near) % H) + H) % H) - H / 2, d = Math.hypot(X * 0.8, Y), a = A + 0.25 * Math.cos(t * 2.3 + i * 1.7), k = Math.min(1, 0.45 + d / 7);
    if (i % 4 === 0) pen.stroke(cam.x + X, cam.y + Y, a, (0.25 + 0.45 * g) * near, 0.04 * near, T.near, 0.5 * k, i); else pen.stroke(cam.x + X, cam.y + Y, a, 0.03 + 0.05 * g, (0.055 + 0.075 * ((i * 0.37) % 1)) * near * near, i % 3 ? [0.97, 0.99, 1] : T.near, (0.6 + 0.35 * g) * k, i); }
  pen.lift();
}
