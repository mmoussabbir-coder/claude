// What happened forty years ago is told in shadows, on a lit sheet: the same three seconds, once for each of those who
// think they are to blame. Shapes of black card on rods. The last time, it is in colour: as it really was.

import { drawSitter, sitterAt } from '../audience';
import { Brush, blend } from '../brush';
import { beam, boards, camera, clamp, dust, fill, glow, H, HAND, hash, mat, mix, rain, shades, span, still, strokes, TAU, veil, velvet, vignette, W, type C } from '../stagecraft';
import { acrobat, young } from './acrobat';
import { arm, blink, outline } from './actors';

const NIGHT = '#170d10';

function cloth(g: C, warm: string, hot: string): void {
  fill(g, '#0a0608');
  const r = g.createRadialGradient(800, 430, 40, 800, 440, 880);
  r.addColorStop(0, hot);
  r.addColorStop(0.55, warm);
  r.addColorStop(0.82, blend(warm, '#1a0a0c', 0.72));
  r.addColorStop(1, '#0a0608');
  fill(g, r);
  strokes(g, 0, 0, W, H, '#fff6da', '#7a3a18', 420, 12, 1.45, 0.07, 1.8);
  // The sheet is sewn from three widths, and has been folded.
  for (const x of [410, 1190]) { g.fillStyle = 'rgba(90,40,14,0.22)'; g.fillRect(x, 0, 3, H); g.fillStyle = 'rgba(255,250,226,0.3)'; g.fillRect(x + 3, 0, 2, H); }
  for (let i = 0; i < 9; i++) {
    const x = 90 + i * 180;
    g.fillStyle = shades(g, x - 50, 0, x + 50, 0, [[0, 'rgba(90,40,14,0)'], [0.45, 'rgba(90,40,14,0.12)'], [0.55, 'rgba(255,248,220,0.14)'], [1, 'rgba(255,248,220,0)']]);
    g.fillRect(x - 50, 0, 100, H);
  }
  g.fillStyle = 'rgba(90,40,14,0.12)';
  g.fillRect(0, 446, W, 5);
}

/** A rod that holds a shape from under the sheet. */
const rod = (c: C, x: number, y: number, x1: number): void => {
  c.strokeStyle = 'rgba(23,13,16,0.6)';
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x1, 920);
  c.stroke();
};

function rope(c: C, x: number, y: number, slack = 0, col = NIGHT, w = 7): void {
  const line = (dy: number, lw: number, style: string): void => {
    c.strokeStyle = style;
    c.lineWidth = lw;
    c.beginPath();
    c.moveTo(-10, 330 + dy);
    c.quadraticCurveTo(x * 0.6, 340 + (y - 340) * 0.9 + slack + dy, x, y + dy);
    c.quadraticCurveTo(x + (1610 - x) * 0.4, 340 + (y - 340) * 0.9 + slack + dy, 1610, 330 + dy);
    c.stroke();
  };
  line(0, w, col);
}

function crowd(c: C, t: number, y = 862, dark = 1, night = NIGHT): void {
  for (let r = 0; r < 2; r++) for (let i = 0; i < 17; i++) {
    const k = r * 40 + i;
    if (hash(k) < 0.07) continue;
    drawSitter(c, sitterAt(r + 3, i), i * 102 + r * 50 - 20, y + r * 34 + Math.sin(t * 0.8 + k) * 1.6, 1.5 + r * 0.3, { px: 0.5, flip: hash(k + 0.4) < 0.5, dark, night });
  }
}

type Who = 'loin' | 'falot' | 'pelagie' | 'anselme' | 'miette';

