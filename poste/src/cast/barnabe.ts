// Barnabé, bear, woken too early. As large as a haystack, and about as fast; he has never taken his blanket off.
import { limb, oval, type Pt } from '../chalk/hand.ts';
import { ink, type Colour, type Pen } from '../chalk/pen.ts';
import { C } from '../chalk/things.ts';
import { COAT, COATE, INK, kit, MUST, MUSTE, OCHRE, OCHREE, PALE, sheet, TEAL, TEALE, type Stage } from './kit.ts';

const FUR = ink('#6f4a32'), FURE = ink('#c28f62'), DEEP = ink('#4c3324'), DEEPE = ink('#96694a'), MUZ = ink('#c8a078'), MUZE = ink('#f3d6ac'), CLAW = ink('#e8dcc4');
export function barnabe(pen: Pen, s: Stage): void {
  const k = kit(pen, s, 1.12), sit = s.does === 'sit' || s.does === 'sleep', d = sit ? 0.62 : 0, sway = 0.035 * Math.sin(s.t * 0.9), n = k.nod * 1.4 + (s.does === 'sleep' ? 0.14 : 0.03 * Math.sin(s.t * 0.9)), Y = (u: number, v: number): Pt => [u - v * sway * 0.4, v + d];
  const big = { step: 0.075, edgeWidth: 0.045 } as const, foot = (u: number, v: number, near: boolean) => { k.put(limb([[u - 0.2, v - 0.1], [u + 0.26, v - 0.09]], (t) => 0.125 - 0.02 * t, 4), near ? FUR : DEEP, near ? FURE : DEEPE, big); for (const c of [0, 0.09, 0.18]) k.ink([[u + 0.2 + c * 0.75, v - 0.1 + c * 0.25], [u + 0.29 + c * 0.7, v - 0.03]], 0.035, CLAW); };
  // legs
  if (!sit) for (const i of [1, 0]) { const [a, b] = k.foot(i, 0.13), u = i ? 0.42 : -0.38; k.put(limb([[u, -0.8], [u + a, -0.2 + b]], () => 0.31, 4), i ? DEEP : FUR, i ? DEEPE : FURE, big); foot(u + a, b, !i); }
  else k.put(limb([[0.1, -0.42], [0.62, -0.42], [0.98, -0.2]], (t) => 0.32 - 0.08 * t, 5), DEEP, DEEPE, big);
  // far arm
  if (s.does === 'hold' || s.does === 'read') { k.put(limb([Y(0.55, -1.75), Y(0.98, -1.42), Y(1.06, -1.52)], (t) => 0.24 - 0.05 * t, 5), DEEP, DEEPE, big); sheet(k, 1.18, -1.68 + d, -0.1, s.does === 'read'); } else k.put(limb([Y(0.55, -1.75), Y(0.92, -1.3), Y(s.talk ? 1.02 : 0.86, -0.92 + (s.talk ? 0.06 * Math.sin(s.t * 5) : 0))], (t) => 0.25 - 0.04 * t, 5), DEEP, DEEPE, big);
  k.blob([Y(0.10, -2.18), Y(-0.55, -2.08), Y(-1.0, -1.55), Y(-1.12, -0.92), [-0.84, -0.40 + d * 0.55], [-0.2, -0.26 + d * 0.4], [0.5, -0.30 + d * 0.4], [0.88, -0.55 + d * 0.6], Y(0.98, -1.12), Y(0.78, -1.80)], FUR, FURE, { ...big, dir: () => 1.4, light: (x) => 0.6 + 0.22 * ((x - s.x) * s.face) });
  k.blob([Y(0.36, -1.66), Y(0.22, -1.2), [0.24, -0.62 + d * 0.8], [0.54, -0.46 + d * 0.7], Y(0.84, -0.86), Y(0.86, -1.3), Y(0.66, -1.62)], MUZ, MUZE, { step: 0.07, much: 0.9, rub: 0.3, edgeWidth: 0.02, edgeLight: 0.6, halo: 0, dir: () => 1.35 });
  if (sit) { k.put(limb([[-0.35, -0.36], [0.25, -0.40], [0.72, -0.2]], (t) => 0.34 - 0.08 * t, 5), FUR, FURE, big); for (const [u, near] of [[1.05, false], [0.82, true]] as [number, boolean][]) { k.put(oval(u, -0.27, 0.17, 0.26, 0.12, 16), near ? FUR : DEEP, near ? FURE : DEEPE, big); k.put(oval(u + 0.03, -0.22, 0.085, 0.10, 0, 10), MUZ, MUZE, { step: 0.04, halo: 0, edgeWidth: 0.012 }); for (const c of [-0.08, 0.02, 0.11]) k.put(oval(u + c, -0.44 + Math.abs(c - 0.02) * 0.6, 0.034, 0.034, 0, 7), MUZ, MUZE, { step: 0.04, halo: 0, edgeWidth: 0.008 }); } }
  // head: it weighs, he carries it low
  const H = (u: number, v: number): Pt => [0.56 + u - sway * 0.8, -2.24 + v + n + d];
  for (const [u, v] of [[-0.30, -0.36], [0.22, -0.42]] as Pt[]) { k.put(oval(...H(u, v), 0.155, 0.155, 0, 14), FUR, FURE, big); k.put(oval(...H(u + 0.02, v + 0.03), 0.075, 0.075, 0, 10), MUZ, MUZE, { step: 0.04, halo: 0, edgeWidth: 0.012 }); }
  k.blob([H(-0.48, 0.10), H(-0.42, -0.26), H(-0.10, -0.44), H(0.26, -0.36), H(0.48, -0.08), H(0.44, 0.24), H(0.12, 0.40), H(-0.28, 0.38)], FUR, FURE, { ...big, dir: () => 0.3 });
  k.blob([H(0.14, 0.02), H(0.40, -0.06), H(0.64, 0.02), H(0.70, 0.16), H(0.54, 0.29), H(0.24, 0.31), H(0.08, 0.19)], MUZ, MUZE, { step: 0.055, edgeWidth: 0.026, halo: 0 }); k.blob([H(0.54, -0.03), H(0.68, -0.01), H(0.73, 0.06), H(0.64, 0.12), H(0.54, 0.06)], INK, MUZE, { much: 0, rub: 1, halo: 0, edgeWidth: 0.014 });
  { const o = 0.13 * k.mouth; if (o > 0.02) k.blob([H(0.36, 0.20), H(0.56, 0.18), H(0.60, 0.21 + o * 0.4), H(0.48, 0.23 + o), H(0.36, 0.22 + o * 0.6)], INK, MUZE, { much: 0, rub: 1, halo: 0, edgeWidth: 0.014 }); else k.ink([H(0.65, 0.13), H(0.56, 0.21), H(0.36, 0.20)], 0.026, DEEP); }
  // eyes that have not finished their night
  const lid = s.does === 'sleep' ? 1 : Math.max(0.35, Math.min(1, 0.55 + 0.45 * Math.sin(s.t * 0.8))); if (lid > 0.93) k.ink([H(0.12, -0.085), H(0.19, -0.06), H(0.26, -0.085)], 0.03, INK); else { k.put(oval(...H(0.19, -0.10), 0.062, 0.07, 0, 12), INK, INK, { much: 0, rub: 1, halo: 0, edgeWidth: 0.006 }); k.put(oval(...H(0.215, -0.10), 0.018, 0.018, 0, 7), C.white, C.white, { much: 0, rub: 1, halo: 0, edgeWidth: 0.004 }); k.put([H(0.10, -0.20), H(0.29, -0.20), H(0.28, -0.17 + 0.09 * lid), H(0.11, -0.16 + 0.09 * lid)], FUR, FUR, { step: 0.04, halo: 0, edgeWidth: 0.012, rub: 0.95 }); k.ink([H(0.105, -0.16 + 0.09 * lid), H(0.285, -0.165 + 0.09 * lid)], 0.028, DEEP); } k.ink([H(0.10, -0.26), H(0.28, -0.25)], 0.055, DEEP);
  // the blanket: one patch for every winter
  const B = (u: number, v: number): Pt => { const q = Y(u, v); return [q[0], Math.min(q[1], -0.06)]; }, edge: Pt[] = [B(0.30, -2.06), B(0.02, -2.30), B(-0.44, -2.26), B(-0.92, -1.92), B(-1.24, -1.2), B(-1.34, -0.55), B(-1.12, -0.46), B(-0.86, -0.56), B(-0.62, -0.46), B(-0.42, -0.62), B(-0.26, -1.05), B(0.06, -1.48), B(0.44, -1.66), B(0.48, -1.86)];
  k.blob(edge, OCHRE, OCHREE, { ...big, dir: () => 1.2, light: () => 0.6 });
  const patch = (u: number, v: number, w: number, h: number, a: number, c: Colour, ce: Colour) => { const Q = (x: number, y: number): Pt => B(u + x * Math.cos(a) - y * Math.sin(a), v + x * Math.sin(a) + y * Math.cos(a)); k.put([Q(-w, -h), Q(w, -h * 0.9), Q(w * 0.95, h), Q(-w * 0.92, h * 0.95)], c, ce, { step: 0.055, edgeWidth: 0.018, halo: 0, dir: () => a + 0.6 }); for (const e of [-0.5, 0.1, 0.7]) { k.ink([Q(w * e, -h * 1.12), Q(w * (e + 0.05), -h * 0.72)], 0.018, PALE, 0.85); k.ink([Q(w * 1.12, h * e), Q(w * 0.78, h * (e + 0.05))], 0.018, PALE, 0.85); } };
  patch(-0.06, -1.95, 0.20, 0.17, 0.35, TEAL, TEALE); patch(-0.52, -1.86, 0.19, 0.20, -0.25, MUST, MUSTE); patch(-0.42, -1.38, 0.21, 0.19, -0.1, COAT, COATE); patch(-0.88, -1.34, 0.20, 0.23, -0.3, TEAL, TEALE); patch(-1.0, -0.78, 0.18, 0.20, -0.12, MUST, MUSTE); patch(-0.62, -0.86, 0.15, 0.20, 0.1, FUR, FURE);
  // a paw keeps it closed
  k.put(limb([Y(-0.32, -1.62), Y(0.10, -1.18), Y(0.44, -1.56)], (t) => 0.23 - 0.05 * t, 6), FUR, FURE, big); k.put(oval(...Y(0.46, -1.62), 0.19, 0.17, -0.4, 14), FUR, FURE, big); for (const c of [0, 0.1, 0.2]) k.ink([Y(0.50 + c * 0.7, -1.74 + c * 0.5), Y(0.60 + c * 0.6, -1.70 + c * 0.6)], 0.032, CLAW);
}
