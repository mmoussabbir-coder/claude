// A drawing being made: shapes that cover what is behind them, and strokes. Numbers only; the renderer lays them on the paper.
import { noise, rng, type Pt } from './hand.ts';

export type Colour = readonly [number, number, number];
export const ink = (h: string): Colour => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
/** The paper itself: night is where nobody drew. */
export const PAPER: Colour = [0.047, 0.052, 0.08];
export interface Look {
  /** Colour of the strokes that fill it, and how much light it holds. */ fill?: Colour; much?: number; light?: (x: number, y: number) => number; dir?: (x: number, y: number) => number;
  /** Space between strokes. */ step?: number; /** A flat rubbed layer under the strokes, 0 to 1. */ rub?: number;
  edge?: Colour; edgeWidth?: number; edgeLight?: number;
  /** Black paper kept around it, so that it stands out. */ halo?: number;
  /** Changes the hand without changing the drawing. */ seed?: number; /** Does not hide what is behind. */ sheer?: boolean;
}
export interface Op { /** Outlines, as [first, count] in the points. */ fans: [number, number][]; quad: number; rub: readonly [number, number, number, number]; s0: number; s1: number; e1: number; sheer: boolean; x0: number; y0: number; x1: number; y1: number }
export const WORDS = 7;

export class Pen {
  points = new Float32Array(1 << 12); np = 0; strokes = new Float32Array(1 << 13); ns = 0; ops: Op[] = [];
  private bytes = new Uint8Array(this.strokes.buffer); private open: Op | null = null;
  clear(): void { this.np = this.ns = 0; this.ops.length = 0; this.open = null; }
  private point(x: number, y: number): void { if (this.np * 2 + 2 > this.points.length) { const n = new Float32Array(this.points.length * 2); n.set(this.points); this.points = n; } this.points[this.np * 2] = x; this.points[this.np * 2 + 1] = y; this.np++; }
  private put(x: number, y: number, dx: number, dy: number, w: number, c: Colour, a: number, seed: number): void {
    let i = this.ns * WORDS; if (i + WORDS > this.strokes.length) { const n = new Float32Array(this.strokes.length * 2); n.set(this.strokes); this.strokes = n; this.bytes = new Uint8Array(n.buffer); }
    const s = this.strokes; s[i] = x; s[i + 1] = y; s[i + 2] = dx; s[i + 3] = dy; s[i + 4] = w; s[i + 5] = seed; i = (i + 6) * 4; const b = this.bytes; b[i] = c[0] * 255; b[i + 1] = c[1] * 255; b[i + 2] = c[2] * 255; b[i + 3] = Math.max(0, Math.min(1, a)) * 255; this.ns++;
  }
  private op(): Op { const o: Op = { fans: [], quad: 0, rub: [0, 0, 0, 0], s0: this.ns, s1: this.ns, e1: this.ns, sheer: true, x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }; this.ops.push(o); return o; }
  private grow(o: Op, x: number, y: number, m: number): void { if (x - m < o.x0) o.x0 = x - m; if (x + m > o.x1) o.x1 = x + m; if (y - m < o.y0) o.y0 = y - m; if (y + m > o.y1) o.y1 = y + m; }

  /** One stroke, laid over everything before it. */
  stroke(x: number, y: number, a: number, half: number, w: number, c: Colour, alpha = 0.9, seed = x * 7.3 + y): void { this.seg(x - Math.cos(a) * half, y - Math.sin(a) * half, x + Math.cos(a) * half, y + Math.sin(a) * half, w, c, alpha, seed); }
  seg(x0: number, y0: number, x1: number, y1: number, w: number, c: Colour, alpha = 0.9, seed = x0 * 7.3 + y0): void {
    const o = (this.open ??= this.op()); this.put((x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, w / 2, c, alpha, seed); this.grow(o, x0, y0, w); this.grow(o, x1, y1, w); o.e1 = this.ns;
  }
  /** A line drawn by hand: its weight lives. */
  line(p: readonly Pt[], w: number, c: Colour, alpha = 0.9, seed = 1, closed = false, live = 0.55): void { const n = p.length; for (let i = closed ? 0 : 1; i < n; i++) { const a = p[(i + n - 1) % n], b = p[i]; this.seg(a[0], a[1], b[0], b[1], w * (1 + live * noise(i * 0.31, seed)), c, Math.min(1, alpha * (1.0 + 0.16 * noise(i * 0.17, seed + 5))), seed); } }

  shape(loops: readonly Pt[] | readonly (readonly Pt[])[], k: Look, place?: (o: Op, put: (x: number, y: number, a: number, half: number, w: number, c: Colour, alpha: number) => void) => void): void {
    const L = (typeof loops[0]?.[0] === 'number' ? [loops] : loops) as readonly (readonly Pt[])[]; this.open = null; if (k.halo) { for (const p of L) this.line(p, k.halo * 2, PAPER, 0.96, 3, true, 0); this.open = null; } const o = this.op(); o.sheer = !!k.sheer;
    for (const p of L) { o.fans.push([this.np, p.length]); for (const [x, y] of p) { this.point(x, y); this.grow(o, x, y, 0.01); } }
    o.quad = this.np; this.point(o.x0, o.y0); this.point(o.x1, o.y0); this.point(o.x1, o.y1); this.point(o.x0, o.y1);
    const seed = k.seed ?? 1; if (k.rub && k.fill) o.rub = [...k.fill, k.rub];
    if (place) place(o, (x, y, a, half, w, c, alpha) => this.put(x, y, Math.cos(a) * half, Math.sin(a) * half, w / 2, c, alpha, x * 7.3 + y));
    else if (k.fill && (k.much ?? 1) > 0) {
      const st = k.step ?? 0.1, r = rng(seed * 7919 + 3), much = k.much ?? 1; let row = 0;
      for (let y = o.y0 - st * 0.3; y < o.y1 + st; y += st, row++) for (let x = o.x0 - st * 2 + (row % 2) * st * 1.4; x < o.x1 + st * 2; x += st * 2.8) {
        const X = x + (r() - 0.5) * st * 0.9, Y = y + (r() - 0.5) * st * 0.5, q = r(), z = r(), t = r(), v = (k.light?.(X, Y) ?? 0.7) * much; if (v < 0.09 + q * 0.09) continue; if (!near(L, X, Y, st * 2)) continue;
        const a = (k.dir?.(X, Y) ?? 0) + (z - 0.5) * 0.3, half = st * (1.6 + t * 1.7); this.put(X, Y, Math.cos(a) * half, Math.sin(a) * half, st * (0.55 + 0.5 * q) / 2, k.fill, Math.min(0.95, 0.25 + v * 0.62), q * 91 + x);
      }
    }
    o.s1 = o.e1 = this.ns;
    if (k.edge) for (const p of L) { this.open = o; this.line(p, k.edgeWidth ?? 0.045, k.edge, k.edgeLight ?? 0.92, seed, true); }
    this.open = null;
  }
  /** What follows may be laid over loose strokes again. */
  lift(): void { this.open = null; }
}
/** Is it in the outline, or just beside it? Cheap on purpose: the outline cuts the rest. */
function near(L: readonly (readonly Pt[])[], x: number, y: number, m: number): boolean {
  let o = false; for (const p of L) for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if (Math.abs(a[0] - x) < m && Math.abs(a[1] - y) < m) return true; if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) o = !o; } return o;
}
