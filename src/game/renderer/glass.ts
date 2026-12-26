// The large pictures of a frame - painted sets, walls, light - laid by the graphics card itself.
// A 2D canvas can be drawn by the processor, whatever the computer: the browser decides, and does not say. Copying ten
// screens of pictures sixty times a second is then too much, even for a fast machine. Here the pictures are given to
// the card once, and it lays them where they go. What is drawn by hand (her, the props, the creatures) is still drawn
// with a pen on a sheet of glass, that is laid over what is already there and wiped, as many times as there are layers.

import { doing } from '../hitches';
import { across, discard, HELD, SQUARE, squareAt, type Picture } from './cut';
import { editionOf, Inked } from './pen';

type Ctx = CanvasRenderingContext2D;
/** over: as usual; multiply: light; add: more light; most: the brighter of the two; cut: takes away; keep: only there. */
export type Blend = 'over' | 'multiply' | 'add' | 'most' | 'cut' | 'keep';
export type Box = readonly [number, number, number, number];
type Triple = readonly [number, number, number];
export type Rgba = readonly [number, number, number, number];
type Point = readonly [number, number];
type Four = readonly [Point, Point, Point, Point];

// p: place; u: place in the picture (or in a soft box, in pixels); c: colour, already multiplied by its alpha;
// e: size of a soft box, whose edge fades over a pixel.
const VERTEX = `attribute vec2 p; attribute vec2 u; attribute vec4 c; attribute vec2 e; uniform vec3 size; varying vec2 vu; varying vec4 vc; varying vec2 vp; varying vec2 ve;
void main() { vu = u; vc = c; vp = p; ve = e; gl_Position = vec4(p.x / size.x * 2.0 - 1.0, (p.y / size.y * 2.0 - 1.0) * size.z, 0.0, 1.0); }`;
// disc: the picture is a ramp, read from the middle of the disc to its edge. tint: only the shape of the picture counts.
const FRAGMENT = `precision highp float; uniform sampler2D t; uniform vec3 ring; uniform vec3 disc; uniform float tint; varying vec2 vu; varying vec4 vc; varying vec2 vp; varying vec2 ve;
void main() {
  float a = ring.z > 0.0 ? clamp(ring.z - distance(vp, ring.xy) + 0.5, 0.0, 1.0) : 1.0;
  if (ve.x > 0.0) { vec2 q = clamp(min(vu + 0.5, ve - vu + 0.5), 0.0, 1.0); a *= q.x * q.y; }
  vec4 k = texture2D(t, disc.z > 0.0 ? vec2(distance(vp, disc.xy) / disc.z, vu.y) : vu);
  gl_FragColor = (tint > 0.5 ? k.aaaa : k) * vc * a;
}`;

/** Numbers of a corner. */
const SIZE = 10;
const ROOM = 6 * 1024;
/** Images after which a picture that has not been laid is given back by the card. */
const REST = 900;
/** Colours of a ramp, and ramps in one image. */
const RAMP = 256;
const RAMPS = 32;
/** Images whose cost is known. */
const TRACE = 120;
const NONE: Triple = [0, 0, 0];

/** Pixels of a large picture that are given in one image, when it is given ahead. */
const SPOON = 700_000;
/** So much more, at most, when images are few: a stop must not bring a longer one after it. */
const HURRY = 3;
/** Squares that wait for the next pictures (a quarter of a megabyte each): a room takes about 150 on a large screen. */
const SPARE = 96;
const TOO_MANY = 480;
/** Sheets of the pen that are there from the start, for each image. */
const SHEETS = 3;

/** The points of a circle of 1. */
const CIRCLE = Array.from({ length: 256 }, (_, i) => (i % 2 ? Math.sin : Math.cos)(((i >> 1) / 128) * Math.PI * 2));

/** A round-ish shape: its middle, and the points around it (x, y, x, y...), each in sight of the middle. */
export interface Fan { x: number; y: number; around: readonly number[] }

/** `rows`: how much of the picture the card has. */
interface Texture { tex: WebGLTexture; w: number; h: number; used: number; rows: number; edition?: number; /** The edition its smaller copies were made from. */ small?: number }

/** Pictures that only the card has: here there is but a sheet of the same size, without a single pixel, that takes no
 *  memory and stands for it. */
const blanks = new WeakSet<HTMLCanvasElement>();
/** Whether this picture is of any use where the card does not draw. */
export const onlyOnCard = (cv: HTMLCanvasElement | null | undefined): boolean => !!cv && blanks.has(cv);
interface Arrival { by: string; cv: HTMLCanvasElement; from: Picture; wanted: boolean; done: (cv: HTMLCanvasElement) => void }
/** A picture that only the card has, in squares (cut.ts). */
interface Pieces { w: number; h: number; squares: WebGLTexture[] }
/** A picture made by the card itself, for one image. */
interface Light extends Texture { frame: WebGLFramebuffer }
interface State { tex: WebGLTexture; blend: Blend; boxes: readonly Box[] | null; ring: Triple; disc: Triple; tint: boolean; on: Light | null; mask: number; stamp: number }
/** So many corners, laid in one go. `clear`: the light is put out first. */
interface Batch extends State { from: number; to: number; clear: boolean }

