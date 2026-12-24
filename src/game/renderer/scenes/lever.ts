// The first minute of the game, without a word: a cupboard, a bulb, four people who hope, a curtain. 21 s.

import { blend } from '../brush';
import { beam, clamp, dust, glow, H, hash, mix, span, TAU, veil, type C } from '../stagecraft';
import { AMBER, card, DUSK, hole, lamp, lit, NIGHT, press, sheet, shape, piece, tone, type Card } from './cut';
import { armOf, figure } from './figures';
import { balconies, drape, plane, planks, RED, row, valance, WIDE, type Cam } from './house';

export const LEVER = 21;

export function lever(c: C, t: number, age: number): void {
  if (age < 6) store(c, t, age);
  else if (age < 11.6) faces(c, t, age - 6);
  else if (age < 15.6) feet(c, t, age - 11.6);
  else curtain(c, t, age - 15.6);
}

/** A number on a string. */
export function tag(c: C, k: Card, x: number, y: number, s: number, text: string, a: number, bright: number): void {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.scale(s, s);
  c.strokeStyle = k.edge;
  c.lineWidth = 0.9;
  c.beginPath();
  c.moveTo(0, -24);
  c.lineTo(0, -8);
  c.stroke();
  const paper = { ...k, col: blend(k.col, '#f6e6c0', bright) };
  piece(c, shape('M-9 -13H9L15 -6V17H-15V-6ZM-2 -8A2 2 0 1 0 2 -8A2 2 0 1 0 -2 -8Z'), paper, s);
  c.fillStyle = blend(k.col, '#120810', 0.7);
  c.font = '20px "League Gothic", sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, 0, 6.5);
  c.restore();
}

/** Them, hung by the neck, each with a number. */
function hung(c: C, t: number, k: Card, y: number, s: number, x0: number, step: number, n: number, first: number, skip: number, warm: number): void {
  for (let i = 0; i < n; i++) {
    const x = x0 + i * step;
    if (i === skip) continue;
    c.save();
    c.translate(x, 60);
    c.rotate(Math.sin(t * 0.7 + i * 1.9) * 0.022);
    c.strokeStyle = k.edge;
    c.globalAlpha = 0.6;
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, y - 60 - 76 * s);
    c.stroke();
    c.globalAlpha = 1;
    lamp(c, k, { x: 0, y: y - 60, s, on: 0, limp: true, gold: false, head: 0.42 + hash(i) * 0.22, key: 0.3 + hash(i + 1) });
    tag(c, k, 24 * s, y - 60 - 26 * s, s * 0.42, String(first + i), Math.sin(t * 0.9 + i) * 0.08, 0.16 + warm * 0.5);
    c.restore();
  }
}

