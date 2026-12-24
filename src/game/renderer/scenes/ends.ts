// The end, and what comes after it.

import { beam, clamp, dust, fill, FONT, glow, hash, mix, rain, span, TAU, veil, W, type C } from '../stagecraft';
import { AMBER, card, DAWN, DUSK, GREEN, hole, lamp, lit, NIGHT, piece, press, shape, sheet, tone, type Card, type Paper } from './cut';
import { umbrella } from './door';
import { armOf, figure, head, type Who } from './figures';
import { balconies, drape, plane, planks, RED, row, WIDE, type Cam } from './house';

/** A rope, twisted: the light catches every turn. */
function hawser(c: C, k: Card, p: readonly number[], w: number, run = 0): void {
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const path = (): void => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
  c.strokeStyle = k.edge;
  c.lineWidth = w + 3;
  path();
  c.strokeStyle = k.col;
  c.lineWidth = w;
  path();
  c.strokeStyle = k.edge;
  c.globalAlpha = 0.8;
  c.lineWidth = Math.max(1.2, w * 0.07);
  for (let i = 0; i + 3 < p.length; i += 2) {
    const [x0, y0, x1, y1] = [p[i], p[i + 1], p[i + 2], p[i + 3]];
    const d = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.floor(d / (w * 0.7));
    const [ux, uy] = [(x1 - x0) / d, (y1 - y0) / d];
    for (let q = 0; q < n; q++) {
      const u = ((q + run) % n) / n;
      const [x, y] = [mix(x0, x1, u), mix(y0, y1, u)];
      const h = w * 0.42;
      c.beginPath();
      c.moveTo(x + uy * h - ux * h * 0.8, y - ux * h - uy * h * 0.8);
      c.quadraticCurveTo(x, y, x - uy * h + ux * h * 0.8, y + ux * h + uy * h * 0.8);
      c.stroke();
    }
  }
  c.globalAlpha = 1;
}

/** Hands on the rope, one pair after the other; then all of them. 11 s. */
export function everybody(c: C, t: number, age: number): void {
  if (age < 4.4) return grips(c, t, age);
  const u = age - 4.4;
  const pull = Math.sin(t * 2.4);
  const q = span(u, 0, 2.6);
  const cam: Cam = { x: mix(1040, 800, q), y: mix(600, 450, q), z: mix(1.6, 1.02, q) };
  const x = 250 + Math.min(720, u * 40);
  lit(c, AMBER, x, 300, 1200, 0.92);
  balconies(c, { ...cam, z: 1 + (cam.z - 1) * 0.7 }, AMBER, 'levee', [800, 400]);
  beam(c, 1500, -40, 20, x, 240, 150, '255,240,200', 0.7);
  const k = card(AMBER, 1, 0, -0.9, 0.62);
  plane(c, cam, 1, () => {
    sheet(c, 'plateau', { paper: AMBER, depth: 0.84, light: [800, 600], ...WIDE }, (g) => planks(g, 742, 1000, 800, 160));
    // Up to the pulley, and across the house.
    hawser(c, k, [-240, 222, 500, 262 + pull * 3, 1000, 250 + pull * 3, 1490, 176], 7);
    hawser(c, k, [1520, 190, 1508, 560, 1470, 690 + pull * 3, 1300, 736 + pull * 3, -240, 760], 13);
    piece(c, shape('M1486 -120H1500V160H1486ZM1452 196A41 41 0 1 0 1534 196A41 41 0 1 0 1452 196ZM1466 196A27 27 0 1 0 1520 196A27 27 0 1 0 1466 196ZM1482 196A11 11 0 1 0 1504 196A11 11 0 1 0 1482 196ZM1490 168H1496V224H1490ZM1465 193H1521V199H1465Z'), k, 1);
    lamp(c, k, { x, y: 258 + pull * 2 - Math.abs(x - 720) * 0.02, s: 2.2, arms: [1.5 + Math.sin(t * 2.1) * 0.2, -1.5 + Math.sin(t * 2.1) * 0.2], lean: Math.sin(t * 1.7) * 0.06, legs: [0.1 + Math.sin(t * 3) * 0.25, -0.1 - Math.sin(t * 3) * 0.25], key: t });
    glow(c, 420, 800, 900, '255,206,120', 0.6 * span(u, 1.2, 3.4), 0.42);
    // Rows of them get up, each with her small light, all pulling the same way.
    for (let r = 2; r >= 0; r--) for (let i = 0; i < 12; i++) {
      const w = span(u, 1.2 + i * 0.12 + (2 - r) * 0.5, 1.9 + i * 0.12 + (2 - r) * 0.5);
      if (w <= 0) continue;
      const s = 2.7 - r * 0.42;
      const d = 1 - r * 0.07;
      lamp(c, card(AMBER, d, 0, -0.9, 0.6), { x: 1010 - i * 98 - r * 40 - pull * 6, y: 880 - r * 46 + (1 - w) * 90, s, on: 0.9 * w, halo: false, lean: (-0.3 - pull * 0.05) * w, arms: [-1.5 * w, -1.75 * w], head: 0.1 + (1 - w) * 0.5, legs: [-0.36, -0.7] });
    }
    // And the four of them, at the end, heaving.
    (['miette', 'pelagie', 'falot', 'anselme'] as const).forEach((who, i) => {
      const s = who === 'miette' ? 1.45 : 1.35;
      const y = 884 - (i % 2) * 8;
      const lean = -0.2 - pull * 0.05;
      const at = (h: number): readonly [number, number] => { const [dx, dy] = [h, (742 - y) / s]; return [dx * Math.cos(-lean) - dy * Math.sin(-lean), dx * Math.sin(-lean) + dy * Math.cos(-lean)]; };
      figure(c, who, 1500 - i * 150 - pull * 6, y, s, { ...k, dx: -0.5 }, { t: t + i, lean, near: at(38), far: at(62), hands: ['grip', 'grip'], props: false, talk: i === Math.floor(t * 1.6) % 4 });
    });
  });
  dust(c, t, 60, 200, 60, 1200, 640, 0.8);
  press(c, 0.6);
  veil(c, 1 - span(u, 0, 0.2));
}

