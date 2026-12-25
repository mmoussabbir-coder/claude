// 1. A print pulled from carved blocks: cream paper, four inks laid one over the other, light made only of gouge marks.
import { noise } from '../render/mesh';
import { flakes, H, SUN, W, type Role, type Shape } from './scene';
import { gouge, grain, hex, over, sheet, trace, type Ctx } from './kit';

type Ink = 'mid' | 'gold' | 'red' | 'deep';
const INK: Record<Ink, string> = { mid: '#79aeb0', gold: '#e6a93c', red: '#dd4527', deep: '#14293f' }, PAPER = '#f1e6cd';
/** Which inks a thing is printed with, and which ink its light is carved out of ('+' : lines of ink added in its shade). */
const HOW: Record<Role, [Ink[], Ink | '+mid' | '+deep' | null, number]> = {
  sun: [['red'], null, 1], cloud: [[], '+mid', 0.9], peakShade: [['mid', 'deep'], 'deep', 1], peakLit: [['mid'], '+deep', 1], peakSnow: [[], '+mid', 0.7], peakSnowShade: [['mid'], 'mid', 1], hill2: [[], '+mid', 1], hill: [[], '+mid', 1],
  wall: [['deep'], 'deep', 0.6], wall2: [['gold', 'deep'], 'deep', 1], roof: [[], null, 1], window: [['gold'], null, 1], wood: [['deep'], 'deep', 1], smoke: [[], '+mid', 0.7], firFar: [['mid', 'deep'], 'deep', 1], fir: [['mid', 'deep'], 'deep', 1], firGold: [['gold', 'deep'], 'deep', 1.7], firSnow: [[], null, 1], trunk: [['deep'], null, 1],
  gorge: [['mid', 'deep'], 'deep', 1.25],
  earth: [['deep'], 'deep', 0.75], stone: [['mid', 'deep'], 'deep', 1.25], snow: [[], '+mid', 1], post: [['mid', 'deep'], 'deep', 0.9], postGable: [['gold'], '+deep', 0.8], door: [['gold'], '+deep', 0.8], trim: [[], null, 1], iron: [['deep'], null, 1], box: [['gold'], null, 1], letter: [[], null, 1], lamp: [[], null, 1], puff: [[], '+mid', 0.8],
  fur: [['deep'], 'deep', 0.75], furBack: [['deep'], 'deep', 0.4], pale: [[], '+deep', 0.4], pink: [['red'], null, 1], cap: [['deep'], 'deep', 0.5], badge: [['gold'], null, 1], scarf: [['red'], 'red', 0.55], scarfBack: [['red', 'mid'], null, 1], bag: [['gold', 'deep'], 'deep', 1.4], eye: [['deep'], null, 1], shine: [[], null, 1], burrow: [[], null, 1],
};
export function lino(out: Ctx, shapes: Shape[]): void {
  const w = out.canvas.width, h = out.canvas.height, U = w / W, L = { mid: sheet(w, h), gold: sheet(w, h), red: sheet(w, h), deep: sheet(w, h) }, all = Object.values(L);
  all.forEach((c, i) => { c.scale(U, U); c.lineJoin = 'round'; c.translate([0.012, -0.018, 0.022, 0][i], [0.014, 0.012, -0.016, 0][i]); }); // blocks never fall quite in place
  const knock = (f: (c: Ctx) => void) => all.forEach((c) => { c.globalCompositeOperation = 'destination-out'; f(c); c.globalCompositeOperation = 'source-over'; });
  // sky: one flat ink, opened by long cuts, more of them towards the light
  L.mid.fillRect(-1, -1, W + 2, H + 2);
  { const c = L.mid; c.globalCompositeOperation = 'destination-out'; let k = 0; for (let y = 0.1; y < 11; y += 0.17, k++) for (let x = -1 + (k % 2) * 0.9; x < W + 1; x += 1.8) { const X = x + noise(k, x) * 0.6, d = Math.hypot(X - SUN[0], (y - SUN[1]) * 1.5), l = Math.max(0, 1.15 - d / 11) * 0.8 + Math.max(0, (y - 3.5) / 11) + 0.22 * noise(X * 0.22, y * 0.9); if (l < 0.10 || (d < 2.25 && d > 0)) continue; gouge(c, X, y + 0.09 * Math.sin(X * 0.6 + y), 0.05 * Math.cos(X * 0.6 + y), 1.7, 0.066 * Math.min(1.1, l), 0.01); }
    for (let i = 0; i < 46; i++) { const a = (i / 46) * 6.28318, q = 2.08 + 0.07 * (i % 2); gouge(c, SUN[0] + Math.cos(a) * (q + 0.24), SUN[1] + Math.sin(a) * (q + 0.24), a + 3.14159, 0.44 + 0.2 * (i % 2), 0.045); } c.globalCompositeOperation = 'source-over'; }
  for (const c of [L.deep]) { c.globalAlpha = 0.0; }
  L.deep.globalAlpha = 1;
  shapes.forEach((s, n) => {
    const [inks, carve, k] = HOW[s.k], halo = s.hero ? 0.13 : s.k === 'fir' || s.k === 'firGold' ? 0.05 : 0;
    if (s.k === 'lamp') { knock((c) => { for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.28318, q = 0.62 + 0.10 * (i % 2); gouge(c, s.p[0][0] - 1.05 + Math.cos(a) * q, 7.98 + Math.sin(a) * q, a + 3.14, 0.42, 0.045); } }); return; }
    knock((c) => { trace(c, s.p); c.fill(); if (halo) { c.lineWidth = halo; c.stroke(); } });
    for (const i of inks) { trace(L[i], s.p); L[i].fill(); }
    if (carve) {
      const add = carve[0] === '+', c = L[(add ? carve.slice(1) : carve) as Ink], big = s.size * (s.far > 0.7 ? 0.8 : 1), step = Math.max(0.065, 0.165 * big ** 0.5) * (s.far > 0.5 ? 0.85 : 1);
      c.save(); trace(c, s.p); c.clip(); c.globalCompositeOperation = add ? 'source-over' : 'destination-out';
      over(s, step, n * 7 + 3, (x, y, a, l, r) => { const v = (add ? Math.max(0, 0.82 - l) * 1.15 : Math.max(0, l - 0.08)) * k; if (v < 0.07) return; gouge(c, x, y, a + (r() - 0.5) * 0.12, step * (2.6 + r() * 1.3), step * 0.44 * Math.min(1, v ** 0.75 * 1.15) * (0.8 + r() * 0.4), (r() - 0.5) * 0.05); });
      c.restore();
    }
    for (const q of s.lines) { const dark = inks.includes('deep') || inks[0] === 'red' , c = dark ? (inks.includes('deep') ? L.deep : L.red) : L.deep; c.globalCompositeOperation = dark ? 'destination-out' : 'source-over'; c.lineCap = 'round'; c.lineWidth = q.w * 0.8; trace(c, q.p, false); c.stroke(); c.globalCompositeOperation = 'source-over'; }
    if (s.k === 'puff') { L.mid.lineWidth = 0.04; trace(L.mid, s.p); L.mid.stroke(); }
    // a dark key line keeps pale things readable on pale things
    if (['letter', 'trim', 'box', 'pale', 'firSnow', 'roof'].includes(s.k) && !(s.far > 0.3)) { const c = L.deep; c.lineWidth = s.k === 'puff' ? 0.028 : 0.034; trace(c, s.p); if (s.k !== 'firSnow') c.stroke(); }
  });
  knock((c) => { for (const f of flakes(230, 5)) { c.beginPath(); const n = 6; for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + f.x, q = f.r * (0.8 + 0.35 * noise(i, f.y * 9)); c.lineTo(f.x + Math.cos(a) * q, f.y + Math.sin(a) * q); } c.fill(); } });
  // the press: paper shows through where the ink didn't take, inks multiply where they meet
  const g1 = grain(w, h, 0.55, 3), g2 = grain(w, h, 0.11, 8), g3 = grain(w, h, 0.02, 12), img = out.createImageData(w, h), p = hex(PAPER), names = ['mid', 'gold', 'red', 'deep'] as const, D = names.map((n) => L[n].getImageData(0, 0, w, h).data), C = names.map((n) => hex(INK[n]).map((v, i) => Math.min(1, v / p[i])));
  for (let i = 0; i < w * h; i++) { const q = g1[i], z = g2[i], big = g3[i]; let r = 1, g = 1, b = 1; for (let k = 0; k < 4; k++) { let a = D[k][i * 4 + 3] / 255; if (!a) continue; a = Math.min(1, Math.max(0, (a - 0.5 + (z - 0.5) * 0.35) * 3 + 0.5)); const miss = q * 0.55 + z * 0.35 + big * 0.35; a *= miss > 0.93 ? 0.45 : 0.90 + 0.10 * (1 - z) - 0.05 * big; r *= 1 - a + a * C[k][0]; g *= 1 - a + a * C[k][1]; b *= 1 - a + a * C[k][2]; } const f = 0.965 + 0.05 * (q - 0.5) + 0.045 * z; img.data[i * 4] = p[0] * r * f; img.data[i * 4 + 1] = p[1] * g * f; img.data[i * 4 + 2] = p[2] * b * f; img.data[i * 4 + 3] = 255; }
  out.putImageData(img, 0, 0);
}