/** A hand feels its way along the row, and screws in a bulb. */
function store(c: C, t: number, u: number): void {
  const on = u < 4.1 ? 0 : u < 4.24 ? 0.7 : u < 4.5 ? 0.06 : u < 4.6 ? 0.9 : u < 4.86 ? 0.2 : 1;
  const push = span(u, 0, 5.6);
  const cam: Cam = { x: mix(700, 836, push), y: mix(430, 510, push), z: mix(1.04, 1.46, push) };
  lit(c, NIGHT, 1180, 380, 980, 0.72);
  plane(c, cam, 0.3, () => sheet(c, 'store0', { paper: NIGHT, depth: 0.52, light: [1180, 380], ...WIDE }, (g) => {
    // A wall of planks, with the light of the corridor between them.
    for (let i = 0; i < 15; i++) { const x = -200 + i * 138; g.save(); g.translate(x, 0); g.rotate((hash(i) - 0.5) * 0.012); g.fillRect(0, -120, 131 + hash(i + 3) * 5, 1140); g.restore(); }
    hole(g, () => { for (let i = 0; i < 15; i++) { g.beginPath(); g.ellipse(-140 + i * 138 + hash(i) * 50, 120 + hash(i + 7) * 600, 5, 8, 0.2, 0, TAU); g.fill(); } });
  }));
  plane(c, cam, 0.55, () => {
    sheet(c, 'store1', { paper: NIGHT, depth: 0.7, light: [1180, 380], ...WIDE }, (g) => { g.fillRect(-200, 34, 2000, 26); for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(-160 + i * 240, 60); g.lineTo(-100 + i * 240, 60); g.lineTo(-160 + i * 240, 130); g.fill(); g.fillRect(-172 + i * 240, -100, 14, 1100); } });
    hung(c, t, card(NIGHT, 0.76, 0.6, -0.7, 0.3), 566, 2.3, -90, 168, 12, 9, -1, on * 0.3);
  });
  if (on) glow(c, 830, 470, 760, '255,198,104', 0.7 * on);
  plane(c, cam, 1, () => {
    const cold = card(NIGHT, 0.93, 0.6, -0.7, 0.4);
    const k: Card = { ...cold, edge: blend(cold.edge, '#ffb85a', on) };
    hung(c, t + 4, k, 752, 4.1, 20, 272, 7, 2, 3, on);
    // Number 1: she wakes for the first time.
    c.strokeStyle = k.edge;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(836, 60);
    c.lineTo(836, 420);
    c.stroke();
    const wake = span(u, 4.9, 5.6);
    lamp(c, { ...k, dx: 0, dy: -1 }, { x: 836, y: 756, s: 4.4, on, limp: true, head: 0.5 - wake * 0.66, key: 0.4 });
    tag(c, k, 948, 650, 1.9, '1', Math.sin(t * 1.3) * 0.06, 0.3 + on * 0.6);
    // The hand arrives, turns the bulb, leaves.
    const i = span(u, 1.5, 2.6);
    const o = span(u, 4.3, 5.2);
    const twist = u > 2.7 && u < 4 ? Math.sin((u - 2.7) * 9.6) * 0.24 : 0;
    if (i > 0 && o < 1) armOf(c, { ...k, col: tone(NIGHT, 1) }, 934 + (1 - i) * 800 + o * 800, 596 + (1 - i) * 170 + o * 130, Math.PI + 0.24 + twist, 5, 'pinch', { flip: -1, length: 260 });
  });
  dust(c, t, 50, 300, 100, 1000, 700, on ? 0.7 : 0.2, on ? '255,226,170' : '200,220,240');
  press(c, on > 0.5 ? 0.62 : 0.84, 820, 480);
  veil(c, 1 - span(u, 0, 0.9));
  veil(c, span(u, 5.75, 6));
}

