// The stage door, seen from inside. It is green, and it has been knocked on forty times.

import { beam, clamp, fill, FONT, glow, hash, rain, span, TAU, type C } from '../stagecraft';
import { AMBER, card, DUSK, GREEN, hole, lamp, lit, NIGHT, piece, press, shape, sheet, tone, type Card } from './cut';
import { figure } from './figures';
import { plane, planks, WIDE, type Cam } from './house';

const [X0, X1, Y0, Y1] = [580, 1020, 150, 784];

/** Her umbrella: the reddest thing in the town. (x, y): the hand that holds it. */
export function umbrella(c: C, k: Card, x: number, y: number, s: number, t: number, o: { a?: number; open?: boolean } = {}): void {
  c.save();
  c.translate(x, y);
  c.rotate((o.a ?? 0) + Math.sin(t * 1.3) * 0.02);
  c.scale(s, s);
  const red: Card = { ...k, col: '#c42a24', edge: '#ffb49a' };
  if (o.open === false) {
    piece(c, shape('M-2 -20H2V0C2 12 -14 12 -14 0H-10C-10 6 -2 6 -2 0Z'), k, s);
    piece(c, shape('M-3 -20H3L8 -4L10 70L2 104H-2L-10 70L-8 -4Z'), red, s);
    c.restore();
    return;
  }
  piece(c, shape('M-1.700 -118H1.700V16C1.700 26 -11 26 -11 16H-7.500C-7.500 20 -1.700 20 -1.700 16Z'), k, s);
  piece(c, shape('M-1.500 -130H1.500V-112H-1.500ZM-86 -62C-80 -100 -44 -118 0 -118C44 -118 80 -100 86 -62C78 -70 66 -70 58 -62C50 -72 38 -72 29 -62C20 -73 8 -73 0 -62C-8 -73 -20 -73 -29 -62C-38 -72 -50 -72 -58 -62C-66 -70 -78 -70 -86 -62Z'), red, s);
  c.strokeStyle = '#7c1420';
  c.lineWidth = 1.5;
  c.stroke(shape('M0 -117C-20 -108 -29 -84 -29 -63M0 -117C20 -108 29 -84 29 -63M0 -117C-36 -110 -56 -88 -58 -63M0 -117C36 -110 56 -88 58 -63M0 -117V-63'));
  c.restore();
}

function yard(c: C, t: number, cam: Cam): void {
  c.save();
  c.translate(X0, Y0);
  c.beginPath();
  c.rect(0, 0, X1 - X0, Y1 - Y0);
  c.restore();
  lit(c, NIGHT, 930, 380, 620, 0.6);
  plane(c, cam, 0.5, () => {
    c.fillStyle = '#ffcf7c';
    c.fillRect(560, 340, 480, 330);
    sheet(c, 'cour', { paper: NIGHT, depth: 0.6, light: [930, 330], x: 480, y: 100, w: 640, h: 760 }, (g) => {
      g.beginPath(); g.moveTo(480, 860); g.lineTo(480, 240); g.lineTo(690, 300); g.lineTo(690, 860); g.fill();
      g.beginPath(); g.moveTo(1120, 860); g.lineTo(1120, 290); g.lineTo(980, 350); g.lineTo(980, 860); g.fill();
      g.fillRect(480, 700, 640, 200); g.fillRect(690, 520, 300, 200); for (let i = 0; i < 12; i++) g.fillRect(692 + i * 25, 490, 5, 60);
      hole(g, () => { for (const [x, y] of [[600, 360], [646, 372], [600, 470], [1000, 420], [646, 480], [1000, 520], [600, 580]]) g.fillRect(x, y, 24, 48); });
      for (const [x, y] of [[600, 360], [646, 372], [600, 470], [1000, 420], [646, 480], [1000, 520], [600, 580]]) { g.fillRect(x + 11, y, 2.4, 48); g.fillRect(x, y + 16, 24, 2.4); }
      g.fillRect(926, 330, 9, 400); g.fill(shape('M908 292L930 268L952 292ZM914 292H946L940 332H920Z'));
    });
    fill(c, '#fff0bc', 919, 294, 22, 34);
    glow(c, 930, 312, 230, '255,226,160', 0.9);
  });
}

