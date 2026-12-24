// The ghost light: the lamp one leaves in the middle of the stage. How she was left, and how she got her arms.

import { Brush, blend } from '../brush';
import { beam, clamp, dust, ease, fill, FONT, glow, H, HAND, hash, mat, mix, shades, span, still, strokes, TAU, veil, vignette, W, type C } from '../stagecraft';
import { AMBER, card, DUSK, hole, lamp, lit, piece, press, shape, sheet, tone, type Card } from './cut';
import { armOf, figure, type Who } from './figures';
import { drape, plane, planks, RED, valance, WIDE, type Cam } from './house';

const FLOOR = 668;
/** The empty stage, down to its brick wall, in three sheets. */
function bare(c: C, cam: Cam): void {
  lit(c, AMBER, 800, 420, 900, 0.84);
  plane(c, cam, 0.35, () => sheet(c, 'bare0', { paper: DUSK, depth: 0.5, light: [800, 420], ...WIDE }, (g) => {
    // Brick: the light goes through the joints.
    g.fillRect(-200, -100, 2000, 1100);
    hole(g, () => {
      g.lineWidth = 1.7;
      g.globalAlpha = 0.5;
      for (let r = 0; r < 24; r++) {
        g.beginPath(); g.moveTo(-200, -100 + r * 33); g.lineTo(1800, -100 + r * 33); g.stroke();
        for (let i = 0; i < 26; i++) { const x = -200 + i * 80 + (r % 2) * 40; g.beginPath(); g.moveTo(x, -100 + r * 33); g.lineTo(x, -67 + r * 33); g.stroke(); }
      }
      g.globalAlpha = 1;
      g.fillRect(1042, 92, 164, 226);
    });
  }));
}
function flats(c: C, cam: Cam): void {
  plane(c, cam, 0.6, () => sheet(c, 'bare1', { paper: DUSK, depth: 0.68, light: [800, 420], ...WIDE }, (g) => {
    g.fillRect(-200, FLOOR, 2000, 500);
    g.fillRect(404, -100, 10, 800); g.fillRect(470, -100, 10, 800);
    for (let i = 0; i < 15; i++) g.fillRect(404, -40 + i * 50, 72, 7);
    for (const [x, w, h, a] of [[236, 200, 400, 0.02], [1180, 170, 300, -0.03], [1310, 210, 420, 0.02]] as const) {
      g.save(); g.translate(x, FLOOR + 6); g.rotate(a); g.fillRect(0, -h, w, h);
      hole(g, () => { for (const q of [0.05, 0.53]) { g.beginPath(); g.moveTo(14, -h + h * q); g.lineTo(w - 14, -h + h * q); g.lineTo(w - 14, -h + h * (q + 0.42) - 14); g.fill(); g.beginPath(); g.moveTo(14, -h + h * q + 14); g.lineTo(w - 26, -h + h * (q + 0.42)); g.lineTo(14, -h + h * (q + 0.42)); g.fill(); } });
      g.restore();
    }
  }));
}
function front(c: C, cam: Cam, t: number): void {
  plane(c, cam, 1.12, () => {
    const o = { light: 800, sway: (q: number): number => Math.sin(t * 0.6 + q * 6) * 3, hem: true };
    drape(c, RED, -260, 232, -120, 806, 6, 0.82, o);
    drape(c, RED, 1368, 1860, -120, 806, 6, 0.82, o);
    sheet(c, 'bare9', { paper: RED, depth: 0.9, light: [800, 460], ...WIDE, h: 380 }, (g) => valance(g, 34, 92, 9));
  });
}

