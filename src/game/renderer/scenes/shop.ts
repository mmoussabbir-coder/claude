// Pélagie's workshop: thirty times the same dress, and the lamp that lights her work.

import { Brush, blend } from '../brush';
import { beam, boards, dust, fill, glow, H, hash, mat, shades, still, strokes, TAU, vignette, W, type C } from '../stagecraft';
import { label, nova, person } from './actors';

function room(g: C): void {
  fill(g, shades(g, 0, 0, 0, 760, [[0, '#1a2322'], [0.6, '#40503f'], [1, '#2c3830']]));
  // Panelling and old paper.
  for (let i = 0; i < 27; i++) fill(g, i % 2 ? 'rgba(240,220,160,0.045)' : 'rgba(0,0,0,0.07)', i * 62, 0, 31, 560);
  strokes(g, 0, 0, W, 560, '#8a9a70', '#0c1412', 420, 5, 1.4, 0.13);
  const b = new Brush(g, 'theatre', undefined, 1.8);
  b.solid(mat('#4a3524'), [-10, 556, 1610, 556, 1610, 578, -10, 578], { shade: 5 });
  for (let i = 0; i < 9; i++) b.solid(mat('#3a4238'), [i * 184 + 10, 596, i * 184 + 168, 596, i * 184 + 168, 730, i * 184 + 10, 730], { shade: 7, rim: 3 });
  // The window on the yard, at night.
  b.solid(mat('#5a4230'), [60, 200, 330, 200, 330, 500, 60, 500], { shade: 9, rim: 3 });
  for (const [x, y] of [[78, 218], [204, 218], [78, 356], [204, 356]]) fill(g, shades(g, 0, y, 0, y + 124, [[0, '#1b2c44'], [1, '#33506a']]), x, y, 110, 126);
  g.fillStyle = 'rgba(236,240,226,0.9)';
  g.beginPath();
  g.arc(262, 262, 20, 0, TAU);
  g.fill();
  // Patterns pinned up; a poster of hers.
  for (const [x, y, w, h, a, k] of [[1190, 250, 150, 210, 0.04, '#d8c49a'], [1370, 230, 170, 240, -0.03, '#c9b184'], [420, 262, 130, 176, -0.05, '#d8c49a']] as const) {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    b.solid(mat(k), [0, 0, w, 0, w, h, 0, h], { shade: 6 });
    b.stroke([w * 0.3, 24, w * 0.2, h * 0.4, w * 0.26, h * 0.7, w * 0.14, h - 24], 3, '#8a3a34');
    b.stroke([w * 0.7, 24, w * 0.8, h * 0.4, w * 0.74, h * 0.7, w * 0.86, h - 24], 3, '#8a3a34');
    b.stroke([w * 0.3, 24, w * 0.5, 34, w * 0.7, 24], 3, '#8a3a34');
    for (let i = 0; i < 5; i++) b.stroke([w * 0.24, h * (0.3 + i * 0.13), w * 0.76, h * (0.3 + i * 0.13)], 1.4, 'rgba(60,40,70,0.5)', 1);
    b.egg(mat('#c4311f'), w / 2, 8, 6, 6, 0, { shade: 2 });
    g.restore();
  }
  boards(g, 740, H, '#6a4630', 800, 460, 14, 3);
}

