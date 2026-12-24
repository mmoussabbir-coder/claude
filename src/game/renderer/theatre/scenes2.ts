// The sets of the second chapter: what a theatre keeps under its stage. The winches, the pit, the clocks, the beds of
// every last act, the moons, the kitchen… and a house cut in half where the people of this one live.

import type { Ctx } from './bake';
import { mix, rgba } from './gels';
import { Shop } from './pieces';
import { G, ground, spread, type SetScene } from './scene';
import { at, crescent, dress, hand, painted, pendant, pipe, placed, word } from './shelf';

const TAU = Math.PI * 2;

/* ------------------------------------------------------------------ what the prop makers left */

function lectern(s: Shop, x: number, y: number, k = 1): void {
  s.b.limb(s.mat('#4c4650'), [x, y, 7 * k, x + 2, y - 120 * k, 6 * k], { shade: 2 });
  for (const q of [-26, 26]) s.b.limb(s.mat('#4c4650'), [x, y - 22 * k, 6 * k, x + q * k, y + 4, 5 * k], { shade: 1 });
  s.board('#4c4650', at(x, y, k, [-40, -108, 40, -112, 44, -166, -36, -162]), { shade: 4, far: 0.5 });
  s.b.solid(s.mat('#f4ead0'), at(x, y, k, [-32, -114, 3, -112, 5, -172, -28, -170]), { shade: 3 });
  s.b.solid(s.mat('#f4ead0'), at(x, y, k, [3, -112, 36, -118, 40, -174, 5, -172]), { shade: 3 });
  for (let r = 0; r < 4; r++) for (const q of [-26, 10]) {
    s.pen(at(x, y, k, [q, -160 + r * 12, q + 22, -161 + r * 12]), 2, 0.5);
    s.b.dot(s.ink(0.8), x + (q + 4 + ((r * 7) % 15)) * k, y + (-157 + r * 12) * k, 2.6 * k);
  }
}
function bass(s: Shop, x: number, y: number, k: number, lean = 0, c = '#b9703f'): void {
  s.g.save();
  s.g.translate(x, y);
  s.g.rotate(lean);
  s.b.limb(s.mat('#3a2620'), [0, -190 * k, 13 * k, 0, -330 * k, 10 * k], { shade: 3 });
  s.b.egg(s.mat('#8a5b3c'), 5 * k, -338 * k, 14 * k, 14 * k, 0, { shade: 3 });
  for (const q of [-1, 1]) for (const v of [-318, -300]) s.b.limb(s.mat('#d9a441'), [q * 6 * k, v * k, 4, q * 20 * k, (v - 3) * k, 5], { shade: 1 });
  s.shape(c, at(0, 0, k, [0, -214, 34, -204, 50, -168, 34, -132, 38, -108, 66, -66, 48, -14, 0, -4, -48, -14, -66, -66, -38, -108, -34, -132, -50, -168, -34, -204]), { shade: 11 * k });
  for (const q of [-1, 1]) s.pen(at(0, 0, k, [q * 24, -100, q * 32, -84, q * 26, -66, q * 34, -52]), 5 * k, 0.9);
  s.b.solid(s.mat('#3a2620'), at(0, 0, k, [-7, -196, 7, -196, 9, -96, -9, -96]), { shade: 2 });
  s.b.solid(s.mat('#e4c48a'), at(0, 0, k, [-20, -70, 20, -70, 15, -80, -15, -80]), { shade: 2 });
  for (const q of [-4, -1, 2, 5]) s.pen(at(0, 0, k, [q, -300, q, -32]), 1.6, 0.8, '#f0e2c0');
  s.b.limb(s.mat('#4c4650'), [0, -4 * k, 5 * k, 0, 16 * k, 3 * k], { shade: 0 });
  s.g.restore();
}
function drum(s: Shop, x: number, y: number, r: number, c = '#c4574a'): void {
  s.shape(c, [x - r, y - r * 0.9, x - r, y - r * 0.9, x + r, y - r * 0.9, x + r, y - r * 0.9, x + r * 0.96, y, x + r * 0.96, y, x, y + r * 0.13, x - r * 0.96, y, x - r * 0.96, y], { shade: 9 });
  for (let i = 0; i < 6; i++) s.pen([x - r + (i * r) / 3 + 4, y - r * 0.82, x - r + ((i + 0.5) * r) / 3, y - 4, x - r + ((i + 1) * r) / 3 - 4, y - r * 0.82], 4, 0.95, '#f0dcae');
  s.b.egg(s.mat('#f4ead2'), x, y - r * 0.9, r * 1.02, r * 0.24, 0, { shade: 4 });
}
function trumpet(s: Shop, x: number, y: number, k: number, a: number): void {
  s.g.save();
  s.g.translate(x, y);
  s.g.rotate(a);
  s.b.limb(s.mat('#e0ac4a'), at(0, 0, k, []).concat([-90 * k, 0, 7 * k, 40 * k, 0, 8 * k]), { shade: 2 });
  s.b.stroke(at(0, 0, k, [-40, 0, -52, 26, 0, 34, 34, 26, 26, 2]), 8 * k, s.col('#c98f36'), 0.8);
  for (const q of [-18, 0, 18]) s.b.limb(s.mat('#f0c56a'), [q * k, -22 * k, 6 * k, q * k, 28 * k, 6 * k], { shade: 1 });
  s.shape('#e0ac4a', at(0, 0, k, [36, -6, 70, -10, 104, -34, 104, -34, 108, 0, 104, 34, 104, 34, 70, 10, 36, 6]), { shade: 6, far: 0.4 });
  s.g.restore();
}
/** A brass bed, made; `no` is sewn on the blanket. */
function bed(s: Shop, x: number, y: number, k: number, c: string, no?: string): void {
  s.rect('#e9e0cf', x - 124 * k, y - 66 * k, 248 * k, 40 * k, { shade: 6 });
  s.shape(c, at(x, y, k, [-70, -70, -30, -78, 60, -76, 122, -68, 128, -40, 124, -16, 90, -22, 50, -12, 10, -20, -30, -12, -72, -20]), { shade: 9 });
  for (let i = 0; i < 4; i++) s.pen(at(x, y, k, [-40 + i * 40, -72, -36 + i * 40, -48, -44 + i * 40, -22]), 3, 0.3);
  s.shape('#fbf4e2', at(x, y, k, [-122, -66, -116, -92, -84, -96, -58, -84, -56, -66]), { shade: 6, far: 0.4 });
  for (const [q, h] of [[-130, 140], [130, 96]] as const) {
    for (const r of [-16, 16]) s.b.limb(s.mat('#d9a441'), [x + (q + r) * k, y + 4, 7 * k, x + (q + r) * k, y - h * k, 7 * k], { shade: 2 });
    s.b.stroke(at(x, y, k, [q - 16, -h, q, -h - 16, q + 16, -h]), 8 * k, s.col('#d9a441'), 0.9);
    for (const r of [-16, 16]) s.b.egg(s.mat('#f0c56a'), x + (q + r) * k, y - h * k - 3, 7 * k, 7 * k, 0, { shade: 2 });
  }
  if (no) {
    s.b.solid(s.mat('#fbf4e2'), at(x, y, k, [14, -62, 62, -62, 62, -30, 14, -30]), { shade: 2 });
    word(s, no, x + 38 * k, y - 45 * k, 28 * k, 0.9);
  }
}
function rail(s: Shop, x: number, y: number, w: number, h: number): void {
  for (const q of [0, w]) s.b.limb(s.mat('#8f8a94'), [x + q, y - h, 9, x + q, y, 9], { shade: 3 });
  s.b.limb(s.mat('#a9a4ae'), [x - 8, y - h, 9, x + w + 8, y - h, 9], { shade: 3 });
  for (const q of [0, w]) s.b.egg(s.mat('#4c4650'), x + q, y + 8, 12, 12, 0, { shade: 3 });
}
function gauge(s: Shop, x: number, y: number, r: number): void {
  s.b.egg(s.mat('#d9a441'), x, y, r + 7, r + 7, 0, { shade: 4 });
  s.b.egg(s.mat('#f6ecd2'), x, y, r, r, 0, { shade: 3 });
  for (let i = 0; i < 9; i++) {
    const a = 2.4 + (i / 8) * 4.5;
    s.pen([x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72, x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9], 3, 0.9, i > 6 ? '#c4311f' : undefined);
  }
}
function pot(s: Shop, x: number, y: number, r: number, c = '#c97a4a'): void {
  s.rect(c, x - r, y - r * 1.1, r * 2, r * 1.1, { shade: 7, far: 0.5 });
  s.b.limb(s.mat(c), [x - r * 1.05, y - r * 1.12, 6, x + r * 1.05, y - r * 1.12, 6], { shade: 2 });
  s.b.egg(s.mat('#2f2630'), x, y - r * 1.34, 6, 6, 0, { shade: 1 });
  for (const q of [-1, 1]) s.pen([x + q * r, y - r * 0.8, x + q * r * 1.35, y - r * 0.7, x + q * r, y - r * 0.55], 6, 0.9);
}
function plates(s: Shop, x: number, y: number, n: number): void {
  for (let i = 0; i < n; i++) s.b.egg(s.mat(i % 3 ? '#f2ead8' : '#d6e0e0'), x + Math.sin(i * 2.3) * 4, y - 6 - i * 9, 34, 8, 0, { shade: 2 });
}
function stove(s: Shop, x: number, y: number, k = 1): void {
  s.rect('#3f3c46', x - 110 * k, y - 130 * k, 220 * k, 140 * k, { shade: 10 });
  s.rect('#58545e', x - 118 * k, y - 142 * k, 236 * k, 16 * k, { shade: 4, flat: true });
  s.glow(x - 40 * k, y - 62 * k, 150 * k, '255,140,60', 0.55);
  s.b.solid(s.mat('#ff9a4a'), at(x, y, k, [-84, -92, 4, -92, 4, -34, -84, -34]), { shade: 5 });
  for (let i = 0; i < 6; i++) s.pen(at(x, y, k, [-76 + i * 15, -92, -76 + i * 15, -34]), 5 * k, 0.95);
  for (const q of [34, 62, 90]) s.b.egg(s.mat('#d9a441'), x + q * k, y - 108 * k, 8 * k, 8 * k, 0, { shade: 2 });
  s.rect('#4c4954', x + 26 * k, y - 88 * k, 72 * k, 54 * k, { flat: true, shade: 5 });
  pipe(s, [x + 84 * k, y - 140 * k, x + 84 * k, y - 420 * k], 26 * k, '#4c4954');
}
function mirror(s: Shop, x: number, y: number, w: number, h: number): void {
  const p = s.rect('#8fb0b8', x, y - h, w, h, { shade: 5 });
  s.b.inside(p, () => {
    s.g.fillStyle = 'rgba(240,250,255,0.24)';
    for (const [q, d] of [[0.1, 60], [0.5, 26], [0.72, 90]]) {
      s.g.beginPath();
      s.g.moveTo(x + w * q, y);
      s.g.lineTo(x + w * q + h * 0.5, y - h);
      s.g.lineTo(x + w * q + h * 0.5 + d, y - h);
      s.g.lineTo(x + w * q + d, y);
      s.g.fill();
    }
  });
}
function shield(s: Shop, x: number, y: number, k: number, c: string, sign: number): void {
  s.shape(c, at(x, y, k, [-46, -54, -46, -54, 0, -62, 46, -54, 46, -54, 46, 0, 26, 40, 0, 60, -26, 40, -46, 0]), { shade: 9 });
  const m = s.mat('#f4e2b4');
  if (sign === 0) s.b.egg(m, x, y - 4 * k, 20 * k, 20 * k, 0, { shade: 4 });
  else if (sign === 1) s.b.blob(m, at(x, y, k, [-24, 14, -20, -18, -8, 0, 0, -30, 8, 0, 20, -18, 24, 14]), { shade: 4 });
  else for (const v of [-26, -4, 18]) s.pen(at(x, y, k, [-36, v, -12, v - 10, 12, v + 6, 36, v - 4]), 8 * k, 0.9, '#f4e2b4');
}
/** A stage sabre: a round guard, and a blade that bends. */
function sabre(s: Shop, x: number, y: number, l: number, a: number): void {
  s.g.save();
  s.g.translate(x, y);
  s.g.rotate(a);
  s.b.blob(s.mat('#c9d0d4'), [0, -5, l * 0.5, -14, l, -30, l * 0.52, -2, 0, 5], { shade: 3 });
  s.b.limb(s.mat('#5a3524'), [-34, 2, 9, 0, 0, 9], { shade: 2 });
  s.b.stroke([2, -14, -20, -22, -40, 2], 6, s.col('#e0ac4a'), 0.7);
  s.g.restore();
}
function cannon(s: Shop, x: number, y: number, k: number): void {
  s.shape('#4a5560', at(x, y, k, [-90, -66, -104, -88, -86, -112, 100, -146, 100, -146, 112, -112, 112, -112, -70, -58]), { shade: 10 });
  s.b.egg([s.col('#1c1220'), 'K', 'k'], x + 106 * k, y - 129 * k, 8 * k, 17 * k, -0.2, { shade: 0, rim: 0 });
  s.b.egg(s.mat('#a9704a'), x - 20 * k, y - 46 * k, 50 * k, 50 * k, 0, { shade: 8 });
  for (let i = 0; i < 6; i++) s.b.limb(s.mat('#7a4c34'), [x - 20 * k, y - 46 * k, 8 * k, x + (-20 + Math.cos(i * 1.047) * 40) * k, y + (-46 + Math.sin(i * 1.047) * 40) * k, 7 * k], { shade: 2 });
  s.b.limb(s.mat('#a9704a'), [x - 60 * k, y - 50 * k, 18 * k, x - 160 * k, y - 4, 14 * k], { shade: 4 });
}
/** The box a lady is sawn in half in. */
function sawn(s: Shop, x: number, y: number, k: number): void {
  for (const [q, c] of [[-128, '#7c4a8c'], [18, '#7c4a8c']] as const) {
    s.rect(c, x + q * k, y - 120 * k, 118 * k, 76 * k, { shade: 9 });
    for (let i = 0; i < 3; i++) s.star(x + (q + 24 + i * 35) * k, y - (80 + (i % 2) * 14) * k, 11 * k, '#f0c95a');
    for (const r of [12, 100]) s.b.limb(s.mat('#d9a441'), [x + (q + r) * k, y - 44 * k, 8 * k, x + (q + r) * k, y + 4, 6 * k], { shade: 2 });
  }
  s.b.egg(s.mat('#f1c9a4'), x - 146 * k, y - 84 * k, 19 * k, 22 * k, 0, { shade: 5 });
  s.b.blob(s.mat('#c9803a'), at(x, y, k, [-164, -92, -160, -112, -140, -112, -128, -98, -150, -100, -160, -84]), { shade: 3 });
  for (const v of [-94, -72]) {
    s.b.limb(s.mat('#f1c9a4'), [x + 136 * k, y + v * k, 10 * k, x + 154 * k, y + v * k, 9 * k], { shade: 2 });
    s.b.blob(s.mat('#c4311f'), at(x, y, k, [150, v + 7, 152, v - 12, 162, v - 16, 164, v + 7]), { shade: 2 });
  }
}
function topHat(s: Shop, x: number, y: number, k: number, up = false): void {
  s.shape('#2c2838', at(x, y, k, up ? [-46, 0, -56, -74, -56, -74, 56, -74, 56, -74, 46, 0, 46, 0, -46, 0] : [-42, -6, -52, -84, -52, -84, 52, -84, 52, -84, 42, -6]), { shade: 8 });
  s.b.limb(s.mat('#2c2838'), [x - 72 * k, y + (up ? -76 : -4) * k, 9 * k, x + 72 * k, y + (up ? -76 : -4) * k, 9 * k], { shade: 3 });
  s.pen(at(x, y, k, [-46, up ? -14 : -24, 0, up ? -10 : -20, 46, up ? -14 : -24]), 15 * k, 0.95, '#c4574a');
}
function card(s: Shop, x: number, y: number, k: number, a: number, t: string, red: boolean): void {
  s.g.save();
  s.g.translate(x, y);
  s.g.rotate(a);
  s.rect('#fbf4e2', -30 * k, -44 * k, 60 * k, 88 * k, { shade: 4, far: 0.5 });
  word(s, t, 0, 4 * k, 48 * k, 0.9, red ? '#c4311f' : '#1c1220');
  s.g.restore();
}
/** A small cased clock of any shape. */
function wallClock(s: Shop, x: number, y: number, r: number, c: string, h: number, kind: number): void {
  if (kind === 1) s.shape(c, [x - r * 1.3, y + r * 1.4, x - r * 1.3, y + r * 1.4, x - r * 1.2, y - r * 0.8, x, y - r * 1.8, x + r * 1.2, y - r * 0.8, x + r * 1.3, y + r * 1.4, x + r * 1.3, y + r * 1.4], { shade: 7 });
  else if (kind === 2) s.rect(c, x - r * 1.3, y - r * 1.3, r * 2.6, r * 3.4, { shade: 7 });
  else s.b.egg(s.mat(c), x, y, r * 1.24, r * 1.24, 0, { shade: 6 });
  s.b.egg(s.mat('#f6ead0'), x, y, r, r, 0, { shade: 4 });
  for (let i = 0; i < 12; i++) s.b.dot(s.ink(0.8), x + Math.cos((i / 12) * TAU) * r * 0.8, y + Math.sin((i / 12) * TAU) * r * 0.8, i % 3 ? r * 0.05 : r * 0.09);
  const m = (h % 1) * TAU - Math.PI / 2;
  const q = (h / 12) * TAU - Math.PI / 2;
  s.pen([x, y, x + Math.cos(q) * r * 0.5, y + Math.sin(q) * r * 0.5], 6, 0.95);
  s.pen([x, y, x + Math.cos(m) * r * 0.74, y + Math.sin(m) * r * 0.74], 4, 0.95);
}