/** A bulb in its cage, on a rod: feet at (800, 806). */
function lampStand(c: C, k: Card, on: number, t: number): void {
  const f = on * (0.95 + 0.05 * Math.sin(t * 13) * Math.sin(t * 5));
  // The shadow it throws is hers.
  c.save();
  c.globalAlpha = 0.6 * on;
  c.translate(800, 800);
  c.transform(1.5, 0, 1.25, 0.46, 0, 0);
  c.fillStyle = '#0b0610';
  c.fill(shape('M-26 0H-10L-8 92H8L10 0H26L30 96L24 176H16V196H78C78 250 40 276 15 280V306H-15V280C-40 276 -78 250 -78 196H-16V176H-24L-30 96Z'));
  c.restore();
  glow(c, 800, 400, 380, '255,214,130', 0.95 * f);
  piece(c, shape('M716 806C730 790 780 784 792 780L795 460H805L808 780C820 784 870 790 884 806Z'), k, 1);
  piece(c, shape('M786 610H814V622H786ZM782 440H818L812 466H788Z'), k, 1);
  c.fillStyle = blend('#5a4430', '#fffae4', on);
  c.beginPath();
  c.moveTo(787, 442); c.bezierCurveTo(786, 424, 766, 414, 766, 388); c.bezierCurveTo(766, 340, 834, 340, 834, 388); c.bezierCurveTo(834, 414, 814, 424, 813, 442);
  c.fill();
  c.strokeStyle = on > 0.3 ? '#f0912a' : '#2c1a20';
  c.lineWidth = 4;
  c.lineJoin = 'round';
  c.beginPath();
  for (const [x, y] of [[790, 440], [790, 402], [796, 390], [800, 402], [804, 390], [810, 402], [810, 440]]) c.lineTo(x, y);
  c.stroke();
  c.strokeStyle = k.col;
  c.lineWidth = 4;
  for (const w of [0.5, 25, 47]) { c.beginPath(); c.ellipse(800, 390, w, 58, 0, 0, TAU); c.stroke(); }
  for (const [y, w] of [[366, 43], [408, 45]]) { c.beginPath(); c.ellipse(800, y, w, 7, 0, 0, TAU); c.stroke(); }
}

/** What the window shows: seasons, forty of them. */
function outside(c: C, years: number, t: number): void {
  const day = Math.max(0, Math.sin(years * TAU * 1.5));
  const season = Math.floor((years % 1) * 4);
  c.save();
  c.beginPath();
  c.rect(1034, 84, 180, 242);
  c.clip();
  fill(c, shades(c, 0, 84, 0, 326, [[0, blend('#16244a', '#8fc2de', day)], [1, blend('#2f4a78', '#ffe2a6', day)]]), 1034, 84, 180, 242);
  // A branch: bare, green, red, bare.
  c.strokeStyle = '#1a1226';
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(1214, 220); c.quadraticCurveTo(1150, 190, 1080, 210); c.moveTo(1160, 198); c.quadraticCurveTo(1130, 160, 1100, 150);
  c.stroke();
  if (season === 1 || season === 2) { c.fillStyle = season === 1 ? '#3f7a5c' : '#d2622a'; for (let i = 0; i < 16; i++) { c.beginPath(); c.ellipse(1084 + hash(i) * 120, 150 + hash(i + 4) * 70, 11, 7, hash(i) * 3, 0, TAU); c.fill(); } }
  for (let i = 0; i < 26; i++) {
    const x = 1034 + ((hash(i) * 180 + t * (season === 1 ? 0 : 14)) % 180);
    const y = 84 + ((hash(i + 0.5) * 242 + t * [60, 0, 90, 260][season]) % 242);
    c.fillStyle = ['#ffffff', 'rgba(0,0,0,0)', '#d9772c', 'rgba(210,230,246,0.8)'][season];
    if (season === 3) c.fillRect(x, y, 1.6, 15);
    else { c.beginPath(); c.ellipse(x, y, season ? 5 : 3, season ? 2.6 : 3, t + i, 0, TAU); c.fill(); }
  }
  c.restore();
}
const bars = (c: C): void => { c.fillStyle = tone(DUSK, 0.62); for (const x of [1076, 1120, 1164]) c.fillRect(x, 84, 7, 242); };