function table(g: C): void {
  const b = new Brush(g, 'theatre', undefined, 1.9);
  for (const x of [262, 1296]) b.solid(mat('#54341f'), [x, 648, x + 46, 648, x + 40, 850, x + 8, 850], { shade: 10, rim: 3 });
  b.solid(mat('#7c4e2c'), [210, 606, 1400, 606, 1414, 660, 196, 660], { shade: 12, rim: 4 });
  for (let i = 0; i < 26; i++) b.stroke([226 + i * 46, 618 + hash(i) * 26, 262 + i * 46, 616 + hash(i) * 26, 300 + i * 46, 619 + hash(i) * 26], 2, 'rgba(40,18,10,0.45)');
  // The machine, black and gold: older than she is.
  b.solid(mat('#5c3822'), [300, 588, 560, 588, 566, 610, 294, 610], { shade: 5, rim: 2 });
  b.blob(mat('#20242e'), [324, 588, 324, 588, 330, 540, 344, 492, 380, 478, 470, 474, 520, 482, 536, 510, 534, 566, 534, 566, 508, 566, 508, 566, 506, 524, 486, 514, 404, 516, 388, 530, 392, 588, 392, 588], { shade: 10, rim: 4 });
  b.stroke([360, 496, 420, 490, 500, 494], 3, '#d9a44c');
  b.stroke([368, 508, 420, 502, 480, 504], 2, '#d9a44c');
  b.limb(mat('#c8ccd6'), [521, 564, 5, 521, 590, 3], { shade: 0 });
  b.egg(mat('#d9a441'), 332, 528, 34, 34, 0, { shade: 8, rim: 3 });
  b.egg(mat('#20242e'), 332, 528, 22, 22, 0, { shade: 4 });
  for (let i = 0; i < 5; i++) b.limb(mat('#d9a441'), [332, 528, 5, 332 + Math.cos(i * 1.257) * 24, 528 + Math.sin(i * 1.257) * 24, 5], { shade: 0, line: 0.6 });
  // Yellow cloth running under the needle, and down.
  b.blob(mat('#d8a040'), [430, 586, 540, 584, 610, 594, 640, 620, 648, 700, 630, 770, 596, 764, 604, 690, 590, 640, 520, 606, 440, 606], { shade: 10, rim: 4 });
  ['#c4281c', '#f1c04e', '#3d6476', '#8d3a55', '#efe6cf', '#4d5c37', '#d9772c'].forEach((k, i) => {
    const x = 1110 + i * 38;
    const y = i % 3 === 1 ? 566 : 574;
    b.solid(mat('#e2cfa2'), [x, y, x + 28, y, x + 28, y + 5, x, y + 5], { shade: 1 });
    b.solid(mat(k), [x + 3, y + 5, x + 25, y + 5, x + 25, y + 30, x + 3, y + 30], { shade: 6, rim: 3 });
    b.solid(mat('#e2cfa2'), [x, y + 30, x + 28, y + 30, x + 28, y + 35, x, y + 35], { shade: 1 });
  });
  b.blob(mat('#b5382e'), [760, 606, 764, 586, 790, 576, 818, 584, 824, 606], { shade: 7, rim: 3 });
  for (let i = 0; i < 6; i++) { b.limb(mat('#c8ccd6'), [774 + i * 9, 590, 2, 768 + i * 12, 560 - (i % 2) * 8, 2], { shade: 0 }); b.egg(mat(i % 2 ? '#f1c04e' : '#e8e0cc'), 768 + i * 12, 558 - (i % 2) * 8, 4, 4, 0, { shade: 1 }); }
}

function dress(g: C, warm: number): void {
  const b = new Brush(g, 'theatre', undefined, 1.7);
  b.stroke([0, -4, 0, 20], 4, '#1a1410', 1);
  b.stroke([-38, 42, -14, 26, 0, 21, 14, 26, 38, 42], 6, '#54341f', 0.8);
  const col = blend('#3a3020', '#e0a23a', warm);
  b.blob(mat(col), [-34, 40, -18, 44, 0, 56, 18, 44, 34, 40, 32, 74, 25, 116, 44, 180, 64, 262, 64, 262, 42, 272, 20, 262, 0, 274, -20, 262, -42, 272, -64, 262, -64, 262, -44, 180, -25, 116, -32, 74], { shade: 13, rim: 4 });
  for (const p of [[-14, 126, -26, 190, -34, 256], [2, 126, 2, 190, 0, 262], [16, 126, 26, 190, 34, 254]]) b.stroke(p, 3, blend(col, '#241006', 0.55), 0.1);
  b.stroke([-26, 116, 0, 122, 26, 116], 9, blend('#3a1418', '#b8342a', warm), 0.8);
}

export function workshop(c: C, t: number): void {
  still(c, 'shop', room);
  fill(c, '#17120f', 0, 112, W, 9);
  fill(c, '#6b5236', 0, 112, W, 3);
  for (let i = 0; i < 17; i++) {
    const x = 40 + i * 98;
    const step = Math.round(6 * Math.max(0, 1 - Math.abs(x - 760) / 900)) / 6;
    c.save();
    c.translate(x, 116);
    c.rotate(Math.sin(t * 0.8 + i * 1.3) * 0.022);
    still(c, `dress${step}`, (g) => dress(g, 0.2 + step * 0.8), -76, -10, 152, 300);
    label(c, 0, 92, 1.35, String(i + 13));
    c.restore();
  }
  // A lamp with a green shade over the table.
  beam(c, 760, 150, 30, 760, 640, 470, '255,214,140', 0.24);
  still(c, 'table', table, 180, 450, 1260, 420);
  person(c, 'pelagie', 1000, 842, 3.9, t, -1, { talk: true, gaze: [0.7, 0.4] });
  nova(c, 700, 612, 3.3, t, { pose: { lean: 0.06, head: 0.1 + Math.sin(t * 0.9) * 0.05, lb: [-1.2, 1.2], lf: [-1.4, 1.35] } });
  glow(c, 700, 540, 520, '255,190,96', 0.42);
  dust(c, t, 46, 260, 160, 1000, 500, 0.7);
  vignette(c, 0.7, 760, 480);
}