/** `open` 0…1. */
export function door(c: C, t: number, open: number, lady: boolean, age = 9): void {
  const cam: Cam = { x: 800, y: 462, z: lady ? 1.03 + open * 0.05 : 1.02 + clamp(age / 6) * 0.05 };
  const k = card(DUSK, 1, 0.3, -0.9, 0.6);
  // What is outside.
  yard(c, t, cam);
  if (open > 0) {
    c.save();
    c.beginPath();
    c.rect(560, 130, 480, 690);
    c.clip();
    rain(c, t, 480, 1130, 100, 800, 110, 0.5);
    if (lady) plane(c, cam, 1, () => {
      // She has knocked; she has stepped back.
      const cold = card(NIGHT, 1, 0.8, -0.6, 0.62);
      umbrella(c, cold, 764, 442, 1.62, t, { a: -0.05 });
      figure(c, 'suzanne', 806, 796, 1.72, cold, { facing: -1, t, nod: 0.1, far: [34, -202], hands: ['rest', 'grip'] });
    });
    rain(c, t + 3, 480, 1130, 100, 800, 60, 0.6);
    c.restore();
  }
  // The inside: everything that was hung there, and stayed.
  plane(c, cam, 1, () => {
    fill(c, '#ffcf7c', 520, 50, 560, 62);
    sheet(c, 'loge', { paper: DUSK, depth: 0.72, light: [470, 640], reach: 900, ...WIDE }, (g) => {
      g.fillRect(-200, -100, 2000, 1100);
      hole(g, () => {
        g.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
        g.lineWidth = 2;
        g.globalAlpha = 0.5;
        for (let r = 0; r < 10; r++) for (let i = 0; i < 26; i++) if (hash(r * 40 + i) > 0.55) { const x = -200 + i * 80 + (r % 2) * 40; g.strokeRect(x, 40 + r * 46, 80, 46); }
        g.globalAlpha = 1;
        for (let i = 0; i < 24; i++) { const x = -190 + i * 84; if (x > 500 && x < 1040) continue; g.fillRect(x, 560, 2, 224); }
        g.fillRect(-200, 552, 740, 3); g.fillRect(1060, 552, 760, 3);
        g.font = `56px ${FONT}`;
        g.textAlign = 'center';
        g.fillText('ENTRÉE DES ARTISTES', 800, 106);
        g.fillRect(556, 126, 488, 3);
      });
    });
    // Light through the letters.
    sheet(c, 'loge1', { paper: DUSK, depth: 0.88, light: [470, 640], reach: 900, ...WIDE }, (g) => {
      // The frame, a pipe, the key board, the buckets, a coat nobody took.
      for (const p of ['M548 120H580V790H548Z', 'M1020 120H1052V790H1020Z', 'M548 120H1052V150H548Z', 'M1440 -100H1464V560C1464 580 1480 584 1800 584V608C1460 608 1440 600 1440 560Z']) g.fill(shape(p));
      g.fillRect(1148, 290, 210, 170);
      hole(g, () => { for (let i = 0; i < 10; i++) { const x = 1176 + (i % 5) * 39; const y = 316 + Math.floor(i / 5) * 72; g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill(); if (i !== 3) { g.beginPath(); g.arc(x, y + 12, 7, 0, TAU); g.fill(); g.fillRect(x - 1.6, y + 14, 3.2, 26); g.fillRect(x, y + 32, 8, 3); g.fillRect(x, y + 37, 6, 3); } } });
      g.fill(shape('M356 292H366V310H356ZM352 310H370L398 336C416 352 420 440 424 600L382 610L361 600L338 612L300 602C304 440 306 352 324 336Z'));
      hole(g, () => { g.lineWidth = 2; g.stroke(shape('M361 316V598M340 340C330 400 332 440 330 500M384 340C394 400 392 440 396 500')); for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(370, 390 + i * 46, 3.4, 0, TAU); g.fill(); } });
    });
    for (const x of [150, 232]) { c.strokeStyle = tone(DUSK, 0.9); c.lineWidth = 4; c.beginPath(); c.arc(x, 392, 24, Math.PI, 0); c.stroke(); c.fillStyle = tone(DUSK, 0.9); c.fillRect(x - 3, 356, 6, 14); piece(c, shape(`M${x - 30} 392H${x + 30}L${x + 22} 446H${x - 22}Z`), { ...k, col: '#8e2222', edge: '#d8604a' }, 1); }
    // The leaf turns on its hinges.
    const w = (X1 - X0) * (1 - open * 0.84);
    c.save();
    c.transform(w / 440, (-open * 46) / 440, 0, 1, X0, Y0);
    sheet(c, 'vantail', { paper: GREEN, depth: 0.72, light: [-120, 500], reach: 1000, x: 0, y: 0, w: 440, h: 634, shadow: 0 }, (g) => {
      g.fillRect(0, 0, 440, 634);
      hole(g, () => { g.lineWidth = 3; for (const x of [40, 236]) for (const [y, h] of [[40, 250], [326, 268]]) { g.strokeRect(x, y, 164, h); g.lineWidth = 1.4; g.strokeRect(x + 14, y + 14, 136, h - 28); g.lineWidth = 3; } });
    });
    piece(c, shape('M392 280H422V384H392ZM404.500 358A3 3 0 1 0 410.500 358A3 3 0 1 0 404.500 358ZM405.500 358H409.500L411 370H404Z'), { ...k, col: tone(GREEN, 1), edge: tone(GREEN, 0.4) }, 1);
    c.fillStyle = '#e0a23c';
    c.beginPath();
    c.arc(407, 318, 15, 0, TAU);
    c.fill();
    if (open > 0) fill(c, `rgba(6,10,20,${open * 0.55})`, 0, 0, 440, 634);
    c.restore();
    if (open > 0) { c.fillStyle = tone(GREEN, 0.5); c.beginPath(); c.moveTo(X0 + w, Y0 - open * 46); c.lineTo(X0 + w + 12, Y0 - open * 46 + 8); c.lineTo(X0 + w + 12, Y1 - open * 46 + 6); c.lineTo(X0 + w, Y1 - open * 46); c.fill(); }
    sheet(c, 'loge2', { paper: DUSK, depth: 0.92, light: [470, 860], reach: 900, ...WIDE }, (g) => planks(g, 784, 1000, 800, 160));
    // A label on the frame.
    piece(c, shape('M1078 520H1136V556H1078Z'), { ...k, col: '#d9c49a' }, 1);
    c.fillStyle = '#2a1826';
    c.font = `30px ${FONT}`;
    c.textAlign = 'center';
    c.fillText('N° 7', 1107, 549);
    // The line of light under it; then the street comes in, and lies down on the floor.
    if (open < 0.05) { glow(c, 800, 788, 330, '190,220,246', 0.8, 0.24); fill(c, '#e6f3fc', X0 + 4, 781, 432, 4); }
    else { beam(c, 800, 790, 220 * open, 700, 1010, 400 * open, '190,216,240', 0.55 * open); glow(c, 800, 500, 520, '170,206,240', 0.2 * open); }
    lamp(c, card(AMBER, 1, 0.4, -0.9, 0.6), { x: lady ? 410 : 470, y: 862, s: lady ? 3.9 : 3.7, head: lady ? -0.24 : -0.14, arms: [0.24, -0.24 - span(age, 0, 1.4) * (lady ? 0.4 : 0.8)], key: t * 0.6 });
  });
  press(c, 0.7, 760, 480);
}
