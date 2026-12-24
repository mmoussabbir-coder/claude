// The company, cut in card, always in profile: one knows them by their outline alone. Light comes through the cuts, and
// runs along the edges. Everything is drawn looking right, feet at (0, 0).

import { TAU, type C } from '../stagecraft';
import { piece, shape, type Card } from './cut';

export type Who = 'anselme' | 'pelagie' | 'falot' | 'miette' | 'colleur' | 'suzanne';
export type Face = Who | 'young';
type P = readonly [number, number];
export type HandPose = 'rest' | 'pinch' | 'open' | 'point' | 'grip';

export interface Stance {
  facing?: 1 | -1;
  /** Head: turns down (+) or up (−). */
  nod?: number;
  /** Whole body, leaning forward. */
  lean?: number;
  /** Where the hands are, in the figure's own units; the near one, then the far one. */
  near?: P;
  far?: P;
  hands?: readonly [HandPose, HandPose];
  /** Steps: a phase that grows; 0 stands still. */
  walk?: number;
  talk?: boolean;
  t?: number;
  /** Things they carry: false to leave them out. */
  props?: boolean;
  /** Only the top: for those who are in a hatch, or behind a table. */
  bust?: boolean;
}

/* ------------------------------------------------------------------------------------------------------- limbs */

function hand(c: C, k: Card, s: number, x: number, y: number, a: number, pose: HandPose, size: number, flip: number): void {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.scale(size, size * flip);
  const d = {
    rest: 'M-3 -4C4 -6 10 -5 15 -2C18 0 17 4 13 5C6 7 0 6 -3 4ZM4 -4C6 -9 11 -10 13 -8L9 -3Z',
    pinch: 'M-3 -4C4 -7 9 -7 12 -5L20 -2C22 -1 22 1 20 1L13 .5L20 3C21 4.500 20 6 18 5.600L9 5C4 6 0 5 -3 4Z',
    open: 'M-3 -4C2 -6 6 -6 8 -5L13 -12C15 -13 16 -11 15 -9L12 -4L20 -6C22 -6 22 -4 20 -3L13 0L21 1C23 2 22 4 20 4L12 3L18 7C19 9 17 10 15 9L8 6C4 6 0 5 -3 4Z',
    point: 'M-3 -4C3 -6 8 -6 11 -4L26 -3C28 -2.500 28 -.5 26 -.4L12 0C15 2 14 5 11 6C5 7 0 6 -3 4Z',
    grip: 'M-3 -4C2 -8 9 -9 13 -6C17 -3 17 4 13 7C8 9 0 7 -3 4ZM5 -3H12V-1.800H5ZM5 1H12V2.200H5Z',
  }[pose];
  piece(c, shape(d), k, s * size);
  c.restore();
}

/** A hand and its sleeve, very close: the wrist at (x, y), pointing along `a`. */
export function armOf(c: C, k0: Card, x: number, y: number, a: number, s: number, pose: HandPose, o: { flip?: 1 | -1; length?: number; cuff?: string; wide?: number } = {}): void {
  const k: Card = { ...k0, dx: k0.dx * Math.cos(a) + k0.dy * Math.sin(a), dy: (-k0.dx * Math.sin(a) + k0.dy * Math.cos(a)) * (o.flip ?? 1) };
  const L = o.length ?? 120;
  const w = o.wide ?? 1;
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.scale(s, s * (o.flip ?? 1));
  hand(c, k, s, 0, 0, 0, pose, 1, 1);
  const p = new Path2D(`M-7 ${-7 * w}C-30 ${-9 * w} -60 ${-12 * w} -${L} ${-14 * w}V${15 * w}C-60 ${13 * w} -30 ${10 * w} -7 ${7 * w}Z`);
  piece(c, p, k, s);
  piece(c, shape(`M-9 ${-7.6 * w}L0 ${-6.4 * w}V${6.6 * w}L-9 ${7.8 * w}ZM-5 ${3 * w}A1.200 1.200 0 1 0 -2.600 ${3 * w}A1.200 1.200 0 1 0 -5 ${3 * w}Z`), o.cuff ? { ...k, col: o.cuff } : k, s);
  c.restore();
}

