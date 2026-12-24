// What a painter and a carpenter can make for a stage: curtains, hedges, houses, trees, doors, a sea. Drawn with the
// same hand as the people (../brush), so that the set and whoever stands in it come out of one workshop.

import { Brush, curve, type Mat, type Pts, type ShapeOpts } from '../brush';
import { rng, type Ctx } from './bake';
import { mix, rgba, type Gel } from './gels';

const TAU = Math.PI * 2;

/** One picture being painted. (0, 0) is the middle of the room; `floor` and `top` are where it is seen to start and end. */
export class Shop {
  readonly b: Brush;
  readonly rnd: () => number;
  constructor(
    readonly g: Ctx,
    readonly gel: Gel,
    readonly W: number,
    readonly H: number,
    readonly floor: number,
    readonly top: number,
    /** How much of the air of the stage lies in front of it: 0 none, 1 all. */
    readonly air: number,
    seed: number,
    lw = 1.5
  ) {
    this.b = new Brush(g, 'theatre', undefined, lw);
    this.rnd = rng(seed);
  }
  /** A colour seen through the air of the stage. */
  col(c: string, more = 0): string {
    return mix(c, this.gel.shade, Math.min(0.95, this.air + more));
  }
  mat(c: string, more = 0): Mat {
    return [this.col(c, more), 'W', 'p'];
  }
  ink(a = 0.8): string {
    return rgba(mix('#170f1a', this.gel.shade, this.air * 0.8), a);
  }
  /** The shadow a cut-out drops on what is behind it. */
  drop(pts: Pts, dx = 22, dy = 26, a = 0.42): void {
    const { g } = this;
    g.save();
    g.translate(dx, dy);
    g.fillStyle = rgba(this.gel.shade, a);
    g.beginPath();
    for (let i = 0; i < pts.length; i += 2) i ? g.lineTo(pts[i], pts[i + 1]) : g.moveTo(pts[i], pts[i + 1]);
    g.fill();
    g.restore();
  }
  /** A board cut along straight lines, that throws a shadow. */
  board(c: string, pts: Pts, o: ShapeOpts & { flat?: boolean; more?: number; far?: number } = {}): Path2D {
    if (!o.flat) this.drop(pts, (o.far ?? 1) * 22, (o.far ?? 1) * 24);
    return this.b.solid(this.mat(c, o.more), pts, { shade: 7, rim: 3, ...o });
  }
  /** The same, cut in a curve. */
  shape(c: string, pts: Pts, o: ShapeOpts & { flat?: boolean; more?: number; far?: number } = {}): Path2D {
    return this.board(c, curve(pts), o);
  }
  rect(c: string, x: number, y: number, w: number, h: number, o: ShapeOpts & { flat?: boolean; more?: number; far?: number } = {}): Path2D {
    // Sawn by hand: no edge is quite straight, no corner quite square.
    const j = () => (this.rnd() - 0.5) * Math.min(5, 1 + Math.min(w, h) * 0.02);
    return this.board(c, [x + j(), y + j(), x + w / 2, y + j() * 0.6, x + w + j(), y + j(), x + w + j() * 0.6, y + h / 2, x + w + j(), y + h, x + j(), y + h, x + j() * 0.6, y + h / 2], o);
  }
  pen(pts: Pts, w = 3, a = 0.7, c?: string): void {
    this.b.stroke(pts, w, c ? rgba(this.col(c), a) : this.ink(a), 0.35);
  }
  glow(x: number, y: number, r: number, c = '255,206,128', a = 0.6): void {
    const { g } = this;
    const f = g.createRadialGradient(x, y, 0, x, y, r);
    f.addColorStop(0, `rgba(${c},${a})`);
    f.addColorStop(0.35, `rgba(${c},${a * 0.32})`);
    f.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = f;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  /** Something hung from the flies. */
  wire(x: number, y: number, w = 2): void {
    const { g } = this;
    g.strokeStyle = rgba(this.gel.shade, 0.75);
    g.lineWidth = w + 1.6;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x, -this.H / 2);
    g.stroke();
    g.strokeStyle = rgba(this.col('#d8c7a0'), 0.8);
    g.lineWidth = w;
    g.stroke();
  }
  /** The painted cloth at the very back: two washes, and the marks of a wide brush. */
  cloth(up: string, down: string, gx = 0, gy = 0, r = 700, light = 0.8): void {
    const { g, W, H, rnd } = this;
    const f = g.createLinearGradient(0, -H / 2, 0, H / 2);
    f.addColorStop(0, up);
    f.addColorStop(0.75, down);
    f.addColorStop(1, mix(down, this.gel.shade, 0.3));
    g.fillStyle = f;
    g.fillRect(-W / 2, -H / 2, W, H);
    const q = g.createRadialGradient(gx, gy, 0, gx, gy, r);
    q.addColorStop(0, rgba(this.gel.skyGlow, light));
    q.addColorStop(0.4, rgba(this.gel.skyGlow, light * 0.36));
    q.addColorStop(1, rgba(this.gel.skyGlow, 0));
    g.fillStyle = q;
    g.fillRect(-W / 2, -H / 2, W, H);
    for (let i = 0; i < (W * H) / 9000; i++) {
      const w = 90 + rnd() * 260;
      const h = 5 + rnd() * 18;
      const x = -W / 2 + rnd() * W;
      const y = -H / 2 + rnd() * H;
      g.fillStyle = rnd() < 0.5 ? `rgba(255,246,226,${(0.015 + rnd() * 0.035).toFixed(3)})` : rgba(this.gel.shade, 0.03 + rnd() * 0.07);
      g.beginPath();
      g.ellipse(x, y, w, h, (rnd() - 0.5) * 0.14, 0, 7);
      g.fill();
    }
  }

  /* ------------------------------------------------------------------ cloth */