/** What she sees first: four people who hope, bent over her light. */
function faces(c: C, t: number, u: number): void {
  // Her light comes and goes before it holds.
  const on = u < 0.3 ? u / 0.3 : u < 0.42 ? 0.3 : 1;
  const cam: Cam = { x: 800, y: 450, z: 1 + u * 0.012 };
  lit(c, AMBER, 800, 480, 1000, 0.86);
  const rays = (g: C, n: number, r0: number, w: number): void => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + hash(i) * 0.12; g.beginPath(); g.moveTo(800 + Math.cos(a - w) * r0, 480 + Math.sin(a - w) * r0); g.lineTo(800 + Math.cos(a - w * 0.7) * 1600, 480 + Math.sin(a - w * 0.7) * 1600); g.lineTo(800 + Math.cos(a + w * 0.7) * 1600, 480 + Math.sin(a + w * 0.7) * 1600); g.lineTo(800 + Math.cos(a + w) * r0, 480 + Math.sin(a + w) * r0); g.fill(); } };
  // The flies overhead: ropes and catwalks that all go away from her.
  plane(c, cam, 0.4, () => sheet(c, 'flies0', { paper: AMBER, depth: 0.36, light: [800, 480], ...WIDE }, (g) => rays(g, 26, 420, 0.035)));
  plane(c, cam, 0.7, () => sheet(c, 'flies1', { paper: AMBER, depth: 0.52, light: [800, 480], ...WIDE }, (g) => {
    rays(g, 11, 560, 0.05);
    g.lineWidth = 44;
    for (const r of [640, 860]) { g.beginPath(); for (let i = 0; i <= 11; i++) { const a = (i / 11) * TAU + 0.05; g.lineTo(800 + Math.cos(a) * r, 480 + Math.sin(a) * r); } g.stroke(); }
  }));
  glow(c, 800, 490, 760, '255,220,146', 0.5 * on);
  glow(c, 800, 490, 330, '255,240,200', 0.5 * on);
  const come = (at: number): number => 1 - Math.pow(1 - clamp((u - at) / 0.75), 3);
  const nod = (k: number): number => Math.sin(t * 1.3 + k) * 6;
  // Feet far out of the picture: only what leans in is seen.
  const at = (who: 'anselme' | 'pelagie' | 'miette' | 'falot', k: number, x: number, y: number, a: number, s: number, facing: 1 | -1, from: readonly [number, number], o: Parameters<typeof figure>[6]): void => {
    const q = come(k);
    if (q <= 0) return;
    c.save();
    c.translate(x + from[0] * (1 - q), y + from[1] * (1 - q) + nod(k));
    c.rotate(a);
    const neck = { anselme: 262, pelagie: 250, falot: 236, miette: 140 }[who];
    const light = card(AMBER, 0.99, facing * Math.cos(a) * 0.8, -Math.sin(a) * facing - 0.3, 0.66);
    figure(c, who, 0, neck * s, s, light, { facing, t, bust: true, props: false, ...o });
    c.restore();
  };
  at('falot', 1.3, 1300, 250, -0.5, 3.1, -1, [560, -260], { nod: -0.12, near: [78, -196], hands: ['open', 'rest'] });
  at('anselme', 0.35, 262, 236, 0.5, 3.3, 1, [-560, -260], { nod: 0.2, near: [86, -190], hands: ['open', 'rest'], talk: u > 4 && u < 4.8 });
  at('miette', 2, 420, 760, 0.16, 4.1, 1, [-260, 560], { nod: -0.42, near: [40, -100], hands: ['rest', 'rest'] });
  at('pelagie', 0.8, 1200, 800, -0.2, 3.1, -1, [420, 460], { nod: -0.3, near: [70, -200], hands: ['open', 'rest'] });
  dust(c, t, 60, 300, 100, 1000, 700, 0.9, '255,246,214');
  // The edge of her own shade, up there.
  c.fillStyle = tone(AMBER, 0.98);
  c.beginPath();
  c.moveTo(-20, -20);
  c.lineTo(1620, -20);
  c.lineTo(1620, 44);
  c.quadraticCurveTo(800, 2 + Math.sin(t) * 3, -20, 44);
  c.fill();
  c.strokeStyle = '#ffcf6a';
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(-20, 46);
  c.quadraticCurveTo(800, 4 + Math.sin(t) * 3, 1620, 46);
  c.stroke();
  press(c, 0.5, 800, 480);
  veil(c, 1 - on * 0.98);
  veil(c, span(u, 5.3, 5.6));
}

