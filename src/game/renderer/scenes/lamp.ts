// The ghost light: the lamp one leaves in the middle of the stage. How she was left, and how she got her arms.

import { Brush, blend } from '../brush';
import { beam, boards, bricks, camera, clamp, dust, ease, fill, FONT, glow, H, HAND, hash, mat, mix, shades, span, still, strokes, TAU, veil, velvet, vignette, W, type C } from '../stagecraft';
import { arm, nova, person, type Folk } from './actors';

const FLOOR = 640;
function bare(g: C): void {
  fill(g, shades(g, 0, 0, 0, FLOOR, [[0, '#0b0a14'], [1, '#2b2028']]));
  bricks(g, 330, 0, 940, FLOOR, '#5a3a38', 9, 0.8);
  fill(g, shades(g, 0, 0, 0, FLOOR, [[0, 'rgba(8,6,14,0.86)'], [1, 'rgba(8,6,14,0.3)']]));
  const b = new Brush(g, 'theatre', undefined, 1.8);
  // The high window; it is the only thing that knows what year it is.
  b.solid(mat('#2a2028'), [1010, 90, 1190, 90, 1190, 330, 1010, 330], { shade: 8, rim: 3 });
  // Radiator, ladder, flats turned to the wall.
  b.limb(mat('#3a2a20'), [420, 100, 12, 408, 640, 12], { shade: 3 });
  b.limb(mat('#3a2a20'), [490, 100, 12, 500, 640, 12], { shade: 3 });
  for (let i = 0; i < 9; i++) b.limb(mat('#3a2a20'), [417 - i * 1.3, 140 + i * 58, 8, 491 + i, 140 + i * 58, 8], { shade: 2 });
  for (const [x, w, h] of [[560, 190, 380], [690, 150, 300]] as const) {
    b.solid(mat('#4a3626'), [x, FLOOR - h, x + w, FLOOR - h + 14, x + w, FLOOR + 6, x, FLOOR + 10], { shade: 12, rim: 3 });
    b.stroke([x + 6, FLOOR, x + w - 6, FLOOR - h + 20], 13, '#6a4e34', 1);
  }
  boards(g, FLOOR, H, '#5c3a26', 800, 330, 17, 3);
}
const legs = (g: C): void => {
  g.clearRect(0, 0, W, H);
  velvet(g, -60, 250, -10, 760, 5, '#4a1822');
  velvet(g, 1350, 1660, -10, 760, 5, '#4a1822');
  velvet(g, -40, 1640, -60, 96, 15, '#5a1c26', { fringe: true });
};

function lampStand(c: C, on: number, t: number): void {
  const b = new Brush(c, 'theatre', undefined, 1.9);
  // The shadow it throws is hers.
  c.save();
  c.globalAlpha = 0.72 * on;
  c.translate(800, 786);
  c.transform(1.5, 0, 1.35, 0.46, 0, 0);
  c.fillStyle = '#050306';
  c.strokeStyle = '#050306';
  c.lineCap = 'round';
  c.lineWidth = 17;
  c.beginPath();
  for (const s of [-1, 1]) { c.moveTo(s * 16, 90); c.lineTo(s * 20, 0); c.moveTo(s * 20, 150); c.lineTo(s * 52, 96); }
  c.stroke();
  c.fillRect(-26, 84, 52, 84);
  c.beginPath();
  c.arc(0, 200, 78, 0, Math.PI);
  c.closePath();
  c.fill();
  c.fillRect(-15, 270, 30, 28);
  c.fillRect(-26, 164, 52, 38);
  c.restore();
  b.blob(mat('#2a1e20'), [712, 792, 740, 772, 860, 772, 888, 792, 800, 802], { shade: 6, rim: 3 });
  b.limb(mat('#2e2224'), [800, 782, 15, 800, 440, 11], { shade: 4, rim: 3 });
  b.egg(mat('#d9a441'), 800, 600, 11, 9, 0, { shade: 3, rim: 2 });
  bulb(c, 800, 392, 1, on, t);
}

/** A bulb in its cage. */
function bulb(c: C, x: number, y: number, s: number, on: number, t: number): void {
  const b = new Brush(c, 'theatre', undefined, 1.6 / s);
  const f = on * (0.94 + 0.06 * Math.sin(t * 13) * Math.sin(t * 5));
  glow(c, x, y, 330 * s, '255,210,130', 0.95 * f);
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  b.solid(mat('#d9a441'), [-17, 26, 17, 26, 15, 54, -15, 54], { shade: 6, rim: 3 });
  for (const q of [34, 42]) b.stroke([-16, q, 0, q + 3, 16, q], 2.4, '#7a4c1c');
  b.blob([blend('#6e6656', '#fff3cc', on), 'W', 'p'], [-12, 28, -15, 16, -31, -2, -29, -26, 0, -40, 29, -26, 31, -2, 15, 16, 12, 28], { shade: on > 0.5 ? 0 : 6, rim: 0 });
  b.stroke([-9, 22, -9, -6, -4, -16, 0, -4, 4, -16, 9, -6, 9, 22], 3.4, on > 0.3 ? '#ff8a2a' : '#3a2a20', 0.8);
  for (const w of [0.5, 24, 46]) { const p: number[] = []; for (let i = 0; i <= 26; i++) p.push(Math.cos((i / 26) * TAU) * w, -4 + Math.sin((i / 26) * TAU) * 56); b.stroke(p, 3.8, '#241a1c', 0.9); }
  for (const q of [-24, 12]) { const p: number[] = []; for (let i = 0; i <= 26; i++) p.push(Math.cos((i / 26) * TAU) * (q < 0 ? 41 : 44), q + Math.sin((i / 26) * TAU) * 7); b.stroke(p, 3.4, '#241a1c', 0.9); }
  c.restore();
}