export function shadow(c: C, t: number, age: number, who: Who): void {
  still(c, `cloth${who === 'falot'}`, (g) => (who === 'falot' ? cloth(g, '#e08a44', '#ffd694') : cloth(g, '#e6b466', '#fff0c4')));
  const flick = 0.05 + Math.sin(t * 11) * 0.02 + Math.sin(t * 23) * 0.015;
  veil(c, flick, '40,14,8');
  const sway = Math.sin(t * 1.9) * 0.06;
  if (who === 'loin') {
    const x = 420 + Math.min(400, age * 95);
    const y = 372 - Math.abs(x - 800) * 0.03;
    rod(c, x, y, x + 60);
    rope(c, x, y);
    acrobat(c, x, y, 1.15, sway, { shadow: true, arms: [0.25 + Math.sin(t * 2.3) * 0.25, 0.25 - Math.sin(t * 2.3) * 0.25], step: Math.sin(t * 3.4), wind: Math.sin(t * 1.4) });
    crowd(c, t);
    // Then it is dark, and there is only the rope.
    if (age > 4.4) veil(c, span(age, 4.4, 4.5) * 0.96);
  } else if (who === 'falot') falot(c, t, age, sway);
  else if (who === 'pelagie') hem(c, t, age);
  else if (who === 'anselme') hands(c, t, age, sway);
  else page(c, t, age);
  vignette(c, 0.66);
}

function falot(c: C, t: number, age: number, sway: number): void {
  rope(c, 800, 372);
  acrobat(c, 800, 372, 0.95, sway * 2, { shadow: true, arms: [0.7, 0.5], step: 0.4, wind: Math.sin(t * 2) });
  crowd(c, t, 900);
  // A cigar somebody forgot on the edge of a table.
  c.save();
  c.lineCap = 'round';
  for (let q = 0; q < 3; q++) {
    c.strokeStyle = `rgba(30,16,16,${0.3 - q * 0.07})`;
    c.lineWidth = 9 + q * 16;
    c.beginPath();
    for (let y = 0; y < 470; y += 12) c.lineTo(1228 + Math.sin(y * 0.018 - t * 1.7 + q) * (5 + y * 0.12), 700 - y);
    c.stroke();
  }
  c.restore();
  const b = new Brush(c, 'theatre', undefined, 1.6);
  b.blob(mat(NIGHT), [1120, 722, 1420, 722, 1424, 738, 1300, 744, 1290, 850, 1320, 910, 1220, 910, 1250, 850, 1240, 744, 1116, 738], { shade: 0, rim: 0 });
  b.limb(mat('#3a1c14'), [1236, 712, 15, 1310, 712, 13], { shade: 3 });
  b.egg(mat('#ff5a2c'), 1232, 712, 7, 7, 0, { shade: 0, rim: 0, line: 0 });
  glow(c, 1230, 710, 60 + Math.sin(t * 5) * 8, '255,110,50', 0.8);
  // The iron comes down on it all: a false alarm weighs nine tons.
  const down = clamp((age - 0.9) / 2.2) ** 2 * 486;
  const bump = age > 3.1 ? Math.sin((age - 3.1) * 40) * 9 * Math.exp(-(age - 3.1) * 6) : 0;
  if (down > 0) {
    c.save();
    c.translate(0, down - 500 + bump);
    still(c, 'iron', (g) => {
      const q = new Brush(g, 'theatre', undefined, 1.7);
      fill(g, shades(g, 0, 0, 0, 500, [[0, '#120a0c'], [1, '#2c1a18']]), 0, 0, W, 500);
      for (let i = 0; i < 15; i++) { fill(g, 'rgba(255,170,90,0.16)', 52 + i * 108, 0, 3, 488); fill(g, 'rgba(0,0,0,0.4)', 55 + i * 108, 0, 5, 488); for (let k = 0; k < 8; k++) { q.dot('rgba(255,170,90,0.35)', 40 + i * 108, 26 + k * 62, 4); q.dot('#0c0607', 41 + i * 108, 28 + k * 62, 3.6); } }
      q.solid(mat('#3a2420'), [-10, 474, 1610, 474, 1610, 500, -10, 500], { shade: 5, rim: 3 });
      g.fillStyle = 'rgba(255,170,90,0.4)';
      g.font = '96px "League Gothic", sans-serif';
      g.textAlign = 'center';
      g.fillText('RIDEAU DE FER', 800, 400);
    }, 0, 0, W, 506);
    c.restore();
  }
  outline(c, 'falot', 300, 960, 4.6, t, 1);
}

