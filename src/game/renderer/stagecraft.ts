// What the pictures of the story are built with: velvet, boards, gilding, brick, lamps, dust in a beam, and a camera.
// Everything that does not move is painted once and kept (see still).

import { blend, Brush, type Mat } from './brush';

export type C = CanvasRenderingContext2D;
export const W = 1600;
export const H = 900;
export const TAU = Math.PI * 2;
export const FONT = '"League Gothic", "Arial Narrow", sans-serif';
export const HAND = '"La Belle Aurore", cursive';

export const hash = (n: number): number => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export const clamp = (x: number, a = 0, b = 1): number => Math.max(a, Math.min(b, x));
export const ease = (x: number): number => {
  const k = clamp(x);
  return k * k * (3 - 2 * k);
};
/** From 0 to 1 while `t` goes from a to b, slow at both ends. */
export const span = (t: number, a: number, b: number): number => ease((t - a) / (b - a));
export const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
/** Arrives a little too far, and comes back. */
export const settle = (x: number): number => {
  const k = clamp(x);
  return 1 - Math.pow(1 - k, 3) * Math.cos(k * 7.2);
};
export const mat = (hex: string): Mat => [hex, 'K', 'k'];

export const fill = (c: C, color: string | CanvasGradient, x = 0, y = 0, w = W, h = H): void => {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
};
export const poly = (c: C, color: string | CanvasGradient, pts: readonly number[]): void => {
  c.fillStyle = color;
  c.beginPath();
  for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath();
  c.fill();
};
export function shades(c: C, x0: number, y0: number, x1: number, y1: number, stops: readonly (readonly [number, string])[]): CanvasGradient {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [p, col] of stops) g.addColorStop(p, col);
  return g;
}
/** Light added to what is there. */
export const glow = (c: C, x: number, y: number, r: number, rgb: string, a: number, sy = 1): void => {
  if (a <= 0.003) return;
  c.save();
  c.translate(x, y);
  c.scale(1, sy);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(0.4, `rgba(${rgb},${a * 0.42})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.globalCompositeOperation = 'screen';
  c.fillStyle = g;
  c.fillRect(-r, -r, r * 2, r * 2);
  c.restore();
};
/** The corners belong to the dark. */
export const vignette = (c: C, a = 0.6, x = W / 2, y = H / 2): void => {
  const g = c.createRadialGradient(x, y, 300, x, y, 1050);
  g.addColorStop(0, 'rgba(6,3,10,0)');
  g.addColorStop(1, `rgba(6,3,10,${a})`);
  c.fillStyle = g;
  c.fillRect(-200, -200, W + 400, H + 400);
};
export const veil = (c: C, a: number, color = '6,4,8'): void => {
  if (a > 0.002) fill(c, `rgba(${color},${clamp(a)})`, -400, -400, W + 800, H + 800);
};

/* ------------------------------------------------------------------- stills */

const stills = new Map<string, HTMLCanvasElement>();
/** A layer painted once, `sharp` times finer than the board. It is laid at (x, y). */
export function still(c: C, key: string, draw: (g: C) => void, x = 0, y = 0, w = W, h = H, sharp = 1.2): void {
  let cv = stills.get(key);
  if (!cv) {
    cv = document.createElement('canvas');
    cv.width = Math.ceil(w * sharp);
    cv.height = Math.ceil(h * sharp);
    const g = cv.getContext('2d')!;
    g.setTransform(sharp, 0, 0, sharp, -x * sharp, -y * sharp);
    draw(g);
    stills.set(key, cv);
    // A story picture is seen once: the last layers are enough.
    if (stills.size > 34) stills.delete(stills.keys().next().value!);
  } else {
    stills.delete(key);
    stills.set(key, cv);
  }
  c.drawImage(cv, x, y, w, h);
}
// The letters must be there before anything is painted once and for all.
if (typeof document !== 'undefined' && document.fonts) {
  for (const f of [`40px ${HAND}`, `40px ${FONT}`]) void document.fonts.load(f).then(() => stills.clear()).catch(() => undefined);
}

/** Looks at (x, y), `zoom` times closer, tilted by `a`. */
export function camera(c: C, x: number, y: number, zoom: number, draw: () => void, a = 0): void {
  c.save();
  c.translate(W / 2, H / 2);
  if (a) c.rotate(a);
  c.scale(zoom, zoom);
  c.translate(-x, -y);
  draw();
  c.restore();
}

/* ------------------------------------------------------------------- matter */

/** Brush strokes left in the paint, along `a`. */
export function strokes(c: C, x: number, y: number, w: number, h: number, light: string, dark: string, n: number, seed: number, a = 0, alpha = 0.08, size = 1): void {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  for (let i = 0; i < n; i++) {
    const k = seed + i * 1.37;
    c.save();
    c.translate(x + hash(k) * w, y + hash(k + 0.3) * h);
    c.rotate(a + (hash(k + 0.7) - 0.5) * 0.24);
    c.globalAlpha = alpha * (0.3 + hash(k + 0.9));
    c.fillStyle = hash(k + 0.5) > 0.5 ? light : dark;
    const L = (50 + hash(k + 0.2) * 190) * size;
    const T = (2 + hash(k + 0.4) * 11) * size;
    c.beginPath();
    c.ellipse(0, 0, L / 2, T / 2, 0, 0, TAU);
    c.fill();
    c.restore();
  }
  c.restore();
}

/** Hanging velvet between x0 and x1, from `top` to `bottom`. Folds are lit from the left; `sway` moves the hem. */
export function velvet(c: C, x0: number, x1: number, top: number, bottom: number, folds: number, col: string, o: { sway?: (u: number) => number; light?: number; fringe?: boolean; gather?: number } = {}): void {
  const n = folds;
  const at = (u: number, low: boolean): number => {
    const x = mix(x0, x1, u);
    return low ? x + (o.sway?.(u) ?? 0) : x + (o.gather ?? 0) * (0.5 - u) * (x1 - x0);
  };
  const lit = blend(col, '#ffcf9a', 0.18 + (o.light ?? 0) * 0.25);
  const deep = blend(col, '#0a0412', 0.72);
  for (let i = 0; i < n; i++) {
    const a = i / n;
    const b = (i + 1) / n;
    const w = 0.7 + hash(i + 3) * 0.6;
    const [ta, tb, ba, bb] = [at(a, false), at(b, false), at(a, true), at(b, true)];
    const g = c.createLinearGradient(ba, 0, bb, 0);
    g.addColorStop(0, deep);
    g.addColorStop(0.2 * w, blend(col, deep, 0.3));
    g.addColorStop(0.42 * w, lit);
    g.addColorStop(0.62, col);
    g.addColorStop(0.86, blend(col, deep, 0.62));
    g.addColorStop(1, deep);
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(ta - 1, top);
    c.lineTo(tb + 1, top);
    c.quadraticCurveTo(mix(tb, bb, 0.5) + (hash(i) - 0.5) * 8, (top + bottom) / 2, bb + 1, bottom - 6);
    c.quadraticCurveTo((ba + bb) / 2, bottom + 14 + hash(i + 9) * 12, ba - 1, bottom - 6);
    c.quadraticCurveTo(mix(ta, ba, 0.5) + (hash(i - 1) - 0.5) * 8, (top + bottom) / 2, ta - 1, top);
    c.fill();
    if (o.fringe) {
      c.strokeStyle = 'rgba(224,170,80,0.9)';
      c.lineWidth = 9;
      c.beginPath();
      c.moveTo(ba, bottom - 30);
      c.quadraticCurveTo((ba + bb) / 2, bottom - 8 + hash(i + 9) * 12, bb, bottom - 30);
      c.stroke();
      c.lineWidth = 2.6;
      for (let k = 0; k < 7; k++) {
        const u = (k + 0.5) / 7;
        const y = bottom - 28 + Math.sin(u * Math.PI) * 14;
        c.beginPath();
        c.moveTo(mix(ba, bb, u), y);
        c.lineTo(mix(ba, bb, u), y + 20);
        c.stroke();
      }
    }
  }
}

/** The stage floor, its boards meeting far behind (vx, vy). */
export function boards(c: C, y0: number, y1: number, col: string, vx = W / 2, vy = y0 - 260, n = 18, seed = 1): void {
  fill(c, shades(c, 0, y0, 0, y1, [[0, blend(col, '#08040a', 0.62)], [0.35, blend(col, '#08040a', 0.2)], [1, blend(col, '#08040a', 0.45)]]), -200, y0, W + 400, y1 - y0);
  const at = (i: number, y: number): number => vx + (i * (W * 1.5)) / n * ((y - vy) / (y1 - vy));
  for (let i = -n; i < n; i++) {
    const a = 0.05 + hash(seed + i) * 0.16;
    poly(c, hash(seed + i + 0.5) > 0.5 ? `rgba(255,206,140,${a * 0.6})` : `rgba(10,4,8,${a})`, [at(i, y0), y0, at(i + 1, y0), y0, at(i + 1, y1), y1, at(i, y1), y1]);
    c.strokeStyle = 'rgba(10,4,8,0.6)';
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(at(i, y0), y0);
    c.lineTo(at(i, y1), y1);
    c.stroke();
    // The ends of the planks, and their nails.
    for (let k = 0; k < 2; k++) {
      const u = 0.1 + hash(seed + i * 3 + k) * 0.85;
      const y = y0 + (y1 - y0) * u * u;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(at(i, y), y);
      c.lineTo(at(i + 1, y), y);
      c.stroke();
      c.fillStyle = 'rgba(10,4,8,0.7)';
      for (const q of [0.25, 0.75]) c.fillRect(at(i + q, y + 6) - 2, y + 6, 4, 3);
    }
  }
}

/** Old brick, laid by hand. */
export function bricks(c: C, x: number, y: number, w: number, h: number, col: string, seed = 1, s = 1): void {
  fill(c, blend(col, '#0a0610', 0.62), x, y, w, h);
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  const bw = 92 * s;
  const bh = 36 * s;
  for (let r = 0; r * bh < h; r++)
    for (let i = -1; i * bw < w; i++) {
      const k = seed + r * 57 + i;
      const px = x + i * bw + (r % 2) * bw * 0.5 + 3;
      const py = y + r * bh + 3;
      const v = hash(k);
      c.fillStyle = blend(col, v > 0.5 ? '#ffb27a' : '#150a16', Math.abs(v - 0.5) * 0.44);
      c.beginPath();
      c.roundRect(px + hash(k + 0.2) * 3, py + hash(k + 0.4) * 3, bw - 7, bh - 7, 4 * s);
      c.fill();
      c.fillStyle = 'rgba(255,220,180,0.13)';
      c.fillRect(px + 5, py + 3, bw - 18, 2.4 * s);
      c.fillStyle = 'rgba(8,4,10,0.24)';
      c.fillRect(px + 5, py + bh - 12 * s, bw - 14, 5 * s);
    }
  strokes(c, x, y, w, h, '#ffce9a', '#0a0610', Math.round((w * h) / 9000), seed, -0.4, 0.09, 1);
  c.restore();
}

/** Dust, turning in the light. */
export function dust(c: C, t: number, n: number, x: number, y: number, w: number, h: number, a = 0.6, rgb = '255,226,170'): void {
  for (let i = 0; i < n; i++) {
    const px = x + (((hash(i) + Math.sin(t * 0.13 + i) * 0.05 + t * 0.006 * (hash(i + 5) - 0.5)) % 1) + 1) % 1 * w;
    const py = y + (((hash(i + 0.5) + t * 0.012 * (0.4 + hash(i + 7))) % 1) + 1) % 1 * h;
    const s = 1 + hash(i + 2) * 2.6;
    c.fillStyle = `rgba(${rgb},${a * (0.25 + 0.75 * Math.abs(Math.sin(t * 0.5 + i * 2.1))) * hash(i + 3)})`;
    c.beginPath();
    c.arc(px, py, s, 0, TAU);
    c.fill();
  }
}

/** A beam from (x, y) to the floor. */
export function beam(c: C, x: number, y: number, w0: number, x1: number, y1: number, w1: number, rgb: string, a: number): void {
  c.save();
  c.globalCompositeOperation = 'screen';
  const g = c.createLinearGradient(x, y, x1, y1);
  // Several fans, one in the other: light has no edge.
  const N = 7;
  g.addColorStop(0, `rgba(${rgb},${a / N})`);
  g.addColorStop(0.7, `rgba(${rgb},${(a * 0.34) / N})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  for (let i = 0; i < N; i++) {
    const k = 1.12 - i * 0.12;
    c.beginPath();
    c.moveTo(x - w0 * k, y);
    c.lineTo(x + w0 * k, y);
    c.lineTo(x1 + w1 * k, y1);
    c.lineTo(x1 - w1 * k, y1);
    c.closePath();
    c.fill();
  }
  c.restore();
}

/** Rain, in front of whatever is there. */
export function rain(c: C, t: number, x0: number, x1: number, y0: number, y1: number, n: number, a = 0.6, slant = 0.16): void {
  c.save();
  c.lineCap = 'round';
  for (let q = 0; q < 2; q++) {
    c.strokeStyle = `rgba(218,234,248,${a * (q ? 1 : 0.5)})`;
    c.lineWidth = q ? 2.4 : 1.3;
    c.beginPath();
    for (let i = q; i < n; i += 2) {
      const L = (q ? 40 : 24) * (0.7 + hash(i + 6) * 0.6);
      const y = y0 - L + ((hash(i + 0.5) + t * (q ? 1.9 : 1.3) * (0.85 + hash(i + 2) * 0.3)) % 1) * (y1 - y0 + L);
      const x = x0 + hash(i) * (x1 - x0) - (y - y0) * slant;
      c.moveTo(x, y);
      c.lineTo(x - L * slant, y + L);
    }
    c.stroke();
  }
  c.restore();
}

/** The brush of the pictures: gouache, with a line that holds from the last row. */
export const painter = (c: C, lw = 2.2): Brush => new Brush(c, 'theatre', undefined, lw);
