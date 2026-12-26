// A plain stand-in for Rousse, until the drawing of the fight is there.
import { limb, oval, type Pt } from '../chalk/hand.ts';
import { ink, type Pen } from '../chalk/pen.ts';
import { C } from '../chalk/things.ts';
import { GREY, INK, kit, PALE, sheet, TEAL, TEALE, type Stage } from './kit.ts';

const FUR = ink('#d2622a'), FURE = ink('#ffb07a');
export function vixen(pen: Pen, s: Stage): void {
  const k = kit(pen, s), n = k.nod, w = Math.sin(s.t * 1.6), hold = s.does === 'hold' || s.does === 'read';
  k.put(limb([[-0.12, -0.34], [-0.46, -0.24], [-0.74, -0.40], [-0.80, -0.70 + 0.05 * w]], (t) => 0.07 + 0.13 * Math.sin(t * 2.7), 7), FUR, FURE); k.put(limb([[-0.80, -0.60 + 0.03 * w], [-0.80, -0.86 + 0.06 * w]], (t) => 0.13 - 0.10 * t, 4), PALE, C.white);
  for (const i of [1, 0]) { const [a, b] = k.foot(i), u = i ? 0.12 : -0.08; k.put(limb([[u, -0.45], [u + a, -0.06 + b]], () => 0.06, 3), INK, GREY); k.put(limb([[u + a - 0.04, -0.045 + b], [u + a + 0.12, -0.04 + b]], () => 0.05, 3), INK, GREY); }
  k.blob([[0.02, -1.06], [-0.15, -0.94], [-0.22, -0.56], [-0.12, -0.34], [0.12, -0.34], [0.20, -0.58], [0.16, -0.94]], FUR, FURE, { dir: () => 1.5 }); k.blob([[0.10, -0.96], [0.04, -0.6], [0.10, -0.4], [0.17, -0.6], [0.16, -0.9]], PALE, PALE, { step: 0.045, edgeWidth: 0.014, halo: 0 });
  const H = (u: number, v: number): Pt => [0.06 + u, -1.22 + v + n]; for (const u of [-0.14, 0.08]) k.put([H(u - 0.08, -0.08), H(u - 0.03, -0.36), H(u + 0.09, -0.12)], FUR, FURE, { dir: () => 1.4 });
  k.blob([H(-0.20, 0.02), H(-0.13, -0.16), H(0.06, -0.17), H(0.20, -0.04), H(0.40, 0.08), H(0.18, 0.16), H(-0.10, 0.16)], FUR, FURE); k.blob([H(0.06, 0.08), H(0.22, 0.03), H(0.39, 0.085), H(0.18, 0.15 + 0.03 * k.mouth), H(-0.02, 0.15)], PALE, PALE, { step: 0.04, edgeWidth: 0.014, halo: 0 }); k.put(oval(...H(0.40, 0.07), 0.032, 0.028, 0, 8), INK, GREY, { much: 0, rub: 1, halo: 0, edgeWidth: 0.008 }); k.eye(...H(0.10, -0.03), 0.034, s.does === 'sleep' ? 1 : 0);
  k.blob([[-0.14, -1.06], [0.06, -1.10], [0.20, -1.0], [0.10, -0.86], [-0.10, -0.72], [-0.34, -0.60], [-0.26, -0.90]], TEAL, TEALE, { dir: () => 0.8 }); if (hold) sheet(k, 0.42, -0.82, -0.15, s.does === 'read'); k.arm([0.02, -0.90], [0.10, -0.68], hold ? [0.30, -0.76] : [0.20, -0.56], 0.06, FUR, FURE, INK);
}
