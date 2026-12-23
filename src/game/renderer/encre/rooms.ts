// The small rooms inside the walls. The station is drawn in section: where a wall is thick enough, the cut
// shows who lived there. Everything is at Nova's scale (a person is about 84 px tall) and nobody is up.

import { Brush, type Mat } from '../brush';
import { arcPts, box, curvePts, hatch, line, mix, noise1, shape, stroke, strokePath, type Ctx, type Page, type Pt, type Rng } from './ink';

interface Pen {
  c: Ctx;
  r: Rng;
  ink: string;
  /** Paper of this room (a little darker than the page, so the playfield stays the lightest thing). */
  paper: string;
  pale: string;
}

type Thing = { w: number; h: number; hang?: boolean; draw: (p: Pen, x: number, y: number, w: number, h: number) => void };

const L = (p: Pen, x0: number, y0: number, x1: number, y1: number, w = 2.2) => line(p.c, x0, y0, x1, y1, w, p.ink, p.r, { taper: 0.06, wob: 0.7 });
const S = (p: Pen, pts: readonly Pt[], w = 2.2) => stroke(p.c, pts, w, p.ink, p.r, { taper: 0.1, wob: 0.6 });
const B = (p: Pen, x: number, y: number, w: number, h: number, fill: string | null = p.pale, lw = 2.2) => box(p.c, x, y, w, h, fill, lw, p.ink, p.r, 1.5);
const lines = (p: Pen, x: number, y: number, w: number, h: number, a: number, gap: number, k = 1.4) =>
  hatch(p.c, x, y, x + w, y + h, a, gap, k, p.ink, p.r, () => 0.8, { step: 6, wob: 0.6, lift: 0.04 });