export class Glass {
  /** The sheet of the pen is drawn by the processor: it is given to the card many times in an image, and one the card had
   *  drawn itself would make the game wait for it now and then. */
  private readonly hand = new Inked(true);
  private t0 = 0;
  /** When the image before was begun. */
  private t1 = 0;
  private readonly gl: WebGL2RenderingContext;
  private readonly at: Record<'size' | 'ring' | 'disc' | 'tint', WebGLUniformLocation>;
  private readonly white: WebGLTexture;
  private readonly ramps: WebGLTexture;
  private readonly rampBits = new Uint8Array(RAMP * RAMPS * 4);
  private rampsUsed = 0;
  /** The sheets take turns: one the card is still reading cannot be written on without waiting. */
  private readonly sheets: Texture[][] = [[], [], []];
  /** Where the next patch goes: the sheet, and the line begun on it. */
  private laid = 0;
  private lineX = 0;
  private lineY = 0;
  private lineH = 0;
  private readonly known = new Map<HTMLCanvasElement, Texture>();
  private readonly pieces = new Map<HTMLCanvasElement, Pieces>();
  /** Squares that hold nothing of use, the one that has waited longest first. */
  private free: WebGLTexture[] = [];
  private readonly soon = new Set<HTMLCanvasElement>();
  private arrivals: Arrival[] = [];
  /** What must be painted again when the card is taken away. */
  private readonly losses = new Set<() => void>();
  /** Pixels laid for one of the picture, along one side: a card that cannot keep up lays fewer, and nothing has to be
   *  painted again for it. */
  fineness = 1;
  /** Size of the picture being laid, whatever the fineness. */
  w = 1;
  h = 1;
  private readonly lights = new Map<string, Light>();
  private data = new Float32Array(ROOM * SIZE);
  private n = 0;
  /** Everything is sent first, then everything is laid: the card never waits for us, nor we for it. */
  private batches: Batch[] = [];
  private sent = 0;
  /** Shapes stamped in this image. */
  private stamps = 0;
  private now: State;
  private clear = false;
  private inked = false;
  private frame = 0;
  private readonly widest: number;
  /** False once the card has been taken away: the 2D canvas does everything again. */
  works = true;
  /** How much larger than asked everything is laid (the camera comes nearer): 1 again after use. */
  zoom = 1;
  /** Whether the last image was laid here. */
  used = false;

