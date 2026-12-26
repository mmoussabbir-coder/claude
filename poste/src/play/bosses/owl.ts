// The fight with Hortense, as it is seen. The snow is her clock: it lies, it is baked, it is blown away, it comes back in the dark.
import { hortense, lamps, Rig, type Attitude, type Pose } from '../../cast/hortense.ts';
import { BARK, BARKE, bark, mushroom, OLD } from '../../chalk/decor/ch3.ts';
import { curve, limb, noise, oval, type Pt } from '../../chalk/hand.ts';
import { ink, PAPER, type Pen } from '../../chalk/pen.ts';
import { C } from '../../chalk/things.ts';
import type { Boss } from '../../sim/boss/index.ts';
import { BASE, BEND, EVERY, FEET, KEEP, MID, SHOTS, SNOW, SPOTS, STUMP, STUMPS, SWAP, thorny, TOP, way } from '../../sim/boss/owl.ts';
import type { World } from '../../sim/world.ts';
import type { Look, Stagehand } from './index.ts';

const CRUST = ink('#a9bfd2'), CRUSTE = ink('#eaf4ff'), PLUME = [ink('#efc896'), ink('#b27a4a'), ink('#f6dfb6'), ink('#7d5236')], QUILL = ink('#8a5a3a'), BARRED = ink('#4a2c1f'), VANE = ink('#efc896');
const rig = new Rig(), mix = (a: number, b: number, k: number) => a + (b - a) * k, hold = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** What the eye still holds of the ground: it follows the rules a little later. */
const seen = { t: -1, room: null as World['room'] | null, d: {} as Record<number, number>, dark: 0 };
function follow(w: World, b: Boss, t: number): void {
  if (seen.t === t) return; const dt = t - seen.t, fresh = seen.room !== w.room || dt < 0 || dt > 0.3; seen.t = t; seen.room = w.room;
  for (const x of SNOW) { const d = b.m[`d${x}`] ?? 3; if (fresh || seen.d[x] === undefined) seen.d[x] = d; else seen.d[x] += (d - seen.d[x]) * (1 - Math.exp(-dt * 13)); } const k = b.m.dark ?? 0; seen.dark = fresh ? k : seen.dark + (k - seen.dark) * (1 - Math.exp(-dt * 7));
}
const RUNS = [[3, 6], [9, 16], [19, 22]] as const, bare = () => SNOW.some((x) => seen.d[x] < 2.97);