/** A hem, two fingers too long. */
function hem(c: C, t: number, age: number): void {
  const k = span(age, 0.9, 2.6);
  const b = new Brush(c, 'theatre', undefined, 2.4);
  const N = mat(NIGHT);
  const F = { shade: 0, rim: 0, line: 0.6 };
  b.limb(N, [-60, 742, 44, 800, 774, 44, 1660, 742, 44], F);
  for (let i = 0; i < 40; i++) b.stroke([i * 42 - 20, 726 + Math.sin(i / 40 * Math.PI) * 28, i * 42 + 8, 744 + Math.sin(i / 40 * Math.PI) * 30, i * 42 + 26, 762 + Math.sin(i / 40 * Math.PI) * 28], 4, 'rgba(230,170,96,0.4)', 0.4);
  // One slipper behind, on its toes; one in front, feeling for the rope.
  const slip = span(age, 2.6, 3.2) * 30;
  b.limb(N, [640, 200, 104, 592, 420, 82, 560, 560, 46, 548, 640, 34], F);
  b.blob(N, [524, 616, 572, 612, 588, 652, 622, 700, 640, 738, 612, 748, 580, 736, 540, 694, 520, 650], F);
  c.save();
  c.translate(slip, slip * 0.7);
  b.limb(N, [900, 160, 110, 936, 420, 88, 972, 570, 48, 982, 668, 36], F);
  b.blob(N, [956, 640, 1004, 634, 1036, 682, 1104, 716, 1148, 742, 1130, 754, 1010, 754, 958, 742, 950, 690], F);
  for (const p of [[958, 640, 990, 604, 1002, 566], [1004, 636, 972, 602, 958, 564]]) b.stroke(p, 9, NIGHT, 0.7);
  c.restore();
  // The skirt; and the one corner of it that goes under the shoe.
  const sw = (i: number): number => Math.sin(t * 2 + i) * 7;
  const F0 = [[1330, 470], [1246, 452], [1170, 486], [1090, 462], [1016, 500], [930, 476], [842, 508], [760, 482], [676, 506], [590, 474], [506, 494], [420, 462], [330, 480]];
  const drag = [0, 0, 60, 236, 262, 150, 40];
  const low: number[] = [];
  F0.forEach(([x, y], i) => low.push(x + (drag[i] ?? 0) * k * 0.05, y + sw(i) * (drag[i] ? 1 - k : 1) + (drag[i] ?? 0) * k));
  b.blob(N, [560, -80, 560, -80, 1060, -80, 1060, -80, 1170, 160, 1290, 360, ...low, 420, 320, 510, 140], F);
  for (let i = 0; i < 9; i++) b.stroke([600 + i * 52, -20, 560 + i * 68, 220, 420 + i * 104, 430 + (i > 5 && i < 8 ? k * 170 : 0)], 5, 'rgba(230,170,96,0.24)', 0.1);
  // Two fingers.
  const a = span(age, 0.2, 0.7);
  c.globalAlpha = a;
  for (const p of [[300, 508, 300, 590], [276, 508, 324, 508], [276, 590, 324, 590]]) b.stroke(p, 8, '#c4281c', 0.7);
  c.setLineDash([12, 12]);
  c.strokeStyle = '#c4281c';
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(330, 508);
  c.lineTo(520, 508);
  c.stroke();
  c.setLineDash([]);
  c.fillStyle = '#a8241a';
  c.font = `58px ${HAND}`;
  c.textAlign = 'right';
  c.fillText('2 doigts', 262, 566);
  c.globalAlpha = 1;
}