/** A sleeve that bends at the elbow, and a hand at (x, y). `up`: which way the elbow goes. */
function sleeve(c: C, k: Card, s: number, from: P, to: P, L: number, w: number, up: number, pose: HandPose, size = 1): void {
  let [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  let d = Math.hypot(dx, dy) || 1;
  const max = L * 1.96;
  if (d > max) [dx, dy, d] = [(dx / d) * max, (dy / d) * max, max];
  const h = Math.sqrt(Math.max(0, L * L - (d * d) / 4));
  const ex = from[0] + dx / 2 - (dy / d) * h * up;
  const ey = from[1] + dy / 2 + (dx / d) * h * up;
  const [hx, hy] = [from[0] + dx, from[1] + dy];
  const seg = (x0: number, y0: number, x1: number, y1: number, w0: number, w1: number): Path2D => {
    const a = Math.atan2(y1 - y0, x1 - x0);
    const p = new Path2D();
    p.arc(x0, y0, w0, a + Math.PI / 2, a - Math.PI / 2);
    p.arc(x1, y1, w1, a - Math.PI / 2, a + Math.PI / 2);
    p.closePath();
    return p;
  };
  hand(c, k, s, hx, hy, Math.atan2(hy - ey, hx - ex), pose, size, up);
  piece(c, seg(from[0], from[1], ex, ey, w, w * 0.8), k, s, 'nonzero');
  piece(c, seg(ex, ey, hx, hy, w * 0.86, w * 0.7), k, s, 'nonzero');
  // The cuff: a slit where the light passes.
  const a = Math.atan2(hy - ey, hx - ex);
  c.save();
  c.translate(hx - Math.cos(a) * 5, hy - Math.sin(a) * 5);
  c.rotate(a);
  c.fillStyle = k.edge;
  c.globalAlpha = 0.8;
  c.fillRect(-1, -w * 0.62, 1.5, w * 1.24);
  c.restore();
}

function leg(c: C, k: Card, s: number, x: number, y: number, phase: number | null, d: string): void {
  c.save();
  c.translate(x, y);
  if (phase !== null) c.rotate(Math.sin(phase) * 0.42);
  piece(c, shape(d), k, s);
  c.restore();
}
function rod(c: C, col: string, w: number, pts: readonly number[]): void {
  c.strokeStyle = col;
  c.lineWidth = w;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.stroke();
}

/* ------------------------------------------------------------------------------------------------------- heads */

/** The heads, around the neck at (0, 0). `jaw`: how far the mouth is open. */
export const HEADS: Record<Face, (c: C, k: Card, s: number, jaw: number, t: number) => void> = {
  anselme(c, k, s, jaw) {
    // The jaw hides behind the moustache.
    c.save();
    c.translate(0, jaw * 4);
    piece(c, shape('M-2 -14L22 -26C29 -24 30 -13 22 -9C16 -6 8 -6 2 -4Z'), k, s);
    c.restore();
    piece(c, shape('M-11 8C-10 -8 -14 -20 -20 -34L-37 -31L-28 -40L-46 -44L-32 -51L-49 -62L-31 -63L-41 -78L-24 -73C-20 -86 -6 -94 9 -91C24 -88 31 -76 30 -65C35 -56 46 -48 50 -42C52 -37 46 -34 35 -35C31 -36 28 -36 27 -35C38 -36 46 -26 44 -12C42 -18 36 -22 28 -22L12 -18C10 -8 11 0 13 8Z'), k, s);
    // Eyebrow, and the small glasses.
    piece(c, shape('M22 -66C28 -72 36 -70 39 -66C35 -67 30 -64 26 -61Z'), k, s);
    piece(c, shape('M22 -50.5A7 8.5 0 1 0 36 -50.5A7 8.5 0 1 0 22 -50.5ZM24.4 -50.5A4.6 6 0 1 0 33.6 -50.5A4.6 6 0 1 0 24.4 -50.5Z'), k, s);
    rod(c, k.edge, 1.3, [24, -52, 4, -55]);
    // The headset he never takes off.
    piece(c, shape('M-9 -62C-16 -100 20 -108 26 -84L23 -83C17 -101 -11 -96 -5 -62Z'), k, s);
    piece(c, shape('M-20 -50A14 16 0 1 0 8 -50A14 16 0 1 0 -20 -50ZM-14.5 -50A8.5 10 0 1 0 2.5 -50A8.5 10 0 1 0 -14.5 -50ZM-11 -50A5 6 0 1 0 -1 -50A5 6 0 1 0 -11 -50Z'), k, s);
    rod(c, k.col, 2.6, [-4, -36, 10, -18, 38, -8]);
    piece(c, shape('M36 -10A5 4.5 0 1 0 46 -10A5 4.5 0 1 0 36 -10Z'), k, s);
  },
  pelagie(c, k, s, jaw, t) {
    // Pins, planted in the bun.
    for (const [x, y, a, r] of [[-22, -92, -2.3, 3.4], [-6, -104, -1.8, 4], [12, -102, -1.25, 3.4], [22, -86, -0.6, 3.8]]) {
      const [px, py] = [x + Math.cos(a) * 22, y + Math.sin(a) * 22];
      rod(c, k.col, 1.8, [x, y, px, py]);
      const p = new Path2D();
      p.arc(px, py, r, 0, TAU);
      piece(c, p, k, s);
    }
    c.save();
    c.translate(0, jaw * 3);
    piece(c, shape('M0 -12L18 -20C22 -18.500 22 -16 20.500 -14.500C24 -8 17 0 6 0Z'), k, s);
    c.restore();
    piece(c, shape('M-11 10C-9 -2 -12 -10 -18 -18C-27 -30 -27 -46 -20 -56C-36 -62 -38 -88 -20 -100C-4 -110 20 -106 26 -92C31 -80 25 -66 15 -61C20 -56 21 -51 20 -47C22 -42 33 -35 32 -30C31 -26.500 25 -25.500 21 -25C22.500 -24 23.500 -22 21 -20.500L12 -16C8 -8 10 2 14 10ZM-24 -88C-12 -98 8 -98 20 -88L19 -86C7 -94 -11 -94 -23 -86ZM-28 -76C-14 -86 10 -86 24 -76L23 -74C9 -83 -13 -83 -27 -74ZM-22 -63C-12 -70 8 -70 18 -65L17 -63C7 -67 -11 -67 -20 -61Z'), k, s);
    // One lid, heavy; an ear ring.
    c.fillStyle = k.edge;
    c.fill(shape('M9 -43C13 -46 17 -46 19 -44C16 -43 13 -42 9 -43Z'));
    piece(c, shape('M-12 -21.5A5 6 0 1 0 -2 -21.5A5 6 0 1 0 -12 -21.5ZM-9.8 -21.5A2.8 3.8 0 1 0 -4.2 -21.5A2.8 3.8 0 1 0 -9.8 -21.5Z'), k, s);
    // The cigarette holder.
    rod(c, k.col, 2.4, [22, -19, 50, -27]);
    c.fillStyle = '#ff7a34';
    c.beginPath();
    c.arc(52, -27.6, 2.3 + 0.5 * Math.sin(t * 3), 0, TAU);
    c.fill();
    c.strokeStyle = k.edge;
    c.globalAlpha = 0.45;
    c.lineWidth = 1.6;
    c.beginPath();
    for (let i = 0; i <= 14; i++) c.lineTo(52 + Math.sin(t * 1.4 - i * 0.55) * i * 0.7, -31 - i * 5);
    c.stroke();
    c.globalAlpha = 1;
  },
  falot(c, k, s, jaw) {
    c.save();
    c.translate(0, jaw * 4);
    piece(c, shape('M4 -2L34 -8C40 -2 36 8 24 10L8 10Z'), k, s);
    c.restore();
    // Helmet, with its crest and its guard down the neck.
    piece(c, shape('M-26 -68C-22 -92 28 -98 38 -58C24 -76 -8 -80 -26 -68ZM-14 -76C-4 -84 14 -84 24 -74L23 -72C12 -80 -4 -80 -13 -74Z'), k, s);
    piece(c, shape('M-16 10C-14 0 -17 -10 -22 -16C-30 -18 -38 -14 -46 -4C-46 -18 -42 -28 -35 -34C-34 -60 -14 -76 8 -74C30 -72 42 -54 43 -38L62 -31C62 -28 60 -26 56 -26L40 -27C52 -28 60 -20 55 -13C52 -8 44 -8 39 -11L20 -6C16 0 18 6 20 10ZM10 -64C4 -56 2 -50 6 -43C8 -39 14 -38 18 -42C22 -47 20 -52 16 -56C16 -52 14 -51 13 -53C14 -57 13 -61 10 -64ZM-30 -31C-10 -38 20 -38 41 -33L41 -31C20 -35 -10 -35 -30 -28Z'), k, s);
    // The moustache of a brigadier.
    piece(c, shape('M36 -13C46 -18 56 -4 66 -10C74 -14 74 -24 67 -25C78 -30 86 -14 76 -4C64 8 46 4 36 -4C28 4 18 4 12 -2C22 -2 30 -8 36 -13Z'), k, s);
  },
  miette(c, k, s, jaw) {
    c.save();
    c.translate(0, jaw * 4);
    piece(c, shape('M-4 -22L24 -26C28.500 -24 28.500 -20 26 -18C28 -10 16 -4 2 -5Z'), k, s);
    c.restore();
    // A pencil, forgotten in her hair.
    c.save();
    c.translate(-8, -78);
    c.rotate(-0.42);
    piece(c, shape('M-34 -2.600H26L36 0L26 2.600H-34Z'), k, s);
    c.restore();
    piece(c, shape('M-9 8C-8 -2 -10 -8 -16 -12C-30 -18 -36 -34 -33 -48L-47 -50L-35 -60L-45 -74L-28 -73L-28 -90L-13 -79L-3 -94L6 -79L22 -86L20 -72L34 -68C28 -62 28 -54 29 -47C35 -48 41 -44 39 -39C37 -35 31 -36 28 -34C29.500 -33 29.500 -30 28 -29L28 -23.500L24.500 -23.500L23 -27L6 -20C6 -8 8 2 11 8Z'), k, s);
    // Her glasses are bigger than her face.
    piece(c, shape('M10 -49A14 15 0 1 0 38 -49A14 15 0 1 0 10 -49ZM13.5 -49A10.5 11.5 0 1 0 34.5 -49A10.5 11.5 0 1 0 13.5 -49Z'), k, s);
    rod(c, k.edge, 1.4, [11, -50, -10, -48]);
  },
  suzanne(c, k, s, jaw) {
    c.save();
    c.translate(0, jaw * 3);
    piece(c, shape('M-4 -12L14 -20C17.500 -18.500 17.500 -16.500 16 -15.500C18 -9 11 -3 3 -3Z'), k, s);
    c.restore();
    piece(c, shape('M-8 10C-7 2 -8 -4 -11 -8C-20 -8 -27 -14 -27 -23C-26 -30 -23 -38 -20 -44L17 -47C18 -42 27 -34 26.500 -31C26 -28.500 21 -28 17.500 -26.500C19 -25.500 19 -23.500 17.500 -22.500L7 -14C6 -6 7 2 10 10ZM-20 -18C-16 -14 -12 -14 -9 -17L-10 -18.500C-13 -16 -16 -16.500 -19 -19.500Z'), k, s);
    c.fillStyle = k.edge;
    c.fill(shape('M10 -38C13 -40.500 15.500 -40.500 17 -39C15 -38 13 -37 10 -38Z'));
    // Her good hat, for the evening.
    piece(c, shape('M-27 -36C-33 -68 -12 -82 4 -78C20 -75 24 -60 22 -50C28 -47 31 -43 30 -40C14 -47 -12 -46 -30 -30C-31 -32 -30 -35 -27 -36ZM-26 -46C-12 -55 8 -57 21 -54L21 -58C8 -61 -12 -59 -27 -51Z'), k, s);
    piece(c, shape('M-24 -52C-34 -62 -38 -60 -40 -52C-36 -46 -30 -46 -24 -49C-28 -42 -26 -36 -20 -36C-16 -40 -18 -46 -21 -50Z'), k, s);
  },
  colleur(c, k, s, jaw, t) {
    // Bills, pasted one on the other: a profile that was never cut all at once.
    const curl = Math.sin(t * 2.1) * 2;
    c.save();
    c.translate(0, jaw * 5);
    piece(c, shape('M-12 -14L24 -20L31 -12L25 -3L-6 0Z'), k, s);
    c.restore();
    piece(c, shape('M-12 10L-14 -8L-29 -13L-24 -28L-33 -40L-26 -60L20 -66L24 -50L46 -38L40 -30L25 -29L28 -21L12 -16L8 10ZM-20 -52L6 -55L7 -53.500L-20 -50.500ZM-22 -34L-2 -30L4 -12L2 -11L-4 -28.500L-22 -32.500ZM10 -46C14 -50 20 -50 23 -47C19 -44 14 -43.500 10 -46Z'), k, s);
    piece(c, new Path2D(`M-24 -30L-38 ${-26 - curl}L-42 ${-16 - curl}L-27 -14ZM20 -64L30 ${-62 + curl}L34 ${-54 + curl}L22 -50Z`), k, s);
    // His hat: yesterday's paper, folded.
    piece(c, shape('M-42 -54L2 -106L40 -60L34 -52C10 -62 -14 -60 -38 -48ZM1 -99L-1 -66H1.500L3 -98ZM-24 -62L-6 -68V-66.500L-23 -60ZM-18 -70L-6 -74V-72.500L-17 -68.500ZM8 -68L24 -63V-61.500L8 -66.500ZM8 -74L18 -71V-69.500L8 -72.500Z'), k, s);
  },
  young(c, k, s, jaw, t) {
    // Twenty-three; her hair up, a ribbon that does not stay still.
    const w = Math.sin(t * 2.2) * 5;
    c.fillStyle = k.red ?? '#c42a24';
    c.beginPath();
    c.moveTo(-26, -58);
    c.quadraticCurveTo(-46, -58 + w * 0.5, -66, -46 + w);
    c.lineTo(-60, -40 + w);
    c.quadraticCurveTo(-44, -50 + w * 0.4, -26, -53);
    c.moveTo(-26, -56);
    c.quadraticCurveTo(-40, -44 + w * 0.3, -52, -26 + w * 0.8);
    c.lineTo(-45, -24 + w * 0.8);
    c.quadraticCurveTo(-34, -42, -23, -51);
    c.fill();
    c.save();
    c.translate(0, jaw * 3);
    piece(c, shape('M-4 -12L14 -20C17.500 -18.500 17.500 -16.500 16 -15.500C18 -9 11 -3 3 -3Z'), k, s);
    c.restore();
    const b = new Path2D();
    b.ellipse(-27, -66, 13, 12, 0.4, 0, TAU);
    piece(c, b, k, s);
    piece(c, shape('M-7 10C-6 0 -8 -8 -13 -16C-24 -28 -28 -48 -18 -61C-8 -72 12 -70 18 -56C20 -50 20 -45 19 -42C20 -39 26.500 -34 26 -31.500C25.500 -29 20.500 -28.500 17.500 -27C19 -26 19 -24 17.500 -23L6 -14C5 -6 6 2 9 10ZM-17 -58C-10 -52 4 -54 14 -62L13 -63.500C4 -56.500 -8 -55 -16 -60Z'), k, s);
    // Where the hair begins.
    c.strokeStyle = k.edge;
    c.lineWidth = 0.7;
    c.globalAlpha = 0.6;
    c.stroke(shape('M17 -55C8 -52 -3 -47 -6 -35C-8 -28 -12 -24 -17 -23'));
    c.globalAlpha = 1;
    // The eye: open, then a line of lashes.
    const l = k.lid ?? 0;
    c.fillStyle = k.edge;
    c.fill(new Path2D(`M7.500 -40C10 ${-43.6 + l * 5} 15 ${-43.6 + l * 5} 17 -41.500C14 ${-39 + l * 1} 11 ${-38.500 + l * 1} 7.500 -40Z`));
  },
};

/* ------------------------------------------------------------------------------------------------------ people */

interface Build { neck: P; shoulder: P; back: P; arm: number; width: number; size: number; near: P; far: P; hands: readonly [HandPose, HandPose] }
const BUILD: Record<Who, Build> = {
  anselme: { neck: [12, -240], shoulder: [2, -222], back: [12, -222], arm: 44, width: 9.5, size: 1, near: [52, -186], far: [54, -150], hands: ['pinch', 'grip'] },
  pelagie: { neck: [0, -224], shoulder: [-6, -206], back: [10, -204], arm: 42, width: 11, size: 1, near: [58, -176], far: [50, -160], hands: ['pinch', 'rest'] },
  falot: { neck: [8, -214], shoulder: [-6, -196], back: [16, -194], arm: 40, width: 13, size: 1.12, near: [20, -112], far: [58, -120], hands: ['grip', 'rest'] },
  miette: { neck: [2, -100], shoulder: [-4, -90], back: [6, -90], arm: 24, width: 7, size: 0.8, near: [30, -66], far: [32, -62], hands: ['rest', 'rest'] },
  colleur: { neck: [6, -214], shoulder: [-4, -196], back: [12, -194], arm: 42, width: 11, size: 1.05, near: [46, -150], far: [44, -196], hands: ['grip', 'grip'] },
  suzanne: { neck: [0, -224], shoulder: [-4, -204], back: [8, -204], arm: 42, width: 9, size: 0.92, near: [26, -132], far: [30, -190], hands: ['grip', 'grip'] },
};

const LONG = 'M-8 0L8 0C8 40 7 80 5 116L20 122C25 124 26 129 24 130H-8C-10 126 -8 120 -6 114C-8 76 -10 40 -8 0Z';
const BOOT = 'M-15 0L15 0C17 24 14 48 13 66L30 74C36 77 36 84 34 86H-14C-17 78 -14 68 -13 60C-17 40 -18 20 -15 0ZM-13 44H14V46H-13Z';
const STICK = 'M-3.500 0L3.500 0L3 26L16 30C20 32 20 37 18 38H-6C-8 34 -6 28 -4 26Z';
const DANCE = 'M-5 0L6 0C6 14 4 26 3 34L20 41C24 43 23 46 20 46H-5C-7 42 -5 36 -4 32Z';

function body(c: C, who: Who, k: Card, s: number, o: Stance): void {
  const w = o.walk ? o.walk : null;
  const back = w === null ? null : w + Math.PI;
  if (who === 'anselme') {
    if (!o.bust) {
      leg(c, k, s, 4, -130, back, LONG);
      leg(c, k, s, -4, -130, w, LONG);
    }
    // The tail coat, a chain, a bow tie.
    piece(c, shape('M-12 -236C-30 -222 -36 -186 -28 -152C-34 -112 -46 -84 -56 -44L-38 -52L-32 -36C-24 -66 -14 -92 -2 -116L22 -116C27 -150 34 -184 30 -214C28 -230 20 -240 6 -244ZM14 -232L22 -208L16 -178L13 -178L17 -208L10 -231ZM5.6 -161.5A2.4 2.4 0 1 0 10.4 -161.5A2.4 2.4 0 1 0 5.6 -161.5ZM5.6 -145.5A2.4 2.4 0 1 0 10.4 -145.5A2.4 2.4 0 1 0 5.6 -145.5ZM-24 -150C-26 -118 -34 -92 -42 -66L-40 -65C-31 -90 -23 -118 -21 -150Z'), k, s);
    piece(c, shape('M14 -240L30 -248L32 -230L20 -236L10 -226L6 -240Z'), k, s);
  } else if (who === 'pelagie') {
    piece(c, shape('M-22 -156C-42 -122 -80 -64 -90 -8C-76 2 -62 -6 -48 0C-34 6 -20 -4 -6 0C8 6 22 -4 36 0C50 6 64 -4 80 -10C74 -62 46 -120 24 -156ZM-83 -14A3 3 0 1 0 -77 -14A3 3 0 1 0 -83 -14ZM-65 -12A3 3 0 1 0 -59 -12A3 3 0 1 0 -65 -12ZM-47 -9A3 3 0 1 0 -41 -9A3 3 0 1 0 -47 -9ZM-29 -10A3 3 0 1 0 -23 -10A3 3 0 1 0 -29 -10ZM-11 -9A3 3 0 1 0 -5 -9A3 3 0 1 0 -11 -9ZM7 -10A3 3 0 1 0 13 -10A3 3 0 1 0 7 -10ZM25 -9A3 3 0 1 0 31 -9A3 3 0 1 0 25 -9ZM43 -10A3 3 0 1 0 49 -10A3 3 0 1 0 43 -10ZM61 -14A3 3 0 1 0 67 -14A3 3 0 1 0 61 -14ZM-50 -56L-28 -62L-24 -40L-46 -34ZM-46 -53L-43 -38L-28 -42L-31 -57ZM16 -84L36 -80L32 -60L12 -64ZM19 -81L15 -66L29 -63L33 -78Z'), k, s);
    piece(c, shape('M-20 -150C-28 -176 -32 -206 -16 -222L12 -226C28 -220 48 -204 50 -188C50 -172 34 -166 24 -150ZM-22 -156H25V-153.500H-22Z'), k, s);
    // Her tape, round the neck; the scissors at her belt.
    c.strokeStyle = k.edge;
    c.globalAlpha = 0.75;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-8, -224);
    c.bezierCurveTo(14, -206, 30, -196, 26, -160);
    c.stroke();
    c.globalAlpha = 1;
    piece(c, shape('M22 -150L34 -112L30 -110L27 -118L20 -104L17 -106L25 -122L19 -148ZM29 -105A7 7 0 1 0 43 -105A7 7 0 1 0 29 -105ZM32 -105A4 4 0 1 0 40 -105A4 4 0 1 0 32 -105ZM11 -98.5A7 7 0 1 0 25 -98.5A7 7 0 1 0 11 -98.5ZM14 -98.5A4 4 0 1 0 22 -98.5A4 4 0 1 0 14 -98.5Z'), k, s);
  } else if (who === 'falot') {
    if (!o.bust) {
      leg(c, k, s, 18, -86, back, BOOT);
      leg(c, k, s, -10, -86, w, BOOT);
    }
    piece(c, shape('M-26 -212C-50 -200 -56 -160 -44 -120L-50 -74C-30 -66 -8 -72 6 -70C22 -66 44 -68 56 -76L54 -118C66 -146 56 -190 28 -208L6 -218ZM-46 -118H25V-114.500H-46ZM45 -118H56V-114.500H45ZM17 -197A3 3 0 1 0 23 -197A3 3 0 1 0 17 -197ZM21 -177A3 3 0 1 0 27 -177A3 3 0 1 0 21 -177ZM24 -157A3 3 0 1 0 30 -157A3 3 0 1 0 24 -157ZM25 -137A3 3 0 1 0 31 -137A3 3 0 1 0 25 -137ZM39 -187A3 3 0 1 0 45 -187A3 3 0 1 0 39 -187ZM44 -167A3 3 0 1 0 50 -167A3 3 0 1 0 44 -167ZM46 -147A3 3 0 1 0 52 -147A3 3 0 1 0 46 -147ZM27 -116.200A8 8 0 1 0 43 -116.200A8 8 0 1 0 27 -116.200ZM30 -116.200A5 5 0 1 0 40 -116.200A5 5 0 1 0 30 -116.200Z'), k, s);
  } else if (who === 'colleur') {
    if (!o.bust) {
      leg(c, k, s, 12, -88, back, BOOT);
      leg(c, k, s, -10, -88, w, BOOT);
    }
    // A smock, stiff with glue.
    piece(c, shape('M-22 -212C-38 -190 -42 -140 -52 -70L-34 -76L-20 -64L-4 -76L12 -64L26 -76L46 -68C40 -130 38 -180 22 -206L6 -218ZM-34 -106H-10V-88H-34ZM-32 -104V-90H-12V-104ZM10 -196L14 -78H16L13 -196Z'), k, s);
  } else if (who === 'miette') {
    if (!o.bust) {
      leg(c, k, s, 6, -38, back, STICK);
      leg(c, k, s, -6, -38, w, STICK);
    }
    piece(c, shape('M-12 -100C-28 -82 -36 -54 -34 -28C-22 -22 -10 -28 0 -26C10 -22 20 -26 28 -30C28 -56 24 -84 12 -102ZM-24 -42H-6V-30H-24ZM-22 -40V-32H-8V-40ZM10 -80A2 2 0 1 0 14 -80A2 2 0 1 0 10 -80ZM13 -64A2 2 0 1 0 17 -64A2 2 0 1 0 13 -64ZM15 -48A2 2 0 1 0 19 -48A2 2 0 1 0 15 -48Z'), k, s);
  } else {
    if (!o.bust) {
      leg(c, k, s, 6, -46, back, DANCE);
      leg(c, k, s, -7, -46, w, DANCE);
    }
    piece(c, shape('M-14 -222C-28 -204 -28 -176 -20 -154C-32 -110 -46 -72 -52 -34C-34 -28 -14 -34 0 -32C16 -28 34 -34 46 -38C40 -80 28 -120 22 -154C28 -178 26 -206 12 -224ZM-21 -157H23V-154H-21ZM7.5 -201.5A2.5 2.5 0 1 0 12.5 -201.5A2.5 2.5 0 1 0 7.5 -201.5ZM10.5 -181.5A2.5 2.5 0 1 0 15.5 -181.5A2.5 2.5 0 1 0 10.5 -181.5ZM12.5 -133.5A2.5 2.5 0 1 0 17.5 -133.5A2.5 2.5 0 1 0 12.5 -133.5ZM16.5 -109.5A2.5 2.5 0 1 0 21.5 -109.5A2.5 2.5 0 1 0 16.5 -109.5ZM20.5 -85.5A2.5 2.5 0 1 0 25.5 -85.5A2.5 2.5 0 1 0 20.5 -85.5Z'), k, s);
    // The end of her scarf is in the wind.
    const f = Math.sin((o.t ?? 0) * 3) * 6;
    c.fillStyle = k.col;
    c.beginPath();
    c.moveTo(-6, -226);
    c.quadraticCurveTo(-30, -226 + f * 0.4, -58, -212 + f);
    c.lineTo(-54, -200 + f * 1.2);
    c.quadraticCurveTo(-30, -210 + f * 0.3, -8, -208);
    c.fill();
  }
}

