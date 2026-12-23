// The end, and what comes after it.

import { drawSitter, sitterAt } from '../audience';
import { Brush, blend } from '../brush';
import { beam, boards, bricks, camera, clamp, dust, fill, FONT, glow, H, hash, mat, mix, poly, rain, shades, span, still, strokes, TAU, veil, velvet, vignette, W, type C } from '../stagecraft';
import { arm, nova, person, type Folk } from './actors';

const HEMP = '#c08a4c';
function hawser(c: C, p: readonly number[], w: number, run = 0): void {
  const b = new Brush(c, 'theatre', undefined, 1.8);
  const limb: number[] = [];
  for (let i = 0; i < p.length; i += 2) limb.push(p[i], p[i + 1], w);
  b.limb(mat(HEMP), limb, { shade: w * 0.24, rim: w * 0.1 });
  for (let i = 0; i + 3 < p.length; i += 2) {
    const [x0, y0, x1, y1] = [p[i], p[i + 1], p[i + 2], p[i + 3]];
    const d = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.floor(d / (w * 0.9));
    const [ux, uy] = [(x1 - x0) / d, (y1 - y0) / d];
    for (let k = 0; k < n; k++) {
      const u = ((k + run) % n) / n;
      const x = mix(x0, x1, u);
      const y = mix(y0, y1, u);
      b.stroke([x - uy * -w * 0.42 - ux * w * 0.3, y + ux * -w * 0.42 - uy * w * 0.3, x, y, x + uy * -w * 0.42 + ux * w * 0.3, y - ux * -w * 0.42 + uy * w * 0.3], w * 0.12, 'rgba(84,44,18,0.7)', 0.3);
    }
  }
}

/** Hands on the rope, one pair after the other; then all of them. 11 s. */
export function everybody(c: C, t: number, age: number): void {
  if (age < 4.4) return grips(c, t, age);
  const u = age - 4.4;
  const pull = Math.sin(t * 2.4);
  camera(c, mix(1040, 800, span(u, 0, 2.6)), mix(610, 450, span(u, 0, 2.6)), mix(1.6, 1, span(u, 0, 2.6)), () => {
    still(c, 'hall', hall);
    const x = 250 + Math.min(720, u * 40);
    beam(c, 1500, -40, 20, x, 240, 150, '255,232,180', 0.5);
    // Up to the pulley, and across the house.
    hawser(c, [-40, 232, 500, 262 + pull * 3, 1000, 250 + pull * 3, 1490, 176], 11, 0);
    hawser(c, [1520, 190, 1506, 600, 1440, 720 + pull * 3, 1240, 748 + pull * 3, -40, 772], 15, 0);
    const b = new Brush(c, 'theatre', undefined, 1.8);
    b.limb(mat('#2a1e20'), [1494, -30, 18, 1494, 190, 18], { shade: 5, rim: 2 });
    b.egg(mat('#c9913c'), 1494, 196, 42, 42, 0, { shade: 10, rim: 5 });
    b.egg(mat('#5a3614'), 1494, 196, 27, 27, 0, { shade: 4 });
    b.egg(mat('#e8bc66'), 1494, 196, 9, 9, 0, { shade: 2 });
    nova(c, x, 266 + pull * 2 - Math.abs(x - 720) * 0.02, 2.4, t, { light: 1.1, pose: { lean: Math.sin(t * 1.7) * 0.06, af: [-1.5 + Math.sin(t * 2.1) * 0.2, -0.1], ab: [1.5 + Math.sin(t * 2.1) * 0.2, 0.1], head: 0.05, lb: [0.15 + Math.sin(t * 3) * 0.25, 0.1], lf: [-0.15 - Math.sin(t * 3) * 0.25, 0.1] } });
    // Rows of them get up, each with her small light, all pulling the same way.
    for (let r = 2; r >= 0; r--) for (let i = 0; i < 13; i++) {
      const k = span(u, 1.2 + i * 0.12 + (2 - r) * 0.5, 1.9 + i * 0.12 + (2 - r) * 0.5);
      if (k <= 0) continue;
      const s = 2.7 - r * 0.42;
      const heave = pull * 5 * s * 0.5;
      nova(c, 1020 - i * 92 - r * 40 - heave, 872 - r * 44 + (1 - k) * 70, s, t + i, { bulb: 0.9 * k, light: 0.24 * k, facing: 1, pose: { lean: (-0.34 - pull * 0.06) * k, af: [-1.75, -0.2], ab: [-1.4, -0.35], head: 0.1 + (1 - k) * 0.5, lb: [-0.5, 0.3], lf: [-0.8, 0.2] } });
    }
    (['miette', 'pelagie', 'falot', 'anselme'] as const).forEach((who, i) => person(c, who, 1530 - i * 140 - pull * 5, 892 - (i % 2) * 12, 2.7, t, 1, { talk: i === Math.floor(t * 1.6) % 4, mood: i === 3 ? 'anger' : 'worry', gaze: [0.3, -0.7] }));
  });
  dust(c, t, 70, 200, 60, 1200, 640, 0.8);
  vignette(c, 0.62);
  veil(c, 1 - span(u, 0, 0.2));
}
function hall(g: C): void {
  fill(g, shades(g, 0, 0, 0, H, [[0, '#2a1020'], [0.45, '#7a3224'], [1, '#2a1014']]));
  strokes(g, 0, 0, W, H, '#ffb060', '#14060e', 400, 71, 0.2, 0.12, 2);
  const r = g.createRadialGradient(760, 420, 60, 760, 420, 900);
  r.addColorStop(0, 'rgba(255,206,120,0.75)');
  r.addColorStop(1, 'rgba(255,170,80,0)');
  fill(g, r);
  for (let k = 0; k < 2; k++) {
    const y = 330 + k * 130;
    for (let i = 0; i < 30; i++) if (hash(k * 40 + i) > 0.08) drawSitter(g, sitterAt(k, i), i * 56 - 10, y + Math.sin((i / 30) * Math.PI) * 26, 0.86 + k * 0.16, { px: 0.5, dark: 0.52, night: '#4a1a18', board: true });
    const b = new Brush(g, 'theatre', undefined, 1.6);
    b.blob(mat('#7c2630'), [-20, y + 14, 800, y + 46, 1620, y + 14, 1620, y + 74, 800, y + 106, -20, y + 74], { shade: 12, rim: 4 });
    b.stroke([-20, y + 22, 800, y + 54, 1620, y + 22], 8, '#d9a24c', 1);
    b.stroke([-20, y + 66, 800, y + 98, 1620, y + 66], 6, '#d9a24c', 1);
  }
  boards(g, 640, H, '#8a5230', 800, 420, 17, 9);
}