/** Everybody leaves, one after the other. Nobody puts it out. Then the years go by the window. 11 s. */
export function ghostLight(c: C, t: number, age: number): void {
  const push = span(age, 0, 11);
  const years = age < 4.6 ? 0.86 : 0.86 + (age - 4.6) ** 1.8 * 0.36;
  const cam: Cam = { x: 800, y: 450 + push * 20, z: 1.02 + push * 0.14 };
  const k = card(DUSK, 1, 0, -0.9, 0.6);
  bare(c, cam);
  plane(c, cam, 0.35, () => { outside(c, years, t); bars(c); });
  const day = Math.max(0, Math.sin(years * TAU * 1.5));
  if (day > 0) beam(c, 1120, 205, 80, 800, 860, 190, '255,230,180', 0.4 * day);
  flats(c, cam);
  plane(c, cam, 0.9, () => {
    sheet(c, 'bare2', { paper: DUSK, depth: 0.84, light: [800, 640], ...WIDE }, (g) => planks(g, 728, 1000, 800, 200));
    glow(c, 800, 800, 620, '255,206,120', 0.5, 0.24);
    // Two chairs. After some time, two sheets with chairs under them.
    const d = span(age, 5, 6.4);
    for (const [x, s] of [[1170, 1.2], [1290, 1]] as const) {
      c.save();
      c.translate(x, 790);
      c.scale(s, s);
      piece(c, shape('M-40 0L-34 -58H-40V-68H-34L-30 -150C-20 -162 14 -162 24 -150L26 -68H44V-58H38L42 0H34L28 -56H-26L-32 0ZM-22 -142L-24 -72H18L16 -142C8 -148 -14 -148 -22 -142Z'), k, s);
      if (d > 0) { c.translate(0, (1 - d) * -300); c.globalAlpha = d; piece(c, shape('M-58 6C-46 -40 -46 -100 -38 -152C-20 -172 14 -172 30 -152C36 -110 48 -74 54 -60C52 -30 58 -10 62 6L44 -2L30 8L12 -2L-6 8L-24 -2L-40 8Z'), { ...k, col: tone(DUSK, 0.36), edge: tone(DUSK, 0) }, s); c.strokeStyle = tone(DUSK, 0.52); c.lineWidth = 2.4; c.beginPath(); c.moveTo(-24, -140); c.quadraticCurveTo(-30, -60, -26, -6); c.moveTo(4, -148); c.quadraticCurveTo(8, -70, 10, -6); c.moveTo(24, -120); c.quadraticCurveTo(30, -60, 42, -6); c.stroke(); }
      c.restore();
    }
    lampStand(c, k, 1, t);
    // They go, and each looks back once.
    const away: readonly (readonly [Who, number, number, 1 | -1, number])[] = [['falot', 0.3, 590, -1, 1.5], ['miette', 1, 960, 1, 1.5], ['pelagie', 1.5, 660, -1, 1.5], ['anselme', 2.4, 940, 1, 1.5]];
    for (const [who, at, x0, dir, s] of away) {
      const u = clamp((age - at) / 3);
      if (u >= 1) continue;
      const back = u > 0.3 && u < 0.5;
      const go = u < 0.3 ? u * 0.8 : u < 0.5 ? 0.24 : 0.24 + (u - 0.5) * 2.2;
      figure(c, who, x0 + dir * go * 760, 846, s, { ...k, dx: -dir * 0.8 }, { facing: back ? (dir === 1 ? -1 : 1) : dir, t, walk: back ? 0 : age * 9 + 0.01, nod: 0.16, props: who === 'falot' });
    }
  });
  front(c, cam, t);
  // Cobwebs
  const web = span(age, 7, 10.5);
  if (web > 0) {
    c.strokeStyle = tone(DUSK, 0.2);
    c.globalAlpha = web * 0.55;
    c.lineWidth = 1.6;
    for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(236, 104); c.lineTo(236 + Math.cos(0.2 + i * 0.24) * 250 * web, 104 + Math.sin(0.2 + i * 0.24) * 250 * web); c.stroke(); }
    for (let r = 1; r < 6; r++) { c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(236 + Math.cos(0.2 + i * 0.24) * r * 43 * web, 104 + Math.sin(0.2 + i * 0.24) * r * 43 * web + (i % 2) * 5); c.stroke(); }
    c.globalAlpha = 1;
  }
  dust(c, t, 80, 300, 160, 1000, 620, 0.3 + push * 0.6);
  press(c, 0.74, 800, 440);
  veil(c, 1 - span(age, 0, 0.5));
}

