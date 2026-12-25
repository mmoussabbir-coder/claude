import { lorry } from '../../cast/lorry.ts';
import { trace } from '../../chalk/ground.ts';
import { curve, noise, oval, type Pt } from '../../chalk/hand.ts';
import { ink, PAPER, type Pen } from '../../chalk/pen.ts';
import { C } from '../../chalk/things.ts';
import { actOf, bellAt, facing, on, PIT, ROLL, SLABS } from '../../sim/boss/plough.ts';
import type { Boss } from '../../sim/boss/index.ts';
import type { World } from '../../sim/world.ts';
import type { Look, Stagehand } from './index.ts';

const CRUST = ink('#a9bfd2'), CRUSTE = ink('#eaf4ff'), WALL = ink('#5d5a62'), WALLE = ink('#9a948f'), HEAP = 3.95;
export const plough: Look = {
  behind(pen, w, b, h) { trench(pen, w, h); if (b.hits >= 4) slabs(pen, w, b, h.t); beams(pen, b, h); if (b.state !== 'wait') lorry(pen, b, h.t, h.boil); heap(pen, w, b, h); if (actOf(b) === 'horn' && b.state === 'come') fall(pen, b, h); lumps(pen, b, h); },
  draw() {},
  glow(chalk, w, b, { t }) {
    const F = PIT.top, side = b.dir < 0 ? w.room.cols - 0.2 : 0.2; if (b.won) { const k = Math.max(0, 1 - b.t); if (k > 0) chalk.glow(...on(b, 3, -2.5), 3, [1, 0.8, 0.45], 0.5 * k); return; }
    if (b.state === 'wait') { const last = b.hits < 2 ? 1.15 : b.hits < 4 ? 1.35 : 1.5, k = Math.max(0, Math.min(1, (b.t - last + 0.75) / 0.7)); if (k > 0) { chalk.glow(side, F - 2.4, 1.5 + 3 * k, [1, 0.8, 0.42], 0.85 * k); chalk.glow(side + b.dir * 3.5, F - 1.6, 4.5 * k, [1, 0.75, 0.35], 0.4 * k); } if (b.hits > 1 && b.hits < 4 && b.t > 0.35) chalk.glow(side, F - 0.6, 2.6, [1, 0.35, 0.1], 0.8 * Math.max(0, 1.2 - b.t)); return; }
    const f = facing(b), p = (u: number, v: number) => on(b, u, v); if (Math.abs(f) > 0.4) { chalk.glow(...p(2.1, -2.64), 1.5, [1, 0.88, 0.55], 0.75); chalk.glow(...p(5.4, -1.9), 3.2, [1, 0.8, 0.42], 0.34); chalk.glow(...p(8.6, -1.1), 4.4, [1, 0.75, 0.36], 0.2); } else { for (const s of [-1.15, 1.15]) chalk.glow(b.x + s * 1.1, b.y - 2.64, 1.2, [1, 0.88, 0.55], 0.55); }
    chalk.glow(...p(3.5, b.m.depth - 0.9), 2.3, [1, 0.42, 0.12], (actOf(b) === 'rear' || actOf(b) === 'blow' ? 0.95 : 0.6) + 0.08 * noise(t * 9, 1)); chalk.glow(...p(-0.1, -2.6), 1.8, [1, 0.65, 0.25], 0.42); chalk.glow(...p(-0.62, -4.1), 1.6 + 0.9 * Math.max(0, Math.sin(t * 7)), [1, 0.45, 0.12], 0.55 * Math.max(0, Math.sin(t * 7))); if (!b.m.ice) chalk.glow(...bellAt(b), 1.7, [1, 0.8, 0.25], b.m.deaf > 0.4 && b.state !== 'dazed' ? 0.14 : 0.45);
  },
  event(e, h) {
    const r = Math.random, id = e.id ?? '', n = (k: number, f: (a: number, v: number) => void) => { for (let i = 0; i < k; i++) f(r() * 6.28, r()); };
    if (e.type === 'hit') return true; if (e.type === 'horn') return true;
    if (e.type === 'strike') { h.spray(e.x, e.y - 0.1, 0, -1, e.power ? 46 : 26, e.power ? 11 : 7, 2.6, 0.16); return true; }
    if (id === 'plough-bell') n(46, (a, v) => h.bit(e.x, e.y, Math.cos(a) * (3 + 9 * v), Math.sin(a) * (3 + 9 * v) - 2, 0.06 + r() * 0.06, 0.6 + r() * 0.5, r() < 0.5 ? C.box : C.boxEdge, 9, r() < 0.6 ? 0 : 0.6));
    else if (id === 'plough-shatter' || id === 'plough-chip') n(id === 'plough-chip' ? 22 : 60, (a, v) => h.bit(e.x + Math.cos(a) * 0.5, e.y + Math.sin(a) * 0.8, Math.cos(a) * (2 + 9 * v), Math.sin(a) * (2 + 8 * v) - 3, 0.07 + r() * 0.1, 0.6 + r() * 0.6, r() < 0.4 ? C.white : r() < 0.6 ? C.iceEdge : C.ice, 26, r() < 0.5 ? 0 : 0.35));
    else if (id === 'plough-tink') n(9, (a, v) => h.bit(e.x, e.y, Math.cos(a) * 5 * v, Math.sin(a) * 5 * v, 0.05, 0.3, C.iceEdge, 9, 0.25));
    else if (id === 'plough-crack') { const wide = e.dx ?? 3; n(wide * 14, (_a, v) => h.bit(e.x + (r() - 0.5) * wide, e.y + r(), (r() - 0.5) * 8, -3 - v * 8, 0.07 + r() * 0.11, 0.5 + r() * 0.5, r() < 0.65 ? CRUST : C.white, 30)); }
    else if (id === 'plough-freeze') { const wide = e.dx ?? 3; n(wide * 5, () => h.bit(e.x + (r() - 0.5) * wide, e.y - 0.1, (r() - 0.5) * 1.5, -1.5 - r() * 2, 0.05, 0.4, r() < 0.5 ? C.iceEdge : C.white, 4, 0.2)); }
    else if (id === 'plough-heap') { h.spray(e.x, e.y + 1, e.dx ?? 1, -1.2, 80, 15, 1.5, 0.22); h.spray(e.x, e.y, 0, -1, 40, 9, 2.8, 0.18); }
    else if (id === 'plough-lump') h.spray(e.x, e.y - 0.1, 0, -1, 14, 6, 2.2, 0.13); else if (id === 'plough-thump') h.spray(e.x, e.y - 0.05, 0, -1, Math.round(8 + 18 * (e.power ?? 1)), 5 + 5 * (e.power ?? 1), 2.8, 0.13);
    else if (id === 'plough-skid') n(26, (_a, v) => h.bit(e.x + (r() - 0.5) * 5, e.y - 0.1, (e.dx ?? 1) * (3 + 9 * v), -1 - 5 * r(), 0.08 + r() * 0.08, 0.5 + r() * 0.4, r() < 0.7 ? C.white : C.snowBlue, 18));
    else if (id === 'plough-scrape') n(7, (_a, v) => h.bit(e.x + (e.dx ?? 1) * 3.7, e.y - 0.1, -(e.dx ?? 1) * (2 + 8 * v), -2 - 6 * r(), 0.05, 0.4 + r() * 0.3, r() < 0.5 ? C.lampEdge : C.thornEdge, 24, 0.3));
    else if (id === 'plough-roof') n(10, (a, v) => h.bit(e.x, e.y, Math.cos(a) * 5 * v, -Math.abs(Math.sin(a)) * 5, 0.06, 0.4, C.white, 16)); else if (id === 'plough-blow') h.spray(e.x + (e.dx ?? 1) * 3.4, e.y - 3.6, e.dx ?? 1, -1, 16, 8, 1.2, 0.13);
    return true;
  },
};