const PROPS: Partial<Record<Who, { far?: (c: C, k: Card, s: number, x: number, y: number, t: number) => void; near?: (c: C, k: Card, s: number, x: number, y: number, t: number) => void }>> = {
  anselme: {
    far: (c, k, s, x, y) => {
      c.save();
      c.translate(x + 12, y - 4);
      c.rotate(-0.24);
      piece(c, shape('M-4 -34H32V18H-4ZM8 -39H20V-32H8ZM1 -26V-24H27V-26ZM1 -18V-16H22V-18ZM1 -10V-8H27V-10ZM1 -2V0H18V-2Z'), k, s);
      c.restore();
    },
    near: (c, k, s, x, y, t) => {
      // The watch, open. It says what it always says.
      c.strokeStyle = k.col;
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(x + 14, y - 2);
      c.quadraticCurveTo(x - 6, y + 40, 12, -152);
      c.stroke();
      c.save();
      c.translate(x + 24, y - 16);
      piece(c, shape('M0 -15A14 14 0 1 0 .1 -15ZM0 -11A10 10 0 1 1 -.1 -11ZM-2.500 -21H2.500V-14H-2.500Z'), k, s);
      c.fillStyle = k.edge;
      c.beginPath();
      c.arc(0, -1, 10, 0, TAU);
      c.fill();
      rod(c, k.col, 1.5, [0, -1, 0, -8]);
      const a = Math.floor(t) * (TAU / 12) - 1.2;
      rod(c, k.col, 1, [0, -1, Math.cos(a) * 8, -1 + Math.sin(a) * 8]);
      c.restore();
    },
  },
  pelagie: {
    near: (c, k, _s, x, y, t) => {
      // Needle and thread
      rod(c, k.edge, 1.7, [x + 14, y - 3, x + 34, y - 12]);
      c.strokeStyle = '#d2322a';
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(x + 15, y - 3);
      c.quadraticCurveTo(x + 6, y + 26 + Math.sin(t * 2) * 3, 30, -146);
      c.stroke();
    },
  },
  falot: {
    near: (c, k, s, x, y, t) => {
      // A bucket of sand
      c.save();
      c.translate(x + 4, y + 6);
      c.rotate(Math.sin(t * 1.7) * 0.03);
      c.strokeStyle = k.col;
      c.lineWidth = 2.2;
      c.beginPath();
      c.arc(0, 18, 17, Math.PI, 0);
      c.stroke();
      piece(c, shape('M-20 18H20L15 54H-15ZM-17 25L-16 28H16L17 25Z'), { ...k, col: '#a3241f' }, s);
      c.restore();
    },
  },
  colleur: {
    far: (c, k, s, x, y) => {
      // The long brush.
      c.save();
      c.translate(x + 6, y);
      c.rotate(0.12);
      piece(c, shape('M-2 90V-92H2V90ZM-13 -92H13V-100H-13ZM-15 -100L-12 -126L-6 -118L0 -128L6 -118L12 -126L15 -100Z'), k, s);
      c.restore();
    },
    near: (c, k, s, x, y) => {
      // Rolls of bills, under his arm.
      for (const [dy, a] of [[0, 0.02], [13, -0.05]]) {
        c.save();
        c.translate(x - 12, y + 4 + dy);
        c.rotate(a);
        piece(c, shape('M-52 -7H40A4 7 0 1 1 40 7H-52ZM38 -4A2.500 4 0 1 0 43 0A2.500 4 0 1 0 38 -4Z'), k, s);
        c.restore();
      }
    },
  },
  miette: {
    near: (c, k, s, x, y) => {
      c.save();
      c.translate(x + 8, y - 2);
      c.rotate(-0.2);
      piece(c, shape('M0 0C-8 -8 -20 -8 -28 -4L-26 -30C-18 -34 -8 -32 0 -24C8 -32 18 -34 26 -30L28 -4C20 -8 8 -8 0 0ZM-22 -24L-5 -20V-18L-22 -22ZM-22 -17L-5 -13V-11L-22 -15ZM22 -24L5 -20V-18L22 -22ZM22 -17L5 -13V-11L22 -15Z'), k, s);
      c.restore();
    },
  },
};

