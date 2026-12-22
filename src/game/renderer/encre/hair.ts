// When several play, each Nova has another haircut: it is her outline, the first thing the eye catches in black ink.
// By place: the loose stroke she has when alone, a bun on the crown, a cloud, two plaits, a long curtain, a brush cut, a string of
// beads, a flared bob. None is a point or a hood: those belong to the ones who correct.

import { arcPts, curvePts, type Pt } from './ink';

export interface Wind {
  /** 0..1: streaming straight back (run, dash). */
  back: number;
  /** 0..1: thrown up (falling), pressed down (rising). */
  fall: number;
  rise: number;
  swing: number;
  dash: boolean;
}

/** `behind`: closed outlines under the head. `tips`: what is dipped in white while she holds a gravity flip. */
export interface Hair {
  behind: Pt[][];
  tips: Pt[][];
}

/** A lock: a line thickened by `half` on each side, optionally from `from` on only. */
export function tress(spine: readonly Pt[], half: (u: number) => number, from = 0): Pt[] {
  const n = spine.length - 1;
  const side = (o: number): Pt[] =>
    spine.map((q, i) => {
      const a = spine[Math.max(0, i - 1)];
      const b = spine[Math.min(n, i + 1)];
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const w = half(i / n) * o;
      return [q[0] - ((b[1] - a[1]) / d) * w, q[1] + ((b[0] - a[0]) / d) * w] as Pt;
    });
  return [...side(1).slice(from), ...side(-1).slice(from).reverse()];
}

const round = (x: number, y: number, r: number, ry = r): Pt[] => arcPts(x, y, r, ry, 0, Math.PI * 2, 20);

/** What the wind does to a point hanging `far` (0..1) from the head. */
function blown(q: Pt, far: number, w: Wind): Pt {
  return [q[0] - w.back * 17 * far + w.swing * far, q[1] - (w.back * 11 + w.fall * 15) * far + w.rise * 6 * far];
}

export function hairOf(slot: number, hx: number, hy: number, w: Wind): Hair {
  const at = (x: number, y: number, far = 0): Pt => {
    const q = blown([x, y], far, w);
    return [hx + q[0], hy + q[1]];
  };
  if (slot === 1) {
    // One big bun on the crown, tied at its foot.
    const [x, y] = at(-4, -19, 0.2);
    const bun = round(x, y, 10.5, 9.4);
    const [kx, ky] = at(-3, -10.5, 0.05);
    return { behind: [bun, round(kx, ky, 6, 4)], tips: [bun] };
  }
  if (slot === 2) {
    // A cloud: round lumps all about the head.
    const out: Pt[] = [];
    for (let i = 0; i <= 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const lump = Math.abs(Math.sin(a * 4.5 + 0.4)) * 3.2;
      const [x, y] = at(-2.5 + Math.cos(a) * (19.5 + lump), -4.5 + Math.sin(a) * (17 + lump), 0.12);
      out.push([x, y]);
    }
    const [tx, ty] = at(-16, -13, 0.14);
    return { behind: [out], tips: [round(tx, ty, 6)] };
  }
  if (slot === 3) {
    // Two plaits that stand out from the head and hang on both sides.
    const plait = (s: number) => curvePts([at(s * 9, -4), at(s * 18 - 1, -3, 0.2), at(s * 21 - 1, 6, 0.55), at(s * 20 - 1, 16, 1)], 22);
    const half = (u: number) => 3 + Math.abs(Math.sin(u * 9.4)) * 1.9;
    const two = [plait(-1), plait(1)];
    return { behind: two.map((q) => tress(q, half)), tips: two.map((q) => tress(q, half, 14)) };
  }
  if (slot === 4) {
    // Long and straight: a curtain that hides her back down to the knees.
    const edge = [at(4, -12), at(-9, -13), at(-19, -6, 0.1), at(-23, 8, 0.4), at(-25, 23, 0.8), at(-26, 31, 1), at(-9, 32, 1), at(-7, 20, 0.8), at(-3, 4, 0.3)];
    return { behind: [curvePts([...edge, edge[0]], 44)], tips: [[at(-24.5, 20, 0.8), at(-26, 31, 1), at(-9, 32, 1), at(-7.4, 21, 0.8)]] };
  }
  if (slot === 5) {
    // A brush cut: wide bristles that fan out over the head.
    const fan: Pt[] = [];
    const n = 7;
    for (let i = 0; i <= n * 2; i++) {
      const a = -Math.PI * (0.93 - (i / (n * 2)) * 0.86);
      const d = i % 2 ? 16.5 : 23.5;
      if (i % 2) fan.push(at(Math.cos(a) * d, -2 + Math.sin(a) * d * 0.92, 0.1));
      else for (const o of [-0.085, 0.085]) fan.push(at(Math.cos(a + o) * d * 1.06, -2 + Math.sin(a + o) * d * 0.92, 0.22));
    }
    return { behind: [[at(-10, 4), ...fan, at(10, 2)]], tips: [[...fan.slice(0, 11), at(-3, -10)]] };
  }
  if (slot === 6) {
    // Beads: one tail tied three times.
    const s: Pt[] = [at(-13, -9, 0.1), at(-23, -5, 0.35), at(-29, 4, 0.7), at(-31, 14, 1)];
    const balls = s.map(([x, y], i) => round(x, y, [6.4, 6.4, 5.6, 4.6][i]));
    const cord = tress(curvePts([at(-4, -8), ...s], 16), () => 2);
    return { behind: [cord, ...balls], tips: balls.slice(2) };
  }
  // A bob: round on top, flared at the ends and cut straight.
  const l = curvePts([at(0, -14), at(-11, -13.5), at(-17.5, -6), at(-18.5, 3, 0.1), at(-25, 11.5, 0.4)], 16);
  const o = curvePts([at(23, 10, 0.25), at(17, 2, 0.1), at(16.5, -6), at(10, -13), at(0, -14)], 16);
  return { behind: [[...l, at(-14, 14, 0.3), at(-6, 11, 0.2), at(12, 10.5, 0.2), ...o]], tips: [[at(-18.6, 3, 0.1), at(-25, 11.5, 0.4), at(-14, 14, 0.3), at(-9, 11, 0.2), at(-12, 3, 0.1)]] };
}
