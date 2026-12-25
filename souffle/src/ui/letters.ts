// The title is written the way a glassworker writes: one pulled rod per stroke, bent over the flame.
import type { Tubes } from '../render/tubes.ts';
import type { V3 } from '../render/mesh.ts';

type P = readonly [number, number];
const arc = (cx: number, cy: number, rx: number, ry: number, a: number, b: number, n = 14): P[] =>
  Array.from({ length: n + 1 }, (_, i) => { const t = ((a + ((b - a) * i) / n) * Math.PI) / 180; return [cx + Math.cos(t) * rx, cy - Math.sin(t) * ry] as const; });
const line = (a: P, b: P, n = 6): P[] => Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n] as const);

/** Width, then strokes; the letter stands on y = 0 and reaches y = -1. */
const LETTERS: Record<string, [number, P[][]]> = {
  A: [0.74, [[...line([0, 0], [0.33, -0.95]), ...arc(0.37, -0.95, 0.04, 0.05, 160, 20, 4), ...line([0.41, -0.95], [0.74, 0])], line([0.14, -0.3], [0.6, -0.3])]],
  B: [0.56, [line([0, 0], [0, -1]), [...line([0, -1], [0.24, -1], 3), ...arc(0.24, -0.77, 0.22, 0.23, 90, -90), ...line([0.22, -0.54], [0.02, -0.54], 3)], [...line([0.2, -0.54], [0.26, -0.54], 2), ...arc(0.27, -0.27, 0.27, 0.27, 90, -90), ...line([0.25, 0], [0, 0], 3)]]],
  D: [0.68, [line([0, 0], [0, -1]), [...line([0, -1], [0.18, -1], 3), ...arc(0.2, -0.5, 0.48, 0.5, 90, -90, 22), ...line([0.18, 0], [0, 0], 3)]]],
  E: [0.5, [[...line([0.5, -1], [0.1, -1]), ...arc(0.1, -0.9, 0.1, 0.1, 90, 180, 5), ...line([0, -0.88], [0, -0.12]), ...arc(0.1, -0.1, 0.1, 0.1, 180, 270, 5), ...line([0.12, 0], [0.5, 0])], line([0.02, -0.53], [0.42, -0.53])]],
  F: [0.48, [[...line([0.5, -1], [0.1, -1]), ...arc(0.1, -0.9, 0.1, 0.1, 90, 180, 5), ...line([0, -0.88], [0, 0])], line([0.02, -0.5], [0.4, -0.5])]],
  H: [0.62, [line([0, 0], [0, -1]), line([0.62, 0], [0.62, -1]), line([0.02, -0.5], [0.6, -0.5])]],
  I: [0.02, [line([0.01, 0], [0.01, -1])]],
  L: [0.46, [[...line([0, -1], [0, -0.12]), ...arc(0.1, -0.1, 0.1, 0.1, 180, 270, 5), ...line([0.12, 0], [0.46, 0])]]],
  N: [0.64, [[...line([0, 0], [0, -0.94]), ...arc(0.035, -0.95, 0.035, 0.05, 180, 30, 4), ...line([0.07, -0.93], [0.57, -0.07]), ...arc(0.605, -0.05, 0.035, 0.05, 210, 360, 4), ...line([0.64, -0.06], [0.64, -1])]]],
  O: [0.86, [[...arc(0.43, -0.5, 0.43, 0.51, 100, 460, 40)]]],
  R: [0.58, [line([0, 0], [0, -1]), [...line([0, -1], [0.24, -1], 3), ...arc(0.25, -0.74, 0.27, 0.26, 90, -90), ...line([0.22, -0.48], [0.02, -0.48], 3)], line([0.24, -0.46], [0.58, 0])]],
  S: [0.56, [[...arc(0.29, -0.76, 0.24, 0.24, 25, 270, 16), ...arc(0.28, -0.26, 0.27, 0.26, 90, -160, 18)]]],
  T: [0.6, [line([0, -1], [0.6, -1], 8), line([0.3, -0.97], [0.3, 0])]],
  U: [0.62, [[...line([0, -1], [0, -0.32]), ...arc(0.31, -0.31, 0.31, 0.31, 180, 360, 16), ...line([0.62, -0.32], [0.62, -1])]]],
};
const GAP = 0.24, SPACE = 0.52;

export const widthOf = (text: string): number => [...text].reduce((w, c) => w + (c === ' ' ? SPACE : LETTERS[c][0] + GAP), -GAP);

/** Writes; `warm(i)` gives the heat of each letter, `drawn(i)` how much of it has been pulled (0 to 1). Middle at x, foot at y. */
export function write(g: Tubes, text: string, x: number, y: number, z: number, size: number, tint: number, warm: (i: number) => number, drawn: (i: number) => number, thick = 0.052): void {
  let at = x - (widthOf(text) * size) / 2, i = 0;
  for (const c of text) {
    if (c === ' ') { at += SPACE * size; continue; }
    const [w, strokes] = LETTERS[c], k = drawn(i), h = warm(i);
    if (k > 0) for (const s of strokes) {
      const n = Math.max(2, Math.round(1 + (s.length - 1) * k));
      const pts: V3[] = s.slice(0, n).map((p, j) => [at + p[0] * size, y + p[1] * size, z + Math.sin(j * 0.7 + i) * 0.03]);
      // a rod is thicker where the flame stayed: at both ends, and here and there
      g.tube(pts, (t) => size * thick * Math.min(1, Math.sqrt(Math.max(0, Math.min(t, 1 - t)) * 26) + 0.02) * (1 + 0.16 * Math.sin(t * 9 + i * 1.7) + 0.3 * Math.exp(-t * 14) + 0.3 * Math.exp(-(1 - t) * 14)), { tint, heat: h });
    }
    at += (w + GAP) * size; i++;
  }
}
