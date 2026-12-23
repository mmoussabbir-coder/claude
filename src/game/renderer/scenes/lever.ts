// The first minute of the game, without a word: a cupboard, a bulb, four faces, a curtain. 21 s.

import { Brush, blend } from '../brush';
import { beam, boards, camera, clamp, dust, fill, glow, H, hash, mat, mix, shades, span, still, strokes, veil, velvet, vignette, W, type C } from '../stagecraft';
import { drawSitter, sitterAt } from '../audience';
import { arm, blink, closeFace, label, LIMP, nova, person } from './actors';

export const LEVER = 21;

function cupboard(g: C): void {
  fill(g, shades(g, 0, 0, 0, H, [[0, '#0e1220'], [1, '#1e1a26']]));
  strokes(g, 0, 0, W, H, '#4a5a80', '#04040a', 260, 51, 1.5, 0.12, 1.8);
  const b = new Brush(g, 'theatre', undefined, 1.8);
  for (let i = 0; i < 9; i++) b.solid(mat('#2a2430'), [i * 190 - 20, -10, i * 190 + 158, -10, i * 190 + 158, 910, i * 190 - 20, 910], { shade: 9, rim: 2 });
  b.solid(mat('#4a3426'), [-10, 96, 1610, 96, 1610, 124, -10, 124], { shade: 6, rim: 3 });
}

/** A row of them, hung by the neck, each with a number. */
function row(c: C, t: number, y: number, s: number, x0: number, step: number, n: number, first: number, skip: number, near: number): void {
  for (let i = 0; i < n; i++) {
    const x = x0 + i * step;
    if (i === skip || x < -200 || x > 1800) continue;
    const a = Math.sin(t * 0.7 + i * 1.9) * 0.03;
    c.save();
    c.translate(x, 110);
    c.rotate(a);
    c.translate(-x, -110);
    c.strokeStyle = 'rgba(200,190,170,0.5)';
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(x, 110);
    c.lineTo(x, y - 64 * s);
    c.stroke();
    nova(c, x, y, s, t + i, { limp: true, bulb: 0, light: 0, pose: { ...LIMP, head: 0.5 + hash(i) * 0.2, ab: [0.1 + hash(i + 2) * 0.2, 0.1], lb: [0.1, 0.1 + hash(i) * 0.2] } });
    label(c, x + 21 * s, y - 14 * s, s * 0.42, String(first + i), a * 3);
    c.restore();
  }
  if (near < 1) fill(c, `rgba(10,10,22,${(1 - near) * 0.62})`);
}

export function lever(c: C, t: number, age: number): void {
  if (age < 6) store(c, t, age);
  else if (age < 11.6) faces(c, t, age - 6);
  else if (age < 15.6) feet(c, t, age - 11.6);
  else curtain(c, t, age - 15.6);
}

/** A hand feels its way along the row, and screws in a bulb. */
function store(c: C, t: number, u: number): void {
  const on = u < 4.1 ? 0 : u < 4.24 ? 0.7 : u < 4.5 ? 0.06 : u < 4.6 ? 0.9 : u < 4.86 ? 0.2 : 1;
  const push = span(u, 0, 5.6);
  camera(c, mix(700, 820, push), mix(430, 500, push), mix(1.04, 1.5, push), () => {
    still(c, 'cupboard', cupboard, -100, 0, 1800, H);
    row(c, t, 560, 2.5, -60 - push * 20, 176, 11, 9, -1, 0.3);
    if (on) glow(c, 820, 470, 640, '255,200,110', 0.6 * on);
    row(c, t + 4, 740, 4.1, 20 - push * 60 + 60 * push, 272, 7, 26, 3, on ? 1 : 0.62);
    // Number 29.
    const x = 836;
    c.strokeStyle = 'rgba(200,190,170,0.6)';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(x, 110);
    c.lineTo(x, 470);
    c.stroke();
    const wake = span(u, 4.9, 5.6);
    nova(c, x, 744, 4.4, t, { limp: true, bulb: on, light: on * 1.1, pose: { ...LIMP, head: 0.55 - wake * 0.75 } });
    label(c, x + 92, 684, 1.9, '29', Math.sin(t * 1.3) * 0.06);
    // The hand arrives, turns the bulb twice, leaves.
    const i = span(u, 1.5, 2.6);
    const o = span(u, 4.3, 5.2);
    const twist = u > 2.7 && u < 4 ? Math.sin((u - 2.7) * 9.6) * 0.24 : 0;
    if (i > 0 && o < 1) arm(c, x + 74 + (1 - i) * 760 + o * 760, 662 + (1 - i) * 160 + o * 120, Math.PI + 0.2 + twist, 3.6, '#c4677c', '#e9bf98', 'pinch', { cuff: '#8e2f4c', length: 300, flip: -1, bend: -20 });
  });
  dust(c, t, 50, 300, 100, 1000, 700, on ? 0.7 : 0.15);
  vignette(c, on > 0.5 ? 0.66 : 0.86, 820, 480);
  veil(c, 1 - span(u, 0, 0.9));
  veil(c, span(u, 5.75, 6));
}