/** Two hands, and the rope going through them. */
function hands(c: C, t: number, age: number, sway: number): void {
  const slip = span(age, 1, 2.6);
  const b = new Brush(c, 'theatre', undefined, 2);
  const gone = age > 3.6 ? (age - 3.6) * 1500 : 0;
  c.save();
  c.translate(gone * 0.92, -gone * 0.39);
  b.limb(mat('#24140f'), [-2400, 1880, 40, 800, 520, 40, 1700, 138, 40], { shade: 9, rim: 4 });
  const run = slip * t * 460;
  for (let i = 0; i < 46; i++) {
    const u = ((i * 46 + run) % 2116) / 1760 - 0.1;
    const x = u * 1640;
    const y = 860 - u * 696;
    b.stroke([x - 14, y - 12, x + 2, y + 4, x + 24, y + 9], 6, 'rgba(236,180,110,0.62)', 0.3);
  }
  c.restore();
  const open = span(age, 3.3, 3.7);
  for (const [x, y, q] of [[620, 590, 0], [930, 456, 1]] as const) {
    const j = slip * Math.sin(t * 41 + q) * 4;
    arm(c, x + j - open * 20, y + 26 + open * 40, q ? -0.92 : -0.5, 5.4, '#1c1216', '#2a181a', open > 0.5 ? 'open' : 'grip', { cuff: '#3a2624', length: 260, bend: q ? 26 : 10 });
  }
  if (slip > 0.15 && open < 0.5) for (let i = 0; i < 9; i++) {
    const k = (t * 3 + i * 0.37) % 1;
    glow(c, 700 + i * 34 + k * 60, 560 - i * 15 - k * 90, 26 * (1 - k) + 6, '255,130,50', 0.9 * slip * (1 - k));
  }
  acrobat(c, 1370, 268 + slip * 30 + (open ? (age - 3.3) ** 2 * 500 : 0), 0.62, sway * (1 + slip * 6), { shadow: true, arms: [slip, slip * 0.8], step: 0.4, wind: slip });
}

/** The hand that wrote it: "without a net". */
function page(c: C, t: number, age: number): void {
  c.save();
  c.translate(790, 430);
  c.rotate(-0.05);
  still(c, 'sheet', (g) => {
    const b = new Brush(g, 'theatre', undefined, 1.8);
    b.solid(mat('#fbf0d2'), [-340, -330, 340, -330, 340, 350, -340, 350], { shade: 12 });
    for (let y = -230; y < 340; y += 58) fill(g, 'rgba(90,60,120,0.16)', -316, y, 632, 2);
    fill(g, 'rgba(196,40,28,0.3)', -250, -326, 2.6, 670);
    g.fillStyle = NIGHT;
    g.font = `56px ${HAND}`;
    g.textAlign = 'left';
    ['Acte 3, la traversée.', 'Elle traverse la salle', 'au-dessus du public.'].forEach((l, i) => g.fillText(l, -228, -186 + i * 116));
    g.fillStyle = 'rgba(23,13,16,0.4)';
    g.fillText('Avec un filet.', -228, 162);
    b.stroke([-238, 150, -90, 138, 90, 152], 6, NIGHT, 0.4);
  }, -360, -350, 720, 720);
  const last = 'Sans filet.';
  const n = clamp((age - 0.9) / 1.9) * last.length;
  c.fillStyle = '#c4281c';
  c.font = `104px ${HAND}`;
  c.textAlign = 'left';
  const said = last.slice(0, Math.floor(n + 0.01));
  c.fillText(said, -228, 288);
  const w = c.measureText(said).width;
  c.restore();
  const hx = 562 + w + 10;
  const hy = 700 - w * 0.05 + Math.sin(t * 19) * 7 * (n < last.length && age > 0.9 ? 1 : 0);
  const away = span(age, 3.1, 4);
  c.save();
  c.translate(away * 260, away * 160);
  arm(c, hx + 196, hy + 60, Math.PI + 0.5, 5.2, '#1c1216', '#2a181a', 'pinch', { cuff: '#3a2624', length: 260, flip: -1 });
  const b = new Brush(c, 'theatre', undefined, 2);
  b.limb(mat('#8a2a1c'), [hx + 14, hy - 16, 17, hx + 150, hy - 190, 19], { shade: 5, rim: 3 });
  b.blob(mat('#e2bd8a'), [hx, hy, hx, hy, hx + 8, hy - 24, hx + 23, hy - 12], { shade: 2 });
  c.restore();
}

