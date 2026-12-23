// What Nova has on (doublure/wardrobe.ts), drawn once for her three selves: the lampshade, the washer and the brush girl
// all have a head about 15 across the middle. Here (0, 0) is the middle of that head and she looks to the right.

import type { CostumeId } from '../doublure/wardrobe';
import type { GameStyle } from '../style';
import type { Brush, Mat } from './brush';
import { Rig } from './parts';

type C = CanvasRenderingContext2D;

const WHITE: Mat = ['#fff6e2', 'W', 'p'];
const BLACK: Mat = ['#221a26', 'K', 'k'];
const RED: Mat = ['#c4281c', 'R', 'r'];
const GOLD: Mat = ['#e6b23c', 'B', 'p'];
const FUR: Mat = ['#f3e2c0', 'W', 'p'];

export interface Air {
  /** Seconds. */
  t: number;
  /** -1..1: she goes forward (+) or backs. */
  wind: number;
  /** -1..1: she rises (-) or falls (+). */
  fall: number;
  /** She is behind the set. */
  behind?: boolean;
}

const star = (r: number, n = 5, k = 0.45): number[] => {
  const p: number[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
    p.push(Math.cos(a) * r * (i % 2 ? k : 1), Math.sin(a) * r * (i % 2 ? k : 1));
  }
  return p;
};
const pleats = (b: Brush, m: Mat, rx: number, ry: number, n: number): void => {
  const p: number[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2;
    p.push(Math.cos(a) * rx * (i % 2 ? 0.84 : 1), Math.sin(a) * ry * (i % 2 ? 0.8 : 1));
  }
  b.blob(m, p, { shade: 1.6, line: 0.8 });
  for (let i = 0; i < n; i++) { const a = ((i * 2 + 1) / (n * 2)) * Math.PI * 2; b.stroke([Math.cos(a) * rx * 0.45, Math.sin(a) * ry * 0.45, Math.cos(a) * rx * 0.8, Math.sin(a) * ry * 0.76], 0.9, b.dark, 0.4); }
};
/** Cloth that hangs from her neck and lags behind her. */
function cape(b: Brush, m: Mat, { t, wind, fall }: Air): readonly [number, number, number, number] {
  const go = Math.max(0, wind);
  const up = Math.max(0, fall);
  const w = (k: number): number => Math.sin(t * (4 + go * 9) + k) * (1 + go * 2.4);
  // Hem: from its front corner to its back one.
  const [fx, fy] = [13 - go * 13, 35 - go * 3 - up * 10 + w(0) * 0.5];
  const [bx, by] = [-21 - go * 20, 35 - go * 22 - up * 26 + w(2)];
  const p = [-6, 11, -6, 11, 7, 11, 7, 11, 10 - go * 7, 22 - go * 2 - up * 3, fx, fy, fx, fy, (fx * 2 + bx) / 3, (fy * 2 + by) / 3 - 2.4 + w(3), (fx + bx * 2) / 3, (fy + by * 2) / 3 + 1.6 + w(4), bx, by, bx, by, -14 - go * 6, 20 - go * 9 - up * 11 + w(1) * 0.5];
  if (b.look !== 'theatre') b.blob(['#000', 'W', 'p'], p.map((v, i) => (i % 2 ? 22 + (v - 22) * 1.12 : -4 + (v + 4) * 1.13)), { shade: 0, line: 0 });
  b.blob(m, p, { shade: 4, rim: 1 });
  const fold = b.look === 'theatre' ? 'rgba(20,6,10,0.4)' : m[1] === 'K' ? b.paper : b.dark;
  for (const u of [0.3, 0.66]) b.stroke([-5 + 9 * (1 - u), 14, -9 + 14 * (1 - u) - go * 8, 23 - go * 3 - up * 6, bx + (fx - bx) * (1 - u), by + (fy - by) * (1 - u) - 3], 1.2, fold, 0.2);
  return [fx, fy, bx, by];
}