/** What she sees first: four people who hope. */
function faces(c: C, t: number, u: number): void {
  // Her light comes and goes before it holds.
  const lit = u < 0.3 ? u / 0.3 : u < 0.42 ? 0.3 : 1;
  still(c, 'above', (g) => {
    fill(g, shades(g, 0, 0, 0, H, [[0, '#1a1c30'], [1, '#33262c']]));
    const b = new Brush(g, 'theatre', undefined, 1.8);
    for (let i = 0; i < 7; i++) b.limb(mat('#3c2c2a'), [i * 270 - 60, -40, 34, i * 210 + 150, 940, 34], { shade: 9, rim: 3 });
    for (let i = 0; i < 8; i++) b.stroke([i * 214 + 60, -20, i * 200 + 90, 400, i * 220 + 40, 920], 5, '#8a7a5c', 0.9);
    strokes(g, 0, 0, W, H, '#8a7a6a', '#08060c', 200, 61, 1.2, 0.1, 2);
  });
  glow(c, 800, 470, 760, '255,206,130', 0.8 * lit);
  const come = (at: number): number => 1 - Math.pow(1 - clamp((u - at) / 0.75), 3);
  const nod = (k: number): number => Math.sin(t * 1.3 + k) * 6;
  const at = (who: 'anselme' | 'pelagie' | 'miette' | 'falot', k: number, x: number, y: number, dx: number, dy: number, s: number, turn: number, flip: number, o: Parameters<typeof closeFace>[6]): void => {
    const q = come(k);
    if (q <= 0) return;
    closeFace(c, who, x + dx * (1 - q), y + dy * (1 - q) + nod(k), s, turn + Math.sin(t * 0.8 + k) * 0.02, { shut: blink(t, k), ...o }, flip);
  };
  at('falot', 1.3, 1180, 214, 520, -300, 3.7, 0.2, -1, { t, mood: u > 3.4 ? 'joy' : 'worry', gaze: [0.6, 0.7] });
  at('anselme', 0.35, 300, 250, -520, -300, 4, -0.16, 1, { t, mood: u > 3.9 ? 'plain' : 'worry', gaze: [0.7, 0.8], talk: u > 4 && u < 4.8 ? 0.4 + 0.4 * Math.sin(t * 17) : 0 });
  at('miette', 2, 440, 800, -200, 520, 3.7, 0.12, 1, { t, mood: u > 3.2 ? 'joy' : 'worry', gaze: [0.2, -0.8], talk: 0 });
  at('pelagie', 0.8, 1270, 838, 520, 260, 3.6, -0.14, -1, { t, mood: 'plain', gaze: [0.7, -0.3] });
  // They are lit by her, from below.
  glow(c, 800, 500, 1000, '255,214,140', 0.42 * lit);
  glow(c, 800, 470, 420, '255,226,160', 0.36 * lit);
  dust(c, t, 60, 300, 100, 1000, 700, 0.8, '255,240,200');
  // The edge of her own shade, up there.
  c.save();
  const b = new Brush(c, 'theatre', undefined, 2.4);
  b.blob(mat('#c98a1c'), [-60, -80, -60, -80, 1660, -80, 1660, -80, 1660, 40, 1660, 40, 1300, 16 + Math.sin(t) * 3, 800, 6, 300, 16 + Math.sin(t) * 3, -60, 40, -60, 40], { shade: 10, rim: 0 });
  c.restore();
  vignette(c, 0.5, 800, 480);
  veil(c, 1 - lit * 0.98);
  veil(c, span(u, 5.3, 5.6));
}