/** One of them, feet at (x, y); Anselme is about 330 · s tall. */
export function figure(c: C, who: Who, x: number, y: number, s: number, k0: Card, o: Stance = {}): void {
  const B = BUILD[who];
  const f = o.facing ?? 1;
  const t = o.t ?? 0;
  const k: Card = f === 1 ? k0 : { ...k0, dx: -k0.dx };
  const breath = Math.sin(t * 1.5 + who.length) * 1.1;
  const step = o.walk ? Math.abs(Math.sin(o.walk)) * 5 : 0;
  c.save();
  c.translate(x, y);
  c.scale(s * f, s);
  c.translate(0, -step);
  const far: P = o.far ?? B.far;
  const near: P = o.near ?? B.near;
  const hands = o.hands ?? B.hands;
  const sw = o.walk ? Math.sin(o.walk) * 8 : 0;
  c.save();
  c.rotate(o.lean ?? 0);
  const props = o.props !== false ? PROPS[who] : undefined;
  props?.far?.(c, k, s, far[0], far[1] + breath, t);
  sleeve(c, k, s, B.back, [far[0] - sw, far[1] + breath], B.arm, B.width * 0.92, 1, hands[1], B.size);
  c.restore();
  c.save();
  if (o.lean) {
    // The legs stay where they are.
    c.rotate(o.lean);
  }
  body(c, who, k, s, o);
  c.save();
  c.translate(B.neck[0], B.neck[1] + breath * 0.6);
  c.rotate((o.nod ?? 0) + Math.sin(t * 0.8 + who.length * 2) * 0.02);
  HEADS[who](c, k, s, o.talk ? 0.5 + 0.5 * Math.sin(t * 19) * Math.sin(t * 7.3) : 0, t);
  c.restore();
  props?.near?.(c, k, s, near[0], near[1] + breath, t);
  sleeve(c, k, s, [B.shoulder[0], B.shoulder[1] + breath * 0.5], [near[0] + sw, near[1] + breath], B.arm, B.width, 1, hands[0], B.size);
  c.restore();
  c.restore();
}