/** Four pairs of hands, very close. The last ones have done this before. */
function grips(c: C, t: number, u: number): void {
  const i = Math.min(3, Math.floor(u / 1.1));
  const v = u - i * 1.1;
  const p: Paper = [NIGHT, RED, GREEN, AMBER][i];
  lit(c, p, 800, 450, 900, 0.72);
  c.save();
  c.translate(800, 450);
  c.rotate(t * 0.05);
  sheet(c, `eclat${i}`, { paper: p, depth: 0.52, light: [0, 0], reach: 1200, x: -1150, y: -1150, w: 2300, h: 2300, sharp: 0.7, shadow: 0.35 }, (g) => { for (let q = 0; q < 24; q++) { const a = (q * TAU) / 24; const w = 0.045 + hash(q + i) * 0.03; g.beginPath(); g.moveTo(Math.cos(a) * 260, Math.sin(a) * 260); g.lineTo(Math.cos(a - w) * 1500, Math.sin(a - w) * 1500); g.lineTo(Math.cos(a + w) * 1500, Math.sin(a + w) * 1500); g.fill(); } });
  c.restore();
  const hit = 1 - Math.pow(1 - clamp(v / 0.22), 3);
  const second = 1 - Math.pow(1 - clamp((v - 0.12) / 0.24), 3);
  const jolt = Math.exp(-Math.max(0, v - 0.2) * 9) * Math.sin(v * 60) * 12;
  const k = card(p, 1, 0, -1, 0.72);
  c.save();
  c.translate(800, 450 + jolt);
  c.rotate([0.1, 0.24, -0.16, -0.34][i]);
  c.scale([1, -1, 1, -1][i], 1);
  hawser(c, { ...k, col: tone(p, 0.86) }, [-1100, 40, -300, 10, 300, -4, 1100, -40], 62, v * 0.3);
  // Sleeves one knows them by.
  const [size, wide] = ([[6, 0.8], [7.4, 1], [8.4, 1.25], [7.6, 0.9]] as const)[i];
  const o = { length: 200, wide, cuff: i === 2 ? tone(p, 0.4) : undefined };
  armOf(c, k, -190 + (1 - hit) * -900, 60 + (1 - hit) * 300, -0.72, size, 'grip', o);
  armOf(c, k, 170 + (1 - second) * -900, 46 + (1 - second) * 500, -0.6, size, 'grip', o);
  c.restore();
  if (v > 0.2 && v < 0.6) for (let q = 0; q < 14; q++) { const a = hash(q + i * 20) * TAU; const d = (v - 0.2) * 900 * (0.4 + hash(q)); c.fillStyle = tone(p, 0); c.globalAlpha = (0.6 - v) * 2.4; c.beginPath(); c.arc(800 + Math.cos(a) * d, 450 + Math.sin(a) * d * 0.6, 4 + hash(q + 4) * 7, 0, TAU); c.fill(); }
  c.globalAlpha = 1;
  press(c, 0.62);
}

/* ---------------------------------------------------------------- daylight */