/** She was given a shade so that nobody would be dazzled; then a body, so that somebody would go on. 8 s. */
export function shadeOn(c: C, t: number, age: number): void {
  const u = age;
  const back = span(u, 4.2, 6.6);
  const cam: Cam = { x: 800, y: mix(410, 474, back), z: mix(1.9, 1.12, back) };
  const k = card(DUSK, 1, 0, -0.9, 0.6);
  bare(c, cam);
  plane(c, cam, 0.35, () => { outside(c, 12.86, t); bars(c); });
  flats(c, cam);
  plane(c, cam, 0.9, () => {
    sheet(c, 'bare2', { paper: DUSK, depth: 0.84, light: [800, 640], ...WIDE }, (g) => planks(g, 728, 1000, 800, 200));
    glow(c, 800, 800, 620, '255,206,120', 0.5, 0.24);
    const made = span(u, 3, 3.6);
    if (u < 3.2) lampStand(c, k, 1, t);
    // The shade stays where it was; the rest hangs under it. Then she comes down, and stands.
    else lamp(c, k, { x: 800, y: mix(632, 836, span(u, 4.3, 5.6)), s: 4.2, strings: 700, limp: u < 5, head: u < 5 ? 0.02 : -0.1 - Math.sin((u - 5) * 2.2) * 0.14, arms: u < 5 ? undefined : [0.3, -0.24 - span(u, 5.4, 6.4) * 1], key: t * 0.6 });
    // The shade comes down between two hands.
    const d = settleTo(clamp((u - 0.7) / 1.5));
    const off = span(u, 2.6, 3.4);
    if (u < 3.2) {
      c.save();
      c.translate(800, 376 - (1 - d) * 330);
      c.scale(4.3, 4.3);
      const g = c.createLinearGradient(0, 2, 0, -22);
      g.addColorStop(0, '#ffcf55'); g.addColorStop(0.55, '#e8a02c'); g.addColorStop(1, '#8f5320');
      c.fillStyle = g;
      c.fill(shape('M-19 0C-17.500 -9 -12 -14.500 -5.600 -16.500L-5 -23H5L5.600 -16.500C12 -14.500 17.500 -9 19 0Q0 3 -19 0Z'));
      c.restore();
    }
    if (off < 1) {
      const y = 356 - (1 - d) * 330 - off * 90;
      const h = { ...k, dx: 0, dy: 0.9 };
      armOf(c, h, 668 - off * 520, y - 26, 0.42, 3.6, 'pinch', { length: 190 });
      armOf(c, h, 932 + off * 520, y - 26, Math.PI - 0.42, 3.6, 'pinch', { length: 190, flip: -1 });
    }
    if (back > 0.2) {
      const a = span(u, 4.8, 6);
      const x = (1 - a) * 420;
      figure(c, 'falot', 330 - x, 846, 1.5, { ...k, dx: 0.8 }, { t, nod: 0.08 });
      figure(c, 'pelagie', 566 - x, 842, 1.45, { ...k, dx: 0.8 }, { t, nod: 0.12, near: [62, -170] });
      figure(c, 'anselme', 1050 + x, 842, 1.5, { ...k, dx: -0.8 }, { facing: -1, t, nod: 0.14 });
      figure(c, 'miette', 1220 + x, 850, 1.6, { ...k, dx: -0.8 }, { facing: -1, t, nod: -0.14 });
    }
    if (made > 0 && made < 1) glow(c, 800, 500, 600, '255,236,190', Math.sin(made * Math.PI) * 0.8);
  });
  front(c, cam, t);
  dust(c, t, 60, 300, 160, 1000, 620, 0.8);
  press(c, 0.76, 800, 440);
  veil(c, 1 - span(age, 0, 0.35));
}
const settleTo = (k: number): number => 1 - Math.pow(1 - k, 3) * Math.cos(k * 5);

