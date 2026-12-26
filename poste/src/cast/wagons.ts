// The ten past six, close enough to touch the rivets: open wagons, the goods van, the tank, the mail coach, the engine. Same blues, same gold bands, same snow on the roofs as the train that goes by far off.
import { curve, noise, oval, rect, rng, type Pt } from '../chalk/hand.ts';
import { ink, PAPER, type Colour, type Look, type Pen } from '../chalk/pen.ts';
import { C, letter } from '../chalk/things.ts';

export const STEEL = ink('#6a7488'), STEELE = ink('#b4c0d6'), BODY = ink('#2f6f8f'), BODYE = ink('#7fc4e0'), COACH = ink('#2c5c78'), COACHE = ink('#74aeca'), VAN = ink('#2f6e68'), VANE = ink('#74c4b4'), INK = ink('#0c0e16'), COAL = ink('#333a4c'), COALE = ink('#8d97b0'), HOT = ink('#ff6a2a'), HOTE = ink('#ffc08a'), IRON = ink('#b8683c');
const L = (fill: Colour, edge: Colour, much = 0.95, o: Partial<Look> = {}): Look => ({ fill, edge, much, rub: 0.3, step: 0.13, edgeWidth: 0.055, edgeLight: 0.85, light: () => 0.62, ...o });
/** Hides all that is behind, then draws. */
const solid = (pen: Pen, p: readonly Pt[], k: Look): void => { pen.shape(p, { fill: INK, rub: 1, much: 0, halo: 0.05 }); pen.shape(p, k); };

export function cap(pen: Pen, a: number, b: number, y: number, h: number, s = 1): void {
  const n = Math.max(5, Math.round((b - a) * 1.8)), top: Pt[] = [], low: Pt[] = []; for (let i = 0; i <= n; i++) { const u = i / n, x = a + (b - a) * u, e = Math.min(1, Math.min(u, 1 - u) * n * 0.45); top.push([x, y - h * (0.3 + 0.7 * e) + 0.05 * noise(i * 0.9, s)]); low.push([x, y + 0.1 + 0.14 * Math.abs(noise(i * 1.4, s + 4))]); }
  pen.shape([...top, ...low.reverse()], L(C.snow, C.white, 1.15, { step: 0.1, seed: s }));
}
const rivets = (pen: Pen, a: number, b: number, y: number, gap: number, c: Colour): void => { for (let x = a + gap / 2; x < b; x += gap) pen.seg(x - 0.02, y, x + 0.02, y, 0.07, c, 0.8, x); pen.lift(); };
/** `roll`: how far the train has gone. `bite`: the shoes are on the wheels. */
export function wheel(pen: Pen, x: number, y: number, r: number, roll: number, fast: number): void {
  pen.shape(oval(x, y - r, r, r, 0, 20), { fill: INK, rub: 1, much: 0, edge: STEELE, edgeWidth: 0.085, edgeLight: 0.85 }); pen.shape(oval(x, y - r, r * 0.8, r * 0.8, 0, 16), { edge: STEEL, edgeWidth: 0.04, edgeLight: 0.7 });
  if (fast < 9) for (let i = 0; i < 5; i++) { const g = roll / r + i * 1.257; pen.seg(x, y - r, x + Math.cos(g) * r * 0.8, y - r + Math.sin(g) * r * 0.8, 0.06, STEELE, 0.8, i); }
  // too fast to see spokes: only sweeps of light
  else for (let i = 0; i < 5; i++) { const g = roll / r * 0.23 + i * 1.257; for (const q of [0.35, 0.6]) pen.seg(x + Math.cos(g) * r * q, y - r + Math.sin(g) * r * q, x + Math.cos(g + 0.7) * r * q, y - r + Math.sin(g + 0.7) * r * q, 0.045, STEELE, 0.6, i); } pen.lift(); pen.shape(oval(x, y - r, r * 0.17, r * 0.17, 0, 8), L(STEEL, STEELE, 1.1, { step: 0.06, edgeWidth: 0.03 }));
}
/** Beam, springs, axle boxes, four wheels. The floor of a wagon is at 12. */
function under(pen: Pen, a: number, b: number, roll: number, v: number): void {
  for (const x of [a + 1.05, a + 2.2, b - 2.2, b - 1.05]) if (b - a > 5.5 || x === a + 1.05 || x === b - 1.05) { wheel(pen, x, 13.25, 0.56, roll, v); pen.line([[x - 0.42, 12.32], [x, 12.2], [x + 0.42, 12.32]], 0.07, STEELE, 0.8, 2); pen.lift(); }
  solid(pen, rect(a + 0.05, 11.85, b - 0.05, 12.22), L(STEEL, STEELE, 0.8, { step: 0.1 })); rivets(pen, a, b, 12.04, 0.55, STEELE);
}
/** Hook and buffers across a gap. */
export function hook(pen: Pen, a: number, b: number, shake = 0): void { for (const y of [11.98]) { pen.line([[a, y], [(a + b) / 2, y + 0.18 + shake], [b, y]], 0.14, STEELE, 0.9, 3); } for (const [x, d] of [[a, 1], [b, -1]] as const) { pen.seg(x, 11.7, x + d * 0.42, 11.7, 0.13, STEEL, 0.95, x); pen.seg(x + d * 0.46, 11.45, x + d * 0.46, 11.95, 0.12, STEELE, 0.95, x + 1); } pen.lift(); }