/** What the window shows: seasons, forty of them. */
function outside(c: C, years: number, t: number): void {
  const k = years % 1;
  const day = Math.max(0, Math.sin(years * TAU * 1.5));
  c.save();
  c.beginPath();
  c.rect(1022, 102, 156, 216);
  c.clip();
  fill(c, shades(c, 0, 102, 0, 318, [[0, blend('#0e1a34', '#7fb6d8', day)], [1, blend('#22365a', '#f4d79a', day)]]), 1022, 102, 156, 216);
  const season = Math.floor(k * 4);
  for (let i = 0; i < 26; i++) {
    const x = 1022 + ((hash(i) * 156 + t * (season === 1 ? 60 : 12)) % 156);
    const y = 102 + ((hash(i + 0.5) * 216 + t * [60, 90, 0, 260][season]) % 216);
    c.fillStyle = ['#ffffff', '#d9772c', 'rgba(0,0,0,0)', 'rgba(210,230,246,0.8)'][season];
    if (season === 3) c.fillRect(x, y, 1.6, 15);
    else { c.beginPath(); c.ellipse(x, y, season ? 5 : 3, season ? 2.6 : 3, t + i, 0, TAU); c.fill(); }
  }
  c.restore();
  const b = new Brush(c, 'theatre', undefined, 1.6);
  b.stroke([1100, 100, 1100, 320], 8, '#221a20', 1);
  b.stroke([1020, 210, 1180, 210], 8, '#221a20', 1);
  if (day > 0) beam(c, 1100, 210, 70, 760, 830, 170, '255,226,170', 0.24 * day);
}

/** Everybody leaves, one after the other. Nobody puts it out. Then the years go by the window. 11 s. */
export function ghostLight(c: C, t: number, age: number): void {
  const push = span(age, 0, 11);
  const years = age < 4.6 ? 0.86 : 0.86 + (age - 4.6) ** 1.8 * 0.36;
  camera(c, 800, 450 + push * 30, 1.02 + push * 0.13, () => {
    still(c, 'bare', bare);
    outside(c, years, t);
    glow(c, 800, 410, 760, '255,190,100', 0.62);
    // Dust sheets come down on the chairs.
    const d = span(age, 5, 6.4);
    const b = new Brush(c, 'theatre', undefined, 1.8);
    for (const [x, s] of [[1190, 1.25], [1318, 0.95]] as const) {
      c.save();
      c.translate(x, 732);
      c.scale(s, s);
      if (d < 1) {
        for (const q of [-40, 38]) b.limb(mat('#5a3a26'), [q, 0, 9, q * 0.94, -30, 11], { shade: 2 });
        b.blob(mat('#8a2a34'), [-46, -40, -50, -110, -36, -146, 0, -156, 36, -146, 50, -110, 46, -40], { shade: 9, rim: 3 });
        for (const [bx, by] of [[-18, -116], [18, -116], [0, -92], [-18, -70], [18, -70]]) b.dot('#4a121c', bx, by, 3.4);
        b.blob(mat('#a03440'), [-44, -28, -44, -56, -34, -64, 34, -64, 44, -56, 44, -28], { shade: 7, rim: 3 });
        for (const q of [-1, 1]) b.blob(mat('#8a2a34'), [q * 40, -22, q * 40, -78, q * 48, -86, q * 60, -80, q * 60, -22], { shade: 5, rim: 3 });
        b.limb(mat('#c9913c'), [-60, -24, 7, 60, -24, 7], { shade: 1, rim: 1 });
      }
      if (d > 0) { c.translate(0, (1 - d) * -260); c.globalAlpha = d; b.blob(mat('#b8ac98'), [-72, 6, -66, -40, -64, -86, -52, -96, -44, -140, 0, -164, 44, -140, 52, -96, 64, -86, 66, -40, 74, 6, 52, -2, 36, 8, 14, -3, -8, 8, -30, -2, -50, 8], { shade: 13, rim: 4 });
        for (const p of [[-48, -96, -56, -50, -58, 0], [-30, -76, -26, -40, -32, 0], [4, -72, 8, -36, 4, 0], [32, -76, 34, -36, 42, 0], [-40, -92, 0, -78, 42, -92]]) b.stroke(p, 3.4, 'rgba(60,44,50,0.5)', 0.1); }
      c.restore();
    }
    lampStand(c, 1, t);
    // They go, and each looks back once.
    const away: readonly (readonly [Folk, number, number, 1 | -1])[] = [['falot', 0.4, 560, -1], ['miette', 1.1, 980, 1], ['pelagie', 1.6, 640, -1], ['anselme', 2.5, 930, 1]];
    for (const [who, at, x0, dir] of away) {
      const u = clamp((age - at) / 2.6);
      if (u >= 1 || who === 'miette') continue;
      const x = x0 + dir * u * u * 760;
      c.save();
      c.globalAlpha = 1 - clamp((u - 0.75) / 0.25);
      const bob = Math.abs(Math.sin(u * 14)) * 7 * (u > 0.12 ? 1 : 0);
      person(c, who, x, 842 - bob, 2.5, t, dir, { mood: 'sad', gaze: u > 0.4 && u < 0.6 ? [-1, 0] : [0.6, 0.6] });
      c.restore();
    }
    still(c, 'legs', legs);
    // Cobwebs, and one bill over another.
    const web = span(age, 7, 10.5);
    if (web > 0) {
      c.globalAlpha = web * 0.5;
      for (let i = 0; i < 6; i++) b.stroke([250, 96, 250 + Math.cos(0.2 + i * 0.24) * 230 * web, 96 + Math.sin(0.2 + i * 0.24) * 230 * web], 2, '#d8d0c8', 0.6);
      for (let r = 1; r < 6; r++) { const p: number[] = []; for (let i = 0; i < 6; i++) p.push(250 + Math.cos(0.2 + i * 0.24) * r * 40 * web, 96 + Math.sin(0.2 + i * 0.24) * r * 40 * web + (i % 2) * 5); b.stroke(p, 1.6, '#d8d0c8', 0.6); }
      c.globalAlpha = 1;
    }
  });
  dust(c, t, 80, 300, 160, 1000, 620, 0.3 + push * 0.6);
  vignette(c, 0.78, 800, 440);
  veil(c, 1 - span(age, 0, 0.5));
  if (age < 4.4) glow(c, 800, 100, 900, '255,226,180', 0.3 * (1 - span(age, 3.6, 4.3)));
}

