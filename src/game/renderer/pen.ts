// A pen that remembers where it has drawn. The sheet it draws on goes to the graphics card several times per image:
// sending the few squares that have ink on them costs almost nothing, sending the whole sheet costs more than all the
// rest of the game. The bounds are wide rather than exact: a square too many is only a little time lost.

type Ctx = CanvasRenderingContext2D;
export type Patch = [number, number, number, number];

/** Side of a square, in pixels of the sheet. */
export const SQUARE = 64;

/** How far from its middle a figure made of ready-made paths can go. */
const FIGURE = 260;

/** Ready-made paths that go further, or are not drawn around their own middle: the boxes they are in (x, y, w, h). */
const boxesOf = new WeakMap<Path2D, number[]>();
export function reaches(p: Path2D, x: number, y: number, w: number, h: number): void {
  const l = boxesOf.get(p);
  if (l) l.push(x, y, w, h);
  else boxesOf.set(p, [x, y, w, h]);
}

/** Pictures that are painted once and never again: the card may keep them. */
const kept = new WeakSet<HTMLCanvasElement>();
export function still(cv: HTMLCanvasElement): HTMLCanvasElement {
  kept.add(cv);
  return cv;
}

/** How many times a picture has been drawn again since the card may have taken it. */
const editions = new WeakMap<HTMLCanvasElement, number>();
export const editionOf = (cv: HTMLCanvasElement): number => editions.get(cv) ?? 0;
/** The picture is not the same any more: the card takes it again, in the same place. */
export const redrawn = (cv: HTMLCanvasElement): void => void editions.set(cv, editionOf(cv) + 1);
type Corners = [[number, number], [number, number], [number, number], [number, number]];
/** Shows a picture that is kept, its corners at so many pixels: top left, top right, bottom right, bottom left. */
export type Show = (cv: HTMLCanvasElement, corners: Corners, alpha: number, from: readonly number[] | null) => void;
/** Red, green, blue and alpha, from 0 to 1. */
type Colour = [number, number, number, number];
/** From so many pixels on, one colour is laid by the card: drawn here, all of it would be sent. */
const LARGE = 90000;

/** The colour the pen holds, if it is only one: the browser always says it in one of two ways. */
export function plainColour(style: unknown): Colour | null {
  if (typeof style !== 'string') return null;
  if (/^#[0-9a-f]{6}$/i.test(style)) return [1, 3, 5].map((i) => parseInt(style.slice(i, i + 2), 16) / 255).concat(1) as Colour;
  const n = /^rgba?\(([^)]*)\)$/.exec(style)?.[1].split(',').map(Number);
  return n && n.length > 2 && n.every((v) => v >= 0) ? [n[0] / 255, n[1] / 255, n[2] / 255, n[3] ?? 1] : null;
}

interface Held { m: number[]; clip: Patch; cuts: number }

/** Sending a box takes about as long as so many pixels of it: two that are close go as one. */
const APART = 40000;
function gathered(boxes: Patch[]): Patch[] {
  for (;;) {
    let best = APART;
    let pair: [number, number, Patch] | null = null;
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i];
      const b = boxes[j];
      const u: Patch = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
      const more = area(u) - area(a) - area(b);
      if (more < best) {
        best = more;
        pair = [i, j, u];
      }
    }
    if (!pair) return boxes;
    boxes[pair[0]] = pair[2];
    boxes.splice(pair[1], 1);
  }
}
const area = (b: Patch): number => (b[2] - b[0]) * (b[3] - b[1]);