/** Where the snow has gone: black earth, the feet of the tree, and what was sleeping under it. */
function ground(pen: Pen, b: Boss): void {
  if (!bare()) return;
  for (const [a, z] of RUNS) { let low = 3; for (let x = a; x <= z; x++) low = Math.min(low, seen.d[x]); if (low > 2.97) continue;
    const wall = (x: number, s: number): Pt[] => [TOP - 0.17, TOP + 0.6, TOP + 1.5, TOP + 2.3, BASE + 0.12].map((y): Pt => [x + s * 0.14 + 0.05 * noise(y * 1.9, x), y]), L = wall(a, -1), R = wall(z + 1, 1);
    pen.shape([...curve(L, false, 4), ...curve(R, false, 4).reverse()], { fill: C.earth, much: 0.5, rub: 0.02, step: 0.15, seed: a, dir: (x, y) => 0.5 * noise(x * 0.5, y * 0.8), light: (x, y) => (a === 9 ? 0 : 0.62 * Math.max(0, Math.sin((y + 0.35 * noise(x * 0.5, 4)) * 3.4)) ** 2 * (0.5 + 0.5 * noise(x * 0.8, y)) + 0.35 * Math.exp(-Math.min(x - a, z + 1 - x) * 3)) });
    if (a !== 9) { pen.line(curve([[a === 3 ? 2.9 : 23.1, TOP + 0.02], ...(a === 3 ? L : R).slice(1)], false, 4), 0.055, C.earthEdge, 0.8, a); pen.lift(); for (let i = 0; i < 4; i++) { const x = a + 0.6 + i * 0.95, l = 0.5 + 0.5 * Math.abs(noise(i * 3.7, a)), e = a === 3 ? -1 : 1; if (i > 1) continue; const X = e < 0 ? a - 0.05 : z + 1.05, y = TOP + 0.5 + i * 0.75; void x; pen.line(curve([[X, y], [X - e * l * 0.5, y + 0.12], [X - e * l, y + 0.5]], false, 4), 0.07, BARKE, 0.7, i); } pen.lift(); }
    if (a === 9) { bark(pen, [[8.75, 8.84], [8.6, 9.8], [8.3, 12.1]], [[17.25, 8.84], [17.4, 9.8], [17.7, 12.1]], { seed: 4, much: 0.5, cracks: 7, step: 0.17, edgeLight: 0, fill: OLD, halo: 0 });
      for (const [i, p] of ([[[10.7, 8.95], [10.3, 10.6], [9.3, 12.05]], [[12.4, 9.3], [12.15, 11.0], [11.2, 12.1]], [[13.8, 9.2], [14.1, 10.9], [15.0, 12.1]], [[15.4, 8.95], [15.8, 10.5], [16.8, 12.05]]] as Pt[][]).entries()) pen.shape(limb(p, (k) => 0.015 + 0.36 * k * k, 5), { fill: BARK, edge: BARKE, much: 0.7, rub: 0.1, step: 0.13, edgeWidth: 0.05, edgeLight: 0.7, seed: i + 2, dir: () => 1.4 }); }
    pen.line(curve(Array.from({ length: z - a + 2 }, (_, i): Pt => [a + i, BASE + 0.03 * noise(i * 1.7, a)]), false, 3), 0.06, C.earthEdge, 0.85, a); pen.lift();
    for (let x = a; x <= z; x++) if (thorny(x) && seen.d[x] < 2) brambles(pen, x, 1 - hold(seen.d[x] / 2));
    const top = (x: number): number => { const i = Math.floor(x), f = (n: number) => (n < a || n > z ? seen.d[hold(n, a, z)] : seen.d[n]), u = x - 0.5 - Math.floor(x - 0.5), n = Math.floor(x - 0.5); void i; return mix(f(n), f(n + 1), u * u * (3 - 2 * u)); }; let from = -1;
    for (let x = a; x <= z + 1; x++) { const on = x <= z && seen.d[x] > 0.06; if (on && from < 0) from = x; if (!on && from >= 0) { const p: Pt[] = []; for (let u = from; u <= x + 0.001; u += 0.25) p.push([u, BASE - Math.max(0.03, top(u)) - (0.07 + 0.07 * noise(u * 0.9, TOP)) * hold(top(u))]);
      pen.shape([...p, [x, BASE + 0.03], [from, BASE + 0.03]], { fill: C.snowBlue, much: 1, rub: 0.30, step: 0.14, edge: C.white, edgeWidth: 0.08, seed: 3, light: (X, y) => 0.95 - (y - BASE + top(X)) * 0.30, dir: (X, y) => 0.5 * noise(X, y) }); from = -1; } }
  }
}
function brambles(pen: Pen, x: number, k: number): void {
  for (let i = 0; i < 5; i++) { const s = i % 2 ? 1 : -1, r = noise(x * 3.1, i * 5), p = curve([[x + 0.05 + i * 0.22, BASE], [x + 0.2 + i * 0.15 + s * 0.18, BASE - (0.45 + 0.12 * r) * k], [x + 0.3 + i * 0.1 + s * 0.42, BASE - (0.74 + 0.2 * r) * k], [x + 0.4 + i * 0.05 + s * (0.6 + 0.1 * r), BASE - (0.3 + 0.2 * r) * k]], false, 4); pen.line(p, 0.085, C.thorn, 0.95, x + i); for (let j = 2; j < p.length - 1; j += 2) { const a = Math.atan2(p[j + 1][1] - p[j][1], p[j + 1][0] - p[j][0]) + (j % 4 ? 1.1 : -1.1); pen.seg(p[j][0], p[j][1], p[j][0] + Math.cos(a) * 0.17, p[j][1] + Math.sin(a) * 0.17, 0.045, C.thornEdge, 0.95, j); } } pen.lift();
}
/** The two old stumps, and what shines on them when nothing else does. `lit` is how much of the wood one sees. */
const SPROUTS = [[7.25, 7.02, 0.42, -0.5], [7.62, 7.0, 0.62, 0.15], [8.55, 7.0, 0.36, 0.4], [17.5, 7.0, 0.38, -0.3], [18.35, 7.0, 0.66, -0.1], [18.78, 7.02, 0.42, 0.5]] as const;
function stumps(pen: Pen, lit: number, t: number): void {
  STUMPS.forEach(([a, z], i) => {
    const m = (a + z) / 2, y1 = BASE + 0.05; if (lit > 0.05) { bark(pen, [[a + 0.02, STUMP + 0.14], [a - 0.02, STUMP + 1.2], [a - 0.05, TOP + 0.6], [a - 0.02, y1]], [[z - 0.02, STUMP + 0.10], [z + 0.03, STUMP + 1.1], [z + 0.05, TOP + 0.6], [z + 0.02, y1]], { seed: 11 + i, much: 0.95 * lit, step: 0.13, cracks: 7, edgeLight: 0.95 * lit });
      pen.shape(curve([[a - 0.02, STUMP + 0.10], [a + 0.5, STUMP - 0.02], [m, STUMP - 0.03], [z - 0.5, STUMP - 0.02], [z + 0.02, STUMP + 0.10], [z - 0.4, STUMP + 0.26], [m, STUMP + 0.30], [a + 0.4, STUMP + 0.26]], true, 4), { fill: C.wood, edge: C.woodEdge, much: 0.9 * lit, rub: 0.3 * lit, step: 0.08, edgeWidth: 0.045, edgeLight: lit, seed: i + 3 }); for (const k of [0.62, 0.3]) pen.line(oval(m, STUMP + 0.13, 0.9 * k, 0.13 * k, 0, 14), 0.03, C.woodEdge, 0.8 * lit, k * 9, true); pen.lift(); }
    else { for (const [x, s] of [[a, 1], [z, -1]] as const) pen.line(curve([[x + s * 0.02, STUMP + 0.1], [x, STUMP + 1], [x - s * 0.03, TOP]], false, 4), 0.05, C.brownEdge, 0.5, i); pen.line([[a, STUMP + 0.02], [m, STUMP], [z, STUMP + 0.02]], 0.06, C.brownEdge, 0.6, i); pen.lift(); }
    for (const [x, y, h, l] of SPROUTS) if (x > a && x < z) mushroom(pen, x, y + 0.05, h, l + 0.05 * Math.sin(t * 0.9 + x), lit > 0.05 ? 0.75 : 1, 3);
  });
}
/** The crust she bakes: one lid from bank to bank, until someone breaks it. */
function lid(pen: Pen, b: Boss, w: World): void {
  let from = -1; for (let x = 2; x <= 24; x++) { const on = !!b.m[`c${x}`]; if (on && from < 0) from = x; if (!on && from >= 0) {
    const p: Pt[] = [], q: Pt[] = [], a = from, z = x, open = (e: number) => SNOW.includes(e); for (let u = a; u <= z + 0.001; u += 0.5) { p.push([u, TOP - 0.05 + 0.03 * noise(u * 1.3, 2)]); q.push([u + 0.12 * noise(u * 3, 8), TOP + 0.52 + 0.13 * noise(u * 2.3, 5)]); }
    pen.shape([...p, ...q.reverse()], { fill: CRUST, much: 0.95, rub: 0.55, step: 0.12, edge: CRUSTE, edgeWidth: 0.075, edgeLight: 1, halo: 0.05, seed: a + 2, dir: () => 0.75, light: (X, y) => 0.42 + 0.4 * Math.max(0, Math.sin((X + y) * 2.6)) });
    for (let u = a; u < z; u++) if ((u * 7) % 3 !== 1) pen.line([[u + 0.15, TOP + 0.02], [u + 0.36 + 0.1 * noise(u, 3), TOP + 0.2], [u + 0.3, TOP + 0.45]], 0.03, C.rockDark, 0.8, u); pen.lift();
    for (const [e, s] of [[a, -1], [z, 1]] as const) if (open(e + (s < 0 ? -1 : 0))) for (const k of [0, 1]) { const X = e + s * (0.35 + k * 0.5), Y = TOP + 0.35 + k * 0.4, g = 0.5 * s + k; pen.shape([[-0.3, -0.1], [0.28, -0.14], [0.22, 0.14], [-0.2, 0.16]].map(([u, v]): Pt => [X + u * Math.cos(g) - v * Math.sin(g), Y + u * Math.sin(g) + v * Math.cos(g)]), { fill: CRUST, edge: CRUSTE, much: 0.9, rub: 0.5, step: 0.09, edgeWidth: 0.05 }); } from = -1; } } void w;
}
/** One of her long feathers, lying or flying: from the quill to the tip along an angle. */
function plume(pen: Pen, x: number, y: number, a: number, l: number, wide: number, hot: number, bend = 0): void {
  const f = Math.cos(a) < 0 ? -1 : 1, mid = (k: number): Pt => { const g = a + bend * k; return [x + Math.cos(g) * l * (k - 0.5), y + Math.sin(g) * l * (k - 0.5) + bend * l * 0.35 * k * k]; }, P = (k: number, v: number): Pt => { const [X, Y] = mid(k), g = a + bend * 2 * k; return [X - Math.sin(g) * v * f, Y + Math.cos(g) * v * f]; };
  // the upper vane is narrow and stiff, the lower one broad, split where the wind has opened it
  const up = [[0.13, -0.10], [0.2, -0.55], [0.4, -0.62], [0.65, -0.6], [0.85, -0.45], [1, 0]].map(([k, v]) => P(k, v * wide)), low = [[0.93, 0.55], [0.82, 1.0], [0.74, 1.15], [0.715, 0.55], [0.69, 1.2], [0.5, 1.35], [0.38, 1.25], [0.355, 0.6], [0.33, 1.2], [0.22, 0.95], [0.15, 0.45]].map(([k, v]) => P(k, v * wide)), edge = hot > 0.5 ? C.thorn : VANE;
  pen.shape([...curve(up, false, 3), ...low], { fill: QUILL, edge, much: 1.2, rub: 0.35, step: 0.07, edgeWidth: hot > 0.5 ? 0.07 : 0.042, edgeLight: 1, halo: 0.05, dir: () => a + 0.6 * f });
  for (const k of [0.27, 0.45, 0.6, 0.8]) { const p = P(k, -0.35 * wide), q = P(k + 0.045, 0), e = P(k - 0.02, 1.0 * wide); pen.line([p, q, e], 0.085, BARRED, 0.85, k * 9); } for (const [k, v] of [[0.11, 0.8], [0.13, -0.7], [0.09, 0.3]]) pen.line([P(0.13, 0), P(k, v * wide)], 0.035, C.paper, 0.85, k * 30); pen.line([0, 0.25, 0.5, 0.75, 0.97].map((k) => P(k, 0)), 0.05, hot > 0.5 ? C.thornEdge : C.paper, 1, 4); pen.lift();
}
function planted(pen: Pen, b: Boss): void {
  for (let i = 0; i < KEEP; i++) { const x = b.m[`fx${i}`], y = b.m[`fy${i}`]; if (!x) continue; const t = b.m[`ft${i}`] ?? 9, m = Math.floor(x) + 0.5, s = i % 2 ? 1 : -1, shiver = 0.16 * Math.sin(t * 42) * Math.exp(-t * 6), tired = hold((b.m[`fb${i}`] ?? 0) / BEND);
    plume(pen, m, y + 0.12, (s > 0 ? 0 : Math.PI) + shiver, 3.15, 0.18, 0, s * (tired * 0.32 + 0.08 * tired * Math.sin(t * 50))); for (const k of [-0.2, 0, 0.2]) pen.stroke(m - s * 1.42, y + 0.1 + k, k * 3, 0.10, 0.045, C.woodEdge, 0.8); pen.lift(); }
}

