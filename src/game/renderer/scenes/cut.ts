// The pictures of the story are a paper theatre lit from behind: sheets of card, one behind the other, cut with a knife.
// What is far is thin and lets the light through; what is near is black. Nobody has a painted face. The only thing with a
// colour of its own is the lamp, and whatever is red.

import { blend } from '../brush';
import { glow, H, hash, still, TAU, W, type C } from '../stagecraft';

/** The tints of the sheets, from the farthest and most lit to the nearest, and the light behind them. */
export interface Paper { tones: readonly string[]; glow: string }
export const AMBER: Paper = { tones: ['#ffe3a0', '#f6b45a', '#cf6f3c', '#8a3a3a', '#451f33', '#160b18'], glow: '255,206,120' };
export const NIGHT: Paper = { tones: ['#bfd8e6', '#6d9dbb', '#3c668f', '#25406b', '#152446', '#090c1c'], glow: '190,216,240' };
export const DUSK: Paper = { tones: ['#f3c9a0', '#c98a86', '#7f5a7c', '#4a3a64', '#262346', '#0d0b1c'], glow: '255,214,170' };
export const GREEN: Paper = { tones: ['#f4e6a8', '#bcc07a', '#6f8f68', '#3b6058', '#1c3a40', '#0a141c'], glow: '255,232,160' };
export const DAWN: Paper = { tones: ['#fff6da', '#ffe0a6', '#f4b98a', '#c98482', '#7a5570', '#2c2140'], glow: '255,244,210' };

/** 0: the lit sheet at the back. 1: the black one in front. */
export function tone(p: Paper, d: number): string {
  const n = p.tones.length - 1;
  const k = Math.max(0, Math.min(1, d)) * n;
  const i = Math.min(n - 1, Math.floor(k));
  return blend(p.tones[i], p.tones[i + 1], k - i);
}

export interface Sheet { paper: Paper; depth: number; light: readonly [number, number]; reach?: number; x?: number; y?: number; w?: number; h?: number; sharp?: number; shadow?: number; edge?: number }

/** Three canvases, used again for every sheet. */
const scratch: HTMLCanvasElement[] = [];
const TILE = 512;
let fibres: HTMLCanvasElement | null = null;
/** The fibres of the card, drawn once, laid on every sheet. */
function fibre(): HTMLCanvasElement {
  if (fibres) return fibres;
  fibres = document.createElement('canvas');
  fibres.width = fibres.height = TILE;
  const f = fibres.getContext('2d')!;
  for (let i = 0; i < 230; i++) {
    const fx = hash(i * 1.7 + 3) * TILE;
    const fy = hash(i * 2.3 + 9) * TILE;
    const a = hash(i + 0.4) * TAU;
    const L = 5 + hash(i + 0.8) * 15;
    f.strokeStyle = hash(i) > 0.45 ? 'rgba(255,246,220,0.05)' : 'rgba(10,4,16,0.08)';
    // What leaves on one side comes back on the other.
    for (const ox of [0, fx > TILE - 24 ? -TILE : TILE]) for (const oy of [0, fy > TILE - 24 ? -TILE : TILE]) {
      f.beginPath();
      f.moveTo(fx + ox, fy + oy);
      f.quadraticCurveTo(fx + ox + Math.cos(a) * L * 0.6, fy + oy + Math.sin(a + 0.5) * L * 0.6, fx + ox + Math.cos(a) * L, fy + oy + Math.sin(a) * L);
      f.stroke();
    }
  }
  return fibres;
}

/** One sheet of card: `draw` fills shapes (any colour), holes are cut with `hole`. Painted once and kept. */
export function sheet(c: C, key: string, o: Sheet, draw: (g: C) => void): void {
  const { x = 0, y = 0, w = W, h = H } = o;
  still(c, `cut|${key}`, (g) => {
    const m = g.getTransform();
    let spare = 0;
    const layer = (): [HTMLCanvasElement, C] => {
      const cv = (scratch[spare] ??= document.createElement('canvas'));
      spare++;
      cv.width = g.canvas.width;
      cv.height = g.canvas.height;
      const q = cv.getContext('2d')!;
      q.setTransform(m);
      return [cv, q];
    };
    const [shape, q] = layer();
    q.fillStyle = '#000';
    q.strokeStyle = '#000';
    draw(q);
    const dye = (paint: (d: C) => void): HTMLCanvasElement => {
      const [cv, d] = layer();
      d.save();
      d.setTransform(1, 0, 0, 1, 0, 0);
      d.drawImage(shape, 0, 0);
      d.restore();
      d.globalCompositeOperation = 'source-in';
      paint(d);
      d.globalCompositeOperation = 'source-atop';
      return cv;
    };
    const [lx, ly] = o.light;
    const lit = dye((d) => {
      const r = d.createRadialGradient(lx, ly, 20, lx, ly, o.reach ?? 900);
      r.addColorStop(0, tone(o.paper, o.depth - 0.2));
      r.addColorStop(0.45, tone(o.paper, o.depth - 0.03));
      r.addColorStop(1, tone(o.paper, o.depth + 0.13));
      d.fillStyle = r;
      d.fillRect(x - 10, y - 10, w + 20, h + 20);
    });
    const f = lit.getContext('2d')!;
    f.save();
    f.setTransform(1, 0, 0, 1, 0, 0);
    for (let fx = 0; fx < lit.width; fx += TILE) for (let fy = 0; fy < lit.height; fy += TILE) f.drawImage(fibre(), fx, fy);
    f.restore();
    const edge = dye((d) => {
      d.fillStyle = tone(o.paper, o.depth - 0.42);
      d.fillRect(x - 10, y - 10, w + 20, h + 20);
    });
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    const k = m.a;
    // It stands a little in front of the sheet behind.
    g.shadowColor = `rgba(12,4,16,${o.shadow ?? 0.5})`;
    g.shadowBlur = 20 * k;
    g.shadowOffsetY = 9 * k;
    g.drawImage(lit, 0, 0);
    g.shadowColor = 'transparent';
    // The thickness of the card, on the side of the light.
    const e = (o.edge ?? 1.5) * k;
    if (e > 0) {
      const [dx, dy] = [lx < x + w * 0.3 ? -e : lx > x + w * 0.7 ? e : 0, ly < y + h * 0.4 ? -e : ly > y + h * 0.75 ? e : -e * 0.6];
      g.drawImage(edge, dx, dy);
      g.drawImage(lit, 0, 0);
    }
    g.restore();
  }, x, y, w, h, o.sharp ?? 1.1);
}