function square(c: C, t: number, cam: Cam): void {
  lit(c, DAWN, 1180, 150, 1300, 0.62);
  plane(c, cam, 0.2, () => { c.fillStyle = '#fffdf0'; c.beginPath(); c.arc(1180, 150, 74, 0, TAU); c.fill(); glow(c, 1180, 150, 420, '255,250,220', 0.9); });
  plane(c, cam, 0.35, () => sheet(c, 'place0', { paper: DAWN, depth: 0.34, light: [1180, 150], reach: 1300, ...WIDE, shadow: 0.2 }, (g) => {
    // The town as it is now: glass, and the harbour cranes.
    for (let i = 0; i < 20; i++) { const h = 190 + hash(i) * 230; const x = -200 + i * 102; g.fillRect(x, 700 - h, 90, 500); hole(g, () => { for (let r = 0; r < h / 34; r++) for (let k = 0; k < 4; k++) if (hash(i * 9 + r * 5 + k) > 0.45) g.fillRect(x + 10 + k * 19, 714 - h + r * 34, 12, 20); }); }
    for (const x of [120, 1440]) { g.fillRect(x - 6, 130, 12, 700); g.lineWidth = 9; g.beginPath(); g.moveTo(x - 110, 178); g.lineTo(x + 250, 128); g.stroke(); g.lineWidth = 3; g.beginPath(); g.moveTo(x, 96); g.lineTo(x - 100, 176); g.moveTo(x, 96); g.lineTo(x + 190, 136); g.moveTo(x + 200, 136); g.lineTo(x + 200, 330); g.stroke(); g.fillRect(x - 4, 92, 8, 50); }
  }));
  plane(c, cam, 0.8, () => {
    sheet(c, 'place1', { paper: DAWN, depth: 0.66, light: [1180, 150], reach: 1300, ...WIDE, shadow: 0.35 }, (g) => {
      // The front: shuttered for forty years.
      g.fillRect(-200, 760, 2000, 400);
      g.fillRect(420, 250, 760, 520);
      g.beginPath(); g.moveTo(370, 274); g.lineTo(370, 252); g.lineTo(800, 108); g.lineTo(1230, 252); g.lineTo(1230, 274); g.fill();
      hole(g, () => {
        g.lineWidth = 4; g.beginPath(); g.moveTo(470, 244); g.lineTo(800, 134); g.lineTo(1130, 244); g.closePath(); g.stroke();
        // A mask that laughs.
        g.beginPath(); g.ellipse(800, 200, 27, 32, 0, 0, TAU); g.fill();
        g.font = `84px ${FONT}`; g.textAlign = 'center'; g.fillText('LE CONTREPOIDS', 800, 366);
        g.lineWidth = 2; g.strokeRect(506, 290, 588, 92);
        for (let i = 0; i < 5; i++) if (i !== 2) { const x = 520 + i * 140; for (let k = 0; k < 7; k++) g.fillRect(x - 40, 520 + k * 34, 80, 2.4); g.lineWidth = 3; g.beginPath(); g.moveTo(x - 44, 760); g.lineTo(x - 44, 512); g.arc(x, 512, 44, Math.PI, 0); g.lineTo(x + 44, 760); g.stroke(); }
        // The middle door, open.
        g.beginPath(); g.moveTo(756, 764); g.lineTo(756, 512); g.arc(800, 512, 44, Math.PI, 0); g.lineTo(844, 764); g.fill();
      });
      g.fill(shape('M786 192C790 188 794 188 798 193H802C806 188 810 188 814 192L812 197H788ZM782 206C790 214 810 214 818 206C814 224 786 224 782 206Z'));
    });
    fill(c, tone(DAWN, 1), 756, 470, 88, 294);
    c.fillStyle = tone(DAWN, 1); c.fill(shape('M756 514A44 44 0 0 1 844 514Z'));
    // The leaf of the door: green.
    piece(c, shape('M728 500L756 480V764L728 780Z'), { ...card(GREEN, 0.72), dx: -1 }, 1);
    // Grass on the roof, and poppies.
    for (let i = 0; i < 44; i++) { const x = 380 + i * 19.5; const y = 254 - (1 - Math.abs(x - 800) / 430) * 144; const sw = Math.sin(t * 1.5 + i * 0.7) * 6; c.strokeStyle = tone(DAWN, 0.78); c.lineWidth = 3; c.beginPath(); c.moveTo(x, y + 3); c.quadraticCurveTo(x + sw * 0.3, y - 14, x + sw, y - 18 - hash(i) * 26); c.stroke(); if (hash(i + 9) > 0.8) { c.fillStyle = '#d8301f'; c.beginPath(); c.arc(x + sw, y - 20 - hash(i) * 26, 5.5, 0, TAU); c.fill(); } }
    // Gulls
    c.strokeStyle = '#fffdf2';
    c.lineWidth = 5;
    for (let i = 0; i < 5; i++) { const x = ((hash(i) * 1700 + t * 60) % 1800) - 100; const y = 120 + hash(i + 4) * 150 + Math.sin(t + i) * 16; const f = Math.sin(t * 5 + i * 2) * 9; c.beginPath(); c.moveTo(x - 26, y - f); c.quadraticCurveTo(x - 10, y - 10, x, y); c.quadraticCurveTo(x + 10, y - 10, x + 26, y - f); c.stroke(); }
  });
  plane(c, cam, 1, () => sheet(c, 'place2', { paper: DAWN, depth: 0.78, light: [1180, 700], reach: 1300, ...WIDE, shadow: 0.2 }, (g) => { g.fillRect(-200, 800, 2000, 300); hole(g, () => { g.lineWidth = 2; for (let r = 0; r < 5; r++) { const y = 806 + r * 22 + r * r * 3; const w = 60 + r * 16; for (let i = -4; i < 34; i++) { g.beginPath(); g.ellipse(i * w + (r % 2) * w * 0.5, y + 14, w * 0.45, 9 + r * 2, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); } } }); }));
}