/* ------------------------------------------------------------ as it really was */

const void_ = (g: C): void => {
  fill(g, shades(g, 0, 0, 0, H, [[0, '#101c3a'], [0.5, '#1c1c3c'], [1, '#0c0816']]));
  strokes(g, 0, 0, W, H, '#4a5a9a', '#060410', 300, 22, 0.3, 0.12, 2);
};
export const REAL = 17;
export function asItWas(c: C, t: number, age: number): void {
  if (age < 4) {
    // Ten metres up. A white circle, and nothing round it.
    camera(c, 800 + age * 14, 450 - age * 8, 1.04 + age * 0.05, () => {
      still(c, 'void', void_);
      beam(c, 1500, -60, 20, 820, 420, 230, '255,236,190', 0.42);
      glow(c, 820, 330, 380, '255,232,180', 0.6);
      rope(c, 800, 482, 0, '#d9b27a', 9);
      const w = Math.sin(t * 2.6) * 0.05 * (1 + age * 0.7);
      acrobat(c, 760 + age * 22, 480, 1.35, w, { arms: [0.2 - w * 5, 0.2 + w * 5], step: Math.sin(t * 2.1) * (age < 2.6 ? 1 : 0.2), wind: Math.sin(t * 1.3), act: { mood: age > 2.6 ? 'worry' : 'plain', gaze: [0.2, age > 2.6 ? 1 : 0] }, head: age > 2.6 ? 0.2 : 0 });
      crowd(c, t, 858, 0.72, '#141030');
    });
    dust(c, t, 40, 400, 0, 900, 700, 0.6);
  } else if (age < 7.2) {
    // She looks down.
    const u = age - 4;
    const pulse = 1.1 + Math.sin(u * 3.1) * 0.05 + u * 0.05;
    camera(c, 800, 450, pulse, () => {
      still(c, 'well', well, -200, -120, 2000, 1140, 0.9);
    }, Math.sin(u * 1.4) * 0.07);
    glow(c, 800, 430, 520, '255,226,170', 0.24);
    const b = new Brush(c, 'theatre', undefined, 2.4);
    const s = Math.sin(t * 7) * 3;
    b.limb(mat('#d9b27a'), [810 + s * 2, -40, 14, 800, 400, 22, 786 + s, 940, 44], { shade: 6, rim: 4 });
    for (let i = 0; i < 24; i++) b.stroke([788 - i * 0.3, i * 40, 800, i * 40 + 14, 818 + i * 0.5, i * 40 + 18], 4, 'rgba(110,62,24,0.6)', 0.3);
    // Her own two feet, and the edge of the dress.
    b.blob(mat('#c4311f'), [752 + s, 500, 778, 476, 822, 480, 838, 520, 832, 640, 806, 690, 768, 684, 750, 620], { shade: 12, rim: 5 });
    b.blob(mat('#f0dfca'), [766 + s, 600, 794, 584, 822, 602, 824, 670, 794, 690, 766, 672], { shade: 7 });
    b.blob(mat('#c4311f'), [744 - s, 690, 774, 664, 826, 668, 846, 712, 840, 860, 810, 910, 764, 904, 742, 830], { shade: 13, rim: 5 });
    b.blob(mat('#f0dfca'), [760 - s, 800, 792, 782, 826, 802, 828, 880, 792, 900, 760, 880], { shade: 7 });
    b.blob(mat('#e6a93e'), [380, 940, 430, 860, 560, 830, 660, 868, 760, 846, 860, 872, 980, 836, 1120, 862, 1220, 940], { shade: 16, rim: 5 });
    veil(c, span(u, 2.9, 3.2));
  } else if (age < 10.2) {
    const u = age - 7.2;
    fill(c, shades(c, 0, 0, 0, H, [[0, '#1c2c54'], [1, '#120c1e']]));
    glow(c, 1300, 60, 900, '255,226,170', 0.5);
    c.save();
    c.translate(790 + Math.sin(t * 9) * 2, 500);
    c.scale(6.2 + u * 0.24, 6.2 + u * 0.24);
    c.rotate(Math.sin(t * 1.4) * 0.03 + 0.05);
    const b = new Brush(c, 'theatre', undefined, 0.5);
    b.limb(mat('#edc29c'), [4, 24, 24, -2, 60, 22, -8, 100, 34], { shade: 6 });
    b.blob(mat('#e6a93e'), [-110, 110, -80, 76, -26, 70, -4, 84, 22, 70, 70, 80, 100, 110], { shade: 8, rim: 3 });
    young(b, { t, talk: u < 1.7 ? 0.25 : 0, shut: u > 1.7 || blink(t, 2), mood: 'worry', gaze: [0.2 + Math.sin(t * 13) * 0.05, 0.9] }, Math.sin(t * 2) * 0.6);
    c.restore();
    vignette(c, 0.7);
    veil(c, 1 - span(u, 0, 0.25));
  } else if (age < 13) {
    const u = age - 10.2;
    const f = clamp(u / 1.15);
    camera(c, 800 + f * 150, 450 + f * 40, 1 + f * 0.12, () => {
      still(c, 'void', void_);
      beam(c, 1500, -60, 20, 700, 380, 200, '255,236,190', 0.34);
      rope(c, 560, 372, Math.sin(u * 18) * 46 * Math.exp(-u * 1.5), '#d9b27a', 9);
      const puff = u > 0.95 ? Math.exp(-(u - 0.95) * 2.2) : 0;
      if (f < 1) acrobat(c, 560 + f * 640, 370 - Math.sin(f * 2.5) * 190 + f * f * 420, 1.35, 0.1 + f * 1.1, { arms: [1.1, 1.3], step: 1, lift: 1, wind: -2 * f, act: { shut: true, mood: 'worry' }, barefoot: f > 0.4 });
      // A shoe takes its own way.
      if (f > 0.4) { const b = new Brush(c, 'theatre', undefined, 1.8); c.save(); c.translate(860 + (u - 0.46) * 90, 300 + (u - 0.46) ** 2 * 900); c.rotate(u * 7); b.blob(mat('#c4311f'), [-20, -10, 0, -12, 14, 0, 30, 8, 0, 10, -20, 6], { shade: 4, rim: 2 }); c.restore(); }
      velvet(c, 1120, 1720, -20, 960, 9, '#7c1f2c', { sway: (q) => Math.sin(u * 7 + q * 9) * 70 * puff * Math.sin(q * 3.1), light: 0.3, fringe: true });
      crowd(c, t, 870, 0.72, '#141030');
    });
    if (u < 0.12) veil(c, 0.7 * (1 - u / 0.12), '255,250,230');
    veil(c, span(u, 2.4, 2.8));
  } else leaving(c, t, age - 13);
}

