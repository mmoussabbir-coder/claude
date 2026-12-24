// What the pictures of the story are built with: velvet, boards, gilding, brick, lamps, dust in a beam, and a camera.
// Everything that does not move is painted once and kept (see still).

import { Brush, type Mat } from './brush';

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
export const mat = (hex: string): Mat => [hex, 'K', 'k'];

export const fill = (c: C, color: string | CanvasGradient, x = 0, y = 0, w = W, h = H): void => {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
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
/** While `on`, pictures are run ahead of time without being shown: at most `left` missing layers are painted. */
export const ahead = { on: false, left: 0 };
/** A layer painted once, `sharp` times finer than the board. It is laid at (x, y). */
export function still(c: C, key: string, draw: (g: C) => void, x = 0, y = 0, w = W, h = H, sharp = 1.2): void {
  let cv = stills.get(key);
  if (!cv) {
    if (ahead.on && ahead.left-- <= 0) return;
    cv = document.createElement('canvas');
    cv.width = Math.ceil(w * sharp);
    cv.height = Math.ceil(h * sharp);
    const g = cv.getContext('2d')!;
    g.setTransform(sharp, 0, 0, sharp, -x * sharp, -y * sharp);
    draw(g);
    stills.set(key, cv);
    // A story picture is seen once: the last layers are enough.
    if (stills.size > 40) stills.delete(stills.keys().next().value!);
  } else {
    stills.delete(key);
    stills.set(key, cv);
  }
  if (!ahead.on) c.drawImage(cv, x, y, w, h);
}
/** The letters must be there before anything is painted once and for all. Asked whenever a picture is coming. */
export function letters(): void {
  if (typeof document === 'undefined' || !document.fonts) return;
  for (const f of [`40px ${HAND}`, `40px ${FONT}`]) if (!document.fonts.check(f)) void document.fonts.load(f).then((l) => l.length && stills.clear()).catch(() => undefined);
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
