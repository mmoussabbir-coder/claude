// Berthe, goose, baker. Large, quick, white with flour as much as with feathers. She has fallen from the pass: one wing in a bread cloth.
import { limb, noise, oval, type Pt } from '../chalk/hand.ts';
import { ink, type Pen } from '../chalk/pen.ts';
import { C } from '../chalk/things.ts';
import { COAT, COATE, INK, kit, MUST, MUSTE, PALE, sheet, type Stage } from './kit.ts';

const DOWN = ink('#dfe9f2'), WHITE = ink('#ffffff'), BEAK = ink('#f2a52e'), BEAKE = ink('#ffd98a'), CRUST = ink('#c07a34'), CRUSTE = ink('#f3c583');
/** A big round loaf, scored three times. */
export function loaf(k: ReturnType<typeof kit>, u: number, v: number): void {
  k.blob([[u - 0.24, v + 0.08], [u - 0.2, v - 0.09], [u, v - 0.16], [u + 0.21, v - 0.09], [u + 0.25, v + 0.08], [u, v + 0.11]], CRUST, CRUSTE, { much: 1.7, rub: 0.6, step: 0.045, dir: () => 0.3 }); for (const d of [-0.12, 0, 0.12]) k.ink([[u + d - 0.03, v - 0.1 + Math.abs(d) * 0.3], [u + d + 0.03, v + 0.02]], 0.03, PALE, 0.9);
}
export function berthe(pen: Pen, s: Stage): void {
  // her head never drifts: it is here, then it is there
  const k = kit(pen, s, 1.14), q = Math.floor(s.t * 1.7), e = Math.min(1, (s.t * 1.7 - q) * 7), a = noise(q * 7.3, 1), b = noise((q - 1) * 7.3, 1), dart = (b + (a - b) * e) * (s.does === 'sleep' ? 0 : s.talk ? 0.09 : 0.06), n = k.nod;
  for (const i of [1, 0]) { const [du, dv] = k.foot(i, 0.14), u = (i ? 0.2 : -0.08) + du; k.put(limb([[i ? 0.16 : -0.06, -0.3], [u, -0.07 + dv]], () => 0.05, 3), BEAK, BEAKE, { step: 0.04 }); k.put([[u - 0.09, -0.02 + dv], [u - 0.02, -0.1 + dv], [u + 0.2, -0.05 + dv], [u + 0.23, 0.0 + dv], [u + 0.13, -0.01 + dv], [u + 0.09, 0.015 + dv], [u + 0.02, -0.005 + dv]], BEAK, BEAKE, { step: 0.04, edgeWidth: 0.022 }); }
  // the wing that still works
  const far = (w: Pt, h: Pt) => { k.put(limb([[0.26, -0.84], w, h], (t) => 0.13 - 0.05 * t, 5), DOWN, WHITE, { light: () => 0.5 }); for (const d of [-0.5, 0, 0.5]) k.ink([h, [h[0] + 0.1 * Math.cos(d - 0.4), h[1] + 0.1 * Math.sin(d - 0.4)]], 0.045, WHITE); };
  if (s.does === 'hold' || s.does === 'read') { sheet(k, 0.72, -0.86, -0.18, s.does === 'read'); far([0.5, -0.66], [0.62, -0.76]); } else if (s.does === 'point') { loaf(k, 0.66, -0.76); far([0.44, -0.54], [0.62, -0.64]); } else if (s.talk) far([0.56, -0.74], [0.72, -0.92 + 0.10 * Math.sin(s.t * 11)]); else far([0.56, -0.62], [0.42, -0.42]);
  k.blob([[0.14, -1.04], [-0.14, -0.98], [-0.40, -0.78], [-0.62, -0.72], [-0.80, -0.92], [-0.76, -0.62], [-0.56, -0.36], [-0.28, -0.2], [0.10, -0.15], [0.40, -0.26], [0.54, -0.56], [0.42, -0.90]], DOWN, WHITE, { much: 1.6, dir: () => 0.5, light: (x, y) => 0.98 - Math.max(0, (y - s.y + 0.8)) * 0.75 + ((x - s.x) * s.face) * 0.2 });
  for (const [u, v] of [[-0.7, -0.8], [-0.62, -0.62], [-0.5, -0.5]] as Pt[]) k.ink([[u, v], [u + 0.13, v + 0.05]], 0.022, COATE, 0.6);
  // apron, and what a night at the oven leaves on it
  k.blob([[0.16, -0.94], [0.40, -0.90], [0.53, -0.58], [0.45, -0.26], [0.2, -0.16], [0.02, -0.2], [0.10, -0.55]], COAT, COATE, { dir: () => 1.5, edgeWidth: 0.026, halo: 0 }); for (const d of [0.13, 0.25, 0.37]) k.ink([[d + 0.05, -0.86 + Math.abs(d - 0.25)], [d + 0.08, -0.55], [d + 0.03, -0.24]], 0.022, COATE, 0.75); for (const [u, v, r] of [[0.30, -0.42, 0.07], [0.40, -0.62, 0.05], [0.17, -0.3, 0.045]]) for (let i = 0; i < 5; i++) k.ink([[u + r * noise(i, 1), v + r * noise(i, 2)], [u + r * noise(i, 3), v + r * noise(i, 4)]], 0.035, WHITE, 0.8);
  // neck, head, beak
  const H = (u: number, v: number): Pt => [0.28 + dart + u, -1.74 + v + n]; k.put(limb([[0.18, -0.84], [0.05 + dart * 0.3, -1.12], [0.12 + dart * 0.7, -1.44], H(-0.05, 0.04)], (t) => 0.22 * (1 - t) ** 1.5 + 0.10, 7), DOWN, WHITE, { much: 1.6, dir: () => 1.4, light: () => 0.9 });
  k.blob([H(-0.17, 0.05), H(-0.14, -0.12), H(0.02, -0.18), H(0.17, -0.09), H(0.18, 0.06), H(0.02, 0.15)], DOWN, WHITE, { much: 1.6, light: () => 0.92 }); const o = 0.075 * k.mouth;
  k.blob([H(0.12, 0.05), H(0.24, 0.05 + o), H(0.34, 0.07 + o), H(0.22, 0.125 + o), H(0.11, 0.115)], CRUST, BEAKE, { step: 0.035, edgeWidth: 0.018, halo: 0 }); k.blob([H(0.10, -0.115), H(0.20, -0.10), H(0.37, 0.0), H(0.39, 0.05), H(0.25, 0.055), H(0.11, 0.07)], BEAK, BEAKE, { step: 0.035, edgeWidth: 0.022, halo: 0, much: 1.8 }); k.ink([H(0.22, -0.045), H(0.26, -0.025)], 0.022, INK);
  k.eye(...H(0.055, -0.03), 0.038, s.does === 'sleep' ? 1 : 0); k.ink([H(-0.005, -0.098), H(0.10, -0.105 - 0.02 * k.mouth)], 0.024, COAT, 0.95);
  // a kerchief knotted behind, whose ends never keep still
  const w = 0.05 * Math.sin(s.t * 5.1); k.put(limb([H(-0.15, 0.0), H(-0.27, -0.02 + w), H(-0.36, 0.07 + w)], (t) => 0.035 + 0.02 * t, 4), MUST, MUSTE, { step: 0.04 }); k.put(limb([H(-0.15, 0.02), H(-0.24, 0.09 - w), H(-0.27, 0.2 - w)], (t) => 0.035 + 0.015 * t, 4), MUST, MUSTE, { step: 0.04 });
  k.blob([H(-0.18, 0.09), H(-0.19, -0.12), H(-0.02, -0.235), H(0.13, -0.17), H(0.02, -0.125), H(-0.07, -0.02)], MUST, MUSTE, { dir: () => 0.6 }); for (const [u, v] of [[-0.1, -0.13], [0.03, -0.17], [-0.13, -0.02]]) k.ink([H(u, v), H(u + 0.012, v)], 0.036, PALE);
  // the other wing, in its cloth
  k.blob([[0.10, -0.86], [-0.22, -0.88], [-0.52, -0.66], [-0.62, -0.46], [-0.34, -0.42], [0.02, -0.44], [0.24, -0.60]], DOWN, WHITE, { much: 1.5, dir: () => 0.4, light: () => 0.74 }); for (const d of [0, 0.1, 0.2]) k.ink([[-0.54 + d, -0.49 + d * 0.2], [-0.40 + d, -0.56]], 0.022, COATE, 0.65);
  k.put(limb([[0.20, -1.12], [0.06, -0.92], [-0.24, -0.66]], () => 0.045, 5), MUST, MUSTE, { step: 0.04, edgeWidth: 0.022 }); k.put(limb([[0.24, -1.10], [0.29, -0.86], [0.20, -0.58]], () => 0.045, 5), MUST, MUSTE, { step: 0.04, edgeWidth: 0.022 });
  k.blob([[0.27, -0.70], [0.10, -0.66], [-0.24, -0.70], [-0.44, -0.62], [-0.36, -0.44], [-0.06, -0.36], [0.20, -0.44]], MUST, MUSTE, { dir: () => 0.2 }); for (const d of [0, 0.15, 0.3, 0.45]) k.ink([[-0.32 + d, -0.65], [-0.28 + d, -0.40 - Math.abs(d - 0.25) * 0.1]], 0.024, C.brown, 0.85); for (const v of [-0.58, -0.47]) k.ink([[-0.40 + (v + 0.58), v], [-0.06, v + 0.03], [0.24, v]], 0.024, C.brown, 0.85);
}
