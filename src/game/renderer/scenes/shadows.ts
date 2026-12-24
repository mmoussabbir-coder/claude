// What happened forty years ago is told in shadows, on a lit sheet: the same three seconds, once for each of those who
// think they are to blame. Shapes of black card on rods. The last time, it is in colour: as it really was.

import { Brush, blend } from '../brush';
import { clamp, dust, fill, glow, H, HAND, hash, mat, mix, rain, shades, span, still, strokes, TAU, veil, vignette, W, type C } from '../stagecraft';
import { AMBER, card, hole, lit, NIGHT as BLUE, piece, press, shape, sheet, tone, type Card } from './cut';
import { armOf, figure, head, walker } from './figures';
import { drape, plane, planks, RED, row, WIDE, type Cam } from './house';

const NIGHT = '#170d10';
/** The black card of the shadows: no light on its edge, and nothing red. */
const INK: Card = { col: NIGHT, edge: '#f0b060', dx: 0, dy: 0, red: NIGHT };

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

function crowd(c: C, t: number, y = 862): void {
  for (let r = 0; r < 2; r++) {
    c.save();
    c.translate(0, Math.sin(t * 0.8 + r * 2) * 2);
    still(c, `crowd${r}${y}`, (g) => { g.fillStyle = NIGHT; row(g, -60, 1660, () => y + r * 40, 1.3 + r * 0.3, 601 + r * 40, 0.07); }, 0, y - 160, W, 320);
    c.restore();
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
    walker(c, INK, x, y, 1.05, sway, { arms: [0.3 + Math.sin(t * 2.3) * 0.25, 0.3 - Math.sin(t * 2.3) * 0.25], step: Math.sin(t * 3.4), t });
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
  walker(c, INK, 800, 372, 0.9, sway * 2, { arms: [0.7, 0.5], step: 0.4, t });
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
  figure(c, 'falot', 300, 1290, 3.3, INK, { t, nod: -0.08, near: [84, -140], hands: ['open', 'rest'], props: false });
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
    armOf(c, INK, x + j - open * 20 - 14, y + 62 + open * 40, q ? -0.86 : -1.04, 5.4, open > 0.5 ? 'open' : 'grip', { length: 260 });
  }
  if (slip > 0.15 && open < 0.5) for (let i = 0; i < 9; i++) {
    const k = (t * 3 + i * 0.37) % 1;
    glow(c, 700 + i * 34 + k * 60, 560 - i * 15 - k * 90, 26 * (1 - k) + 6, '255,130,50', 0.9 * slip * (1 - k));
  }
  walker(c, INK, 1370, 268 + slip * 30 + (open ? (age - 3.3) ** 2 * 500 : 0), 0.62, sway * (1 + slip * 6), { arms: [slip, slip * 0.8], step: 0.4, t, wind: slip });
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
  armOf(c, INK, hx + 176, hy - 22, Math.PI + 0.22, 6, 'pinch', { length: 260, flip: -1 });
  const b = new Brush(c, 'theatre', undefined, 2);
  b.limb(mat('#c4281c'), [hx + 14, hy - 16, 15, hx + 170, hy - 170, 17], { shade: 0, rim: 0, line: 0 });
  b.blob(mat('#e2bd8a'), [hx, hy, hx, hy, hx + 8, hy - 24, hx + 23, hy - 12], { shade: 0, rim: 0, line: 0 });
  c.restore();
}

/* ------------------------------------------------------------ as it really was */

export const REAL = 17;
const SHOE = '#d8301f';
const GOLDEN = '#eaa63a';
const BLACK = card(BLUE, 1, 0.5, -0.8, 0.62);
const HER = { dress: GOLDEN, shoes: SHOE };

/** The house from the height of the rope: a white circle, and nothing round it. */
function height(c: C, cam: Cam, x: number, y: number, r: number, slack: number, ropeAt: number): void {
  lit(c, BLUE, x, y, 1100, 1);
  plane(c, cam, 0.3, () => sheet(c, 'haut0', { paper: BLUE, depth: 0.78, light: [900, 300], ...WIDE }, (g) => { for (let i = 0; i < 13; i++) { const q = -160 + i * 160; g.fillRect(q, -120, 5, 900 - (i % 3) * 130); if (i % 2) { g.fillRect(q - 24, 130 + (i % 4) * 60, 53, 34); g.beginPath(); g.arc(q + 2, 170 + (i % 4) * 60, 19, 0, TAU); g.fill(); } } g.fillRect(-200, 96, 2000, 14); }));
  plane(c, cam, 0.7, () => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, '#fffbe6');
    g.addColorStop(0.75, '#ffefc0');
    g.addColorStop(1, '#ffdf98');
    c.save();
    c.shadowColor = 'rgba(255,226,160,0.9)';
    c.shadowBlur = 60;
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
    c.restore();
  });
  plane(c, cam, 1, () => rope(c, 800, ropeAt, slack, tone(BLUE, 1), 8));
}
const house = (c: C, cam: Cam): void => {
  for (let r = 0; r < 3; r++) plane(c, cam, 1.1 + r * 0.16, () => sheet(c, `bas${r}`, { paper: BLUE, depth: 0.84 + r * 0.08, light: [800, 300], x: -200, y: 660, w: 2000, h: 420 }, (g) => row(g, -190, 1800, () => 800 + r * 46, 0.8 + r * 0.3, 701 + r * 40)));
};