export class Inked {
  readonly ctx: Ctx;
  private cols = 0;
  private rows = 0;
  private marks = new Uint8Array(0);
  private any = false;
  private m = [1, 0, 0, 1, 0, 0];
  private clip: Patch = [0, 0, 0, 0];
  private readonly held: Held[] = [];
  /** Clips made so far, and how many of them the card knows of. */
  private cuts = 0;
  private known = 0;
  private edges: Patch[] = [];
  /** What shows the kept pictures, when it is not the pen. */
  show: Show | null = null;
  /** What lays a large plain shape: four corners, or a disc. */
  flat: ((corners: Corners, colour: Colour) => void) | null = null;
  round: ((x: number, y: number, r: number, colour: Colour) => void) | null = null;
  /** The path, when it is a whole circle and nothing else: its middle and its radius, in pixels. */
  private ring: [number, number, number] | null = null;
  /** Lines and curves in the path so far. */
  private steps = 0;
  // Bounds of the path being drawn, in pixels.
  private px0 = Infinity;
  private py0 = Infinity;
  private px1 = -Infinity;
  private py1 = -Infinity;
  private readonly sizes = new Map<string, number>();

  /** `plain`: the sheet is drawn by the processor, and never leaves it before it is sent. */
  constructor(plain: boolean) {
    this.ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: plain })!;
    this.listen();
  }

  size(w: number, h: number): void {
    const cv = this.ctx.canvas;
    if (cv.width === w && cv.height === h) return;
    cv.width = w;
    cv.height = h;
    this.cols = Math.ceil(w / SQUARE);
    this.rows = Math.ceil(h / SQUARE);
    this.marks = new Uint8Array(this.cols * this.rows);
    this.any = false;
    this.m = [1, 0, 0, 1, 0, 0];
    this.clip = [0, 0, w, h];
    this.held.length = this.cuts = this.known = 0;
  }

  /** The clips made up to now are the card's too. */
  level(): void {
    this.known = this.cuts;
  }

  /** The squares that have ink, as few boxes, and the sheet is blank again from there on (see `wipe`). */
  take(): Patch[] {
    const out: Patch[] = [];
    if (!this.any) return out;
    this.any = false;
    const { cols, rows, marks } = this;
    const { width, height } = this.ctx.canvas;
    let above: Patch[] = [];
    for (let r = 0; r < rows; r++) {
      const line: Patch[] = [];
      for (let c = 0; c < cols; c++) {
        if (!marks[r * cols + c]) continue;
        const from = c;
        let to = c;
        // One blank square between two inked ones goes with them.
        while (to + 1 < cols && (marks[r * cols + to + 1] || (to + 2 < cols && marks[r * cols + to + 2]))) to++;
        c = to;
        const x0 = from * SQUARE;
        const x1 = Math.min(width, (to + 1) * SQUARE);
        const y1 = Math.min(height, (r + 1) * SQUARE);
        const up = above.find((b) => b[0] === x0 && b[2] === x1);
        if (up) {
          up[3] = y1;
          line.push(up);
        } else {
          const b: Patch = [x0, r * SQUARE, x1, y1];
          out.push(b);
          line.push(b);
        }
      }
      above = line;
    }
    marks.fill(0);
    return gathered(out);
  }

  /** Makes these blank. Inside a clip its very edge would stay: it is wiped again once out of it. */
  wipe(boxes: readonly Patch[] = []): void {
    if (this.cuts) this.edges.push(...boxes);
    else if (this.edges.length) {
      boxes = [...boxes, ...this.edges];
      this.edges = [];
    }
    if (!boxes.length) return;
    const c = this.ctx;
    const clear = CanvasRenderingContext2D.prototype.clearRect;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    for (const [x0, y0, x1, y1] of boxes) clear.call(c, x0, y0, x1 - x0, y1 - y0);
    c.restore();
  }

  private mark(x0: number, y0: number, x1: number, y1: number): void {
    const k = this.clip;
    const c0 = Math.max(0, Math.floor((Math.max(x0, k[0]) - 2) / SQUARE));
    const c1 = Math.min(this.cols - 1, Math.floor((Math.min(x1, k[2]) + 2) / SQUARE));
    const r0 = Math.max(0, Math.floor((Math.max(y0, k[1]) - 2) / SQUARE));
    const r1 = Math.min(this.rows - 1, Math.floor((Math.min(y1, k[3]) + 2) / SQUARE));
    if (!(c0 <= c1 && r0 <= r1)) return;
    this.any = true;
    for (let r = r0; r <= r1; r++) this.marks.fill(1, r * this.cols + c0, r * this.cols + c1 + 1);
  }

  /** Along a circle: what is inside it has no ink. */
  private markRing([x, y, r]: [number, number, number], grow: number): void {
    const k = this.clip;
    const [far, near] = [r + grow + 2, r - grow - 2];
    const r0 = Math.max(0, Math.floor(Math.max(y - far, k[1]) / SQUARE));
    const r1 = Math.min(this.rows - 1, Math.floor(Math.min(y + far, k[3]) / SQUARE));
    for (let q = r0; q <= r1; q++) {
      const top = q * SQUARE - y;
      const end = top + SQUARE;
      // The nearest and the furthest this row of squares is from the middle.
      const low = top > 0 ? top : end < 0 ? -end : 0;
      const high = Math.max(Math.abs(top), Math.abs(end));
      const out = Math.sqrt(Math.max(0, far * far - low * low));
      const hole = near > high ? Math.sqrt(near * near - high * high) : 0;
      if (hole < SQUARE) this.mark(x - out, q * SQUARE + 3, x + out, (q + 1) * SQUARE - 3);
      else {
        this.mark(x - out, q * SQUARE + 3, x - hole, (q + 1) * SQUARE - 3);
        this.mark(x + hole, q * SQUARE + 3, x + out, (q + 1) * SQUARE - 3);
      }
    }
  }

  /** The colour of a large shape the card may lay in the place of the pen, once what is under it is laid; or null. */
  private large(box: Patch): Colour | null {
    const c = this.ctx;
    if (this.cuts !== this.known || c.globalCompositeOperation !== 'source-over' || c.shadowBlur) return null;
    const seen: Patch = [Math.max(0, box[0]), Math.max(0, box[1]), Math.min(c.canvas.width, box[2]), Math.min(c.canvas.height, box[3])];
    if (seen[2] <= seen[0] || seen[3] <= seen[1] || area(seen) < LARGE) return null;
    const k = plainColour(c.fillStyle);
    if (!k) return null;
    if (this.any && this.inkIn(seen)) this.before?.();
    k[3] *= c.globalAlpha;
    return k;
  }

  private corners(x: number, y: number, w: number, h: number): Corners {
    const m = this.m;
    const at = (X: number, Y: number): [number, number] => [m[0] * X + m[2] * Y + m[4], m[1] * X + m[3] * Y + m[5]];
    return [at(x, y), at(x + w, y), at(x + w, y + h), at(x, y + h)];
  }

  private at(x: number, y: number): void {
    const m = this.m;
    this.steps++;
    const X = m[0] * x + m[2] * y + m[4];
    const Y = m[1] * x + m[3] * y + m[5];
    if (X < this.px0) this.px0 = X;
    if (X > this.px1) this.px1 = X;
    if (Y < this.py0) this.py0 = Y;
    if (Y > this.py1) this.py1 = Y;
  }

  private box(x: number, y: number, w: number, h: number, grow = 0): void {
    this.mark(...this.bounds(x, y, w, h, grow));
  }

  /** A box in pixels of the sheet, however turned it is. */
  private bounds(x: number, y: number, w: number, h: number, grow: number): Patch {
    const m = this.m;
    const cx = m[0] * (x + w / 2) + m[2] * (y + h / 2) + m[4];
    const cy = m[1] * (x + w / 2) + m[3] * (y + h / 2) + m[5];
    const a = Math.abs(w) / 2 + grow;
    const b = Math.abs(h) / 2 + grow;
    const ex = Math.abs(m[0]) * a + Math.abs(m[2]) * b;
    const ey = Math.abs(m[1]) * a + Math.abs(m[3]) * b;
    return [cx - ex, cy - ey, cx + ex, cy + ey];
  }

  /** How far a line goes on each side of its path, in pixels. */
  private line(): number {
    const m = this.m;
    const c = this.ctx;
    const w = c.lineWidth * Math.max(Math.hypot(m[0], m[1]), Math.hypot(m[2], m[3]));
    return c.lineJoin === 'miter' ? w * 2 : w;
  }

  /** Has the card show this picture, if it can: nothing the pen has drawn since may be under it. */
  private given(cv: HTMLCanvasElement, [x, y, w, h]: number[], from: readonly number[] | null = null): boolean {
    const { m, ctx: c } = this;
    const k = Math.min(Math.hypot(m[0], m[1]) * w / (from?.[2] ?? cv.width), Math.hypot(m[2], m[3]) * h / (from?.[3] ?? cv.height));
    // Hardly anything is left of it: quicker drawn than sent.
    if (k < 0.12 || this.cuts !== this.known || c.globalCompositeOperation !== 'source-over' || c.shadowBlur) return false;
    const corners = this.corners(x, y, w, h);
    const xs = corners.map((q) => q[0]);
    const ys = corners.map((q) => q[1]);
    const box: Patch = [Math.max(0, Math.min(...xs)), Math.max(0, Math.min(...ys)), Math.min(c.canvas.width, Math.max(...xs)), Math.min(c.canvas.height, Math.max(...ys))];
    if (box[2] <= box[0] || box[3] <= box[1]) return true;
    if (this.any && this.inkIn(box)) {
      // A small one is quicker drawn than all the rest sent.
      if (area(box) < 60000) return false;
      this.before?.();
    }
    this.show!(cv, corners, c.globalAlpha, from);
    return true;
  }
  /** Has what the pen has drawn so far laid at once. */
  before: (() => void) | null = null;

  /** The path, if it is a circle and nothing was added to it. */
  private wholeRing(): [number, number, number] | null {
    return this.steps === 4 ? this.ring : null;
  }

  private inkIn([x0, y0, x1, y1]: Patch): boolean {
    const c1 = Math.min(this.cols - 1, Math.floor(x1 / SQUARE));
    const r1 = Math.min(this.rows - 1, Math.floor(y1 / SQUARE));
    for (let r = Math.floor(y0 / SQUARE); r <= r1; r++) for (let q = Math.floor(x0 / SQUARE); q <= c1; q++) if (this.marks[r * this.cols + q]) return true;
    return false;
  }

  private listen(): void {
    const c = this.ctx;
    // As plain functions: their several forms are told apart below.
    const P = CanvasRenderingContext2D.prototype as unknown as Record<string, (...a: unknown[]) => void>;
    const on = this;
    const mul = (a: number, b: number, d: number, e: number, x: number, y: number): void => {
      const m = on.m;
      on.m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * d + m[2] * e, m[1] * d + m[3] * e, m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
    };
    // A ready-made path does not say how large it is: they are the parts of a figure, drawn around its own middle.
    const figure = (p: Path2D, grow: number): void => {
      const l = boxesOf.get(p);
      if (!l) return on.box(-FIGURE, -FIGURE, FIGURE * 2, FIGURE * 2);
      for (let i = 0; i < l.length; i += 4) on.box(l[i], l[i + 1], l[i + 2], l[i + 3], grow);
    };
    const own: Record<string, (...a: never[]) => unknown> = {
      save(): void {
        P.save.call(c);
        on.held.push({ m: on.m, clip: on.clip, cuts: on.cuts });
      },
      restore(): void {
        P.restore.call(c);
        const h = on.held.pop();
        if (h) {
          on.m = h.m;
          on.clip = h.clip;
          on.cuts = h.cuts;
        }
      },
      translate(x: number, y: number): void {
        P.translate.call(c, x, y);
        mul(1, 0, 0, 1, x, y);
      },
      scale(x: number, y: number): void {
        P.scale.call(c, x, y);
        mul(x, 0, 0, y, 0, 0);
      },
      rotate(a: number): void {
        P.rotate.call(c, a);
        const cos = Math.cos(a);
        const sin = Math.sin(a);
        mul(cos, sin, -sin, cos, 0, 0);
      },
      transform(a: number, b: number, d: number, e: number, x: number, y: number): void {
        P.transform.call(c, a, b, d, e, x, y);
        mul(a, b, d, e, x, y);
      },
      setTransform(a?: number | DOMMatrix2DInit, b?: number, d?: number, e?: number, x?: number, y?: number): void {
        if (typeof a === 'number') {
          P.setTransform.call(c, a, b!, d!, e!, x!, y!);
          on.m = [a, b!, d!, e!, x!, y!];
          return;
        }
        P.setTransform.call(c, a);
        const t = c.getTransform();
        on.m = [t.a, t.b, t.c, t.d, t.e, t.f];
      },
      resetTransform(): void {
        P.resetTransform.call(c);
        on.m = [1, 0, 0, 1, 0, 0];
      },
      beginPath(): void {
        P.beginPath.call(c);
        on.px0 = on.py0 = Infinity;
        on.px1 = on.py1 = -Infinity;
        on.ring = null;
        on.steps = 0;
      },
      moveTo(x: number, y: number): void {
        P.moveTo.call(c, x, y);
        on.at(x, y);
      },
      lineTo(x: number, y: number): void {
        P.lineTo.call(c, x, y);
        on.at(x, y);
      },
      quadraticCurveTo(a: number, b: number, x: number, y: number): void {
        P.quadraticCurveTo.call(c, a, b, x, y);
        on.at(a, b);
        on.at(x, y);
      },
      bezierCurveTo(a: number, b: number, d: number, e: number, x: number, y: number): void {
        P.bezierCurveTo.call(c, a, b, d, e, x, y);
        on.at(a, b);
        on.at(d, e);
        on.at(x, y);
      },
      arcTo(a: number, b: number, x: number, y: number, r: number): void {
        P.arcTo.call(c, a, b, x, y, r);
        on.at(a, b);
        on.at(x, y);
      },
      arc(x: number, y: number, r: number, from: number, to: number, back?: boolean): void {
        P.arc.call(c, x, y, r, from, to, back);
        const m = on.m;
        const k = Math.hypot(m[0], m[1]);
        const alone = on.steps === 0 && Math.abs(to - from) >= Math.PI * 2 - 1e-6 && Math.abs(Math.hypot(m[2], m[3]) - k) < k * 1e-3 && Math.abs(m[0] * m[2] + m[1] * m[3]) < k * k * 1e-3;
        around(x, y, r, r);
        on.ring = alone ? [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5], r * k] : null;
      },
      ellipse(x: number, y: number, rx: number, ry: number, turn: number, from: number, to: number, back?: boolean): void {
        P.ellipse.call(c, x, y, rx, ry, turn, from, to, back);
        if (turn) rx = ry = Math.max(rx, ry);
        around(x, y, rx, ry);
      },
      rect(x: number, y: number, w: number, h: number): void {
        P.rect.call(c, x, y, w, h);
        corners(x, y, w, h);
      },
      roundRect(x: number, y: number, w: number, h: number, r?: number | number[]): void {
        P.roundRect.call(c, x, y, w, h, r);
        corners(x, y, w, h);
      },
      clip(a?: Path2D | CanvasFillRule, b?: CanvasFillRule): void {
        if (a === undefined) P.clip.call(c);
        else if (typeof a === 'string') P.clip.call(c, a);
        else P.clip.call(c, a, b);
        on.cuts++;
        let to: Patch = [on.px0, on.py0, on.px1, on.py1];
        if (a && typeof a !== 'string') {
          const l = boxesOf.get(a);
          if (!l) return;
          to = [Infinity, Infinity, -Infinity, -Infinity];
          for (let i = 0; i < l.length; i += 4) {
            const q = on.bounds(l[i], l[i + 1], l[i + 2], l[i + 3], 0);
            to = [Math.min(to[0], q[0]), Math.min(to[1], q[1]), Math.max(to[2], q[2]), Math.max(to[3], q[3])];
          }
        }
        const k = on.clip;
        on.clip = [Math.max(k[0], to[0]), Math.max(k[1], to[1]), Math.min(k[2], to[2]), Math.min(k[3], to[3])];
      },
      fill(a?: Path2D | CanvasFillRule, b?: CanvasFillRule): void {
        if (a === undefined) {
          const q = on.wholeRing();
          const k = q && on.round && on.large([q[0] - q[2], q[1] - q[2], q[0] + q[2], q[1] + q[2]]);
          if (k) return on.round!(...q!, k);
          P.fill.call(c);
        }
        else if (typeof a === 'string') P.fill.call(c, a);
        else {
          P.fill.call(c, a, b);
          return figure(a, 0);
        }
        inked(0);
      },
      stroke(a?: Path2D): void {
        if (a) {
          P.stroke.call(c, a);
          return figure(a, c.lineWidth);
        }
        P.stroke.call(c);
        const q = on.wholeRing();
        if (q && !c.shadowBlur) {
          const m = on.m;
          return on.markRing(q, c.lineWidth * Math.max(Math.hypot(m[0], m[1]), Math.hypot(m[2], m[3])));
        }
        inked(on.line());
      },
      fillRect(x: number, y: number, w: number, h: number): void {
        const k = on.flat && on.large(on.bounds(x, y, w, h, 0));
        if (k) return on.flat!(on.corners(x, y, w, h), k);
        P.fillRect.call(c, x, y, w, h);
        on.box(x, y, w, h, c.shadowBlur && c.shadowBlur * 2);
      },
      strokeRect(x: number, y: number, w: number, h: number): void {
        P.strokeRect.call(c, x, y, w, h);
        on.box(x, y, w, h, c.lineWidth * 2);
      },
      drawImage(cv: CanvasImageSource & { width: number; height: number }, ...a: number[]): void {
        if (a.length === 4 && on.show && kept.has(cv as unknown as HTMLCanvasElement) && on.given(cv as unknown as HTMLCanvasElement, a)) return;
        if (a.length === 8 && on.show && kept.has(cv as unknown as HTMLCanvasElement) && on.given(cv as unknown as HTMLCanvasElement, a.slice(4), a.slice(0, 4))) return;
        P.drawImage.call(c, cv, ...a);
        if (a.length === 2) on.box(a[0], a[1], cv.width, cv.height);
        else if (a.length === 4) on.box(a[0], a[1], a[2], a[3]);
        else on.box(a[4], a[5], a[6], a[7]);
      },
      fillText(s: string, x: number, y: number, most?: number): void {
        if (most === undefined) P.fillText.call(c, s, x, y);
        else P.fillText.call(c, s, x, y, most);
        words(s, x, y);
      },
      strokeText(s: string, x: number, y: number, most?: number): void {
        if (most === undefined) P.strokeText.call(c, s, x, y);
        else P.strokeText.call(c, s, x, y, most);
        words(s, x, y);
      },
      putImageData(...a: unknown[]): void {
        P.putImageData.call(c, ...a);
        on.mark(-Infinity, -Infinity, Infinity, Infinity);
      },
    };
    const corners = (x: number, y: number, w: number, h: number): void => {
      on.at(x, y);
      on.at(x + w, y);
      on.at(x, y + h);
      on.at(x + w, y + h);
    };
    const around = (x: number, y: number, rx: number, ry: number): void => corners(x - rx, y - ry, rx * 2, ry * 2);
    const inked = (grow: number): void => {
      if (c.shadowBlur) grow += c.shadowBlur * 2 + Math.abs(c.shadowOffsetX) + Math.abs(c.shadowOffsetY);
      on.mark(on.px0 - grow, on.py0 - grow, on.px1 + grow, on.py1 + grow);
    };
    const words = (s: string, x: number, y: number): void => {
      let size = on.sizes.get(c.font);
      if (size === undefined) on.sizes.set(c.font, (size = Number(/([\d.]+)px/.exec(c.font)?.[1] ?? 20)));
      const w = s.length * size;
      on.box(x - w, y - size * 1.5, w * 2, size * 3);
    };
    Object.assign(c, own);
  }
}
