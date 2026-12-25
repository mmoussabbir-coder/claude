// The people of the valley. Each one is a silhouette first: one must know who it is from the outline alone.
import { curve, limb, noise, oval, type Pt } from '../chalk/hand.ts';
import { ink, type Colour, type Look, type Pen } from '../chalk/pen.ts';
import { C } from '../chalk/things.ts';

export type Who = 'leon' | 'anatole' | 'firmin' | 'gaspard' | 'hortense' | 'margot' | 'rousse' | 'berthe' | 'barnabe' | 'ondine' | 'aristide';
export interface Stage { x: number; y: number; face: 1 | -1; t: number; boil: number; /** Speaking now. */ talk: boolean; /** What the hands do. */ does?: 'idle' | 'read' | 'point' | 'sleep' | 'hold' | 'sit' }
const INK = ink('#0c0e16'), PALE = ink('#fff0da'), GREY = ink('#8d97a8'), GREYE = ink('#c6cfdc'), COAT = ink('#3c6590'), COATE = ink('#86b4dc'), MUST = ink('#d9a03a'), MUSTE = ink('#ffd98a'), MARM = ink('#a06a40'), MARME = ink('#dca878'), TEAL = ink('#2a7f7c'), TEALE = ink('#6fcfc0'), BOAR = ink('#6e5a52'), BOARE = ink('#b89c88'), SNOUT = ink('#d99a88'), OCHRE = ink('#b9782f'), OCHREE = ink('#f0b96a'), CAT = ink('#7f93ab'), CATE = ink('#c3d3e6'), PINK = ink('#ff9a8c'), GOLD = ink('#ffd95a');

function kit(pen: Pen, s: Stage) {
  const seed = 1 + (s.boil % 4), breath = 0.012 * Math.sin(s.t * 1.9), nod = s.talk ? 0.022 * Math.sin(s.t * 9) + 0.02 * noise(s.t * 4, 3) : 0, P = (u: number, v: number): Pt => [s.x + u * s.face, s.y + v * (1 + breath)];
  const M = (q: readonly Pt[]): Pt[] => q.map(([u, v]) => P(u, v));
  const put = (q: readonly Pt[], fill: Colour, edge: Colour, o: Partial<Look> = {}) => pen.shape(M(q), { fill, edge, much: 1.4, rub: 0.46, step: 0.055, edgeWidth: 0.034, edgeLight: 0.95, light: () => 0.72, seed, halo: 0.05, ...o });
  const blob = (q: Pt[], fill: Colour, edge: Colour, o: Partial<Look> = {}) => put(curve(q, true, 5), fill, edge, o);
  const arm = (a: Pt, m: Pt, e: Pt, w: number, fill: Colour, edge: Colour, paw: Colour) => { put(limb([a, m, e], (t) => w * (1.15 - 0.35 * t), 5), fill, edge); put(oval(e[0], e[1], w * 0.82, w * 0.75, 0, 12), paw, paw, { step: 0.04, halo: 0 }); };
  const eye = (u: number, v: number, r = 0.045, sleepy = 0) => { const shut = sleepy || Math.abs(noise(Math.floor(s.t * 2.3), s.x)) > 0.86; if (shut) { pen.line(M([[u - r, v], [u, v + r * 0.5], [u + r, v]]), 0.024, INK, 0.95, 2); pen.lift(); } else { put(oval(u, v, r, r * 1.25, 0, 12), INK, INK, { much: 0, rub: 1, edgeWidth: 0.006, halo: 0 }); put(oval(u + r * 0.35, v - r * 0.5, r * 0.32, r * 0.32, 0, 7), C.white, C.white, { much: 0, rub: 1, edgeWidth: 0.004, halo: 0 }); } };
  const ink_ = (q: readonly Pt[], w: number, c: Colour, a = 0.95) => { pen.line(M(q), w, c, a, 4, false, 0.3); pen.lift(); };
  return { P, M, put, blob, arm, eye, ink: ink_, nod, mouth: s.talk ? Math.max(0, 0.5 + 0.6 * Math.sin(s.t * 17) + 0.4 * noise(s.t * 6, 1)) : 0 };
}
/** The letter, open or closed, in someone's hand. */
function sheet(k: ReturnType<typeof kit>, u: number, v: number, a: number, open: boolean): void { const L = (x: number, y: number): Pt => [u + x * Math.cos(a) - y * Math.sin(a), v + x * Math.sin(a) + y * Math.cos(a)], h = open ? 0.24 : 0.12; k.put([L(-0.18, -h), L(0.18, -h), L(0.18, h), L(-0.18, h)], PALE, C.white, { rub: 0.85, edgeWidth: 0.024 }); if (open) for (let i = 0; i < 4; i++) k.ink([L(-0.12, -0.15 + i * 0.09), L(0.11 - (i === 3 ? 0.1 : 0), -0.15 + i * 0.09)], 0.014, COAT, 0.8); else k.put(oval(...L(0, 0.0), 0.04, 0.04, 0, 9), C.red, C.red, { rub: 1, much: 0, halo: 0, edgeWidth: 0.008 }); }