  /** A length of velvet, gathered: `lean` pulls its foot to one side, as when it is tied back. */
  drape(c: string, x: number, y: number, w: number, h: number, lean = 0, o: { fringe?: string; tie?: number; more?: number } = {}): void {
    const { g } = this;
    const n = Math.max(3, Math.round(w / 46));
    const tie = o.tie ?? 0;
    const at = (u: number, v: number): [number, number] => {
      // A tie at two thirds gathers the folds.
      const k = tie ? 1 - 0.62 * Math.exp(-((v - tie) ** 2) / 0.016) * 1 : 1;
      const side = lean > 0 ? 1 : lean < 0 ? 0 : 0.5;
      const spread = v > tie && tie ? 0.72 : 1;
      return [x + side * w + (u - side) * w * k * spread + lean * v * v * 0.2, y + h * v];
    };
    const out: number[] = [];
    for (let i = 0; i <= 12; i++) out.push(...at(0, i / 12));
    for (let i = 0; i <= n; i++) {
      const p = at(i / n, 1);
      out.push(p[0], p[1] + (i % 2 ? 9 : -4));
    }
    for (let i = 12; i >= 0; i--) out.push(...at(1, i / 12));
    this.drop(out, 26, 20, 0.5);
    this.b.solid(this.mat(c, o.more), out, { shade: 0, rim: 0 });
    g.save();
    g.beginPath();
    for (let i = 0; i < out.length; i += 2) i ? g.lineTo(out[i], out[i + 1]) : g.moveTo(out[i], out[i + 1]);
    g.clip();
    for (let i = 0; i < n; i++) {
      const strip = (a: number, z: number, col: string): void => {
        g.fillStyle = col;
        g.beginPath();
        for (let k = 0; k <= 12; k++) g.lineTo(...at(a, k / 12));
        for (let k = 12; k >= 0; k--) g.lineTo(...at(z, k / 12));
        g.fill();
      };
      strip((i + 0.02) / n, (i + 0.4) / n, rgba(mix(this.col(c), this.gel.shade, 0.72), 0.62));
      strip((i + 0.02) / n, (i + 0.18) / n, rgba(this.gel.shade, 0.42));
      strip((i + 0.58) / n, (i + 0.8) / n, rgba(mix(this.col(c), '#ffe2c0', 0.42), 0.55));
    }
    g.restore();
    if (o.fringe) {
      for (let i = 0; i < w / 9; i++) {
        const p = at(i / (w / 9), 1);
        this.pen([p[0], p[1] - 14, p[0] + 1, p[1] + 14], 5, 0.9, o.fringe);
      }
      const l = at(0, 0.965);
      const m = at(0.5, 0.975);
      const r = at(1, 0.965);
      this.pen([...l, ...m, ...r], 9, 0.95, o.fringe);
    }
    if (tie) {
      const l = at(0, tie);
      const r = at(1, tie);
      this.b.limb(this.mat('#d9a441', o.more), [l[0] - 6, l[1] - 8, 13, (l[0] + r[0]) / 2, l[1] + 9, 16, r[0] + 6, r[1] - 8, 13], { shade: 4, rim: 2 });
      const s = lean > 0 ? r : l;
      this.b.stroke([s[0], s[1], s[0] + 6, s[1] + 34, s[0], s[1] + 62], 7, this.col('#d9a441', o.more));
      this.b.blob(this.mat('#d9a441', o.more), [s[0] - 9, s[1] + 58, s[0] + 9, s[1] + 58, s[0] + 14, s[1] + 104, s[0] - 14, s[1] + 104], { shade: 4 });
    }
  }
  /** Swags along the top, with a fringe. */
  pelmet(c: string, x: number, y: number, w: number, n: number, deep: number, fringe = '#d9a441'): void {
    const s = w / n;
    for (let i = 0; i < n; i++) {
      const x0 = x + i * s;
      const p = [x0 - 6, y - 30, x0 - 6, y - 30, x0 + s + 6, y - 30, x0 + s + 6, y - 30, x0 + s * 0.94, y + deep * 0.3, x0 + s * 0.5, y + deep, x0 + s * 0.06, y + deep * 0.3];
      this.shape(c, p, { shade: 14 });
      for (let k = 1; k < 5; k++) this.pen([x0 + s * 0.04, y - 26 + k * 3, x0 + s * 0.5, y - 26 + (deep * k) / 5, x0 + s * 0.96, y - 26 + k * 3], 5, 0.4);
      this.pen([x0 + s * 0.05, y + deep * 0.28, x0 + s * 0.28, y + deep * 0.84, x0 + s * 0.5, y + deep * 0.99, x0 + s * 0.72, y + deep * 0.84, x0 + s * 0.95, y + deep * 0.28], 10, 0.95, fringe);
    }
    for (let i = 0; i <= n; i++) {
      const x0 = x + i * s;
      this.shape(c, [x0 - 20, y - 30, x0 + 20, y - 30, x0 + 26, y + deep * 0.8, x0 + 8, y + deep * 1.14, x0 - 22, y + deep * 0.86], { shade: 9, more: 0.06 });
      this.pen([x0 - 4, y - 20, x0 - 2, y + deep * 0.9], 5, 0.4);
      this.pen([x0 - 22, y + deep * 0.84, x0 + 8, y + deep * 1.12, x0 + 26, y + deep * 0.78], 9, 0.95, fringe);
    }
  }

  /* --------------------------------------------------------------- the sky */