/** The strings go tight. She is on her feet; a last pin. */
function feet(c: C, t: number, u: number): void {
  const up = clamp((u - 0.7) / 0.7);
  const e = 1 - Math.pow(1 - up, 3) * Math.cos(up * 6);
  still(c, 'wings', (g) => {
    fill(g, shades(g, 0, 0, W, 0, [[0, '#191626'], [0.6, '#33262e'], [1, '#6a4428']]));
    const b = new Brush(g, 'theatre', undefined, 1.8);
    for (let i = 0; i < 4; i++) { const x = 60 + i * 250; b.solid(mat(blend('#4a3828', '#1c1a2a', 0.5 - i * 0.12)), [x, 90 + i * 14, x + 210, 100 + i * 14, x + 210, 730, x, 742], { shade: 12, rim: 3 }); b.stroke([x + 8, 724, x + 200, 112 + i * 14], 12, '#6a4c34', 1); b.stroke([x + 4, 420, x + 206, 416], 12, '#6a4c34', 1); }
    for (let i = 0; i < 12; i++) b.stroke([90 + i * 90, -20, 96 + i * 90, 300, 84 + i * 92, 620], 4, '#a08c64', 0.9);
    boards(g, 720, H, '#6e4630', 1200, 420, 16, 21);
    velvet(g, 1310, 1680, -20, 840, 5, '#8e2430', { light: 0.5, fringe: true });
  });
  glow(c, 1500, 560, 760, '255,190,96', 0.5);
  camera(c, 800, 450, 1 + u * 0.02, () => {
    person(c, 'anselme', 1150, 850, 3.4, t, -1, { mood: 'plain', gaze: [0.9, 0.5], talk: u > 2 && u < 2.8 });
    person(c, 'miette', 300, 880, 3, t, 1, { mood: 'joy' });
    const y = 850 + (1 - e) * 40;
    nova(c, 760, y, 4.6, t, { strings: 560 * clamp(u * 2.4), limp: e < 0.5, bulb: 1, pose: { lean: (1 - e) * 0.5, head: 0.55 - e * 0.7, af: [-0.14 - (1 - Math.min(1, e)) * 0.5, -0.3], ab: [0.2 + (1 - Math.min(1, e)) * 0.5, -0.2], bob: Math.sin(t * 2) * 0.6 } });
    person(c, 'pelagie', 560, 862, 3.5, t, 1, { gaze: [0.9, 0.2], mood: u > 2.4 ? 'joy' : 'plain' });
  });
  dust(c, t, 40, 400, 100, 1100, 700, 0.6);
  vignette(c, 0.66);
  veil(c, 1 - span(u, 0, 0.25));
  veil(c, span(u, 3.75, 4));
}

