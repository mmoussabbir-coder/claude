// What every drawn person is made with: the palette, the hand that shakes a little, eyes that blink, arms, and how one walks.
import { curve, limb, noise, oval, type Pt } from '../chalk/hand.ts';
import { ink, type Colour, type Look, type Pen } from '../chalk/pen.ts';
import { C } from '../chalk/things.ts';

export type Who = 'leon' | 'anatole' | 'firmin' | 'gaspard' | 'hortense' | 'margot' | 'rousse' | 'berthe' | 'barnabe' | 'ondine' | 'aristide' /** Things that take part in a scene like people do. */ | 'plough' | 'sack' | 'lamp';
export interface Stage { x: number; y: number; face: 1 | -1; t: number; boil: number; /** Speaking now. */ talk: boolean; /** What the hands do; or, for a lamp, whether it is lit. */ does?: 'idle' | 'read' | 'point' | 'sleep' | 'hold' | 'sit' | 'walk' | 'write' | /** Ready to go: bag in hand. */ 'leave' | /** An arm up, a match at the end of it. */ 'reach' | 'lit' }
export const INK = ink('#0c0e16'), PALE = ink('#fff0da'), GREY = ink('#8d97a8'), GREYE = ink('#c6cfdc'), COAT = ink('#3c6590'), COATE = ink('#86b4dc'), MUST = ink('#d9a03a'), MUSTE = ink('#ffd98a'), MARM = ink('#a06a40'), MARME = ink('#dca878'), TEAL = ink('#2a7f7c'), TEALE = ink('#6fcfc0'), BOAR = ink('#6e5a52'), BOARE = ink('#b89c88'), SNOUT = ink('#d99a88'), OCHRE = ink('#b9782f'), OCHREE = ink('#f0b96a'), CAT = ink('#7f93ab'), CATE = ink('#c3d3e6'), PINK = ink('#ff9a8c'), GOLD = ink('#ffd95a');

/** `z`: how much larger than drawn. */
export function kit(pen: Pen, s: Stage, z = 1) {
  const seed = 1 + (s.boil % 4), breath = 0.012 * Math.sin(s.t * 1.9), nod = s.talk ? 0.022 * Math.sin(s.t * 9) + 0.02 * noise(s.t * 4, 3) : 0, go = s.does === 'walk', way = s.x * s.face * 9, bob = go ? 0.03 * Math.abs(Math.sin(way)) : 0, P = (u: number, v: number): Pt => [s.x + u * z * s.face, s.y + v * z * (1 + breath) - (v < -0.16 ? bob : 0)];
  /** Where the foot is while he walks: the one on the ground stays there, the other one is lifted. */ const foot = (i: number, wide = 0.16): Pt => { if (!go) return [0, 0]; const a = way + i * 3.14159; return [wide * Math.cos(a), -0.09 * Math.max(0, -Math.sin(a))]; };
  const M = (q: readonly Pt[]): Pt[] => q.map(([u, v]) => P(u, v));
  const put = (q: readonly Pt[], fill: Colour, edge: Colour, o: Partial<Look> = {}) => pen.shape(M(q), { fill, edge, much: 1.4, rub: 0.46, step: 0.055, edgeWidth: 0.034, edgeLight: 0.95, light: () => 0.72, seed, halo: 0.05, ...o });
  const blob = (q: Pt[], fill: Colour, edge: Colour, o: Partial<Look> = {}) => put(curve(q, true, 5), fill, edge, o);
  const arm = (a: Pt, m: Pt, e: Pt, w: number, fill: Colour, edge: Colour, paw: Colour) => { put(limb([a, m, e], (t) => w * (1.15 - 0.35 * t), 5), fill, edge); put(oval(e[0], e[1], w * 0.82, w * 0.75, 0, 12), paw, paw, { step: 0.04, halo: 0 }); };
  const eye = (u: number, v: number, r = 0.045, sleepy = 0) => { const shut = sleepy || Math.abs(noise(Math.floor(s.t * 2.3), s.x)) > 0.86; if (shut) { pen.line(M([[u - r, v], [u, v + r * 0.5], [u + r, v]]), 0.024, INK, 0.95, 2); pen.lift(); } else { put(oval(u, v, r, r * 1.25, 0, 12), INK, INK, { much: 0, rub: 1, edgeWidth: 0.006, halo: 0 }); put(oval(u + r * 0.35, v - r * 0.5, r * 0.32, r * 0.32, 0, 7), C.white, C.white, { much: 0, rub: 1, edgeWidth: 0.004, halo: 0 }); } };
  const ink_ = (q: readonly Pt[], w: number, c: Colour, a = 0.95) => { pen.line(M(q), w, c, a, 4, false, 0.3); pen.lift(); };
  return { P, M, put, blob, arm, eye, ink: ink_, nod, foot, mouth: s.talk ? Math.max(0, 0.5 + 0.6 * Math.sin(s.t * 17) + 0.4 * noise(s.t * 6, 1)) : 0 };
}
/** The letter, open or closed, in someone's hand. */
export function sheet(k: ReturnType<typeof kit>, u: number, v: number, a: number, open: boolean): void { const L = (x: number, y: number): Pt => [u + x * Math.cos(a) - y * Math.sin(a), v + x * Math.sin(a) + y * Math.cos(a)], h = open ? 0.24 : 0.12; k.put([L(-0.18, -h), L(0.18, -h), L(0.18, h), L(-0.18, h)], PALE, C.white, { rub: 0.85, edgeWidth: 0.024 }); if (open) for (let i = 0; i < 4; i++) k.ink([L(-0.12, -0.15 + i * 0.09), L(0.11 - (i === 3 ? 0.1 : 0), -0.15 + i * 0.09)], 0.014, COAT, 0.8); else k.put(oval(...L(0, 0.0), 0.04, 0.04, 0, 9), C.red, C.red, { rub: 1, much: 0, halo: 0, edgeWidth: 0.008 }); }