/** The seats, seen from above; they turn a little. */
function well(g: C): void {
  fill(g, '#0a0612', -200, -120, 2000, 1140);
  const b = new Brush(g, 'theatre', undefined, 1.6);
  for (let r = 11; r > 1; r--) {
    const R = r * 78;
    const n = Math.floor(R / 15);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + r * 0.13;
      const x = 800 + Math.cos(a) * R;
      const y = 430 + Math.sin(a) * R * 0.82;
      const near = Math.max(0.12, 1 - r / 10.5);
      g.save();
      g.translate(x, y);
      g.rotate(a + Math.PI / 2);
      b.solid(mat(blend('#120812', '#8e2830', near)), [-19, -10, 19, -10, 19, 22, -19, 22], { shade: 5, rim: 2 });
      if (hash(r * 40 + i) > 0.1) {
        b.egg(mat(blend('#140a14', ['#3c4a72', '#6f2f42', '#2f5a5e', '#5a4a3c'][Math.floor(hash(r + i) * 4)], near)), 0, 4, 17, 11, 0, { shade: 3 });
        b.egg(mat(blend('#140a14', '#ecc29a', near)), 0, -3, 9, 10, 0, { shade: 3 });
        if (hash(r + i * 3) > 0.5) b.egg(mat(blend('#140a14', '#2a2230', near)), 0, -6, 13, 11, 0, { shade: 3 });
        else { b.dot('#160c12', -3, -3, 1.6); b.dot('#160c12', 3, -3, 1.6); b.dot('#160c12', 0, 3, 2); }
      }
      g.restore();
    }
  }
  const lit = g.createRadialGradient(800, 430, 20, 800, 430, 300);
  lit.addColorStop(0, 'rgba(255,240,200,0.95)');
  lit.addColorStop(0.45, 'rgba(255,226,160,0.55)');
  lit.addColorStop(1, 'rgba(255,200,120,0)');
  g.globalCompositeOperation = 'screen';
  fill(g, lit, -200, -120, 2000, 1140);
  g.globalCompositeOperation = 'source-over';
  const edge = g.createRadialGradient(800, 430, 260, 800, 430, 900);
  edge.addColorStop(0, 'rgba(6,3,12,0)');
  edge.addColorStop(1, 'rgba(6,3,12,0.94)');
  fill(g, edge, -200, -120, 2000, 1140);
}