/** The strings go tight. She is on her feet; a last pin. */
function feet(c: C, t: number, u: number): void {
  const up = clamp((u - 0.7) / 0.7);
  const e = 1 - Math.pow(1 - up, 3) * Math.cos(up * 6);
  const cam: Cam = { x: 760 + u * 26, y: 470, z: 1.04 + u * 0.014 };
  lit(c, AMBER, 1420, 520, 1300, 0.92);
  plane(c, cam, 0.35, () => sheet(c, 'wing0', { paper: DUSK, depth: 0.52, light: [1420, 520], ...WIDE }, (g) => {
    g.fillRect(-200, 690, 2000, 400);
    // The backs of the sets, leaning one on the other.
    for (let i = 0; i < 6; i++) { const x = -120 + i * 262; const h = 560 - (i % 3) * 60; g.fillRect(x, 700 - h, 236, h); hole(g, () => { for (const [a, b] of [[0.06, 0.46], [0.54, 0.94]]) { g.beginPath(); g.moveTo(x + 18, 700 - h + h * a); g.lineTo(x + 218, 700 - h + h * a); g.lineTo(x + 218, 700 - h + h * b - 16); g.fill(); g.beginPath(); g.moveTo(x + 18, 700 - h + h * a + 16); g.lineTo(x + 204, 700 - h + h * b); g.lineTo(x + 18, 700 - h + h * b); g.fill(); } }); }
  }));
  plane(c, cam, 0.65, () => sheet(c, 'wing1', { paper: DUSK, depth: 0.74, light: [1420, 520], ...WIDE }, (g) => {
    g.fillRect(-200, 742, 2000, 400);
    for (let i = 0; i < 13; i++) { const x = -120 + i * 112; g.fillRect(x, -100, 5, 560 + hash(i) * 180); g.beginPath(); g.ellipse(x + 2, 470 + hash(i) * 180, 13, 20, 0, 0, TAU); g.fill(); }
    // Counterweights, and a ladder.
    for (let i = 0; i < 4; i++) g.fillRect(40 + i * 8, 700 - i * 26, 90 - i * 14, 22);
    g.fillRect(1030, -100, 9, 860); g.fillRect(1092, -100, 9, 860); for (let i = 0; i < 16; i++) g.fillRect(1030, -40 + i * 52, 66, 7);
  }));
  beam(c, 1460, 520, 90, 520, 900, 420, '255,214,140', 0.5);
  plane(c, cam, 1, () => {
    sheet(c, 'wing2', { paper: DUSK, depth: 0.9, light: [1420, 700], ...WIDE }, (g) => planks(g, 792, 1000, 1300, 200));
    glow(c, 1330, 800, 560, '255,204,120', 0.6, 0.18);
    drape(c, RED, 1330, 1840, -120, 846, 7, 0.72, { light: 1300, sway: (q) => Math.sin(t * 1.1 + q * 8) * 7, hem: true });
    const k = card(DUSK, 1, 0.9, -0.5, 0.6);
    figure(c, 'anselme', 1130, 862, 1.62, k, { facing: -1, t, nod: 0.12, talk: u > 2 && u < 2.8 });
    // The prompter's hatch, in the floor.
    hatch(c, 258, 866, 1.7, k, t, -0.1);
    lamp(c, k, { x: 780, y: 862 + (1 - e) * 40, s: 4, on: 1, strings: 560 * clamp(u * 2.4), limp: e < 0.5, lean: (1 - e) * 0.5, head: 0.5 - e * 0.64, arms: [0.3 + (1 - Math.min(1, e)) * 0.7, -0.24 - (1 - Math.min(1, e)) * 0.7], key: t * 0.8 });
    figure(c, 'pelagie', 556, 866, 1.62, k, { facing: 1, t, nod: 0.24, lean: 0.06, near: [84, -150 + Math.sin(t * 3) * 5] });
  });
  dust(c, t, 40, 400, 100, 1100, 700, 0.7);
  press(c, 0.66, 860, 480);
  veil(c, 1 - span(u, 0, 0.25));
  veil(c, span(u, 3.75, 4));
}

/** Miette, up to the shoulders in the stage, under her shell. (x, y): the floor. */
export function hatch(c: C, x: number, y: number, s: number, k: Card, t: number, nod = 0, talk = false, facing: 1 | -1 = 1): void {
  c.save();
  c.translate(x, y);
  c.scale(s * facing, s);
  const q = facing === 1 ? k : { ...k, dx: -k.dx };
  piece(c, shape('M-66 4C-74 -60 -40 -104 10 -100C-10 -84 -20 -50 -16 4ZM-58 -4C-58 -52 -40 -82 -14 -92C-34 -74 -44 -44 -44 -4ZM-38 -4C-38 -40 -28 -70 -12 -84C-24 -60 -26 -34 -24 -4Z'), q, s);
  c.beginPath();
  c.rect(-200, -300, 400, 304);
  c.clip();
  figure(c, 'miette', 12, 48, 1, q, { bust: true, t, nod, talk });
  c.restore();
  c.save();
  c.translate(x, y);
  c.scale(s * facing, s);
  piece(c, shape('M-74 0H66L72 10H-80Z'), q, s);
  c.restore();
}

