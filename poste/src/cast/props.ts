// Things that take part in a scene: the last sack of the station, Anatole's lamp, the plough that comes home.
import { limb, type Pt } from '../chalk/hand.ts';
import type { Pen } from '../chalk/pen.ts';
import { C } from '../chalk/things.ts';
import { newBoss } from '../sim/boss/index.ts';
import type { Room } from '../sim/world.ts';
import { plough } from './big.ts';
import { COAT, COATE, INK, kit, PALE, type Stage } from './kit.ts';

/** A mail sack, nearly flat. */
export function sack(pen: Pen, s: Stage): void {
  const k = kit(pen, { ...s, talk: false }); k.blob([[-0.40, -0.02], [-0.44, -0.22], [-0.26, -0.40], [-0.10, -0.52], [-0.14, -0.66], [0.02, -0.62], [0.16, -0.68], [0.10, -0.50], [0.28, -0.36], [0.44, -0.20], [0.40, -0.02]], C.stone, C.stoneEdge, { dir: () => 1.2 }); k.ink([[-0.12, -0.51], [0.0, -0.49], [0.12, -0.51]], 0.045, COATE); k.put([[-0.17, -0.34], [0.15, -0.34], [0.15, -0.16], [-0.17, -0.16]], COAT, COATE, { step: 0.04, edgeWidth: 0.016, halo: 0 }); k.ink([[-0.15, -0.32], [-0.01, -0.22], [0.13, -0.32]], 0.02, PALE);
}
/** Anatole's lamp, on its iron arm beside the door: `y` is the ground under it. */
export function lamp(pen: Pen, s: Stage): void {
  const k = kit(pen, { ...s, talk: false }, 1.3), lit = s.does === 'lit', w = 0.03 * Math.sin(s.t * 1.1), L = (u: number, v: number): Pt => [0.42 + u + (v + 2.18) * w, v + 0.22]; k.ink([[0, -2.10], [0.30, -2.14], [0.42, -2.06]], 0.06, C.ironEdge); k.ink([[0, -1.84], [0.12, -2.0], [0.28, -2.13]], 0.045, C.ironEdge); k.ink([L(0, -2.30), L(0, -2.17)], 0.03, C.ironEdge);
  k.put([L(-0.12, -2.06), L(0.12, -2.06), L(0.16, -1.68), L(-0.16, -1.68)], lit ? C.lamp : INK, lit ? C.lampEdge : C.ironEdge, { much: lit ? 2.4 : 0, rub: lit ? 0.85 : 1, step: 0.045, edgeWidth: 0.034 }); k.put([L(-0.16, -2.05), L(-0.07, -2.18), L(0.07, -2.18), L(0.16, -2.05)], C.iron, C.ironEdge, { step: 0.04 }); k.put(limb([L(-0.17, -1.67), L(0.17, -1.67)], () => 0.028, 3), C.iron, C.ironEdge, { step: 0.04, edgeWidth: 0.02 }); if (lit) { const f = 0.02 * Math.sin(s.t * 13); k.put([L(-0.05, -1.74), L(-0.045 + f, -1.86), L(0.0 + f, -1.98), L(0.05, -1.85), L(0.05, -1.74)], C.thorn, C.lampEdge, { much: 1, rub: 0.9, step: 0.035, edgeWidth: 0.016, halo: 0 }); } else k.ink([L(0, -1.70), L(0.01, -1.80)], 0.02, C.smoke, 0.8);
}
/** The plough, coming home. The same machine as on the road, its driver awake: a little world is made for it. */
let b: ReturnType<typeof newBoss> | null = null;
export function machine(pen: Pen, s: Stage): void { b ??= newBoss('plough', { cols: 40, rows: 15, floor: 11, room: {} as Room }); Object.assign(b, { x: s.x, dir: s.face, state: s.does === 'walk' ? 'come' : 'rest', won: true, t: 9, hits: 0 }); plough(pen, b, s.y, s.t, s.boil); }