/** Everything stands on (x, y) = left end of its foot on the floor; hanging things hang from it. */
const THINGS: Record<string, Thing> = {
  bed: {
    w: 118, h: 60,
    draw: (p, x, y) => {
      L(p, x + 2, y - 52, x + 2, y, 4);
      L(p, x + 114, y - 34, x + 114, y, 4);
      B(p, x + 4, y - 26, 108, 12, p.ink, 1);
      // Somebody under the blanket.
      shape(p.c, [[x + 32, y - 26], [x + 40, y - 42], [x + 60, y - 45], [x + 88, y - 38], [x + 108, y - 33], [x + 111, y - 18], [x + 32, y - 17]], p.pale, 2.4, p.ink, p.r);
      lines(p, x + 66, y - 36, 42, 17, 1.1, 6, 1.6);
      p.c.fillStyle = p.pale;
      p.c.beginPath();
      p.c.ellipse(x + 20, y - 32, 14, 7, -0.12, 0, 7);
      p.c.fill();
      S(p, arcPts(x + 20, y - 32, 14, 7, -3.3, 2.6), 2);
      S(p, arcPts(x + 25, y - 38, 7.5, 7.5, -3.5, 0.9), 2.2);
    },
  },
  bunk: {
    w: 104, h: 122,
    draw: (p, x, y) => {
      L(p, x + 2, y - 120, x + 2, y, 4);
      L(p, x + 100, y - 120, x + 100, y, 4);
      for (const k of [22, 80]) {
        B(p, x + 3, y - k - 10, 96, 10, p.ink, 1);
        shape(p.c, [[x + 30, y - k - 9], [x + 38, y - k - 25], [x + 70, y - k - 24], [x + 97, y - k - 16], [x + 97, y - k - 9]], p.pale, 2.2, p.ink, p.r);
        S(p, arcPts(x + 20, y - k - 18, 9, 8, -3.4, 1.5), 2.2);
      }
      for (let i = 1; i < 6; i++) L(p, x + 86, y - i * 17, x + 100, y - i * 17, 2);
    },
  },
  table: {
    w: 116, h: 60,
    draw: (p, x, y) => {
      B(p, x + 14, y - 46, 88, 6, p.ink, 1);
      L(p, x + 24, y - 42, x + 20, y, 3);
      L(p, x + 92, y - 42, x + 96, y, 3);
      // Two bowls, one stool pushed back.
      S(p, arcPts(x + 38, y - 54, 9, 8, 0, Math.PI), 2.2);
      L(p, x + 28, y - 54, x + 48, y - 54, 2);
      S(p, arcPts(x + 76, y - 54, 9, 8, 0, Math.PI), 2.2);
      L(p, x + 66, y - 54, x + 86, y - 54, 2);
      B(p, x - 2, y - 27, 20, 4, p.ink, 1);
      L(p, x + 1, y - 24, x - 1, y, 2.4);
      L(p, x + 14, y - 24, x + 17, y, 2.4);
    },
  },
  shelves: {
    w: 84, h: 112,
    draw: (p, x, y) => {
      B(p, x, y - 110, 82, 110, p.pale, 3);
      for (let i = 0; i < 4; i++) {
        const sy = y - 5 - i * 26;
        L(p, x, sy, x + 82, sy, 2.6);
        let q = x + 5;
        while (q < x + 70) {
          const w = p.r.range(5, 13);
          const h = p.r.range(10, 20);
          if (p.r.chance(0.24)) {
            q += w + 6;
            continue;
          }
          if (p.r.chance(0.5)) {
            p.c.fillStyle = p.ink;
            p.c.fillRect(q, sy - h, w, h);
          } else B(p, q, sy - h, w, h, null, 1.6);
          q += w + p.r.range(1, 5);
        }
      }
    },
  },
  stove: {
    w: 64, h: 140,
    draw: (p, x, y, _w, h) => {
      B(p, x + 4, y - 56, 54, 48, p.ink, 2);
      L(p, x + 10, y - 8, x + 8, y, 4);
      L(p, x + 52, y - 8, x + 55, y, 4);
      p.c.fillStyle = p.pale;
      p.c.fillRect(x + 14, y - 42, 32, 16);
      lines(p, x + 14, y - 42, 32, 16, 1.57, 5, 2);
      p.c.fillStyle = p.ink;
      p.c.fillRect(x + 22, y - h + 1, 13, h - 56);
      L(p, x + 17, y - 78, x + 40, y - 78, 3);
      // A kettle nobody took off.
      S(p, arcPts(x + 46, y - 66, 9, 9, -3.3, 0.2), 2.4);
      L(p, x + 36, y - 60, x + 57, y - 60, 5);
    },
  },
  bath: {
    w: 108, h: 60,
    draw: (p, x, y) => {
      shape(p.c, [[x + 4, y - 44], [x + 104, y - 44], [x + 98, y - 18], [x + 86, y - 8], [x + 20, y - 8], [x + 9, y - 18]], p.pale, 2.8, p.ink, p.r);
      L(p, x + 24, y - 8, x + 20, y, 4);
      L(p, x + 84, y - 8, x + 88, y, 4);
      S(p, curvePts([[x + 98, y - 44], [x + 100, y - 74], [x + 82, y - 74], [x + 82, y - 62]]), 3);
      lines(p, x + 58, y - 38, 38, 26, 1.2, 7, 1.4);
    },
  },
  desk: {
    w: 112, h: 92,
    draw: (p, x, y) => {
      B(p, x, y - 44, 92, 5, p.ink, 1);
      B(p, x + 58, y - 40, 30, 40, p.pale, 2);
      for (const k of [12, 25]) L(p, x + 60, y - 40 + k, x + 86, y - 40 + k, 1.8);
      L(p, x + 5, y - 40, x + 3, y, 3);
      // The lamp is still on.
      S(p, [[x + 14, y - 46], [x + 10, y - 66], [x + 28, y - 80]], 2.4);
      shape(p.c, [[x + 24, y - 88], [x + 40, y - 78], [x + 32, y - 68], [x + 18, y - 78]], p.ink, 1, p.ink, p.r);
      p.c.fillStyle = p.pale;
      p.c.beginPath();
      p.c.moveTo(x + 34, y - 68);
      p.c.lineTo(x + 60, y - 47);
      p.c.lineTo(x + 28, y - 47);
      p.c.fill();
      shape(p.c, [[x + 40, y - 49], [x + 58, y - 51], [x + 60, y - 47], [x + 42, y - 46]], p.pale, 1.4, p.ink, p.r);
      S(p, [[x + 98, y - 54], [x + 99, y - 24]], 3);
      L(p, x + 84, y - 25, x + 104, y - 25, 3.4);
      L(p, x + 102, y - 24, x + 106, y, 2.6);
      L(p, x + 88, y - 24, x + 86, y, 2.6);
    },
  },
  coats: {
    w: 92, h: 70, hang: true,
    draw: (p, x, y) => {
      L(p, x, y + 22, x + 90, y + 22, 3.4);
      for (let i = 0; i < 4; i++) {
        const q = x + 11 + i * 22;
        L(p, q, y + 17, q, y + 28, 2);
        // The last hook is empty.
        if (i === 3) continue;
        const f = i === 1 ? p.ink : p.pale;
        const d = p.r.range(40, 52);
        shape(p.c, [[q - 3, y + 27], [q + 4, y + 27], [q + 9, y + 36], [q + 10, y + d + 22], [q - 9, y + d + 24], [q - 8, y + 36]], f, 2.2, p.ink, p.r);
        if (i !== 1) L(p, q, y + 30, q + 1, y + d + 18, 1.5);
      }
    },
  },
  ladder: {
    w: 34, h: 999,
    draw: (p, x, y, _w, h) => {
      L(p, x + 5, y - h, x + 5, y, 3);
      L(p, x + 27, y - h, x + 27, y, 3);
      for (let k = 12; k < h; k += 15) L(p, x + 5, y - k, x + 27, y - k, 2.2);
    },
  },
  crates: {
    w: 92, h: 76,
    draw: (p, x, y) => {
      B(p, x, y - 40, 44, 40, p.pale, 2.6);
      S(p, [[x + 2, y - 38], [x + 42, y - 2]], 2);
      S(p, [[x + 42, y - 38], [x + 2, y - 2]], 2);
      B(p, x + 48, y - 32, 38, 32, p.ink, 2);
      B(p, x + 12, y - 70, 34, 29, p.pale, 2.4);
      lines(p, x + 12, y - 70, 34, 29, 1.57, 7, 1.5);
    },
  },
  pods: {
    w: 128, h: 118,
    draw: (p, x, y) => {
      // Marionettes put away for the night, each on its peg, strings wound round the cross.
      const b = new Brush(p.c, 'encre', { ink: p.ink, paper: p.pale }, 1.1);
      const W: Mat = ['#ffffff', 'W', 'p'];
      const K: Mat = ['#000000', 'K', 'k'];
      B(p, x, y - 118, 126, 7, p.ink, 1);
      for (let i = 0; i < 3; i++) {
        const q = x + 21 + i * 42;
        const k = i === 1 ? 6 : 0;
        const lean = [0.07, -0.05, 0.1][i];
        L(p, q, y - 112, q, y - 104 + k, 2.4);
        b.at(q, y - 102 + k, lean * 2, 1, () => { b.solid(W, [-16, -2.4, 16, -2.4, 16, 2.4, -16, 2.4], { shade: 0 }); });
        for (const [dx, y1] of [[-13, 40], [0, 9], [13, 44]]) S(p, [[q + dx, y - 101 + k], [q + dx * 0.9 + 1, y - 96 + k + y1 * 0.5], [q + dx * 0.86, y - 97 + k + y1]], 0.9);
        b.at(q, y - 74 + k, lean, 1, () => {
          // Legs first, then what it was dressed as: a queen, a soldier, a crow.
          for (const s of [-1, 1]) { b.limb(W, [s * 4, 30, 2.6, s * 5.4, 42, 2.4, s * 4.4, 54, 2.2], { shade: 0 }); b.blob(K, [s * 2, 53, s * 7, 52, s * 11, 57, s * 2, 58], { shade: 0 }); }
          for (const s of [-1, 1]) { b.limb(W, [s * 8, 12, 2.6, s * 13, 24, 2.4, s * 11.4, 36, 2], { shade: 0 }); b.egg(W, s * 11.2, 39, 2.8, 3.2, 0, { shade: 0 }); }
          if (i === 0) { b.blob(K, [-7, 9, 7, 9, 9, 20, 17, 41, 0, 45, -17, 41, -9, 20], { shade: 0 }); b.stroke([-14, 36, 0, 40, 14, 36], 1.6, p.pale); b.stroke([0, 12, 0, 34], 1.4, p.pale); }
          else if (i === 1) { b.solid(W, [-9, 9, 9, 9, 10, 33, -10, 33], { shade: 3 }); b.stroke([-8, 10, 8, 32], 2.6, p.ink); for (let n = 0; n < 3; n++) b.dot(p.ink, 5, 13 + n * 6, 1.3); }
          else { b.blob(K, [-8, 8, 8, 8, 14, 26, 11, 38, 11, 38, 6, 33, 4, 40, 4, 40, 0, 34, -4, 40, -4, 40, -6, 33, -11, 38, -11, 38, -14, 26], { shade: 0 }); }
          b.egg(i === 2 ? K : W, 0, 0, 9, 9.6, 0, { shade: i === 2 ? 0 : 2.6 });
          const c = i === 2 ? p.pale : p.ink;
          for (const s of [-1, 1]) b.stroke([s * 5.6, -0.6, s * 3.6, 1, s * 1.8, -0.6], 1.3, c);
          if (i === 0) { b.solid(W, [-8, -7, -9, -16, -4, -11, 0, -18, 4, -11, 9, -16, 8, -7], { shade: 0 }); b.dot(p.ink, 0, 5, 1.4); }
          else if (i === 1) { b.solid(K, [-9, -6, 9, -6, 8, -21, -8, -21], { shade: 0 }); b.stroke([-5, 4.6, 0, 3, 5, 4.6], 1.8, c); }
          else b.solid(W, [-3.4, 1.6, 3.4, 1.6, 0, 14], { shade: 0 });
        });
      }
    },
  },
  cabinet: {
    w: 96, h: 104,
    draw: (p, x, y) => {
      B(p, x, y - 102, 94, 102, p.ink, 2);
      p.c.fillStyle = p.pale;
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 5; j++) {
          const open = i === 2 && j === 1;
          p.c.fillRect(x + 6 + i * 22, y - 97 + j * 19.5, 17, 14.5);
          if (open) p.c.fillRect(x + 4 + i * 22, y - 92 + j * 19.5, 21, 16);
          p.c.fillStyle = p.ink;
          p.c.fillRect(x + 12 + i * 22, y - 91 + j * 19.5, 5, 3);
          p.c.fillStyle = p.pale;
        }
    },
  },
  plant: {
    w: 50, h: 88,
    draw: (p, x, y) => {
      shape(p.c, [[x + 10, y - 26], [x + 40, y - 26], [x + 35, y], [x + 15, y]], p.ink, 2, p.ink, p.r);
      for (let i = 0; i < 7; i++) {
        const a = -2.75 + i * 0.4;
        const len = p.r.range(34, 58);
        const ex = x + 25 + Math.cos(a) * len * 0.62;
        const ey = y - 28 + Math.sin(a) * len;
        S(p, curvePts([[x + 25, y - 26], [x + 25 + Math.cos(a) * 6, ey - 6], [ex, ey]]), 3.4);
      }
    },
  },
  tank: {
    w: 78, h: 124,
    draw: (p, x, y) => {
      const out: Pt[] = [[x + 6, y - 8], [x + 6, y - 92], ...arcPts(x + 37, y - 92, 31, 22, Math.PI, Math.PI * 2, 12), [x + 68, y - 8]];
      shape(p.c, out, p.pale, 3, p.ink, p.r);
      hatch(p.c, x + 34, y - 110, x + 67, y - 9, 0.05, 6, 3.6, p.ink, p.r, (qx) => (qx - x - 36) / 32, { step: 5, wob: 0.4 });
      L(p, x + 6, y - 30, x + 68, y - 30, 2.4);
      L(p, x + 6, y - 84, x + 68, y - 84, 2.4);
      L(p, x + 14, y - 8, x + 12, y, 4);
      L(p, x + 60, y - 8, x + 62, y, 4);
      S(p, arcPts(x + 22, y - 58, 8, 8, 0, 6.3), 2);
      L(p, x + 22, y - 58, x + 26, y - 63, 1.8);
    },
  },
  rope: {
    w: 62, h: 78, hang: true,
    draw: (p, x, y) => {
      L(p, x + 30, y, x + 30, y + 16, 3);
      for (let i = 0; i < 4; i++) S(p, arcPts(x + 30, y + 40 + i, 14 + i * 3.6, 24 + i * 3, -1.6, 4.6), 2.4);
      S(p, curvePts([[x + 40, y + 60], [x + 48, y + 74], [x + 42, y + 88]]), 2.6);
    },
  },
  lamp: {
    w: 60, h: 40, hang: true,
    draw: (p, x, y) => {
      L(p, x + 30, y, x + 30, y + 20, 2);
      shape(p.c, [[x + 22, y + 20], [x + 38, y + 20], [x + 48, y + 34], [x + 12, y + 34]], p.ink, 1.5, p.ink, p.r);
    },
  },
  wash: {
    w: 124, h: 60, hang: true,
    draw: (p, x, y) => {
      S(p, curvePts([[x, y + 12], [x + 62, y + 30], [x + 124, y + 12]]), 1.8);
      for (const [q, w, h, f] of [[14, 22, 34, 0], [44, 16, 26, 1], [68, 24, 40, 0], [99, 12, 20, 1]] as const) {
        const t = y + 20 + Math.sin(((q + 8) / 124) * Math.PI) * 5;
        shape(p.c, [[x + q, t], [x + q + w, t], [x + q + w - 1, t + h], [x + q + 1, t + h + 2]], f ? p.ink : p.pale, 2, p.ink, p.r);
      }
    },
  },
  stairs: {
    w: 128, h: 999,
    draw: (p, x, y, w, h) => {
      const n = Math.max(4, Math.round(h / 17));
      const pts: Pt[] = [[x, y]];
      for (let i = 0; i < n; i++) {
        pts.push([x + (w * i) / n, y - (h * (i + 1)) / n]);
        pts.push([x + (w * (i + 1)) / n, y - (h * (i + 1)) / n]);
      }
      pts.push([x + w, y]);
      p.c.fillStyle = p.ink;
      p.c.beginPath();
      p.c.moveTo(x, y);
      for (const q of pts) p.c.lineTo(q[0], q[1]);
      p.c.fill();
      p.c.fillStyle = p.paper;
      p.c.beginPath();
      p.c.moveTo(x + w * 0.42, y);
      p.c.lineTo(x + w - 5, y - h * 0.6);
      p.c.lineTo(x + w - 5, y);
      p.c.fill();
      for (let i = 1; i < n; i += 2) L(p, x + (w * i) / n + 5, y - (h * i) / n - 12, x + (w * i) / n + 5, y - (h * i) / n - 40, 1.8);
      S(p, [[x + 4, y - 42], [x + w - 6, y - h - 22]], 2.6);
    },
  },
  pipes: {
    w: 90, h: 999,
    draw: (p, x, y, w, h) => {
      for (let i = 0; i < 3; i++) {
        const q = x + 10 + i * 26;
        const t = 6 + (i % 2) * 6;
        B(p, q, y - h, t, h, p.pale, 2.2);
        lines(p, q + t * 0.5, y - h, t * 0.5, h, 0, 5, 1.8);
        const k = y - h * (0.3 + 0.2 * i);
        B(p, q - 3, k, t + 6, 8, p.ink, 1);
      }
      S(p, arcPts(x + 18 + 26, y - h * 0.62, 11, 11, 0, 6.3), 2.8);
      L(p, x + 33, y - h * 0.62, x + 55, y - h * 0.62, 2);
      void w;
    },
  },
  telescope: {
    w: 96, h: 100,
    draw: (p, x, y) => {
      L(p, x + 46, y - 48, x + 26, y, 3);
      L(p, x + 46, y - 48, x + 66, y, 3);
      L(p, x + 46, y - 48, x + 48, y, 2.4);
      shape(p.c, [[x + 14, y - 38], [x + 20, y - 28], [x + 90, y - 78], [x + 80, y - 94]], p.pale, 2.8, p.ink, p.r);
      L(p, x + 56, y - 74, x + 64, y - 60, 2.4);
      lines(p, x + 26, y - 60, 56, 26, 0.95, 6, 1.2);
    },
  },
};