export function asItWas(c: C, t: number, age: number): void {
  if (age < 4) {
    // Ten metres up.
    const cam: Cam = { x: 800 + age * 14, y: 450 - age * 10, z: 1.04 + age * 0.05 };
    const x = 700 + age * 34;
    const stop = age > 2.6;
    height(c, cam, 700 + age * 30, 330, 300, 0, 482);
    plane(c, cam, 1, () => {
      const w = Math.sin(t * 2.6) * 0.05 * (1 + age * 0.7);
      walker(c, BLACK, x, 478, 1.24, w, { ...HER, arms: [0.24 - w * 5, 0.24 + w * 5], step: Math.sin(t * 2.6) * (stop ? 0.2 : 1), nod: stop ? span(age, 2.6, 3.2) * 0.5 : 0, t });
    });
    house(c, cam);
    dust(c, t, 40, 400, 0, 900, 700, 0.6);
    press(c, 0.66, 860, 400);
    veil(c, 1 - span(age, 0, 0.3));
  } else if (age < 7.2) well(c, t, age - 4);
  else if (age < 10.2) {
    // She shuts her eyes.
    const u = age - 7.2;
    const cam: Cam = { x: 800, y: 450, z: 1 + u * 0.03 };
    lit(c, BLUE, 1180, 240, 1300, 0.9);
    plane(c, cam, 0.5, () => { c.fillStyle = '#fff1c6'; c.save(); c.shadowColor = 'rgba(255,226,160,0.9)'; c.shadowBlur = 80; c.beginPath(); c.arc(1090, 330, 380, 0, TAU); c.fill(); c.restore(); });
    plane(c, cam, 1.2, () => {
      const breath = Math.sin(t * 5.4) * 5;
      c.save();
      c.translate(0, breath);
      // A shoulder, the edge of a dress.
      piece(c, shape('M250 960C300 800 470 740 610 730H740C850 760 930 850 960 960Z'), { ...BLACK, dx: 0.7 }, 1);
      head(c, 'young', 690, 790, 7.4, { ...BLACK, dx: 0.9, dy: -0.4 }, { t: t * 0.7, nod: 0.16 + span(u, 0.2, 1.4) * 0.14 - span(u, 1.9, 2.9) * 0.24, blind: span(u, 1.5, 1.8) });
      piece(c, shape('M330 960C360 860 460 790 560 772C600 836 740 846 790 780C860 810 900 880 920 960Z'), { ...BLACK, col: GOLDEN, edge: '#fff0b8', dx: 0.7 }, 1);
      c.restore();
    });
    press(c, 0.66, 860, 440);
    veil(c, 1 - span(u, 0, 0.25));
  } else if (age < 13) {
    const u = age - 10.2;
    const f = clamp(u / 1.15);
    const cam: Cam = { x: 800 + f * 150, y: 450 + f * 40, z: 1.02 + f * 0.12 };
    // The circle stays where she was.
    height(c, cam, 610, 270, 270, Math.sin(u * 18) * 46 * Math.exp(-u * 1.5), 372);
    const puff = u > 0.95 ? Math.exp(-(u - 0.95) * 2.2) : 0;
    plane(c, cam, 1, () => {
      if (f < 1) walker(c, BLACK, 600 + f * 620, 370 - Math.sin(f * 2.5) * 70 + f * f * 420, 1.24, 0.1 + f * 1.1, { ...HER, arms: [1.1, 1.3], step: 1, lift: 1, wind: 2 * f, bare: f > 0.4, t: t * 2 });
      // A shoe takes its own way.
      if (f > 0.4) { c.save(); c.translate(880 + (u - 0.46) * 90, 300 + (u - 0.46) ** 2 * 900); c.rotate(u * 7); c.scale(1.5, 1.5); piece(c, shape('M-14 -12H-5C-2 -5 8 -3 17 -2C20 -1 19 2 16 2H-14C-17 -2 -17 -8 -14 -12Z'), { ...BLACK, col: SHOE, edge: '#ffb8a0' }, 1.5); c.restore(); }
      drape(c, RED, 1140, 1840, -140, 990, 9, 0.62, { light: 700, sway: (q) => Math.sin(u * 7 + q * 9) * 80 * puff * Math.sin(q * 3.1) + Math.sin(t + q * 6) * 4 });
    });
    house(c, cam);
    if (u < 0.12) veil(c, 0.7 * (1 - u / 0.12), '255,250,230');
    press(c, 0.66, 860, 400);
    veil(c, span(u, 2.4, 2.8));
  } else leaving(c, t, age - 13);
}