/** Behind the curtain. Then it is no longer there. */
function curtain(c: C, t: number, u: number): void {
  const open = clamp((u - 2) / 1.7);
  const o = open * open * (3 - 2 * open);
  const cam: Cam = { x: 800, y: 460, z: 1 + span(u, 0, 5.4) * 0.12 };
  lit(c, AMBER, 800, 400, 1150, 0.8);
  if (o > 0) {
    // Out there: gold, dust, and a great many people.
    balconies(c, cam, AMBER, 'levee');
    plane(c, cam, 0.95, () => sheet(c, 'parterre', { paper: AMBER, depth: 0.82, light: [800, 400], ...WIDE }, (g) => { row(g, -190, 1800, () => 652, 1.2, 501); row(g, -230, 1800, () => 716, 1.4, 541); }));
    for (let i = 0; i < 3; i++) beam(c, 240 + i * 560, -60, 24, 800, 800, 260, '255,232,170', 0.5 * o);
  } else { c.fillStyle = tone(RED, 0.95); c.fillRect(0, 0, 1600, H); }
  plane(c, cam, 1.1, () => {
    sheet(c, 'plateau', { paper: AMBER, depth: 0.84, light: [800, 600], ...WIDE }, (g) => planks(g, 742, 1000, 800, 160));
    glow(c, 800, 752, 760, '255,206,120', 0.36 + o * 0.6, 0.3);
    const sway = (q: number): number => Math.sin(t * 1.1 + q * 7) * 7 + Math.sin(open * 9 + q * 5) * 30 * (open > 0 && open < 1 ? 1 : 0);
    const shift = o * 880;
    drape(c, RED, -140 - shift * 0.5, 808 - shift, -120, 742, 13, 0.6 - o * 0.06, { sway, hem: true });
    drape(c, RED, 792 + shift, 1740 + shift * 0.5, -120, 742, 13, 0.6 - o * 0.06, { sway, hem: true });
    if (o < 0.05) { c.fillStyle = 'rgba(255,230,170,0.95)'; c.fillRect(-200, 757, 2000, 3); glow(c, 800, 760, 900, '255,206,120', 0.7, 0.07); }
    sheet(c, 'lambrequin', { paper: RED, depth: 0.78, light: [800, 500], ...WIDE, h: 420 }, (g) => valance(g, 60, 90, 11));
    // Her shadow comes back towards us.
    c.save();
    c.globalAlpha = 0.25 + o * 0.5;
    c.translate(800, 838);
    c.scale(1, 0.5 + o * 0.6);
    c.fillStyle = '#12070c';
    c.fill(shape('M-17 0H17L36 118L92 126C70 224 -70 224 -92 126L-36 118Z'));
    c.restore();
    const bow = span(u, 1.1, 1.7) * (1 - span(u, 3.5, 4.1));
    lamp(c, card(AMBER, 0.98, 0, -1, 0.7), { x: 800, y: 842, s: 3.5, strings: 900, head: -0.05 + bow * 0.1 - o * 0.2, arms: [0.3 + o * 0.7, -0.24 - o * 0.7], key: t * 0.8 });
    figure(c, 'anselme', 250 - o * 60, 872, 1.5, card(AMBER, 1, 0.8, -0.5, 0.6), { facing: 1, t, nod: 0.05, talk: u > 1.5 && u < 1.95, near: [66, -196 - span(u, 1.3, 1.7) * 60] });
  });
  dust(c, t, 90, 200, 60, 1200, 700, 0.2 + o * 0.8, '255,240,200');
  press(c, 0.72 - o * 0.25, 800, 500);
  veil(c, 1 - span(u, 0, 0.4));
  // The light takes everything; then it is dark, and somebody knocks.
  veil(c, span(u, 3.7, 4.7), '255,240,206');
  veil(c, span(u, 4.7, 5.3), '6,4,8');
}