const SETS: Record<number, string[]> = {
  0: ['bed', 'stove', 'coats', 'crates', 'bunk', 'ladder', 'table', 'rope', 'lamp'],
  1: ['desk', 'shelves', 'tank', 'cabinet', 'plant', 'table', 'lamp', 'pipes', 'coats'],
  2: ['pods', 'tank', 'pods', 'bunk', 'coats', 'lamp'],
  3: ['stove', 'table', 'pipes', 'tank', 'bath', 'wash', 'stairs', 'bunk', 'lamp'],
  4: ['bunk', 'telescope', 'desk', 'plant', 'rope', 'wash', 'lamp', 'bed'],
  5: ['stove', 'pipes', 'crates', 'coats', 'bath', 'tank'],
  6: ['pipes', 'tank', 'desk', 'cabinet', 'coats', 'lamp'],
  7: ['shelves', 'cabinet', 'desk', 'shelves', 'lamp', 'bed'],
  8: ['bed', 'plant', 'table', 'lamp', 'shelves'],
  9: ['tank', 'pipes', 'bath', 'crates', 'rope'],
  10: ['rope', 'crates', 'bed', 'table', 'wash', 'coats', 'stairs', 'lamp', 'plant'],
  11: ['telescope', 'desk', 'shelves', 'bed', 'lamp'],
};