/** Four pairs of hands, very close. The last ones have done this before. */
function grips(c: C, t: number, u: number): void {
  const k = Math.min(3, Math.floor(u / 1.1));
  const v = u - k * 1.1;
  const [sleeve, cuff, skin, back, dir] = ([
    ['#3a4668', '#d9a441', '#e8dcc0', '#7a3020', 1],
    ['#c4677c', '#8e2f4c', '#e9bf98', '#3c3a4a', -1],
    ['#6b5a9c', '#f4ecd8', '#e9bf98', '#4a3a22', 1],
    ['#2c3044', '#f4ecd8', '#e9bf98', '#6a2a20', -1],
  ] as const)[k];
  fill(c, shades(c, 0, 0, W, H, [[0, blend(back, '#0a0610', 0.6)], [0.5, blend(back, '#e8a050', 0.2)], [1, blend(back, '#0a0610', 0.7)]]));
  for (let i = 0; i < 26; i++) poly(c, `rgba(255,214,140,${0.05 + hash(i) * 0.06})`, [800, 450, 800 + Math.cos(i * 0.242 + t * 0.1) * 1400, 450 + Math.sin(i * 0.242 + t * 0.1) * 1400, 800 + Math.cos(i * 0.242 + 0.1 + t * 0.1) * 1400, 450 + Math.sin(i * 0.242 + 0.1 + t * 0.1) * 1400]);
  const hit = 1 - Math.pow(1 - clamp(v / 0.22), 3);
  const jolt = Math.exp(-Math.max(0, v - 0.2) * 9) * Math.sin(v * 60) * 12;
  c.save();
  c.translate(800, 450 + jolt);
  c.rotate([0.1, 0.24, -0.16, -0.34][k]);
  c.scale(dir, 1);
  hawser(c, [-1000, 40, -300, 10, 300, -4, 1000, -40], 58, v * 0.3);
  arm(c, -150 + (1 - hit) * -900, 26 + (1 - hit) * 300, -0.5, 7.4, sleeve, skin, 'grip', { cuff, length: 300, bend: 16 });
  arm(c, 190 + (1 - clamp(v / 0.34)) * -1200, 14 + (1 - hit) * 300, -0.36, 7.4, sleeve, skin, 'grip', { cuff, length: 300, bend: 26 });
  c.restore();
  if (v > 0.2 && v < 0.6) for (let i = 0; i < 12; i++) { const a = hash(i + k * 20) * TAU; const d = (v - 0.2) * 900 * (0.4 + hash(i)); c.fillStyle = `rgba(240,214,160,${(0.6 - v) * 1.6})`; c.beginPath(); c.arc(800 + Math.cos(a) * d, 450 + Math.sin(a) * d * 0.6, 5 + hash(i + 4) * 8, 0, TAU); c.fill(); }
  vignette(c, 0.7);
}

/* ---------------------------------------------------------------- daylight */

