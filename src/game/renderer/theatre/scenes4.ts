// The sets of the fourth chapter, The Flying Act. She wants to go out, and the theatre has only journeys to offer: up in
// a machine, under the sea, to the Moon, on a trapeze… each set a little nearer to a street that is painted as well.

import { mix, rgba } from './gels';
import type { Shop } from './pieces';
import { G, ground, spread, type SetScene } from './scene';
import { at, bird, flatWindow, line, painted, pendant, pipe, placed, rope, ticket, word } from './shelf';

const TAU = Math.PI * 2;
type C = string;

/* ------------------------------------------------------------------ what one leaves with */

/** Little flags along a line. */
function bunting(s: Shop, x0: number, y0: number, x1: number, y1: number, sag = 46, cols: readonly C[] = ['#d0503e', '#f0dcae', '#4f8a8a', '#e0ac4a']): void {
  const n = Math.max(4, Math.round(Math.abs(x1 - x0) / 46));
  const p = (u: number): [number, number] => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * sag];
  s.pen([...p(0), ...p(0.25), ...p(0.5), ...p(0.75), ...p(1)], 3.4, 0.9, '#efe2c4');
  for (let i = 0; i < n; i++) {
    const [x, y] = p((i + 0.5) / n);
    s.board(cols[i % cols.length], [x - 15, y, x + 15, y, x + 1, y + 34], { shade: 3, far: 0.35 });
  }
}
/** Bulbs along a line, lit. */
function bulbs(s: Shop, x0: number, y0: number, x1: number, y1: number, n: number, sag = 0): void {
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    const [x, y] = [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * sag];
    s.glow(x, y, 34, '255,220,140', 0.5);
    s.b.egg([i % 3 ? '#ffe6a4' : '#ffb87a', 'W', 'p'], x, y, 7, 8, 0, { shade: 1.5, line: 0.7 });
  }
}
/** Somebody of card, sitting: a passenger. */
function sitter(s: Shop, x: number, y: number, k: number, coat: C, hat: C, left = false): void {
  const m = left ? -1 : 1;
  const p = (l: number[]): number[] => l.map((v, i) => (i % 2 ? y + v * k : x + v * k * m));
  s.b.limb(s.mat(mix(coat, '#1c1526', 0.35)), [...at(x, y, 1, [0, -8 * k]), 12 * k, x + 24 * k * m, y - 6 * k, 10 * k, x + 30 * k * m, y + 24 * k, 7 * k], { shade: 3 });
  s.shape(coat, p([-20, 2, -24, -30, -14, -56, 8, -58, 18, -34, 18, 0]), { shade: 6 * k, far: 0.4 });
  s.b.egg(s.mat('#f0cfa8'), x + 2 * k * m, y - 74 * k, 17 * k, 18 * k, 0, { shade: 4 });
  s.b.dot(s.ink(0.9), x + 10 * k * m, y - 76 * k, 2.6 * k);
  s.pen(p([6, -66, 11, -64, 15, -67]), 2.6 * k, 0.7);
  s.shape(hat, p([-24, -82, -18, -90, -14, -106, 12, -106, 16, -90, 26, -82, 0, -79]), { shade: 4 * k, far: 0.3 });
  s.b.limb(s.mat(coat), [...at(x, y, 1, [2 * k * m, -44 * k]), 8 * k, x + 20 * k * m, y - 30 * k, 6 * k, x + 32 * k * m, y - 42 * k, 5 * k], { shade: 2 });
}
/** An umbrella, open; it holds up whoever holds it. */
function umbrella(s: Shop, x: number, y: number, k: number, c: C): void {
  s.pen(at(x, y, k, [0, -58, 1, 0, 0, 50, 8, 60, 16, 52]), 5 * k, 0.95, '#8a5b3c');
  const p: number[] = [-84, -14];
  for (let i = 0; i <= 10; i++) p.push(Math.cos(Math.PI * (1 + i / 10)) * 84, -14 + Math.sin(Math.PI * (1 + i / 10)) * 62);
  for (let i = 4; i > 0; i--) p.push(-84 + i * 42 - 21, -26, -84 + (i - 1) * 42, -14);
  s.board(c, at(x, y, k, p), { shade: 9 * k, far: 0.4 });
  for (const q of [-42, 0, 42]) s.pen(at(x, y, k, [q, -16, q * 0.72, -46, 0, -76]), 3 * k, 0.42);
  s.b.limb(s.mat('#d9a441'), [x, y - 76 * k, 3 * k, x, y - 90 * k, 2 * k], { shade: 0 });
}
/** A lantern of folded paper. */
function lantern(s: Shop, x: number, y: number, k: number, c: C): void {
  s.glow(x, y, 100 * k, '255,190,110', 0.55);
  s.b.egg([mix(c, '#fff0b8', 0.3), 'W', 'p'], x, y, 38 * k, 46 * k, 0, { shade: 8 * k });
  for (const q of [-26, -9, 9, 26]) s.pen(at(x, y, k, [-Math.sqrt(1 - (q / 46) ** 2) * 37, q, 0, q + 6, Math.sqrt(1 - (q / 46) ** 2) * 37, q]), 2.6 * k, 0.32);
  for (const q of [-1, 1]) s.rect('#5a2c2c', x - 16 * k, y + q * 46 * k - 5 * k, 32 * k, 10 * k, { shade: 2, far: 0.2 });
  for (const q of [-7, 0, 7]) s.pen(at(x, y, k, [q, 50, q * 1.2, 74]), 3 * k, 0.9, '#e0ac4a');
}
/** A fish, whoever its tailor. */
function fish(s: Shop, x: number, y: number, k: number, c: C, belt: C, left = false): void {
  const m = left ? -1 : 1;
  const p = (l: number[]): number[] => l.map((v, i) => (i % 2 ? y + v * k : x + v * k * m));
  s.board(belt, p([-46, 0, -88, -34, -78, 0, -88, 34]), { shade: 5 * k, far: 0.5 });
  s.shape(belt, p([-14, -28, 0, -56, 28, -50, 26, -26]), { shade: 4 * k, far: 0.4 });
  s.shape(c, p([-52, 0, -30, -26, 8, -36, 46, -22, 66, 0, 46, 24, 8, 34, -30, 24]), { shade: 9 * k, far: 0.5 });
  for (const q of [-20, 2, 24]) s.b.blob(s.mat(belt), p([q - 6, -27, q + 4, -30, q + 8, 0, q + 4, 27, q - 6, 25, q - 1, 0]), { shade: 2, line: 0.5 });
  s.b.egg(s.mat('#f8f0dc'), x + 48 * k * m, y - 6 * k, 8 * k, 8 * k, 0, { shade: 1, line: 0.6 });
  s.b.dot(s.ink(0.95), x + 50 * k * m, y - 6 * k, 4 * k);
  s.pen(p([56, 10, 50, 13, 46, 11]), 3 * k, 0.8);
}
/** Weed that has been ironed. */
function weed(s: Shop, x: number, y: number, h: number, c: C): void {
  const l: number[] = [];
  const r: number[] = [];
  for (let i = 0; i <= 8; i++) {
    const v = i / 8;
    const q = Math.sin(v * 9 + x) * 18 * v;
    l.push(x + q - 17 * (1 - v * 0.8), y - h * v);
    r.unshift(x + q + 17 * (1 - v * 0.8), y - h * v);
  }
  const rr: number[] = [];
  for (let i = 0; i < r.length; i += 2) rr.push(r[i], r[i + 1]);
  s.shape(c, [...l, ...rr], { shade: 6 });
}
/** A felt hat that has left its head. */
function hat(s: Shop, x: number, y: number, k: number, c: C, band: C, kind: number): void {
  if (kind === 0) {
    s.board(c, at(x, y, k, [-26, -4, -30, -58, 30, -58, 26, -4]), { shade: 7 * k, far: 0.3 });
    s.board(band, at(x, y, k, [-27, -4, -28, -18, 28, -18, 27, -4]), { shade: 2, flat: true });
  } else {
    s.shape(c, at(x, y, k, [-30, -2, -30, -26, -14, -42, 14, -42, 30, -26, 30, -2]), { shade: 7 * k, far: 0.3 });
    s.board(band, at(x, y, k, [-30, -2, -31, -14, 31, -14, 30, -2]), { shade: 2, flat: true });
  }
  s.shape(kind === 2 ? band : c, at(x, y, k, [-54, -4, -40, -9, 0, -7, 40, -9, 54, -4, 40, 5, 0, 8, -40, 5]), { shade: 3 * k, far: 0.3 });
}
/** A bucket of fire service red, on its hook. */
function onHook(s: Shop, x: number, y: number, t: string): void {
  s.b.egg(s.mat('#8a5b3c'), x, y - 100, 7, 7, 0, { shade: 1 });
  s.bucket(x, y, 1, '#c4483a', t);
}
/** A hose, wound flat on its drum. */
function reel(s: Shop, x: number, y: number, r: number): void {
  s.b.egg(s.mat('#b8402f'), x, y, r, r, 0, { shade: r * 0.12 });
  for (let i = 1; i < 6; i++) s.b.stroke(Array.from({ length: 30 }, (_, q) => (q % 2 ? y + Math.sin(((q >> 1) / 14) * TAU) * r * (0.94 - i * 0.12) : x + Math.cos(((q >> 1) / 14) * TAU) * r * (0.94 - i * 0.12))), r * 0.1, s.col(i % 2 ? '#e6d3a4' : '#cdb684'), 0.95);
  s.b.egg(s.mat('#d9a441'), x, y, r * 0.2, r * 0.2, 0, { shade: 3 });
  s.b.stroke([x + r * 0.82, y + r * 0.3, x + r * 1.05, y + r * 0.9, x + r * 0.9, y + r * 1.6], r * 0.13, s.col('#e6d3a4'), 0.95);
  s.board('#d9a441', [x + r * 0.8, y + r * 1.55, x + r, y + r * 1.55, x + r * 0.96, y + r * 2, x + r * 0.84, y + r * 2], { shade: 3, far: 0.4 });
}
/** The way out, says the arrow. */
function wayOut(s: Shop, x: number, y: number, k = 1, turn = 0): void {
  s.g.save();
  s.g.translate(x, y);
  s.g.rotate(turn);
  s.glow(0, 0, 190 * k, '150,240,190', 0.32);
  s.board('#2f8a62', at(0, 0, k, [-96, -32, 64, -32, 64, -52, 112, 0, 64, 52, 64, 32, -96, 32]), { shade: 6, far: 0.5 });
  word(s, 'SORTIE', -10 * k, 2, 50 * k, 1, '#f6f4dc');
  s.g.restore();
}
/** Falling things: `n` of them, drawn by `one` at (x, y) turned by a. Nothing is remembered from one frame to the next. */
function fall(g: CanvasRenderingContext2D, t: number, n: number, x0: number, w: number, y0: number, h: number, speed: number, drift: number, one: (i: number) => void): void {
  for (let i = 0; i < n; i++) {
    const u = (t * speed * (1 + (i % 4) * 0.16) + i * 0.618) % 1;
    const q = (i * 0.754 + u * drift) % 1;
    g.save();
    g.globalAlpha = Math.min(1, u * 8, (1 - u) * 8);
    g.translate(x0 + (q < 0 ? q + 1 : q) * w + Math.sin(t * 1.3 + i * 2.1) * 16, y0 + u * h);
    g.rotate(Math.sin(t * 1.7 + i) * 0.9 + i);
    one(i);
    g.restore();
  }
}
const leaf = (g: CanvasRenderingContext2D, r: number, c: string): void => {
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(-r, 0);
  g.quadraticCurveTo(0, -r * 0.8, r, 0);
  g.quadraticCurveTo(0, r * 0.8, -r, 0);
  g.fill();
};