/* what the blade has uncovered: the old wall of the road, and what the winter had buried against it */
const round = (l: readonly Pt[], k = 2): Pt[] => { let o: Pt[] = l.flatMap((p, i): Pt[] => { const n = l[(i + 1) % l.length]; return [p, [(p[0] + n[0]) / 2, (p[1] + n[1]) / 2]]; }); for (let q = 0; q < k; q++) { const n = o.length; o = o.map((p, i): Pt => { const a = o[(i + n - 1) % n], b = o[(i + 1) % n]; return [(a[0] + p[0] + b[0]) / 3, (a[1] + p[1] + b[1]) / 3]; }); } return o; };
function trench(pen: Pen, w: World, h: Stagehand): void {
  let any = false; for (let x = PIT.from; x < PIT.to && !any; x++) any = w.put.get(PIT.top * w.room.cols + x) === '.'; if (!any) return; const cut = (x: number, y: number) => y >= PIT.top && y < PIT.road && x >= PIT.from && x < PIT.to && w.put.has(y * w.room.cols + x);
  for (const l of trace(cut, PIT.from, PIT.top, PIT.to, PIT.road)) pen.shape(l.map(([x, y]): Pt => [x, y - (y === PIT.top ? 0.16 : 0)]), { fill: PAPER, much: 0, rub: 1 });
  for (let r = 0; r < 5; r++) for (let i = -1; i < 18; i++) { const x = PIT.from + i * 1.42 + (r % 2) * 0.7 + 0.12 * noise(i, r), y = PIT.top + 0.36 + r * 0.6, a = 0.6 + 0.07 * noise(i * 3, r), b = 0.22 + 0.03 * noise(i, r * 5); if (![x - a * 0.8, x + a * 0.8].every((X) => cut(Math.floor(X), Math.floor(y - b)) && cut(Math.floor(X), Math.min(PIT.road - 1, Math.floor(y + b))))) continue;
    pen.shape(curve([[x - a, y - b * 0.7], [x - a * 0.7, y - b], [x + a * 0.8, y - b * 0.95], [x + a, y + b * 0.4], [x + a * 0.6, y + b], [x - a * 0.8, y + b * 0.9]], true, 3), { fill: WALL, much: 0.62, step: 0.13, edge: WALLE, edgeWidth: 0.035, edgeLight: 0.55, seed: r * 20 + i, light: () => 0.4 + 0.25 * noise(i * 2, r) }); } pen.lift();
  if (cut(6, 13) && cut(7, 13) && cut(8, 13)) borne(pen, 7.6, PIT.road); if (cut(17, 12) && cut(18, 12) && cut(19, 12)) board(pen, 18.4, PIT.road, cut(18, 13) ? 0 : 0.95); if (cut(12, 13) && cut(13, 13)) lost(pen, 13, PIT.road);
  // the new skin of what is left
  for (let x = PIT.from; x < PIT.to; x++) { let y = PIT.top; while (y < PIT.road && w.cell(x, y) === '.') y++; if (y === PIT.top || !cut(x, y - 1)) continue; const snow = y < PIT.road && w.cell(x, y) === 's', q = (u: number): number => y + 0.05 * noise((x + u) * 1.9, y); pen.line([0, 0.34, 0.67, 1].map((u): Pt => [x + u, q(u) - (snow ? 0.04 : 0)]), snow ? 0.15 : 0.09, snow ? C.white : C.stoneEdge, 0.95, x); for (let i = 0; i < (snow ? 5 : 3); i++) pen.stroke(x + (i * 0.37 + 0.2) % 1, y + 0.13 + 0.09 * (i % 3), 0.1 * noise(i, x), 0.16, 0.08, snow ? C.white : C.earth, 0.85, i); } pen.lift(); void h;
}
/** A stone that says how far it is. */
function borne(pen: Pen, x: number, y: number): void { pen.shape(curve([[x - 0.42, y], [x - 0.42, y - 0.85], [x - 0.3, y - 1.2], [x, y - 1.32], [x + 0.3, y - 1.2], [x + 0.42, y - 0.85], [x + 0.42, y]], true, 4), { fill: C.stone, much: 1.1, rub: 0.35, step: 0.08, edge: C.stoneEdge, edgeWidth: 0.05, halo: 0.05 }); pen.shape(curve([[x - 0.42, y - 0.86], [x - 0.3, y - 1.2], [x, y - 1.32], [x + 0.3, y - 1.2], [x + 0.42, y - 0.86]], true, 4), { fill: C.gold, much: 1.5, rub: 0.6, step: 0.07, edge: C.goldEdge, edgeWidth: 0.04 }); pen.line([[x - 0.12, y - 0.7], [x + 0.1, y - 0.72], [x - 0.02, y - 0.52], [x + 0.13, y - 0.38], [x - 0.1, y - 0.26]], 0.06, INK_, 0.9, 3); pen.lift(); }
/** Beware of hares. */
function board(pen: Pen, x: number, y: number, deep: number): void { pen.line([[x + 0.05, y - deep], [x, y - 1.2]], 0.11, C.iron, 0.95, 3); pen.lift(); const T: Pt[] = [[x - 0.78, y - 1.0], [x - 0.05, y - 2.3], [x + 0.78, y - 1.12]]; pen.shape(round(T, 1), { fill: C.paper, much: 1.4, rub: 0.7, step: 0.09, edge: C.red, edgeWidth: 0.15, halo: 0.06 }); pen.shape(curve([[x - 0.26, y - 1.26], [x - 0.2, y - 1.44], [x + 0.06, y - 1.5], [x + 0.2, y - 1.62], [x + 0.3, y - 1.5], [x + 0.12, y - 1.36], [x + 0.18, y - 1.22], [x, y - 1.28]], true, 4), { fill: INK_, much: 0, rub: 1 }); for (const d of [0, 0.09]) pen.line([[x + 0.17 - d, y - 1.55], [x + 0.03 - d, y - 1.8]], 0.06, INK_, 1, 2); pen.lift(); }
/** A bicycle bell, a boot: things of other winters. */
function lost(pen: Pen, x: number, y: number): void { pen.shape(curve([[x - 0.3, y], [x - 0.32, y - 0.12], [x - 0.06, y - 0.24], [x - 0.02, y - 0.62], [x + 0.26, y - 0.62], [x + 0.28, y]], true, 3), { fill: C.brown, much: 1.1, rub: 0.4, step: 0.06, edge: C.brownEdge, edgeWidth: 0.045, halo: 0.04 }); pen.line([[x - 0.32, y - 0.04], [x + 0.28, y - 0.04]], 0.06, INK_, 0.9, 2); pen.lift(); }
const INK_ = ink('#0c0e16');