/** What she looks like in each thing she does. */
function attitude(w: World, b: Boss, h: Stagehand): Pose {
  const { t, hare, talk } = h, dx = hare.x - b.x, dy = hare.y - 0.6 - b.y, l = Math.hypot(dx, dy) || 1, G: Partial<Pose> = { gx: hold(dx / l * 1.3, -1, 1), gy: hold(dy / l, -1, 1) }, q = b.m, beat = (r: number, k = 0.8) => k * Math.sin(t * r); let n: Attitude = 'hover', m: Partial<Pose> = {}, quick = 1;
  const toward = Math.atan2(b.tx - b.fx, Math.max(0.5, b.ty - b.fy)); switch (b.state) {
    case 'won': { const down = Math.abs(b.y - (TOP - FEET)) < 0.22; n = down ? 'tired' : 'hover'; m = down ? { good: talk ? 0.85 : 0.6 + (Math.sin(t * 0.8) > 0.95 ? -0.6 : 0), hy: 0.06 + 0.02 * Math.sin(t * 1.4) } : { flap: beat(10), claws: 0.4 }; break; }
    case 'perch': { const s = q.see ?? 0, ear = way(b) === 1; n = ear ? (s > 0.35 ? 'look' : 'listen') : s > 0.12 || b.t < 0.1 ? 'look' : 'perch'; m = ear ? { gx: 0.5 * Math.sin(t * 0.7), cock: s > 0.35 ? 0 : 0.5 * Math.sign(Math.sin(t * 0.9)) } : { ...(s > 0.12 ? {} : { gx: 0.75 * Math.sin(t * 0.8), gy: 0.35, good: Math.sin(t * 1.3) > 0.94 ? 0.05 : 0.8 }), wide: 0.25 + s * 0.6, brow: 0.1 + s * 0.8, hy: s * 0.1 }; if (!ear && s > 0.12) m = { ...G, ...m }; else if (ear && s > 0.35) m.gx = hold((q.nx - b.x) / 8, -1, 1); break; }
    case 'crouch': n = 'crouch'; m = { hx: b.dir * 0.12, gx: b.dir * 0.7, gy: 0.5, open: 0.34 + b.t * 0.5, tilt: b.dir * 0.12 }; break;
    case 'rake': n = 'glide'; m = { tilt: -b.dir * (Math.abs(b.x - b.fx) < 3 ? -0.2 : 0.42), reach: b.dir, claws: 1, gx: b.dir * 0.8, gy: 0.5, flap: -0.25 + 0.06 * Math.sin(t * 8) }; quick = 1.3; break;
    case 'turn': n = 'brake'; m = { ...G, flap: beat(15, 0.7), tilt: b.dir * 0.25 }; quick = 1.4; break;
    case 'aim': n = 'hover'; m = { gx: hold((q.tx - b.x) / 4, -1, 1), gy: 0.95, flap: q.set ? -1.15 : beat(13), claws: q.set ? 0.95 : 0.4, brow: 1, ears: -0.4, beak: q.set ? 0.4 : 0, hy: q.set ? -0.05 : 0.08 }; quick = 1.5; break;
    case 'stoop': n = 'stoop'; m = { tilt: -toward * 0.8, gx: hold(toward * 1.2, -1, 1), gy: 1 }; quick = 2; break;
    case 'hang': n = 'brake'; m = { ...G, flap: b.t < 0.16 ? 0.7 : beat(16, 0.8), ears: 1, good: 1, wide: 0.9 }; quick = 2; break;
    case 'stuck': n = 'stuck'; m = { flap: -0.05 + beat(25, 0.62), tilt: 0.09 * Math.sin(t * 13), gx: 0.6 * Math.sin(t * 5), gy: 0.7, tall: 1.0 + 0.07 * Math.sin(t * 25) }; quick = 2; break;
    case 'skid': n = 'brake'; m = { tilt: -b.dir * 0.55, reach: b.dir, claws: 1, gx: b.dir, flap: 0.2 + beat(30, 0.3), brow: -0.4, wide: 0.9, beak: 0.5 }; quick = 2; break;
    case 'skim': n = 'glide'; m = { tilt: b.dir * 0.3, reach: b.dir * 0.4, gx: b.dir * 0.7 }; quick = 1.6; break;
    case 'dazed': n = 'dazed'; m = { tilt: 0.16 * Math.sin(t * 3.1), hx: 0.10 * Math.sin(t * 4.3), cock: 0.4 * Math.sin(t * 4.3 + 0.8), gx: 0.7 * Math.sin(t * 4.3 + 1), gy: 0.5 * Math.cos(t * 4.3) }; quick = 1.5; break;
    case 'reel': n = 'hurt'; m = { tilt: Math.sign(b.vx || 1) * Math.min(0.9, b.t * 2.2), flap: beat(28, 0.8), gx: 0 }; quick = 2.2; break;
    case 'swell': n = 'swell'; m = { ...G, gx: 0, flap: -0.6 - Math.min(0.65, b.t * 1.4) }; break;
    case 'beat': n = 'beat'; m = { gx: 0, flap: b.t < 0.35 ? 1.05 : 0.2 }; quick = 2.4; break;
    case 'volley': { const at = 0.45 + q.shot * EVERY - b.t, s = q.shot % 2 ? 1 : -1, wind = q.shot < SHOTS && at < 0.3; n = 'hover'; m = { ...G, flap: beat(7.5, 0.3), tilt: wind ? s * 0.34 : at > EVERY - 0.16 ? s * 0.3 : 0, brow: 1, beak: wind ? 0 : 0.2 }; quick = 1.6; break; }
    case 'pant': n = 'pant'; m = { ...G, flap: 0.25 + beat(5.2, 0.45), tilt: 0.08 * Math.sin(t * 2.6), beak: 0.35 + 0.25 * Math.sin(t * 10.4) }; break;
    case 'hover': m = { ...G, flap: beat(7.5, 0.6) }; break;
    default: m = { ...G, flap: beat(b.state === 'rise' ? 12 : 10, 0.85), claws: 0.35 };
  } return rig.to(t, n, m, quick);
}
const HIDDEN = new Set(['night', 'gone', 'eyes', 'lock']);
function her(pen: Pen, w: World, b: Boss, h: Stagehand): void {
  const p = attitude(w, b, h); if (HIDDEN.has(b.state) && b.y < -3) return; const s = b.state === 'stuck', y = b.y - (s ? 0.62 - 0.05 * Math.abs(Math.sin(h.t * 25)) : 0);
  if (b.state === 'stoop') { const l = Math.hypot(b.x - b.fx, b.y - b.fy), ux = (b.x - b.fx) / (l || 1), uy = (b.y - b.fy) / (l || 1); for (const [o, k] of [[-0.55, 0.9], [-0.2, 0.6], [0.15, 0.75], [0.5, 1]]) pen.seg(b.x - ux * 1.6 - uy * o, b.y - uy * 1.6 + ux * o, b.x - ux * (1.6 + Math.min(l * 0.5, 2.6 * k)) - uy * o, b.y - uy * (1.6 + Math.min(l * 0.5, 2.6 * k)) + ux * o, 0.05, C.white, 0.65); pen.lift(); }
  hortense(pen, { x: b.x, y, t: h.t, boil: h.boil, talk: h.talk }, p);
  if (s) { const e = Math.sin(h.t * 25) * 0.05; pen.shape(curve([[b.x - 1.15, TOP + 0.1], [b.x - 0.75, TOP - 0.24 + e], [b.x - 0.3, TOP - 0.40], [b.x + 0.12, TOP - 0.30 - e], [b.x + 0.55, TOP - 0.42], [b.x + 0.95, TOP - 0.16 + e], [b.x + 1.25, TOP + 0.1], [b.x + 0.6, TOP + 0.32], [b.x - 0.6, TOP + 0.34]], true, 4), { fill: C.snow, edge: C.white, much: 1.2, rub: 0.35, step: 0.1, edgeWidth: 0.07 }); if (h.boil % 2) h.spray(b.x, TOP - 0.2, 0, -1, 2, 5, 2.2, 0.08); }
  if (b.state === 'dazed') for (let i = 0; i < 4; i++) { const a = h.t * 3.4 + i * 1.571; plumelet(pen, b.x + Math.cos(a) * 0.95, b.y - 1.95 + Math.sin(a) * 0.24, a + 1.2, 0.17); }
}
const plumelet = (pen: Pen, x: number, y: number, a: number, r: number) => { pen.stroke(x, y, a, r, r * 0.7, VANE, 0.95); pen.stroke(x, y, a, r * 1.25, 0.03, C.paper, 1); pen.lift(); };

