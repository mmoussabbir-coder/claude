// Ondine, otter, who keeps the ferry. She cannot stand still: the tail, the foot, the hook, something always goes.
import { limb, noise, oval, type Pt } from '../chalk/hand.ts';
import { ink, type Pen } from '../chalk/pen.ts';
import { C } from '../chalk/things.ts';
import { COAT, COATE, GOLD, GREY, INK, kit, PALE, sheet, type Stage } from './kit.ts';

const FUR = ink('#7a5240'), FURE = ink('#d09c74'), DEEP = ink('#543a2e'), DEEPE = ink('#a07658'), OIL = ink('#f0b92c'), OILE = ink('#ffe594'), OILD = ink('#b98518');
export function ondine(pen: Pen, s: Stage): void {
  const k = kit(pen, s, 1.12), t = s.t, go = s.does === 'walk', rock = go ? 0 : Math.sin(t * 2.6), lean = 0.055 * rock + (s.talk ? 0.05 : 0), n = k.nod + 0.012 * Math.sin(t * 5.2), S = (u: number, v: number): Pt => [u - v * lean, v + 0.018 * Math.abs(Math.cos(t * 2.6))];
  // the tail writes on the ground
  k.put(limb([[-0.10, -0.30], [-0.36, -0.12], [-0.64, -0.07], [-0.92 - 0.03 * rock, -0.12 - 0.10 * Math.abs(Math.sin(t * 3.4))], [-1.06, -0.24 - 0.16 * Math.sin(t * 3.4)]], (q) => 0.115 * (1 - q) ** 0.7 + 0.025, 7), FUR, FURE, { dir: () => 0.1 });
  for (const i of [1, 0]) { const [a, b] = k.foot(i, 0.15), tap = !go && i ? -0.05 * Math.max(0, Math.sin(t * 7)) * (noise(t * 0.5, 4) > -0.1 ? 1 : 0) : 0, u = i ? 0.13 : -0.11; k.put(limb([S(u * 0.8, -0.34), [u + a, -0.07 + b]], () => 0.085, 3), i ? DEEP : FUR, i ? DEEPE : FURE); k.put([[u + a - 0.08, -0.01 + b], [u + a - 0.05, -0.09 + b], [u + a + 0.10, -0.08 + b + tap], [u + a + 0.19, -0.02 + b + tap], [u + a + 0.16, 0.0 + b]], i ? DEEP : FUR, i ? DEEPE : FURE, { step: 0.04, edgeWidth: 0.024 }); }
  // boathook: a long ash pole, one iron finger
  const hold = s.does === 'hold' || s.does === 'read', tilt = 0.05 * Math.sin(t * 1.3) + (s.does === 'point' ? 0.42 : 0.04), h0: Pt = S(0.44, -0.62), G = (d: number, e = 0): Pt => [h0[0] + Math.sin(tilt) * d + Math.cos(tilt) * e, h0[1] - Math.cos(tilt) * d + Math.sin(tilt) * e];
  if (!hold) { k.put(limb([G(-0.64), G(0.2), G(1.42)], () => 0.030, 5), C.wood, C.woodEdge, { step: 0.04, edgeWidth: 0.022 }); k.put(limb([G(1.36), G(1.66)], (q) => 0.036 - 0.02 * q, 3), C.iron, C.ironEdge, { step: 0.035, edgeWidth: 0.022 }); k.put(limb([G(1.44, 0.0), G(1.50, 0.11), G(1.43, 0.18), G(1.32, 0.16)], (q) => 0.03 - 0.012 * q, 5), C.iron, C.ironEdge, { step: 0.03, edgeWidth: 0.02 }); }
  k.arm(S(0.10, -0.86), S(0.30, -0.76), hold ? S(0.42, -0.80) : h0, 0.06, DEEP, DEEPE, DEEP);
  // long body, a sleeveless oilskin
  k.blob([S(0.04, -1.02), S(-0.12, -0.94), S(-0.19, -0.66), S(-0.24, -0.38), S(-0.14, -0.22), S(0.08, -0.20), S(0.20, -0.34), S(0.19, -0.62), S(0.17, -0.92)], FUR, FURE, { dir: () => 1.5 });
  k.blob([S(0.12, -0.96), S(0.06, -0.7), S(0.07, -0.34), S(0.17, -0.32), S(0.20, -0.6), S(0.19, -0.9)], PALE, PALE, { step: 0.045, edgeWidth: 0.014, halo: 0 });
  k.blob([S(0.03, -0.99), S(-0.14, -0.93), S(-0.23, -0.62), S(-0.30, -0.33), S(-0.10, -0.27), S(0.09, -0.32), S(0.09, -0.62), S(0.13, -0.93)], COAT, COATE, { dir: () => 1.4 }); k.ink([S(0.10, -0.88), S(0.085, -0.6), S(0.08, -0.35)], 0.024, COATE); for (const v of [-0.78, -0.62, -0.46]) k.put(oval(...S(0.045, v), 0.02, 0.02, 0, 7), GOLD, GOLD, { much: 0, rub: 1, halo: 0, edgeWidth: 0.005 });
  // flat head, more whiskers than chin
  const H = (u: number, v: number): Pt => { const q = S(0.06 + u, -1.13 + v + n); return q; };
  k.put(oval(...H(-0.15, -0.02), 0.045, 0.045, 0, 9), FUR, FURE); k.blob([H(-0.19, 0.04), H(-0.14, -0.13), H(0.05, -0.16), H(0.22, -0.05), H(0.31, 0.06), H(0.20, 0.15), H(-0.08, 0.17)], FUR, FURE, { dir: () => 0.2 });
  k.blob([H(0.08, 0.04), H(0.22, 0.0), H(0.32, 0.06), H(0.25, 0.14 + 0.03 * k.mouth), H(0.08, 0.17 + 0.03 * k.mouth), H(-0.06, 0.13)], PALE, PALE, { step: 0.04, edgeWidth: 0.014, halo: 0 }); k.put(oval(...H(0.30, 0.015), 0.042, 0.032, 0, 9), INK, GREY, { much: 0, rub: 1, halo: 0, edgeWidth: 0.01 }); k.ink([H(0.28, 0.06), H(0.21, 0.10 + 0.035 * k.mouth), H(0.13, 0.085)], 0.016, INK);
  for (const v of [0.05, 0.08, 0.11]) k.ink([H(0.19, v), H(0.38, v * 2.4 - 0.10 + 0.015 * Math.sin(t * 6))], 0.010, PALE, 0.75); k.eye(...H(0.125, -0.022), 0.036, s.does === 'sleep' ? 1 : 0);
  // sou'wester: short brim before, long brim behind
  k.blob([H(-0.26, 0.10), H(-0.42, 0.08), H(-0.33, -0.04), H(-0.13, -0.15), H(0.12, -0.17), H(0.27, -0.17), H(0.17, -0.11), H(0.0, -0.095), H(-0.15, -0.01)], OILD, OILE, { much: 1.6, step: 0.045, dir: () => 0.3 }); k.blob([H(-0.19, -0.08), H(-0.15, -0.28), H(-0.01, -0.36), H(0.13, -0.29), H(0.17, -0.16), H(0.0, -0.13)], OIL, OILE, { much: 1.8, rub: 0.6, dir: () => 0.9 }); k.ink([H(-0.03, -0.35), H(-0.04, -0.14)], 0.018, OILE, 0.8); k.ink([H(-0.12, -0.02), H(-0.05, 0.18), H(0.02, 0.18)], 0.014, OILE, 0.7);
  if (hold) { sheet(k, 0.52, -0.86, -0.15, s.does === 'read'); k.arm(S(-0.08, -0.86), S(0.06, -0.66), S(0.40, -0.76), 0.062, FUR, FURE, FUR); } else if (s.talk) k.arm(S(-0.08, -0.86), S(0.02, -0.64), S(0.24, -0.80 + 0.11 * Math.sin(t * 9)), 0.062, FUR, FURE, FUR); else k.arm(S(-0.08, -0.86), S(-0.27, -0.70), S(-0.12, -0.54), 0.062, FUR, FURE, FUR);
}