/** What it pushes, rolling over itself like a wave that never breaks. */
function heap(pen: Pen, w: World, b: Boss, h: Stagehand): void {
  const m = b.m; if (b.state === 'wait' || m.level === PIT.top || m.tall <= 0) return; const d = b.dir, e = b.x + d * (HEAP - 0.25), L = m.tall / 0.95 + 1.1, top = (k: number) => { const q = k / L, z = q < 0.22 ? 0.74 + 0.3 * Math.sin((q / 0.22) * 1.57) : 1.04 * Math.cos(((q - 0.22) / 0.78) * 1.57) ** 1.25; return Math.max(0.04, m.tall * z + (0.1 + 0.16 * Math.abs(noise(k * 1.7 - h.t * 3, 4))) * Math.min(1, z * 2)); }, up: Pt[] = [], low: Pt[] = [], base = (x: number) => (x < PIT.from || x > PIT.to ? PIT.top : m.old) + 0.1;
  for (let k = 0; k <= L; k += 0.28) { const x = e + d * k; up.push([x, m.old - top(k)]); low.push([x, Math.max(m.old - top(k), base(x))]); } up.push([e + d * L, base(e + d * L)]);
  const cx = e + d * 1.1, cy = m.old - m.tall * 0.42;
  pen.shape([...up, ...low.reverse(), ...[0.2, 0.4, 0.6, 0.8].map((q): Pt => [e - d * (0.12 + 0.16 * Math.sin(q * 3.1) + 0.12 * noise(q * 9 + h.t * 4, 2)), m.old + 0.1 - q * (top(0) + 0.1)])], { fill: C.snow, much: 1, rub: 0.42, step: 0.12, edge: C.white, edgeWidth: 0.1, halo: 0.07, seed: 1 + (h.boil % 3), dir: (x, y) => Math.atan2(y - cy, x - cx) + 1.57, light: (x, y) => 0.55 + 0.35 * Math.sin(Math.hypot(x - cx, y - cy) * 4.5 + h.t * 9) });
  for (let i = 0; i < 4 + m.tall * 3; i++) { const g = -h.t * 4 * d + i * 0.9, q = 0.35 + (i % 4) * 0.3; if (q > m.tall * 0.6) continue; pen.stroke(cx + Math.cos(g) * q, cy + Math.sin(g) * q * 0.8, g + 1.57, 0.2, 0.09, i % 2 ? C.snowBlue : C.snowDeep, 0.8, i); } pen.lift(); void w;
}
/** The snow has frozen: slabs that ring under the feet. */
function slabs(pen: Pen, w: World, b: Boss, t: number): void {
  for (let i = 0; i < 6; i++) { const s = b.m[`s${i}`], x0 = SLABS[i], x1 = SLABS[i + 1], y = PIT.top; if (s < 0) continue;
    if (s > 0) { // broken: what is left hangs at both ends
      for (const [x, d] of [[x0, 1], [x1, -1]]) pen.shape([[x, y - 0.04], [x + d * 0.5, y - 0.02], [x + d * 0.3, y + 0.3], [x + d * 0.42, y + 0.52], [x + d * 0.1, y + 0.8], [x, y + 0.86]], { fill: CRUST, much: 0.9, rub: 0.55, step: 0.12, edge: CRUSTE, edgeWidth: 0.07, halo: 0.05 }); const r = Math.max(0, 1 - s / 0.7); if (r > 0) pen.line([[x0 + 0.4, y + 0.06], [x0 + 0.4 + (x1 - x0 - 0.8) * r, y + 0.06]], 0.12, C.iceEdge, 0.9, i); for (let k = 0; k < 4; k++) pen.stroke(x0 + 0.7 + ((k * 0.83) % (x1 - x0 - 1.2)), y + 0.12 + 0.05 * Math.sin(t * 3 + k), 0.4 * noise(k, i), 0.14, 0.12, k % 2 ? CRUST : C.white, 0.9, k); pen.lift(); continue; }
    const o: Pt[] = []; for (let k = 0; k <= (x1 - x0) * 2; k++) o.push([x0 + k / 2 + 0.03 * noise(k, i), y - 0.05 + 0.04 * noise(k * 1.3, i + 9)]); o.push([x1 - 0.03, y + 0.5], [x1 - 0.06, y + 0.98]); for (let k = (x1 - x0) * 2; k >= 0; k--) o.push([x0 + k / 2 + (k ? 0 : 0.04), y + 0.98 + 0.07 * noise(k * 2, i + 3)]);
    pen.shape(o, { fill: CRUST, much: 0.9, rub: 0.55, step: 0.13, edge: CRUSTE, edgeWidth: 0.08, edgeLight: 1, halo: 0.05, seed: i + 2, dir: () => 0.75, light: (x, v) => 0.42 + 0.4 * Math.max(0, Math.sin((x + v) * 2.6)) }); for (let k = 0; k < x1 - x0; k++) { if ((k * 7 + i) % 2) continue; const a = x0 + k; pen.line([[a + 0.12 + 0.2 * noise(a, 1), y + 0.2 + 0.15 * noise(a, 2)], [a + 0.42, y + 0.48], [a + 0.36 + 0.2 * noise(a, 3), y + 0.72], [a + 0.75 + 0.3 * noise(a, 4), y + 0.86]], 0.04, C.rockDark, 0.8, a); pen.line([[a + 0.42, y + 0.48], [a + 0.8 + 0.2 * noise(a, 5), y + 0.4 + 0.25 * noise(a, 6)]], 0.035, C.rockDark, 0.7, a + 3); } pen.lift(); }
  void w;
}
/** Two yellow roads in the night: one sees them before the machine. */
function beams(pen: Pen, b: Boss, h: Stagehand): void {
  const f = facing(b); if (b.won || Math.abs(f) < 0.4) return; const wait = b.state === 'wait', last = b.hits < 2 ? 1.15 : b.hits < 4 ? 1.35 : 1.5, k = wait ? Math.max(0, Math.min(1, (b.t - last + 0.75) / 0.6)) : 1; if (k <= 0) return; const [x, y] = wait ? [b.dir < 0 ? 26.6 : -0.6, PIT.top - 2.4] : on(b, 2.3, -2.64), a = wait ? 0 : b.m.a, d = f < 0 ? -1 : 1, long = 9 * k;
  for (let i = 0; i < 46; i++) { const q = ((i * 0.618 + 0.013 * h.boil * (i % 3)) % 1) * long + 0.5, g = (((i * 0.377) % 1) - 0.42) * 0.36 - a + 0.13, X = x + d * Math.cos(g) * q, Y = y + Math.sin(g) * q; if (Y > PIT.top + 0.2) continue; pen.stroke(X, Y, g * d, 0.22 + 0.03 * q, 0.045, C.lampEdge, 0.42 * k * (1 - q / (long + 0.8)), i); } pen.lift();
}
/** The mountain answers the horn. */
function fall(pen: Pen, b: Boss, h: Stagehand): void { const k = b.m.k - 0.5, much = Math.max(0, Math.min(1, k * 3, (1.6 - k) * 3)); if (much <= 0) return; for (let i = 0; i < 230 * much; i++) { const s = (i * 0.61803) % 1, x = s * 27 - 0.5 + 0.5 * noise(i, 2), y = ((h.t * (15 + (i % 7) * 1.6) + i * 3.7) % 15) - 0.4, near = (i % 5) / 5; pen.stroke(x, y, 1.45 + 0.1 * noise(i, 5), 0.16 + 0.3 * near, 0.08 + 0.1 * near, i % 3 ? C.white : i % 2 ? C.snow : C.snowBlue, 0.55 + 0.4 * near, i); } pen.lift(); for (let i = 0; i < 9; i++) { const x = 1.5 + i * 2.9 + noise(i, 7), y = ((h.t * 17 + i * 5.3) % 16) - 1, r = 0.35 + 0.25 * Math.abs(noise(i, 1)); pen.shape(oval(x, y, r, r * 1.2, 0, 11).map(([u, v], j): Pt => [u + 0.09 * noise(j, i), v + 0.1 * noise(j, i + 4)]), { fill: C.snow, much: 1.2 * much, rub: 0.4 * much, step: 0.12, edge: C.white, edgeWidth: 0.07, edgeLight: much }); } }
function lumps(pen: Pen, b: Boss, h: Stagehand): void {
  const s = b.sparks; for (let i = 0; i < s.length; i += 4) { const x = s[i], y = s[i + 1], rolls = s[i + 3] === ROLL, g = rolls ? x / 0.55 : h.t * 6 + i, r = 0.56; if (!rolls) { const a = Math.atan2(s[i + 3], s[i + 2]); for (const o of [-0.3, 0, 0.3]) pen.seg(x - Math.cos(a) * 0.7 - Math.sin(a) * o, y - Math.sin(a) * 0.7 + Math.cos(a) * o, x - Math.cos(a) * (1.5 - Math.abs(o)) - Math.sin(a) * o, y - Math.sin(a) * (1.5 - Math.abs(o)) + Math.cos(a) * o, 0.07, C.white, 0.6, i); pen.lift(); }
    pen.shape(oval(x, y, r, r, g, 14).map(([u, v], j): Pt => [u + 0.06 * noise(j * 2, i), v + 0.06 * noise(j * 2, i + 7)]), { fill: C.snow, much: 1.1, rub: 0.45, step: 0.11, edge: C.white, edgeWidth: 0.09, halo: 0.08, dir: (u, v) => Math.atan2(v - y, u - x) + 1.8, light: (u, v) => 0.55 + 0.4 * Math.sin(Math.atan2(v - y, u - x) * 2 - g * 2) }); for (const k of [0, 2.1, 4.2]) pen.stroke(x + Math.cos(g + k) * 0.32, y + Math.sin(g + k) * 0.32, g + k + 1.5, 0.12, 0.08, C.snowDeep, 0.9); pen.lift(); }
}