/** A head alone, close: the neck at (x, y); about 100 · s tall. */
export function head(c: C, who: Face, x: number, y: number, s: number, k0: Card, o: { facing?: 1 | -1; nod?: number; talk?: boolean; t?: number; /** Eyes shut (young only). */ blind?: number } = {}): void {
  const t = o.t ?? 0;
  const f = o.facing ?? 1;
  c.save();
  c.translate(x, y);
  c.scale(s * f, s);
  c.rotate(o.nod ?? 0);
  if (o.blind) k0 = { ...k0, lid: o.blind };
  HEADS[who](c, f === 1 ? k0 : { ...k0, dx: -k0.dx }, s, o.talk ? 0.5 + 0.5 * Math.sin(t * 19) * Math.sin(t * 7.3) : 0, t);
  c.restore();
}

/* -------------------------------------------------------------------------------------------- the one who crossed */

export interface Walk { arms?: readonly [number, number]; step?: number; lift?: number; wind?: number; nod?: number; t?: number; bare?: boolean; /** The dress and the shoes, when they have a colour. */ dress?: string; shoes?: string }
/** Suzanne at twenty-three, in profile on her rope: feet at (x, y), 270 · s tall. */
export function walker(c: C, k: Card, x: number, y: number, s: number, tilt: number, o: Walk = {}): void {
  const t = o.t ?? 0;
  const wind = o.wind ?? Math.sin(t * 1.4) * 0.6;
  const step = o.step ?? 0.4;
  const lift = o.lift ?? 0;
  const [front, back] = o.arms ?? [0.2, 0.2];
  const shoes: Card = { ...k, col: o.shoes ?? k.col };
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  c.scale(s, s);
  const bone = (x0: number, y0: number, w0: number, x1: number, y1: number, w1: number): void => {
    const a = Math.atan2(y1 - y0, x1 - x0);
    const p = new Path2D();
    p.arc(x0, y0, w0, a + Math.PI / 2, a - Math.PI / 2);
    p.arc(x1, y1, w1, a - Math.PI / 2, a + Math.PI / 2);
    p.closePath();
    piece(c, p, k, s, 'nonzero');
  };
  const leg = (fx: number, up: number, bare: boolean): void => {
    const [kx, ky] = [fx * 0.6 + 7 + up * 0.22, -60 - up * 0.5];
    bone(0, -118, 9, kx, ky, 6);
    bone(kx, ky, 6, fx, -10 - up, 3.4);
    c.save();
    c.translate(fx, -up);
    c.rotate(up ? 0.5 : 0);
    piece(c, shape(bare ? 'M-6 -13H3C6 -7 14 -4 21 -2C23 -1 22 1 20 1H-6C-9 -3 -8 -9 -6 -13Z' : 'M-6 -13H3C6 -6 16 -4 25 -3C28 -2 27 1 24 1H-6C-9 -3 -9 -9 -6 -13Z'), bare ? k : shoes, s);
    c.restore();
  };
  const arm = (side: number, a: number, hand: number): void => {
    const [ex, ey] = [side * (6 + Math.cos(a) * 38), -186 - Math.sin(a) * 38];
    const b = a + 0.22;
    const [hx, hy] = [ex + side * Math.cos(b) * 38, ey - Math.sin(b) * 38];
    bone(side * 4, -186, 6.4, ex, ey, 4.6);
    bone(ex, ey, 4.6, hx, hy, 3);
    c.save();
    c.translate(hx, hy);
    c.scale(side, 1);
    c.rotate(-b + hand);
    piece(c, shape('M-3 -3C3 -5 8 -4 16 -3C18 -2 17 0 15 0L8 1L15 3C16 5 14 6 12 5C6 5 0 4 -3 3Z'), k, s);
    c.restore();
  };
  arm(-1, back, 0.5);
  leg(-6 - step * 24, 0, false);
  leg(6 + step * 26, lift * 32, Boolean(o.bare));
  const h = [0, 1, 2, 3, 4].map((i) => Math.sin(t * 2.1 + i * 1.3) * 3);
  piece(c, new Path2D(`M-9 -206C-17 -196 -15 -176 -10 -158C-24 -132 ${-46 - wind * 10} -100 ${-58 - wind * 16} ${-72 + h[0]}C${-44 - wind * 12} ${-64 + h[1]} ${-34 - wind * 10} ${-74 + h[1]} ${-20 - wind * 8} ${-66 + h[2]}C${-6 - wind * 6} ${-58 + h[2]} ${6 - wind * 5} ${-70 + h[3]} ${20 - wind * 5} ${-64 + h[3]}C${30 - wind * 5} ${-62 + h[4]} ${38 - wind * 6} -70 ${46 - wind * 8} ${-74 + h[4]}C36 -104 20 -132 11 -158C17 -176 18 -194 9 -206ZM-10 -161H11V-158.500H-10ZM${-44 - wind * 11} -82L${-40 - wind * 11} -90L${-36 - wind * 10} -82L${-40 - wind * 11} -76ZM${-14 - wind * 7} -78L${-10 - wind * 7} -86L${-6 - wind * 6} -78L${-10 - wind * 7} -72ZM${18 - wind * 5} -78L${22 - wind * 5} -86L${26 - wind * 5} -78L${22 - wind * 5} -72Z`), { ...k, col: o.dress ?? k.col }, s);
  c.save();
  c.translate(1, -204);
  c.scale(0.6, 0.6);
  c.rotate(o.nod ?? 0);
  HEADS.young(c, k, s * 0.6, 0, t);
  c.restore();
  arm(1, front, 0.3);
  c.restore();
}