function square(g: C): void {
  fill(g, shades(g, 0, 0, 0, 760, [[0, '#6fb0d6'], [0.6, '#c6dfe2'], [1, '#ffe6b0']]));
  strokes(g, 0, 0, W, 620, '#ffffff', '#5a98c0', 240, 81, -0.12, 0.2, 2.6);
  const b = new Brush(g, 'theatre', undefined, 1.7);
  for (const [x, y, s] of [[260, 130, 1], [1240, 96, 1.2], [980, 210, 0.6]] as const) { g.save(); g.globalAlpha = 0.9; g.translate(x, y); g.scale(s, s); b.blob(mat('#fff6e2'), [-120, 20, -90, -12, -50, -14, -20, -42, 30, -34, 50, -10, 100, -6, 124, 20, 40, 28, -60, 28], { shade: 12, rim: 0, line: 0 }); g.restore(); }
  // The town as it is now: glass, and the harbour cranes.
  for (let i = 0; i < 17; i++) { const h = 180 + hash(i) * 220; const x = i * 100 - 20; b.solid(mat(blend('#7fa8ba', '#a8c4c4', hash(i + 2))), [x, 760, x, 700 - h, x + 96, 700 - h, x + 96, 760], { shade: 14, rim: 4, line: 0.7 }); for (let r = 0; r < h / 34; r++) for (let k = 0; k < 4; k++) fill(g, hash(i * 9 + r * 5 + k) > 0.6 ? 'rgba(255,244,206,0.75)' : 'rgba(60,96,120,0.35)', x + 11 + k * 20, 714 - h + r * 34, 13, 20); }
  for (const x of [150, 1420]) { b.limb(mat('#c4562e'), [x, 700, 15, x, 130, 13], { shade: 4 }); b.limb(mat('#c4562e'), [x - 110, 178, 11, x + 250, 128, 9], { shade: 3 }); b.stroke([x, 126, x - 100, 176], 4, '#4a2a22', 1); b.stroke([x, 126, x + 190, 136], 4, '#4a2a22', 1); b.stroke([x + 200, 138, x + 200, 330], 3, '#4a2a22', 1); }
  // The front: shuttered for forty years, with grass on the roof.
  b.solid(mat('#dcb988'), [420, 250, 1180, 250, 1180, 760, 420, 760], { shade: 22, rim: 5 });
  for (let i = 0; i < 26; i++) b.mark(hash(i) > 0.5 ? '#c9a070' : '#ecd0a2', [440 + hash(i) * 700, 400 + hash(i + 3) * 340, 480 + hash(i) * 700, 394 + hash(i + 3) * 340, 490 + hash(i) * 700, 420 + hash(i + 3) * 340, 450 + hash(i) * 700, 430 + hash(i + 3) * 340], 0.5);
  b.solid(mat('#c49c6c'), [380, 252, 800, 112, 1220, 252, 1220, 274, 380, 274], { shade: 12, rim: 4 });
  b.solid(mat('#e2c290'), [470, 244, 800, 138, 1130, 244], { shade: 8 });
  // A mask that laughs, and has lost an ear.
  b.egg(mat('#f0dcb4'), 800, 202, 30, 35, 0, { shade: 7, rim: 3 });
  b.stroke([786, 194, 790, 190, 795, 195], 4, '#5a3a24'); b.stroke([806, 195, 811, 190, 816, 194], 4, '#5a3a24');
  b.blob(mat('#5a3a24'), [784, 208, 800, 213, 816, 208, 808, 224, 792, 224], { shade: 0 });
  for (const x of [440, 580, 720, 860, 1000, 1140]) { b.solid(mat('#ecd0a0'), [x - 16, 408, x + 16, 408, x + 14, 752, x - 14, 752], { shade: 9, rim: 4 }); b.solid(mat('#f4dcb0'), [x - 23, 396, x + 23, 396, x + 18, 414, x - 18, 414], { shade: 3, rim: 2 }); b.solid(mat('#c49c6c'), [x - 22, 746, x + 22, 746, x + 24, 764, x - 24, 764], { shade: 3 }); }
  b.solid(mat('#7c2f22'), [506, 292, 1094, 292, 1094, 382, 506, 382], { shade: 6, rim: 3 });
  g.fillStyle = '#f7e6be';
  g.font = `82px ${FONT}`;
  g.textAlign = 'center';
  g.fillText('LE CONTREPOIDS', 800, 368);
  for (let i = 0; i < 5; i++) if (i !== 2) { const x = 510 + i * 140; b.blob(mat('#8a6040'), [x - 44, 760, x - 44, 760, x - 44, 512, x - 30, 474, x, 458, x + 30, 474, x + 44, 512, x + 44, 760, x + 44, 760], { shade: 9 }); for (let k = 0; k < 6; k++) b.stroke([x - 42, 520 + k * 40, x + 42, 516 + k * 40 + (k % 2) * 6], 13, k % 2 ? '#a87c54' : '#b88a5e', 1); }
  for (const [x, y, a] of [[520, 610, 0.06], [640, 560, -0.05], [936, 590, 0.04]] as const) { g.save(); g.translate(x, y); g.rotate(a); b.solid(mat('#f0dfb8'), [-30, -40, 30, -40, 30, 44, -30, 44], { shade: 4 }); g.fillStyle = '#a83020'; g.font = `24px ${FONT}`; g.fillText('DERNIÈRE', 0, -12); g.fillText('DEMAIN', 0, 16); g.restore(); }
  fill(g, shades(g, 0, 756, 0, H, [[0, '#d9c094'], [1, '#a88e6c']]), 0, 756, W, 150);
  for (let r = 0; r < 5; r++) for (let i = -1; i < 24 - r * 2; i++) { const w = 74 + r * 14; const y = 760 + r * 24 + r * r * 3; b.solid(mat(blend('#cdb488', hash(r * 40 + i) > 0.5 ? '#e6d0a4' : '#a88e6c', 0.5)), [i * w + (r % 2) * 30 + 2, y, i * w + (r % 2) * 30 + w - 2, y, i * w + (r % 2) * 30 + w - 2, y + 22 + r * 5, i * w + (r % 2) * 30 + 2, y + 22 + r * 5], { shade: 2, line: 0.5 }); }
}