/** `behind`: what goes on before she is drawn. */
export function drawCostume(c: C, look: GameStyle, id: CostumeId, behind: boolean, air: Air, pen: Brush): void {
  if (look === 'neon') return;
  // The hair of the brush girl is higher than an enamel shade; her chin is too.
  const top = look === 'encre' ? -3 : 0;
  const chin = look === 'encre' ? 13.6 : look === 'affiche' ? 15.6 : 14.4;
  const rig = new Rig(c, look, `robe.${id}`, false, 2.2);
  const { t, wind, fall } = air;
  const nod = -wind * 0.05 + fall * 0.05;
  if (id === 'casque' && !behind) {
    rig.pin('casque', [24, 24, 24, 8], (b) => {
      b.blob(GOLD, [-17, 0, -16.5, -9, -9, -18, 2, -20, 12, -16, 17, -8, 17, 0], { shade: 5, rim: 1.8 });
      b.blob(GOLD, [-13, -10, -10, -20, 1, -25, 11, -21, 14, -12, 9, -17, 0, -20, -8, -16], { shade: 2.4 });
      b.blob(GOLD, [-23, 3, -17, -2, 0, -4, 16, -2, 23, 2, 18, 4.4, 0, 1.6, -17, 5], { shade: 1.8 });
      b.solid(RED, [3, -15, 13, -14, 12.4, -5, 8, -1.6, 3.4, -5.4], { shade: 1.6 });
      b.mark(WHITE, [6, -11, 10, -11, 8, -6]);
    }, 0.5, -9 + top, nod);
  }
  if (id === 'pelote' && !behind) {
    rig.pin('pelote', [22, 26, 22, 6], (b) => {
      for (const [x, y, m] of [[-9, -21, WHITE], [-1, -25, GOLD], [8, -21, WHITE], [14, -14, BLACK]] as const) { b.stroke([x * 0.5, -8, x, y], 1.3, b.dark, 0.8); b.egg(m, x, y, 2.6, 2.6, 0, { shade: 0.8, line: 0.8 }); }
      b.blob(RED, [-15, 0, -16, -8, -9, -15, 0, -15.6, 9, -15, 16, -8, 15, 0, 0, 2.6], { shade: 4.4, rim: 1.4 });
      for (const x of [-9, -3, 4, 10]) b.stroke([x * 0.3, -15, x, -8, x * 1.1, 0.6], 1.2, b.look === 'theatre' ? '#7a1812' : b.dark, 0.2);
      b.blob(['#4c7a4a', 'K', 'k'], [-7, -14, -2, -17, 0, -20, 2, -17, 7, -14, 1, -13], { shade: 1, line: 0.8 });
    }, 0, -11 + top, nod - 0.12);
  }
  if (id === 'cocotte' && !behind) {
    rig.pin('cocotte', [28, 30, 28, 8], (b) => {
      const p = b.solid(WHITE, [-22, 0, 2, -27, 23, 1.5], { shade: 4, rim: 1.4 });
      b.inside(p, () => { for (let i = 0; i < 6; i++) b.stroke([-20 + i * 1.5, -5 - i * 3.6, 24, -4 - i * 3.6], 0.9, b.look === 'theatre' ? '#7d766e' : b.dark, 0.1); });
      const q = b.solid(WHITE, [-24, 3, -22, -5.6, 24, -4, 25, 4], { shade: 1.2 });
      b.inside(q, () => { b.c.fillStyle = b.dark; b.c.font = '8.4px "League Gothic", sans-serif'; b.c.textAlign = 'center'; b.c.fillText('HIER SOIR, HÉLAS', 1, 2.6); });
      b.stroke([2, -27, 3, -6], 1.2, b.dark, 0.2);
    }, 0, -10.5 + top, nod - 0.05);
  }
  if (id === 'antennes') {
    if (behind) {
      const f = Math.sin(t * (8 + Math.abs(fall) * 26)) * 0.24;
      for (const s of [0, 1]) rig.pin('aile', [36, 26, 8, 12], (b) => {
        b.blob(['#e2bd80', 'W', 'p'], [2, 4, -10, -10, -24, -21, -33, -19, -33, -19, -29, -13, -32, -6, -32, -6, -25, -3, -26, 5, -14, 8], { shade: 4, rim: 1 });
        b.egg(RED, -21, -9, 4.6, 4.6, 0, { shade: 1, line: 0.8 }); b.dot(b.dark, -21, -9, 2);
      }, -3 + s * 3, 17, f + s * 0.4 - 0.2 - wind * 0.12, 0.82);
    } else {
      rig.pin('fourrure', [20, 10, 20, 12], (b) => {
        const p: number[] = [];
        for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; p.push(Math.cos(a) * 15 * (i % 2 ? 0.8 : 1.06), Math.sin(a) * 6.4 * (i % 2 ? 0.72 : 1.08)); }
        b.solid(FUR, p, { shade: 2, rim: 0.8 });
      }, 0, chin, 0, 0.9, 0.72);
      for (const s of [-1, 1]) rig.pin('antenne', [8, 24, 18, 4], (b) => {
        b.stroke([0, 0, 2, -11, 11, -18], 2.4, b.dark, 0.5);
        for (let i = 0; i < 5; i++) { const u = 0.3 + i * 0.16; b.stroke([u * 10, -4 - u * 15, u * 10 - 3, -10 - u * 13], 1.5, b.dark, 0.5); b.stroke([u * 10, -4 - u * 15, u * 10 + 5, -2 - u * 13], 1.5, b.dark, 0.5); }
      }, s * 4, -12 + top * 0.3, Math.sin(t * 5 + s) * 0.08 - wind * 0.3 - fall * 0.2, s, 1);
    }
  }
  if (id === 'critique' && !behind) {
    const weeps = Boolean(air.behind);
    pen.stroke([-15, -6, 0, -13.6, 14, -8], 2, pen.color(RED), 0.8);
    rig.pin(weeps ? 'pleure' : 'rit', [20, 20, 20, 20], (b) => {
      const m: Mat = weeps ? ['#bccbe0', 'W', 'p'] : WHITE;
      const p = b.blob(m, [-11, -11, 0, -14, 11, -11, 12, -2, 7, 10, 0, 14, -7, 10, -12, -2], { shade: 3, rim: 1 });
      b.inside(p, () => b.mark(GOLD, [-14, -16, 14, -16, 13, -10, 0, -6.6, -13, -10]));
      for (const s of [-1, 1]) b.stroke(weeps ? [s * 2.6, -3.4, s * 5.4, -1.6, s * 8.6, -1] : [s * 2.4, -1, s * 5.4, -4.4, s * 8.6, -1.6], 2.1, b.dark, 0.4);
      b.blob(BLACK, weeps ? [-6, 9, 0, 4, 6, 9, 0, 6.6] : [-6.6, 4, 0, 6, 6.6, 4, 0, 10.6], { shade: 0, line: 0.5 });
      if (weeps) b.dot('#5aa6c8', 6, 3, 1.4, 2.2);
    }, -11.5, -9 + top, -0.42 + nod, look === 'encre' ? 0.8 : 0.94);
  }
  if (id === 'couronne') {
    if (behind) {
      cape(pen, RED, air);
    } else {
      rig.pin('hermine', [18, 8, 18, 10], (b) => { b.blob(WHITE, [-13, -3, 0, -4, 13, -3, 14, 3, 0, 5.4, -14, 3], { shade: 1.8 }); for (const x of [-9, -3, 4, 10]) b.mark(BLACK, [x - 1, -1.6, x + 1, -1.6, x, 2.6]); }, 0, chin, 0, 0.8, 0.76);
      rig.pin('couronne', [18, 24, 18, 6], (b) => {
        b.solid(GOLD, [-13, 0, -15.6, -15, -8, -7.6, -4.4, -18, 0, -8.4, 4.8, -18, 8.4, -7.6, 15.6, -14.6, 13, 0, 0, 2.4], { shade: 3.4, rim: 1.2 });
        for (const [x, y] of [[-15.6, -16], [-4.4, -19], [4.8, -19], [15.6, -15.6]]) b.egg(WHITE, x, y, 2.3, 2.3, 0, { shade: 0.6, line: 0.8 });
        b.solid(RED, [-3, -4.6, 0, -7.4, 3, -4.6, 0, -1.6], { shade: 0.6, line: 0.8 });
        b.stroke([-12, -1.4, 0, 0.8, 12, -1.4], 1.1, b.dark, 0.6);
      }, 0.6, -12 + top, nod - 0.08);
    }
  }
  if (id === 'suzanne') {
    if (behind) {
      // The two ends of the belt.
      for (const k of [0, 1]) { const x = -5 - Math.max(0, wind) * (14 + k * 6); const y = 34 - Math.max(0, wind) * (10 + k * 3) - Math.max(0, fall) * 24 + Math.sin(t * 9 + k * 2) * 2; pen.limb(k ? GOLD : RED, [-3, 22, 2.4, (x - 4) / 2, (22 + y) / 2 + 1, 2.8, x - k * 4, y, 3.2], { shade: 0.6, line: 0.9 }); }
    } else {
      rig.pin('fraise', [22, 10, 22, 10], (b) => pleats(b, WHITE, 18, 6.6, 11), 0, chin, nod, 0.92, 0.72);
      rig.pin('bandeau', [22, 34, 22, 6], (b) => {
        // A plume, and the headband with its star.
        b.blob(WHITE, [-4, -2, -9, -12, -8, -23, -1, -31, 8, -31, 8, -31, 4, -26, 7, -20, 3, -17, 5, -10, 1, -2], { shade: 3, rim: 1.2 });
        b.stroke([-1.6, -3, -2.6, -15, 5, -29], 1.2, b.dark, 0.3);
        b.limb(RED, [-14.6, 1.6, 4.4, 0, -3, 5, 14.6, 0.6, 4.4], { shade: 1.2 });
        b.at(3, -1.6, 0, 1, () => { b.solid(GOLD, star(6.8), { shade: 1.4, line: 0.9 }); });
      }, 0, -9.6 + top * 0.7, nod);
    }
  }
  if (id === 'vedette') {
    if (behind) {
      const [fx, fy, bx, by] = cape(pen, BLACK, air);
      for (let i = 0; i < 9; i++) if (Math.sin(t * 3 + i * 2) > -0.3) { const u = 0.12 + ((i * 0.37) % 1) * 0.76; const v = 0.35 + ((i * 0.61) % 1) * 0.5; pen.dot(look === 'theatre' ? '#ffe48c' : look === 'affiche' ? '#ffffff' : '#f6eedb', (fx + (bx - fx) * u) * v, 12 + (fy + (by - fy) * u - 12) * v, 1.2); }
    }
    else {
      rig.pin('gibus', [22, 32, 22, 8], (b) => {
        const p = b.solid(BLACK, [-11, 0, -12.6, -24, 12.6, -24, 11, 0], { shade: 4, rim: 1.6 });
        b.inside(p, () => { b.mark(RED, [-14, -8, 14, -8, 14, -1, -14, -1]); for (let i = 0; i < 12; i++) b.dot(b.look === 'theatre' ? '#ffe48c' : b.look === 'affiche' ? '#ffffff' : '#f6eedb', -9 + ((i * 7) % 19), -21 + ((i * 5) % 12), 0.9); });
        b.egg(BLACK, 0, -24, 12.6, 2.8, 0, { shade: 0 });
        b.blob(BLACK, [-20, -2, 0, -1, 20, -2, 19, 2.4, 0, 4, -19, 2.4], { shade: 1.4, rim: 1 });
        b.at(3, -9, 0.1, 1, () => { b.solid(GOLD, star(7.6), { shade: 1.6, line: 0.9 }); });
      }, 1, -10.6 + top, nod - 0.1);
    }
  }
  rig.show();
}