/* ---------------------------------------------------------------- the torn page */

const PAGE: readonly string[] = ['SCÈNE DERNIÈRE', '', 'Elle arrive de l’autre côté.', 'Personne n’applaudit : ils sont déjà partis.', 'Elle descend. Elle dit merci.', '', 'La lampe s’éteint.'];

export function tornPage(c: C, t: number, age: number): void {
  still(c, 'desk', (g) => {
    fill(g, shades(g, 0, 0, W, H, [[0, '#5c3c28'], [0.5, '#4a2e20'], [1, '#22141a']]));
    const b = new Brush(g, 'theatre', undefined, 1.8);
    for (let i = 0; i < 6; i++) { b.stroke([-20, i * 160 + 6, 800, i * 160 + 10, 1620, i * 160 + 4], 5, 'rgba(12,5,8,0.6)', 1); for (let k = 0; k < 16; k++) b.stroke([hash(i * 20 + k) * 1500, i * 160 + 20 + hash(i + k * 3) * 120, hash(i * 20 + k) * 1500 + 120, i * 160 + 24 + hash(i + k * 3) * 120, hash(i * 20 + k) * 1500 + 260, i * 160 + 19 + hash(i + k * 3) * 120], 2.4, 'rgba(18,8,8,0.4)'); }
    strokes(g, 0, 0, W, H, '#c08a54', '#120810', 200, 41, 0, 0.12, 2);
    // The manuscript, closed; an inkwell; her glasses.
    g.save(); g.translate(190, 250); g.rotate(-0.16);
    b.solid(mat('#6d2f38'), [-170, -210, 170, -210, 170, 230, -170, 230], { shade: 12, rim: 4 });
    b.solid(mat('#ead8ae'), [-120, -140, 120, -140, 120, -30, -120, -30], { shade: 4 });
    g.fillStyle = '#1b1216'; g.textAlign = 'center'; g.font = `54px ${FONT}`; g.fillText('LA TRAVERSÉE', 0, -72); g.font = `36px ${HAND}`; g.fillText('B. Corvin', 0, -42);
    g.restore();
    b.blob(mat('#1d2340'), [1360, 590, 1372, 572, 1420, 560, 1496, 560, 1540, 572, 1552, 590, 1552, 730, 1536, 748, 1376, 748, 1360, 730], { shade: 20, rim: 7 });
    b.solid(mat('#242c4e'), [1418, 520, 1492, 520, 1496, 564, 1414, 564], { shade: 8, rim: 4 });
    b.egg(mat('#39426c'), 1455, 520, 44, 13, 0, { shade: 3, rim: 3 });
    b.egg(mat('#07060e'), 1455, 521, 32, 8, 0, { shade: 0 });
    b.solid(mat('#ead8ae'), [1386, 620, 1526, 620, 1526, 700, 1386, 700], { shade: 4 });
    g.fillStyle = '#1b1216'; g.textAlign = 'center'; g.font = `46px ${FONT}`; g.fillText('ENCRE', 1456, 676);
    b.stroke([1378, 600, 1376, 730], 7, 'rgba(190,206,255,0.4)', 0.4);
    for (const x of [1330, 1440]) { const p: number[] = []; for (let i = 0; i <= 26; i++) p.push(x + Math.cos((i / 26) * TAU) * 48, 210 + Math.sin((i / 26) * TAU) * 46); b.stroke(p, 13, '#1b1216', 0.95); b.stroke(p, 7, '#d9a441', 0.95); g.fillStyle = 'rgba(220,236,240,0.14)'; g.beginPath(); g.arc(x, 210, 44, 0, TAU); g.fill(); }
    b.stroke([1378, 204, 1385, 196, 1392, 204], 8, '#d9a441', 0.9);
    b.stroke([1488, 204, 1560, 170, 1590, 190], 8, '#d9a441', 0.7);
  });
  const k = clamp(age / 0.9);
  c.save();
  c.translate(800, 450 + (1 - ease(k)) * 760);
  c.rotate(-0.03 + (1 - ease(k)) * 0.42);
  still(c, 'torn', (g) => {
    const edge: number[] = [];
    for (let i = 0; i <= 40; i++) edge.push(-400 + hash(i) * 26 + (i % 7 === 3 ? 18 : 0), -385 + i * 19.6);
    const b = new Brush(g, 'theatre', undefined, 1.2);
    g.save(); g.translate(16, 20); g.fillStyle = 'rgba(8,3,8,0.5)'; g.beginPath(); for (let i = 0; i < edge.length; i += 2) g.lineTo(edge[i], edge[i + 1]); g.lineTo(404, 396); g.lineTo(400, -380); g.fill(); g.restore();
    const p = b.solid(mat('#fbf3dc'), [...edge, 404, 396, 400, -380], { shade: 10 });
    b.inside(p, () => {
      for (let y = -200; y < 390; y += 46) fill(g, 'rgba(60,80,150,0.17)', -400, y, 810, 2);
      fill(g, 'rgba(196,40,28,0.35)', -330, -390, 2.4, 790);
      for (let i = 0; i < edge.length; i += 2) b.dot('#e2d4b0', edge[i] + 4, edge[i + 1], 9, 12);
      // It was folded in four, for years, in a shoe box.
      g.fillStyle = shades(g, 0, -14, 0, 14, [[0, 'rgba(110,70,40,0)'], [0.5, 'rgba(110,70,40,0.22)'], [0.55, 'rgba(255,255,255,0.6)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(-400, -14, 820, 28);
      g.fillStyle = shades(g, -14, 0, 14, 0, [[0, 'rgba(110,70,40,0)'], [0.5, 'rgba(110,70,40,0.2)'], [0.55, 'rgba(255,255,255,0.6)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(-14, -390, 28, 800);
      b.egg(mat('#e6d2a2'), 250, 300, 60, 44, 0.4, { shade: 0, rim: 0, line: 0 });
    });
  }, -430, -410, 870, 850);
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  PAGE.forEach((l, i) => {
    const shown = span(age, 0.9 + i * 0.35, 1.4 + i * 0.35);
    if (!l || shown <= 0) return;
    c.globalAlpha = shown;
    c.fillStyle = i === 6 ? '#c4281c' : '#1b1216';
    c.font = i ? `${i === 6 ? 84 : 40}px ${HAND}` : `74px ${FONT}`;
    c.fillText(l, -300, -268 + i * 92);
  });
  c.globalAlpha = 1;
  // It was struck out, long ago, and very hard.
  const s = clamp((age - 3.9) / 0.3);
  if (s > 0) {
    const b = new Brush(c, 'theatre', undefined, 1);
    b.stroke([-324, 272, -324 + s * 200, 256, -324 + s * 420, 268, -324 + s * 600, 248], 25, '#14101a', 0.5);
    if (age > 4.3) { b.stroke([-300, 292, -80, 272, 250, 262], 13, '#14101a', 0.3); b.dot('#14101a', 316, 262, 9, 7); b.dot('#14101a', 338, 280, 4); }
  }
  c.restore();
  glow(c, 520, 120, 900, '255,206,130', 0.3 + Math.sin(t * 7) * 0.01);
  vignette(c, 0.7);
}