/** The lamp goes out. Under the door, a line; then all of it. They come out one by one. 13 s. */
export function daylight(c: C, t: number, age: number): void {
  if (age < 4.6) {
    const u = age;
    const dying = u < 1.1 ? 1 : u < 1.2 ? 0.4 : u < 1.5 ? 0.85 : u < 1.62 ? 0.2 : 1 - span(u, 1.62, 2.5);
    const open = span(u, 3, 4.6);
    still(c, 'last', (g) => {
      bricks(g, 0, 0, W, 720, '#4a3236', 6, 1.1);
      fill(g, 'rgba(8,6,14,0.62)');
      boards(g, 720, H, '#5c3a28', 800, 480, 15, 12);
    });
    glow(c, 470, 560, 620, '255,206,120', 0.6 * dying);
    const [x, w] = [860, 430];
    fill(c, '#0a0810', x, 200, w, 566);
    fill(c, shades(c, 0, 200, 0, 766, [[0, '#fff6d8'], [1, '#ffe2a0']]), x + w * (1 - open), 200, w * open, 566);
    c.save();
    c.transform(1 - open * 0.86, 0, 0, 1, x, 200);
    still(c, 'leafEnd', (g) => { const b = new Brush(g, 'theatre', undefined, 1.8); b.solid(mat('#2f6b50'), [0, 0, 430, 0, 430, 566, 0, 566], { shade: 14, rim: 4 }); for (const y of [40, 296]) b.solid(mat('#347657'), [46, y, 384, y, 384, y + 216, 46, y + 216], { shade: 10, rim: 4 }); b.egg(mat('#e8b85a'), 396, 290, 15, 15, 0, { shade: 5, rim: 3 }); }, 0, 0, 430, 566);
    fill(c, `rgba(6,8,12,${0.55 - dying * 0.3})`, 0, 0, 430, 566);
    c.restore();
    still(c, 'frameEnd', (g) => { const b = new Brush(g, 'theatre', undefined, 1.8); g.clearRect(820, 160, 520, 620); for (const p of [[832, 172, 862, 200, 862, 768, 832, 768], [1318, 172, 1288, 200, 1288, 768, 1318, 768], [832, 172, 1318, 172, 1288, 200, 862, 200]]) b.solid(mat('#4a2e22'), p, { shade: 6, rim: 3 }); }, 820, 160, 520, 620);
    const line = span(u, 2.3, 3);
    fill(c, `rgba(255,240,200,${line})`, x, 762, w, 5);
    glow(c, x + w / 2, 766, 420, '255,232,170', 0.7 * line, 0.22);
    if (open > 0) { beam(c, x + w * (1 - open / 2), 766, w * open * 0.5, x + w * (1 - open / 2) - 260, 1060, 700 * open, '255,240,196', 0.95 * open); glow(c, x + w, 480, 900, '255,240,196', open); }
    nova(c, 470, 836, 4.4, t, { bulb: dying, light: dying, limp: u > 2.4, pose: { head: -0.1 + span(u, 1.4, 2.5) * 0.65 } });
    dust(c, t, 60, 300, 100, 1000, 700, 0.1 + open * 0.8);
    vignette(c, 0.8);
    veil(c, open ** 3, '255,246,214');
    return;
  }
  const u = age - 4.6;
  camera(c, 800, mix(560, 450, span(u, 0, 4)), mix(1.5, 1, span(u, 0, 4)), () => {
    still(c, 'square', square);
    const b = new Brush(c, 'theatre', undefined, 1.7);
    // The middle door, open, and black: it is very small, from here.
    b.blob(mat('#1a1018'), [746, 760, 746, 760, 746, 512, 762, 474, 790, 460, 820, 474, 834, 512, 834, 760, 834, 760], { shade: 0 });
    b.solid(mat('#2f6b50'), [720, 500, 744, 476, 744, 764, 720, 778], { shade: 5, rim: 3 });
    for (let i = 0; i < 40; i++) { const x = 392 + i * 21; const y = 254 - (1 - Math.abs(x - 800) / 420) * 134; const sw = Math.sin(t * 1.5 + i * 0.7) * 6; b.stroke([x, y + 3, x + sw * 0.4, y - 12 - hash(i) * 10, x + sw, y - 20 - hash(i) * 26], 5, hash(i + 5) > 0.5 ? '#5e8a3e' : '#7aa650', 0.2); if (hash(i + 9) > 0.84) b.egg(mat('#c4311f'), x + sw, y - 24 - hash(i) * 26, 5, 5, 0, { shade: 1 }); }
    // Gulls.
    for (let i = 0; i < 5; i++) { const x = ((hash(i) * 1700 + t * 60) % 1800) - 100; const y = 120 + hash(i + 4) * 150 + Math.sin(t + i) * 16; const f = Math.sin(t * 5 + i * 2) * 9; b.stroke([x - 24, y - f, x - 10, y - 7, x, y, x + 10, y - 7, x + 24, y - f], 5, '#ffffff', 0.3); }
    glow(c, 1240, 120, 900, '255,246,208', 0.55);
    // They come out one by one, and do not know what to do with their hands.
    const order: readonly (readonly [Folk, number])[] = [['colleur', 1180], ['anselme', 420], ['pelagie', 590], ['falot', 1010], ['miette', 790]];
    order.forEach(([who, x], i) => {
      const k = span(u, 0.5 + i * 0.62, 2.3 + i * 0.62);
      if (k <= 0) return;
      const bob = Math.abs(Math.sin(k * 9)) * 8 * (k < 1 ? 1 : 0);
      person(c, who, mix(790, x, k), mix(766, 850, k) - bob, mix(1.3, 2.7, k), t, k < 1 ? (x < 790 ? -1 : 1) : x < 790 ? 1 : -1, { mood: u > 4.6 + i * 0.3 ? 'joy' : 'worry', gaze: k < 1 ? [0.3, 0] : [0.4, -0.8] });
    });
    const s = span(u, 1.6, 3);
    if (s > 0) person(c, 'suzanne', mix(1700, 1400, s), 862, 2.7, t, -1, { mood: 'joy' });
  });
  veil(c, 1 - span(u, 0, 1.5), '255,246,214');
}

