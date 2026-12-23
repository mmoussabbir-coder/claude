// Small drawings kept once drawn. Three takes of each (the living line), and the same pixels as the screen.
import type { Ctx } from './ink';
import { Rng } from './ink';

const kept = new Map<string, HTMLCanvasElement>();
let keptScale = 0;
let inkOf = '';
let held = 0;
/**
 * Every drawing asked for from now on uses pictures of this size, whatever the zoom (0: the size of the screen again).
 * The editor zooms freely and draws small pictures of rooms beside the big one: without this each would throw the
 * others' drawings away.
 */
export function holdScale(k: number): void {
  held = k;
}
export const scaleNow = (): number => keptScale || 1;
/** The black of a page is not quite the black of the next one. */
export function useInk(ink: string): void {
  inkOf = ink;
}

/** Words drawn before their type had arrived are drawn again. */
export const dropSprites = (): void => kept.clear();

/**
 * Draws the picture `key` with its origin at (x, y). The picture covers (-ox, -oy, w, h) around that origin.
 * `draw` runs once per key.
 */
export function sprite(ctx: Ctx, key: string, x: number, y: number, ox: number, oy: number, w: number, h: number, draw: (c: Ctx, r: Rng) => void): void {
  const k = held || Math.max(0.5, Math.abs(ctx.getTransform().a) || Math.abs(ctx.getTransform().b));
  const scale = Math.round(k * 100) / 100;
  if (Math.abs(scale - keptScale) > 0.02 && (held || !keptScale || !isTurned(ctx))) {
    kept.clear();
    keptScale = scale;
  }
  key = inkOf + key;
  let cv = kept.get(key);
  const s = keptScale || scale;
  if (!cv) {
    cv = document.createElement('canvas');
    cv.width = Math.ceil(w * s);
    cv.height = Math.ceil(h * s);
    const c = cv.getContext('2d')!;
    c.scale(s, s);
    c.translate(ox, oy);
    draw(c, new Rng(key));
    if (kept.size > 600) kept.clear();
    kept.set(key, cv);
  }
  ctx.drawImage(cv, x - ox, y - oy, cv.width / s, cv.height / s);
}

function isTurned(ctx: Ctx): boolean {
  const m = ctx.getTransform();
  return Math.abs(m.b) > 0.001 || m.a <= 0 || Math.abs(m.a - m.d) > 0.001;
}

/** Which of the three takes shows now, different from one thing to the next so they never boil together. */
export const take = (time: number, salt = 0): number => Math.floor(time * 2.6 + salt * 0.37) % 3;