  /** Null where the browser has no card to draw with: it would be slower than the 2D canvas. `force`: for the tests. */
  static on(canvas: HTMLCanvasElement, force = false): Glass | null {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, depth: false, stencil: true, preserveDrawingBuffer: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !force });
    if (!gl) return null;
    try {
      return new Glass(canvas, gl);
    } catch {
      return null;
    }
  }

  private constructor(readonly canvas: HTMLCanvasElement, gl: WebGL2RenderingContext) {
    this.gl = gl;
    const program = gl.createProgram()!;
    for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const s = gl.createShader(kind)!;
      gl.shaderSource(s, text);
      gl.compileShader(s);
      gl.attachShader(program, s);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('glass');
    gl.useProgram(program);
    const at = (name: string): WebGLUniformLocation => gl.getUniformLocation(program, name)!;
    this.at = { size: at('size'), ring: at('ring'), disc: at('disc'), tint: at('tint') };
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    let first = 0;
    for (const [name, n] of [['p', 2], ['u', 2], ['c', 4], ['e', 2]] as const) {
      const where = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(where);
      gl.vertexAttribPointer(where, n, gl.FLOAT, false, SIZE * 4, first * 4);
      first += n;
    }
    gl.enable(gl.BLEND);
    gl.disable(gl.DITHER);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    this.widest = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
    this.white = this.make();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
    this.ramps = this.make();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, RAMP, RAMPS, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    this.now = this.plainly();
    this.hand.before = () => {
      this.lay();
      this.inked = true;
    };
    // Without laying what the pen has drawn: it is somewhere else.
    const apart = (lay: () => void): void => {
      const { inked, zoom } = this;
      this.inked = false;
      this.zoom = 1;
      lay();
      this.inked = inked;
      this.zoom = zoom;
    };
    this.hand.show = (cv, corners, alpha, from) => apart(() => this.slant(cv, corners, alpha, from));
    this.hand.flat = (corners, k) => apart(() => this.shape(corners, [k, k, k, k]));
    this.hand.round = (x, y, r, k) => apart(() => this.plainFan({ x, y, around: CIRCLE.map((v, i) => (i % 2 ? y : x) + v * r) }, ...k));
    canvas.addEventListener('webglcontextlost', () => {
      this.works = false;
      this.known.clear();
      this.pieces.clear();
      this.free = [];
      for (const a of this.arrivals) discard(a.from);
      this.arrivals = [];
      this.losses.forEach((f) => f());
    });
  }

  private plainly(): State {
    return { tex: this.white, blend: 'over', boxes: null, ring: NONE, disc: NONE, tint: false, on: null, mask: 0, stamp: 0 };
  }

  private make(): WebGLTexture {
    const { gl } = this;
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return tex;
  }

  get pen(): Ctx {
    return this.hand.ctx;
  }

  begin(w: number, h: number): void {
    const { gl, canvas } = this;
    this.t0 = performance.now();
    this.w = w;
    this.h = h;
    const W = Math.round(w * this.fineness);
    const H = Math.round(h * this.fineness);
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }
    this.hand.size(w, h);
    this.hand.wipe();
    this.frame++;
    this.n = this.sent = this.laid = this.lineX = this.lineY = this.lineH = this.rampsUsed = this.stamps = 0;
    this.batches = [];
    this.inked = this.clear = false;
    this.zoom = 1;
    this.now = this.plainly();
    // The squares of what will not be used again serve for the next pictures.
    for (const [cv, p] of this.pieces) if (cv.width !== p.w && this.arrivals[0]?.cv !== cv) {
      this.free.push(...p.squares);
      this.pieces.delete(cv);
    }
    // A picture is given ahead of its use, and a large one by the spoonful.
    // Where images are few, each takes more: nothing in view must wait for long.
    const gap = this.t0 - this.t1;
    this.t1 = this.t0;
    let took = 0;
    for (let left = SPOON * Math.min(HURRY, Math.max(1, gap / 16)); left > 0; took++) {
      const px = this.takeIn();
      if (!px) break;
      left -= px;
    }
    if (took) doing(`pose ${took}`);
    else for (const cv of this.soon) {
      if (cv.width < 2 || !this.fits(cv) || this.give(cv, SPOON)) this.soon.delete(cv);
      break;
    }
    // One at a time too: many at once would be felt.
    for (const [cv, t] of this.known) if (cv.width !== t.w || this.frame - t.used > REST) {
      gl.deleteTexture(t.tex);
      this.known.delete(cv);
      break;
    }
    this.provide();
  }

  private square(): WebGLTexture {
    const { gl } = this;
    const tex = this.make();
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, HELD, HELD);
    return tex;
  }

  /** Finds room on the card before it is needed, a little per image: never at the moment a room comes into view. */
  private provide(): void {
    if (this.free.length < SPARE) for (let n = 0; n < 4; n++) this.free.push(this.square());
    else if (this.free.length > TOO_MANY) this.gl.deleteTexture(this.free.shift()!);
    // Not with the squares: one or the other.
    else for (let n = 0; n < SHEETS; n++) for (const set of this.sheets) if (!this.sized(set, n)) return void this.sheet(set, n);
  }

  private sized(set: Texture[], n: number): boolean {
    const { canvas } = this.pen;
    return set[n]?.w === canvas.width + 2 && set[n].h === canvas.height + 2;
  }
  /** A sheet for what the pen draws, of the size of the screen. */
  private sheet(set: Texture[], n: number): Texture {
    const { gl } = this;
    const { canvas } = this.pen;
    const s = (set[n] ??= { tex: this.make(), w: 0, h: 0, used: 0, rows: 0 });
    gl.bindTexture(gl.TEXTURE_2D, s.tex);
    if (!this.sized(set, n)) {
      doing('feuille');
      s.w = canvas.width + 2;
      s.h = canvas.height + 2;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, s.w, s.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    }
    return s;
  }

  /** What a worker has painted goes straight to the card, a few squares per image. `done`: once it has all of it.
   *  `wanted`: it is in view already, and goes before the others. */
  receive(by: string, from: Picture, wanted: boolean, done: (cv: HTMLCanvasElement) => void): void {
    const cv = document.createElement('canvas');
    cv.width = from.w;
    cv.height = from.h;
    blanks.add(cv);
    // Not before the one that has been begun.
    const at = wanted ? this.arrivals.findIndex((a) => !a.wanted && !this.pieces.has(a.cv)) : -1;
    this.arrivals.splice(at < 0 ? this.arrivals.length : at, 0, { by, cv, from, wanted, done });
  }
  /** Whether a picture of this size can live on the card alone. */
  holds(w: number, h: number): boolean {
    return this.works && w <= this.widest && h <= this.widest;
  }
  /** What is on its way for them will not be used. */
  refuse(by: string): void {
    for (const a of this.arrivals) if (a.by === by) {
      discard(a.from);
      // Put away with the next ones (see `begin`).
      a.cv.width = a.cv.height = 1;
    }
    this.arrivals = this.arrivals.filter((a) => a.by !== by);
  }
  /** `f` is called if the card is taken away: the pictures only it had are gone. */
  onLost(f: () => void): void {
    this.losses.add(f);
  }

  /** Takes one square, and says how many pixels it has. */
  private takeIn(): number {
    const a = this.arrivals[0];
    if (!a) return 0;
    const { gl } = this;
    const { cv, from } = a;
    let p = this.pieces.get(cv);
    if (!p) this.pieces.set(cv, (p = { w: from.w, h: from.h, squares: [] }));
    const bits = from.squares.shift()!;
    if (!this.free.length) doing('place');
    const tex = this.free.shift() ?? this.square();
    p.squares.push(tex);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, bits);
    const px = bits.width * bits.height;
    bits.close();
    if (!from.squares.length) {
      this.arrivals.shift();
      a.done(cv);
    }
    return px;
  }

  /** Lays a part of a picture that is in squares: each piece of it where `put` wants it. `f` and what `put` is given:
   *  pixels of the picture. */
  private laySquares(cv: HTMLCanvasElement, f: Box, state: Partial<State>, put: (part: Box, uv: Box) => void): void {
    const p = this.pieces.get(cv);
    if (!p) return;
    const n = across(p.w);
    const last = Math.ceil(p.h / SQUARE) - 1;
    for (let r = Math.max(0, Math.floor(f[1] / SQUARE)); r <= last && r * SQUARE < f[3]; r++) {
      for (let c = Math.max(0, Math.floor(f[0] / SQUARE)); c < n && c * SQUARE < f[2]; c++) {
        const tex = p.squares[r * n + c];
        if (!tex) continue;
        const [x, y, w, h] = squareAt(p.w, p.h, r * n + c);
        // What is asked for beyond the picture is its last pixel, as on any other.
        const part = [c ? Math.max(x, f[0]) : f[0], r ? Math.max(y, f[1]) : f[1], c < n - 1 ? Math.min(x + w, f[2]) : f[2], r < last ? Math.min(y + h, f[3]) : f[3]] as const;
        const u = (v: number, from: number, size: number): number => Math.max(0.5, Math.min(size + 1.5, v - from + 1)) / HELD;
        this.set({ ...state, tex });
        put(part, [u(part[0], x, w), u(part[1], y, h), u(part[2], x, w), u(part[3], y, h)]);
      }
    }
  }

  /** This picture will be laid before long. */
  expect(...pictures: HTMLCanvasElement[]): void {
    for (const cv of pictures) this.soon.add(cv);
  }

  private fits(cv: HTMLCanvasElement): boolean {
    return cv.width <= this.widest && cv.height <= this.widest;
  }

  /** Gives the card this picture, or some more of it. True once it has it all. */
  private give(cv: HTMLCanvasElement, most = Infinity): boolean {
    const { gl } = this;
    if (blanks.has(cv)) return true;
    let t = this.known.get(cv);
    if (!t) this.known.set(cv, (t = { tex: this.make(), w: 0, h: 0, used: 0, rows: 0 }));
    t.used = this.frame;
    const { width: w, height: h } = cv;
    const edition = editionOf(cv);
    if (t.w === w && t.h === h && t.rows === h) {
      if ((t.edition ?? 0) === edition) return true;
      t.rows = 0;
    }
    t.edition = edition;
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    if (t.w !== w || t.h !== h) {
      t.w = w;
      t.h = h;
      t.rows = 0;
      if (w * h <= most) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
        t.rows = h;
        return true;
      }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    }
    const rows = Math.min(h - t.rows, Math.max(1, Math.floor(most / w)));
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS, t.rows);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, t.rows, w, rows, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
    t.rows += rows;
    return t.rows === h;
  }

  private textureOf(cv: HTMLCanvasElement): WebGLTexture | null {
    this.give(cv);
    return this.known.get(cv)?.tex ?? null;
  }

  private smaller(cv: HTMLCanvasElement): void {
    const { gl } = this;
    const t = this.known.get(cv)!;
    if (t.small === (t.edition ?? 0)) return;
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.generateMipmap(gl.TEXTURE_2D);
    if (t.small === undefined) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    t.small = t.edition ?? 0;
  }

  // ── By hand ──

  /** The pen is about to be used: what it draws will be laid before the next picture. */
  ink(): Ctx {
    this.inked = true;
    this.hand.level();
    return this.pen;
  }

  /** Lays what the pen has drawn, and wipes the sheet. The pen keeps its place, its clip and its colours. */
  lay(): void {
    if (!this.inked) return;
    this.inked = false;
    const patches = this.hand.take();
    if (!patches.length) return;
    const { gl } = this;
    const cv = this.pen.canvas;
    // The pen was already held inside the boxes, the ring and the shape.
    const { boxes, ring, mask } = this.now;
    const { zoom } = this;
    this.zoom = 1;
    // The patches of an image stand side by side on one sheet, or on a few: a sheet for each time the pen is laid would
    // take hundreds of megabytes on a large screen. Between them, a pixel of what lies next to each: with fewer pixels on
    // the screen than the pen has, its edge takes some of it.
    const [W, H] = [cv.width + 2, cv.height + 2];
    for (const p of patches) {
      const [x0, y0, x1, y1] = [Math.max(0, p[0] - 1), Math.max(0, p[1] - 1), Math.min(cv.width, p[2] + 1), Math.min(cv.height, p[3] + 1)];
      const [w, h] = [x1 - x0, y1 - y0];
      if (this.lineX + w > W) {
        this.lineX = 0;
        this.lineY += this.lineH;
        this.lineH = 0;
      }
      if (this.lineY + h > H) {
        this.laid++;
        this.lineX = this.lineY = this.lineH = 0;
      }
      const sheet = this.sheet(this.sheets[this.frame % 3], this.laid);
      const [X, Y] = [this.lineX, this.lineY];
      gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, x0);
      gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y0);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, X, Y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, cv);
      this.lineX += w;
      this.lineH = Math.max(this.lineH, h);
      const [dx, dy] = [X - x0, Y - y0];
      this.set({ tex: sheet.tex, blend: 'over', boxes: null, ring: NONE, disc: NONE, tint: false, mask: 0 });
      this.quad(p, [(p[0] + dx) / W, (p[1] + dy) / H, (p[2] + dx) / W, (p[3] + dy) / H], [1, 1, 1, 1]);
    }
    gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0);
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
    this.zoom = zoom;
    this.set({ boxes, ring, mask });
    this.hand.wipe(patches);
  }

  // ── Where ──

  /** Only inside these boxes (pixels: left, top, right, bottom), or anywhere. */
  within(boxes: readonly Box[] | null): void {
    this.set({ boxes });
  }

  /** Only inside this circle; a radius of 0: anywhere. */
  circle(x: number, y: number, r: number): void {
    this.set({ ring: r ? [x, y, r] : NONE });
  }

  /** Cuts a shape, for `inside`. It covers the ones cut before it. */
  cutOut(fans: readonly Fan[]): number {
    this.lay();
    const { boxes, ring, mask } = this.now;
    const stamp = ++this.stamps;
    this.set({ tex: this.white, blend: 'over', boxes: null, ring: NONE, disc: NONE, tint: false, mask: 0, stamp });
    for (const f of fans) this.fan(f, [1, 1, 1, 1]);
    this.set({ boxes, ring, mask, stamp: 0 });
    return stamp;
  }

  /** Only inside this shape; its opposite: only outside it; 0: anywhere. */
  inside(cut: number): void {
    this.lay();
    this.set({ mask: cut });
  }

  /** From now on, on this light, of so many pixels, put out first; null: on the picture again. */
  onto(name: string | null, w = 0, h = 0): void {
    this.lay();
    if (name === null) {
      this.set({ on: null });
      return;
    }
    const { gl } = this;
    let l = this.lights.get(name);
    if (!l) this.lights.set(name, (l = { tex: this.make(), w: 0, h: 0, used: 0, rows: 0, frame: gl.createFramebuffer()! }));
    if (l.w !== w || l.h !== h) {
      gl.bindTexture(gl.TEXTURE_2D, l.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, l.frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, l.tex, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      l.w = w;
      l.h = h;
    }
    this.set({ on: l });
    this.flush();
    this.clear = true;
  }

  // ── What ──

  /** Lays a picture, or a part of it. `tint`: only its shape, in this colour. */
  image(cv: HTMLCanvasElement, to: Box, o: { from?: Box; alpha?: number; blend?: Blend; tint?: Triple } = {}): void {
    if (cv.width < 2 && cv.height < 2) return;
    if (!this.fits(cv)) return this.byHand(cv, to, o);
    this.lay();
    const f = o.from ?? [0, 0, cv.width, cv.height];
    const a = o.alpha ?? 1;
    const c = o.tint ?? [1, 1, 1];
    const colour = [c[0] * a, c[1] * a, c[2] * a, a] as const;
    const state = { blend: o.blend ?? 'over', disc: NONE, tint: !!o.tint } as const;
    if (blanks.has(cv)) {
      const kx = (to[2] - to[0]) / (f[2] - f[0]);
      const ky = (to[3] - to[1]) / (f[3] - f[1]);
      const X = (x: number): number => (x === f[2] ? to[2] : to[0] + (x - f[0]) * kx);
      const Y = (y: number): number => (y === f[3] ? to[3] : to[1] + (y - f[1]) * ky);
      this.laySquares(cv, f, state, (p, uv) => {
        const box = [X(p[0]), Y(p[1]), X(p[2]), Y(p[3])] as const;
        const seen = this.now.on || (box[2] * this.zoom > 0 && box[3] * this.zoom > 0 && box[0] * this.zoom < this.w && box[1] * this.zoom < this.h);
        if (seen) this.quad(box, uv, colour);
      });
      return;
    }
    const tex = this.textureOf(cv);
    if (!tex) return;
    this.set({ ...state, tex });
    this.quad(to, [f[0] / cv.width, f[1] / cv.height, f[2] / cv.width, f[3] / cv.height], colour);
  }

  /** Larger than the card can hold: the pen copies the part in view. */
  private byHand(cv: HTMLCanvasElement, to: Box, o: { from?: Box; alpha?: number }): void {
    const c = this.ink();
    const f = o.from ?? [0, 0, cv.width, cv.height];
    c.save();
    c.setTransform(this.zoom, 0, 0, this.zoom, 0, 0);
    c.globalAlpha = o.alpha ?? 1;
    c.drawImage(cv, f[0], f[1], f[2] - f[0], f[3] - f[1], to[0], to[1], to[2] - to[0], to[3] - to[1]);
    c.restore();
  }

  /** Lays a whole picture on four corners: top left, top right, bottom right, bottom left. */
  slant(cv: HTMLCanvasElement, corners: Four, alpha = 1, from: readonly number[] | null = null): void {
    if (!this.fits(cv)) return;
    this.lay();
    if (blanks.has(cv)) {
      const a: Rgba = [alpha, alpha, alpha, alpha];
      const [fx, fy, fw, fh] = from ?? [0, 0, cv.width, cv.height];
      const at = (x: number, y: number): Point => {
        const [u, v] = [(x - fx) / fw, (y - fy) / fh];
        const [p, q, r, s] = corners;
        const k = [(1 - u) * (1 - v), u * (1 - v), u * v, (1 - u) * v];
        return [p[0] * k[0] + q[0] * k[1] + r[0] * k[2] + s[0] * k[3], p[1] * k[0] + q[1] * k[1] + r[1] * k[2] + s[1] * k[3]];
      };
      this.laySquares(cv, [fx, fy, fx + fw, fy + fh], { blend: 'over', disc: NONE, tint: false }, ([x0, y0, x1, y1], [u0, v0, u1, v1]) =>
        this.corners([at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1)], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], [a, a, a, a]));
      return;
    }
    const tex = this.textureOf(cv);
    if (!tex) return;
    // Much smaller than it was painted, it would sparkle: the card makes smaller copies of it, once.
    if (Math.hypot(corners[1][0] - corners[0][0], corners[1][1] - corners[0][1]) < (from?.[2] ?? cv.width) * 0.6) this.smaller(cv);
    this.set({ tex, blend: 'over', disc: NONE, tint: false });
    const one: Rgba = [alpha, alpha, alpha, alpha];
    const [x, y, w, h] = from ?? [0, 0, cv.width, cv.height];
    const [u0, v0, u1, v1] = [x / cv.width, y / cv.height, (x + w) / cv.width, (y + h) / cv.height];
    this.corners(corners, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], [one, one, one, one]);
  }

  /** Lays a light made here. */
  light(name: string, to: Box, blend: Blend): void {
    const l = this.lights.get(name);
    if (!l) return;
    this.lay();
    this.set({ tex: l.tex, blend, disc: NONE, tint: false });
    this.quad(to, [0, 0, 1, 1], [1, 1, 1, 1]);
  }

  /** A plain box. Colour from 0 to 1, not multiplied. `soft`: its edges may fall between two pixels. */
  plain(to: Box, r: number, g: number, b: number, a = 1, blend: Blend = 'over', soft = false): void {
    this.lay();
    this.set({ tex: this.white, blend, disc: NONE, tint: false });
    const c: Rgba = [r * a, g * a, b * a, a];
    if (!soft) return this.quad(to, [0, 0, 1, 1], c);
    const w = to[2] - to[0];
    const h = to[3] - to[1];
    this.quad([to[0] - 0.5, to[1] - 0.5, to[2] + 0.5, to[3] + 0.5], [-0.5, -0.5, w + 0.5, h + 0.5], c, [w, h]);
  }

  /** A plain shape around its middle. Colour from 0 to 1. */
  plainFan(f: Fan, r: number, g: number, b: number, a = 1): void {
    this.lay();
    this.set({ tex: this.white, blend: 'over', disc: NONE, tint: false });
    this.fan(f, [r * a, g * a, b * a, a]);
  }

  private fan({ x, y, around: a }: Fan, c: Rgba): void {
    const n = a.length;
    const mid: Point = [0.5, 0.5];
    // Two sides at a time: that is a four-sided shape with the middle.
    for (let i = 0; i < n; i += 4) {
      const at = (k: number): Point => [a[k % n], a[(k + 1) % n]];
      this.corners([[x, y], at(i), at(i + 2), i + 2 < n ? at(i + 4) : at(i + 2)], [mid, mid, mid, mid], [c, c, c, c]);
    }
  }

  /** A plain four-sided shape, each corner of its own colour (r, g, b, a: not multiplied). */
  shape(corners: Four, colours: readonly [Rgba, Rgba, Rgba, Rgba]): void {
    this.lay();
    this.set({ tex: this.white, blend: 'over', disc: NONE, tint: false });
    const m = (c: Rgba): Rgba => [c[0] * c[3], c[1] * c[3], c[2] * c[3], c[3]];
    const mid: Point = [0.5, 0.5];
    this.corners(corners, [mid, mid, mid, mid], [m(colours[0]), m(colours[1]), m(colours[2]), m(colours[3])]);
  }

  /** The colours between these stops, as a line of the picture of ramps: its height there. */
  private ramp(stops: ReadonlyArray<readonly [number, Rgba]>): number {
    const row = Math.min(RAMPS - 1, this.rampsUsed++);
    const d = this.rampBits;
    let s = 0;
    for (let i = 0; i < RAMP; i++) {
      const u = (i + 0.5) / RAMP;
      while (s < stops.length - 2 && u > stops[s + 1][0]) s++;
      const [p0, a] = stops[s];
      const [p1, b] = stops[Math.min(s + 1, stops.length - 1)];
      const v = p1 > p0 ? Math.max(0, Math.min(1, (u - p0) / (p1 - p0))) : 1;
      const o = (row * RAMP + i) * 4;
      for (let k = 0; k < 4; k++) d[o + k] = (a[k] + (b[k] - a[k]) * v) * 255 + 0.5;
    }
    return (row + 0.5) / RAMPS;
  }

  /** Colours that change from `a` to `b`, over a whole box. */
  fade(to: Box, a: Point, b: Point, stops: ReadonlyArray<readonly [number, Rgba]>, blend: Blend = 'over'): void {
    this.lay();
    const v = this.ramp(stops);
    this.set({ tex: this.ramps, blend, disc: NONE, tint: false });
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const along = (x: number, y: number): Point => [((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), v];
    const one: Rgba = [1, 1, 1, 1];
    const [x0, y0, x1, y1] = to;
    this.corners([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], [along(x0, y0), along(x1, y0), along(x1, y1), along(x0, y1)], [one, one, one, one]);
  }

  /** Colours that change from the middle of a disc to its edge. */
  glow(x: number, y: number, r: number, stops: ReadonlyArray<readonly [number, Rgba]>, blend: Blend = 'over'): void {
    this.lay();
    const v = this.ramp(stops);
    this.set({ tex: this.ramps, blend, disc: [x, y, r], tint: false });
    this.quad([x - r, y - r, x + r, y + r], [0, v, 1, v], [1, 1, 1, 1]);
  }

  // ── The card ──

  private set(to: Partial<State>): void {
    const { now } = this;
    for (const k in to) {
      if (now[k as keyof State] === to[k as keyof State]) continue;
      this.flush();
      this.now = { ...now, ...to };
      return;
    }
  }

  private grow(): void {
    if ((this.n + 6) * SIZE <= this.data.length) return;
    const more = new Float32Array(this.data.length * 2);
    more.set(this.data);
    this.data = more;
  }

  private quad([x0, y0, x1, y1]: Box, [u0, v0, u1, v1]: Box, c: Rgba, e: Point = [0, 0]): void {
    this.corners([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], [c, c, c, c], e);
  }

  private corners(p: readonly Point[], u: readonly Point[], c: readonly Rgba[], e: Point = [0, 0]): void {
    this.grow();
    const d = this.data;
    const z = this.zoom;
    let i = this.n * SIZE;
    for (const k of [0, 1, 2, 0, 2, 3]) {
      d[i] = p[k][0] * z;
      d[i + 1] = p[k][1] * z;
      d[i + 2] = u[k][0];
      d[i + 3] = u[k][1];
      d[i + 4] = c[k][0];
      d[i + 5] = c[k][1];
      d[i + 6] = c[k][2];
      d[i + 7] = c[k][3];
      d[i + 8] = e[0];
      d[i + 9] = e[1];
      i += SIZE;
    }
    this.n += 6;
  }

  private flush(): void {
    if (this.n === this.sent && !this.clear) return;
    this.batches.push({ ...this.now, from: this.sent, to: this.n, clear: this.clear });
    this.sent = this.n;
    this.clear = false;
  }

  end(): void {
    this.lay();
    this.flush();
    const { gl, at } = this;
    const [W, H, fine] = [this.canvas.width, this.canvas.height, this.fineness];
    if (this.rampsUsed) {
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.bindTexture(gl.TEXTURE_2D, this.ramps);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, RAMP, Math.min(RAMPS, this.rampsUsed), gl.RGBA, gl.UNSIGNED_BYTE, this.rampBits);
    }
    gl.bufferData(gl.ARRAY_BUFFER, this.data.subarray(0, this.n * SIZE), gl.STREAM_DRAW);
    gl.disable(gl.SCISSOR_TEST);
    let cut = false;
    let held = 0;
    if (this.stamps) {
      gl.clearStencil(0);
      gl.clear(gl.STENCIL_BUFFER_BIT);
      gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
    }
    let last: Batch | null = null;
    for (const b of this.batches) {
      if (!last || b.on !== last.on) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, b.on?.frame ?? null);
        gl.viewport(0, 0, b.on?.w ?? W, b.on?.h ?? H);
        // The card counts from the bottom; a light is a picture like the others, that starts by its top.
        gl.uniform3f(at.size, b.on?.w ?? this.w, b.on?.h ?? this.h, b.on ? 1 : -1);
      }
      const hold = b.stamp ? Infinity : b.on ? 0 : b.mask;
      if (hold !== held || b.stamp) {
        if (!hold) gl.disable(gl.STENCIL_TEST);
        else {
          if (!held) gl.enable(gl.STENCIL_TEST);
          gl.stencilFunc(b.stamp ? gl.ALWAYS : hold > 0 ? gl.EQUAL : gl.NOTEQUAL, b.stamp || Math.abs(hold), 255);
          gl.stencilMask(b.stamp ? 255 : 0);
        }
        const seen = !b.stamp;
        gl.colorMask(seen, seen, seen, seen);
        held = hold;
      }
      if (b.clear) {
        if (cut) gl.disable(gl.SCISSOR_TEST);
        cut = false;
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
      }
      if (b.ring !== last?.ring) gl.uniform3f(at.ring, ...b.ring);
      if (b.disc !== last?.disc) gl.uniform3f(at.disc, ...b.disc);
      if (b.tint !== last?.tint) gl.uniform1f(at.tint, b.tint ? 1 : 0);
      if (b.blend !== last?.blend) {
        gl.blendEquation(b.blend === 'most' ? gl.MAX : gl.FUNC_ADD);
        if (b.blend === 'multiply') gl.blendFunc(gl.DST_COLOR, gl.ZERO);
        else if (b.blend === 'cut') gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
        else if (b.blend === 'keep') gl.blendFunc(gl.ZERO, gl.SRC_ALPHA);
        else gl.blendFunc(gl.ONE, b.blend === 'over' ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE);
      }
      last = b;
      if (b.to === b.from) continue;
      gl.bindTexture(gl.TEXTURE_2D, b.tex);
      if (!!b.boxes !== cut) {
        cut = !cut;
        if (cut) gl.enable(gl.SCISSOR_TEST);
        else gl.disable(gl.SCISSOR_TEST);
      }
      if (!b.boxes) gl.drawArrays(gl.TRIANGLES, b.from, b.to - b.from);
      else for (const [x0, y0, x1, y1] of b.boxes) {
        // A light has its own size, and is never laid within boxes smaller than itself but at the full one.
        const k = b.on ? 1 : fine;
        const l = Math.max(0, Math.round(x0 * k));
        const t = Math.max(0, Math.round(y0 * k));
        const w = Math.min(W, Math.round(x1 * k)) - l;
        const h = Math.min(H, Math.round(y1 * k)) - t;
        if (w <= 0 || h <= 0) continue;
        gl.scissor(l, H - t - h, w, h);
        gl.drawArrays(gl.TRIANGLES, b.from, b.to - b.from);
      }
    }
    if (held) gl.disable(gl.STENCIL_TEST);
    gl.stencilMask(255);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.batches = [];
    this.costs[this.frame % TRACE] = performance.now() - this.t0;
  }

  /** What the last images cost the processor, begin to end (ms). */
  private readonly costs = new Float32Array(TRACE);
  /** The usual cost of an image to the processor (ms): past a few, fewer pixels on the screen would not help. */
  get cost(): number {
    return this.costs.slice().sort()[TRACE >> 1];
  }
}
