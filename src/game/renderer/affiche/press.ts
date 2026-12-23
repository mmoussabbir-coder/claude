// The press: separate plates for each ink, printed one over the other with a small error between them.

import { canvas, saltTile, typeFont, T, type Ctx, type Inks } from './ink';

/** How far the second plate sits from the first, in world px, and where it goes once gravity is reversed. */
const SLIP = { x: 5, y: -4 };

/** Pixels printed at a time. */
const STRIP = 420_000;

export class Press {
  readonly a: Ctx;
  readonly b: Ctx;
  readonly w: Ctx;
  /** Bare paper again, over the inks. */
  readonly top: Ctx;
  private readonly pw: number;
  private readonly ph: number;

  constructor(readonly width: number, readonly height: number, readonly scale: number, public wear: number) {
    this.pw = Math.ceil(width * scale);
    this.ph = Math.ceil(height * scale);
    const plate = (): Ctx => {
      const [, g] = canvas(this.pw, this.ph);
      g.scale(scale, scale);
      g.fillStyle = '#000';
      g.strokeStyle = '#000';
      return g;
    };
    this.w = plate();
    this.a = plate();
    this.b = plate();
    this.top = plate();
  }

  /** Letters on a plate. `size` is the height of the capitals, in tiles; x and y are the left end and the baseline. */
  text(g: Ctx, text: string, x: number, y: number, size: number, opts: { width?: number; align?: CanvasTextAlign; turn?: number; wear?: number; cut?: boolean } = {}): number {
    const px = (size * T) / CAP_HEIGHT;
    g.save();
    g.font = typeFont(px, opts.wear ?? this.wear);
    g.textBaseline = 'alphabetic';
    g.textAlign = opts.align ?? 'left';
    g.translate(x * T, y * T);
    if (opts.turn) g.rotate(opts.turn);
    const natural = g.measureText(text).width;
    if (opts.width) g.scale((opts.width * T) / natural, 1);
    if (opts.cut) g.globalCompositeOperation = 'destination-out';
    g.fillText(text, 0, 0);
    g.restore();
    return opts.width ?? natural / T;
  }

  /** Halftone, kept for one job: light. Dots grow with `density` (0 to 1) inside the current clip. */
  light(g: Ctx, x0: number, y0: number, x1: number, y1: number, density: (x: number, y: number) => number, cell = 0.3): void {
    const s = cell * T;
    const cos = Math.cos(0.42);
    const sin = Math.sin(0.42);
    const cx = ((x0 + x1) / 2) * T;
    const cy = ((y0 + y1) / 2) * T;
    const reach = Math.hypot(x1 - x0, y1 - y0) * 0.5 * T;
    g.beginPath();
    for (let v = -reach; v <= reach; v += s) {
      for (let u = -reach; u <= reach; u += s) {
        const x = cx + u * cos - v * sin;
        const y = cy + u * sin + v * cos;
        if (x < x0 * T || x > x1 * T || y < y0 * T || y > y1 * T) continue;
        const d = density(x / T, y / T);
        if (d <= 0.02) continue;
        const r = s * 0.72 * Math.sqrt(Math.min(1, d));
        g.moveTo(x + r, y);
        g.arc(x, y, r, 0, Math.PI * 2);
      }
    }
    g.fill();
  }

  /**
   * The sheet, printed. `flipped`: the first two inks have traded places and the register has slid.
   * One ink per step, so that a room can be printed ahead over several frames.
   */
  *run(out: Ctx, inks: Inks, flipped: boolean): Generator<void> {
    const s = this.scale;
    out.setTransform(1, 0, 0, 1, 0, 0);
    out.fillStyle = inks.stock;
    out.fillRect(0, 0, this.pw, this.ph);
    const dx = Math.round((flipped ? -SLIP.x : SLIP.x) * s);
    const dy = Math.round((flipped ? -SLIP.y : SLIP.y) * s);
    const [ia, ib] = flipped ? [inks.b, inks.a] : [inks.a, inks.b];
    const [tmp, t] = canvas(this.pw, this.ph);
    // A long sheet is printed strip after strip: a whole one at once would hold up a frame.
    const strip = Math.max(256, Math.ceil(STRIP / this.ph));
    const lay = function* (this: Press, color: string, build: () => void, seed: number): Generator<void> {
      for (let x = 0; x < this.pw; x += strip) {
        const w = Math.min(strip, this.pw - x);
        for (const g of [t, out]) {
          g.save();
          g.beginPath();
          g.rect(x, 0, w, this.ph);
          g.clip();
        }
        one(color, build, seed);
        out.restore();
        t.restore();
        yield;
      }
    }.bind(this);
    const one = (color: string, build: () => void, seed: number): void => {
      t.globalCompositeOperation = 'source-over';
      t.clearRect(0, 0, this.pw, this.ph);
      build();
      if (seed) {
        t.globalCompositeOperation = 'destination-out';
        t.save();
        t.scale(s, s);
        t.translate(-seed, -seed * 0.7);
        t.fillStyle = t.createPattern(saltTile(), 'repeat')!;
        t.fillRect(0, 0, this.width + seed, this.height + seed);
        t.restore();
      }
      t.globalCompositeOperation = 'source-in';
      t.fillStyle = color;
      t.fillRect(0, 0, this.pw, this.ph);
      out.drawImage(tmp, 0, 0);
    };
    yield* lay(inks.w, () => t.drawImage(this.w.canvas, 0, 0), 0);
    yield* lay(ia, () => t.drawImage(this.a.canvas, 0, 0), 211);
    yield* lay(ib, () => t.drawImage(this.b.canvas, dx, dy), 397);
    yield* lay(inks.ab, () => {
      t.drawImage(this.a.canvas, 0, 0);
      t.globalCompositeOperation = 'destination-in';
      t.drawImage(this.b.canvas, dx, dy);
    }, 131);
    yield* lay(inks.w, () => t.drawImage(this.top.canvas, 0, 0), 0);
    tmp.width = tmp.height = 1;
  }

  /** Gives the plates back at once: four pictures the size of a room are too much to leave lying about. */
  clear(): void {
    for (const g of [this.a, this.b, this.w, this.top]) g.canvas.width = g.canvas.height = 1;
  }

  print(out: Ctx, inks: Inks, flipped: boolean): void {
    out.save();
    for (const _ of this.run(out, inks, flipped)) void _;
    out.restore();
  }
}

/** Height of the capitals of the poster type, as a share of its size. */
export const CAP_HEIGHT = 0.75;