/** Draws one small room cut open in the wall. `lit` 0..1: how much of the paper is left. */
export function drawChamber(c: Ctx, page: Page, zone: number, x: number, y: number, w: number, h: number, lit: number, r: Rng): void {
  const paper = mix(page.paper, page.ink, 0.12 + (1 - lit) * 0.34);
  const p: Pen = { c, r, ink: page.ink, paper, pale: mix(page.paper, page.ink, 0.04 + (1 - lit) * 0.3) };
  c.save();
  c.fillStyle = paper;
  c.beginPath();
  // The cut is not quite square: the hand again.
  const j = () => r.range(-1.6, 1.6);
  c.moveTo(x + j(), y + j());
  c.lineTo(x + w + j(), y + j());
  c.lineTo(x + w + j(), y + h + j());
  c.lineTo(x + j(), y + h + j());
  c.closePath();
  c.fill();
  c.clip();

  // Light falls from one side; the far corner closes under hatching.
  const side = r.chance(0.5) ? 1 : -1;
  const seed = r.int(0, 9999);
  hatch(c, x, y, x + w, y + h, 0.95 * side, 7.5, 5.2, p.ink, r, (qx, qy) => {
    const u = side > 0 ? (qx - x) / w : 1 - (qx - x) / w;
    const v = (qy - y) / h;
    return (u * 1.25 - 0.55 + (0.35 - v) * 0.7 + noise1(qx * 0.012, seed) * 0.2) * (1.1 - lit * 0.35);
  }, { step: 7 });

  const set = SETS[zone] ?? SETS[0];
  let q = x + r.range(8, 20);
  const used = new Set<string>();
  let guard = 0;
  while (q < x + w - 34 && guard++ < 14) {
    const id = r.pick(set);
    const t = THINGS[id];
    if (used.has(id) || t.w > x + w - q - 4 || (t.h < 900 && t.h > h - 6)) {
      if (guard > 9) q += 26;
      continue;
    }
    used.add(id);
    t.draw(p, q, t.hang ? y : y + h, t.w, t.h >= 900 ? h : Math.max(t.h, id === 'stove' ? h : 0));
    q += t.w + (t.hang ? -t.w * 0.55 : r.range(6, 26));
  }
  c.restore();
  // Floor line, thicker: things stand on it.
  c.fillStyle = page.ink;
  c.beginPath();
  strokePath(c, [[x - 2, y + h - 1], [x + w + 2, y + h - 1]], 4, r, { taper: 0, wob: 0.6 });
  c.fill();
}