/** Cuts a hole of whatever `draw` fills. */
export function hole(g: C, draw: () => void): void {
  g.save();
  g.globalCompositeOperation = 'destination-out';
  draw();
  g.restore();
}

/** The lit cloth at the very back. */
export function lit(c: C, p: Paper, x: number, y: number, r = 980, far = 0.72): void {
  const g = c.createRadialGradient(x, y, 10, x, y, r);
  g.addColorStop(0, blend(p.tones[0], '#fffbe8', 0.5));
  g.addColorStop(0.22, p.tones[0]);
  g.addColorStop(0.55, tone(p, far * 0.5));
  g.addColorStop(1, tone(p, far));
  c.fillStyle = g;
  c.fillRect(-300, -200, W + 600, H + 400);
}

const texture = new Map<string, HTMLCanvasElement>();
/** The grain of the paper over the whole picture, and its dark corners. */
export function press(c: C, corners = 0.6, x = W / 2, y = H / 2): void {
  let cv = texture.get('grain');
  if (!cv) {
    cv = document.createElement('canvas');
    cv.width = 400;
    cv.height = 225;
    const g = cv.getContext('2d')!;
    const d = g.createImageData(400, 225);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = hash(i * 0.37) * hash(i * 0.11 + 5);
      const w = v > 0.35;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = w ? 255 : 0;
      d.data[i + 3] = w ? 9 : 15 * hash(i * 0.7);
    }
    g.putImageData(d, 0, 0);
    texture.set('grain', cv);
  }
  for (let i = 0; i < 4; i++) c.drawImage(cv, (i % 2) * 800, i > 1 ? 450 : 0, 800, 450);
  const g = c.createRadialGradient(x, y, 330, x, y, 1080);
  g.addColorStop(0, 'rgba(8,3,12,0)');
  g.addColorStop(1, `rgba(8,3,12,${corners})`);
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
}

/* ------------------------------------------------------------------------------------------------- live pieces */

/** How a moving piece of card is lit: its tint, and the light that runs along its edge. */
export interface Card { col: string; edge: string; dx: number; dy: number; /** The tint of what is red, when it must not be. */ red?: string; /** Eyelid, 0 open … 1 shut. */ lid?: number }
export const card = (p: Paper, depth: number, dx = 0, dy = -1, bright = 0.5): Card => ({ col: tone(p, depth), edge: tone(p, depth - bright), dx, dy });

/** Fills a shape as card: its lit edge, then its tint. `s` is the scale it is drawn at. */
export function piece(c: C, path: Path2D, k: Card, s = 1, rule: CanvasFillRule = 'evenodd'): void {
  const e = 2 / s;
  c.save();
  c.translate(k.dx * e, k.dy * e);
  c.fillStyle = k.edge;
  c.fill(path, rule);
  c.restore();
  c.fillStyle = k.col;
  c.fill(path, rule);
}
const paths = new Map<string, Path2D>();
export function shape(d: string): Path2D {
  let p = paths.get(d);
  if (!p) paths.set(d, (p = new Path2D(d)));
  return p;
}

/* ------------------------------------------------------------------------------------------------- the lamp */

const SHADE = 'M-19 0C-17.500 -9 -12 -14.500 -5.600 -16.500L-5 -23H5L5.600 -16.500C12 -14.500 17.500 -9 19 0Q0 3 -19 0Z';
export interface LampPose { x: number; y: number; s: number; on?: number; head?: number; lean?: number; arms?: readonly [number, number]; legs?: readonly [number, number]; limp?: boolean; strings?: number; key?: number; facing?: 1 | -1; gold?: boolean; bob?: number; halo?: boolean }