/** The lamp goes out. Under the door, a line; then all of it. They come out one by one. 13 s. */
export function daylight(c: C, t: number, age: number): void {
  if (age < 4.6) {
    const u = age;
    const dying = u < 1.1 ? 1 : u < 1.2 ? 0.4 : u < 1.5 ? 0.85 : u < 1.62 ? 0.2 : 1 - span(u, 1.62, 2.5);
    const open = span(u, 3, 4.6);
    const [x, w] = [860, 420];
    lit(c, DAWN, 1070, 480, 1000, 0.3);
    sheet(c, 'fin0', { paper: DUSK, depth: 0.9, light: [470, 560], reach: 800, ...WIDE }, (g) => {
      g.fillRect(-200, -100, 2000, 1100);
      hole(g, () => { g.fillRect(x, 200, w, 566); g.lineWidth = 2; g.globalAlpha = 0.6; for (let r = 0; r < 15; r++) for (let i = 0; i < 26; i++) if (hash(r * 40 + i) > 0.55) g.strokeRect(-200 + i * 80 + (r % 2) * 40, r * 46, 80, 46); });
    });
    // The leaf swings, and the day is behind it.
    c.save();
    c.transform(1 - open * 0.86, 0, 0, 1, x, 200);
    sheet(c, 'fin1', { paper: GREEN, depth: 0.88, light: [-300, 400], x: 0, y: 0, w, h: 566, shadow: 0 }, (g) => { g.fillRect(0, 0, w, 566); hole(g, () => { g.lineWidth = 3; for (const y of [40, 296]) { g.strokeRect(40, y, w - 80, 220); } }); });
    c.fillStyle = '#e0a23c';
    c.beginPath();
    c.arc(394, 290, 13, 0, TAU);
    c.fill();
    fill(c, `rgba(6,8,18,${0.5 - dying * 0.3})`, 0, 0, w, 566);
    c.restore();
    sheet(c, 'fin2', { paper: DUSK, depth: 0.96, light: [470, 860], reach: 900, ...WIDE }, (g) => { planks(g, 766, 1000, 800, 160); for (const p of ['M826 166H1314V200H826Z', 'M826 166H860V768H826Z', 'M1280 166H1314V768H1280Z']) g.fill(shape(p)); });
    veil(c, 0.35 * (1 - dying) * (1 - open));
    glow(c, 470, 560, 620, '255,206,120', 0.3 * dying);
    const line = span(u, 2.3, 3);
    fill(c, `rgba(255,244,210,${line})`, x, 763, w, 5);
    glow(c, x + w / 2, 766, 420, '255,240,190', 0.7 * line, 0.22);
    if (open > 0) { beam(c, x + w * (1 - open / 2), 766, w * open * 0.5, x + w * (1 - open / 2) - 260, 1060, 700 * open, '255,246,210', 0.9 * open); glow(c, x + w, 480, 900, '255,246,210', open); }
    lamp(c, card(DUSK, 1, 0.9, -0.5, 0.4 + line * 0.5), { x: 470, y: 856, s: 4.2, on: dying, limp: u > 2.4, head: -0.1 + span(u, 1.4, 2.5) * 0.65, key: 0.4 });
    dust(c, t, 60, 300, 100, 1000, 700, 0.1 + open * 0.8);
    press(c, 0.72);
    veil(c, open ** 3, '255,248,224');
    return;
  }
  const u = age - 4.6;
  const cam: Cam = { x: 800, y: mix(560, 450, span(u, 0, 4)), z: mix(1.5, 1.02, span(u, 0, 4)) };
  square(c, t, cam);
  plane(c, cam, 1, () => {
    // They come out one by one, and do not know what to do with their hands.
    const order: readonly (readonly [Who, number])[] = [['colleur', 1190], ['anselme', 400], ['pelagie', 590], ['falot', 1010], ['miette', 790]];
    order.forEach(([who, x], i) => {
      const q = span(u, 0.5 + i * 0.62, 2.3 + i * 0.62);
      if (q <= 0) return;
      const s = mix(0.72, 1.42, q);
      const f = q < 1 ? (x < 790 ? -1 : 1) : x < 790 ? 1 : -1;
      const wave = u > 4.6 + i * 0.3 && i % 2 === 0;
      figure(c, who, mix(800, x, q), mix(772, 868, q), s, card(DAWN, mix(0.86, 1, q), 0.8 * f, -0.6, 0.7), { facing: f, t: t + i, walk: q < 1 ? age * 9 + i : 0, nod: -0.16 * q, ...(wave ? { near: [50, who === 'miette' ? -120 : -270 + Math.sin(t * 6) * 14] as const, hands: ['open', 'rest'] as const, props: false } : {}) });
    });
    const s = span(u, 1.6, 3);
    if (s > 0) {
      const k = card(DAWN, 1, 0.8, -0.6, 0.7);
      figure(c, 'suzanne', mix(1700, 1392, s), 870, 1.42, k, { facing: -1, t, walk: s < 1 ? age * 9 : 0, near: [40, -132], nod: -0.05 });
      umbrella(c, k, mix(1700, 1392, s) - 66, 704, 1.4, t, { open: false, a: 0.12 });
    }
  });
  press(c, 0.3);
  veil(c, 1 - span(u, 0, 1.5), '255,248,224');
}