/* ------------------------------------------------------------------ the rooms */

/** Rows of the floors of the house cut in half (chapters/ch2.ts). */
const STOREYS = [51, 44, 37, 30, 23, 16, 9] as const;

export const SCENES_2: Record<string, SetScene> = {
  /* 1. Right under the boards: posts, ropes, and the lift that brings up ghosts. */
  pw_d50_trappes: {
    gel: G('#15201f', '#e8bd7c', '#0c1414', '#e6d3b0', '#8e7a5e', '#cdbfa2'),
    finish: 'boards',
    floor: 27,
    top: 3,
    *back(s) {
      s.cloth('#22332f', '#6d5a40', 0, -60, 760, 0.6);
      yield;
      const { W, H } = s;
      for (let y = -H / 2 + 40; y < H / 2; y += 190) {
        s.rect('#6f5a42', -W / 2 - 10, y, W + 20, 22, { shade: 5 });
        yield;
        for (let x = -W / 2 + 60 + (Math.round(y) % 2) * 40; x < W / 2; x += 170) s.b.limb(s.mat('#7d664a'), [x, y - 176, 15, x + 4, y + 4, 15], { shade: 4 });
        yield;
      }
    },
    *near(s) {
      const { W, floor, top } = s;
      ground(s, '#54452f');
      for (const u of [-0.4, 0.4]) {
        s.rect('#a5794c', u * W - 20, top - 200, 40, floor - top + 240, { shade: 9 });
        for (let y = top + 80; y < floor; y += 330) for (const q of [-1, 1]) s.b.limb(s.mat('#a5794c'), [u * W + q * 12, y + 110, 17, u * W + q * 96, y, 17], { shade: 5 });
        yield;
      }
      // The great wheel that lets a whole forest down.
      s.cog(-0.12 * W, top + 330, 150, 20, '#b98a43', 0.2);
      s.cog(0.1 * W, top + 470, 96, 14, '#8f8a84', 0.1);
      s.pen([-0.12 * W - 148, top + 330, -0.12 * W - 150, floor], 9, 0.9, '#e0c896');
      s.pen([-0.12 * W + 148, top + 330, -0.12 * W + 146, floor], 9, 0.9, '#e0c896');
      yield;
      pendant(s, 0.24 * W, top + 180);
      pendant(s, -0.28 * W, top + 700, '#8a5a4a');
      yield;
      // The lift for ghosts, with one waiting.
      const x = 0.2 * W;
      const y = floor + 10;
      s.rect('#8a6844', x - 110, y - 36, 220, 26, { shade: 5 });
      for (const q of [-100, 100]) s.b.limb(s.mat('#8f8a94'), [x + q, y - 30, 9, x + q, y - 420, 9], { shade: 3 });
      s.shape('#ece6da', [x - 60, y - 38, x - 58, y - 170, x - 30, y - 232, x + 10, y - 238, x + 40, y - 204, x + 60, y - 150, x + 64, y - 38, x + 40, y - 52, x + 18, y - 36, x - 8, y - 52, x - 34, y - 36], { shade: 10 });
      for (const q of [-18, 14]) s.b.egg([s.col('#1c1220'), 'K', 'k'], x + q, y - 184, 8, 11, 0, { shade: 0, rim: 0 });
      s.pen([x - 14, y - 150, x, y - 144, x + 12, y - 152], 5, 0.9);
      yield;
      s.crate(-0.3 * W, floor + 20, 150, 92, 'FUMÉE');
      s.crate(-0.3 * W + 20, floor - 72, 100, 64, 'NEIGE');
      s.bucket(-0.06 * W, floor + 20, 0.95, '#c4483a', 'SABLE');
    },
  },

  /* 2. The orchestra pit. The orchestra left; the metronome was not told. */
  pw_d1_battement: {
    gel: G('#261820', '#ffc07a', '#180d14', '#ecd6b4', '#a5805e', '#d8c0a6'),
    finish: 'panel',
    floor: 9,
    top: 2,
    *back(s) {
      s.cloth('#4a2a34', '#8a5546', 60, 20, 640, 0.65);
      yield;
      s.seats(s.floor - 170, 3, '#9a4452');
      yield;
      s.rect('#8f5f42', -s.W / 2 - 10, s.floor - 60, s.W + 20, 220, { shade: 8, flat: true });
      for (let x = -s.W / 2; x < s.W / 2; x += 88) s.rect('#a6714e', x + 8, s.floor - 44, 70, 140, { shade: 5, flat: true });
    },
    *near(s) {
      const { W, floor, top } = s;
      ground(s, '#5e3a34');
      bass(s, -0.36 * W, floor + 14, 1.05, -0.16);
      yield;
      lectern(s, -0.27 * W, floor + 24, 1);
      lectern(s, -0.17 * W, floor + 30, 0.92);
      yield;
      // The conductor's rostrum, and the metronome that took over.
      const x = 0;
      s.rect('#8a5a3e', x - 150, floor - 10, 300, 40, { shade: 7 });
      s.rect('#a06c48', x - 120, floor - 40, 240, 34, { shade: 6 });
      s.shape('#a8623c', [x - 92, floor - 40, x - 92, floor - 40, x - 34, floor - 304, x - 34, floor - 304, x, floor - 326, x + 34, floor - 304, x + 34, floor - 304, x + 92, floor - 40, x + 92, floor - 40], { shade: 14 });
      s.b.solid(s.mat('#f4e6c6'), [x - 26, floor - 280, x + 26, floor - 280, x + 58, floor - 90, x - 58, floor - 90], { shade: 6 });
      for (let i = 0; i < 9; i++) s.pen([x - 14 - i * 2, floor - 262 + i * 19, x + 14 + i * 2, floor - 262 + i * 19], 3, 0.6);
      yield;
      drum(s, 0.19 * W, floor + 16, 74);
      drum(s, 0.27 * W, floor + 24, 48, '#4f8a94');
      yield;
      bass(s, 0.36 * W, floor + 16, 0.86, 0.14, '#a5623a');
      lectern(s, 0.44 * W, floor + 28, 0.96);
      trumpet(s, 0.13 * W, floor - 6, 0.8, -0.5);
      yield;
      pendant(s, -0.22 * W, top + 130, '#4c6a64');
      pendant(s, 0.22 * W, top + 110, '#4c6a64');
    },
    live({ g, beat, floor }) {
      // It knocks at each end when the blocks of the room change.
      placed(g, 0, floor - 86, beat * 0.42, () => {
        g.fillStyle = '#2a1a1e';
        g.fillRect(-4, -232, 8, 236);
        g.fillStyle = '#d9a441';
        g.fillRect(-2.5, -230, 5, 232);
        g.fillStyle = '#2a1a1e';
        g.fillRect(-17, -178, 34, 30);
        g.fillStyle = '#e8b84e';
        g.fillRect(-14, -175, 28, 24);
      });
    },
  },

  /* 3. The clock maker's. No two agree. */
  pw_d4_mur: {
    gel: G('#1a1c2c', '#f2c98c', '#10111c', '#ead8ba', '#94826e', '#cfc0ac'),
    finish: 'paper',
    floor: 6,
    top: 1,
    *back(s) {
      const { W, H, g } = s;
      s.cloth('#3c4868', '#6a6c86', 0, 0, 680, 0.55);
      for (let x = -W / 2; x < W / 2; x += 64) {
        g.fillStyle = rgba(s.col('#8f9cc0'), 0.3);
        g.fillRect(x, -H / 2, 30, H);
      }
      yield;
      yield* spread(s, 13, (x, i) => wallClock(s, x, s.top + 60 + ((i * 97) % 190), 26 + ((i * 7) % 18), ['#8a5b3c', '#6a4a58', '#a8784a'][i % 3], (i * 5.37) % 12, i % 3), 0.8);
    },
    *near(s) {
      const { W, floor, top } = s;
      ground(s, '#4a3a44');
      yield* spread(s, 8, (x, i) => wallClock(s, x, top + 80 + ((i * 131) % 150), 40 + ((i * 11) % 26), ['#b9783e', '#4f7f86', '#a8504a', '#d0a24e'][i % 4], (i * 3.71 + 1) % 12, (i + 1) % 3), 0.35);
      // The bench under them: cog wheels, a glass, tea.
      s.rect('#8a5b3c', -0.16 * W, floor - 90, 0.3 * W, 26, { shade: 5 });
      for (const u of [-0.14, 0.12]) s.rect('#7a4c34', u * W, floor - 66, 20, 100, { shade: 4 });
      yield;
      s.cog(-0.08 * W, floor - 128, 34, 11, '#c99a4a', 0.2);
      s.cog(-0.03 * W, floor - 114, 22, 9, '#9a9aa4', 0.5);
      s.cog(0.07 * W, floor - 124, 30, 12, '#b9783e', 0);
      yield;
      s.clock(-0.37 * W, floor + 14, 330);
      s.clock(0.36 * W, floor + 14, 370);
    },
    live({ g, t, floor, W }) {
      for (const [u, h, w] of [[-0.37, 330, 3.1], [0.36, 370, 2.2]]) {
        placed(g, u * W, floor + 14 - h * 0.62 + 6, Math.sin(t * w) * 0.17, () => {
          g.fillStyle = '#8a6430';
          g.fillRect(-2, 0, 4, h * 0.26);
          g.fillStyle = '#17101a';
          g.beginPath();
          g.arc(0, h * 0.27, 14, 0, 7);
          g.fill();
          g.fillStyle = '#d9a94e';
          g.beginPath();
          g.arc(0, h * 0.27, 11.5, 0, 7);
          g.fill();
        });
      }
    },
  },

  /* 4. What the conjurors forgot. */
  pw_d51_double_fond: {
    gel: G('#241436', '#e8a4d0', '#160c22', '#ead6d2', '#94728a', '#cdb6c0'),
    finish: 'paper',
    floor: 14,
    top: 2,
    *back(s) {
      s.cloth('#3a2050', '#8a4a78', 0, 0, 760, 0.7);
      yield;
      yield* spread(s, 14, (x, i) => s.star(x, s.top + 40 + ((i * 83) % 300), 14 + (i % 4) * 6, i % 2 ? '#e8b84e' : '#d8a8d0'));
      s.drape('#4a2a6a', -s.W / 2 - 10, s.top - 60, 300, s.floor - s.top + 140, 120, { fringe: '#d9a441', tie: 0.5 });
      yield;
      s.drape('#4a2a6a', s.W / 2 - 290, s.top - 60, 300, s.floor - s.top + 140, -120, { fringe: '#d9a441', tie: 0.5 });
    },
    *near(s) {
      const { W, floor, top } = s;
      ground(s, '#46305a');
      // Cards thrown in the air, and never come down.
      for (const [i, q] of (['A', '7', 'R', '3', 'D', '9', 'V', '2'] as const).entries()) card(s, -0.4 * W + i * 0.115 * W, top + 130 + Math.sin(i * 1.9) * 70, 0.95, Math.sin(i * 2.7) * 0.7, q, i % 2 === 0);
      yield;
      sawn(s, -0.24 * W, floor + 14, 1.1);
      yield;
      topHat(s, 0.02 * W, floor + 20, 1.3, true);
      for (const q of [-1, 1]) s.shape('#f4ece0', at(0.02 * W, floor - 80, 1, [q * 6, 10, q * 4, -40, q * 16, -86, q * 28, -80, q * 26, -36, q * 20, 10]), { shade: 5, far: 0.4 });
      yield;
      // A tall cabinet nobody has come out of yet.
      const x = 0.24 * W;
      s.rect('#8a3a58', x - 80, floor - 330, 160, 350, { shade: 12 });
      s.rect('#2a1430', x - 60, floor - 306, 120, 310, { flat: true, shade: 8, rim: 0 });
      s.board('#a84a6a', [x + 58, floor - 306, x + 128, floor - 330, x + 128, floor + 28, x + 58, floor + 4], { shade: 7 });
      s.star(x + 94, floor - 160, 24, '#f0c95a');
      for (const q of [-20, 18]) s.b.egg(s.mat('#fff2c0'), x + q, floor - 200, 9, 11, 0, { shade: 0 });
      yield;
      s.crate(0.4 * W, floor + 22, 160, 90, 'COLOMBES');
      s.crate(-0.45 * W, floor + 22, 130, 84, 'SCIES');
      pendant(s, 0.12 * W, top + 60, '#8a4a78');
    },
  },

  /* 5. A bed for every last act. */
  pw_d7_ressort: {
    gel: G('#1a2636', '#f0d2b0', '#101924', '#ecdfcc', '#92909a', '#c8c6c4'),
    finish: 'hull',
    floor: 10,
    top: 1,
    *back(s) {
      s.cloth('#33485e', '#8a8494', -60, 0, 640, 0.6);
      yield;
      for (let r = 0; r < 2; r++) for (let x = -s.W / 2 + 60 + r * 90; x < s.W / 2; x += 240) {
        bed(s, x, s.floor - 30 - r * 170, 0.62, ['#a86a72', '#6a86a0', '#b8985a', '#7a9a80'][Math.abs(Math.round(x / 50) + r) % 4]);
        yield;
      }
    },
    *near(s) {
      const { W, floor, top } = s;
      ground(s, '#50566a');
      bed(s, -0.33 * W, floor + 14, 1.05, '#c4574a', 'I');
      yield;
      // Three mattresses, one on the other, and what jumped out of them.
      for (let i = 0; i < 3; i++) s.shape(['#d8c4a4', '#a8bcc4', '#d8a89a'][i], [-0.12 * W, floor + 12 - i * 40, -0.12 * W, floor - 24 - i * 40, 0, floor - 30 - i * 40, 0.13 * W, floor - 24 - i * 40, 0.13 * W, floor + 12 - i * 40, 0, floor + 16 - i * 40], { shade: 6 });
      for (const [x, h] of [[-0.06, 86], [0.05, 60]] as const) {
        const p: number[] = [];
        for (let i = 0; i <= 12; i++) p.push(x * W + (i % 2 ? 15 : -15), floor - 116 - (i / 12) * h);
        s.b.stroke(p, 8, s.col('#c8ccd4'), 0.8);
      }
      yield;
      bed(s, 0.3 * W, floor + 14, 0.98, '#5f8f86', 'II');
      yield;
      pendant(s, 0.02 * W, top + 90, '#7c6aa6');
      s.frame(-0.18 * W, top + 150, 120, 90, (x, y) => {
        s.b.blob(s.mat('#efe6d6'), [x - 40, y + 20, x - 20, y - 6, x + 20, y - 10, x + 44, y + 20], { shade: 4 });
        word(s, 'ZZZ', x + 14, y - 22, 26, 0.7);
      });
      yield;
      s.rect('#b98a58', 0.42 * W, floor - 80, 74, 100, { shade: 6 });
      s.b.limb(s.mat('#f4ead2'), [0.42 * W + 36, floor - 82, 14, 0.42 * W + 36, floor - 116, 12], { shade: 3 });
      s.b.blob(s.mat('#ffd070'), [0.42 * W + 28, floor - 124, 0.42 * W + 36, floor - 150, 0.42 * W + 44, floor - 124], { shade: 0 });
      s.glow(0.42 * W + 36, floor - 134, 170, '255,208,120', 0.6);
    },
  },

  /* 6. A deep shaft, where the moons are put away in the daytime. */
  pw_d9_puits: {
    gel: G('#0e1430', '#c8d0f0', '#080c1e', '#dcdce4', '#7e84a0', '#b4b8cc'),
    finish: 'stone',
    floor: 22,
    top: 1,
    *back(s) {
      s.cloth('#141c44', '#4a5688', 40, -160, 620, 0.7);
      yield;
      yield* spread(s, 12, (x, i) => s.star(x, -s.H / 2 + 80 + ((i * 211) % 900), 10 + (i % 3) * 6));
      s.moon(-190, s.top + 260, 66, '#c8cce0');
      crescent(s, 240, s.top + 480, 46, '#c8b88a');
    },
    *near(s) {
      const { W, floor, top } = s;
      crescent(s, -0.1 * W, top + 190, 88);
      yield;
      s.moon(0.14 * W, top + 420, 74, '#f4e4b0');
      // A label, as on any other coat.
      s.rect('#f3e8cc', 0.14 * W + 34, top + 470, 74, 38, { shade: 2 });
      hand(s, 'pleine', 0.14 * W + 71, top + 496, 25, -0.05);
      yield;
      crescent(s, -0.16 * W, top + 640, 60, '#e8c0a0');
      s.moon(0.06 * W, top + 860, 52, '#d8a080');
      s.rect('#f3e8cc', 0.06 * W + 24, top + 896, 78, 38, { shade: 2 });
      hand(s, 'rousse', 0.06 * W + 63, top + 922, 25, 0.06);
      yield;
      ground(s, '#3a4060');
      s.ladder(-0.2 * W, floor + 20, 330, 40);
      s.crate(0.12 * W, floor + 24, 150, 84, 'ÉTOILES');
      // The lamp that never sleeps: one bare bulb on a stick, alight.
      const x = -0.02 * W;
      s.b.limb(s.mat('#8f8a94'), [x, floor + 12, 7, x, floor - 170, 6], { shade: 2 });
      s.rect('#5c5864', x - 34, floor + 6, 68, 16, { shade: 3 });
      s.glow(x, floor - 186, 330, '255,224,150', 0.75);
      s.b.egg(s.mat('#fff0b8'), x, floor - 188, 15, 18, 0, { shade: 2 });
      for (let i = 0; i < 3; i++) s.pen([x - 20 + i * 20, floor - 168, x - 25 + i * 25, floor - 190, x - 12 + i * 12, floor - 214], 3, 0.9);
    },
  },

  /* 7. The wardrobe, as the moths left it. */
  pw_d54_mites: {
    gel: G('#2c1a20', '#ffcf9a', '#1a0e14', '#f0dcc4', '#a8806c', '#dcc2b0'),
    finish: 'panel',
    floor: 12,
    top: 2,
    *back(s) {
      s.cloth('#6a3a44', '#a8705e', 0, 20, 800, 0.6);
      yield;
      for (let r = 0; r < 2; r++) {
        const y = s.top + 30 + r * 190;
        s.b.limb(s.mat('#a9a4ae'), [-s.W / 2 - 10, y, 7, s.W / 2 + 10, y, 7], { shade: 2 });
        for (let i = 0; i * 62 < s.W; i++) {
          dress(s, -s.W / 2 + 20 + i * 62, y + 34, 130, ['#b05a5a', '#6a86a0', '#b8985a', '#7a6a9a', '#7a9a80'][(i * 3 + r) % 5]);
          if (i % 5 === 4) yield;
        }
      }
    },
    *near(s) {
      const { W, floor, top } = s;
      ground(s, '#5a3a3c');
      const cs = ['#d9745a', '#4f8a94', '#e0b24a', '#8a6aa6', '#c4486a', '#6a9a72'];
      for (const [i, u] of [-0.46, -0.17, 0.1, 0.35].entries()) {
        const w = 0.18 * W;
        rail(s, u * W, floor + 10, w, 300);
        for (let k = 0; k < 4; k++) dress(s, u * W + 40 + (k * (w - 80)) / 3, floor - 252, 226 - (k % 2) * 22, cs[(i * 4 + k) % 6], 2 + ((i + k) % 3));
        yield;
      }
      // A tailor's dummy with a tape round its neck
      const x = -0.225 * W;
      s.b.limb(s.mat('#7a4c34'), [x, floor + 14, 9, x, floor - 110, 9], { shade: 2 });
      s.shape('#e4cfae', [x - 40, floor - 210, x - 14, floor - 226, x + 14, floor - 226, x + 40, floor - 210, x + 32, floor - 170, x + 24, floor - 146, x + 38, floor - 104, x - 38, floor - 104, x - 24, floor - 146, x - 32, floor - 170], { shade: 9 });
      s.pen([x - 18, floor - 224, x - 22, floor - 170, x - 14, floor - 120], 8, 0.95, '#f0c95a');
      s.pen([x + 16, floor - 224, x + 24, floor - 180, x + 18, floor - 140], 8, 0.95, '#f0c95a');
      yield;
      for (const u of [-0.3, 0.04, 0.3]) pendant(s, u * W, top + 50, '#a8504a', 300);
      s.crate(0.045 * W, floor + 24, 110, 66, 'NAPHTALINE');
    },
  },

  /* The act nobody ends any more: a magician's stage, all green baize and gold, and what he fed his rabbit. */
  pw_d56_lapin: {
    gel: G('#0e2c2a', '#f4d890', '#081816', '#ece6cc', '#7c9a86', '#bccab2'),
    finish: 'panel',
    floor: 14,
    top: 2,
    *back(s) {
      s.cloth('#123c38', '#5e8a5a', 0, 40, 820, 0.7);
      yield;
      // Rays from behind the table, and stars cut out of tin.
      for (let i = 0; i < 11; i++) {
        const a = Math.PI * (1.06 + i * 0.088);
        const p = (q: number, r: number): [number, number] => [Math.cos(q) * r, s.floor - 60 + Math.sin(q) * r];
        s.shape('#1d5248', [...p(a, 90), ...p(a, 90), ...p(a - 0.03, 1100), ...p(a - 0.03, 1100), ...p(a + 0.03, 1100), ...p(a + 0.03, 1100)], { shade: 0, far: 0.2 });
      }
      yield;
      yield* spread(s, 12, (x, i) => s.star(x, s.top + 60 + ((i * 97) % 280), 13 + (i % 3) * 7, i % 3 ? '#d9b04e' : '#e8dcb0'));
      for (const q of [-1, 1]) s.drape('#7a2430', q < 0 ? -s.W / 2 - 10 : s.W / 2 - 330, s.top - 60, 340, s.floor - s.top + 140, q * -130, { fringe: '#d9a441', tie: 0.45 });
    },
    *near(s) {
      const { W, floor, top } = s;
      ground(s, '#1f4a44');
      // A row of cards as tall as a door.
      const big = (x: number, a: number, t: string, red: boolean, pip: number): void => {
        s.g.save();
        s.g.translate(x, floor + 16);
        s.g.rotate(a);
        s.b.limb(s.mat('#7a4c34'), [-10, 0, 9, 40, -120, 9], { shade: 2 });
        s.rect('#f6eed8', -84, -262, 168, 262, { shade: 9, far: 0.6 });
        s.pen([-70, -248, 70, -249, 71, -14, -70, -13, -70, -248], 3, 0.6, '#b8902e');
        const c = red ? '#b8362c' : '#241a28';
        if (pip === 0) s.shape(c, [0, -80, 0, -80, -52, -134, -44, -178, -14, -178, 0, -158, 0, -158, 14, -178, 44, -178, 52, -134], { shade: 7 });
        else if (pip === 1) s.shape(c, [0, -72, 0, -72, -44, -130, -44, -130, 0, -188, 0, -188, 44, -130, 44, -130], { shade: 7 });
        else s.star(0, -130, 50, c);
        for (const q of [-1, 1]) word(s, t, q * 56, q < 0 ? -218 : -30, 46, 0.95, c);
        s.g.restore();
      };
      for (const [i, q] of ([[-0.43, -0.05, 'R', true, 0], [-0.3, 0.04, '7', false, 2], [-0.17, -0.03, 'A', true, 1], [0.21, 0.05, '9', false, 2], [0.34, -0.04, 'D', true, 0], [0.46, 0.06, 'V', true, 1]] as const).entries()) {
        big(q[0] * W, q[1], q[2], q[3], q[4]);
        if (i % 2) yield;
      }
      // The table of the act: a cloth, a wand in its stand, a cage with its door open.
      const x = 0.02 * W;
      s.shape('#7a2430', [x - 150, floor - 128, x - 150, floor - 128, x + 150, floor - 128, x + 150, floor - 128, x + 172, floor + 12, x + 172, floor + 12, x + 90, floor + 20, x, floor + 12, x - 90, floor + 20, x - 172, floor + 12, x - 172, floor + 12], { shade: 13 });
      for (let i = 0; i < 6; i++) s.pen([x - 120 + i * 48, floor - 120, x - 126 + i * 50, floor - 60, x - 134 + i * 54, floor + 8], 4, 0.35);
      s.rect('#d9a441', x - 156, floor - 138, 312, 14, { shade: 3 });
      s.star(x, floor - 58, 34, '#f0c95a');
      yield;
      for (let i = 0; i < 6; i++) s.b.stroke([x + 50 + i * 16, floor - 138, x + 48 + i * 17, floor - 210, x + 90, floor - 252], 3.6, s.col('#e0ac4a'), 0.9);
      s.b.limb(s.mat('#e0ac4a'), [x + 42, floor - 142, 9, x + 138, floor - 142, 9], { shade: 2 });
      s.b.egg(s.mat('#e0ac4a'), x + 90, floor - 258, 9, 9, 0, { shade: 2 });
      s.b.limb(s.mat('#241a28'), [x - 118, floor - 146, 12, x - 32, floor - 232, 12], { shade: 3 });
      s.b.limb(s.mat('#f4ead0'), [x - 44, floor - 220, 13, x - 32, floor - 232, 13], { shade: 2 });
      yield;
      // Three carrots for tonight. He is clockwork: nobody had the heart to tell him.
      const cx = 0.115 * W;
      for (let i = 0; i < 4; i++) {
        for (const q of [-9, 0, 9]) s.b.stroke([cx - 48 + i * 32, floor - 78, cx - 48 + i * 32 + q, floor - 104, cx - 48 + i * 32 + q * 2.2, floor - 124 - (i % 2) * 8], 7, s.col('#6fa05a'), 0.3);
        s.b.blob(s.mat('#e8843a'), [cx - 60 + i * 32, floor - 80, cx - 36 + i * 32, floor - 80, cx - 42 + i * 32, floor - 30, cx - 54 + i * 32, floor - 30], { shade: 4 });
      }
      s.crate(cx, floor + 22, 170, 84, 'CAROTTES');
      s.crate(-0.375 * W, floor + 24, 130, 70, 'CLEFS');
      yield;
      // Bulbs along the top, one of them out.
      for (let i = 0; i < 18; i++) {
        const bx = -W / 2 + 60 + (i * (W - 120)) / 17;
        const by = top + 38 + Math.sin(i * 1.05) * 9;
        if (i !== 11) s.glow(bx, by, 66, '255,216,130', 0.5);
        s.b.egg(s.mat(i === 11 ? '#6a6a60' : '#fff0b8'), bx, by, 9, 11, 0, { shade: 2 });
      }
    },
  },

  /* 8. The rehearsal room: one mirror too many. */
  pw_d52_quatre_temps: {
    gel: G('#1c2a34', '#ffe0b4', '#101a22', '#efe0c8', '#9c9486', '#d2cabc'),
    finish: 'boards',
    floor: 11,
    top: 2,
    *back(s) {
      s.cloth('#6a8a94', '#c4b094', 0, 0, 780, 0.6);
      yield;
      for (let x = -s.W / 2 + 10; x < s.W / 2; x += 190) {
        s.rect('#e8dcc4', x - 8, s.top - 20, 176, 370, { shade: 5 });
        mirror(s, x, s.floor + 10, 160, 330);
        yield;
      }
    },
    *near(s) {
      const { W, floor, top } = s;
      ground(s, '#7a5a44');
      // The barre
      for (let x = -W / 2 + 60; x < W / 2; x += 300) s.b.limb(s.mat('#8f8a94'), [x, floor + 6, 8, x, floor - 118, 8], { shade: 3 });
      s.b.limb(s.mat('#c98a54'), [-W / 2 - 10, floor - 120, 13, W / 2 + 10, floor - 120, 13], { shade: 4 });
      yield;
      // An upright piano, its lid up.
      const x = -0.27 * W;
      s.rect('#4a2f34', x - 120, floor - 210, 240, 226, { shade: 11 });
      s.rect('#5c3a3e', x - 132, floor - 226, 264, 20, { shade: 4 });
      s.rect('#5c3a3e', x - 130, floor - 104, 260, 20, { shade: 4 });
      s.rect('#f8f0dc', x - 118, floor - 124, 236, 20, { flat: true, shade: 3 });
      for (let i = 0; i < 15; i++) if (i % 7 !== 2 && i % 7 !== 6) s.b.solid([s.col('#1c1220'), 'K', 'k'], [x - 110 + i * 15, floor - 124, x - 102 + i * 15, floor - 124, x - 102 + i * 15, floor - 112, x - 110 + i * 15, floor - 112], { shade: 0, rim: 0 });
      s.b.solid(s.mat('#f4ead0'), [x - 34, floor - 140, x + 34, floor - 140, x + 34, floor - 190, x - 34, floor - 190], { shade: 3 });
      hand(s, 'et un, et deux…', x, floor - 160, 17);
      yield;
      // Slippers by their ribbons
      for (const [u, c] of [[-0.08, '#f0a8a0'], [0.17, '#e8c8a0'], [0.4, '#a8b8d8']] as const) {
        for (const q of [-13, 13]) {
          s.pen([u * W, floor - 124, u * W + q * 0.4, floor - 96, u * W + q, floor - 74], 5, 0.95, c);
          s.shape(c, at(u * W + q, floor - 50, 1, [-10, -24, 10, -24, 11, 10, 0, 30, -11, 10]), { shade: 5, far: 0.4 });
        }
      }
      // Four steps, painted by a teacher with no illusions
      for (let i = 0; i < 4; i++) {
        s.rect(['#d9745a', '#e0b24a', '#6a9a92', '#8a6aa6'][i], 0.05 * W + i * 96, top + 80 - (i % 2) * 24, 72, 88, { shade: 4 });
        word(s, String(i + 1), 0.05 * W + 36 + i * 96, top + 126 - (i % 2) * 24, 62, 0.9);
      }
      yield;
      for (const u of [-0.12, 0.33]) pendant(s, u * W, top + 70, '#5f7f86', 300);
    },
  },

  /* 9. The armoury. Nothing in it could hurt a pear. */
  pw_d14_fleche: {
    gel: G('#2a1a1a', '#ffb474', '#180e10', '#ead4b2', '#9a7a62', '#d2bca2'),
    finish: 'stone',
    floor: 11,
    top: 2,
    *back(s) {
      s.cloth('#5a3a36', '#a8704e', 40, 0, 640, 0.6);
      yield;
      yield* spread(s, 7, (x, i) => {
        s.b.limb(s.mat('#8a6a4a'), [x, s.floor + 60, 9, x + 6, s.top + 40, 8], { shade: 3 });
        s.shape('#a9b0b6', at(x + 6, s.top + 40, 1, i % 2 ? [-12, 10, 0, -50, 12, 10] : [-6, 14, 4, -40, 10, -30, 44, -26, 36, 4, 8, 6]), { shade: 5 });
      });
    },
    *near(s) {
      const { W, floor, top } = s;
      for (const [i, u] of [-0.37, -0.23, -0.05, 0.12].entries()) {
        shield(s, u * W, top + 130 + (i % 2) * 54, 1.05, ['#c4574a', '#4f7f94', '#d9a441', '#6a9a72'][i], i % 3);
        yield;
      }
      sabre(s, -0.33 * W, top + 280, 170, -0.4);
      sabre(s, -0.14 * W, top + 310, 170, 0.35);
      sabre(s, 0.05 * W, top + 300, 180, -0.3);
      yield;
      ground(s, '#4c3a34');
      cannon(s, 0.02 * W, floor + 16, 1.1);
      // Balls that a child can lift
      for (const [x, y] of [[0, 0], [38, 0], [76, 0], [19, -33], [57, -33], [38, -66]]) s.b.egg(s.mat('#39404a'), 0.18 * W + x, floor - 6 + y, 19, 19, 0, { shade: 5 });
      s.rect('#f3e8cc', 0.18 * W + 16, floor - 146, 100, 34, { shade: 2 });
      hand(s, 'liège', 0.18 * W + 66, floor - 120, 26, -0.05);
      yield;
      // A dragon's head, on its trolley
      const x = -0.3 * W;
      s.shape('#6a9a62', at(x, floor + 6, 1.1, [-90, 0, -84, -70, -50, -112, 0, -118, 40, -92, 96, -84, 112, -58, 92, -44, 20, -46, 50, -26, 96, -24, 86, 0]), { shade: 12 });
      for (let i = 0; i < 4; i++) s.board('#d9745a', at(x, floor + 6, 1.1, [-84 + i * 26, -92 - i * 8, -78 + i * 26, -132 - i * 5, -58 + i * 26, -100 - i * 7]), { shade: 3, far: 0.3 });
      s.b.egg(s.mat('#fff2c0'), x + 16, floor - 92, 12, 13, 0, { shade: 2 });
      s.b.dot('#1c1220', x + 19, floor - 91, 5);
      for (let i = 0; i < 4; i++) s.b.solid(s.mat('#fff6e0'), at(x, floor + 6, 1.1, [28 + i * 17, -46, 42 + i * 17, -46, 35 + i * 17, -32]), { shade: 0 });
      s.sconce(0.34 * W, top + 200);
    },
  },

  /* 10. The brass, hung by size, for want of players. */
  pw_d16_fleches_rythme: {
    gel: G('#122a2c', '#ffd488', '#0a1a1c', '#e8dcb8', '#8a9076', '#c8c6a4'),
    finish: 'panel',
    floor: 7,
    top: 1,
    *back(s) {
      s.cloth('#1e4a4c', '#5a7a5e', 0, 0, 640, 0.65);
      yield;
      for (let x = -s.W / 2 + 30, i = 0; x < s.W / 2; x += 58, i++) {
        const h = 150 + Math.abs(Math.sin(i * 0.42)) * 210;
        s.b.limb(s.mat(i % 2 ? '#c9a45a' : '#b98f48'), [x, s.floor + 40, 19, x, s.floor - h, 19], { shade: 6 });
        s.b.solid([s.col('#1c1a1c'), 'K', 'k'], [x - 11, s.floor - 16, x + 11, s.floor - 16, x + 7, s.floor - 34, x - 7, s.floor - 34], { shade: 0, rim: 0 });
        if (i % 6 === 5) yield;
      }
    },
    *near(s) {
      const { W, floor, top } = s;
      s.rect('#7a5236', -W / 2 - 10, top + 40, W + 20, 18, { shade: 4 });
      yield* spread(s, 8, (x, i) => {
        s.pen([x, top + 54, x + 2, top + 100], 4, 0.9);
        trumpet(s, x, top + 116 + (i % 2) * 16, 0.62 + (i % 4) * 0.14, i % 2 ? 1.4 : 1.7);
      }, 0.1);
      ground(s, '#3c4a40');
      drum(s, -0.3 * W, floor + 18, 82, '#c4574a');
      drum(s, -0.19 * W, floor + 24, 50, '#d9a441');
      yield;
      // The tuba: a chair of its own
      const x = 0.02 * W;
      s.b.stroke(at(x, floor - 60, 1, [-50, -90, -60, 20, 0, 58, 56, 20, 50, -60, 10, -76, 0, 20]), 26, s.col('#d9a441'), 0.9);
      s.shape('#e8b84e', at(x, floor - 60, 1, [-62, -92, -96, -170, -96, -170, -50, -184, 0, -170, 0, -170, -36, -92]), { shade: 9 });
      yield;
      lectern(s, 0.16 * W, floor + 26, 1);
      drum(s, 0.32 * W, floor + 20, 70, '#4f7f94');
    },
  },

  /* 11. The kitchen of the canteen. Everything in it is plaster, except the smell. */
  pw_d53_monte_plats: {
    gel: G('#20262a', '#ffd9a0', '#12171a', '#efe2c8', '#9a9684', '#d0ccba'),
    finish: 'brick',
    floor: 16,
    top: 2,
    *back(s) {
      const { W, H } = s;
      s.cloth('#7a9a94', '#c4b48c', 0, 40, 720, 0.6);
      yield;
      for (let y = -H / 2; y < H / 2; y += 44) {
        for (let x = -W / 2; x < W / 2; x += 44) s.b.solid(s.mat((Math.round(x / 44) + Math.round(y / 44)) % 2 ? '#dce0d0' : '#a8c0b8'), [x + 1, y + 1, x + 43, y + 1, x + 43, y + 43, x + 1, y + 43], { shade: 3, rim: 1, line: 0.5 });
        yield;
      }
    },
    *near(s) {
      const { W, floor, top } = s;
      ground(s, '#6a5a4c');
      stove(s, -0.36 * W, floor + 14, 1.15);
      pot(s, -0.39 * W, floor - 150, 38);
      pot(s, -0.33 * W, floor - 150, 28, '#8a9aa4');
      yield;
      for (const [k, y] of [[0, top + 330], [1, top + 150]] as const) {
        s.rect('#b98a58', -0.2 * W + k * 40, y, 0.36 * W, 18, { shade: 4 });
        for (let i = 0; i < 5; i++) {
          const x = -0.17 * W + k * 40 + i * 0.075 * W;
          if ((i + k) % 3 === 0) plates(s, x, y, 5 + (i % 3) * 2);
          else if ((i + k) % 3 === 1) pot(s, x, y, 26 + i * 2, i % 2 ? '#c97a4a' : '#d9a441');
          else {
            s.shape('#c9843e', [x - 36, y, x - 40, y - 26, x - 12, y - 48, x + 24, y - 42, x + 40, y - 18, x + 34, y], { shade: 6 });
            s.b.limb(s.mat('#f4ead2'), [x + 32, y - 28, 6, x + 56, y - 44, 9], { shade: 1 });
          }
        }
        yield;
      }
      // Hooks, ladles, a fish made of tin
      s.b.limb(s.mat('#8f8a94'), [0.2 * W, top + 90, 7, 0.46 * W, top + 90, 7], { shade: 2 });
      for (let i = 0; i < 5; i++) {
        const x = 0.22 * W + i * 0.052 * W;
        s.b.limb(s.mat('#b8bcc4'), [x, top + 92, 6, x, top + 176, 6], { shade: 1 });
        if (i % 2) s.b.egg(s.mat('#b8bcc4'), x, top + 188, 21, 17, 0, { shade: 4 });
        else s.shape('#7fa8b0', [x, top + 172, x + 18, top + 204, x, top + 246, x - 14, top + 262, x + 16, top + 262, x, top + 246, x - 18, top + 204], { shade: 4 });
      }
      yield;
      pendant(s, 0.04 * W, top + 40, '#c4574a', 300);
    },
  },

  /* 12. The house cut in half. One floor each; the last bed has a number on it. */
  pw_d55_maison: {
    gel: G('#1a1a30', '#ffcf90', '#100f1e', '#f0dec4', '#a08478', '#d8c4b4'),
    finish: 'boards',
    floor: 51,
    top: 2,
    depth: 1,
    *back(s) {
      s.cloth('#20264c', '#6a5a80', 0, 0, 900, 0.5);
      yield;
      yield* spread(s, 16, (x, i) => s.star(x, -s.H / 2 + 60 + ((i * 263) % Math.round(s.H - 200)), 10 + (i % 3) * 7));
    },
    *near(s) {
      const T = 64;
      const X = (c: number): number => c * T - 13 * T;
      const Y = (r: number): number => s.floor - (51 - r) * T;
      ground(s, '#241a2a');
      const papers = ['#8a4a50', '#5a8078', '#4f6a90', '#a8804a', '#7a5a8a', '#a85a4a'];
      const left = X(1);
      const right = X(25);
      for (const [i, f] of STOREYS.slice(0, 6).entries()) {
        const y0 = Y(STOREYS[i + 1] + 1);
        const h = Y(f) - y0;
        // The wallpaper of the storey, and the shaft up the middle.
        s.rect(papers[i], left - 30, y0 - 20, right - left + 60, h + 40, { shade: 12, flat: true });
        for (let x = left; x < right; x += 46) for (let y = y0 + 26; y < y0 + h; y += 52) s.b.blob(s.mat(mix(papers[i], '#ffe8c0', 0.34)), [x + 16, y, x + 23, y - 11, x + 30, y, x + 23, y + 11], { shade: 0, line: 0.3 });
        yield;
        s.rect(mix(papers[i], '#2a1a1e', 0.35), left - 30, Y(f) - 60, right - left + 60, 62, { shade: 5, flat: true });
        s.rect('#e8d8b8', left - 30, Y(f) - 70, right - left + 60, 11, { shade: 2, flat: true });
        s.rect('#2a2030', X(9) + 4, y0 - 30, 9 * T - 8, h + 60, { shade: 14, flat: true });
        for (const q of [X(9) + 4, X(18) - 22]) s.rect('#b98a58', q, y0 - 30, 18, h + 60, { shade: 4, flat: true });
        for (const q of [X(11), X(16)]) s.pen([q, y0 - 20, q + 2, y0 + h], 5, 0.6, '#d8c090');
        yield;
      }
      const L = X(4.6);
      const R = X(21.6);
      // Ground floor: the letter boxes, and the coats of those who went out.
      let y = Y(51);
      for (let i = 0; i < 6; i++) {
        s.rect('#c99a5a', X(19.4) + (i % 3) * 74, y - 230 + Math.floor(i / 3) * 62, 64, 52, { shade: 4 });
        s.pen([X(19.4) + 12 + (i % 3) * 74, y - 214 + Math.floor(i / 3) * 62, X(19.4) + 52 + (i % 3) * 74, y - 214 + Math.floor(i / 3) * 62], 5, 0.9);
      }
      s.b.blob(s.mat('#fbf4e2'), [X(20.6), y - 176, X(21.1), y - 196, X(21.3), y - 164, X(20.8), y - 152], { shade: 1 });
      s.streetLamp(L + 60, y + 4, 280);
      yield;
      // First: Miette's kitchen.
      y = Y(44);
      stove(s, X(3.4), y, 0.9);
      pot(s, X(2.9), y - 128, 26, '#c4574a');
      s.rect('#b98a58', X(18.6), y - 190, 330, 14, { shade: 3 });
      for (let i = 0; i < 6; i++) {
        s.rect(['#c4574a', '#d9a441', '#6a9a72'][i % 3], X(18.8) + i * 52, y - 232, 40, 42, { shade: 4 });
        s.rect('#fbf4e2', X(18.8) + 6 + i * 52, y - 220, 28, 14, { shade: 0, flat: true, line: 0.5 });
      }
      s.rect('#a06c48', X(19), y - 80, 260, 14, { shade: 3 });
      for (const q of [20, 226]) s.rect('#8a5b3c', X(19) + q, y - 68, 14, 72, { shade: 3 });
      plates(s, X(20.2), y - 80, 7);
      hand(s, 'biscuits', X(21), y - 246, 30, -0.04);
      pendant(s, X(6.4), Y(38) + 70, '#c4574a', 230);
      yield;
      // Second: Falot's. Everything is at right angles, and there is an extinguisher per wall.
      y = Y(37);
      bed(s, X(3.9), y, 0.92, '#4f6a90');
      for (let i = 0; i < 3; i++) {
        s.rect('#f3e8cc', X(18.8) + i * 104, y - 260, 84, 110, { shade: 4 });
        word(s, `ART. ${[7, 12, 13][i]}`, X(18.8) + 42 + i * 104, y - 232, 27, 0.9);
        for (let k = 0; k < 4; k++) s.pen([X(18.8) + 14 + i * 104, y - 208 + k * 13, X(18.8) + 70 + i * 104, y - 208 + k * 13], 3, 0.5);
      }
      for (const q of [19.4, 20.6, 21.8, 23]) {
        s.shape('#c4311f', at(X(q), y, 0.8, [-20, 0, -22, -70, -10, -92, 10, -92, 22, -70, 20, 0]), { shade: 6 });
        s.pen(at(X(q), y, 0.8, [4, -94, 26, -100, 30, -60]), 5, 0.95);
      }
      yield;
      // Third: the bathroom, and who left the tap on.
      y = Y(30);
      for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) s.b.solid(s.mat((i + k) % 2 ? '#e8e4d4' : '#9ac0bc'), [X(1) + i * 74, y - 200 + k * 48, X(1) + 72 + i * 74, y - 200 + k * 48, X(1) + 72 + i * 74, y - 154 + k * 48, X(1) + i * 74, y - 154 + k * 48], { shade: 3, line: 0.6 });
      s.shape('#f8f2e4', [X(1.7), y - 100, X(1.7), y - 100, X(6.6), y - 100, X(6.6), y - 100, X(6.3), y - 40, X(5.4), y - 16, X(2.9), y - 16, X(2), y - 40], { shade: 10 });
      for (const q of [2.8, 5.4]) s.b.egg(s.mat('#d9a441'), X(q), y - 8, 14, 10, 0, { shade: 2 });
      for (let i = 0; i < 9; i++) s.b.egg(s.mat('#ffffff'), X(2.1) + i * 34, y - 106 - (i % 3) * 13, 21, 18, 0, { shade: 4 });
      s.shape('#f0c040', at(X(5), y - 132, 0.8, [-24, 14, -26, -6, -8, -8, -4, -30, 16, -30, 18, -10, 28, 4, 20, 14]), { shade: 4, far: 0.3 });
      s.b.solid(s.mat('#e0702a'), at(X(5), y - 132, 0.8, [16, -22, 32, -18, 16, -12]), { shade: 0 });
      // Twenty-nine tooth brushes, in one glass each.
      s.rect('#e8d8b8', X(18.6), y - 130, 340, 14, { shade: 3 });
      for (let i = 0; i < 15; i++) {
        const x = X(18.8) + i * 21;
        s.b.limb(s.mat(['#c4574a', '#4f8a94', '#e0b24a', '#6a9a72'][i % 4]), [x + 7, y - 134, 4, x + 11 - (i % 3) * 4, y - 176, 4], { shade: 0 });
        s.b.solid(s.mat('#cfe4e8'), [x, y - 158, x + 15, y - 158, x + 13, y - 131, x + 2, y - 131], { shade: 2, line: 0.7 });
      }
      yield;
      // Fourth: Pélagie sews until somebody turns the light off.
      y = Y(23);
      rail(s, X(18.9), y, 330, 230);
      for (let i = 0; i < 4; i++) dress(s, X(19.5) + i * 78, y - 190, 170, '#d8924e');
      s.rect('#a06c48', X(1.6), y - 96, 250, 14, { shade: 4 });
      for (const q of [14, 220]) s.rect('#8a5b3c', X(1.6) + q, y - 84, 14, 86, { shade: 3 });
      s.shape('#2c2838', at(X(3.4), y - 96, 0.9, [-70, 0, -70, -18, 30, -18, 34, -62, -46, -66, -50, -90, 60, -92, 66, 0]), { shade: 7 });
      s.b.egg(s.mat('#d9a441'), X(3.4) + 66, y - 146, 19, 19, 0, { shade: 4 });
      pendant(s, X(3), Y(17) + 90, '#d9a441', 260);
      yield;
      // Fifth: the dormitory. Made beds, and a number on each blanket.
      y = Y(16);
      bed(s, X(3.8), y, 0.94, '#8a6aa6', '29');
      bed(s, X(21.8), y, 0.94, '#d8924e', '30');
      s.window(X(7.3), y - 170, 60, 100, true);
      s.rect('#b98a58', X(18.6), y - 70, 56, 74, { shade: 4 });
      s.shape('#e0b24a', at(X(19), y - 72, 0.7, [-30, 0, -26, -34, 26, -34, 30, 0]), { shade: 3, far: 0.3 });
      yield;
    },
  },

  /* 13. The boiler, that heats the house and has opinions. */
  pw_d18_fleches_ressorts: {
    gel: G('#2a1410', '#ff9a4e', '#1a0b0a', '#eccfa8', '#a06a4e', '#d4b094'),
    finish: 'iron',
    floor: 14,
    top: 2,
    *back(s) {
      s.cloth('#5a2a20', '#b0603a', 0, 80, 640, 0.7);
      yield;
      for (const [i, y] of [s.top + 20, s.top + 90, s.top + 190].entries()) {
        pipe(s, [-s.W / 2 - 20, y, s.W / 2 + 20, y], 26 - i * 4, ['#8a5a44', '#a07a54', '#7a6a6c'][i]);
        yield;
      }
      yield* spread(s, 5, (x, i) => pipe(s, [x, s.top + 60, x, s.floor + 80], 22, i % 2 ? '#a07a54' : '#7a6a6c'));
    },
    *near(s) {
      const { W, floor, top } = s;
      ground(s, '#4a2e2a');
      const x = 0.02 * W;
      s.shape('#7a4a40', [x - 190, floor + 20, x - 190, floor + 20, x - 200, floor - 190, x - 120, floor - 300, x, floor - 322, x + 120, floor - 300, x + 200, floor - 190, x + 190, floor + 20, x + 190, floor + 20], { shade: 22 });
      for (const v of [-60, -210]) s.b.stroke([x - 198, floor + v, x, floor + v - 12, x + 198, floor + v], 15, s.col('#c99a5a'), 0.9);
      for (let i = 0; i < 9; i++) for (const v of [-62, -212]) s.b.egg(s.mat('#f0c56a'), x - 176 + i * 44, floor + v - 4, 5, 5, 0, { shade: 1 });
      yield;
      gauge(s, x - 80, floor - 250, 30);
      gauge(s, x + 80, floor - 250, 30);
      // Its mouth
      s.glow(x, floor - 110, 330, '255,140,60', 0.7);
      s.b.solid([s.col('#2a1210'), 'K', 'k'], [x - 84, floor - 176, x + 84, floor - 176, x + 74, floor - 78, x - 74, floor - 78], { shade: 0, rim: 0 });
      yield;
      pipe(s, [x - 120, floor - 300, x - 120, top + 90, -W / 2 - 20, top + 90], 34, '#b9783e');
      pipe(s, [x + 120, floor - 300, x + 120, top + 60, W / 2 + 20, top + 60], 34, '#b9783e');
      yield;
      // Coal, a shovel, an old armchair for the evenings.
      s.shape('#2c2830', [-0.44 * W, floor + 24, -0.41 * W, floor - 40, -0.36 * W, floor - 84, -0.3 * W, floor - 50, -0.26 * W, floor + 24], { shade: 8 });
      for (let i = 0; i < 12; i++) s.b.solid(s.mat('#443e4a'), at(-0.42 * W + (i % 6) * 36, floor - 4 - (i % 4) * 20, 1, [-13, 4, -8, -11, 9, -10, 14, 6, 0, 12]), { shade: 3, line: 0.8 });
      s.b.limb(s.mat('#a07a54'), [-0.24 * W, floor + 12, 8, -0.22 * W, floor - 150, 8], { shade: 2 });
      yield;
      s.armchair(0.34 * W, floor + 18, 0.95, '#4f7f86');
    },
    live({ g, t, floor, W }) {
      const x = 0.02 * W;
      for (const [i, c] of ['#ff6a2a', '#ffa23a', '#ffe08a'].entries()) {
        g.fillStyle = c;
        g.beginPath();
        const y = floor - 82;
        const w = 66 - i * 17;
        g.moveTo(x - w, y);
        for (let k = 0; k <= 6; k++) {
          const u = k / 6;
          const top = (74 - i * 20) * (0.62 + 0.38 * Math.sin(t * (7 + i) + k * 2.1 + i)) * Math.sin(Math.PI * (0.12 + u * 0.76));
          g.lineTo(x - w + u * w * 2, y - (k % 2 ? top : top * 0.5));
        }
        g.lineTo(x + w, y);
        g.fill();
      }
      g.strokeStyle = '#1c1220';
      g.lineWidth = 7;
      g.beginPath();
      for (const q of [-44, -15, 15, 44]) {
        g.moveTo(x + q, floor - 176);
        g.lineTo(x + q * 0.92, floor - 78);
      }
      g.stroke();
      g.strokeStyle = '#c4311f';
      g.lineWidth = 4;
      for (const [q, w] of [[-80, 1.3], [80, 2.1]]) {
        const a = -1.5 + Math.sin(t * w) * 0.8 + Math.sin(t * w * 5.3) * 0.08;
        g.beginPath();
        g.moveTo(x + q, floor - 250);
        g.lineTo(x + q + Math.cos(a) * 23, floor - 250 + Math.sin(a) * 23);
        g.stroke();
      }
    },
  },

  /* 14. The machine. It turns. Nobody remembers what it turns. */
  pw_d20_machine: {
    gel: G('#141e2a', '#f0c070', '#0c131c', '#e6d8b8', '#7e8890', '#bcc0ba'),
    finish: 'iron',
    floor: 14,
    top: 2,
    *back(s) {
      s.cloth('#24364a', '#6a6a60', 40, 20, 700, 0.6);
      yield;
      yield* spread(s, 6, (x, i) => s.cog(x, s.top + 120 + (i % 3) * 110, 70 + (i % 3) * 30, 14 + (i % 3) * 3, i % 2 ? '#6a7480' : '#8a6c48', i * 0.4), 0.4);
    },
    *near(s) {
      const { W, floor, top } = s;
      ground(s, '#343c48');
      s.rect('#5a6470', -W / 2 - 10, floor - 40, W + 20, 26, { shade: 6 });
      for (let x = -W / 2 + 30; x < W / 2; x += 70) s.b.egg(s.mat('#8a94a0'), x, floor - 27, 6, 6, 0, { shade: 2 });
      yield;
      // The levers. The last one is under glass.
      for (let i = 0; i < 5; i++) {
        const x = 0.12 * W + i * 74;
        s.rect('#4a5460', x - 24, floor - 84, 48, 56, { shade: 5 });
        s.b.limb(s.mat('#b8bcc4'), [x, floor - 78, 9, x + [18, -16, 14, -20, 0][i], floor - 172, 8], { shade: 2 });
        s.b.egg(s.mat(i === 4 ? '#c4311f' : '#d9a441'), x + [18, -16, 14, -20, 0][i], floor - 180, 15, 15, 0, { shade: 4 });
      }
      s.g.fillStyle = 'rgba(200,226,236,0.28)';
      s.g.beginPath();
      s.g.ellipse(0.12 * W + 296, floor - 150, 40, 66, 0, 0, 7);
      s.g.fill();
      s.pen([0.12 * W + 268, floor - 130, 0.12 * W + 270, floor - 186, 0.12 * W + 296, floor - 208], 5, 0.8, '#ffffff');
      s.rect('#f3e8cc', 0.12 * W + 250, floor - 258, 94, 34, { shade: 2 });
      hand(s, 'surtout pas', 0.12 * W + 297, floor - 233, 22, -0.04);
      yield;
      gauge(s, -0.42 * W, top + 130, 38);
      gauge(s, -0.34 * W, top + 180, 26);
      pipe(s, [-0.42 * W, top + 180, -0.42 * W, floor], 20, '#b9783e');
      yield;
      pendant(s, 0.2 * W, top + 60, '#5f7f86', 280);
    },
    live({ g, t, floor, W }) {
      const cog = (x: number, y: number, r: number, n: number, c: string, a: number): void =>
        placed(g, x, y, a, () => painted(g, `cog|${r}|${c}`, r * 2 + 30, r * 2 + 30, SCENES_2.pw_d20_machine.gel, (s) => {
          s.drop = () => {};
          s.cog(0, 0, r, n, c, 0);
        }));
      cog(-0.2 * W, floor - 230, 150, 20, '#b98a43', t * 0.3);
      cog(-0.2 * W + 228, floor - 150, 90, 12, '#8f98a2', -t * 0.5 + 0.13);
      cog(-0.2 * W - 60, floor - 440, 78, 10, '#a86a4a', -t * 0.6);
      g.fillStyle = '#c4311f';
      for (const [q, r, w] of [[-0.42, 30, 1.1], [-0.34, 20, 1.9]]) {
        const a = -1.6 + Math.sin(t * w) * 1.1;
        const [x, y] = [q * W, floor - (14 - 2) * 51.2 + (r > 25 ? 130 : 180)];
        g.save();
        g.translate(x, y);
        g.rotate(a);
        g.fillRect(-4, -2, r, 4);
        g.restore();
      }
    },
  },
};
