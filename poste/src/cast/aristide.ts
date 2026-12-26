// Aristide, chamois, who keeps the refuge. Tall, narrow, in no hurry; he looks at people over his spectacles and at the mountain through them.
import { curve, limb, oval, type Pt } from '../chalk/hand.ts';
import { ink, type Pen } from '../chalk/pen.ts';
import { C } from '../chalk/things.ts';
import { GOLD, GREY, GREYE, INK, kit, MUST, MUSTE, PALE, sheet, type Stage } from './kit.ts';

const FUR = ink('#a5825c'), FURE = ink('#e6c79a'), DARK = ink('#3c2c26'), DARKE = ink('#8d6f58'), CAPE = ink('#6f6a58'), CAPEE = ink('#cfc6a4'), HORN = ink('#4a4444'), HORNE = ink('#c9bdaa');
export function aristide(pen: Pen, s: Stage): void {
  const k = kit(pen, s, 1.12), n = k.nod * 0.7, w = 0.03 * Math.sin(s.t * 1.5), hold = s.does === 'hold' || s.does === 'read';
  for (const i of [1, 0]) { const [a, b] = k.foot(i, 0.17), u = i ? 0.13 : -0.10; k.put(limb([[u, -0.62], [u + a * 0.6 + 0.03, -0.32 + b * 0.5], [u + a, -0.08 + b]], () => 0.062, 5), DARK, DARKE, { much: 1 }); k.put([[u + a - 0.07, 0.0 + b], [u + a - 0.055, -0.12 + b], [u + a + 0.06, -0.12 + b], [u + a + 0.13, 0.0 + b]], INK, GREY, { much: 0.4, step: 0.04 }); }
  if (hold) { k.put(limb([[0.10, -1.24], [0.34, -1.08], [0.44, -1.10]], (t) => 0.10 - 0.04 * t, 5), CAPE, CAPEE); sheet(k, 0.56, -1.20, -0.12, s.does === 'read'); k.put(oval(0.46, -1.10, 0.05, 0.05, 0, 10), DARK, DARKE, { step: 0.035 }); }
  // the cape falls straight, and has been mended at the hem
  k.blob([[0.02, -1.46], [-0.20, -1.36], [-0.31, -1.0], [-0.42 - w, -0.44], [-0.24, -0.40], [-0.10, -0.46], [0.06, -0.40], [0.22, -0.46], [0.36 + w * 0.6, -0.42], [0.31, -0.95], [0.22, -1.36]], CAPE, CAPEE, { dir: () => 1.5, light: (x) => 0.62 + 0.5 * ((x - s.x) * s.face) }); for (const [a, b, c] of [[-0.12, -0.2, -0.24], [0.02, -0.03, -0.05], [0.14, 0.17, 0.2]]) k.ink([[a, -1.2], [b, -0.8], [c - w * 0.5, -0.47]], 0.024, CAPEE, 0.7);
  k.put([[-0.36, -0.60], [-0.20, -0.57], [-0.215, -0.44], [-0.385, -0.46]], C.brown, C.brownEdge, { step: 0.04, edgeWidth: 0.016, halo: 0 });
  // neck and long face, a dark road from the horn to the nose
  const H = (u: number, v: number): Pt => [0.10 + u, -1.72 + v + n]; k.put(limb([[0.0, -1.34], [0.02, -1.5], H(-0.03, 0.02)], (t) => 0.135 - 0.035 * t, 4), FUR, FURE, { dir: () => 1.4 });
  for (const [o, c, e] of [[0.07, HORN, HORNE], [-0.02, HORN, HORNE]] as const) k.put(limb([H(o - 0.03, -0.14), H(o + 0.01, -0.33), H(o - 0.02, -0.46), H(o - 0.12, -0.47), H(o - 0.15, -0.40)], (t) => 0.034 - 0.02 * t, 6), c, e, { step: 0.035, edgeWidth: 0.022 });
  k.put(curve([H(-0.10, -0.08), H(-0.22, -0.20), H(-0.34, -0.17 + 0.03 * Math.sin(s.t * 2.7)), H(-0.24, -0.06)], true, 4), FUR, FURE, { step: 0.04 }); k.blob([H(-0.14, 0.06), H(-0.12, -0.13), H(0.05, -0.17), H(0.19, -0.04), H(0.33, 0.13), H(0.33, 0.21), H(0.20, 0.23), H(0.0, 0.15)], PALE, C.white, { dir: () => 0.7 });
  k.blob([H(-0.02, -0.12), H(0.10, -0.10), H(0.24, 0.06), H(0.30, 0.14), H(0.20, 0.13), H(0.06, 0.02), H(-0.05, -0.04)], DARK, DARKE, { much: 0.5, rub: 0.95, edgeWidth: 0.012, halo: 0 }); k.put(oval(...H(0.325, 0.155), 0.038, 0.032, 0, 9), INK, GREY, { much: 0, rub: 1, halo: 0, edgeWidth: 0.010 }); k.ink([H(0.32, 0.20), H(0.25, 0.205 + 0.03 * k.mouth), H(0.18, 0.18)], 0.016, DARK);
  k.put(curve([H(0.16, 0.20), H(0.26, 0.225 + 0.03 * k.mouth), H(0.22, 0.32 + 0.03 * k.mouth), H(0.17, 0.42 + 0.02 * k.mouth), H(0.12, 0.30)], true, 4), GREYE, C.white, { step: 0.035, edgeWidth: 0.018, halo: 0, dir: () => 1.4 });
  { const up = s.talk && s.does !== 'sleep' && Math.sin(s.t * 0.9) > 0.55 ? 1 : 0, g = H(0.125, 0.005 - 0.035 * up), c = oval(...g, 0.085, 0.085, 0, 18); k.put(c, PALE, GOLD, { much: 0.6, rub: 0.9, step: 0.035, edgeWidth: 0.012, halo: 0 }); k.eye(g[0] + 0.015, g[1] - 0.012 + 0.02 * up, 0.032, s.does === 'sleep' ? 1 : 0); pen.line(k.M([...c, c[0]]), 0.026, GOLD, 0.95, 3, false, 0.1); pen.lift(); k.ink([[g[0] - 0.085, g[1] - 0.01], H(-0.12, -0.03)], 0.02, GOLD); k.ink([H(0.03, -0.135), H(0.15, -0.12)], 0.032, GREYE);
    // a finger puts them back where they never stay
    if (!hold && up) k.arm([0.12, -1.24], [0.36, -1.28], [g[0] + 0.12, g[1] + 0.09], 0.07, CAPE, CAPEE, DARK); }
  k.blob([[-0.17, -1.42], [0.02, -1.49], [0.21, -1.42], [0.24, -1.30], [0.03, -1.24], [-0.20, -1.30]], GREYE, C.white, { step: 0.045, dir: () => 0.2 });
  // the rope: over the shoulder, three turns, never undone in vain
  for (const o of [0, 0.045]) { const l = curve([[0.20 - o, -1.31 + o * 0.3], [0.04 - o, -1.14], [-0.10 - o, -0.98]], false, 5); pen.line(k.M(l), 0.062, INK, 0.95, 2, false, 0); pen.line(k.M(l), 0.040, MUST, 0.95, 3, false, 0.15); } for (const [o, r] of [[0, 0.25], [0.035, 0.205], [-0.03, 0.165]]) { const c = oval(-0.16 + o, -0.80 + 0.012 * Math.sin(s.t * 1.5), r * 0.80, r * 1.1, 0.15, 20); pen.line(k.M([...c, c[0]]), 0.075, INK, 0.9, 5, false, 0); pen.line(k.M([...c, c[0]]), 0.052, MUST, 0.95, 3, false, 0.15); for (let i = 0; i < 20; i += 2) k.ink([c[i], [c[i][0] + 0.02, c[i][1] + 0.03]], 0.02, MUSTE, 0.9); } pen.lift(); k.put(limb([[-0.26, -1.0], [-0.16, -0.97], [-0.06, -1.01]], () => 0.036, 4), MUST, MUSTE, { step: 0.035, edgeWidth: 0.02 });
}