/** An iron plate from one wagon to the next. */
export function plate(pen: Pen, a: number, b: number): void { solid(pen, rect(a - 0.15, 10.0, b + 0.15, 10.28), L(STEEL, STEELE, 0.9, { step: 0.09 })); }
/** Planks up to 8, snow heaped between them: `tops` is the height of the snow in each column. */
export function open(pen: Pen, a: number, b: number, tops: readonly number[], roll: number, v: number, s: number, dust = 0): void {
  under(pen, a, b, roll, v); solid(pen, rect(a + 0.1, 8.1, b - 0.1, 11.95), L(C.brown, C.brownEdge, 0.42, { rub: 0.12, step: 0.14, light: () => 0.5 }));
  const n = tops.length, x0 = a + 1, p: Pt[] = [[x0 - 0.06, 11.3]], f = (i: number) => tops[Math.max(0, Math.min(n - 1, i))]; for (let i = 0; i < n * 3; i++) { const X = i / 3 + 1 / 6, k = Math.floor(X), u = X - k, h = u < 0.3 ? (f(k) * (0.5 + u * 1.66) + f(k - 1) * (0.5 - u * 1.66)) : u > 0.7 ? (f(k) * (1 - (u - 0.7) * 1.66) + f(k + 1) * (u - 0.7) * 1.66) : f(k); p.push([x0 + X, Math.min(11.25, h - (h < 10.9 ? 0.07 : 0) + 0.06 * noise(i * 0.8, s))]); } p.push([x0 + n + 0.06, 11.3]);
  const r = rng(s * 311 + 5); pen.shape(p, { fill: C.snowBlue, rub: 0.42, edge: C.white, edgeWidth: 0.1, edgeLight: 1 }, (_o, put) => { for (let y = 7.9; y < 11.3; y += 0.125) for (let x = x0 - 0.1; x < x0 + n + 0.2; x += 0.33) { const X = x + (r() - 0.5) * 0.2, Y = y + (r() - 0.5) * 0.09, q = r(), z = r(), d = Y - f(Math.floor(X - x0)); if (d < -0.15) continue; put(X, Y, 0.25 * noise(X * 0.8, Y) + (z - 0.5) * 0.4, 0.15 + 0.2 * r(), 0.07 + 0.05 * q, d < 0.5 + 0.7 * q ? C.white : d > 1.9 + q ? C.snowDeep : C.snowBlue, 0.55 + 0.35 * z); } });
  // stakes at both ends, and the low rim that keeps it all in
  for (const [x, d] of [[a, 1], [b - 1, -1]] as const) { solid(pen, [[x + (d > 0 ? 0 : 0.02), 8.02], [x + 0.98, 8.02], [x + 0.98, 11.95], [x, 11.95]], L(COACH, COACHE, 0.85, { dir: () => 1.57 })); for (const u of [0.33, 0.66]) pen.line([[x + u, 8.1], [x + u, 11.9]], 0.035, COACHE, 0.55, u); pen.line([[x, 9.9], [x + 1, 9.9]], 0.07, C.gold, 0.8, x); pen.lift(); cap(pen, x - 0.06, x + 1.06, 8.04, 0.2, s + d); }
  solid(pen, rect(a + 0.04, 11.05, b - 0.04, 11.95), L(COACH, COACHE, 0.85)); pen.line([[a, 11.3], [b, 11.3]], 0.05, C.gold, 0.8, 4); for (let x = a + 1.4; x < b - 1; x += 1.45) pen.line([[x, 11.08], [x, 11.92]], 0.05, COACHE, 0.6, x); pen.lift(); rivets(pen, a, b, 11.72, 0.72, COACHE); if (dust) for (let i = 0; i < 6; i++) pen.stroke(a + 1 + r() * n, 8 - r() * 0.3, 0.1, 0.3, 0.05, C.white, 0.6 * dust); pen.lift();
}
/** A goods van with its sliding door; the brakeman's seat stood on the roof, out in the weather. */
export function van(pen: Pen, a: number, b: number, roll: number, v: number): void {
  under(pen, a, b, roll, v); solid(pen, rect(a, 8.05, b, 11.95), L(VAN, VANE, 0.92, { light: (_x, y) => 0.78 - (y - 8) * 0.1 })); for (let x = a + 0.5; x < b - 0.2; x += 0.5) pen.line([[x, 8.35], [x, 11.6]], 0.028, VANE, 0.42, x); pen.lift(); const m = (a + b) / 2;
  solid(pen, rect(m - 1.15, 8.75, m + 1.15, 11.7), L(VAN, VANE, 0.7, { dir: () => 1.57 })); pen.line([[m - 1.1, 11.6], [m + 1.1, 8.85]], 0.07, VANE, 0.7, 3); pen.line([[a + 0.3, 8.68], [b - 0.3, 8.68]], 0.08, STEELE, 0.8, 5); pen.line([[a, 11.62], [b, 11.62]], 0.06, C.gold, 0.8, 4); pen.lift();
  for (const x of [a + 0.55, b - 1.45]) { solid(pen, rect(x, 9.05, x + 0.9, 9.55), L(INK, VANE, 0.3, { edgeWidth: 0.04 })); for (const u of [0.25, 0.5, 0.75]) pen.seg(x + u * 0.9, 9.07, x + u * 0.9, 9.53, 0.035, VANE, 0.7, u); } pen.lift(); cap(pen, a - 0.2, b + 0.2, 8.05, 0.24, 7);
}
/** A long barrel on a cradle, and at its end the brakeman's shelter: a tin roof on two posts. */
export function tank(pen: Pen, a: number, roll: number, v: number): void {
  const b = a + 6, e = a + 9; under(pen, a, e, roll, v); const p: Pt[] = []; for (const [m, d] of [[b - 0.55, 1], [a + 0.55, -1]] as const) for (let i = 0; i <= 12; i++) { const g = (i / 12 - 0.5) * Math.PI; p.push([m + d * 0.5 * Math.cos(g) ** 0.7, 9.6 + d * 1.55 * Math.sin(g)]); } solid(pen, p, L(BODY, BODYE, 1.05, { step: 0.12, light: (_x, y) => (y < 9.1 ? 0.95 : y > 10.4 ? 0.3 : 0.62) }));
  for (const x of [a + 1.3, a + 3, a + 4.7]) pen.line(curve([[x, 8.08], [x + 0.09, 9.6], [x, 11.12]], false, 5), 0.075, C.gold, 0.85, x); pen.lift(); for (const x of [a + 1, a + 4.6]) solid(pen, [[x - 0.4, 11.9], [x - 0.2, 11.0], [x + 0.4, 11.0], [x + 0.6, 11.9]], L(STEEL, STEELE, 0.8)); solid(pen, rect(a + 0.02, 11.55, e, 11.95), L(STEEL, STEELE, 0.75, { step: 0.09 }));
  cap(pen, a + 0.3, b - 0.3, 8.1, 0.2, 9); for (let x = b + 0.15; x < e; x += 0.42) pen.seg(x, 11.0, x + 0.3, 11.0, 0.1, C.brownEdge, 0.85, x); pen.lift();
  // the shelter, open towards the engine
  for (const x of [b + 1.18]) pen.line([[x, 8], [x, 11]], 0.1, STEELE, 0.9, x); pen.line([[e - 0.12, 7.9], [e - 0.12, 8.7]], 0.09, STEELE, 0.9, 3); pen.lift(); solid(pen, [[b + 0.9, 7.98], [b + 0.95, 7.3], [e + 0.1, 7.3], [e + 0.15, 7.98]], L(VAN, VANE, 0.9)); cap(pen, b + 0.8, e + 0.25, 7.36, 0.34, 4);
}
/** Low, with nothing to hide behind: long timbers under a chain. */
export function flat(pen: Pen, a: number, b: number, roll: number, v: number): void {
  under(pen, a, b, roll, v); solid(pen, rect(a, 11.35, b, 11.95), L(COACH, COACHE, 0.85)); for (let k = 0; k < 2; k++) for (let i = 0; i < 1; i++) { const y = 11.35 - k * 0.66; solid(pen, [[a + 0.08 + k * 0.25, y - 0.63], [b - 0.05, y - 0.65], [b - 0.05, y], [a + 0.04 + k * 0.25, y]], L(C.wood, C.woodEdge, 0.85, { step: 0.11, light: (_x, q) => 0.75 - (q - y + 0.6) * 0.5 })); pen.line([[a + 0.5, y - 0.36], [a + 2.4, y - 0.3], [b - 0.6, y - 0.36]], 0.03, C.woodEdge, 0.5, k); pen.lift(); }
  for (const x of [a + 1.1, b - 1.1]) { pen.line([[x, 10.02], [x + 0.05, 10.7], [x, 11.6]], 0.09, STEELE, 0.9, x); } pen.lift(); cap(pen, a, b, 10.06, 0.16, 12);
}
/** The mail coach. Somebody sorted here; the lamps are still lit and the pigeonholes full. */
export function mail(pen: Pen, a: number, b: number, roll: number, v: number, t: number): void {
  under(pen, a, b, roll, v); solid(pen, rect(a, 9.05, b, 11.95), L(COACH, COACHE, 0.95)); pen.line([[a, 11.45], [b, 11.45]], 0.07, C.gold, 0.85, 4); pen.lift();
  for (const x of [a + 0.4, a + 2.9]) { solid(pen, rect(x, 9.55, x + 1.7, 11.05), L(C.lamp, C.lampEdge, 1.6, { rub: 0.72, step: 0.1, edgeWidth: 0.05 })); for (let i = 1; i < 4; i++) pen.seg(x + 0.05, 9.55 + i * 0.37, x + 1.65, 9.55 + i * 0.37, 0.04, C.brown, 0.8, i); for (let i = 0; i < 9; i++) pen.seg(x + 0.16 + (i % 5) * 0.32, 9.62 + (i % 4) * 0.37, x + 0.16 + (i % 5) * 0.32, 9.86 + (i % 4) * 0.37, 0.1, i % 3 ? C.paper : C.wood, 0.95, i); pen.lift(); }
  letter(pen, (a + b) / 2, 10.3, 0.05 * Math.sin(t * 5.3), 0.85); cap(pen, a - 0.15, b + 0.15, 9.06, 0.2, 14);
}
/** Tender, cab, boiler, chimney. Its nose is at 26. */
export function engine(pen: Pen, o: number, roll: number, v: number, t: number, steam: number): void {
  const X = (x: number): number => x + o, shake = v > 2 ? 0.03 * Math.sin(t * 41) : 0;
  // tender
  under(pen, X(0), X(6), roll, v); solid(pen, [[X(0.02), 8.4], [X(5.98), 8.4], [X(5.98), 11.95], [X(0.02), 11.95]], L(BODY, BODYE, 0.9)); for (const y of [9.2, 11.4]) pen.line([[X(0.1), y], [X(5.9), y]], 0.07, C.gold, 0.85, y); pen.lift(); rivets(pen, X(0), X(6), 8.75, 0.5, BODYE); const h: Pt[] = [[X(0.02), 8.5]]; for (let i = 0; i <= 14; i++) h.push([X(0.05 + i * 0.42), 8.0 - 0.13 * Math.abs(noise(i * 1.7, 3))]); h.push([X(5.98), 8.5]); solid(pen, h, L(COAL, COALE, 1.0, { step: 0.12, dir: (x) => noise(x * 3) * 2 })); const r = rng(77); for (let i = 0; i < 16; i++) { const x = X(0.3 + r() * 5.4), y = 8.08 + r() * 0.3, a = r() * 3; pen.stroke(x, y, a, 0.09, 0.05, i % 4 ? COALE : C.white, 0.85); } pen.lift(); hook(pen, X(6), X(7));
  // wheels and rods, under the boiler
  for (const [x, q] of [[8.6, 0.56], [12.3, 1.05], [15.0, 1.05], [17.7, 1.05], [21, 0.5], [22.4, 0.5]] as const) wheel(pen, X(x), 13.3, q, roll, v); const c = Math.cos(roll / 1.05) * 0.55, s = Math.sin(roll / 1.05) * 0.55;
  solid(pen, rect(X(7), 11.0, X(24.9), 11.75), L(STEEL, STEELE, 0.8, { step: 0.1 })); rivets(pen, X(7), X(25), 11.4, 0.6, STEELE);
  pen.line([[X(12.3) + c, 12.25 + s], [X(17.7) + c, 12.25 + s]], 0.17, STEELE, 0.95, 2); pen.line([[X(15) + c, 12.25 + s], [X(19.6) + c * 0.35, 12.0]], 0.12, STEELE, 0.95, 3); pen.lift(); solid(pen, rect(X(19.2), 11.5, X(20.7), 12.35), L(BODY, BODYE, 0.9));
  // boiler
  const q = curve([[X(11.4), 8.3], [X(12.2), 8.04], [X(19.4), 8.04], [X(20.6), 8.2], [X(20.95), 9.5], [X(20.6), 11.0], [X(11.4), 11.1]], true, 4); solid(pen, q, L(BODY, BODYE, 1.05, { light: (_x, y) => (y < 8.9 ? 0.95 : y > 10.2 ? 0.32 : 0.62) })); for (const x of [12.9, 15.9, 18.3]) pen.line([[X(x), 8.08], [X(x + 0.06), 9.6], [X(x), 11]], 0.1, C.gold, 0.9, x); pen.line([[X(11.6), 9.0], [X(20.4), 9.0]], 0.06, STEELE, 0.85, 3); pen.lift(); cap(pen, X(11.9), X(13.5), 8.08, 0.16, 5); cap(pen, X(16.5), X(18.9), 8.08, 0.16, 6);
  // the valve
  solid(pen, curve([[X(14.3), 8.12], [X(14.4), 7.72], [X(15), 7.55], [X(15.6), 7.72], [X(15.7), 8.12]], true, 4), L(C.gold, C.goldEdge, 1.1 + 0.5 * steam, { step: 0.08 }));
  // cab: one stands in it as in a cupboard, with the fire at one's knees
  solid(pen, rect(X(7), 6.9, X(11.4), 11.95), L(INK, BODYE, 0, { fill: BODY, rub: 0.1, much: 0.22 })); solid(pen, curve([[X(10.5), 10.9], [X(10.5), 10.05], [X(10.95), 9.7], [X(11.35), 10.05], [X(11.35), 10.9]], true, 3), L(HOT, HOTE, 1.5 + 0.3 * noise(t * 9), { rub: 0.75, step: 0.08 })); solid(pen, rect(X(11), 6.95, X(12), 8.2), L(BODY, BODYE, 0.95)); solid(pen, oval(X(11.5), 7.55, 0.3, 0.33, 0, 14), L(C.lamp, C.lampEdge, 1.8, { rub: 0.75, step: 0.08 })); solid(pen, rect(X(7), 11.0, X(11.2), 11.95), L(BODY, BODYE, 0.95)); pen.line([[X(7.1), 11.35], [X(11), 11.35]], 0.06, C.gold, 0.85, 1); pen.line([[X(7.12), 6.9], [X(7.12), 11]], 0.13, BODYE, 0.9, 1); pen.lift(); solid(pen, [[X(6.95), 6.95], [X(6.95), 6.25], [X(7.6), 6.04], [X(11.4), 6.04], [X(12.05), 6.25], [X(12.05), 6.95]], L(BODY, BODYE, 0.95)); cap(pen, X(6.85), X(12.15), 6.12, 0.24, 8);
  // chimney
  solid(pen, [[X(19.05), 8.2], [X(19.1), 6.0], [X(20.9), 6.0], [X(20.95), 8.2]], L(STEEL, STEELE, 0.85, { dir: () => 1.57 })); pen.line([[X(19.05), 7.1], [X(20.95), 7.1]], 0.1, C.gold, 0.9, 2); pen.lift(); solid(pen, curve([[X(18.05), 5.05 + shake], [X(21.95), 5.05 + shake], [X(21.8), 5.7], [X(20.95), 6.05], [X(19.05), 6.05], [X(18.2), 5.7]], true, 3), L(STEEL, STEELE, 0.9)); pen.line([[X(18.4), 5.12], [X(21.6), 5.12]], 0.1, HOT, 0.75 + 0.2 * noise(t * 8), 4); pen.lift();
  // the front: a round door, a deck, and the wheel out there in the wind
  solid(pen, oval(X(20.95), 9.55, 0.42, 1.2, 0, 18), L(STEEL, STEELE, 0.9)); solid(pen, rect(X(19.05), 10.03, X(25.9), 11.1), L(BODY, BODYE, 0.95)); pen.line([[X(19.2), 10.6], [X(25.8), 10.6]], 0.07, C.gold, 0.9, 2); pen.lift(); rivets(pen, X(19), X(26), 10.32, 0.6, BODYE); cap(pen, X(21.3), X(25.9), 10.07, 0.14, 11); solid(pen, [[X(24.3), 11.1], [X(25.95), 11.1], [X(27.2), 13.25], [X(24.3), 13.25]], L(IRON, STEELE, 0.95, { dir: () => 1.1 })); for (const u of [0.4, 0.8, 1.2]) pen.line([[X(24.4 + u), 11.15], [X(24.5 + u * 1.9), 13.2]], 0.05, STEELE, 0.8, u); pen.lift(); solid(pen, oval(X(25.55), 9.72, 0.3, 0.3, 0, 14), L(C.lamp, C.lampEdge, 2.1, { rub: 0.95, step: 0.08 }));
}
/** The brake wheel. `ice` 1 whole to 0 gone; `turn` its angle. */
export function brake(pen: Pen, x: number, y: number, base: number, cracks: number, need: number, turn: number, shiver = 0): void {
  const X = x + 0.05 * shiver; pen.line([[x, base], [x, y]], 0.17, STEELE, 0.95, 2); pen.lift(); solid(pen, rect(x - 0.28, base - 0.12, x + 0.28, base + 0.06), L(STEEL, STEELE));
  pen.shape(oval(X, y, 0.72, 0.72, 0, 22), { edge: INK, edgeWidth: 0.34, edgeLight: 1 }); pen.shape(oval(X, y, 0.72, 0.72, 0, 22), { edge: C.gold, edgeWidth: 0.2, edgeLight: 1 }); for (let i = 0; i < 5; i++) { const a = turn + i * 1.2566; pen.seg(X, y, X + Math.cos(a) * 0.68, y + Math.sin(a) * 0.68, 0.1, C.goldEdge, 0.95, i); } pen.lift(); pen.shape(oval(X, y, 0.18, 0.18, 0, 10), L(C.gold, C.goldEdge, 1.2, { step: 0.06 })); const left = 1 - cracks / need; if (left <= 0) return;
  const r = rng(41 + Math.round(x * 3)), p: Pt[] = []; for (let i = 0; i < 13; i++) { const a = (i / 13) * 6.283, gone = i % need < cracks, q = (gone ? 0.62 : 0.98 + 0.2 * r()) + (Math.sin(a) > 0.5 ? 0.22 : 0); p.push([X + Math.cos(a) * q, y + Math.sin(a) * q]); } pen.shape(p, { fill: C.ice, rub: 0.2 + 0.1 * left, much: 0.8, step: 0.15, sheer: true, dir: () => 0.9, light: (a, b) => 0.35 + 0.35 * noise(a * 2, b * 2), edge: C.iceEdge, edgeWidth: 0.09, edgeLight: 1 });
  for (let i = 0; i < 3; i++) { const u = X - 0.5 + i * 0.5, l = 0.3 + 0.25 * r(); pen.shape([[u - 0.1, y + 0.85], [u + 0.1, y + 0.85], [u, y + 0.95 + l]], L(C.ice, C.iceEdge, 0.9, { step: 0.07, edgeWidth: 0.03 })); }
  for (let k = 0; k < cracks; k++) { let a = 0.7 + k * 2.1, px = X, py = y; const w: Pt[] = [[px, py]]; for (let i = 0; i < 4; i++) { a += (r() - 0.5) * 1.3; px += Math.cos(a) * 0.3; py += Math.sin(a) * 0.3; w.push([px, py]); } pen.line(w, 0.11, PAPER, 0.95, k); pen.line(w.map(([c, d]) => [c + 0.03, d - 0.03] as Pt), 0.04, C.white, 1, k); } pen.lift();
}