/** She looks down: rings of seats, each deeper than the last, that will not stay in their places. */
function well(c: C, t: number, u: number): void {
  const pulse = Math.sin(u * 3.1);
  const turn = Math.sin(u * 1.4) * 0.09;
  const [X, Y] = [800, 440];
  lit(c, BLUE, X, Y, 620, 1);
  glow(c, X, Y, 420, '255,240,200', 1);
  glow(c, X, Y, 260, '255,250,226', 1);
  for (let r = 0; r < 6; r++) {
    // The far ones grow while the near ones shrink: the whole well breathes.
    const z = 1 + pulse * 0.05 * (1 - r / 2.5) + u * 0.03 * (r - 1);
    c.save();
    c.translate(X, Y);
    c.rotate(turn * (1 + r * 0.35) + r * 0.05);
    c.scale(z, z);
    sheet(c, `puits${r}`, { paper: r % 2 ? RED : BLUE, depth: (r % 2 ? 0.46 : 0.6) + r * 0.07, light: [0, 0], reach: 1100, x: -1000, y: -620, w: 2000, h: 1240, sharp: 0.9 }, (g) => {
      const R = 150 + r * 104;
      g.beginPath();
      g.rect(-1100, -800, 2200, 1600);
      g.ellipse(0, 0, R, R * 0.82, 0, 0, TAU);
      g.fill('evenodd');
      // On the inner edge, hats from above.
      const n = Math.floor(R / 9.5);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + hash(i + r * 9) * 0.05;
        const v = hash(i * 3 + r);
        if (v < 0.08) continue;
        g.save();
        g.translate(Math.cos(a) * (R - 11), Math.sin(a) * (R - 11) * 0.82);
        g.rotate(a + Math.PI / 2);
        g.beginPath();
        g.ellipse(0, 7, 19, 11, 0, 0, TAU);
        g.fill();
        g.beginPath();
        g.ellipse(0, -2, v > 0.7 ? 17 : 10, v > 0.7 ? 14 : 11, 0, 0, TAU);
        g.fill();
        hole(g, () => { g.lineWidth = 1.6; g.beginPath(); g.ellipse(0, -2, 6.5, 6, 0, 0, TAU); g.stroke(); });
        g.restore();
      }
    });
    c.restore();
  }
  // The rope, her own two feet, and the edge of the dress.
  const s = Math.sin(t * 7) * 3;
  const k = { ...BLACK, dx: 0, dy: -1 };
  piece(c, new Path2D(`M${794 + s * 2} -40H${808 + s * 2}L${818} 440L${830 + s} 960H${764 + s}L${786} 440Z`), k, 1);
  c.strokeStyle = 'rgba(255,220,150,0.35)';
  c.lineWidth = 2.5;
  for (let i = 0; i < 22; i++) { const w = 7 + i * 1.1; c.beginPath(); c.moveTo(800 - w, i * 42); c.lineTo(800 + w, i * 42 + 16); c.stroke(); }
  const foot = shape('M-30 4C-34 -70 -22 -118 0 -122C24 -118 34 -66 30 4C32 60 26 92 0 96C-26 92 -32 60 -30 4ZM-20 18C-20 -10 20 -10 20 18C22 50 16 82 0 84C-16 82 -22 50 -20 18Z');
  for (const [x, y, z] of [[800 + s, 590, 1], [796 - s, 800, 1.2]]) {
    c.save();
    c.translate(x, y);
    c.scale(z, z);
    c.fillStyle = tone(BLUE, 1);
    c.beginPath();
    c.ellipse(0, 40, 21, 46, 0, 0, TAU);
    c.fill();
    piece(c, foot, { ...k, col: SHOE, edge: '#ffb8a0' }, z);
    c.restore();
  }
  piece(c, new Path2D(`M360 960C400 880 520 ${850 + s} 610 ${884 + s}C690 ${858 - s} 740 ${892} 800 ${880 + s}C880 ${862 - s} 930 ${892 + s} 1000 ${868}C1100 ${850 + s} 1210 890 1250 960Z`), { ...k, col: GOLDEN, edge: '#fff0b8' }, 1);
  press(c, 0.8, 800, 460);
  veil(c, 1 - span(u, 0, 0.2));
  veil(c, span(u, 2.9, 3.2));
}