/** Her: card like everybody, but for the light. Feet at (x, y), about 74 · s tall. */
export function lamp(c: C, k: Card, o: LampPose): void {
  const on = o.on ?? 1;
  const s = o.s;
  const [aB, aF] = o.arms ?? (o.limp ? [0.06, -0.05] : [0.3, -0.24]);
  const [lB, lF] = o.legs ?? (o.limp ? [0.06, -0.04] : [0.09, -0.09]);
  c.save();
  c.translate(o.x, o.y);
  if (on > 0 && o.halo !== false) glow(c, 0, -52 * s, 92 * s, '255,204,112', 0.62 * on);
  if (o.strings) {
    c.strokeStyle = k.edge;
    c.globalAlpha = 0.65;
    c.lineWidth = 1.5;
    c.beginPath();
    for (const [x, y, w] of [[0, -78, 0], [-15, -30, -26], [15, -30, 26]]) {
      c.moveTo(x * s * (o.facing ?? 1), y * s);
      c.lineTo((x + w) * s * 0.7, y * s - o.strings);
    }
    c.stroke();
    c.globalAlpha = 1;
  }
  c.scale(s * (o.facing ?? 1), s);
  c.rotate(o.lean ?? 0);
  c.translate(0, o.bob ?? 0);
  const limb = (x: number, y: number, a: number, L: number, w: number, foot: boolean): void => {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    const p = new Path2D();
    p.roundRect(-w / 2, -1, w, L * 0.5, w / 2);
    p.roundRect(-w * 0.44, L * 0.5 - 0.6, w * 0.88, L * 0.5, w / 2);
    if (foot) p.roundRect(-w * 0.5, L - 3, w * 1.75, 4, 1.4);
    else p.arc(0, L + 1.4, 2.6, 0, TAU);
    piece(c, p, k, s, 'nonzero');
    c.restore();
  };
  // The key turns in her back.
  c.save();
  c.translate(-9, -29);
  c.scale(Math.max(0.24, Math.abs(Math.cos(o.key ?? 0.4))), 1);
  piece(c, shape('M8 -1.500H-1V1.500H8ZM-1 0C-1 -3 -3 -9 -7 -9S-11 -3 -5 -.6C-11 3 -11 9 -7 9S-1 3 -1 0ZM-6.500 -7C-4.500 -7 -3.600 -4 -3.800 -2.400C-7 -3 -8.600 -7 -6.500 -7ZM-6.500 7C-4.500 7 -3.600 4 -3.800 2.400C-7 3 -8.600 7 -6.500 7Z'), { ...k, col: o.gold === false ? k.col : blend('#d89a34', k.col, 1 - Math.max(0.25, on) * 0.8) }, s);
  c.restore();
  limb(-3.4, -21, lB, 20, 5, true);
  limb(3.4, -21, lF, 20, 5, true);
  limb(-6, -36, aB, 17, 4, false);
  piece(c, shape('M-6.500 -38Q0 -40 6.500 -38L5.600 -28L7 -19.500Q0 -18 -7 -19.500L-5.600 -28ZM-3.600 -29.500H3.600V-28.200H-3.600ZM-1 -35.500H1V-33.500H-1ZM-1 -25H1V-23H-1Z'), k, s);
  limb(6, -36, aF, 17, 4, false);
  c.save();
  c.translate(0, -40);
  c.fillStyle = k.col;
  c.fillRect(-1.6, -8, 3.2, 10);
  c.rotate((o.head ?? (o.limp ? 0.5 : -0.12)));
  c.translate(0, -9);
  // The bulb, then the shade over it.
  const bulb = o.on === 0 ? k.col : blend('#7a5a34', '#fff7dc', on);
  c.fillStyle = bulb;
  c.beginPath();
  c.arc(1, 3.6, 7.2, 0, TAU);
  c.fill();
  if (on > 0.2) {
    c.strokeStyle = '#f0912a';
    c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(-1.6, 8.500);
    c.lineTo(-1.6, 4.4);
    c.quadraticCurveTo(1, 3.2, 3.6, 4.4);
    c.lineTo(3.6, 8.500);
    c.stroke();
  }
  const gold = o.gold === false ? 0 : 0.12 + on * 0.88;
  const g = c.createLinearGradient(0, 2, 0, -22);
  g.addColorStop(0, blend(k.col, '#ffcf55', gold));
  g.addColorStop(0.55, blend(k.col, '#e8a02c', gold));
  g.addColorStop(1, blend(k.col, '#8f5320', gold));
  piece(c, shape(SHADE), { ...k, col: k.col }, s);
  c.fillStyle = g;
  c.fill(shape(SHADE));
  if (on > 0.2) {
    c.fillStyle = `rgba(255,246,206,${0.85 * on})`;
    c.beginPath();
    c.ellipse(0, 0.6, 17, 1.7, 0, 0, TAU);
    c.fill();
  }
  c.restore();
  c.restore();
}
