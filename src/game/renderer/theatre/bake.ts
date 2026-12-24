// Small helpers for the pictures baked once into offscreen canvases.

import { letGo } from '../memory';
import { still } from '../pen';

export type Ctx = CanvasRenderingContext2D;

export function canvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.ceil(w));
  cv.height = Math.max(1, Math.ceil(h));
  return [cv, cv.getContext('2d')!];
}

/** The same picture with fewer pixels. */
export function smaller(cv: HTMLCanvasElement, by: number): HTMLCanvasElement {
  // Rounded before `canvas` goes up to the next pixel: 511.99999 and 512.00001 are the same size.
  const [out, g] = canvas(Math.round(cv.width * by * 100) / 100, Math.round(cv.height * by * 100) / 100);
  g.imageSmoothingQuality = 'medium';
  g.drawImage(cv, 0, 0, out.width, out.height);
  return out;
}

/** Stable pseudo-random number in [0, 1) for a cell. */
export function hash(a: number, b: number, s = 0): number {
  let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(s | 0, 1442695040)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 15), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function seedOf(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Out of focus, for a picture baked once: shrink and grow back in steps (no ctx.filter). */
export function blurred(src: HTMLCanvasElement, radius: number): HTMLCanvasElement {
  if (radius < 1) return src;
  let cur = src;
  const steps = Math.max(1, Math.round(Math.log2(radius)));
  for (let i = 0; i < steps; i++) {
    const [d, g] = canvas(cur.width / 2, cur.height / 2);
    g.imageSmoothingQuality = 'high';
    g.drawImage(cur, 0, 0, d.width, d.height);
    if (cur !== src) letGo(cur);
    cur = d;
  }
  const [out, o] = canvas(src.width, src.height);
  o.imageSmoothingQuality = 'high';
  let w = cur.width;
  let h = cur.height;
  while (w * 2 < src.width) {
    w *= 2;
    h *= 2;
    const [d, g] = canvas(w, h);
    g.imageSmoothingQuality = 'high';
    g.drawImage(cur, 0, 0, w, h);
    letGo(cur);
    cur = d;
  }
  o.drawImage(cur, 0, 0, out.width, out.height);
  if (cur !== src) letGo(cur);
  return out;
}

let fibre: HTMLCanvasElement | null = null;
/** Paper fibre, a tile that repeats: barely there, it only keeps large flat areas from looking like vectors. */
export function fibreTile(): HTMLCanvasElement {
  if (fibre) return fibre;
  const [cv, g] = canvas(256, 256);
  const rnd = rng(7);
  const img = g.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + (rnd() - 0.5) * 46;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 26;
  }
  g.putImageData(img, 0, 0);
  g.lineWidth = 0.7;
  for (let i = 0; i < 170; i++) {
    g.strokeStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.07)';
    const x = rnd() * 256;
    const y = rnd() * 256;
    const a = rnd() * 6.28;
    const l = 6 + rnd() * 16;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l, x + Math.cos(a + 0.5) * l * 1.7, y + Math.sin(a + 0.5) * l * 1.7);
    g.stroke();
  }
  fibre = cv;
  return cv;
}

export function fibreOver(g: Ctx, x: number, y: number, w: number, h: number, alpha = 1): void {
  g.save();
  g.globalAlpha = alpha;
  g.globalCompositeOperation = 'soft-light';
  g.fillStyle = g.createPattern(fibreTile(), 'repeat')!;
  g.fillRect(x, y, w, h);
  g.restore();
}

/* ------------------------------------------------------------- sprites */

let density = 1;
let sprites = new Map<string, HTMLCanvasElement>();
/** The last sizes used: the editor draws its room, small pictures of others and block icons in turn. */
const shelf = new Map<number, Map<string, HTMLCanvasElement>>([[1, sprites]]);
/** Pixels per world unit of the play canvas. Everything baked is baked at this size, so it is copied 1:1. */
export function setDensity(k: number): boolean {
  if (Math.abs(k - density) < 1e-4) return false;
  density = k;
  sprites = shelf.get(k) ?? new Map();
  shelf.delete(k);
  shelf.set(k, sprites);
  if (shelf.size > 4) shelf.delete(shelf.keys().next().value!);
  return true;
}
export const getDensity = (): number => density;

/** Draws a small picture kept in a cache; `paint` works in world units around (0, 0). */
export function sprite(c: Ctx, key: string, x: number, y: number, box: [number, number, number, number], paint: (g: Ctx) => void): void {
  const cv = spriteOf(key, box, paint);
  c.drawImage(cv, x + box[0], y + box[1], cv.width / density, cv.height / density);
}
/** The picture itself, painted the first time it is asked for. */
export function spriteOf(key: string, [bx, by, bw, bh]: [number, number, number, number], paint: (g: Ctx) => void): HTMLCanvasElement {
  let cv = sprites.get(key);
  if (!cv) {
    const [n, g] = canvas(bw * density, bh * density);
    g.scale(density, density);
    g.translate(-bx, -by);
    paint(g);
    cv = n;
    sprites.set(key, still(cv));
  }
  return cv;
}