/** Anatole, badger. Thirty years of rounds in his shoulders; a coat that was once the blue of the post. */
export function anatole(pen: Pen, s: Stage): void {
  const k = kit(pen, s), n = k.nod, read = s.does === 'read';
  k.put(limb([[-0.13, -0.3], [-0.15, -0.05]], () => 0.12, 3), INK, GREY, { much: 0.6 }); k.put(limb([[0.14, -0.3], [0.15, -0.05]], () => 0.12, 3), INK, GREY, { much: 0.6 }); for (const u of [-0.11, 0.21]) k.put(limb([[u - 0.12, -0.05], [u + 0.13, -0.045]], () => 0.07, 3), C.brown, C.brownEdge);
  k.arm([0.12, -0.92], [0.36, -0.78], read ? [0.42, -0.86] : [0.46, -0.62], 0.10, COAT, COATE, INK);
  k.blob([[0.02, -1.16], [-0.24, -1.04], [-0.42, -0.66], [-0.40, -0.22], [-0.20, -0.14], [0.16, -0.14], [0.36, -0.24], [0.38, -0.64], [0.24, -1.02]], COAT, COATE, { dir: () => 1.4, light: (x) => 0.62 + 0.3 * ((x - s.x) * s.face) });
  k.ink([[0.12, -1.02], [0.17, -0.6], [0.14, -0.16]], 0.03, COATE); for (const v of [-0.78, -0.56, -0.34]) k.put(oval(0.21, v, 0.028, 0.028, 0, 8), GOLD, GOLD, { much: 0, rub: 1, halo: 0, edgeWidth: 0.006 });
  // head: long, white, two black roads across the eyes
  const H = (u: number, v: number): Pt => [0.08 + u, -1.32 + v + n];
  k.put(oval(...H(-0.17, -0.19), 0.085, 0.085, 0, 12), INK, PALE, { much: 0.4 }); k.put(oval(...H(0.07, -0.23), 0.075, 0.075, 0, 12), INK, PALE, { much: 0.4 });
  k.blob([H(-0.27, -0.02), H(-0.18, -0.21), H(0.04, -0.25), H(0.20, -0.12), H(0.40, 0.04), H(0.41, 0.13), H(0.18, 0.21), H(-0.12, 0.22)], PALE, C.white, { dir: () => 0.2 });
  k.blob([H(-0.22, -0.13), H(-0.02, -0.175), H(0.16, -0.08), H(0.30, 0.03), H(0.27, 0.075), H(0.08, 0.035), H(-0.14, 0.03), H(-0.25, 0.05)], INK, GREY, { much: 0.25, rub: 0.95, edgeWidth: 0.012, halo: 0 });
  k.put(oval(...H(0.10, -0.045), 0.042, 0.042, 0, 10), PALE, PALE, { much: 0, rub: 1, halo: 0, edgeWidth: 0.005 }); k.eye(...H(0.108, -0.043), 0.03, s.does === 'sleep' ? 1 : 0); k.put(oval(...H(0.42, 0.065), 0.055, 0.045, 0, 10), INK, GREY, { much: 0, rub: 1, halo: 0, edgeWidth: 0.014 });
  k.blob([H(0.16, 0.13), H(0.34, 0.10), H(0.44, 0.17), H(0.36, 0.25 + 0.03 * k.mouth), H(0.20, 0.26 + 0.05 * k.mouth), H(0.06, 0.20)], GREYE, C.white, { step: 0.035, edgeWidth: 0.02, halo: 0, dir: () => 1.2 });
  k.blob([[-0.22, -1.10], [0.04, -1.16], [0.27, -1.08], [0.25, -0.95], [0.02, -0.92], [-0.24, -0.97]], MUST, MUSTE, { dir: () => 0.2 }); k.put(limb([[-0.12, -0.98], [-0.17, -0.78], [-0.14, -0.62]], (t) => 0.075 + 0.02 * t, 4), MUST, MUSTE);
  if (read) sheet(k, 0.5, -0.92, -0.15, true); else { k.put(limb([[0.50, 0.02], [0.49, -0.66], [0.42, -0.74]], () => 0.032, 5), C.wood, C.woodEdge, { step: 0.04 }); }
  k.arm([-0.12, -0.94], [-0.24, -0.66], read ? [0.30, -0.80] : [-0.10, -0.46], 0.105, COAT, COATE, INK);
}
/** Firmin, marmot, who was asleep. */
export function firmin(pen: Pen, s: Stage): void {
  const k = kit(pen, s), n = k.nod + 0.02 * Math.sin(s.t * 1.1);
  k.put(limb([[-0.22, -0.14], [-0.44, -0.10], [-0.58, -0.20]], (t) => 0.10 - 0.03 * t, 5), MARM, MARME); for (const u of [-0.14, 0.16]) k.put(limb([[u - 0.08, -0.05], [u + 0.13, -0.045]], () => 0.065, 3), C.brown, C.brownEdge);
  k.blob([[0.0, -0.82], [-0.23, -0.66], [-0.36, -0.34], [-0.28, -0.08], [0.02, -0.03], [0.28, -0.08], [0.33, -0.34], [0.22, -0.66]], MARM, MARME, { dir: () => 1.4 }); k.blob([[0.10, -0.66], [0.02, -0.4], [0.08, -0.12], [0.24, -0.14], [0.28, -0.36], [0.2, -0.6]], PALE, PALE, { step: 0.045, edgeWidth: 0.015, halo: 0 });
  const H = (u: number, v: number): Pt => [0.05 + u, -0.93 + v + n];
  k.put(oval(...H(-0.16, -0.13), 0.06, 0.06, 0, 10), MARM, MARME); k.blob([H(-0.25, 0.02), H(-0.17, -0.18), H(0.05, -0.20), H(0.24, -0.05), H(0.30, 0.09), H(0.14, 0.20), H(-0.14, 0.19)], MARM, MARME);
  k.blob([H(0.10, 0.03), H(0.27, 0.02), H(0.32, 0.10), H(0.18, 0.18), H(0.05, 0.14)], PALE, PALE, { step: 0.04, edgeWidth: 0.014, halo: 0 }); k.put([H(0.17, 0.12), H(0.25, 0.12), H(0.245, 0.215 + 0.03 * k.mouth), H(0.175, 0.215 + 0.03 * k.mouth)], C.white, C.white, { rub: 1, much: 0, halo: 0, edgeWidth: 0.012 }); k.ink([H(0.21, 0.12), H(0.21, 0.21)], 0.01, INK); k.put(oval(...H(0.30, 0.035), 0.04, 0.032, 0, 9), INK, GREY, { much: 0, rub: 1, halo: 0, edgeWidth: 0.01 });
  k.eye(...H(0.10, -0.045), 0.036, s.does === 'sleep' || Math.sin(s.t * 0.7) > 0.75 ? 1 : 0); k.ink([H(0.04, -0.10), H(0.15, -0.095)], 0.028, C.brown);
  // the nightcap goes its own way
  const w = 0.05 * Math.sin(s.t * 1.7); k.blob([H(-0.24, -0.08), H(-0.16, -0.24), H(0.02, -0.36), H(-0.14, -0.46 + w), H(-0.36, -0.36 + w), H(-0.34, -0.29 + w), H(-0.16, -0.35), H(0.0, -0.25), H(0.18, -0.12)].slice(0, 5).concat([H(-0.40, -0.30 + w), H(-0.24, -0.30), H(0.10, -0.30), H(0.20, -0.12)]), COAT, COATE, { dir: () => 0.9 }); k.put(limb([H(-0.25, -0.07), H(0.0, -0.13), H(0.21, -0.10)], () => 0.05, 4), PALE, C.white, { step: 0.04 }); k.put(oval(...H(-0.41, -0.28 + w), 0.07, 0.07, 0, 10), PALE, C.white, { step: 0.035 });
  k.blob([[-0.20, -0.74], [0.06, -0.80], [0.20, -0.70], [0.10, -0.56], [0.06, -0.22], [-0.06, -0.05], [-0.40, -0.03], [-0.42, -0.36]], TEAL, TEALE, { dir: () => 1.1 }); for (const [a, b] of [[-0.32, -0.42], [-0.22, -0.2], [-0.12, -0.56]]) k.put([[a - 0.05, b - 0.05], [a + 0.05, b - 0.045], [a + 0.05, b + 0.05], [a - 0.05, b + 0.045]], MUST, MUSTE, { step: 0.035, edgeWidth: 0.012, halo: 0 });
  k.arm([0.05, -0.62], [0.17, -0.50], [0.12, -0.42], 0.07, MARM, MARME, MARM);
}
/** Gaspard, boar, driver of the plough. As wide as his door. */
export function gaspard(pen: Pen, s: Stage): void {
  const k = kit(pen, s), n = k.nod;
  for (const u of [-0.2, 0.22]) { k.put(limb([[u, -0.45], [u, -0.06]], () => 0.17, 3), TEAL, TEALE, { much: 1 }); k.put(limb([[u - 0.13, -0.06], [u + 0.17, -0.05]], () => 0.085, 3), INK, GREY, { much: 0.5 }); }
  k.arm([0.22, -1.22], [0.56, -1.0], [0.60, -0.72], 0.14, OCHRE, OCHREE, BOAR);
  k.blob([[0.0, -1.55], [-0.36, -1.38], [-0.58, -0.94], [-0.52, -0.42], [-0.22, -0.28], [0.26, -0.28], [0.52, -0.42], [0.58, -0.92], [0.38, -1.38]], OCHRE, OCHREE, { dir: () => 1.45, light: (x) => 0.62 + 0.28 * ((x - s.x) * s.face) });
  k.blob([[0.06, -1.25], [0.05, -0.8], [-0.02, -0.34], [0.24, -0.32], [0.48, -0.44], [0.52, -0.86], [0.36, -1.2]], TEAL, TEALE, { dir: () => 1.5, edgeWidth: 0.025, halo: 0 }); for (const u of [0.13, 0.36]) k.put(oval(u, -1.12, 0.035, 0.035, 0, 8), GOLD, GOLD, { much: 0, rub: 1, halo: 0, edgeWidth: 0.006 });
  const H = (u: number, v: number): Pt => [0.14 + u, -1.62 + v + n];
  k.blob([H(-0.34, 0.02), H(-0.26, -0.24), H(0.02, -0.32), H(0.26, -0.16), H(0.46, 0.0), H(0.50, 0.17), H(0.30, 0.27), H(-0.10, 0.31), H(-0.31, 0.20)], BOAR, BOARE, { dir: () => 0.35 });
  k.blob([H(0.42, -0.03), H(0.58, 0.0), H(0.60, 0.15), H(0.45, 0.20), H(0.37, 0.09)], SNOUT, PINK, { step: 0.04, edgeWidth: 0.022, halo: 0 }); for (const v of [0.05, 0.11]) k.put(oval(...H(0.555, v), 0.017, 0.023, 0, 7), INK, INK, { much: 0, rub: 1, halo: 0, edgeWidth: 0.004 });
  k.put(curve([H(0.30, 0.21), H(0.36, 0.16), H(0.44, 0.02), H(0.41, 0.17), H(0.35, 0.25)], true, 4), PALE, C.white, { rub: 0.95, step: 0.04, edgeWidth: 0.015 });
  k.blob([H(0.12, 0.17), H(0.32, 0.15), H(0.46, 0.22), H(0.40, 0.33 + 0.05 * k.mouth), H(0.22, 0.37 + 0.06 * k.mouth), H(0.05, 0.30)], GREY, GREYE, { step: 0.04, edgeWidth: 0.02, halo: 0, dir: () => 1.2 });
  k.eye(...H(0.18, -0.06), 0.04, s.does === 'sleep' ? 1 : 0); k.ink([H(0.07, -0.14), H(0.28, -0.12)], 0.05, INK);
  // cap with flaps
  k.blob([H(-0.33, -0.12), H(-0.28, -0.36), H(0.0, -0.46), H(0.22, -0.34), H(0.27, -0.18), H(0.0, -0.20)], C.brown, C.brownEdge, { dir: () => 0.2 }); k.blob([H(-0.30, -0.18), H(-0.12, -0.18), H(-0.10, 0.12), H(-0.20, 0.24), H(-0.33, 0.12)], C.brown, C.brownEdge, { dir: () => 1.5 }); k.put(limb([H(-0.30, -0.19), H(0.0, -0.25), H(0.28, -0.19)], () => 0.055, 4), PALE, C.white, { step: 0.04 });
  k.arm([-0.26, -1.22], [-0.50, -0.92], s.talk ? [-0.34, -0.72 + 0.05 * Math.sin(s.t * 7)] : [-0.44, -0.60], 0.15, OCHRE, OCHREE, BOAR);
}
/** Margot, cat, keeper of the station. Straight as a timetable. */
export function margot(pen: Pen, s: Stage): void {
  const k = kit(pen, s), n = k.nod, read = s.does === 'read', w = Math.sin(s.t * 1.4);
  k.put(limb([[-0.16, -0.24], [-0.42, -0.20], [-0.54, -0.46], [-0.44 + 0.05 * w, -0.72]], (t) => 0.065 - 0.015 * t, 6), CAT, CATE); for (const u of [-0.08, 0.12]) k.put(limb([[u - 0.06, -0.045], [u + 0.11, -0.04]], () => 0.052, 3), INK, GREY, { much: 0.5 });
  k.arm([0.08, -0.92], [0.27, -0.80], read ? [0.36, -0.88] : [0.33, -0.66], 0.07, TEAL, TEALE, CAT);
  k.blob([[0.02, -1.10], [-0.17, -1.02], [-0.22, -0.72], [-0.34, -0.12], [-0.10, -0.06], [0.14, -0.06], [0.30, -0.12], [0.20, -0.72], [0.17, -1.0]], TEAL, TEALE, { dir: () => 1.5, light: (x) => 0.62 + 0.35 * ((x - s.x) * s.face) }); k.ink([[0.08, -1.0], [0.10, -0.6], [0.12, -0.08]], 0.026, TEALE); for (const v of [-0.86, -0.68, -0.50]) k.put(oval(0.145, v, 0.022, 0.022, 0, 7), GOLD, GOLD, { much: 0, rub: 1, halo: 0, edgeWidth: 0.005 }); k.ink([[-0.21, -0.68], [0.0, -0.64], [0.2, -0.68]], 0.035, TEALE);
  const H = (u: number, v: number): Pt => [0.06 + u, -1.26 + v + n];
  k.put([H(-0.20, -0.10), H(-0.19, -0.37), H(-0.02, -0.19)], CAT, CATE, { dir: () => 1.4 }); k.put([H(0.03, -0.19), H(0.13, -0.38), H(0.20, -0.08)], CAT, CATE, { dir: () => 1.4 }); k.put([H(0.08, -0.19), H(0.13, -0.30), H(0.165, -0.13)], PINK, PINK, { step: 0.035, halo: 0, edgeWidth: 0.01 });
  k.blob([H(-0.22, 0.02), H(-0.15, -0.17), H(0.06, -0.20), H(0.21, -0.08), H(0.25, 0.07), H(0.10, 0.18), H(-0.12, 0.17)], CAT, CATE, { dir: () => 0.2 }); k.blob([H(0.08, 0.05), H(0.21, 0.02), H(0.26, 0.08), H(0.14, 0.17), H(0.02, 0.15)], PALE, PALE, { step: 0.035, edgeWidth: 0.014, halo: 0 });
  k.put(oval(...H(0.235, 0.035), 0.025, 0.02, 0, 8), PINK, PINK, { much: 0, rub: 1, halo: 0, edgeWidth: 0.006 }); k.ink([H(0.23, 0.07), H(0.17, 0.10 + 0.03 * k.mouth), H(0.12, 0.09)], 0.014, INK); for (const v of [0.05, 0.085]) k.ink([H(0.16, v + 0.01), H(0.38, v * 2 - 0.04)], 0.009, PALE, 0.7);
  k.eye(...H(0.10, -0.035), 0.036, s.does === 'sleep' ? 1 : 0); { const c = oval(...H(0.105, -0.03), 0.078, 0.078, 0, 16); pen.line(k.M([...c, c[0]]), 0.020, GOLD, 0.95, 3, false, 0.1); pen.lift(); k.ink([H(0.03, -0.03), H(-0.13, -0.05)], 0.018, GOLD); }
  k.blob([H(-0.19, -0.13), H(-0.13, -0.24), H(0.03, -0.26), H(0.11, -0.19), H(-0.02, -0.15)], COAT, COATE, { step: 0.04 }); k.ink([H(-0.18, -0.13), H(0.0, -0.15), H(0.12, -0.18)], 0.026, GOLD);
  k.blob([[-0.12, -1.10], [0.05, -1.13], [0.18, -1.07], [0.15, -0.98], [0.0, -0.97], [-0.13, -1.0]], PALE, C.white, { step: 0.04 });
  if (read) { sheet(k, 0.42, -0.95, -0.1, true); k.arm([-0.08, -0.92], [0.04, -0.76], [0.30, -0.82], 0.07, TEAL, TEALE, CAT); } else { k.arm([-0.08, -0.92], [-0.17, -0.70], [-0.04, -0.58], 0.07, TEAL, TEALE, CAT); if (s.does === 'hold') sheet(k, 0.40, -0.72, -0.2, false); }
}
export const PEOPLE: Partial<Record<Who, (pen: Pen, s: Stage) => void>> = { anatole, firmin, gaspard, margot };
/** How high above their feet their words hang. */
export const HEIGHT: Record<Who, number> = { leon: 2.0, anatole: 2.1, firmin: 1.85, gaspard: 2.6, hortense: 3.25, margot: 2.05, rousse: 2.0, berthe: 1.9, barnabe: 3.4, ondine: 1.8, aristide: 2.4 };
export const INKS: Record<Who, string> = { leon: '#ffd9a8', anatole: '#bcd8f4', firmin: '#9fe0d2', gaspard: '#ffcf8a', hortense: '#ffe98a', margot: '#b9f0e6', rousse: '#ff9a5c', berthe: '#fff0da', barnabe: '#d8b48c', ondine: '#8fdcf0', aristide: '#e6d3a8' };