/** The corridor. One shoe on; behind her, the only lamp that nobody put out. */
function leaving(c: C, t: number, u: number): void {
  still(c, 'corridor', (g) => {
    fill(g, shades(g, 0, 0, W, 0, [[0, '#4a2c1c'], [0.45, '#24141a'], [1, '#141824']]));
    const b = new Brush(g, 'theatre', undefined, 1.8);
    strokes(g, 0, 0, W, 740, '#c07a3c', '#0a0610', 300, 31, 0, 0.12, 2);
    for (let i = 0; i < 9; i++) b.solid(mat(blend('#5a3826', '#151a28', i / 9)), [i * 190 + 12, 470, i * 190 + 172, 470, i * 190 + 172, 720, i * 190 + 12, 720], { shade: 7, rim: 2 });
    boards(g, 740, H, '#5c3a26', 200, 520, 14, 5);
    b.solid(mat('#1b1c26'), [1180, 178, 1460, 178, 1460, 752, 1180, 752], { shade: 8, rim: 2 });
    fill(g, shades(g, 0, 200, 0, 750, [[0, '#24405e'], [1, '#7c9cb2']]), 1200, 198, 240, 552);
  });
  c.save();
  c.beginPath();
  c.rect(1200, 198, 240, 552);
  c.clip();
  glow(c, 1390, 300, 120, '255,226,160', 0.9);
  rain(c, t, 1180, 1520, 190, 750, 70, 0.6);
  c.restore();
  // The bulb on its pole, at the far end of the stage.
  const b = new Brush(c, 'theatre', undefined, 1.6);
  b.limb(mat('#1b1216'), [180, 780, 9, 180, 470, 7], { shade: 0 });
  b.blob(mat('#1b1216'), [140, 790, 160, 776, 200, 776, 220, 790], { shade: 0 });
  glow(c, 180, 440, 460, '255,206,120', 0.7);
  glow(c, 180, 440, 90, '255,240,190', 1);
  b.dot('#fff6d6', 180, 440, 17, 21);
  const x = mix(560, 1330, clamp(u / 3.4));
  const limp = Math.sin(u * 6.4);
  if (u < 3.5) acrobat(c, x, 806 - Math.max(0, limp) * 9, 1.6, 0.06 + limp * 0.03, { arms: [-1.1, -0.9], soft: 0.5, step: limp, lift: Math.max(0, limp) * 0.6, wind: -0.8, barefoot: true, act: { mood: 'sad', gaze: [0.8, 0.3] }, head: 0.12 });
  // What stays on the boards.
  b.at(420, 812, -0.12, 1.9, () => b.blob(mat('#c4311f'), [-22, -9, -10, -16, 0, -8, 16, -2, 30, 4, 30, 7, -22, 7], { shade: 4, rim: 2 }));
  glow(c, 1320, 780, 260, '160,196,226', 0.4, 0.4);
  vignette(c, 0.7);
  veil(c, 1 - span(u, 0, 0.4));
}