/* ------------------------------------------------------------- row A, seat 1 */

/** The forty-first: this time she has a seat. 6 s. */
export function rowA(c: C, t: number, age: number): void {
  const open = span(age, 1.6, 3.4);
  const cam: Cam = { x: 800, y: 450, z: 1.03 + age * 0.008 };
  // The stage: a cut-out town, three card trees, a sea on rollers.
  lit(c, AMBER, 930, 210, 700, 0.62);
  plane(c, cam, 0.3, () => { c.fillStyle = '#fffbe2'; c.beginPath(); c.arc(960, 200, 44, 0, TAU); c.fill(); });
  plane(c, cam, 0.4, () => sheet(c, 'petit0', { paper: AMBER, depth: 0.42, light: [930, 210], x: 200, y: 60, w: 1200, h: 560 }, (g) => { for (let i = 0; i < 9; i++) { const x = 250 + i * 128; const h = 80 + hash(i) * 110; g.fillRect(x, 480 - h, 92, 400); g.beginPath(); g.moveTo(x - 6, 482 - h); g.lineTo(x + 46, 436 - h); g.lineTo(x + 98, 482 - h); g.fill(); hole(g, () => { for (let q = 0; q < 6; q++) if (hash(i * 5 + q) > 0.35) g.fillRect(x + 16 + (q % 2) * 38, 498 - h + (q >> 1) * 44, 20, 26); }); } }));
  for (let w = 0; w < 2; w++) plane(c, cam, 0.5 + w * 0.1, () => { c.save(); c.translate(Math.sin(t * 0.9 + w * 2) * 22, Math.cos(t * 0.9 + w * 2) * 4); sheet(c, `vague${w}`, { paper: AMBER, depth: 0.54 + w * 0.12, light: [930, 210], x: 180, y: 440, w: 1240, h: 200 }, (g) => { const y = 494 + w * 24; g.beginPath(); g.moveTo(160, 700); g.lineTo(160, y); for (let i = 0; i < 18; i++) g.quadraticCurveTo(196 + i * 72, y + 26, 232 + i * 72, y - 6); g.lineTo(1500, 700); g.fill(); }); c.restore(); });
  plane(c, cam, 0.8, () => {
    sheet(c, 'petit1', { paper: AMBER, depth: 0.78, light: [930, 300], x: 200, y: 60, w: 1200, h: 560 }, (g) => {
      for (const [x, q] of [[350, 1.15], [1250, 1.25], [1130, 0.8]] as const) { g.beginPath(); g.moveTo(x - 10 * q, 560); g.lineTo(x - 5 * q, 380); g.lineTo(x + 5 * q, 380); g.lineTo(x + 10 * q, 560); g.fill(); for (const [ox, oy, r] of [[-40, 20, 46], [40, 14, 44], [0, -34, 58]] as const) { g.beginPath(); g.arc(x + ox * q, 370 + oy * q, r * q, 0, TAU); g.fill(); } hole(g, () => { for (let i = 0; i < 7; i++) g.fill(shape(`M${x - 50 * q + i * 16 * q} ${372 + (i % 3) * 18}q7 -11 14 0q-7 5 -14 0Z`)); }); }
      planks(g, 552, 640, 800, 80);
    });
    const k = span(age, 2.8, 4.4);
    glow(c, mix(400, 760, k), 470, 260, '255,232,170', 0.7 * open);
    lamp(c, card(AMBER, 1, 0, -1, 0.6), { x: mix(330, 760, k), y: 584 - Math.abs(Math.sin(k * 14)) * 7, s: 2.3, strings: 460, lean: k < 1 ? 0.12 : Math.max(0, Math.sin((age - 4.4) * 2.4)) * 0.5, legs: [Math.sin(k * 28) * 0.6, -Math.sin(k * 28) * 0.6], key: t });
    const sway = (q: number): number => Math.sin(t * 1.2 + q * 7) * 6;
    drape(c, RED, 200 - open * 230, 804 - open * 470, 40, 578, 10, 0.52, { sway, hem: true });
    drape(c, RED, 796 + open * 470, 1400 + open * 230, 40, 578, 10, 0.52, { sway, hem: true });
  });
  // The frame round it.
  plane(c, cam, 1, () => {
    sheet(c, 'cadre', { paper: RED, depth: 0.86, light: [800, 500], reach: 1000, ...WIDE }, (g) => {
      g.beginPath();
      g.rect(-300, -200, 2200, 1300);
      g.moveTo(262, 600); g.lineTo(262, 170); g.bezierCurveTo(262, 96, 330, 110, 420, 96); g.bezierCurveTo(600, 70, 1000, 70, 1180, 96); g.bezierCurveTo(1270, 110, 1338, 96, 1338, 170); g.lineTo(1338, 600);
      g.closePath();
      g.fill('evenodd');
      hole(g, () => {
        g.lineWidth = 4;
        g.stroke(shape('M236 640V160C236 70 320 88 420 72C600 46 1000 46 1180 72C1280 88 1364 70 1364 160V640'));
        g.lineWidth = 2;
        g.stroke(shape('M222 640V150C222 54 316 72 420 58C600 32 1000 32 1180 58C1284 72 1378 54 1378 150V640'));
        for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const x = 800 + s * 640; const y = 150 + i * 84; g.beginPath(); g.moveTo(x, y - 30); g.quadraticCurveTo(x + 24, y, x, y + 30); g.quadraticCurveTo(x - 24, y, x, y - 30); g.fill(); g.beginPath(); g.arc(x, y + 42, 4, 0, TAU); g.fill(); }
        g.fillRect(262, 612, 1076, 3);
      });
    });
    glow(c, 800, 606, 700, '255,206,120', 0.3 + open * 0.4, 0.3);
  });
  // Backs of heads; in the first row, a hat and a lamp turned low.
  plane(c, cam, 1.12, () => {
    sheet(c, 'rang0', { paper: RED, depth: 0.96, light: [800, 560], reach: 900, x: -200, y: 560, w: 2000, h: 460 }, (g) => { row(g, -190, 540, (x) => 742 + (x - 800) ** 2 * 0.00004, 1.25, 811); row(g, 1090, 1800, (x) => 742 + (x - 800) ** 2 * 0.00004, 1.25, 861); });
    const k = card(AMBER, 1, 0, -1, 0.66);
    lamp(c, k, { x: 700, y: 906, s: 4.1, on: 0.85, head: -0.2, arms: [0.16, -0.16], key: 0.9 });
    head(c, 'suzanne', 896, 790, 1.6, k, { facing: -1, t, nod: 0.04, talk: age > 4.6 && age < 5.4 });
    piece(c, shape('M816 960C816 850 850 806 884 796H912C946 806 980 850 980 960Z'), k, 1);
    sheet(c, 'rang1', { paper: RED, depth: 0.82, light: [800, 640], reach: 900, x: -200, y: 760, w: 2000, h: 280 }, (g) => { for (let i = -7; i < 8; i++) { const x = 798 + i * 196; g.beginPath(); g.moveTo(x - 92, 1100); g.lineTo(x - 92, 872); g.quadraticCurveTo(x - 88, 818, x, 812); g.quadraticCurveTo(x + 88, 818, x + 92, 872); g.lineTo(x + 92, 1100); g.fill(); hole(g, () => { g.lineWidth = 3; g.beginPath(); g.moveTo(x - 78, 1100); g.lineTo(x - 78, 876); g.quadraticCurveTo(x - 74, 832, x, 826); g.quadraticCurveTo(x + 74, 832, x + 78, 876); g.lineTo(x + 78, 1100); g.stroke(); }); } });
  });
  dust(c, t, 50, 300, 80, 1000, 460, 0.3 + open * 0.6);
  press(c, 0.66);
  veil(c, 1 - span(age, 0, 0.5));
}