/** She was given a shade so that nobody would be dazzled; then a body, so that somebody would go on. 8 s. */
export function shadeOn(c: C, t: number, age: number): void {
  const u = age;
  const back = span(u, 4.2, 6.6);
  camera(c, 800, mix(420, 474, back), mix(1.9, 1.14, back), () => {
    still(c, 'bare', bare);
    outside(c, 12.86, t);
    glow(c, 800, 410, 760, '255,190,100', 0.6);
    const made = span(u, 3, 3.6);
    if (u < 3.2) lampStand(c, 1, t);
    else {
      // The shade stays where it was; the rest hangs under it. Then she comes down, and stands.
      nova(c, 800, mix(566, 800, span(u, 4.3, 5.6)), 4.4, t, { strings: 700, limp: u < 5, bulb: 1, pose: u < 5 ? {} : { head: -0.1 - Math.sin((u - 5) * 2.2) * 0.12, af: [-0.14 - span(u, 5.4, 6.4) * 0.9, -0.3] } });
    }
    // The shade comes down between two hands.
    const d = settleTo(clamp((u - 0.7) / 1.5));
    const off = span(u, 2.6, 3.4);
    if (u < 3.2) {
      c.save();
      c.translate(800, 372 - (1 - d) * 300);
      c.scale(4.4, 4.4);
      const b = new Brush(c, 'theatre', undefined, 0.6);
      b.blob(mat('#f0b02e'), [-19, 0, -17.2, -3, -14, -12, -5.4, -17, -5, -23, -5, -23, 5, -23, 5, -23, 5.4, -17, 14, -12, 17.2, -3, 19, 0, 0, 3], { shade: 5, rim: 1.6 });
      c.restore();
    }
    if (off < 1) {
      const y = 340 - (1 - d) * 300 - off * 90;
      arm(c, 690 - off * 460, y + 34, 0.3, 2.7, '#c4677c', '#e9bf98', 'pinch', { length: 260, cuff: '#8e2f4c' });
      arm(c, 910 + off * 460, y + 34, Math.PI - 0.3, 2.7, '#c4677c', '#e9bf98', 'pinch', { length: 260, cuff: '#8e2f4c', flip: -1 });
    }
    if (made > 0 && made < 1) glow(c, 800, 500, 600, '255,236,190', Math.sin(made * Math.PI));
    if (back > 0.2) {
      const a = span(u, 5, 6.2);
      c.save();
      c.globalAlpha = a;
      person(c, 'falot', 360, 846, 2.7, t, 1, { mood: 'worry' });
      person(c, 'pelagie', 560, 838, 2.5, t, 1, { mood: 'plain' });
      person(c, 'anselme', 1080, 838, 2.6, t, -1, { mood: 'worry' });
      person(c, 'miette', 1260, 850, 2.4, t, -1, { mood: 'worry' });
      c.restore();
    }
  });
  dust(c, t, 60, 300, 160, 1000, 620, 0.8);
  vignette(c, 0.8, 800, 440);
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