/* ------------------------------------------------------------- row A, seat 1 */

/** The forty-first: this time she has a seat. 6 s. */
export function rowA(c: C, t: number, age: number): void {
  const open = span(age, 1.6, 3.4);
  camera(c, 800, 450, 1.02 + age * 0.008, () => {
    fill(c, shades(c, 0, 0, 0, H, [[0, '#2a0e18'], [1, '#3a1418']]));
    // The stage in its gold frame.
    fill(c, shades(c, 0, 120, 0, 560, [[0, '#2c5a78'], [1, '#e8b468']]), 260, 90, 1080, 480);
    still(c, 'tiny', (g) => {
      g.clearRect(240, 80, 1120, 500);
      const b = new Brush(g, 'theatre', undefined, 1.5);
      // A cut-out town, three card trees, a sea on rollers.
      for (let i = 0; i < 9; i++) { const x = 250 + i * 128; const h = 70 + hash(i) * 90; b.solid(mat(blend('#4a7088', '#2c5068', hash(i + 3))), [x, 530, x, 460 - h, x + 44, 424 - h, x + 88, 460 - h, x + 88, 530], { shade: 9, rim: 2 }); for (let k = 0; k < 4; k++) if (hash(i * 5 + k) > 0.35) b.solid(mat('#f6d488'), [x + 16 + (k % 2) * 34, 474 - h + (k >> 1) * 44, x + 34 + (k % 2) * 34, 474 - h + (k >> 1) * 44, x + 34 + (k % 2) * 34, 498 - h + (k >> 1) * 44, x + 16 + (k % 2) * 34, 498 - h + (k >> 1) * 44], { shade: 2, line: 0.6 }); }
      for (const [x, k] of [[350, 1.15], [1220, 1.25], [1110, 0.8]] as const) { b.limb(mat('#5a3a28'), [x, 545, 26 * k, x + 4, 420, 16 * k], { shade: 5, rim: 2 }); for (const [ox, oy, rr] of [[-44, 20, 54], [44, 14, 52], [0, -34, 66]] as const) b.egg(mat('#3f7a5c'), x + ox * k, 380 + oy * k - 20, rr * k, rr * 0.9 * k, 0, { shade: 12, rim: 4 }); for (let q = 0; q < 7; q++) b.stroke([x - 50 * k + q * 16 * k, 372 + (q % 3) * 18, x - 42 * k + q * 16 * k, 364 + (q % 3) * 18, x - 34 * k + q * 16 * k, 372 + (q % 3) * 18], 3, '#24503c', 0.5); }
      b.egg(mat('#f4dc9a'), 940, 200, 44, 44, 0, { shade: 8, rim: 0 });
      boards(g, 520, 580, '#a8683a', 800, 380, 14, 2);
    }, 240, 80, 1120, 500);
    const k = span(age, 2.8, 4.4);
    glow(c, mix(400, 760, k), 470, 260, '255,226,160', 0.8 * open);
    nova(c, mix(330, 760, k), 556 - Math.abs(Math.sin(k * 14)) * 7, 2.4, t, { strings: 460, light: 0.7, pose: { lean: k < 1 ? 0.12 : Math.max(0, Math.sin((age - 4.4) * 2.4)) * 0.5, lb: [Math.sin(k * 28) * 0.6, 0.2], lf: [-Math.sin(k * 28) * 0.6, 0.2] } });
    const sway = (q: number): number => Math.sin(t * 1.2 + q * 7) * 6;
    velvet(c, 230 - open * 200, 804 - open * 470, 60, 566, 10, '#9a2632', { sway, light: 0.3, fringe: true });
    velvet(c, 796 + open * 470, 1370 + open * 200, 60, 566, 10, '#9a2632', { sway, light: 0.3, fringe: true });
    still(c, 'arch', (g) => {
      const b = new Brush(g, 'theatre', undefined, 1.8);
      g.clearRect(0, 0, W, H);
      for (const s of [-1, 1]) { const x = (v: number): number => 800 + s * v; b.solid(mat('#5c1a24'), [x(620), -20, x(820), -20, x(820), 620, x(620), 600], { shade: 14 }); b.solid(mat('#c9913c'), [x(530), -20, x(626), -20, x(626), 600, x(530), 590], { shade: 12, rim: 5 }); for (const q of [548, 570, 592, 612]) b.stroke([x(q), 0, x(q), 580], 4, '#7a4e1c', 1); }
      b.solid(mat('#c9913c'), [180, -20, 1420, -20, 1420, 60, 1290, 84, 800, 104, 310, 84, 180, 60], { shade: 12, rim: 5 });
      b.blob(mat('#e8bc66'), [740, 30, 800, 14, 860, 30, 846, 92, 800, 118, 754, 92], { shade: 9, rim: 4 });
      g.fillStyle = '#5a2414'; g.font = `44px ${FONT}`; g.textAlign = 'center'; g.fillText('LC', 800, 78);
      b.solid(mat('#8a5230'), [230, 566, 1370, 566, 1390, 610, 210, 610], { shade: 8, rim: 4 });
    });
    glow(c, 800, 590, 700, '255,206,120', 0.24 + open * 0.5, 0.4);
    // Backs of heads, and in the first row, a red umbrella and a lamp turned low.
    for (let i = 0; i < 17; i++) { const x = i * 104 - 30; if (Math.abs(x - 800) > 190) drawSitter(c, sitterAt(4, i), x, 700 + (i % 2) * 8, 1.7, { px: 0.7, dark: 0.9, night: '#1c0a12', board: true }); }
    still(c, 'rowA', (g) => {
      g.clearRect(0, 640, W, 260);
      const b = new Brush(g, 'theatre', undefined, 1.9);
      for (let i = 0; i < 11; i++) { const x = i * 164 - 20; b.blob(mat('#8e2830'), [x - 76, 910, x - 76, 910, x - 78, 790, x - 56, 752, x, 742, x + 56, 752, x + 78, 790, x + 76, 910, x + 76, 910], { shade: 13, rim: 5 }); b.stroke([x - 60, 890, x - 60, 800, x - 42, 768, x, 758, x + 42, 768, x + 60, 800, x + 60, 890], 6, '#d9a24c', 0.6); }
    }, 0, 640, W, 260);
    nova(c, 716, 842, 4.3, t, { light: 0.55, bulb: 0.8, pose: { head: -0.24, lean: 0.02 } });
    person(c, 'suzanne', 884, 1120, 4, t, -1, { mood: 'joy', indoors: true });
    still(c, 'laps', (g) => {
      g.clearRect(560, 700, 480, 200);
      const b = new Brush(g, 'theatre', undefined, 1.9);
      for (const x of [716, 880]) { b.blob(mat('#98303a'), [x - 81, 920, x - 81, 920, x - 82, 826, x - 60, 792, x, 784, x + 60, 792, x + 82, 826, x + 81, 920, x + 81, 920], { shade: 13, rim: 5 }); b.stroke([x - 60, 910, x - 60, 838, x - 42, 808, x, 800, x + 42, 808, x + 60, 838, x + 60, 910], 6, '#d9a24c', 0.6); b.solid(mat('#f0dfb8'), [x - 22, 818, x + 22, 818, x + 22, 848, x - 22, 848], { shade: 3 }); g.fillStyle = '#2a1414'; g.font = `28px ${FONT}`; g.textAlign = 'center'; g.fillText(x < 800 ? 'A 1' : 'A 2', x, 843); }
    }, 560, 700, 480, 200);
  });
  dust(c, t, 50, 300, 80, 1000, 460, 0.3 + open * 0.6);
  vignette(c, 0.66);
  veil(c, 1 - span(age, 0, 0.5));
}