/* ---------------------------------------------------------------- the other theatre */

/** The 11:10, then a quay, and a house with light under its door. 10 s. */
export function trieste(c: C, t: number, age: number): void {
  if (age < 4.4) return train(c, t, age);
  const u = age - 4.4;
  const cam: Cam = { x: 800, y: 450 - span(u, 0, 5) * 20, z: 1.14 - span(u, 0, 5) * 0.1 };
  lit(c, NIGHT, 1330, 160, 1500, 0.86);
  for (let i = 0; i < 70; i++) { const s = 1 + hash(i + 6) * 2.4; fill(c, `rgba(255,250,230,${0.2 + 0.7 * hash(i + 9) * (0.6 + 0.4 * Math.sin(t * 2 + i))})`, hash(i) * W, hash(i + 4) * 400, s, s); }
  plane(c, cam, 0.2, () => { c.fillStyle = '#fff8dc'; c.beginPath(); c.arc(1330, 160, 56, 0, TAU); c.fill(); });
  plane(c, cam, 0.4, () => sheet(c, 'quai0', { paper: NIGHT, depth: 0.58, light: [1330, 160], reach: 1300, ...WIDE }, (g) => {
    for (let i = 0; i < 15; i++) { const x = -190 + i * 138; const h = 200 + hash(i + 3) * 130; g.fillRect(x, 760 - h, 130, 600); g.beginPath(); g.moveTo(x - 5, 762 - h); g.lineTo(x + 65, 716 - h); g.lineTo(x + 135, 762 - h); g.fill(); }
    // Masts
    for (const x of [90, 170, 1310, 1420, 1500]) { g.fillRect(x, 330 + hash(x) * 80, 5, 600); g.lineWidth = 2; g.beginPath(); g.moveTo(x + 2, 340 + hash(x) * 80); g.lineTo(x - 56, 760); g.moveTo(x + 2, 340 + hash(x) * 80); g.lineTo(x + 60, 760); g.stroke(); }
  }));
  plane(c, cam, 0.85, () => {
    sheet(c, 'quai1', { paper: NIGHT, depth: 0.76, light: [1330, 160], reach: 1300, ...WIDE }, (g) => {
      g.fillRect(430, 220, 740, 640);
      g.beginPath(); g.moveTo(390, 246); g.lineTo(390, 222); g.lineTo(800, 78); g.lineTo(1210, 222); g.lineTo(1210, 246); g.fill();
      hole(g, () => {
        g.lineWidth = 3; g.beginPath(); g.moveTo(490, 214); g.lineTo(800, 106); g.lineTo(1110, 214); g.closePath(); g.stroke();
        g.font = `78px ${FONT}`; g.textAlign = 'center'; g.fillText('TEATRO DELLA BORA', 800, 520);
        for (let i = 0; i < 6; i++) { const x = 500 + i * 120; g.fillRect(x - 13, 268, 2.4, 164); g.fillRect(x + 11, 268, 2.4, 164); g.fillRect(x - 18, 262, 36, 3); if (i < 5) { g.lineWidth = 2; g.beginPath(); g.moveTo(x + 32, 430); g.lineTo(x + 32, 318); g.arc(x + 60, 318, 28, Math.PI, 0); g.lineTo(x + 88, 430); g.stroke(); } }
        g.fillRect(500, 446, 600, 2.4); g.fillRect(500, 536, 600, 2.4);
      });
    });
    // Its doors are red too.
    for (const s of [-1, 1]) { const x = (v: number): number => 800 + s * v; piece(c, new Path2D(`M${x(3)} 572H${x(110)}V776H${x(3)}Z`), { ...card(NIGHT, 1), col: '#7c1f28', edge: '#c8565a' }, 1); c.strokeStyle = '#4a1220'; c.lineWidth = 3; c.strokeRect(Math.min(x(18), x(96)), 590, 78, 170); }
  });
  plane(c, cam, 1, () => {
    sheet(c, 'quai2', { paper: NIGHT, depth: 0.92, light: [800, 780], reach: 900, ...WIDE }, (g) => { g.fillRect(-200, 776, 2000, 400); hole(g, () => { g.lineWidth = 2; for (let r = 0; r < 4; r++) for (let i = -2; i < 24; i++) g.strokeRect(-200 + i * (90 + r * 16) + (r % 2) * 44, 784 + r * 28, 90 + r * 16, 28); }); for (const x of [180, 1420]) g.fill(shape(`M${x - 22} 800V762C${x - 34} 756 ${x - 30} 736 ${x} 736C${x + 30} 736 ${x + 34} 756 ${x + 22} 762V800Z`)); });
    // Under the door, a light. It moves.
    const x = 800 + Math.sin(t * 0.7) * 70;
    fill(c, '#ffe9b4', 692, 773, 216, 6);
    glow(c, x, 780, 280, '255,206,120', 1, 0.42);
    c.save();
    c.globalCompositeOperation = 'screen';
    for (let i = 0; i < 16; i++) fill(c, `rgba(255,206,120,${0.34 - i * 0.018})`, x - 90 + hash(i) * 40 + Math.sin(t * 2 + i) * 8, 788 + i * 7, 130 - i * 3, 3);
    c.restore();
    const w = span(u, 0.2, 3.2);
    const k = card(NIGHT, 1, 0.8, -0.6, 0.62);
    const sx = mix(-240, 330, w);
    figure(c, 'suzanne', sx, 878, 1.5, k, { t, walk: w < 1 ? age * 8 : 0, near: [40, -132], nod: -0.06 });
    umbrella(c, k, sx + 70, 702, 1.5, t, { open: false, a: -0.12 });
    lamp(c, k, { x: mix(-60, 520, w), y: 880 - Math.abs(Math.sin(w * 24)) * 6 * (w < 1 ? 1 : 0), s: 3, head: -0.14, legs: [w < 1 ? Math.sin(w * 48) * 0.6 : 0.09, w < 1 ? -Math.sin(w * 48) * 0.6 : -0.09], arms: [0.3, -0.24 - span(u, 3.2, 4) * 1.2], key: t });
  });
  press(c, 0.7);
  veil(c, 1 - span(u, 0, 0.6));
}

