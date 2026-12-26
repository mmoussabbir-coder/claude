// The people of the valley. Each one is a silhouette first: one must know who it is from the outline alone.
import { curve, limb, oval, type Pt } from '../chalk/hand.ts';
import type { Pen } from '../chalk/pen.ts';
import { C } from '../chalk/things.ts';
import { aristide } from './aristide.ts';
import { barnabe } from './barnabe.ts';
import { berthe } from './berthe.ts';
import { owl } from './big.ts';
import { BOAR, BOARE, CAT, CATE, COAT, COATE, GOLD, GREY, GREYE, INK, kit, MARM, MARME, MUST, MUSTE, OCHRE, OCHREE, PALE, PINK, sheet, SNOUT, TEAL, TEALE, type Stage, type Who } from './kit.ts';
import { ondine } from './ondine.ts';
import { lamp, machine, sack } from './props.ts';
import { vixen } from './vixen.ts';
export type { Stage, Who } from './kit.ts';

/** Anatole, badger. Thirty years of rounds in his shoulders; a coat that was once the blue of the post. */
export function anatole(pen: Pen, s: Stage): void {
  const k = kit(pen, s), n = k.nod, read = s.does === 'read';
  for (const i of [0, 1]) { const [a, b] = k.foot(i), u = i ? 0.145 : -0.14; k.put(limb([[u, -0.3], [u + a, -0.05 + b]], () => 0.12, 3), INK, GREY, { much: 0.6 }); } for (const i of [0, 1]) { const [a, b] = k.foot(i), u = i ? 0.21 : -0.11; k.put(limb([[u + a - 0.12, -0.05 + b], [u + a + 0.13, -0.045 + b]], () => 0.07, 3), C.brown, C.brownEdge); }
  const reach = s.does === 'reach', bag = s.does === 'leave'; if (reach) { const j = 0.02 * Math.sin(s.t * 23); k.arm([0.12, -0.96], [0.42, -1.22], [0.44 + j, -1.60], 0.10, COAT, COATE, INK); k.ink([[0.46 + j, -1.66], [0.50 + j, -1.80]], 0.03, C.woodEdge); k.put(oval(0.50 + j, -1.86, 0.035, 0.06, 0, 8), C.lamp, C.lampEdge, { much: 1, rub: 1, step: 0.03, halo: 0, edgeWidth: 0.012 }); } else k.arm([0.12, -0.92], [0.36, -0.78], read || s.does === 'hold' ? [0.42, -0.86] : [0.46, -0.62], 0.10, COAT, COATE, INK);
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
  if (read || s.does === 'hold') sheet(k, 0.5, -0.92, -0.15, read); else if (!reach) { k.put(limb([[0.50, 0.02], [0.49, -0.66], [0.42, -0.74]], () => 0.032, 5), C.wood, C.woodEdge, { step: 0.04 }); }
  if (bag) { const w = 0.02 * Math.sin(s.t * 1.3), B = (u: number, v: number): Pt => [-0.24 + u + w * v, -0.40 + v]; k.ink([B(-0.09, 0.06), B(-0.07, -0.05), B(0.07, -0.05), B(0.09, 0.06)], 0.035, C.brownEdge); k.put(curve([B(-0.24, 0.06), B(0.24, 0.06), B(0.28, 0.34), B(-0.28, 0.34)], true, 3), C.wood, C.woodEdge, { step: 0.045, dir: () => 0.1 }); k.ink([B(-0.24, 0.12), B(0, 0.16), B(0.24, 0.12)], 0.028, C.brown); k.put(oval(...B(0, 0.16), 0.03, 0.03, 0, 8), GOLD, GOLD, { much: 0, rub: 1, halo: 0, edgeWidth: 0.006 }); }
  k.arm([-0.12, -0.94], [-0.24, -0.66], read ? [0.30, -0.80] : bag ? [-0.24, -0.44] : [-0.10, -0.46], 0.105, COAT, COATE, INK);
}
/** Firmin, marmot, who was asleep. */
export function firmin(pen: Pen, s: Stage): void {
  const k = kit(pen, s), n = k.nod + 0.02 * Math.sin(s.t * 1.1);
  k.put(limb([[-0.22, -0.14], [-0.44, -0.10], [-0.58, -0.20]], (t) => 0.10 - 0.03 * t, 5), MARM, MARME); for (const i of [0, 1]) { const [a, b] = k.foot(i, 0.1), u = (i ? 0.16 : -0.14) + a; k.put(limb([[u - 0.08, -0.05 + b], [u + 0.13, -0.045 + b]], () => 0.065, 3), C.brown, C.brownEdge); }
  k.blob([[0.0, -0.82], [-0.23, -0.66], [-0.36, -0.34], [-0.28, -0.08], [0.02, -0.03], [0.28, -0.08], [0.33, -0.34], [0.22, -0.66]], MARM, MARME, { dir: () => 1.4 }); k.blob([[0.10, -0.66], [0.02, -0.4], [0.08, -0.12], [0.24, -0.14], [0.28, -0.36], [0.2, -0.6]], PALE, PALE, { step: 0.045, edgeWidth: 0.015, halo: 0 });
  const H = (u: number, v: number): Pt => [0.05 + u, -0.93 + v + n];
  k.put(oval(...H(-0.16, -0.13), 0.06, 0.06, 0, 10), MARM, MARME); k.blob([H(-0.25, 0.02), H(-0.17, -0.18), H(0.05, -0.20), H(0.24, -0.05), H(0.30, 0.09), H(0.14, 0.20), H(-0.14, 0.19)], MARM, MARME);
  k.blob([H(0.10, 0.03), H(0.27, 0.02), H(0.32, 0.10), H(0.18, 0.18), H(0.05, 0.14)], PALE, PALE, { step: 0.04, edgeWidth: 0.014, halo: 0 }); k.put([H(0.17, 0.12), H(0.25, 0.12), H(0.245, 0.215 + 0.03 * k.mouth), H(0.175, 0.215 + 0.03 * k.mouth)], C.white, C.white, { rub: 1, much: 0, halo: 0, edgeWidth: 0.012 }); k.ink([H(0.21, 0.12), H(0.21, 0.21)], 0.01, INK); k.put(oval(...H(0.30, 0.035), 0.04, 0.032, 0, 9), INK, GREY, { much: 0, rub: 1, halo: 0, edgeWidth: 0.01 });
  k.eye(...H(0.10, -0.045), 0.036, s.does === 'sleep' || Math.sin(s.t * 0.7) > 0.75 ? 1 : 0); k.ink([H(0.04, -0.10), H(0.15, -0.095)], 0.028, C.brown);
  // the nightcap goes its own way
  const w = 0.05 * Math.sin(s.t * 1.7); k.blob([H(-0.24, -0.08), H(-0.16, -0.24), H(0.02, -0.36), H(-0.14, -0.46 + w), H(-0.36, -0.36 + w), H(-0.34, -0.29 + w), H(-0.16, -0.35), H(0.0, -0.25), H(0.18, -0.12)].slice(0, 5).concat([H(-0.40, -0.30 + w), H(-0.24, -0.30), H(0.10, -0.30), H(0.20, -0.12)]), COAT, COATE, { dir: () => 0.9 }); k.put(limb([H(-0.25, -0.07), H(0.0, -0.13), H(0.21, -0.10)], () => 0.05, 4), PALE, C.white, { step: 0.04 }); k.put(oval(...H(-0.41, -0.28 + w), 0.07, 0.07, 0, 10), PALE, C.white, { step: 0.035 });
  k.blob([[-0.20, -0.74], [0.06, -0.80], [0.20, -0.70], [0.10, -0.56], [0.06, -0.22], [-0.06, -0.05], [-0.40, -0.03], [-0.42, -0.36]], TEAL, TEALE, { dir: () => 1.1 }); for (const [a, b] of [[-0.32, -0.42], [-0.22, -0.2], [-0.12, -0.56]]) k.put([[a - 0.05, b - 0.05], [a + 0.05, b - 0.045], [a + 0.05, b + 0.05], [a - 0.05, b + 0.045]], MUST, MUSTE, { step: 0.035, edgeWidth: 0.012, halo: 0 });
  if (s.does === 'hold' || s.does === 'read') { sheet(k, 0.44, -0.60, -0.15, s.does === 'read'); k.arm([0.05, -0.62], [0.20, -0.48], [0.32, -0.54], 0.07, MARM, MARME, MARM); } else k.arm([0.05, -0.62], [0.17, -0.50], [0.12, -0.42], 0.07, MARM, MARME, MARM);
}
/** Gaspard, boar, driver of the plough. As wide as his door. */
export function gaspard(pen: Pen, s: Stage): void {
  const k = kit(pen, s), n = k.nod;
  for (const i of [0, 1]) { const [a, b] = k.foot(i), u = i ? 0.22 : -0.2; k.put(limb([[u, -0.45], [u + a, -0.06 + b]], () => 0.17, 3), TEAL, TEALE, { much: 1 }); k.put(limb([[u + a - 0.13, -0.06 + b], [u + a + 0.17, -0.05 + b]], () => 0.085, 3), INK, GREY, { much: 0.5 }); }
  const paper = s.does === 'hold' || s.does === 'read'; if (paper) { k.arm([0.22, -1.22], [0.56, -1.02], [0.70, -1.10], 0.14, OCHRE, OCHREE, BOAR); sheet(k, 0.84, -1.22, -0.12, s.does === 'read'); } else k.arm([0.22, -1.22], [0.56, -1.0], [0.60, -0.72], 0.14, OCHRE, OCHREE, BOAR);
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
  const k = kit(pen, s), write = s.does === 'write', n = k.nod + (write ? 0.03 : 0), read = s.does === 'read' || write, w = Math.sin(s.t * 1.4);
  k.put(limb([[-0.16, -0.24], [-0.42, -0.20], [-0.54, -0.46], [-0.44 + 0.05 * w, -0.72]], (t) => 0.065 - 0.015 * t, 6), CAT, CATE); for (const i of [0, 1]) { const [a, b] = k.foot(i, 0.13), u = (i ? 0.12 : -0.08) + a; k.put(limb([[u - 0.06, -0.045 + b], [u + 0.11, -0.04 + b]], () => 0.052, 3), INK, GREY, { much: 0.5 }); }
  k.arm([0.08, -0.92], [0.27, -0.80], read ? [0.36, -0.88] : [0.33, -0.66], 0.07, TEAL, TEALE, CAT);
  k.blob([[0.02, -1.10], [-0.17, -1.02], [-0.22, -0.72], [-0.34, -0.12], [-0.10, -0.06], [0.14, -0.06], [0.30, -0.12], [0.20, -0.72], [0.17, -1.0]], TEAL, TEALE, { dir: () => 1.5, light: (x) => 0.62 + 0.35 * ((x - s.x) * s.face) }); k.ink([[0.08, -1.0], [0.10, -0.6], [0.12, -0.08]], 0.026, TEALE); for (const v of [-0.86, -0.68, -0.50]) k.put(oval(0.145, v, 0.022, 0.022, 0, 7), GOLD, GOLD, { much: 0, rub: 1, halo: 0, edgeWidth: 0.005 }); k.ink([[-0.21, -0.68], [0.0, -0.64], [0.2, -0.68]], 0.035, TEALE);
  const H = (u: number, v: number): Pt => [0.06 + u, -1.26 + v + n];
  k.put([H(-0.20, -0.10), H(-0.19, -0.37), H(-0.02, -0.19)], CAT, CATE, { dir: () => 1.4 }); k.put([H(0.03, -0.19), H(0.13, -0.38), H(0.20, -0.08)], CAT, CATE, { dir: () => 1.4 }); k.put([H(0.08, -0.19), H(0.13, -0.30), H(0.165, -0.13)], PINK, PINK, { step: 0.035, halo: 0, edgeWidth: 0.01 });
  k.blob([H(-0.22, 0.02), H(-0.15, -0.17), H(0.06, -0.20), H(0.21, -0.08), H(0.25, 0.07), H(0.10, 0.18), H(-0.12, 0.17)], CAT, CATE, { dir: () => 0.2 }); k.blob([H(0.08, 0.05), H(0.21, 0.02), H(0.26, 0.08), H(0.14, 0.17), H(0.02, 0.15)], PALE, PALE, { step: 0.035, edgeWidth: 0.014, halo: 0 });
  k.put(oval(...H(0.235, 0.035), 0.025, 0.02, 0, 8), PINK, PINK, { much: 0, rub: 1, halo: 0, edgeWidth: 0.006 }); k.ink([H(0.23, 0.07), H(0.17, 0.10 + 0.03 * k.mouth), H(0.12, 0.09)], 0.014, INK); for (const v of [0.05, 0.085]) k.ink([H(0.16, v + 0.01), H(0.38, v * 2 - 0.04)], 0.009, PALE, 0.7);
  k.eye(...H(0.10, -0.035), 0.036, s.does === 'sleep' ? 1 : 0); { const c = oval(...H(0.105, -0.03), 0.078, 0.078, 0, 16); pen.line(k.M([...c, c[0]]), 0.020, GOLD, 0.95, 3, false, 0.1); pen.lift(); k.ink([H(0.03, -0.03), H(-0.13, -0.05)], 0.018, GOLD); }
  k.blob([H(-0.19, -0.13), H(-0.13, -0.24), H(0.03, -0.26), H(0.11, -0.19), H(-0.02, -0.15)], COAT, COATE, { step: 0.04 }); k.ink([H(-0.18, -0.13), H(0.0, -0.15), H(0.12, -0.18)], 0.026, GOLD);
  k.blob([[-0.12, -1.10], [0.05, -1.13], [0.18, -1.07], [0.15, -0.98], [0.0, -0.97], [-0.13, -1.0]], PALE, C.white, { step: 0.04 });
  if (read) { sheet(k, 0.42, -0.95, -0.1, true); const a = write ? 0.055 * Math.sin(s.t * 14) : 0, d = write ? 0.09 * ((s.t * 0.45) % 1) : 0; k.arm([-0.08, -0.92], [0.04, -0.76], [0.30 + a, -0.86 + d], 0.07, TEAL, TEALE, CAT); if (write) k.ink([[0.31 + a, -0.90 + d], [0.40 + a, -0.98 + d]], 0.03, MUST); } else { k.arm([-0.08, -0.92], [-0.17, -0.70], [-0.04, -0.58], 0.07, TEAL, TEALE, CAT); if (s.does === 'hold') sheet(k, 0.40, -0.72, -0.2, false); }
}
/** Hortense away from the fight: `y` is where she perches; `walk` is flight. */
export function hortense(pen: Pen, s: Stage): void { const fly = s.does === 'walk'; owl(pen, { x: s.x, y: s.y - 1.4, t: s.t, boil: s.boil, wing: fly ? 0.95 : 0, beat: Math.sin(s.t * 11), look: [s.face * 0.8, 0.35], eye: 0.8 + (Math.sin(s.t * 0.8) > 0.94 ? -0.7 : 0), angry: false, turn: 0, talk: s.talk }); if (s.does === 'hold') sheet(kit(pen, s), 0.0, -0.32, 0.06, false); }
/** Rousse, in a scene. A plain stand-in: put the real one (src/cast/fox.ts) here. */
export const rousse = (pen: Pen, s: Stage): void => vixen(pen, s);
export const PEOPLE: Partial<Record<Who, (pen: Pen, s: Stage) => void>> = { anatole, firmin, gaspard, margot, hortense, berthe, barnabe, ondine, aristide, rousse: (pen, s) => rousse(pen, s), plough: machine, sack, lamp };
/** How high above their feet their words hang. */
export const HEIGHT: Record<Who, number> = { leon: 2.0, anatole: 2.1, firmin: 1.85, gaspard: 2.6, hortense: 3.25, margot: 2.05, rousse: 2.05, berthe: 2.4, barnabe: 3.45, ondine: 2.1, aristide: 2.75, plough: 0, sack: 0, lamp: 0 };
export const INKS: Record<Who, string> = { leon: '#ffd9a8', anatole: '#bcd8f4', firmin: '#9fe0d2', gaspard: '#ffcf8a', hortense: '#ffe98a', margot: '#b9f0e6', rousse: '#ff9a5c', berthe: '#fff0da', barnabe: '#d8b48c', ondine: '#8fdcf0', aristide: '#e6d3a8', plough: '#ffffff', sack: '#ffffff', lamp: '#ffffff' };