/* ---------------------------------------------------------------- the other theatre */

/** The 11:10, then a quay, and a house with light under its door. 10 s. */
export function trieste(c: C, t: number, age: number): void {
  if (age < 4.4) return train(c, t, age);
  const u = age - 4.4;
  camera(c, 800, 450 - span(u, 0, 5) * 20, 1.12 - span(u, 0, 5) * 0.1, () => {
    still(c, 'quay', (g) => {
      fill(g, shades(g, 0, 0, 0, 780, [[0, '#060a1a'], [0.6, '#1c2a56'], [1, '#48548a']]));
      strokes(g, 0, 0, W, 760, '#7a8ad0', '#04060e', 280, 91, -0.1, 0.13, 2.6);
      const b = new Brush(g, 'theatre', undefined, 1.8);
      b.egg(mat('#f6ecca'), 1330, 150, 52, 52, 0, { shade: 10, rim: 0, line: 0.4 });
      for (let i = 0; i < 12; i++) b.solid(mat(blend('#26325c', '#141c38', hash(i))), [i * 140 - 30, 780, i * 140 - 30, 560 - hash(i + 3) * 130, i * 140 + 40, 520 - hash(i + 3) * 130, i * 140 + 110, 560 - hash(i + 3) * 130, i * 140 + 110, 780], { shade: 10, rim: 2, line: 0.6 });
      b.solid(mat('#33406e'), [430, 220, 1170, 220, 1170, 780, 430, 780], { shade: 24, rim: 5 });
      b.solid(mat('#28345e'), [396, 224, 800, 80, 1204, 224, 1204, 248, 396, 248], { shade: 12, rim: 4 });
      for (let i = 0; i < 6; i++) { const x = 500 + i * 120; b.solid(mat('#4a5688'), [x - 13, 262, x + 13, 262, x + 11, 556, x - 11, 556], { shade: 7, rim: 3 }); if (i < 5) b.blob(mat('#101730'), [x + 30, 420, x + 30, 420, x + 30, 310, x + 60, 282, x + 90, 310, x + 90, 420, x + 90, 420], { shade: 4 }); }
      b.solid(mat('#1a2344'), [500, 446, 1130, 446, 1130, 530, 500, 530], { shade: 6, rim: 3 });
      g.fillStyle = '#8f9ccc'; g.font = `80px ${FONT}`; g.textAlign = 'center'; g.fillText('TEATRO DELLA BORA', 815, 518);
      for (const s of [-1, 1]) b.solid(mat('#5a2430'), [800 + s * 4, 566, 800 + s * 112, 566, 800 + s * 112, 776, 800 + s * 4, 776], { shade: 9, rim: 3 });
      for (const s of [-1, 1]) for (const y of [586, 684]) b.solid(mat('#6e2e3a'), [800 + s * 20, y, 800 + s * 96, y, 800 + s * 96, y + 76, 800 + s * 20, y + 76], { shade: 5, rim: 2 });
      b.stroke([720, 660, 780, 672, 820, 664, 886, 678], 8, '#8a8f9e', 0.9);
      fill(g, shades(g, 0, 780, 0, H, [[0, '#28325a'], [1, '#0c1226']]), 0, 780, W, 120);
      for (let i = 0; i < 40; i++) b.stroke([i * 42, 790 + (i % 4) * 26, i * 42 + 40, 788 + (i % 4) * 26], 2.4, 'rgba(120,140,210,0.3)');
    });
    for (let i = 0; i < 70; i++) { const s = 1 + hash(i + 6) * 2.4; fill(c, `rgba(255,250,230,${0.2 + 0.7 * hash(i + 9) * (0.6 + 0.4 * Math.sin(t * 2 + i))})`, hash(i) * W, hash(i + 4) * 400, s, s); }
    // Under the door, a light. It moves.
    const x = 800 + Math.sin(t * 0.7) * 70;
    fill(c, '#ffe2a0', 692, 775, 216, 5);
    glow(c, x, 780, 270, '255,206,120', 0.95, 0.42);
    c.save();
    c.globalCompositeOperation = 'screen';
    for (let i = 0; i < 16; i++) fill(c, `rgba(255,206,120,${0.34 - i * 0.018})`, x - 90 + hash(i) * 40 + Math.sin(t * 2 + i) * 8, 788 + i * 7, 130 - i * 3, 3);
    c.restore();
    const w = span(u, 0.2, 3.2);
    const hop = (k: number): number => Math.abs(Math.sin(w * k)) * 6 * (w < 1 ? 1 : 0);
    person(c, 'suzanne', mix(-200, 330, w), 866 - hop(15), 3, t, 1, { gaze: [1, -0.1], indoors: true });
    nova(c, mix(-60, 500, w), 872 - hop(24), 3.1, t, { light: 1.1, pose: { head: -0.12, lb: [w < 1 ? Math.sin(w * 48) * 0.6 : 0.05, 0.2], lf: [w < 1 ? -Math.sin(w * 48) * 0.6 : -0.05, 0.2], af: [-0.2 - span(u, 3.2, 4) * 0.9, -0.3] } });
  });
  vignette(c, 0.7);
  veil(c, 1 - span(u, 0, 0.6));
}

