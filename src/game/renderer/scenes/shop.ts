// Pélagie's workshop: thirty times the same dress, and the lamp that lights her work.

import { dust, glow, TAU, type C } from '../stagecraft';
import { card, GREEN, hole, lamp, lit, piece, press, shape, sheet, tone } from './cut';
import { figure } from './figures';
import { plane, planks, WIDE, type Cam } from './house';
import { tag } from './lever';

const DRESS = 'M-5 -6C-5 -16 8 -16 6 -6L30 10L24 34L18 30C18 52 14 66 13 78C30 124 46 170 58 226C44 234 34 224 22 232C8 238 -6 226 -20 233C-34 238 -46 226 -58 228C-46 170 -30 124 -13 78C-14 66 -18 52 -18 30L-24 34L-30 10ZM-15 76L-14 81H14L15 76ZM-24 206A3 3 0 1 0 -18 206A3 3 0 1 0 -24 206ZM-6 206A3 3 0 1 0 0 206A3 3 0 1 0 -6 206ZM12 206A3 3 0 1 0 18 206A3 3 0 1 0 12 206ZM30 204A3 3 0 1 0 36 204A3 3 0 1 0 30 204ZM-42 204A3 3 0 1 0 -36 204A3 3 0 1 0 -42 204ZM-8 22L0 12L8 22L0 58Z';

export function workshop(c: C, t: number, age: number): void {
  const cam: Cam = { x: 760 + Math.min(age, 14) * 5, y: 470, z: 1.03 + Math.min(age, 14) * 0.004 };
  lit(c, GREEN, 690, 470, 1050, 0.8);
  plane(c, cam, 0.35, () => sheet(c, 'shop0', { paper: GREEN, depth: 0.42, light: [690, 470], ...WIDE }, (g) => {
    // A wall with a window on the yard; patterns pinned up.
    g.fillRect(-200, -100, 2000, 1100);
    hole(g, () => {
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) g.fillRect(96 + i * 82, 300 + j * 116, 70, 104);
      g.lineWidth = 2;
      for (let i = 0; i < 34; i++) { g.globalAlpha = 0.35; g.fillRect(-190 + i * 60, 620, 2, 200); }
      g.globalAlpha = 1;
      for (const [x, y, a] of [[1180, 420, 0.05], [1360, 390, -0.04], [470, 420, -0.05]] as const) {
        g.save(); g.translate(x, y); g.rotate(a); g.strokeRect(-60, -80, 120, 160);
        g.beginPath(); g.moveTo(-20, -60); g.quadraticCurveTo(-34, 0, -40, 60); g.moveTo(20, -60); g.quadraticCurveTo(34, 0, 40, 60); g.moveTo(-20, -60); g.quadraticCurveTo(0, -46, 20, -60); g.stroke();
        g.restore();
      }
    });
  }));
  // Night in the yard, and the moon.
  plane(c, cam, 0.35, () => { c.fillStyle = '#fff4cc'; c.beginPath(); c.arc(300, 346, 17, 0, TAU); c.fill(); });
  // Two rails of dresses.
  for (const [depth, q, y, s, n, first] of [[0.6, 0.55, 90, 1.02, 16, 3], [0.76, 0.8, 70, 1.36, 12, 17]] as const) plane(c, cam, q, () => {
    c.fillStyle = tone(GREEN, depth + 0.1);
    c.fillRect(-200, y - 16, 2000, 7);
    for (let i = 0; i < n; i++) {
      const x = -150 + (i + 0.5) * (1900 / n);
      const k = card(GREEN, depth - 0.05 * Math.max(0, 1 - Math.abs(x - 690) / 500), 0, 0.9, 0.3);
      c.save();
      c.translate(x, y);
      c.rotate(Math.sin(t * 0.8 + i * 1.3 + depth * 9) * 0.024);
      c.save();
      c.scale(s, s);
      piece(c, shape(DRESS), k, s);
      c.restore();
      tag(c, k, 0, 58 * s, s * 0.8, String(first + i), 0, 0.42);
      c.restore();
    }
  });
  // The lamp over the table.
  plane(c, cam, 0.95, () => {
    glow(c, 690, 560, 640, '255,214,130', 0.62);
    sheet(c, 'shop3', { paper: GREEN, depth: 0.9, light: [690, 640], ...WIDE }, (g) => planks(g, 786, 1000, 800, 200));
  });
  plane(c, cam, 1, () => {
    const k = card(GREEN, 1, 0, -0.8, 0.62);
    figure(c, 'pelagie', 1020, 872, 1.78, { ...k, dx: 0.8 }, { facing: -1, t, talk: true, nod: 0.12, near: [92, -176 + Math.sin(t * 2.6) * 9], far: [84, -150] });
    sheet(c, 'shop4', { paper: GREEN, depth: 0.99, light: [690, 560], x: 160, y: 440, w: 1300, h: 460 }, (g) => {
      g.fillRect(220, 652, 760, 22);
      for (const x of [262, 900]) { g.beginPath(); g.moveTo(x, 672); g.lineTo(x + 36, 672); g.lineTo(x + 24, 880); g.lineTo(x + 8, 880); g.fill(); }
      g.fillRect(270, 800, 650, 9);
      // The machine: older than she is.
      g.fill(shape('M280 652V640H520V652ZM300 640C300 606 304 578 326 560C346 546 440 552 486 548C502 550 508 562 506 576L508 622H498L494 590C470 584 400 588 372 594C360 606 362 626 366 640ZM500 622H505V646H500Z'), 'evenodd');
      g.beginPath(); g.arc(306, 590, 33, 0, TAU); g.fill();
      hole(g, () => { for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(306 + Math.cos(i * 1.257) * 17, 590 + Math.sin(i * 1.257) * 17, 7.5, 0, TAU); g.fill(); } g.lineWidth = 2; g.beginPath(); g.moveTo(346, 570); g.bezierCurveTo(380, 560, 430, 574, 480, 562); g.stroke(); for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(380 + i * 26, 574, 2.4, 0, TAU); g.fill(); } });
      // Reels
      for (let i = 0; i < 5; i++) { const x = 800 + i * 32; g.fillRect(x, 646, 24, 6); g.fillRect(x + 4, 622 - (i % 2) * 6, 16, 26 + (i % 2) * 6); g.fillRect(x, 617 - (i % 2) * 6, 24, 6); }
    });
    // Yellow cloth, running under the needle and down to the floor.
    c.fillStyle = '#e9a53a';
    c.fill(shape('M448 648C500 640 540 646 572 654C606 664 590 720 612 770C620 800 606 830 618 862L560 868C566 820 552 780 548 740C544 700 536 676 500 670L448 660Z'));
    c.strokeStyle = '#a8641e';
    c.lineWidth = 2.4;
    for (const d of ['M520 660C556 672 566 730 572 780L578 860', 'M546 658C580 672 582 730 592 780L598 858']) c.stroke(shape(d));
    lamp(c, k, { x: 700, y: 720, s: 3.3, head: 0.06 + Math.sin(t * 0.9) * 0.06, legs: [-1.45, -1.62], arms: [0.5, -0.5], key: t * 0.5 });
  });
  dust(c, t, 46, 260, 160, 1000, 500, 0.7);
  press(c, 0.68, 760, 500);
}
