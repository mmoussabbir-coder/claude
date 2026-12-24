// Creatures are made like the puppets they are: separate pieces, cut out once and pinned together. A piece is drawn by
// the Brush on its own sheet, then only moved; round the whole goes the mark of the look: a shadow on the set, the white
// left by the scissors, or the paper the pen went round.

import { Brush } from './brush';
import { still } from './pen';
import type { GameStyle } from '../style';

type C = CanvasRenderingContext2D;
/** Room of a piece round its pin: left, up, right, down. */
export type Box = readonly [number, number, number, number];
const M = 9;

interface Piece { cv: HTMLCanvasElement; edge: HTMLCanvasElement | null; used: number }
const pieces = new Map<string, Piece>();
let clock = 0;

function cut(key: string, look: GameStyle, [l, u, r, d]: Box, px: number, rim: number, draw: (b: Brush) => void): Piece {
  const w = Math.ceil((l + r + M * 2) * px);
  const h = Math.ceil((u + d + M * 2) * px);
  const sheet = (): [HTMLCanvasElement, C] => {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    return [still(cv), cv.getContext('2d')!];
  };
  const [cv, g] = sheet();
  g.setTransform(px, 0, 0, px, (l + M) * px, (u + M) * px);
  g.lineJoin = g.lineCap = 'round';
  draw(new Brush(g, look, undefined, Math.max(0.9, 1.15 / Math.max(0.5, px))));
  let edge: HTMLCanvasElement | null = null;
  if (look !== 'neon') {
    const [e, q] = sheet();
    if (look === 'theatre') q.drawImage(cv, 0, 0);
    else for (let i = 0; i < 16; i++) q.drawImage(cv, Math.cos(i * 0.3927) * rim * px, Math.sin(i * 0.3927) * rim * px);
    q.globalCompositeOperation = 'source-in';
    q.fillStyle = look === 'theatre' ? '#0a0610' : look === 'affiche' ? '#ffffff' : '#f6eedb';
    q.fillRect(0, 0, w, h);
    edge = e;
  }
  const piece = { cv, edge, used: ++clock };
  pieces.set(key, piece);
  if (pieces.size > 220) pieces.delete([...pieces.entries()].reduce((a, b) => (b[1].used < a[1].used ? b : a))[0]);
  return piece;
}

interface Pinned { p: Piece; box: Box; px: number; m: DOMMatrix; alpha: number }

/** One creature: pin its pieces, then show it. */
export class Rig {
  private readonly pinned: Pinned[] = [];
  private readonly px: number;
  /** `shadow`: whether, on the stage, it throws one on the set. */
  constructor(readonly c: C, readonly look: GameStyle, private readonly name: string, private readonly shadow = true, private readonly rim = 4.4) {
    const m = c.getTransform();
    const want = Math.hypot(m.a, m.b);
    this.px = Math.min(4, Math.pow(1.4, Math.ceil(Math.log(Math.max(0.3, want)) / Math.log(1.4))));
  }
  /** A piece, with its pin where the paper is now. */
  pin(name: string, box: Box, draw: (b: Brush) => void, x = 0, y = 0, a = 0, sx = 1, sy = sx): void {
    const { c, px } = this;
    c.save();
    c.translate(x, y);
    if (a) c.rotate(a);
    if (sx !== 1 || sy !== 1) c.scale(sx, sy);
    const key = `${this.name}.${name}|${this.look}|${px.toFixed(2)}`;
    const p = pieces.get(key) ?? cut(key, this.look, box, px, this.rim, draw);
    p.used = ++clock;
    this.pinned.push({ p, box, px, m: c.getTransform(), alpha: c.globalAlpha });
    c.restore();
  }
  /** Shows what is pinned so far; what is drawn after lies on top of it. */
  show(): void {
    const { c } = this;
    c.save();
    const m0 = c.getTransform();
    const k = Math.hypot(m0.a, m0.b);
    const put = (q: Pinned, cv: HTMLCanvasElement): void => c.drawImage(cv, -q.box[0] - M, -q.box[1] - M, cv.width / q.px, cv.height / q.px);
    for (const q of this.pinned) {
      if (!q.p.edge || (this.look === 'theatre' && !this.shadow)) continue;
      c.setTransform(this.look === 'theatre' ? new DOMMatrix([1, 0, 0, 1, 5 * k, 7 * k]).multiply(q.m) : q.m);
      c.globalAlpha = q.alpha * (this.look === 'theatre' ? 0.36 : 1);
      put(q, q.p.edge);
    }
    for (const q of this.pinned) {
      c.setTransform(q.m);
      c.globalAlpha = q.alpha;
      put(q, q.p.cv);
    }
    c.restore();
    this.pinned.length = 0;
  }
}