/* ------------------------------------------------------------------ the rooms */

export const SCENES_4: Record<string, SetScene> = {
  /* 1. The hangar of the flying machines. Not one has ever gone further than the wings. */
  pw_f1_apesanteur: {
    gel: G('#2c4a68', '#ffe2a4', '#182a40', '#ecd9b4', '#9a8a80', '#cfc4b4'),
    finish: 'iron',
    floor: 12,
    top: 2,
    *back(s) {
      s.cloth('#4a84a8', '#f4cf94', 0, 80, 760, 0.8);
      yield;
      for (const [x, y, k] of [[-0.3, 90, 1.1], [0.12, 150, 0.8], [0.36, 80, 1.2]] as const) s.cloud(x * s.W, s.top + y, k, '#e8e4d8');
      yield;
      s.roofs(s.floor + 60, '#7a94a4', 250, 120, { lit: 0.2, far: 0.4 });
    },
    *near(s) {
      const { W, floor, top } = s;
      ground(s, '#5a5a5e');
      s.board('#6d5a4c', [-W / 2 - 10, top + 6, 0, top - 60, W / 2 + 10, top + 6, W / 2 + 10, top + 30, 0, top - 30, -W / 2 - 10, top + 30], { shade: 5 });
      yield;
      // A bath with wings; it was to cross the Channel.
      const x = 0.3 * W;
      const y = floor - 60;
      s.board('#8a5b3c', [x - 100, y + 74, x - 60, y + 10, x - 44, y + 10, x - 76, y + 74], { shade: 4 });
      s.board('#8a5b3c', [x + 100, y + 74, x + 60, y + 10, x + 44, y + 10, x + 76, y + 74], { shade: 4 });
      s.shape('#efe6d2', [x - 132, y - 74, x - 120, y - 10, x - 70, y + 22, x + 70, y + 22, x + 124, y - 14, x + 146, y - 92, x + 118, y - 74], { shade: 13 });
      s.shape('#d0503e', [x - 10, y - 50, x - 60, y - 130, x - 150, y - 176, x - 196, y - 160, x - 150, y - 128, x - 160, y - 108, x - 112, y - 98, x - 110, y - 76, x - 60, y - 66], { shade: 9 });
      for (const q of [[-20, -56, -90, -118, -178, -158], [-24, -54, -90, -96, -150, -110]]) s.pen(q.map((v, i) => (i % 2 ? y + v : x + v)), 5, 0.5);
      ticket(s, x + 40, y - 22, 'MANCHE, 3e ESSAI', 0.04, 24);
      yield;
      s.crate(-0.44 * W, floor + 20, 130, 100, 'HÉLICES');
      s.crate(-0.36 * W, floor + 20, 96, 76, 'PLUMES', '#a8785a');
      s.ladder(0.13 * W, floor + 20, 330, 60);
    },
    live({ g, t, floor, top, W, gel }) {
      // The bicycle that nearly flies, and darts folded out of old programmes.
      const y = top + (floor - top) * 0.44 + Math.sin(t * 1.2) * 14;
      const flap = Math.sin(t * 3.4);
      placed(g, -0.08 * W, y, Math.sin(t * 0.8) * 0.05, () => {
        for (const m of [-1, 1]) {
          g.save();
          g.translate(-6, -40);
          g.rotate(m * 0.16 - 0.1);
          g.scale(1, m * (0.62 + flap * 0.32));
          painted(g, 'wing', 360, 220, gel, (s) => {
            s.shape('#f0dcae', [10, 6, -40, -70, -130, -98, -168, -84, -140, -56, -150, -34, -108, -30, -100, -8, -54, -4], { shade: 9, far: 0.3 });
            for (const q of [[0, 0, -70, -58, -152, -82], [0, 2, -70, -34, -136, -36], [0, 4, -50, -14, -94, -12]]) s.pen(q, 4, 0.55);
          });
          g.restore();
        }
        painted(g, 'bike', 330, 260, gel, (s) => {
          for (const q of [-78, 78]) {
            s.b.stroke(Array.from({ length: 34 }, (_, i) => (i % 2 ? 60 + Math.sin(((i >> 1) / 16) * TAU) * 50 : q + Math.cos(((i >> 1) / 16) * TAU) * 50)), 7, s.col('#2a2430'), 0.95);
            for (let i = 0; i < 9; i++) s.pen([q, 60, q + Math.cos((i / 9) * TAU) * 47, 60 + Math.sin((i / 9) * TAU) * 47], 2, 0.6);
          }
          for (const l of [[-78, 60, -30, -10, 46, -14], [-30, -10, 4, 62, -78, 60], [4, 62, 46, -14, 78, 60]]) s.b.stroke(l, 8, s.col('#c4483a'), 0.95);
          s.b.stroke([46, -14, 50, -36, 74, -40], 7, s.col('#d9a441'), 0.95);
          sitter(s, -30, -14, 0.92, '#4f7a8a', '#8a5b3c');
        });
      });
      for (let i = 0; i < 4; i++) {
        const u = (t * 0.05 + i * 0.27) % 1;
        placed(g, (0.6 - u * 1.2) * W, top + 90 + i * 62 + Math.sin(u * 14 + i) * 26, Math.cos(u * 14 + i) * -0.12, () => painted(g, 'dart', 110, 60, gel, (s) => {
          s.board('#f6ecd4', [-46, 6, 44, -18, 20, 14], { shade: 3, far: 0.3 });
          s.board('#e0d0ac', [-46, 6, 20, 14, 2, 26], { shade: 2, far: 0.2 });
        }));
      }
    },
  },

  /* 2. Under the sea, on threads. One swims in it all the same. */
  pw_f8_slalom: {
    gel: G('#0e4a58', '#b8f0d8', '#082c38', '#d8dcc4', '#6a8a88', '#a8c4b8'),
    finish: 'stone',
    floor: 16,
    top: 1,
    *back(s) {
      s.cloth('#1c7484', '#7fcfc0', 0, -260, 900, 0.9);
      yield;
      const { g, W, top, floor } = s;
      for (let i = 0; i < 7; i++) {
        const x = -W / 2 + ((i + 0.4) / 7) * W;
        g.fillStyle = 'rgba(220,255,236,0.09)';
        g.beginPath();
        g.moveTo(x, top - 60);
        g.lineTo(x + 70 + i * 6, top - 60);
        g.lineTo(x + 230, floor + 60);
        g.lineTo(x + 60, floor + 60);
        g.fill();
      }
      yield;
      yield* spread(s, 11, (x, i) => weed(s, x, floor + 60, 260 + ((i * 83) % 260), i % 2 ? '#2f7a6c' : '#3f8a86'));
    },
    *near(s) {
      const { W, floor } = s;
      ground(s, '#8a8a72');
      s.shape('#d8c08c', [-W / 2 - 40, floor + 80, -W / 2 - 40, floor - 10, -0.3 * W, floor - 40, -0.05 * W, floor, 0.2 * W, floor - 46, W / 2 + 40, floor - 6, W / 2 + 40, floor + 80], { shade: 9 });
      yield;
      for (const [u, h, c] of [[-0.42, 360, '#4a9a78'], [-0.38, 250, '#6ab08a'], [0.03, 300, '#4a9a78'], [0.4, 410, '#5aa484'], [0.44, 260, '#3f8a72']] as const) {
        weed(s, u * W, floor + 10, h, c);
        yield;
      }
      // Coral, which was a pair of gloves; an anchorless wreck; a chest.
      for (const [u, c] of [[-0.18, '#e07a5a'], [0.27, '#d9608a']] as const) {
        const x = u * W;
        for (const [a, h] of [[-0.6, 90], [-0.25, 130], [0.08, 150], [0.4, 116], [0.72, 80]] as const) s.b.limb(s.mat(c), [x + a * 20, floor - 6, 17, x + a * 70, floor - h * 0.6, 14, x + a * 84, floor - h, 12], { shade: 5 });
        yield;
      }
      const x = 0.11 * W;
      s.rect('#8a5b3c', x - 60, floor - 62, 120, 66, { shade: 7 });
      s.shape('#a06c48', [x - 66, floor - 62, x - 66, floor - 62, x - 60, floor - 104, x, floor - 122, x + 60, floor - 104, x + 66, floor - 62, x + 66, floor - 62], { shade: 7 });
      s.glow(x, floor - 66, 90, '255,220,120', 0.6);
      for (let i = 0; i < 8; i++) s.b.egg(s.mat('#f0c84a'), x - 46 + i * 13, floor - 64 - (i % 3) * 5, 9, 7, 0, { shade: 1, line: 0.6 });
    },
    live({ g, t, floor, top, W, gel }) {
      // The shoal, and one large person who does not hurry.
      for (let i = 0; i < 11; i++) {
        const left = i % 3 === 0;
        const u = (t * (0.018 + (i % 4) * 0.007) + i * 0.173) % 1;
        const k = 0.5 + (i % 3) * 0.16;
        placed(g, (left ? 0.55 - u * 1.1 : u * 1.1 - 0.55) * W, top + 80 + ((i * 137) % 560) + Math.sin(t * 1.1 + i * 2) * 16, Math.sin(t * 2.4 + i) * 0.07, () => {
          g.strokeStyle = 'rgba(232,250,240,0.3)';
          g.lineWidth = 1.6;
          g.beginPath();
          g.moveTo(0, -30 * k);
          g.lineTo(0, -900);
          g.stroke();
          g.scale(left ? -k : k, k);
          const [a, b] = [['#e8903e', '#f6ecd4'], ['#d9608a', '#f0c84a'], ['#f0c84a', '#3f6a8a'], ['#6ac0b4', '#e07a5a']][i % 4];
          painted(g, `fish|${i % 4}`, 210, 140, gel, (s) => fish(s, 6, 6, 1, a, b));
        });
      }
      const x = Math.sin(t * 0.08) * W * 0.34;
      placed(g, x, top + (floor - top) * 0.36 + Math.sin(t * 0.7) * 18, Math.sin(t * 0.7 + 1) * 0.04, () => {
        if (Math.cos(t * 0.08) < 0) g.scale(-1, 1);
        painted(g, 'diver', 260, 300, gel, (s) => {
          s.pen([-4, -92, -30, -126, -14, -148], 8, 0.9, '#d9a86a');
          s.shape('#c98a52', [-52, 66, -56, -10, -34, -42, 32, -42, 50, -8, 44, 66], { shade: 11 });
          for (const q of [-26, 24]) s.b.limb(s.mat('#a86c40'), [q, 60, 21, q * 1.3 - 10, 104, 18, q * 1.5 - 26, 128, 15], { shade: 5 });
          s.b.limb(s.mat('#c98a52'), [40, -18, 17, 76, -2, 14, 104, -30, 12], { shade: 4 });
          s.b.egg(s.mat('#d9a441'), 0, -64, 42, 40, 0, { shade: 9 });
          s.b.egg([s.col('#1f4a58'), 'B', 'p'], 13, -64, 24, 23, 0, { shade: 4 });
          s.b.dot('#f8f0dc', 6, -68, 4.5);
          s.b.dot('#f8f0dc', 22, -68, 4.5);
          s.b.dot('#17101a', 7, -67, 2.4);
          s.b.dot('#17101a', 23, -67, 2.4);
          s.board('#8a5b3c', [-48, 8, 48, 8, 48, 24, -48, 24], { shade: 3, far: 0.3 });
        });
      });
      g.strokeStyle = 'rgba(226,255,242,0.6)';
      g.lineWidth = 2.4;
      for (let i = 0; i < 16; i++) {
        const u = (t * 0.11 + i * 0.29) % 1;
        g.beginPath();
        g.arc(-0.42 * W + ((i * 0.618) % 1) * 0.84 * W + Math.sin(t * 2 + i) * 8, floor - 20 - u * (floor - top - 40), 4 + (i % 4) * 2.4, 0, 7);
        g.stroke();
      }
    },
  },

  /* 3. The Moon, as it was before anybody went. */
  pw_f50_nuages: {
    gel: G('#241c48', '#ffd79a', '#120e2a', '#e6d2bc', '#8a7896', '#c0b0bc'),
    finish: 'panel',
    floor: 16,
    top: 2,
    *back(s) {
      s.cloth('#2e2462', '#8a5a94', 0, 80, 900, 0.6);
      yield;
      const { W, top, floor, rnd } = s;
      for (let i = 0; i < 60; i++) s.b.dot(rgba('#fff2cc', 0.3 + rnd() * 0.6), -W / 2 + rnd() * W, top - 40 + rnd() * (floor - top), 1.6 + rnd() * 3);
      yield;
      for (const [u, v, r, a, b] of [[-0.34, 0.3, 74, '#c4705a', '#e8b478'], [0.36, 0.2, 54, '#5a9a94', '#c4dcb4'], [0.12, 0.62, 40, '#d9a441', '#f0dca4']] as const) {
        const [x, y] = [u * W, top + (floor - top) * v];
        s.wire(x, y - r);
        const p = s.b.egg(s.mat(a), x, y, r, r, 0, { shade: r * 0.2 });
        s.b.inside(p, () => {
          for (const q of [-0.5, 0.04, 0.5]) s.b.blob(s.mat(b), [x - r * 1.1, y + q * r, x, y + q * r + 12, x + r * 1.1, y + q * r - 4, x + r * 1.1, y + q * r + 14, x, y + q * r + 28, x - r * 1.1, y + q * r + 16], { shade: 0, line: 0.4 });
        });
        if (r > 60) s.b.stroke([x - r * 1.7, y + r * 0.42, x - r, y + r * 0.5, x, y + r * 0.34, x + r, y - r * 0.02, x + r * 1.7, y - r * 0.42], 11, s.col('#f0dca4'), 0.95);
        yield;
      }
    },
    *near(s) {
      const { W, floor, top } = s;
      // The Moon itself: it has a rocket in it, and takes it well.
      const [x, y, r] = [0.02 * W, top + (floor - top) * 0.5, 210];
      s.glow(x, y, r * 2.4, '255,236,180', 0.55);
      for (const q of [-90, 90]) s.wire(x + q, y - r * 0.9, 4);
      const disc = s.b.egg(s.mat('#f4e4b4'), x, y, r, r, 0, { shade: 30 });
      yield;
      s.b.inside(disc, () => {
        for (const [a, b, q] of [[-0.6, -0.5, 0.17], [0.12, -0.74, 0.12], [-0.72, 0.36, 0.13], [0.6, 0.62, 0.18], [-0.12, 0.82, 0.1]] as const) s.b.egg(s.mat('#dcc48a'), x + a * r, y + b * r, q * r, q * r * 0.8, 0, { shade: 5, line: 0.6 });
        s.b.egg(s.mat('#fffaf0'), x - r * 0.36, y - r * 0.12, 30, 25, 0, { shade: 3 });
        s.b.dot(s.ink(0.95), x - r * 0.33, y - r * 0.09, 12);
        s.pen([x - r * 0.56, y - r * 0.32, x - r * 0.36, y - r * 0.4, x - r * 0.18, y - r * 0.3], 9, 0.75);
        s.pen([x - r * 0.04, y - r * 0.02, x + r * 0.03, y + r * 0.2, x - r * 0.1, y + r * 0.24], 8, 0.6);
        s.b.mark(s.ink(0.9), [x - r * 0.42, y + r * 0.42, x - r * 0.1, y + r * 0.52, x + r * 0.3, y + r * 0.4, x + r * 0.08, y + r * 0.66, x - r * 0.24, y + r * 0.64]);
        s.b.dot('rgba(224,120,80,0.32)', x - r * 0.62, y + r * 0.2, 28);
      });
      yield;
      s.g.save();
      s.g.translate(x + r * 0.4, y - r * 0.2);
      s.g.rotate(0.7);
      s.shape('#c9a24a', [-36, 14, -40, -92, -26, -150, 26, -150, 40, -92, 36, 14], { shade: 10 });
      for (const q of [-30, -80]) s.pen([-37, q, 0, q + 6, 37, q], 6, 0.65);
      s.b.egg([s.col('#2a4a68'), 'B', 'p'], 0, -108, 15, 15, 0, { shade: 3 });
      for (const m of [-1, 1]) s.board('#c4483a', [m * 28, -148, m * 72, -190, m * 62, -128, m * 38, -108], { shade: 5 });
      s.g.restore();
      yield;
      for (let i = 0; i < 16; i++) s.star((-0.46 + ((i * 0.618) % 1) * 0.92) * W, top + 60 + ((i * 157) % 520), 12 + (i % 3) * 7);
      yield;
      for (const [u, k, c] of [[-0.32, 2, '#d8d0e0'], [0.26, 1.7, '#cbbfd6'], [0.44, 1.3, '#e4dce4'], [-0.47, 1.4, '#cbbfd6']] as const) s.cloud(u * W, floor - 60, k, c);
    },
    live({ g, t, top, floor, W, gel }) {
      // Small worlds going round the big one.
      const y = top + (floor - top) * 0.5;
      for (let i = 0; i < 4; i++) {
        const a = t * (0.32 - i * 0.05) + i * 1.9;
        const x = 0.02 * W + Math.cos(a) * (330 + i * 190);
        const v = y + Math.sin(a) * (60 + i * 26);
        placed(g, x, v, 0, () => {
          const k = 0.8 + Math.sin(a) * 0.18;
          g.scale(k, k);
          painted(g, `world|${i}`, 120, 120, gel, (s) => {
            s.b.egg(s.mat(['#d0603e', '#6ab0a4', '#e0b24a', '#9a7ac0'][i]), 0, 0, 34 - i * 3, 34 - i * 3, 0, { shade: 9 });
            if (i === 2) s.b.stroke([-52, 16, -26, 20, 0, 12, 30, -4, 52, -18], 7, s.col('#f6e8c0'), 0.95);
            else s.b.dot(rgba('#fff2d0', 0.5), -10, -12, 7);
          });
        });
      }
    },
  },

  /* 4. The beach. It is always half past two there, and always windy. */
  pw_f3_courant: {
    gel: G('#3f8cb4', '#fff0be', '#235a7c', '#f0dcae', '#a89478', '#d8ccb0'),
    finish: 'hull',
    floor: 14,
    top: 2,
    *back(s) {
      s.cloth('#58aed0', '#f0e4b4', 100, 60, 800, 0.8);
      yield;
      s.cloud(-0.24 * s.W, s.top + 80, 1.2, '#f6f2e6');
      s.cloud(0.2 * s.W, s.top + 60, 0.9, '#f0ece0');
      yield;
      s.wave(s.floor - 110, '#3f92ac', 170, 34, 0);
      s.wave(s.floor - 50, '#58a8b4', 200, 36, 70);
      yield;
      // Sails, on their way out
      for (const [u, k] of [[-0.3, 1], [0.05, 0.7], [0.33, 0.85]] as const) {
        s.board('#fbf4e2', at(u * s.W, s.floor - 126, k, [-4, -8, -4, -112, -58, -8]), { shade: 5, far: 0.4 });
        s.board('#d0503e', at(u * s.W, s.floor - 126, k, [6, -8, 6, -92, 44, -8]), { shade: 4, far: 0.4 });
        s.shape('#7a4c34', at(u * s.W, s.floor - 126, k, [-62, -4, 52, -4, 36, 20, -46, 20]), { shade: 4, far: 0.4 });
      }
    },
    *near(s) {
      const { W, floor } = s;
      ground(s, '#a88a5c');
      s.shape('#ecd098', [-W / 2 - 40, floor + 80, -W / 2 - 40, floor - 24, -0.26 * W, floor - 62, 0, floor - 14, 0.25 * W, floor - 50, W / 2 + 40, floor - 20, W / 2 + 40, floor + 80], { shade: 9 });
      yield;
      // Bathing huts
      for (const [u, c] of [[-0.42, '#4f8a9a'], [-0.34, '#d0503e'], [0.4, '#e0ac4a']] as const) {
        const x = u * W;
        s.rect('#f6ecd4', x - 46, floor - 190, 92, 170, { shade: 6 });
        for (const q of [-34, -2, 30]) s.rect(c, x + q - 6, floor - 188, 15, 166, { flat: true, shade: 2, rim: 0, line: 0.5 });
        s.board(c, [x - 58, floor - 186, x, floor - 244, x + 58, floor - 186], { shade: 6 });
        s.rect('#33405c', x - 19, floor - 130, 38, 112, { flat: true, shade: 4 });
        yield;
      }
      // Deck chairs, a sandcastle
      for (const [u, c] of [[-0.14, '#4f8a9a'], [0.22, '#d0503e']] as const) {
        const x = u * W;
        s.b.limb(s.mat('#b98a58'), [x - 60, floor - 14, 7, x + 44, floor - 132, 6], { shade: 2 });
        s.b.limb(s.mat('#b98a58'), [x + 40, floor - 14, 7, x - 26, floor - 78, 6], { shade: 2 });
        s.shape(c, [x + 40, floor - 136, x + 54, floor - 128, x + 14, floor - 66, x - 40, floor - 40, x - 62, floor - 46, x - 14, floor - 70], { shade: 6 });
        s.pen([x + 40, floor - 122, x, floor - 72, x - 46, floor - 48], 6, 0.85, '#f6ecd4');
      }
      yield;
      const x = 0.06 * W;
      s.board('#d8b070', [x - 70, floor - 8, x - 62, floor - 62, x + 62, floor - 62, x + 70, floor - 8], { shade: 7 });
      for (const q of [-44, 0, 44]) s.board('#e0bc80', [x + q - 19, floor - 56, x + q - 19, floor - 104 - (q ? 0 : 26), x + q + 19, floor - 104 - (q ? 0 : 26), x + q + 19, floor - 56], { shade: 5 });
      s.board('#d0503e', [x, floor - 172, x + 34, floor - 160, x, floor - 148], { shade: 2, far: 0.3 });
      s.pen([x, floor - 128, x, floor - 174], 4, 0.95, '#7a4c34');
    },
    live({ g, t, top, floor, W, gel }) {
      // Kites: a dragon, a fish, a gull; each pulls on its string.
      for (const [i, u, v, k] of [[0, -0.2, 210, 1], [1, 0.12, 130, 0.9], [2, 0.32, 260, 0.8]] as const) {
        const x = u * W + Math.sin(t * 0.8 + i * 2) * 34;
        const y = top + v + Math.sin(t * 1.3 + i * 1.4) * 22;
        const a = -0.25 + Math.sin(t * 1.1 + i) * 0.14;
        g.strokeStyle = 'rgba(255,248,228,0.75)';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x - 60, (y + floor) / 2 + 60, u * W - 170, floor - 40);
        g.stroke();
        // The tail follows a little late.
        for (let q = 1; q < 8; q++) {
          const w = Math.sin(t * 3 - q * 0.7 + i) * q * 2.6;
          g.fillStyle = ['#d0503e', '#f6ecd4', '#e0ac4a'][q % 3];
          g.beginPath();
          g.ellipse(x - 34 * k - q * 20, y + 14 + q * 9 + w, 9, 5, 0.5, 0, 7);
          g.fill();
        }
        placed(g, x, y, a, () => {
          g.scale(k, k);
          painted(g, `kite|${i}`, 230, 190, gel, (s) => {
            if (i === 1) return fish(s, 8, 4, 1.05, '#e8903e', '#f6ecd4');
            if (i === 2) return bird(s, 0, 14, 1.1, '#f8f4ea', 0.8);
            s.shape('#4f9a78', [-60, 14, -34, -26, 6, -40, 48, -34, 78, -12, 70, 12, 40, 14, 10, 30, -34, 34], { shade: 9 });
            for (const q of [-30, -4, 22]) s.board('#e0ac4a', [q - 10, -30, q, -56, q + 12, -34], { shade: 2, far: 0.3 });
            s.b.egg(s.mat('#f8f0dc'), 50, -16, 9, 9, 0, { shade: 1 });
            s.b.dot(s.ink(0.95), 53, -15, 4.4);
            s.b.mark(s.ink(0.9), [30, 6, 54, 2, 74, 4, 52, 12]);
          });
        });
      }
    },
  },

  /* 5. The fair, by night, and its flying chairs. */
  pw_f9_cheminees: {
    gel: G('#2a1c44', '#ffc47c', '#170f28', '#ecccb0', '#966a78', '#ccaaa4'),
    finish: 'tent',
    floor: 25,
    top: 3,
    *back(s) {
      s.cloth('#33265e', '#c46a6a', 0, 200, 860, 0.75);
      yield;
      const { W, floor, top } = s;
      for (let i = 0; i < 4; i++) {
        const x = (-0.38 + i * 0.26) * W;
        const h = 200 + (i % 2) * 70;
        s.board(['#a84a4a', '#c08a4a', '#4f7a84', '#8a5a84'][i], [x - 110, floor + 60, x - 96, floor - h, x, floor - h - 110, x + 96, floor - h, x + 110, floor + 60], { shade: 12 });
        bulbs(s, x - 96, floor - h, x + 96, floor - h, 9, 12);
        yield;
      }
      bunting(s, -W / 2, top + 180, 0.1 * W, top + 300, 60);
      bunting(s, 0.1 * W, top + 300, W / 2, top + 160, 60);
    },
    *near(s) {
      const { W, floor, top } = s;
      ground(s, '#4a3a4c');
      // The mast of the ride, and its crown.
      const x = -0.02 * W;
      const y = top + 420;
      s.board('#e8d4a8', [x - 26, y, x + 26, y, x + 40, floor + 20, x - 40, floor + 20], { shade: 8 });
      for (let i = 0; i < 13; i++) s.b.blob(s.mat('#c4483a'), [x - 28, y + 40 + i * 82, x + 28, y + 6 + i * 82, x + 28, y + 36 + i * 82, x - 28, y + 72 + i * 82], { shade: 4, line: 0.7 });
      yield;
      s.shape('#c4483a', [x - 250, y, x - 250, y, x - 130, y - 70, x - 30, y - 150, x + 30, y - 150, x + 130, y - 70, x + 250, y, x + 250, y], { shade: 16 });
      for (const q of [-0.6, -0.2, 0.2, 0.6]) s.b.blob(s.mat('#f0dcae'), [x + q * 250 - 26, y - 4, x + q * 60 - 6, y - 146, x + q * 60 + 6, y - 146, x + q * 250 + 26, y - 4], { shade: 6, line: 0.7 });
      for (let i = 0; i < 9; i++) s.shape(i % 2 ? '#e0ac4a' : '#f6ecd4', [x - 250 + i * 56, y - 6, x - 194 + i * 56, y - 6, x - 200 + i * 56, y + 24, x - 222 + i * 56, y + 40, x - 244 + i * 56, y + 24], { shade: 5, far: 0.5 });
      bulbs(s, x - 236, y - 6, x + 236, y - 6, 12);
      s.b.egg(s.mat('#f0c56a'), x, y - 160, 17, 17, 0, { shade: 4 });
      yield;
      for (const [u, t, c] of [[-0.36, 'BEIGNETS', '#c08a4a'], [0.36, 'LOTERIE', '#4f7a84']] as const) {
        const q = u * W;
        s.rect(c, q - 90, floor - 130, 180, 150, { shade: 7 });
        s.rect('#ffd890', q - 76, floor - 220, 152, 92, { flat: true, shade: 3 });
        s.glow(q, floor - 170, 190, '255,206,120', 0.5);
        for (let i = 0; i < 6; i++) s.board(i % 2 ? '#f6ecd4' : '#c4483a', [q - 102 + i * 34, floor - 262, q - 68 + i * 34, floor - 262, q - 66 + i * 34, floor - 206, q - 85 + i * 34, floor - 194, q - 104 + i * 34, floor - 206], { shade: 4, far: 0.4 });
        ticket(s, q, floor - 70, t, 0.03, 30);
        yield;
      }
    },
    live({ g, t, top, W, gel }) {
      const x = -0.02 * W;
      const y = top + 420;
      const order = Array.from({ length: 8 }, (_, i) => t * 0.75 + (i / 8) * TAU).sort((a, b) => Math.sin(a) - Math.sin(b));
      for (const a of order) {
        const near = Math.sin(a);
        const k = 0.78 + near * 0.2;
        const x0 = x + Math.cos(a) * 214;
        const x1 = x + Math.cos(a) * 356;
        const y1 = y + 250 + near * 46;
        if (near < 0 && Math.abs(x1 - x) < 30) continue;
        g.strokeStyle = 'rgba(240,226,190,0.75)';
        g.lineWidth = 2.4;
        g.beginPath();
        g.moveTo(x0 - 6, y + 18);
        g.lineTo(x1 - 16 * k, y1 - 40 * k);
        g.moveTo(x0 + 6, y + 18);
        g.lineTo(x1 + 16 * k, y1 - 40 * k);
        g.stroke();
        const who = Math.round(((a - t * 0.75) / TAU) * 8) % 4;
        placed(g, x1, y1, Math.cos(a) * -0.42, () => {
          g.scale((near > 0 ? -k : k) * 1, k);
          painted(g, `chair|${who}`, 150, 190, gel, (s) => {
            s.board('#d9a441', [-34, 16, 34, 16, 30, 30, -30, 30], { shade: 3, far: 0.3 });
            s.b.limb(s.mat('#d9a441'), [-32, 20, 5, -36, -42, 4], { shade: 1 });
            if (who !== 3) sitter(s, 0, 16, 0.9, ['#4f7a8a', '#b8604e', '#7a6aa6'][who], ['#c4483a', '#3a3040', '#e0ac4a'][who]);
          });
        });
      }
    },
  },

  /* 6. The night of the lanterns: one lets go of one's own and watches it leave. */
  pw_f55_lanterne: {
    gel: G('#341a2a', '#ffb46a', '#1c0e18', '#f0cca0', '#9c6a58', '#d4aa90'),
    finish: 'paper',
    floor: 23,
    top: 2,
    *back(s) {
      s.cloth('#3a1f3c', '#d0705a', 0, 260, 860, 0.8);
      yield;
      const { W, top, floor } = s;
      for (const [y, c, h] of [[floor - 240, '#6a3c54', 150], [floor - 120, '#54304a', 130]] as const) {
        const p: number[] = [-W / 2 - 60, floor + 300];
        for (let i = 0; i <= 8; i++) p.push(-W / 2 - 40 + (i / 8) * (W + 80), y - Math.abs(Math.sin(i * 1.4 + y)) * h);
        p.push(W / 2 + 60, floor + 300);
        s.shape(c, p, { shade: 14 });
        yield;
      }
      yield* spread(s, 12, (x, i) => {
        const y = top + 60 + ((i * 197) % 900);
        s.glow(x, y, 46, '255,190,110', 0.6);
        s.b.egg(s.mat(i % 2 ? '#f0a45a' : '#ffd48a'), x, y, 13, 16, 0, { shade: 3 });
      }, 0.9);
    },
    *near(s) {
      const { W, floor } = s;
      ground(s, '#4a2c34');
      // A bridge with everybody on it, looking up.
      s.b.stroke([-0.46 * W, floor - 20, -0.26 * W, floor - 128, 0, floor - 160, 0.26 * W, floor - 128, 0.46 * W, floor - 20], 34, s.col('#c4483a'), 0.98);
      s.b.stroke([-0.46 * W, floor - 100, -0.26 * W, floor - 208, 0, floor - 240, 0.26 * W, floor - 208, 0.46 * W, floor - 100], 11, s.col('#d9605a'), 0.98);
      for (let i = 0; i < 13; i++) {
        const u = -0.42 + i * 0.07;
        const y = floor - 160 + (u / 0.46) ** 2 * 138;
        s.b.limb(s.mat('#c4483a'), [u * W, y, 7, u * W, y - 84, 6], { shade: 2 });
      }
      yield;
      for (const [u, c, h] of [[-0.24, '#4f7a8a', '#e0ac4a'], [-0.08, '#7a6aa6', '#c4483a'], [0.07, '#c98a52', '#33405c'], [0.23, '#4f8a6a', '#d9608a']] as const) {
        const y = floor - 160 + (u / 0.46) ** 2 * 138 - 14;
        s.shape(c, at(u * W, y, 1, [-30, 4, -32, -60, -16, -100, 16, -100, 32, -60, 30, 4]), { shade: 8 });
        s.b.egg(s.mat('#f0cfa8'), u * W, y - 118, 21, 22, 0, { shade: 5 });
        s.shape(h, at(u * W, y - 126, 1, [-26, 0, -18, -20, 0, -28, 18, -20, 26, 0, 0, -4]), { shade: 4, far: 0.3 });
        for (const q of [-8, 9]) s.pen([u * W + q - 4, y - 118, u * W + q, y - 122, u * W + q + 4, y - 118], 3, 0.85);
        s.b.limb(s.mat(c), [u * W + 20, y - 78, 10, u * W + 40, y - 110, 7, u * W + 34, y - 150, 6], { shade: 3 });
        yield;
      }
      for (const [u, h] of [[-0.44, 560], [0.43, 640]] as const) {
        s.tree(u * W, floor + 20, h / 420, '#5a3a3c', '#d9705a', u > 0 ? -0.6 : 0.6);
        yield;
      }
    },
    live({ g, t, top, floor, W, gel }) {
      for (let i = 0; i < 13; i++) {
        const u = (t * (0.022 + (i % 3) * 0.006) + i * 0.618) % 1;
        const k = 0.6 + (i % 4) * 0.17;
        g.globalAlpha = Math.min(1, u * 9, (1 - u) * 7);
        placed(g, (-0.4 + ((i * 0.382) % 1) * 0.8) * W + Math.sin(t * 0.5 + i * 2) * 24, floor - 170 - u * (floor - top - 200), Math.sin(t * 0.9 + i) * 0.09, () => {
          g.scale(k, k);
          painted(g, `lamp|${i % 3}`, 230, 230, gel, (s) => lantern(s, 0, 0, 1, ['#e8703e', '#f0b04a', '#d9506a'][i % 3]), 0);
        });
      }
      g.globalAlpha = 1;
    },
  },

  /* 7. The lighthouse. Its keeper has gone down for bread. */
  pw_f51_volets: {
    gel: G('#122c4a', '#ffe6a0', '#0a1a30', '#e8dcc4', '#8a8c96', '#bcc0c4'),
    finish: 'brick',
    floor: 27,
    top: 3,
    *back(s) {
      s.cloth('#1c4266', '#5c8a9c', 0, 300, 900, 0.5);
      yield;
      const { W, floor, top } = s;
      s.rect('#c8bca4', -W / 2 - 10, top - 60, W + 20, floor - top + 200, { shade: 0, flat: true });
      for (let y = top - 40; y < floor + 80; y += 74) {
        s.pen([-W / 2, y, 0, y + 10, W / 2, y], 4, 0.3);
        for (let x = -W / 2 + ((y / 74) & 1) * 80; x < W / 2; x += 160) s.pen([x, y + 4, x + 2, y + 70], 4, 0.26);
      }
      yield;
      // Portholes on the sea
      yield* spread(s, 6, (x, i) => {
        const y = top + 160 + ((i * 367) % 1100);
        s.b.egg(s.mat('#b98a43'), x, y, 74, 74, 0, { shade: 9 });
        const p = s.b.egg(s.mat('#2f6484'), x, y, 57, 57, 0, { shade: 8 });
        s.b.inside(p, () => {
          s.b.blob(s.mat('#58a0a8'), [x - 70, y + 70, x - 70, y + 12, x - 30, y + 4, x, y + 14, x + 34, y + 2, x + 70, y + 14, x + 70, y + 70], { shade: 5 });
          s.b.dot('#f6e6b8', x + 24, y - 24, 9);
        });
      }, 0.3);
    },
    *near(s) {
      const { W, floor, top } = s;
      ground(s, '#4a4c58');
      // The stairs go round inside: step after step, up to the lamp.
      const cx = -0.23 * W;
      for (let i = 0; i < 34; i++) {
        const a = i * 0.42;
        const y = floor - 10 - i * 38;
        const near = Math.sin(a);
        const x = cx + Math.cos(a) * 170;
        s.board(near > 0 ? '#b98a58' : '#7a5c48', [cx + Math.cos(a) * 24, y, x, y - 4, x + 6, y + 18, cx + Math.cos(a) * 24, y + 16], { shade: 4, far: 0.5, more: near > 0 ? 0 : 0.2 });
        s.pen([x, y, x + 2, y - 62], 4, 0.8, '#5a4a48');
        if (i % 5 === 4) yield;
      }
      s.b.limb(s.mat('#8a5b3c'), [cx, floor + 10, 17, cx, top + 10, 14], { shade: 5 });
      yield;
      // The keeper's corner: a kettle, a cap, and a cat's bowl.
      const x = -0.02 * W;
      s.rect('#8a5b3c', x - 70, floor - 96, 140, 15, { shade: 4 });
      for (const q of [-56, 56]) s.b.limb(s.mat('#8a5b3c'), [x + q, floor - 84, 8, x + q * 1.1, floor + 10, 6], { shade: 2 });
      s.shape('#4f8a8a', at(x - 12, floor - 98, 1, [-32, 0, -38, -26, -22, -46, 22, -46, 34, -30, 58, -42, 40, -14, 32, 0]), { shade: 6 });
      s.pen(at(x - 12, floor - 98, 1, [-20, -46, 0, -76, 20, -46]), 6, 0.9);
      ticket(s, x + 6, floor - 36, 'REVIENS À 5 H', -0.04, 26);
      yield;
      // The lamp and its lens.
      const l = cx;
      s.b.egg(s.mat('#d9a441'), l, top + 190, 92, 22, 0, { shade: 5 });
      s.glow(l, top + 120, 420, '255,236,170', 0.8);
      s.shape('#fff2c0', [l - 60, top + 180, l - 74, top + 120, l - 50, top + 56, l + 50, top + 56, l + 74, top + 120, l + 60, top + 180], { shade: 6 });
      for (const q of [80, 105, 132, 158]) s.pen([l - 68, top + q, l, top + q + 7, l + 68, top + q], 5, 0.45, '#c98a3a');
      s.board('#b8402f', [l - 92, top + 58, l, top - 10, l + 92, top + 58], { shade: 8 });
    },
    live({ g, t, top, W }) {
      // The beam goes round.
      const a = t * 0.6;
      const x = -0.23 * W;
      const y = top + 120;
      for (const m of [0, Math.PI]) {
        const c = Math.cos(a + m);
        const w = 90 + Math.abs(Math.sin(a + m)) * 130;
        const far = c * W * 0.9;
        const f = g.createLinearGradient(x, 0, x + far || x + 1, 0);
        f.addColorStop(0, 'rgba(255,240,186,0.42)');
        f.addColorStop(1, 'rgba(255,240,186,0)');
        g.fillStyle = f;
        g.beginPath();
        g.moveTo(x, y - 26);
        g.lineTo(x + far, y - w);
        g.lineTo(x + far, y + w);
        g.lineTo(x, y + 26);
        g.fill();
      }
    },
  },

  /* 8. Four seasons, a door apart. */
  pw_f13_cloisons: {
    gel: G('#4a7a84', '#ffeab4', '#3a4a58', '#ecdcb8', '#8a9478', '#e4ddd0'),
    finish: 'hedge',
    floor: 17,
    top: 3,
    depth: 1,
    *back(s) {
      s.cloth('#5a9a9a', '#e8dca4', 0, 0, 900, 0.6);
      yield;
      s.cloud(-0.2 * s.W, s.top + 90, 1, '#f0ece0');
      s.cloud(0.22 * s.W, s.top + 140, 1.2, '#e8e4dc');
    },
    *near(s) {
      const { floor, top, g } = s;
      const X = (c: number): number => (c - 21) * 64;
      const H = floor - top;
      for (const [i, [a, b]] of ([[7, 13], [15, 21], [23, 28], [30, 34]] as const).entries()) {
        const [x0, x1] = [X(a) - 30, X(b) + 30];
        const w = x1 - x0;
        const m = (x0 + x1) / 2;
        g.save();
        g.beginPath();
        g.rect(x0, top - 100, w, H + 400);
        g.clip();
        const f = g.createLinearGradient(0, top, 0, floor);
        const [u, d] = [['#8fc8c4', '#f6dcc4'], ['#4f9ac4', '#f4e6a4'], ['#b0705a', '#f0c07a'], ['#5a7a9c', '#d8e4e8']][i];
        f.addColorStop(0, s.col(u));
        f.addColorStop(1, s.col(d));
        g.fillStyle = f;
        g.fillRect(x0, top - 100, w, H + 400);
        s.shape(['#8fbc78', '#d8bc5a', '#b0703e', '#eef4f4'][i], [x0 - 40, floor + 120, x0 - 40, floor - 80, m - w * 0.2, floor - 130, m + w * 0.2, floor - 84, x1 + 40, floor - 120, x1 + 40, floor + 120], { shade: 10 });
        yield;
        // The same tree four times, for a year.
        const y = floor - 50;
        s.b.limb(s.mat('#7a5a48'), [m, y, 26, m + 8, y - 170, 19, m - 6, y - 310, 14], { shade: 6 });
        for (const [q, z] of [[-1, 0.9], [1, 1], [-0.7, 1.5], [0.8, 1.6]] as const) s.b.limb(s.mat('#7a5a48'), [m, y - 170 * z, 11, m + q * 60, y - 230 * z, 8, m + q * 104, y - 290 * z, 5], { shade: 3 });
        yield;
        if (i < 3) for (const [q, v, r] of [[-86, -300, 84], [84, -320, 90], [-10, -420, 100], [-104, -440, 60], [96, -450, 66]] as const) {
          s.shape(['#f794a6', '#4f9a5c', '#e2743a'][i], at(m + q, y + v, r / 80, [-78, 20, -84, -26, -46, -62, 6, -74, 56, -56, 84, -10, 66, 40, 10, 58, -46, 50]), { shade: 12 });
          for (let n = 0; n < 7; n++) s.b.egg(s.mat(['#fbe4dc', '#d0503e', '#f0b04a'][i]), m + q + (s.rnd() - 0.5) * r * 1.4, y + v + (s.rnd() - 0.5) * r * 1.1, i === 1 ? 9 : 7, i === 1 ? 9 : 6, 0, { shade: 1.6, line: 0.6 });
        } else for (const [q, v] of [[-104, -266], [104, -296], [-74, -440], [84, -470]] as const) s.shape('#f8fcfc', at(m + q, y + v, 1, [-40, 6, -30, -12, 0, -20, 30, -12, 40, 6, 0, 3]), { shade: 4, far: 0.3 });
        yield;
        if (i === 0) for (let n = 0; n < 7; n++) {
          const fx = x0 + 40 + n * (w / 7);
          s.pen([fx, floor - 50, fx + 3, floor - 92], 5, 0.8, '#4f8a4c');
          s.shape(['#d0503e', '#f0c84a', '#d9608a'][n % 3], at(fx + 3, floor - 100, 1, [-14, 4, -16, -20, -6, -10, 0, -24, 6, -10, 16, -20, 14, 4, 0, 14]), { shade: 3, far: 0.3 });
        }
        if (i === 1) {
          s.board('#d0503e', [m - 170, floor - 46, m + 30, floor - 46, m + 60, floor - 16, m - 200, floor - 16], { shade: 4 });
          s.shape('#4f9a5c', at(m - 60, floor - 44, 1, [-44, 0, -38, -26, 0, -38, 38, -26, 44, 0]), { shade: 6 });
        }
        if (i === 2) for (const [q, k] of [[-120, 1], [110, 0.8]] as const) s.mushroom(m + q, floor - 40, k, '#c4483a');
        g.restore();
        yield;
      }
    },
    live({ g, t, top, floor }) {
      const X = (c: number): number => (c - 21) * 64;
      const h = floor - top - 60;
      fall(g, t, 14, X(7), 380, top + 30, h, 0.07, 0.5, () => leaf(g, 8, '#fbd0d4'));
      fall(g, t, 7, X(15), 380, top + 60, h * 0.7, 0.05, 1.6, (i) => {
        for (const m of [-1, 1]) {
          g.save();
          g.scale(m * Math.abs(Math.sin(t * 7 + i)), 1);
          g.fillStyle = i % 2 ? '#f6e08a' : '#fbf4e2';
          g.beginPath();
          g.ellipse(8, -3, 9, 7, 0.4, 0, 7);
          g.fill();
          g.restore();
        }
      });
      fall(g, t, 16, X(23), 316, top + 30, h, 0.09, 0.7, (i) => leaf(g, 12, ['#e8803e', '#c4483a', '#f0b84a'][i % 3]));
      fall(g, t, 22, X(30), 256, top + 20, h, 0.08, 0.2, (i) => {
        g.fillStyle = '#ffffff';
        g.fillRect(-4, -4, 5 + (i % 3) * 2, 5 + (i % 3) * 2);
      });
    },
  },

  /* 9. The avenue, on the day the wind took everybody's hat. */
  pw_f10_soufflerie: {
    gel: G('#5a4a4a', '#ffdf9c', '#33282c', '#ecd2a8', '#a08068', '#d2b898'),
    finish: 'bark',
    floor: 13,
    top: 1,
    *back(s) {
      s.cloth('#8a7a7c', '#f0c484', 100, 60, 800, 0.8);
      yield;
      for (let i = 0; i < 5; i++) {
        s.house(-s.W / 2 + i * (s.W / 5) + 8, s.floor + 40, s.W / 5 - 20, 330 + (i % 3) * 50, ['#c4a084', '#b08a84', '#c8b08c'][i % 3], { cols: 2, floors: 3, lit: 0.3, roof: '#8a5a54' });
        yield;
      }
    },
    *near(s) {
      const { W, floor } = s;
      ground(s, '#6a5648');
      for (const [u, z, c] of [[-0.42, 1, '#d9803e'], [-0.13, 0.9, '#e0a84a'], [0.16, 1.05, '#c8603a'], [0.43, 0.95, '#e0a84a']] as const) {
        s.tree(u * W, floor + 24, z, '#7a5a48', c, 1.3);
        yield;
      }
      // A kiosk whose papers have left without it.
      const x = 0.02 * W;
      s.rect('#4f7a6c', x - 62, floor - 190, 124, 210, { shade: 8 });
      s.board('#3f6458', [x - 82, floor - 186, x - 50, floor - 244, x + 50, floor - 244, x + 82, floor - 186], { shade: 6 });
      s.b.egg(s.mat('#d9a441'), x, floor - 250, 12, 10, 0, { shade: 2 });
      s.rect('#ffdf98', x - 46, floor - 166, 92, 64, { flat: true, shade: 3 });
      word(s, 'JOURNAUX', x, floor - 206, 26, 1, '#f6ecd4');
      for (let i = 0; i < 3; i++) s.rect(['#f6ecd4', '#e8b8a4', '#c4d4cc'][i], x - 46 + i * 33, floor - 88, 27, 36, { shade: 2, far: 0.3 });
      yield;
      s.streetLamp(-0.27 * W, floor + 14, 330);
      s.streetLamp(0.3 * W, floor + 14, 330);
    },
    live({ g, t, top, floor, W, gel }) {
      // Everything the wind has: hats, pages, leaves. It all goes the same way.
      for (let i = 0; i < 9; i++) {
        const u = (t * (0.075 + (i % 3) * 0.02) + i * 0.137) % 1;
        const y = top + 90 + ((i * 113) % 470) + Math.sin(u * 13 + i) * 42;
        placed(g, (u * 1.15 - 0.57) * W, y, t * (0.8 + (i % 3) * 0.4) + i, () => {
          g.scale(0.72, 0.72);
          painted(g, `hat|${i % 4}`, 150, 130, gel, (s) => hat(s, 0, 24, 1, ['#2e2630', '#a5744a', '#e8d4a0', '#4f6a7a'][i % 4], ['#c4483a', '#2e2630', '#c4483a', '#e0ac4a'][i % 4], [0, 1, 2, 1][i % 4]));
        });
      }
      for (let i = 0; i < 30; i++) {
        const u = (t * (0.12 + (i % 5) * 0.025) + i * 0.211) % 1;
        placed(g, (u * 1.1 - 0.55) * W, top + 60 + ((i * 71) % 600) + Math.sin(u * 17 + i) * 30, t * 3 + i, () => {
          if (i % 6) return leaf(g, 9 + (i % 3) * 2, ['#e8803e', '#c4483a', '#f0b84a'][i % 3]);
          g.fillStyle = '#f6ecd4';
          g.fillRect(-15, -20 * Math.abs(Math.cos(t * 2 + i)), 30, 40 * Math.abs(Math.cos(t * 2 + i)));
        });
      }
    },
  },

  /* 10. It begins to rain. The umbrellas go up, and so do the people under them. */
  pw_f15_souffle: {
    gel: G('#2c3c50', '#d4e0dc', '#182434', '#d8d4c4', '#78828a', '#aeb6b4'),
    finish: 'stone',
    floor: 14,
    top: 1,
    *back(s) {
      s.cloth('#40566c', '#a4b4b4', -60, 40, 800, 0.7);
      yield;
      yield* spread(s, 7, (x, i) => s.cloud(x, s.top + 60 + ((i * 67) % 120), 1.3 + (i % 3) * 0.2, ['#6c7c8c', '#7c8c98', '#5c6c7e'][i % 3]));
      s.roofs(s.floor + 40, '#5c6a7c', 250, 170, { lit: 0.7 });
    },
    *near(s) {
      const { W, floor } = s;
      ground(s, '#46505c');
      s.roofs(floor + 110, '#6a5a66', 320, 190, { lit: 0.8 });
      yield;
      // Who is staying on the ground: a dog, under the last one.
      const x = 0.1 * W;
      s.shape('#a5744a', at(x, floor - 60, 1, [-52, 20, -54, -18, -30, -34, 18, -32, 30, -62, 38, -78, 50, -60, 74, -48, 70, -36, 50, -34, 44, 20, 30, 20, 26, -4, -30, -4, -34, 20]), { shade: 6 });
      s.b.dot(s.ink(0.95), x + 50, floor - 114, 4);
      umbrella(s, x + 10, floor - 150, 1.35, '#d0503e');
      yield;
      wayOut(s, 0.38 * W, floor - 330, 0.9, -0.05);
      rope(s, 0.355 * W, -s.H / 2, floor - 364, 4);
      rope(s, 0.4 * W, -s.H / 2, floor - 366, 4);
    },
    live({ g, t, top, floor, W, gel }) {
      for (let i = 0; i < 7; i++) {
        const u = (t * (0.024 + (i % 3) * 0.006) + i * 0.29) % 1;
        const x = (u * 1.12 - 0.56) * W;
        const y = floor - 160 - Math.sin(u * Math.PI) * (floor - top - 330) * (0.55 + (i % 3) * 0.22) + Math.sin(t * 1.4 + i) * 12;
        placed(g, x, y, Math.sin(t * 0.9 + i * 1.3) * 0.16 + 0.08, () => {
          g.scale(0.92, 0.92);
          painted(g, `umb|${i % 5}`, 220, 330, gel, (s) => {
            const c = ['#d0503e', '#e0ac4a', '#4f8a9a', '#8a6aa6', '#5a9a6c'][i % 5];
            umbrella(s, 0, -62, 1.1, c);
            if (i % 5 === 3) return;
            // Hanging on by one hand, quite calm.
            const k = ['#4f6a7a', '#7a4c5a', '#c98a52', '', '#8a5b3c'][i % 5];
            s.b.limb(s.mat(k), [4, 42, 9, 12, 14, 7, 8, -12, 6], { shade: 2 });
            for (const q of [-9, 9]) s.b.limb(s.mat(mix(k, '#1c1526', 0.4)), [q, 92, 11, q - 8, 124, 8, q - 18, 146, 7], { shade: 2 });
            s.shape(k, [-22, 100, -24, 58, -10, 36, 10, 36, 24, 58, 22, 100], { shade: 6, far: 0.4 });
            s.b.egg(s.mat('#f0cfa8'), -2, 20, 16, 17, 0, { shade: 4 });
            s.b.dot(s.ink(0.9), 6, 18, 2.4);
            hat(s, -2, 10, 0.44, '#2e2630', c, i % 2);
          });
        });
      }
      rain(g, t, W, top, floor, 46);
    },
  },

  /* 11. The big top. It takes the whole stage, twice a year. */
  pw_f56_trapeze: {
    gel: G('#3a1a2c', '#ffd98c', '#1f0e1a', '#f2d8ac', '#a06a58', '#d8b494'),
    finish: 'tent',
    floor: 25,
    top: 1,
    *back(s) {
      const { W, floor, top, H } = s;
      s.cloth('#5a2438', '#d08a54', 0, 100, 1100, 0.8);
      yield;
      // The canvas, from the two mast heads down to the ring.
      for (const m of [-1, 1]) {
        const x = m * W * 0.23;
        for (let i = -6; i <= 6; i++) {
          if (i & 1) continue;
          const a = x + (i - 0.5) * W * 0.046;
          const b = x + (i + 0.5) * W * 0.046;
          s.board('#e8cfa0', [x + i * 5 - 4, -H / 2 - 40, x + i * 5 + 4, -H / 2 - 40, b, floor - 520, a, floor - 520], { flat: true, shade: 5, rim: 0, more: 0.22 });
        }
        yield;
      }
      // The house: row upon row of heads, each with its hat.
      s.rect('#5a2230', -W / 2 - 10, floor - 540, W + 20, 700, { shade: 0, flat: true });
      for (let r = 0; r < 6; r++) {
        const k = 0.62 + r * 0.09;
        const y = floor - 480 + r * 84;
        s.rect('#7a3440', -W / 2 - 10, y + 18, W + 20, 90, { flat: true, shade: 6 });
        for (let x = -W / 2 + (r % 2) * 26, i = 0; x < W / 2; x += 54 * k + 14 + s.rnd() * 14, i++) {
          const c = ['#4f6a7a', '#7a5a86', '#a5744a', '#4f7a5c', '#8a4a4a'][Math.floor(s.rnd() * 5)];
          s.b.blob(s.mat(c), at(x, y + 30, k, [-26, 16, -24, -14, -8, -26, 8, -26, 24, -14, 26, 16]), { shade: 3, line: 0.6 });
          s.b.egg(s.mat(['#f0cfa8', '#d8a884', '#b98062', '#8a5a44'][Math.floor(s.rnd() * 4)]), x, y - 8 * k, 15 * k, 16 * k, 0, { shade: 3, line: 0.7 });
          if (s.rnd() < 0.5) s.b.blob(s.mat(['#2e2630', '#c4483a', '#e0ac4a', '#f0e4cc'][Math.floor(s.rnd() * 4)]), at(x, y - 16 * k, k, [-20, 2, -12, -6, -10, -22, 10, -22, 12, -6, 20, 2]), { shade: 2, line: 0.6 });
          if (i % 26 === 25) yield;
        }
        yield;
      }
    },
    *near(s) {
      const { W, floor, top, H } = s;
      // Two masts, striped like sugar; garlands from them up to the top of the tent.
      for (const u of [-0.235, 0.235]) {
        const x = u * W;
        s.rect('#f0dcae', x - 25, -H / 2 - 40, 50, floor + H / 2 + 70, { shade: 8 });
        for (let y = top - 40; y < floor; y += 92) s.b.blob(s.mat('#c4483a'), [x - 24, y + 48, x + 24, y, x + 24, y + 34, x - 24, y + 82], { shade: 4, line: 0.6 });
        yield;
      }
      for (const [a, b, y, z] of [[-0.5, -0.235, 260, 70], [-0.235, -0.04, 70, -70], [0.04, 0.235, -70, 70], [0.235, 0.5, 70, 260]] as const) {
        bunting(s, a * W, top + y, b * W, top + z, 120);
        bulbs(s, a * W, top + y + 60, b * W, top + z + 60, Math.round((b - a) * 44), 130);
        yield;
      }
      // The ring, its kerb, and an elephant who has seen worse.
      s.shape('#d8b070', [-W / 2 - 40, floor + 90, -W / 2 - 40, floor - 40, -0.2 * W, floor - 74, 0.2 * W, floor - 74, W / 2 + 40, floor - 40, W / 2 + 40, floor + 90], { shade: 9 });
      for (let i = 0; i < 26; i++) s.rect(i % 2 ? '#f0dcae' : '#c4483a', -W / 2 + (i * W) / 26, floor - 58, W / 26 + 1, 54, { shade: 5, far: 0.4 });
      yield;
      const x = 0.02 * W;
      const y = floor - 40;
      s.board('#c4483a', [x - 96, y, x - 78, y - 92, x + 78, y - 92, x + 96, y], { shade: 9 });
      for (const q of [-60, -20, 20, 60]) s.star(x + q, y - 46, 12);
      s.shape('#8f94a4', at(x, y - 94, 1.5, [-62, 0, -66, -60, -46, -98, 0, -108, 34, -98, 50, -126, 84, -130, 104, -104, 104, -74, 122, -62, 138, -80, 146, -106, 158, -100, 152, -66, 128, -42, 100, -46, 78, -56, 56, -46, 52, 0, 24, 0, 22, -26, -26, -26, -30, 0]), { shade: 16 });
      s.shape('#7c8294', at(x, y - 94, 1.5, [44, -118, 24, -130, 6, -110, 14, -78, 36, -62, 54, -76]), { shade: 9 });
      s.b.dot(s.ink(0.95), x + 128, y - 94 - 160, 5);
      s.board('#e0ac4a', at(x, y - 94, 1.5, [-48, -98, -4, -110, 20, -104, 26, -58, -4, -52, -52, -56]), { shade: 7, far: 0.4 });
      s.board('#c4483a', at(x, y - 94, 1.5, [58, -128, 82, -132, 74, -166]), { shade: 4, far: 0.4 });
      yield;
      for (const [u, c] of [[-0.12, '#4f8a9a'], [0.14, '#e0ac4a']] as const) {
        const q = u * W;
        s.b.egg(s.mat(c), q, floor - 82, 46, 46, 0, { shade: 10 });
        for (const m of [-0.4, 0.4]) s.b.blob(s.mat('#f6ecd4'), [q + m * 40 - 9, floor - 126, q + m * 60, floor - 82, q + m * 40 - 9, floor - 38, q + m * 40 + 9, floor - 38, q + m * 90, floor - 82, q + m * 40 + 9, floor - 126], { shade: 3, line: 0.6 });
      }
    },
    live({ g, t, top, floor, W, H }) {
      // Two spotlights look for somebody.
      for (const m of [-1, 1]) {
        const x = m * W * 0.47;
        const to = m * W * (0.1 + Math.sin(t * 0.5 + m) * 0.26);
        const y = floor - 330 + Math.sin(t * 0.8 + m * 2) * 170;
        const f = g.createLinearGradient(x, top, to, y);
        f.addColorStop(0, 'rgba(255,240,190,0.3)');
        f.addColorStop(1, 'rgba(255,240,190,0.07)');
        g.fillStyle = f;
        g.beginPath();
        g.moveTo(x - 14, top + 30);
        g.lineTo(x + 14, top + 30);
        g.lineTo(to + 120, y);
        g.lineTo(to - 120, y);
        g.fill();
        g.fillStyle = 'rgba(255,244,206,0.16)';
        g.beginPath();
        g.ellipse(to, y, 120, 76, 0, 0, 7);
        g.fill();
      }
      // Confetti
      fall(g, t, 34, -W / 2, W, -H / 2 + 60, H * 0.8, 0.045, 0.12, (i) => {
        g.fillStyle = ['#d0503e', '#f0c84a', '#6ab0a4', '#f6ecd4'][i % 4];
        g.fillRect(-5, -3 * Math.abs(Math.cos(t * 3 + i)), 10, 7 * Math.abs(Math.cos(t * 3 + i)));
      });
    },
  },

  /* 12. The corridor of the fire service. All its arrows say the same thing. */
  pw_f52_evacuation: {
    gel: G('#3c1c1c', '#ffc88c', '#200e10', '#f0d6b4', '#a8705c', '#d8b09a'),
    finish: 'panel',
    floor: 11,
    top: 2,
    *back(s) {
      const { W, floor, top } = s;
      s.cloth('#7a3a34', '#b8604a', 0, 0, 1200, 0.5);
      yield;
      s.rect('#e0c8a4', -W / 2 - 10, floor - 200, W + 20, 420, { shade: 0, flat: true });
      s.rect('#a8483c', -W / 2 - 10, floor - 212, W + 20, 20, { shade: 4, flat: true });
      yield* spread(s, 16, (x, i) => s.door(x, floor + 6, 96, 190, ['#a8483c', '#4f7a6c'][i % 2], String(40 + i)), 0);
      for (let i = 0; i < 16; i++) s.glow(-W / 2 + ((i + 1) / 16) * W, top + 120, 120, '255,200,130', 0.4);
    },
    *near(s) {
      const { W, floor, top } = s;
      ground(s, '#5a3c38');
      pipe(s, [-W / 2 - 20, top + 46, W / 2 + 20, top + 46], 13, '#c4483a');
      yield;
      for (let i = 0; i < 9; i++) {
        const x = -W / 2 + ((i + 0.5) / 9) * W;
        const k = i % 3;
        if (k === 0) {
          reel(s, x - 60, floor - 230, 66);
          wayOut(s, x + 130, floor - 330, 0.8, 0.02);
        } else if (k === 1) {
          wayOut(s, x + 30, floor - 300, 1.05, -0.03);
          for (const q of [-120, 170]) onHook(s, x + q, floor - 130, 'EAU');
        } else {
          // Rules, framed; an axe; the bell.
          s.rect('#8a5b3c', x - 130, floor - 350, 150, 190, { shade: 6 });
          s.rect('#f6ecd4', x - 118, floor - 338, 126, 166, { flat: true, shade: 3 });
          word(s, 'RÈGLEMENT', x - 55, floor - 314, 28, 0.9);
          for (let q = 0; q < 6; q++) s.pen([x - 106, floor - 288 + q * 19, x - 50, floor - 286 + q * 19, x - 6 - (q % 3) * 14, floor - 288 + q * 19], 3, 0.6);
          s.b.egg(s.mat('#c4483a'), x + 110, floor - 290, 46, 46, 0, { shade: 9 });
          s.b.egg(s.mat('#d9a441'), x + 110, floor - 290, 15, 15, 0, { shade: 3 });
        }
        yield;
      }
    },
    live({ g, t, top, floor, W }) {
      // The sprinklers, and red lamps that turn.
      for (let i = 0; i < 12; i++) {
        const x = -W / 2 + ((i + 0.5) / 12) * W;
        const on = Math.max(0, Math.sin(t * 5 + i * 1.1));
        const f = g.createRadialGradient(x, top + 70, 0, x, top + 70, 170);
        f.addColorStop(0, `rgba(255,90,60,${(0.5 * on).toFixed(2)})`);
        f.addColorStop(1, 'rgba(255,90,60,0)');
        g.fillStyle = f;
        g.fillRect(x - 170, top - 60, 340, 300);
        g.fillStyle = on > 0.5 ? '#ff9a7a' : '#8a2a22';
        g.beginPath();
        g.arc(x, top + 66, 13, 0, Math.PI);
        g.fill();
      }
      g.strokeStyle = 'rgba(206,232,244,0.6)';
      g.lineWidth = 2.6;
      g.beginPath();
      for (let i = 0; i < 110; i++) {
        const head = -W / 2 + ((Math.floor(i / 10) + 1) / 12) * W;
        const u = (t * 1.5 + i * 0.137) % 1;
        const a = ((i % 10) - 4.5) * 0.2;
        const x = head + a * 190 * u;
        const y = top + 60 + u * u * (floor - top - 70);
        g.moveTo(x, y);
        g.lineTo(x + a * 5, y + 16);
      }
      g.stroke();
    },
  },

  /* 13. Falot's own station. Everything shines: nothing has ever burned here. */
  pw_f57_falot: {
    gel: G('#2c1a20', '#ffc06a', '#180d14', '#ecc4a0', '#9c5c50', '#cc9c88'),
    finish: 'brick',
    floor: 13,
    top: 1,
    *back(s) {
      const { W, floor, top } = s;
      s.cloth('#5a2c30', '#a8543c', 0, 60, 700, 0.7);
      yield;
      for (const u of [-0.3, 0.3]) {
        const x = u * W;
        s.shape('#3a2028', [x - 150, floor + 60, x - 150, floor + 60, x - 150, floor - 240, x - 90, floor - 330, x, floor - 356, x + 90, floor - 330, x + 150, floor - 240, x + 150, floor + 60, x + 150, floor + 60], { shade: 10 });
        yield;
      }
      yield* spread(s, 7, (x) => {
        // Helmets in a row
        s.b.egg(s.mat('#d9a441'), x, top + 130, 30, 24, 0, { shade: 6 });
        s.shape('#d9a441', [x - 44, top + 142, x, top + 134, x + 44, top + 142, x + 30, top + 154, x - 30, top + 154], { shade: 3 });
      }, 0);
    },
    *near(s) {
      const { W, floor, top } = s;
      ground(s, '#50363a');
      // The engine
      const x = -0.14 * W;
      const y = floor - 10;
      s.shape('#c4382c', [x - 220, y - 60, x - 220, y - 60, x - 216, y - 150, x - 60, y - 156, x - 50, y - 230, x + 60, y - 236, x + 96, y - 160, x + 190, y - 146, x + 206, y - 60, x + 206, y - 60], { shade: 16 });
      s.rect('#ffdf98', x - 34, y - 214, 76, 58, { flat: true, shade: 4 });
      s.b.egg(s.mat('#e0ac4a'), x - 140, y - 196, 58, 52, 0, { shade: 11 });
      s.b.limb(s.mat('#e0ac4a'), [x - 140, y - 236, 16, x - 140, y - 290, 12], { shade: 4 });
      for (const q of [-150, 130]) s.cog(x + q, y - 40, 62, 14, '#d9a441', q);
      word(s, 'F. N° 1', x + 130, y - 108, 38, 1, '#f6e6b8');
      s.pen([x - 210, y - 78, x, y - 74, x + 200, y - 78], 6, 0.9, '#f0c56a');
      yield;
      s.ladder(x - 200, y - 150, 330, 380, '#d9a86a');
      reel(s, 0.33 * W, floor - 210, 84);
      yield;
      for (const u of [0.18, 0.44, -0.44]) onHook(s, u * W, floor - 40, 'SABLE');
      s.rect('#8a5b3c', 0.12 * W, top + 150, 250, 16, { shade: 4 });
      for (let i = 0; i < 4; i++) {
        // Cups for the best-kept bucket, seven years running.
        const q = 0.12 * W + 36 + i * 58;
        s.shape('#f0c56a', at(q, top + 150, 1, [-10, 0, -5, -14, -20, -30, -20, -52, 20, -52, 20, -30, 5, -14, 10, 0]), { shade: 5, far: 0.4 });
      }
      yield;
      pendant(s, -0.34 * W, top + 130, '#c4483a', 260);
      pendant(s, 0.02 * W, top + 100, '#c4483a', 260);
    },
  },

  /* 14. The street, at last. It has a station, a café, and rain. */
  pw_f54_rue: {
    gel: G('#1c2c44', '#ffd48a', '#0f1a2c', '#d8ccb8', '#70788a', '#a8acb4'),
    finish: 'stone',
    floor: 13,
    top: 1,
    *back(s) {
      const { W, floor, top } = s;
      s.cloth('#2a4260', '#8a8a94', 160, 80, 800, 0.6);
      yield;
      s.cloud(-0.28 * W, top + 90, 1.5, '#5c6c82');
      s.cloud(0.1 * W, top + 60, 1.3, '#66768a');
      s.cloud(0.4 * W, top + 110, 1.4, '#5c6c82');
      yield;
      for (let i = 0; i < 6; i++) {
        s.house(-W / 2 + i * (W / 6) + 6, floor + 60, W / 6 - 14, 300 + ((i * 67) % 140), ['#7a7a8c', '#8c7a80', '#6c7c8a'][i % 3], { cols: 2, floors: 3, lit: 0.6, roof: '#4c4c60' });
        yield;
      }
    },
    *near(s) {
      const { W, floor, top, g } = s;
      ground(s, '#4c5468');
      // The station, and its clock.
      const x = -0.27 * W;
      s.rect('#c8a888', x - 260, floor - 300, 520, 320, { shade: 12 });
      s.board('#7a4a4c', [x - 290, floor - 296, x - 220, floor - 380, x + 220, floor - 380, x + 290, floor - 296], { shade: 9 });
      yield;
      for (const q of [-180, -64, 64, 180]) {
        s.shape('#ffd48a', [x + q - 38, floor + 10, x + q - 38, floor + 10, x + q - 38, floor - 130, x + q, floor - 172, x + q + 38, floor - 130, x + q + 38, floor + 10, x + q + 38, floor + 10], { flat: true, shade: 5 });
        s.glow(x + q, floor - 70, 110, '255,206,120', 0.4);
      }
      s.rect('#33405c', x - 84, floor - 258, 168, 48, { shade: 4, far: 0.5 });
      word(s, 'GARE', x, floor - 232, 42, 1, '#f6ecd4');
      s.b.egg(s.mat('#8a5b3c'), x, floor - 344, 52, 52, 0, { shade: 6 });
      s.b.egg(s.mat('#fbf4e2'), x, floor - 344, 42, 42, 0, { shade: 4 });
      for (const [h, w, l] of [[(11 + 1 / 6) / 12, 7, 22], [1 / 6, 5, 33]] as const) s.b.limb(s.mat('#2a2028'), [x, floor - 344, w, x + Math.cos(h * TAU - Math.PI / 2) * l, floor - 344 + Math.sin(h * TAU - Math.PI / 2) * l, w * 0.6], { shade: 0 });
      yield;
      // The café
      const c = 0.13 * W;
      s.rect('#a85a48', c - 190, floor - 372, 380, 392, { shade: 11 });
      s.rect('#ffd890', c - 160, floor - 160, 210, 150, { flat: true, shade: 4 });
      s.glow(c - 50, floor - 90, 260, '255,206,120', 0.5);
      for (const [q, k] of [[-110, '#3a2c3a'], [-20, '#4a3440']] as const) {
        s.b.blob(s.mat(k), at(c + q, floor - 12, 1, [-24, 0, -22, -40, -10, -52, -13, -72, 0, -84, 13, -72, 10, -52, 22, -40, 24, 0]), { shade: 3 });
      }
      s.rect('#5a3228', c + 80, floor - 170, 78, 186, { shade: 5 });
      for (let i = 0; i < 9; i++) s.board(i % 2 ? '#f6ecd4' : '#4f7a6c', [c - 180 + i * 40, floor - 216, c - 140 + i * 40, floor - 216, c - 140 + i * 40, floor - 170, c - 160 + i * 40, floor - 158, c - 180 + i * 40, floor - 170], { shade: 4, far: 0.5 });
      word(s, 'CAFÉ DU DÉPART', c, floor - 242, 40, 1, '#f6e6b8');
      for (const q of [-120, 0, 120]) flatWindow(s, c + q, floor - 346, 48, 60, q !== 0, q < 0 ? 2 : 0);
      yield;
      s.streetLamp(-0.05 * W, floor + 14, 350);
      s.streetLamp(0.27 * W, floor + 14, 350);
      yield;
      // Where the street stops: the edge of the cloth has come loose, and there are the pots.
      const e = 0.4 * W;
      s.board('#4c3a34', [e, top - 60, W / 2 + 60, top - 60, W / 2 + 60, floor + 30, e + 26, floor + 30], { shade: 0 });
      for (let y = top; y < floor; y += 92) s.pen([e + 40, y, W / 2, y + 3, W / 2 + 60, y], 5, 0.4);
      const f = g.createLinearGradient(e - 50, 0, e + 30, 0);
      f.addColorStop(0, 'rgba(255,248,226,0)');
      f.addColorStop(1, 'rgba(255,248,226,0.6)');
      g.fillStyle = f;
      g.fillRect(e - 50, top - 60, 66, floor - top + 80);
      s.shape('#efe2c4', [e + 6, floor - 210, e + 62, floor - 120, e + 96, floor - 40, e + 88, floor + 14, e + 18, floor + 18], { shade: 11 });
      s.ladder(e + 96, floor + 18, 380, 40);
      for (const [q, k] of [[60, '#4f7a9a'], [118, '#d9a441'], [176, '#a8483c']] as const) s.bucket(e + q, floor + 20, 0.72, k);
    },
    live({ g, t, top, floor, W }) {
      rain(g, t, W * 0.88, top, floor, 74, -0.06 * W);
    },
  },
};

/** Rain, for the theatre: slips of silver paper on threads, that all come down together. */
function rain(g: CanvasRenderingContext2D, t: number, W: number, top: number, floor: number, n: number, off = 0): void {
  g.lineCap = 'round';
  for (const [k, a, w] of [[0, 0.3, 2], [1, 0.62, 3]] as const) {
    g.strokeStyle = `rgba(214,232,242,${a})`;
    g.lineWidth = w;
    g.beginPath();
    for (let i = k; i < n; i += 2) {
      const u = (t * (0.62 + k * 0.22) + i * 0.618) % 1;
      const x = off - W / 2 + ((i * 0.382) % 1) * W;
      const y = top - 40 + u * (floor - top + 30);
      g.moveTo(x, y);
      g.lineTo(x - 3, y + 24 + k * 8);
    }
    g.stroke();
  }
}