function train(c: C, t: number, u: number): void {
  // Outside: night, and lamps going by.
  fill(c, shades(c, 0, 0, 0, H, [[0, '#0a1024'], [1, '#22305a']]));
  for (let i = 0; i < 9; i++) { const x = 1700 - ((t * 260 + i * 260) % 2300); poly(c, '#101836', [x, 640, x + 180, 470 - hash(i) * 90, x + 380, 640]); }
  for (let i = 0; i < 4; i++) { const x = 1900 - ((t * 1500 + i * 720) % 2900); glow(c, x, 330, 190, '255,216,140', 0.8); fill(c, '#070b1a', x - 5, 330, 10, 420); fill(c, '#070b1a', x - 26, 312, 52, 12); fill(c, '#ffedbc', x - 17, 324, 34, 20); }
  rain(c, t * 1.6, 0, 1900, 120, 700, 120, 0.4, 0.9);
  const jog = Math.sin(t * 19) * 1.6 + Math.sin(t * 7) * 1.4;
  c.save();
  c.translate(0, jog);
  still(c, 'compartment', (g) => {
    g.clearRect(0, -20, W, H + 40);
    const b = new Brush(g, 'theatre', undefined, 1.9);
    const wood = mat('#7a4a2c');
    b.solid(wood, [-20, -20, 1620, -20, 1620, 120, -20, 120], { shade: 12, rim: 4 });
    b.solid(wood, [-20, 620, 1620, 620, 1620, 930, -20, 930], { shade: 14, rim: 5 });
    for (const x of [-20, 740, 1500]) b.solid(wood, [x, 100, x + 120, 100, x + 120, 640, x, 640], { shade: 12, rim: 4 });
    for (const x of [100, 860]) { b.solid(mat('#c9913c'), [x - 6, 104, x + 646, 104, x + 646, 116, x - 6, 116], { shade: 3, rim: 2 }); b.solid(mat('#c9913c'), [x - 6, 624, x + 646, 624, x + 646, 638, x - 6, 638], { shade: 3, rim: 2 }); }
    velvet(g, 100, 214, 116, 610, 4, '#3f5a4a');
    velvet(g, 1386, 1500, 116, 610, 4, '#3f5a4a');
    b.blob(mat('#7c2c3a'), [30, 940, 40, 420, 90, 340, 300, 316, 520, 340, 572, 420, 584, 940], { shade: 20, rim: 6 });
    b.blob(mat('#f0e2c4'), [120, 330, 300, 306, 490, 330, 496, 400, 470, 410, 440, 400, 410, 412, 380, 400, 350, 412, 320, 400, 290, 412, 260, 400, 230, 412, 200, 400, 170, 412, 116, 400], { shade: 6, rim: 3 });
    for (let k = 0; k < 9; k++) b.dot('rgba(60,14,26,0.6)', 120 + (k % 3) * 186, 500 + Math.floor(k / 3) * 130, 7);
    b.solid(mat('#f0e2c4'), [752, 690, 1188, 690, 1188, 706, 1150, 760, 1120, 716, 800, 716, 780, 760, 752, 706], { shade: 5, rim: 3 });
    b.limb(mat('#3a2216'), [970, 716, 24, 970, 940, 24], { shade: 6, rim: 3 });
    b.solid(mat('#f0e2c0'), [1040, 676, 1130, 668, 1138, 690, 1046, 692], { shade: 3 });
  }, 0, -20, W, H + 40);
  person(c, 'suzanne', 330, 1210, 7, t, 1, { gaze: [0.7, 0.1], mood: u > 2.6 ? 'joy' : 'plain', indoors: true });
  // The lamp on the little table, looking out.
  glow(c, 900, 560, 520, '255,206,120', 0.8);
  nova(c, 890, 690, 4.2, t, { pose: { head: -0.22 + Math.sin(t * 1.1) * 0.05, lb: [-1.2, 1.2], lf: [-1.4, 1.35] } });
  c.restore();
  vignette(c, 0.72);
  veil(c, 1 - span(u, 0, 0.7));
  veil(c, span(u, 4, 4.4));
}