/** The night closes to a ring around him. Then it is eyes against eyes. */
function veil(pen: Pen, w: World, b: Boss, h: Stagehand): void {
  const k = seen.dark; if (k < 0.02) return; const e = k * k * (3 - 2 * k), R = mix(27, 2.7, e ** 0.55), cx = mix(h.cam.x, h.hare.x, hold(e * 1.4)), cy = mix(h.cam.y, h.hare.y - 0.6, hold(e * 1.4)), H = h.half + 3, x0 = h.cam.x - H, x1 = h.cam.x + H, y0 = h.cam.y - 9.5, y1 = h.cam.y + 9.5;
  const ring = (g: number, s: number): Pt[] => Array.from({ length: 44 }, (_, i): Pt => { const a = (i / 44) * 6.28318, r = R * g * (1 + 0.05 * noise(i * 0.9, s + (h.boil % 3) * 7)); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.92]; });
  pen.shape([[[x0, y0], [x1, y0], [x1, y1], [x0, y1]], ring(1, 2).reverse()], { fill: PAPER, rub: 1, much: 0 }); if (R < 6) for (const [g, q, a] of [[0.97, 0.5, 0.75], [0.88, 0.5, 0.5], [0.78, 0.45, 0.28]]) pen.line(ring(g, 3 + g * 9), q, PAPER, a, 3, true, 0.3); pen.lift(); if (k < 0.75) return;
  // what one knows is there: the top of the snow, the stumps that shine
  const far = (x: number, y: number) => hold((Math.hypot(x - cx, y - cy) - R * 0.9) / 1.2); for (let x = 0; x < 26; x += 0.5) if (!STUMPS.some(([a, z]) => x >= a && x < z)) pen.seg(x, TOP - 0.04 + 0.04 * noise(x, 3), x + 0.4, TOP - 0.04 + 0.04 * noise(x + 0.4, 3), 0.06, C.snowDeep, 0.6 * far(x, TOP)); pen.lift(); if (STUMPS.some(([a, z]) => far((a + z) / 2, STUMP) > 0.5)) stumps(pen, 0, h.t);
}
/** The others: a dozen small owls who came to see. They blink twice, all at once. */
function crowd(pen: Pen, b: Boss, h: Stagehand): void {
  if (b.state !== 'eyes' && b.state !== 'lock') return; const q = b.m, t = b.t, last = b.hits === 6, look = (x: number, y: number): Pt => { const dx = h.hare.x - x, dy = h.hare.y - y, l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
  const wake = (i: number) => hold((t - 0.1 - i * 0.07) * 7), blink = (u: number, d: number) => { const m = ((u % 1.9) + 1.9) % 1.9; return m > d && m < d + 0.12 ? 0 : 1; }, swap = last && t > SWAP[0] && t < SWAP[1], done = last && t >= SWAP[1];
  SPOTS.forEach(([x, y], i) => { if (i === (last && !done ? q.old : q.spot) || (last && (swap ? i === q.old || i === q.spot : false))) return; const o = b.state === 'lock' ? hold(1 - b.t * 9) : wake(i) * blink(t, 0.9) * blink(t, 1.12); if (o > 0.01) lamps(pen, x, y, 0.92 + 0.10 * noise(i * 3.3, q.turn), o * 0.95, o * 0.95, look(x, y), 0, false); });
  if (swap) { const k = (t - SWAP[0]) / (SWAP[1] - SWAP[0]), e = k * k * (3 - 2 * k), o = SPOTS[q.spot], n = SPOTS[q.old]; lamps(pen, o[0] + (n[0] - o[0]) * e, o[1] + (n[1] - o[1]) * e + 0.9 * Math.sin(k * 3.14), 0.92, 0.9, 0.9, look(...o as unknown as [number, number]), 0, false); }
  // hers: the left one is clouded, and it is late
  const o = b.state === 'lock' ? 1 : wake(2), wide = b.state === 'lock' ? 1.18 + 0.5 * hold(b.t * 5) : 1; lamps(pen, b.x, b.y, wide, o * (b.state === 'lock' ? 1 : blink(t, 0.9) * blink(t, 1.12)), o * (b.state === 'lock' ? 0.9 : 0.72 * blink(t, 1.06) * blink(t, 1.34)), look(b.x, b.y), b.state === 'lock' ? hold(b.t * 6) : 0, true);
}

export const owl: Look = {
  who: 'hortense',
  behind(pen, w, b, h) {
    follow(w, b, h.t); ground(pen, b); if (way(b) === 1 || SNOW.some((x) => b.m[`c${x}`])) lid(pen, b, w); stumps(pen, 1, h.t); planted(pen, b);
    for (const i of [0, 1]) { const y = b.m[`y${i}`]; if (!y) continue; const x = i ? 15.5 : 10.5; pen.shape(curve(oval(x, y - 0.6, 1.45, 0.85 + 0.03 * b.m[`v${i}`], 0, 11).map(([u, v], j): Pt => [u + 0.16 * noise(j * 2.3, i), v + 0.2 * noise(j * 2.1, i + 5)]), true, 4), { fill: C.snow, edge: C.white, much: 1.1, rub: 0.3, step: 0.13, edgeWidth: 0.07, halo: 0.05 }); for (let j = 0; j < 7; j++) pen.seg(x + (j - 3) * 0.42, y - 1.4, x + (j - 3) * 0.36, y - 1.9 - 0.06 * b.m[`v${i}`] * (1 + 0.4 * noise(j, h.boil)), 0.07, C.snowBlue, 0.7); pen.lift(); }
    // on the snow, the shadow of what comes down
    if (b.state === 'stoop' && way(b) < 2) { const k = hold((b.y - b.fy) / (TOP - b.fy)); for (let j = 0; j < 7; j++) pen.stroke(b.tx + (j - 3) * 0.36 * (0.5 + 0.5 * k), TOP + 0.10 + 0.05 * noise(j, 2), 0.05, 0.3, 0.16, b.m.c3 ? C.rockDark : C.snowDeep, 0.35 + 0.55 * k); pen.lift(); }
  },
  draw(pen, w, b, h) {
    if (b.state === 'beat' && b.t < 0.75) { const r = 1.5 + b.t * 24; for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, y = 2.6 + (i % 13) * 0.62, x = MID + s * (r - 2.4 * ((i * 0.37) % 1)), l = 1.1 + 0.9 * ((i * 0.61) % 1), f = 1 - b.t / 0.8; pen.line(curve([[x - s * l, y + 0.12 * Math.sin(i)], [x, y - 0.08 * Math.sin(i * 2)], [x + s * l * 0.5, y + 0.05]], false, 4), 0.05 + 0.06 * ((i * 0.43) % 1), i % 3 ? C.white : C.snowBlue, 0.9 * f, i); } pen.lift(); }
    if (seen.dark < 0.9 || !HIDDEN.has(b.state)) her(pen, w, b, h); const q = b.m;
    if (b.state === 'volley' && q.shot < SHOTS) { const at = 0.45 + q.shot * EVERY - b.t, s = q.shot % 2 ? 1 : -1, k = hold(1 - at / 0.3); if (k > 0) plume(pen, b.x + s * 1.5, b.y - 0.1, Math.atan2(h.hare.y - 0.6 - b.y, h.hare.x - b.x - s * 1.5), 0.5 + 0.9 * k, 0.10, k); }
    for (let i = 0; i < b.sparks.length; i += 4) { const [x, y, a] = b.sparks.slice(i, i + 3); plume(pen, x - Math.cos(a) * 0.55, y - Math.sin(a) * 0.55, a, 1.5, 0.11, 1); for (const o of [-0.09, 0.09]) pen.seg(x - Math.cos(a) * 1.4 - Math.sin(a) * o, y - Math.sin(a) * 1.4 + Math.cos(a) * o, x - Math.cos(a) * 2.5 - Math.sin(a) * o, y - Math.sin(a) * 2.5 + Math.cos(a) * o, 0.04, C.thornEdge, 0.6); pen.lift(); }
  },
  front(pen, w, b, h) { veil(pen, w, b, h); if (seen.dark < 0.75) return; if (HIDDEN.has(b.state)) crowd(pen, b, h); else if (!b.won) her(pen, w, b, h); },
  glow(chalk, w, b, h) {
    const k = seen.dark, t = h.t; for (const [x, y] of [[7.7, 6.6], [18.4, 6.6]]) chalk.glow(x, y, 2.1 + 0.8 * k, [0.36, 0.9, 0.6], (0.16 + 0.30 * k) * (0.9 + 0.1 * noise(t * 2, x)));
    if (k > 0.75 && (b.state === 'eyes' || b.state === 'lock')) chalk.glow(b.x, b.y, b.state === 'lock' ? 2.6 : 1.5, [1, 0.62, 0.18], b.state === 'lock' ? 0.6 : 0.22); else if (b.state === 'perch' && way(b) === 0 && (b.m.see ?? 0) > 0.1) chalk.glow(b.x - 0.25, b.y - 1, 1.7, [1, 0.66, 0.2], 0.55 * (b.m.see ?? 0)); void w;
    for (let i = 0; i < b.sparks.length; i += 4) chalk.glow(b.sparks[i], b.sparks[i + 1], 1.1, [1, 0.42, 0.15], 0.5);
  },
  event(e, h) {
    const n = Math.random, puff = (c: number, v: number, col = PLUME, fall = 3.4) => { for (let i = 0; i < c; i++) { const a = n() * 6.283, s = v * (0.3 + n()); h.bit(e.x + (n() - 0.5) * 0.9, e.y + (n() - 0.5) * 0.9, Math.cos(a) * s, Math.sin(a) * s - 1.5, 0.05 + 0.05 * n(), 0.8 + 1.1 * n(), col[Math.floor(n() * col.length)], fall, i % 3 ? 0.28 + 0.2 * n() : 0); } };
    if (e.type === 'hit') { puff(46, 8); h.spray(e.x, e.y, 0, -1, 14, 8, 3, 0.12); return true; } if (e.type !== 'boss') return false;
    switch (e.id) {
      case 'owl-crust': for (let i = 0; i < 22; i++) h.bit(e.x + (n() - 0.5) * 3, e.y + 0.2, (n() - 0.5) * 9, -4 - 7 * n(), 0.07 + 0.09 * n(), 0.5 + 0.4 * n(), i % 3 ? CRUST : CRUSTE, 30, i % 2 ? 0.3 : 0); break;
      case 'owl-free': h.spray(e.x, TOP - 0.1, 0, -1, 26, 8, 2.4, 0.14); puff(5, 3); break; case 'owl-load': h.spray(e.x, e.y - 0.2, 0, -1, 46, 11, 2.8, 0.17); break;
      case 'owl-skid': for (let i = 0; i < 26; i++) h.bit(e.x, e.y - 0.05, (n() - 0.5) * 16, -2 - 4 * n(), 0.05 + 0.06 * n(), 0.35 + 0.3 * n(), i % 2 ? CRUSTE : C.white, 22, 0.35); break;
      case 'owl-crash': puff(26, 6); puff(20, 7, [C.wood, C.woodEdge, BARKE], 22); break; case 'owl-plant': puff(8, 4, [C.woodEdge, BARKE], 20); break; case 'owl-miss': puff(4, 3, [C.thornEdge, C.woodEdge], 16); break;
      case 'owl-pull': h.bit(e.x, e.y, (e.x < MID ? -1 : 1) * 7, -3, 0.09, 1.3, PLUME[0], 5, 0.7); break; case 'owl-throw': puff(3, 2.5); break; case 'owl-slap': puff(9, 6); break; case 'owl-fall': h.spray(e.x, e.y, 0, -1, 9, 4, 2.6, 0.13); break; case 'owl-rustle': puff(3, 2); break;
      case 'owl-brake': puff(6, 4); break; case 'owl-gust': h.spray(e.x, e.y, 1, -0.1, 30, 20, 0.9, 0.11); h.spray(e.x, e.y, -1, -0.1, 30, 20, 0.9, 0.11); break;
    } return true;
  },
};