/** Behind the curtain. Then it is no longer there. */
function curtain(c: C, t: number, u: number): void {
  const open = clamp((u - 2) / 1.7);
  const o = open * open * (3 - 2 * open);
  camera(c, 800, 460, 1 + span(u, 0, 5.4) * 0.1, () => {
    fill(c, shades(c, 0, 0, 0, 700, [[0, '#170b14'], [1, '#6a3420']]), -200, -100, 2000, 1100);
    if (o > 0) {
      // Out there: gold, dust, and a great many people.
      glow(c, 800, 420, 900, '255,196,110', 0.8 * o);
      still(c, 'house', (g) => {
        g.clearRect(-200, -100, 2000, 900);
        const b = new Brush(g, 'theatre', undefined, 1.6);
        const tier = (y: number, s: number, dark: number, r: number, front: boolean): void => {
          const dip = (x: number): number => Math.cos(((x - 800) / 1000) * 1.4) * 40 * s - 30;
          for (let i = 0; i < 44; i++) {
            const x = 800 + (i - 21.5) * 72 * s;
            if (x > -180 && x < 1780 && hash(r * 60 + i) > 0.05) drawSitter(g, sitterAt(r, i), x, y + dip(x), s * 1.05, { px: 1, dark, night: '#5a221c', flip: hash(r * 30 + i) < 0.5 });
          }
          if (!front) return;
          const p: number[] = [];
          for (let i = 0; i <= 10; i++) p.push(-200 + i * 200, y + dip(-200 + i * 200) - 4 * s);
          const low: number[] = [];
          for (let i = 10; i >= 0; i--) low.push(-200 + i * 200, y + dip(-200 + i * 200) + 46 * s);
          b.blob(mat(blend('#8e2e30', '#5a221c', dark)), [...p, ...low], { shade: 8, rim: 3 });
          b.stroke(p.map((v, i) => (i % 2 ? v + 7 : v)), 6 * s, blend('#e8b45c', '#7a3a20', dark), 1);
          for (let i = 0; i < 12; i++) { const x = -120 + i * 168; b.dot('#ffe6ac', x, y + dip(x) + 22 * s, 6 * s); glow(g, x, y + dip(x) + 22 * s, 46 * s, '255,214,130', 0.7); }
        };
        tier(196, 0.62, 0.66, 0, true);
        tier(346, 0.82, 0.55, 1, true);
        tier(520, 1, 0.45, 2, false);
        tier(600, 1.24, 0.5, 3, false);
        tier(694, 1.55, 0.6, 4, false);
      }, -200, -100, 2000, 900);
      glow(c, 800, 420, 900, '255,206,130', 0.42 * o);
      for (let i = 0; i < 3; i++) beam(c, 240 + i * 560, -60, 24, 800, 800, 260, '255,226,160', 0.3 * o);
    }
    still(c, 'plateau', (g) => { g.clearRect(-200, 690, 2000, 320); boards(g, 700, 1000, '#7c4e30', 800, 420, 18, 33); }, -200, 690, 2000, 320);
    glow(c, 800, 716, 760, '255,206,120', 0.36 + o * 0.5, 0.35);
    const sway = (q: number): number => Math.sin(t * 1.1 + q * 7) * 8 + Math.sin(open * 9 + q * 5) * 30 * (open > 0 && open < 1 ? 1 : 0);
    const shift = o * 860;
    velvet(c, -120 - shift * 0.5, 806 - shift, -60, 716, 13, '#8e2430', { sway, light: 0.1 + o * 0.4 });
    velvet(c, 794 + shift, 1720 + shift * 0.5, -60, 716, 13, '#8e2430', { sway, light: 0.1 + o * 0.4 });
    if (o < 0.05) { fill(c, 'rgba(255,226,160,0.95)', -200, 717, 2000, 4); glow(c, 800, 720, 900, '255,206,120', 0.6, 0.08); }
    // Her shadow comes back towards us.
    c.save();
    c.globalAlpha = 0.2 + o * 0.45;
    c.translate(800, 806);
    c.transform(1, 0, 0, 0.5 + o * 0.5, 0, 0);
    c.fillStyle = '#12070c';
    c.beginPath();
    c.moveTo(-16, 0); c.lineTo(16, 0); c.lineTo(34, 120); c.lineTo(92, 130); c.quadraticCurveTo(70, 230, 0, 240); c.quadraticCurveTo(-70, 230, -92, 130); c.lineTo(-34, 120);
    c.fill();
    c.restore();
    const bow = span(u, 1.1, 1.7) * (1 - span(u, 3.5, 4.1));
    nova(c, 800, 812, 3.3, t, { strings: 900, light: 0.8, pose: { head: -0.05 + bow * 0.1 - o * 0.18, lean: 0, ab: [0.2 + o * 0.5, -0.2], af: [-0.2 - o * 0.5, -0.2] } });
    person(c, 'anselme', 250 - o * 60, 850, 2.6, t, 1, { gaze: [1, 0], talk: u > 1.5 && u < 1.95, mood: u > 1.4 ? 'plain' : 'worry' });
  });
  dust(c, t, 90, 200, 60, 1200, 700, 0.2 + o * 0.8, '255,236,190');
  vignette(c, 0.72 - o * 0.3);
  veil(c, 1 - span(u, 0, 0.4));
  // The light takes everything; then it is dark, and somebody knocks.
  veil(c, span(u, 3.7, 4.7), '255,240,206');
  veil(c, span(u, 4.7, 5.3), '6,4,8');
}