  moon(x: number, y: number, r: number, c = '#f6e6b8'): void {
    this.glow(x, y, r * 3, '255,232,178', 0.42);
    this.wire(x - r * 0.4, y - r * 0.8);
    this.wire(x + r * 0.4, y - r * 0.8);
    const p: number[] = [];
    for (let i = 0; i < 40; i++) p.push(x + Math.cos((i / 40) * TAU) * r * (1 + Math.sin(i * 2.3) * 0.008), y + Math.sin((i / 40) * TAU) * r);
    const disc = this.board(c, p, { shade: r * 0.16, rim: 4 });
    // A face, half asleep: this moon has heard the play a hundred times.
    this.b.inside(disc, () => {
      for (const [a, b, q] of [[-0.5, -0.44, 0.2], [0.46, 0.42, 0.24], [0.1, -0.66, 0.12]]) this.b.dot(rgba(this.col('#c9a86a'), 0.5), x + a * r, y + b * r, q * r, q * r * 0.8);
      this.pen([x - r * 0.42, y - r * 0.08, x - r * 0.24, y + r * 0.02, x - r * 0.06, y - r * 0.08], 5, 0.7);
      this.pen([x + r * 0.18, y - r * 0.1, x + r * 0.36, y, x + r * 0.52, y - r * 0.1], 5, 0.7);
      this.pen([x + r * 0.08, y - r * 0.02, x + r * 0.18, y + r * 0.2, x + r * 0.04, y + r * 0.22], 4, 0.6);
      this.pen([x - r * 0.18, y + r * 0.42, x + r * 0.08, y + r * 0.5, x + r * 0.34, y + r * 0.38], 5, 0.7);
      this.b.dot('rgba(214,110,70,0.3)', x - r * 0.42, y + r * 0.22, r * 0.16);
      this.b.dot('rgba(214,110,70,0.3)', x + r * 0.56, y + r * 0.2, r * 0.15);
    });
  }
  cloud(x: number, y: number, s: number, c = '#cfd6dc'): void {
    this.wire(x - 50 * s, y - 20 * s);
    this.wire(x + 60 * s, y - 24 * s);
    this.shape(c, [-120, 26, -132, 2, -108, -18, -82, -16, -66, -46, -28, -54, -4, -34, 20, -58, 62, -52, 78, -24, 112, -22, 130, 4, 114, 26, 114, 26, -120, 26].map((v, i) => (i % 2 ? y + v * s : x + v * s)), { shade: 12 * s, rim: 4 });
    for (const q of [[-88, 8, -70, -8, -48, 2], [-20, -4, 4, -20, 26, -4], [58, 4, 78, -6, 98, 6]]) this.pen(q.map((v, i) => (i % 2 ? y + v * s : x + v * s)), 4, 0.4);
  }
  star(x: number, y: number, r: number, c = '#f0c95a'): void {
    this.wire(x, y - r * 0.8, 1.6);
    const p: number[] = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i / 10) * TAU + 0.08;
      const q = i % 2 ? r * 0.46 : r;
      p.push(x + Math.cos(a) * q, y + Math.sin(a) * q);
    }
    this.board(c, p, { shade: r * 0.14, rim: 2, far: 0.7 });
  }

  /* ----------------------------------------------------------- the garden */

  /** A clipped tree on its trunk: balls, a spiral, or a tall flame. `y` is the ground. */
  topiary(x: number, y: number, s: number, kind: 0 | 1 | 2 | 3, c = '#4f8a5c'): void {
    const leaves = (cx: number, cy: number, r: number, ry = r): void => {
      for (let i = 0; i < 16; i++) {
        const a = this.rnd() * TAU;
        const d = Math.sqrt(this.rnd()) * 0.82;
        const px = cx + Math.cos(a) * d * r;
        const py = cy + Math.sin(a) * d * ry;
        const q = (7 + this.rnd() * 5) * s;
        this.pen([px - q, py + q * 0.3, px, py - q * 0.5, px + q, py + q * 0.3], 3.4 * s, 0.34, i % 3 ? undefined : '#d6e6a4');
      }
    };
    const ball = (cx: number, cy: number, r: number, ry = r): void => {
      const p: number[] = [];
      const n = Math.max(12, Math.round(r / 5));
      for (let i = 0; i < n * 2; i++) {
        const a = (i / (n * 2)) * TAU;
        const q = i % 2 ? 1.05 : 0.97;
        p.push(cx + Math.cos(a) * r * q, cy + Math.sin(a) * ry * q);
      }
      this.shape(c, p, { shade: r * 0.2, rim: 4 });
      leaves(cx, cy, r, ry);
    };
    if (kind !== 3) {
      this.b.limb(this.mat('#8a5a3a'), [x, y, 15 * s, x + 3 * s, y - 40 * s, 11 * s, x, y - (kind === 2 ? 74 : 130) * s, 10 * s], { shade: 4 });
    }
    if (kind === 0) {
      ball(x, y - 116 * s, 62 * s);
      ball(x + 2 * s, y - 218 * s, 46 * s);
      ball(x, y - 294 * s, 29 * s);
    } else if (kind === 1) {
      const p: number[] = [];
      for (let i = 0; i <= 7; i++) p.push(x + (62 - i * 7.6) * s, y - (56 + i * 42) * s, x + (40 - i * 5) * s, y - (78 + i * 42) * s);
      p.push(x, y - 402 * s);
      for (let i = 7; i >= 0; i--) p.push(x - (40 - i * 5) * s, y - (78 + i * 42) * s, x - (62 - i * 7.6) * s, y - (56 + i * 42) * s);
      this.shape(c, p, { shade: 12 * s, rim: 4 });
      for (let i = 0; i < 7; i++) this.pen([x - (56 - i * 7) * s, y - (64 + i * 42) * s, x, y - (44 + i * 44) * s, x + (56 - i * 7) * s, y - (82 + i * 42) * s], 7 * s, 0.4);
    } else if (kind === 2) {
      // A swan, or what the gardener calls a swan.
      this.shape(c, [-92, -70, -70, -122, -20, -128, 20, -112, 46, -150, 40, -206, 54, -244, 88, -250, 106, -226, 132, -214, 104, -206, 84, -210, 80, -178, 92, -126, 84, -82, 40, -52, -48, -52].map((v, i) => (i % 2 ? y + v * s : x + v * s)), { shade: 13 * s, rim: 4 });
      leaves(x - 16 * s, y - 86 * s, 62 * s, 30 * s);
      this.pen([x - 62 * s, y - 98 * s, x - 20 * s, y - 84 * s, x + 30 * s, y - 92 * s], 6 * s, 0.45);
      this.b.dot(this.ink(0.9), x + 78 * s, y - 230 * s, 5 * s);
    } else {
      this.shape(c, [-34, 4, -48, -90, -40, -230, -18, -350, 0, -420, 0, -420, 18, -350, 40, -230, 48, -90, 34, 4].map((v, i) => (i % 2 ? y + v * s : x + v * s)), { shade: 13 * s, rim: 4 });
      for (let i = 0; i < 12; i++) this.pen([x - 26 * s + this.rnd() * 40 * s, y - (40 + i * 28) * s, x - 14 * s + this.rnd() * 30 * s, y - (74 + i * 28) * s], 4 * s, 0.4);
    }
  }
  hedge(x: number, y: number, w: number, h: number, c = '#5b9464'): void {
    const p: number[] = [];
    const n = Math.round(w / 22);
    for (let i = 0; i <= n; i++) p.push(x + (i * w) / n, y - h + (i % 2 ? 6 : -5));
    p.push(x + w, y + 30, x, y + 30);
    this.board(c, p, { shade: 10, rim: 5 });
    for (let i = 0; i < (w * h) / 900; i++) {
      const px = x + 12 + this.rnd() * (w - 24);
      const py = y - h + 16 + this.rnd() * (h - 20);
      const q = 7 + this.rnd() * 6;
      this.pen([px - q, py + q * 0.3, px, py - q * 0.5, px + q, py + q * 0.3], 3.6, 0.32, this.rnd() < 0.3 ? '#dcecb0' : undefined);
    }
  }
  fountain(x: number, y: number, s: number): void {
    const p = (l: number[]): number[] => l.map((v, i) => (i % 2 ? y + v * s : x + v * s));
    this.shape('#b9b4c0', p([-24, 0, -18, -70, -34, -96, 34, -96, 18, -70, 24, 0]), { shade: 9 });
    this.shape('#c9c4cc', p([-116, -104, -116, -104, 116, -104, 116, -104, 84, -72, 0, -62, -84, -72]), { shade: 10 });
    this.shape('#b9b4c0', p([-10, -108, -14, -164, 14, -164, 10, -108]), { shade: 5 });
    this.shape('#c9c4cc', p([-58, -176, -58, -176, 58, -176, 58, -176, 36, -154, -36, -154]), { shade: 6 });
    for (const [k, h] of [[-1, 1], [1, 1], [-0.5, 1.35], [0.5, 1.35]]) this.pen(p([0, -182, k * 34, -182 - 62 * h, k * 74, -112]), 7 * s, 0.85, '#d6eef4');
    this.shape('#a7a2b2', p([-170, 0, -160, -34, 160, -34, 170, 0, 170, 20, -170, 20]), { shade: 10 });
    this.pen(p([-150, -24, 0, -16, 150, -24]), 4 * s, 0.5);
  }
  arch(x: number, y: number, w: number, h: number, c = '#e3dccb'): void {
    const p = (l: number[]): number[] => l.map((v, i) => (i % 2 ? y + v * h : x + v * w));
    const { g } = this;
    this.drop([...p([-0.5, 0, -0.5, -0.66]), ...p([-0.32, -0.9, 0, -1, 0.32, -0.9]), ...p([0.5, -0.66, 0.5, 0])]);
    for (const s of [-1, 1]) this.b.limb(this.mat(c), [x + s * w * 0.46, y + 20, 26, x + s * w * 0.46, y - h * 0.62, 24], { shade: 6 });
    this.b.limb(this.mat(c), [x - w * 0.46, y - h * 0.6, 24, x - w * 0.3, y - h * 0.86, 22, x, y - h * 0.97, 24, x + w * 0.3, y - h * 0.86, 22, x + w * 0.46, y - h * 0.6, 24], { shade: 6 });
    // Roses all over it.
    for (let i = 0; i < 26; i++) {
      const u = i / 25;
      const a = Math.PI * (1 - u);
      const px = x + Math.cos(a) * w * 0.46 + (this.rnd() - 0.5) * 24;
      const py = y - h * 0.58 - Math.sin(a) * h * 0.39 + (this.rnd() - 0.5) * 22;
      this.b.blob(this.mat('#4f8a5c'), [px - 14, py + 4, px, py - 10, px + 15, py + 2, px, py + 10], { shade: 3, line: 0.7 });
      if (i % 2) {
        this.b.egg(this.mat('#e08a8a'), px + 4, py - 2, 9 + this.rnd() * 4, 9, 0, { shade: 3, line: 0.8 });
        this.pen([px, py - 2, px + 5, py - 6, px + 8, py], 2.4, 0.6);
      }
    }
    void g;
  }

  /* --------------------------------------------------------------- the town */

  window(x: number, y: number, w: number, h: number, lit: boolean, shutter?: string): void {
    this.rect('#efe4cc', x - w / 2 - 7, y - 7, w + 14, h + 14, { flat: true, shade: 3, rim: 0 });
    this.rect(lit ? '#ffcf78' : '#3d5570', x - w / 2, y, w, h, { flat: true, shade: lit ? 0 : 8, rim: 0 });
    if (lit) this.glow(x, y + h / 2, w * 1.7, '255,200,110', 0.42);
    // Two curtains tied back and one bar: bars both ways would draw a cross.
    for (const s of [-1, 1]) {
      const at = (k: number): number => x + s * w * k;
      this.board(lit ? '#d9634a' : '#6f7f92', [at(0.5), y, at(0.06), y, at(0.2), y + h * 0.3, at(0.42), y + h * 0.56, at(0.5), y + h * 0.58], { flat: true, shade: 6, rim: 0 });
    }
    this.pen([x - w / 2, y + h * 0.66, x + w / 2, y + h * 0.66], 4, 0.7);
    if (shutter) {
      for (const s of [-1, 1]) {
        const x0 = s < 0 ? x - w / 2 - 12 - w * 0.5 : x + w / 2 + 12;
        this.rect(shutter, x0, y - 4, w * 0.5, h + 8, { shade: 4, far: 0.3 });
        for (let i = 1; i < 7; i++) this.pen([x0 + 5, y + (i * h) / 7, x0 + w * 0.5 - 5, y + (i * h) / 7 + 1], 3, 0.45);
      }
    }
  }
  /** The front of a house, `floors` high. */
  house(x: number, y: number, w: number, h: number, c: string, o: { roof?: string; shutter?: string; cols?: number; floors?: number; door?: boolean; lit?: number } = {}): void {
    const cols = o.cols ?? 2;
    const floors = o.floors ?? 2;
    const lean = (this.rnd() - 0.5) * 12;
    this.board(c, [x + lean, y - h, x + w + lean, y - h + 4, x + w, y + 30, x, y + 30], { shade: 12, rim: 4 });
    this.board(o.roof ?? '#a4573f', [x - 26 + lean, y - h + 8, x + 26 + lean, y - h - 82, x + w - 30 + lean, y - h - 78, x + w + 26 + lean, y - h + 10], { shade: 10, rim: 4 });
    for (let r = 0; r < 4; r++) for (let i = 0; i < w / 26; i++) this.pen([x + lean - 8 + r * 8 + i * 26, y - h - 8 - r * 19, x + lean + 5 + r * 8 + i * 26, y - h + 2 - r * 19, x + lean + 18 + r * 8 + i * 26, y - h - 8 - r * 19], 3, 0.4);
    // Plaster fallen here and there, and the bricks under it.
    for (let i = 0; i < 3; i++) {
      const px = x + 20 + this.rnd() * (w - 60);
      const py = y - 30 - this.rnd() * (h - 70);
      for (let k = 0; k < 5; k++) this.pen([px + (k % 2) * 12 + (k > 2 ? 20 : 0), py + k * 7, px + 16 + (k % 2) * 12 + (k > 2 ? 20 : 0), py + k * 7], 4, 0.3, '#a4573f');
    }
    const ch = h / (floors + 0.12);
    for (let f = 0; f < floors; f++)
      for (let i = 0; i < cols; i++) {
        const cx = x + ((i + 0.5) * w) / cols + lean * (1 - f / floors);
        const cy = y - h + 20 + f * ch;
        if (o.door && f === floors - 1 && i === 0) {
          this.rect('#efe4cc', cx - 44, y - ch * 0.8, 88, ch * 0.8 + 20, { flat: true, shade: 3 });
          this.rect('#4d7b6c', cx - 35, y - ch * 0.8 + 9, 70, ch * 0.8 + 11, { flat: true, shade: 6 });
          for (const q of [0.12, 0.45]) this.pen([cx - 24, y - ch * (0.7 - q), cx + 24, y - ch * (0.7 - q)], 4, 0.45);
          this.b.egg(this.mat('#d9a441'), cx + 24, y - ch * 0.36, 5, 5, 0, { shade: 1, line: 0.7 });
          continue;
        }
        this.window(cx, cy, Math.min(56, (w / cols) * 0.34), ch * 0.52, this.rnd() < (o.lit ?? 0.4), o.shutter);
        this.b.limb(this.mat('#efe4cc'), [cx - 42, cy + ch * 0.52 + 10, 8, cx + 42, cy + ch * 0.52 + 10, 8], { shade: 2 });
        if (this.rnd() < 0.55) {
          // A window box
          this.rect('#a4573f', cx - 34, cy + ch * 0.52 - 6, 68, 18, { flat: true, shade: 3 });
          for (let k = 0; k < 6; k++) {
            this.b.blob(this.mat('#4f8a5c'), [cx - 34 + k * 12, cy + ch * 0.52 - 4, cx - 26 + k * 12, cy + ch * 0.52 - 20, cx - 20 + k * 12, cy + ch * 0.52 - 4], { shade: 2, line: 0.7 });
            if (k % 2) this.b.egg(this.mat('#ef9f86'), cx - 26 + k * 12, cy + ch * 0.52 - 20, 6, 6, 0, { shade: 1.6, line: 0.7 });
          }
        }
      }
  }
  streetLamp(x: number, y: number, h: number, c = '#3c4a50'): void {
    this.glow(x, y - h, 220, '255,206,120', 0.62);
    this.shape(c, [x - 18, y + 10, x - 12, y - 30, x - 6, y - 44, x + 6, y - 44, x + 12, y - 30, x + 18, y + 10], { shade: 4 });
    this.b.limb(this.mat(c), [x, y - 30, 11, x, y - h + 40, 8], { shade: 3 });
    this.pen([x - 26, y - h + 62, x, y - h + 56, x + 26, y - h + 62], 7, 0.9);
    this.board('#ffdf98', [x - 15, y - h + 36, x + 15, y - h + 36, x + 24, y - h - 18, x - 24, y - h - 18], { shade: 4 });
    this.pen([x, y - h + 36, x, y - h - 18], 3, 0.6);
    this.board(c, [x - 32, y - h - 16, x + 32, y - h - 16, x + 14, y - h - 40, x + 4, y - h - 54, x - 4, y - h - 54, x - 14, y - h - 40], { shade: 4 });
  }
  /** Washing on a line from (x0, y0) to (x1, y1). */
  washing(x0: number, y0: number, x1: number, y1: number, what: readonly string[]): void {
    const sag = 34;
    const at = (u: number): [number, number] => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * sag];
    this.pen([...at(0), ...at(0.25), ...at(0.5), ...at(0.75), ...at(1)], 4, 0.9);
    what.forEach((k, i) => {
      const [x, y] = at((i + 0.8) / (what.length + 0.6));
      const c = ['#f2e8d2', '#e59a7c', '#8fb8c4', '#f0cf72', '#f2e8d2'][i % 5];
      const p = (l: number[]): number[] => l.map((v, n) => (n % 2 ? y + v : x + v));
      if (k === 'shirt') this.shape(c, p([-30, -4, -56, 34, -40, 46, -28, 28, -26, 92, 26, 90, 28, 28, 42, 44, 56, 32, 30, -4, 10, 6, -10, 6]), { shade: 7 });
      else if (k === 'sheet') {
        this.shape(c, p([-64, -4, -64, -4, 64, -2, 64, -2, 60, 112, 60, 112, 20, 104, -24, 116, -62, 108, -62, 108]), { shade: 10 });
        for (const q of [-34, 4, 38]) this.pen(p([q, 6, q + 6, 50, q - 2, 98]), 4, 0.3);
      } else if (k === 'socks') for (const q of [-18, 14]) this.shape(c, p([q - 9, -3, q + 9, -3, q + 9, 36, q + 26, 48, q + 20, 58, q - 6, 54, q - 10, 38]), { shade: 4 });
      else {
        this.shape(c, p([-34, -3, 34, -3, 36, 22, 40, 88, 12, 86, 0, 40, -12, 88, -40, 86, -36, 22]), { shade: 6 });
        this.pen(p([0, 4, 0, 36]), 4, 0.4);
      }
      for (const q of [-22, 22]) this.b.limb(this.mat('#b98a4e'), [x + q, y - 11, 6, x + q, y + 7, 6], { shade: 1, line: 0.7 });
    });
  }
  chimney(x: number, y: number, w: number, h: number): void {
    this.rect('#a86a52', x - w / 2, y - h, w, h + 40, { shade: 8 });
    for (let r = 0; r < h / 16; r++) for (let i = 0; i < w / 26; i++) this.pen([x - w / 2 + 4 + i * 26 + (r % 2) * 12, y - h + 12 + r * 16, x - w / 2 + 24 + i * 26 + (r % 2) * 12, y - h + 12 + r * 16], 3, 0.35);
    this.rect('#c58a6a', x - w / 2 - 9, y - h - 14, w + 18, 18, { shade: 4 });
    for (let i = 0; i < w / 34; i++) this.b.limb(this.mat('#c96f4a'), [x - w / 2 + 18 + i * 32, y - h - 12, 20, x - w / 2 + 18 + i * 32, y - h - 48, 16], { shade: 4 });
  }
  /** Roofs in a row, seen from the gutter. */
  roofs(y: number, c: string, step: number, high: number, o: { lit?: number; far?: number; stacks?: boolean } = {}): void {
    const { W } = this;
    for (let x = -W / 2 - step * this.rnd(); x < W / 2; ) {
      const w = step * (0.7 + this.rnd() * 0.7);
      const h = high * (0.55 + this.rnd() * 0.75);
      const p = this.rnd();
      if (o.stacks !== false && p > 0.35) this.chimney(x + w * (0.25 + this.rnd() * 0.5), y - h * 0.8, 44 + this.rnd() * 40, 60 + this.rnd() * 60);
      this.board(c, p < 0.5 ? [x - 14, y - h * 0.4, x + w * 0.5, y - h, x + w + 14, y - h * 0.4, x + w + 4, y + 600, x - 4, y + 600] : [x - 10, y - h * 0.5, x + w * 0.14, y - h * 0.94, x + w * 0.86, y - h * 0.94, x + w + 10, y - h * 0.5, x + w, y + 600, x, y + 600], { shade: 12, rim: 5, far: o.far ?? 1 });
      this.pen([x - 14, y - h * (p < 0.5 ? 0.4 : 0.5), x + w + 14, y - h * (p < 0.5 ? 0.4 : 0.5)], 6, 0.6);
      if (this.rnd() < 0.75) this.window(x + w * 0.5, y - h * 0.32, w * 0.16, w * 0.24, this.rnd() < (o.lit ?? 0.55));
      for (let i = 0; i < 9; i++) {
        const q = x + w * (0.2 + this.rnd() * 0.6);
        const v = y - h * (0.46 + this.rnd() * 0.2);
        this.pen([q - 10, v, q, v + 7, q + 10, v], 3, 0.36);
      }
      x += w + 6;
    }
  }

  /* ------------------------------------------------------------- the forest */

  tree(x: number, y: number, s: number, c = '#6d5b52', leaf = '#5f8a68', bent = 0): void {
    const p = (l: number[]): number[] => l.map((v, i) => (i % 2 ? y + v * s : x + (v + (i + 1 < l.length ? (-l[i + 1] * bent) / 400 : 0)) * s));
    // Roots, a trunk with a knot, five arms.
    this.shape(c, p([-74, 14, -40, -12, -30, -70, -34, -190, -28, -330, -62, -400, -120, -440, -112, -452, -50, -428, -16, -392, -10, -470, -34, -560, -22, -564, 4, -500, 18, -400, 60, -440, 118, -470, 124, -458, 70, -414, 34, -350, 32, -210, 34, -80, 46, -14, 84, 14]), { shade: 14 * s, rim: 5 });
    for (const q of [[-14, -40, -18, -140, -12, -260], [10, -60, 12, -170, 8, -300], [-4, -90, -2, -120, -5, -150]]) this.pen(p(q), 5 * s, 0.4);
    this.b.egg([this.col('#2a2026'), 'K', 'k'], x + (2 - 170 * bent * -0.0025) * s, y - 172 * s, 12 * s, 18 * s, 0, { shade: 0, rim: 0, line: 0.8 });
    for (const [cx, cy, r] of [[-104, -470, 74], [-26, -570, 86], [66, -540, 70], [122, -478, 64], [10, -480, 70]]) {
      const bx = x + (cx - cy * bent * 0.0025) * s;
      const by = y + cy * s;
      const l: number[] = [];
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * TAU;
        const q = (i % 2 ? 1.1 : 0.9) * r * s;
        l.push(bx + Math.cos(a) * q, by + Math.sin(a) * q * 0.8);
      }
      this.shape(leaf, l, { shade: 13 * s, rim: 5 });
      for (let i = 0; i < 9; i++) {
        const a = this.rnd() * TAU;
        const d = this.rnd() * 0.66 * r * s;
        const px = bx + Math.cos(a) * d;
        const py = by + Math.sin(a) * d * 0.8;
        this.pen([px - 11 * s, py + 3 * s, px, py - 7 * s, px + 11 * s, py + 3 * s], 4 * s, 0.36, i % 3 ? undefined : '#dfe8ac');
      }
    }
  }
  mushroom(x: number, y: number, s: number, c = '#d98a5a'): void {
    this.b.limb(this.mat('#efe0c4'), [x, y + 6, 18 * s, x + 2 * s, y - 34 * s, 13 * s], { shade: 4 });
    this.shape(c, [x - 34 * s, y - 28 * s, x - 34 * s, y - 28 * s, x - 24 * s, y - 56 * s, x + 2 * s, y - 68 * s, x + 28 * s, y - 54 * s, x + 36 * s, y - 28 * s, x + 36 * s, y - 28 * s], { shade: 6, far: 0.4 });
    for (const [dx, dy, r] of [[-14, -46, 5], [6, -56, 6], [20, -40, 4]]) this.b.dot(this.col('#fff2d8'), x + dx * s, y + dy * s, r * s);
  }
  /** A stag that has been in every play with a forest in it. */
  stag(x: number, y: number, s: number, c = '#a9764e'): void {
    const p = (l: number[]): number[] => l.map((v, i) => (i % 2 ? y + v * s : x + v * s));
    for (const q of [[-62, -60, -66, 0], [-44, -60, -42, 0], [40, -60, 38, 0], [56, -64, 60, 0]]) this.b.limb(this.mat(c, 0.05), [x + q[0] * s, y + q[1] * s, 17 * s, x + (q[2] + 2) * s, y - 26 * s, 9 * s, x + q[2] * s, y + q[3] * s, 8 * s], { shade: 3 });
    this.shape(c, p([-78, -112, -40, -124, 30, -122, 52, -156, 60, -190, 82, -204, 106, -190, 128, -178, 122, -168, 92, -166, 82, -130, 74, -84, 40, -62, -40, -60, -76, -74, -86, -96]), { shade: 9 * s });
    for (const k of [0, 1]) {
      const q = p([72 + k * 14, -200, 62 + k * 26, -236, 40 + k * 60, -262, 38 + k * 72, -286]);
      this.b.stroke(q, 9 * s, this.col('#efe0c4'), 0.5);
      this.b.stroke(p([58 + k * 30, -242, 34 + k * 66, -236]), 7 * s, this.col('#efe0c4'), 0.5);
      this.b.stroke(p([48 + k * 48, -256, 58 + k * 38, -284]), 7 * s, this.col('#efe0c4'), 0.5);
    }
    this.b.dot(this.ink(1), x + 90 * s, y - 188 * s, 4 * s);
    this.pen(p([-20, -112, -10, -100, 2, -112]), 4 * s, 0.4);
  }

  /* ------------------------------------------------------------- the rooms */

  bookcase(x: number, y: number, w: number, h: number, rows: number): void {
    this.rect('#8a5b3c', x, y - h, w, h + 30, { shade: 9 });
    this.rect('#33222a', x + 12, y - h + 14, w - 24, h - 20, { flat: true, shade: 8, rim: 0 });
    const cs = ['#c4574a', '#4f8a94', '#e0b65a', '#7c6aa6', '#d98a4a', '#6c9a68', '#e8dcc0'];
    const rh = (h - 26) / rows;
    for (let r = 0; r < rows; r++) {
      const base = y - h + 14 + (r + 1) * rh - 8;
      let px = x + 16;
      while (px < x + w - 30) {
        const bw = 11 + this.rnd() * 15;
        const bh = rh * (0.52 + this.rnd() * 0.32);
        if (this.rnd() < 0.09) {
          px += 26;
          continue;
        }
        if (this.rnd() < 0.1) {
          for (let k = 0; k < 3; k++) this.rect(cs[(r + k) % 7], px, base - 12 - k * 12, 46, 11, { flat: true, shade: 2, rim: 1, line: 0.7 });
          px += 50;
          continue;
        }
        this.rect(cs[Math.floor(this.rnd() * 7)], px, base - bh, bw, bh, { flat: true, shade: 3, rim: 1.4, line: 0.75 });
        this.pen([px + 3, base - bh * 0.8, px + bw - 3, base - bh * 0.8], 2.6, 0.7, '#f3deae');
        px += bw + 1.5;
      }
      this.rect('#a06c48', x + 8, base, w - 16, 10, { flat: true, shade: 3 });
    }
    this.rect('#a06c48', x - 10, y - h - 14, w + 20, 20, { shade: 4 });
  }
  frame(x: number, y: number, w: number, h: number, paint: (cx: number, cy: number) => void): void {
    this.wire(x, y - h / 2);
    this.rect('#d9a441', x - w / 2 - 14, y - h / 2 - 14, w + 28, h + 28, { shade: 7 });
    const p = this.rect('#6d7f78', x - w / 2, y - h / 2, w, h, { flat: true, shade: 10, rim: 0 });
    this.b.inside(p, () => paint(x, y));
  }
  /** A door in its frame; `ajar` shows the light of the next room. */
  door(x: number, y: number, w: number, h: number, c: string, no?: string, ajar = false): void {
    this.rect('#efe0c0', x - w / 2 - 16, y - h - 18, w + 32, h + 50, { shade: 5 });
    this.rect(ajar ? '#ffd88a' : c, x - w / 2, y - h, w, h + 32, { flat: true, shade: ajar ? 0 : 8, rim: 0 });
    if (ajar) {
      this.glow(x, y - h / 2, w * 1.8, '255,206,120', 0.5);
      this.board(c, [x - w / 2, y - h, x - w * 0.02, y - h + 22, x - w * 0.02, y + 40, x - w / 2, y + 32], { flat: true, shade: 5 });
    } else {
      for (const [u, v, a, z] of [[0.14, 0.08, 0.72, 0.34], [0.14, 0.5, 0.72, 0.36]]) {
        this.rect(mix(c, '#ffffff', 0.12), x - w / 2 + w * u, y - h + h * v, w * a, h * z, { flat: true, shade: 4, rim: 2, line: 0.7 });
      }
      this.b.egg(this.mat('#e8b84e'), x + w * 0.38, y - h * 0.46, 7, 7, 0, { shade: 2 });
    }
    if (no) {
      this.b.egg(this.mat('#f3e8d0'), x, y - h + h * 0.16, 17, 14, 0, { shade: 2 });
      this.g.fillStyle = this.ink(0.9);
      this.g.font = '700 21px "League Gothic", sans-serif';
      this.g.textAlign = 'center';
      this.g.textBaseline = 'middle';
      this.g.fillText(no, x, y - h + h * 0.165);
    }
  }
  sconce(x: number, y: number): void {
    this.glow(x, y - 20, 190, '255,206,130', 0.6);
    this.b.stroke([x, y + 30, x - 2, y + 10, x, y - 4], 8, this.col('#d9a441'), 0.6);
    this.b.egg(this.mat('#d9a441'), x, y + 30, 12, 15, 0, { shade: 3 });
    this.board('#ffe2a2', [x - 24, y - 2, x + 24, y - 2, x + 14, y - 44, x - 14, y - 44], { shade: 5 });
  }
  /** A tall clock; its pendulum is drawn live. */
  clock(x: number, y: number, h: number): void {
    const w = h * 0.24;
    this.rect('#7a4c34', x - w * 0.42, y - h * 0.68, w * 0.84, h * 0.5, { shade: 8 });
    this.rect('#8a5b3c', x - w * 0.6, y - h * 0.2, w * 1.2, h * 0.2 + 20, { shade: 8 });
    this.shape('#8a5b3c', [x - w * 0.6, y - h * 0.66, x - w * 0.6, y - h * 0.66, x - w * 0.6, y - h * 0.94, x - w * 0.3, y - h, x, y - h * 1.04, x + w * 0.3, y - h, x + w * 0.6, y - h * 0.94, x + w * 0.6, y - h * 0.66, x + w * 0.6, y - h * 0.66], { shade: 8 });
    this.b.egg(this.mat('#f6ead0'), x, y - h * 0.83, w * 0.42, w * 0.42, 0, { shade: 5 });
    for (let i = 0; i < 12; i++) this.b.dot(this.ink(0.85), x + Math.cos((i / 12) * TAU) * w * 0.33, y - h * 0.83 + Math.sin((i / 12) * TAU) * w * 0.33, i % 3 ? 2.4 : 4);
    this.rect('#33222a', x - w * 0.24, y - h * 0.62, w * 0.48, h * 0.38, { flat: true, shade: 6, rim: 0 });
  }
  armchair(x: number, y: number, s: number, c = '#7c6aa6'): void {
    const p = (l: number[]): number[] => l.map((v, i) => (i % 2 ? y + v * s : x + v * s));
    for (const q of [-58, 58]) this.b.limb(this.mat('#7a4c34'), [x + q * s, y - 22 * s, 12 * s, x + q * 1.08 * s, y + 4, 7 * s], { shade: 2 });
    this.shape(c, p([-62, -40, -70, -120, -56, -168, -16, -186, 16, -186, 56, -168, 70, -120, 62, -40]), { shade: 10 * s });
    for (const [q, r] of [[-26, -146], [0, -152], [26, -146], [-14, -116], [14, -116]]) this.b.dot(this.ink(0.6), x + q * s, y + r * s, 4 * s);
    this.shape(c, p([-64, -30, -60, -76, 60, -76, 64, -30, 40, -18, -40, -18]), { shade: 9 * s, flat: true });
    for (const q of [-1, 1]) this.shape(c, p([q * 52, -18, q * 50, -92, q * 70, -106, q * 90, -92, q * 86, -18]), { shade: 7 * s, flat: true });
  }
  mask(x: number, y: number, s: number, glad: boolean, c: string): void {
    const p = (l: number[]): number[] => l.map((v, i) => (i % 2 ? y + v * s : x + v * s));
    this.wire(x, y - 50 * s, 1.6);
    this.shape(c, p([-46, -40, -20, -56, 20, -56, 46, -40, 46, 6, 28, 44, 0, 60, -28, 44, -46, 6]), { shade: 9 * s });
    for (const q of [-19, 19]) this.b.mark(this.ink(0.95), p(glad ? [q - 13, -8, q, -22, q + 13, -8, q, -13] : [q - 13, -18, q, -12, q + 13, -18, q, -4]));
    this.b.mark(this.ink(0.95), p(glad ? [-24, 12, -10, 20, 10, 20, 24, 12, 14, 36, -14, 36] : [-22, 38, -14, 18, 14, 18, 22, 38, 10, 27, -10, 27]));
    this.pen(p([0, -6, 6, 6, -2, 9]), 4 * s, 0.5);
  }

  /* -------------------------------------------------------- the works of a theatre */

  cog(x: number, y: number, r: number, n: number, c = '#b98a43', turn = 0): void {
    const p: number[] = [];
    for (let i = 0; i < n * 4; i++) {
      const a = (i / (n * 4)) * TAU + turn;
      const q = i % 4 < 2 ? r : r * 0.84;
      p.push(x + Math.cos(a) * q, y + Math.sin(a) * q);
    }
    this.board(c, p, { shade: r * 0.12, rim: 4 });
    this.b.egg([this.col('#2a1f2a'), 'K', 'k'], x, y, r * 0.6, r * 0.6, 0, { shade: 0, rim: 0, line: 0.8 });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + turn;
      this.b.limb(this.mat(c), [x, y, r * 0.17, x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7, r * 0.12], { shade: 3 });
    }
    this.b.egg(this.mat(c), x, y, r * 0.2, r * 0.2, 0, { shade: 4 });
    this.b.dot(this.ink(0.9), x, y, r * 0.06);
  }
  bucket(x: number, y: number, s: number, c = '#c96a4a', word?: string): void {
    const p = (l: number[]): number[] => l.map((v, i) => (i % 2 ? y + v * s : x + v * s));
    this.b.stroke(p([-28, -56, -20, -86, 0, -94, 20, -86, 28, -56]), 5 * s, this.ink(0.9), 0.6);
    this.board(c, p([-32, -58, 32, -58, 23, 0, -23, 0]), { shade: 8 * s, far: 0.5 });
    this.pen(p([-30, -48, 0, -44, 30, -48]), 4 * s, 0.6);
    if (word) {
      this.g.fillStyle = this.col('#fff0d8');
      this.g.font = `700 ${22 * s}px "League Gothic", sans-serif`;
      this.g.textAlign = 'center';
      this.g.textBaseline = 'middle';
      this.g.fillText(word, x, y - 24 * s);
    }
  }
  ladder(x: number, y: number, h: number, lean: number, c = '#c39a62'): void {
    const w = 44;
    for (const s of [0, w]) this.b.limb(this.mat(c), [x + s, y + 6, 11, x + s + lean, y - h, 9], { shade: 3 });
    for (let i = 1; i < h / 40; i++) {
      const u = (i * 40) / h;
      this.b.limb(this.mat(c), [x + lean * u, y - i * 40, 8, x + w + lean * u, y - i * 40 + 2, 8], { shade: 2 });
    }
  }
  crate(x: number, y: number, w: number, h: number, word: string, c = '#b98a58'): void {
    this.rect(c, x, y - h, w, h, { shade: 8 });
    for (let i = 1; i < 4; i++) this.pen([x + 4, y - h + (h * i) / 4, x + w / 2, y - h + (h * i) / 4 + 2, x + w - 4, y - h + (h * i) / 4], 4, 0.5);
    this.rect(mix(c, '#ffffff', 0.12), x - 3, y - h, 16, h, { flat: true, shade: 3 });
    this.rect(mix(c, '#ffffff', 0.12), x + w - 13, y - h, 16, h, { flat: true, shade: 3 });
    this.g.save();
    this.g.translate(x + w / 2, y - h * 0.5);
    this.g.rotate(-0.06);
    this.g.fillStyle = this.ink(0.75);
    this.g.font = `700 ${Math.min(34, h * 0.36)}px "League Gothic", sans-serif`;
    this.g.textAlign = 'center';
    this.g.textBaseline = 'middle';
    this.g.fillText(word, 0, 0);
    this.g.restore();
  }
  column(x: number, y: number, w: number, h: number, c = '#ddd2be'): void {
    this.board(c, [x - w * 0.42, y - h, x + w * 0.42, y - h, x + w * 0.5, y, x - w * 0.5, y], { shade: w * 0.18, rim: 5 });
    for (let i = 1; i < 5; i++) this.pen([x - w * 0.42 + w * 0.17 * i, y - h + 8, x - w * 0.5 + w * 0.2 * i, y - 6], 4, 0.32);
    this.rect(c, x - w * 0.72, y - 24, w * 1.44, 54, { shade: 6 });
    this.shape(c, [x - w * 0.8, y - h - 34, x - w * 0.8, y - h - 34, x + w * 0.8, y - h - 34, x + w * 0.8, y - h - 34, x + w * 0.5, y - h + 8, x - w * 0.5, y - h + 8], { shade: 6 });
    for (const s of [-1, 1]) {
      this.b.egg(this.mat(c), x + s * w * 0.62, y - h - 8, w * 0.2, w * 0.2, 0, { shade: 4 });
      this.b.dot(this.ink(0.6), x + s * w * 0.62, y - h - 8, w * 0.06);
    }
  }
  balustrade(x: number, y: number, w: number, h: number, c = '#ddd2be'): void {
    for (let i = 0; i < w / 44; i++) {
      const cx = x + 22 + i * 44;
      this.shape(c, [cx - 8, y, cx - 14, y - h * 0.34, cx - 6, y - h * 0.64, cx - 10, y - h * 0.86, cx + 10, y - h * 0.86, cx + 6, y - h * 0.64, cx + 14, y - h * 0.34, cx + 8, y], { shade: 5, far: 0.5 });
    }
    this.rect(c, x - 8, y - h, w + 16, 20, { shade: 5 });
    this.rect(c, x - 8, y - 6, w + 16, 30, { shade: 5 });
  }
  /** The house, as it is seen from the stage: rows of seats going away. */
  seats(y: number, rows: number, c = '#8c3a4a'): void {
    for (let r = 0; r < rows; r++) {
      const s = 0.55 + r * 0.2;
      const by = y + r * 46 * s;
      for (let x = -this.W / 2 + (r % 2) * 34 * s; x < this.W / 2; x += 78 * s) {
        this.b.blob(this.mat(c, 0.3 - r * 0.07), [x - 33 * s, by + 40 * s, x - 34 * s, by - 26 * s, x - 18 * s, by - 46 * s, x + 18 * s, by - 46 * s, x + 34 * s, by - 26 * s, x + 33 * s, by + 40 * s], { shade: 7 * s, line: 0.8 });
      }
    }
  }
  /** One row of the sea: a long board with its crests, `x` running past both sides. */
  wave(y: number, c: string, step: number, high: number, phase: number, deep = 260): void {
    const { W } = this;
    const p: number[] = [];
    for (let x = -W / 2 - step + phase; x < W / 2 + step; x += step) p.push(x, y, x + step * 0.3, y - high * 0.55, x + step * 0.62, y - high, x + step * 0.86, y - high * 0.86, x + step * 0.8, y - high * 0.5, x + step * 0.88, y - high * 0.12);
    const l = curve([...p, W / 2 + step, y + deep, W / 2 + step, y + deep, -W / 2 - step, y + deep, -W / 2 - step, y + deep]);
    this.board(c, l, { shade: 0, rim: 5 });
    for (let x = -W / 2 - step + phase; x < W / 2 + step; x += step) {
      this.pen([x + step * 0.12, y - high * 0.12, x + step * 0.36, y - high * 0.44, x + step * 0.62, y - high * 0.8], 6, 0.6, '#eef4ea');
      this.pen([x + step * 0.62, y - high * 0.62, x + step * 0.72, y - high * 0.44, x + step * 0.66, y - high * 0.2], 5, 0.4, '#eef4ea');
      this.pen([x + step * 0.1, y + high * 0.42, x + step * 0.4, y + high * 0.24, x + step * 0.8, y + high * 0.46], 4, 0.34);
    }
  }
}