function train(c: C, t: number, u: number): void {
  // Outside: night, and lamps going by.
  lit(c, NIGHT, 1180, 330, 900, 0.7);
  for (let q = 0; q < 2; q++) { c.fillStyle = tone(NIGHT, 0.62 + q * 0.16); for (let i = 0; i < 9; i++) { const x = 1700 - ((t * (120 + q * 160) + i * 260) % 2300); c.beginPath(); c.moveTo(x - 60, 660); c.lineTo(x + 160, 470 + q * 50 - hash(i + q * 9) * 90); c.lineTo(x + 420, 660); c.fill(); } }
  for (let i = 0; i < 4; i++) { const x = 1900 - ((t * 1500 + i * 720) % 2900); glow(c, x, 330, 210, '255,216,140', 0.9); c.fillStyle = tone(NIGHT, 0.95); c.fillRect(x - 5, 330, 10, 420); c.fill(new Path2D(`M${x - 28} 326L${x} 300L${x + 28} 326Z`)); fill(c, '#fff0bc', x - 16, 326, 32, 26); }
  rain(c, t * 1.6, 0, 1900, 120, 700, 120, 0.4, 0.9);
  const jog = Math.sin(t * 19) * 1.6 + Math.sin(t * 7) * 1.4;
  c.save();
  c.translate(0, jog);
  sheet(c, 'wagon0', { paper: AMBER, depth: 0.76, light: [900, 560], reach: 1000, ...WIDE }, (g) => {
    g.fillRect(-200, -100, 2000, 1100);
    hole(g, () => {
      for (const x of [110, 870]) { g.beginPath(); g.roundRect(x, 124, 630, 496, 26); g.fill(); }
      g.lineWidth = 3;
      for (const x of [94, 854]) { g.beginPath(); g.roundRect(x, 108, 662, 528, 34); g.stroke(); }
      for (let i = 0; i < 9; i++) g.strokeRect(-190 + i * 224, 690, 196, 170);
      g.fillRect(-200, 70, 2000, 3);
    });
    // The luggage net.
    g.lineWidth = 2; for (let i = 0; i < 40; i++) { g.beginPath(); g.moveTo(-60 + i * 46, 0); g.lineTo(-20 + i * 46, 60); g.moveTo(-20 + i * 46, 0); g.lineTo(-60 + i * 46, 60); g.stroke(); }
  });
  for (const x of [118, 640, 878, 1400]) drape(c, GREEN, x, x + 92, 116, 624, 3, 0.74, { light: 900, sway: () => Math.sin(t * 2.3) * 5 });
  // A little table, a ticket; her, and the lamp that looks out.
  const k = card(AMBER, 1, 0.9, -0.5, 0.62);
  glow(c, 960, 560, 560, '255,206,120', 0.62);
  piece(c, shape('M0 960C10 640 30 520 90 470C150 440 220 450 240 500L250 960Z'), { ...k, col: tone(RED, 0.8), edge: tone(RED, 0.4) }, 1);
  figure(c, 'suzanne', 372, 1268, 3.3, k, { t: t * 0.8, nod: 0.02, near: [66, -156], far: [58, -150], hands: ['rest', 'rest'], talk: u > 2.6 && u < 3.4 });
  piece(c, shape('M680 716H1240V738H680ZM940 738H980V960H940Z'), k, 1);
  piece(c, shape('M1100 706L1180 696L1186 712L1106 716ZM1112 709L1140 705.500V707.500L1112 711Z'), { ...k, col: '#e8d2a0' }, 1);
  lamp(c, k, { x: 950, y: 790, s: 4, legs: [-1.45, -1.62], arms: [0.5, -0.4], head: -0.22 + Math.sin(t * 1.1) * 0.05, key: 0.7, halo: false });
  c.restore();
  press(c, 0.66);
  veil(c, 1 - span(u, 0, 0.7));
  veil(c, span(u, 4, 4.4));
}