/** The corridor. One shoe on; behind her, the only lamp that nobody put out. */
function leaving(c: C, t: number, u: number): void {
  const cam: Cam = { x: 740 + u * 40, y: 460, z: 1.05 };
  lit(c, AMBER, 180, 430, 620, 0.96);
  plane(c, cam, 0.5, () => {
    // Out there: a street light, rain.
    fill(c, shades(c, 0, 160, 0, 780, [[0, tone(BLUE, 0.62)], [1, tone(BLUE, 0.2)]]), 1180, 150, 320, 640);
    glow(c, 1400, 300, 150, '255,226,160', 1);
    c.save();
    c.beginPath();
    c.rect(1180, 150, 320, 640);
    c.clip();
    c.fillStyle = tone(BLUE, 0.9);
    c.fillRect(1397, 320, 7, 500);
    c.fill(shape('M1384 326L1400 300L1417 326Z'));
    rain(c, t, 1160, 1540, 140, 790, 80, 0.6);
    c.restore();
    sheet(c, 'couloir0', { paper: AMBER, depth: 0.7, light: [200, 430], ...WIDE }, (g) => {
      g.fillRect(-200, -120, 2000, 1100);
      hole(g, () => {
        // The opening on the stage, at the left; the street door, at the right.
        g.beginPath(); g.moveTo(-200, 770); g.lineTo(-200, 60); g.lineTo(300, 60); g.quadraticCurveTo(400, 70, 400, 180); g.lineTo(400, 770); g.fill();
        g.fillRect(1210, 200, 240, 570);
        g.lineWidth = 2;
        for (let i = 0; i < 4; i++) g.strokeRect(462 + i * 180, 500, 140, 230);
        for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(520 + i * 116, 330, 6, 0, TAU); g.fill(); }
      });
    });
    // Coats on the pegs, waiting for the end of the show.
    sheet(c, 'couloir2', { paper: AMBER, depth: 0.88, light: [200, 430], x: 440, y: 300, w: 480, h: 260 }, (g) => {
      for (const i of [0, 2, 3]) { g.save(); g.translate(520 + i * 116, 0); g.fill(shape('M-6 326H6L22 346C36 356 38 420 40 520L10 526L0 518L-12 526L-40 518C-38 420 -34 356 -22 346Z')); g.restore(); }
    });
  });
  plane(c, cam, 1, () => {
    sheet(c, 'couloir1', { paper: AMBER, depth: 0.9, light: [200, 760], ...WIDE }, (g) => planks(g, 772, 1000, 200, 200));
    // The bulb on its pole, at the far end of the stage.
    const k = card(AMBER, 1, -0.9, -0.5, 0.62);
    glow(c, 170, 430, 420, '255,226,150', 0.8);
    piece(c, shape('M110 790C120 780 158 776 164 772L166 470H176L178 772C184 776 220 780 230 790Z'), k, 1);
    c.fillStyle = '#fffbe4';
    c.beginPath();
    c.ellipse(171, 440, 20, 25, 0, 0, TAU);
    c.fill();
    c.strokeStyle = k.col;
    c.lineWidth = 3;
    for (const w of [0.5, 15, 28]) { c.beginPath(); c.ellipse(171, 438, w, 36, 0, 0, TAU); c.stroke(); }
    // What stays on the boards.
    c.save();
    c.translate(430, 822);
    c.scale(2, 2);
    c.rotate(-0.06);
    piece(c, shape('M-14 -12H-5C-2 -5 8 -3 17 -2C20 -1 19 2 16 2H-14C-17 -2 -17 -8 -14 -12Z'), { ...k, col: SHOE, edge: '#ffb8a0' }, 2);
    c.restore();
    const x = mix(600, 1320, clamp(u / 3.4));
    const limp = Math.sin(u * 6.4);
    // Her shadow goes before her.
    c.save();
    c.globalAlpha = 0.4;
    c.translate(x + 10, 822);
    c.transform(1, 0, -2.2, -0.24, 0, 0);
    if (u < 3.6) walker(c, { ...INK, edge: NIGHT }, 0, 0, 1.5, 0, { arms: [-1.15, -1.2], step: limp, t });
    c.restore();
    if (u < 3.6) walker(c, k, x, 820 - Math.max(0, limp) * 9, 1.55, 0.05 + limp * 0.03, { ...HER, arms: [-1.15, -1.2], step: limp, lift: Math.max(0, limp) * 0.5, wind: 0.5, bare: true, nod: 0.22, t });
  });
  dust(c, t, 40, 0, 200, 900, 600, 0.5);
  press(c, 0.72, 640, 460);
  veil(c, 1 - span(u, 0, 0.4));
}
