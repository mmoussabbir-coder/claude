// The house, seen from the stage. In the dark, a full house breathes. Then her lamp turns to it.

import { drawSitter, sitterAt } from '../audience';
import { Brush } from '../brush';
import { paintPuppet, REST, SKIN, type Pose } from '../theatre/puppet';
import { beam, boards, clamp, dust, ease, fill, glow, H, hash, mat, shades, still, strokes, TAU, vignette, W, type C } from '../stagecraft';

const GOLD = mat('#c9913c');

const TIERS = [
  { y: 128, dip: 118, s: 0.92, front: 60 },
  { y: 268, dip: 150, s: 1.12, front: 72 },
  { y: 426, dip: 176, s: 1.36, front: 84 },
] as const;
const yAt = (i: number, x: number): number => TIERS[i].y + TIERS[i].dip * (1 - ((x - 800) / 800) ** 2) * 0.55 - 30;

function architecture(g: C): void {
  fill(g, shades(g, 0, 0, 0, H, [[0, '#1c0a14'], [0.5, '#4a141c'], [1, '#2a0c12']]));
  strokes(g, 0, 0, W, H, '#8a2c30', '#14060e', 420, 3, 0.1, 0.14, 1.6);
  // The dome, and what is painted on it.
  g.fillStyle = shades(g, 0, 0, 0, 130, [[0, '#3a2436'], [1, '#1c0e1c']]);
  g.beginPath();
  g.ellipse(800, -30, 760, 128, 0, 0, TAU);
  g.fill();
  for (let i = 0; i < 22; i++) {
    g.fillStyle = `rgba(214,166,92,${0.05 + (i % 2) * 0.07})`;
    g.beginPath();
    g.moveTo(800, -60);
    g.arc(800, -30, 760, 0.02 + i * 0.142, 0.09 + i * 0.142);
    g.fill();
  }
}

/** The front of a balcony: a bent board of cream and gold, with its garlands and its faces. */
function front(g: C, i: number): void {
  const { front: h, s } = TIERS[i];
  const edge = (up: number, from = -20, to = 1620): number[] => {
    const p: number[] = [];
    for (let x = from; from < to ? x <= to : x >= to; x += from < to ? 40 : -40) p.push(x, yAt(i, x) + up);
    return p;
  };
  const b = new Brush(g, 'theatre', undefined, 1.6);
  b.solid(mat('#7c2630'), [...edge(0), ...edge(h, 1620, -20)], { shade: 12, rim: 4 });
  g.strokeStyle = 'rgba(8,3,8,0.4)';
  g.lineWidth = 16 * s;
  g.beginPath();
  const low = edge(h + 9);
  for (let k = 0; k < low.length; k += 2) g.lineTo(low[k], low[k + 1]);
  g.stroke();
  for (const [up, w] of [[4, 9], [h - 7, 7]] as const) {
    const e = edge(up);
    for (const [dy, col, lw] of [[2.5, '#3a1c10', w * s], [0, '#c08a38', w * s * 0.86], [-1.6 * s, '#f0cc7c', w * s * 0.3]] as const) {
      g.strokeStyle = col;
      g.lineWidth = lw;
      g.beginPath();
      for (let k = 0; k < e.length; k += 2) g.lineTo(e[k], e[k + 1] + dy);
      g.stroke();
    }
  }
  const n = 13;
  for (let k = 0; k < n; k++) {
    const x = ((k + 0.5) / n) * W;
    const y = yAt(i, x);
    const step = W / n;
    b.lwAt(1.1, (q) => {
      for (const o of [0, 5]) q.stroke([x - step / 2 + 14, y + 14 * s + o, x - step / 4, y + 33 * s + o * 1.6, x, y + 38 * s + o * 1.6, x + step / 4, y + 33 * s + o * 1.6, x + step / 2 - 14, y + 14 * s + o], (7 - o) * s, o ? '#8a5a24' : '#d9a44c', 0.4);
      q.egg(GOLD, x - step / 2, y + 22 * s, 12 * s, 15 * s, 0, { shade: 4, rim: 2 });
      q.egg(mat('#e8c078'), x - step / 2, y + 20 * s, 6.5 * s, 8 * s, 0, { shade: 2, line: 0.5 });
      q.blob(GOLD, [x - 9 * s, y + 42 * s, x + 9 * s, y + 42 * s, x, y + 58 * s], { shade: 2 });
    });
  }
}

/** The columns and the drapes on both sides; whoever sits behind them paid less. */
function boxes(g: C): void {
  const b = new Brush(g, 'theatre', undefined, 1.7);
  for (const s of [-1, 1]) {
    const x = (v: number): number => (s < 0 ? v : W - v);
    b.solid(mat('#5c1a24'), [x(-10), -20, x(126), -20, x(104), 640, x(-10), 700], { shade: 16, rim: 0 });
    b.solid(mat('#b98a4a'), [x(92), -20, x(138), -20, x(128), 610, x(90), 624], { shade: 12, rim: 4 });
    for (let k = 1; k < 4; k++) b.stroke([x(92 + k * 11), 0, x(91 + k * 10), 610], 2.4, '#6e4620', 0.6);
    b.solid(mat('#d9a950'), [x(80), 596, x(140), 588, x(142), 616, x(78), 630], { shade: 5, rim: 3 });
    for (const y of [150, 330, 510]) b.solid(mat('#d9a950'), [x(84), y, x(144), y - 6, x(142), y + 20, x(86), y + 28], { shade: 5, rim: 3 });
  }
}

const lustre = (c: C, t: number, on: number): void => {
  c.save();
  c.translate(800, -40);
  c.rotate(Math.sin(t * 0.4) * 0.012);
  const b = new Brush(c, 'theatre', undefined, 1.5);
  b.stroke([0, -10, 0, 70], 5, '#5a3a18', 1);
  for (const [r, y, n] of [[118, 128, 9], [72, 96, 7]] as const) {
    c.strokeStyle = '#7a5020';
    c.lineWidth = 6;
    c.beginPath();
    c.ellipse(0, y, r, r * 0.2, 0, 0, TAU);
    c.stroke();
    c.strokeStyle = '#e8bc66';
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(0, y - 1.5, r, r * 0.2, 0, 0, TAU);
    c.stroke();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + 0.2;
      const x = Math.cos(a) * r;
      const yy = y + Math.sin(a) * r * 0.2;
      c.fillStyle = 'rgba(206,226,238,0.42)';
      c.beginPath();
      c.moveTo(x - 4, yy + 6);
      c.lineTo(x + 4, yy + 6);
      c.lineTo(x, yy + 26);
      c.fill();
      c.fillStyle = on > 0.1 ? '#fff0c4' : '#9a7a52';
      c.beginPath();
      c.ellipse(x, yy - 10, 4, 8, 0, 0, TAU);
      c.fill();
      if (on > 0.05) glow(c, x, yy - 10, 40, '255,206,130', on * (0.5 + 0.1 * Math.sin(t * 5 + i)));
    }
  }
  b.egg(mat('#d9a950'), 0, 148, 14, 20, 0, { shade: 5, rim: 3 });
  c.restore();
};

/** `lit`: how far her lamp has turned towards them. */
export function house(c: C, t: number, lit: number, age: number): void {
  still(c, 'house', architecture);
  lustre(c, t, 0.18 + lit * 0.5);
  const dark = 1 - lit;
  // While nothing changes, a row is one drawing: it breathes in the dark, and does not in the light.
  const row = (key: string, i: number, y: number, h: number, draw: (g: C) => void): void => {
    if (lit > 0 && lit < 1) draw(c);
    else {
      const up = lit ? 0 : Math.sin(t * 0.8 + i * 1.7) * 1.3;
      c.save();
      c.translate(0, up);
      still(c, `${key}${lit}`, draw, 0, y, W, h, 1);
      c.restore();
    }
  };
  for (let i = 0; i < 3; i++) {
    const { s } = TIERS[i];
    for (const back of [1, 0]) row(`seats${i}${back}`, i * 2 + back, TIERS[i].y - 150 * s, 330, (g) => {
      const step = 66 * s;
      const n = Math.ceil(W / step) + 1;
      for (let k = 0; k < n; k++) {
        const seed = i * 97 + back * 41 + k;
        if (hash(seed) < 0.08) continue;
        const x = (k + (back ? 0.5 : 0)) * step - 10 + hash(seed + 0.3) * 16;
        const y = yAt(i, x) - 12 * s - back * 26 * s;
        drawSitter(g, sitterAt(i * 2 + back, k), x, y, s, { px: 0.5, flip: hash(seed + 0.6) < 0.5, lean: (hash(seed + 0.9) - 0.5) * 0.1, dark: clamp(0.62 + back * 0.12 + dark * 0.24 - lit * (0.3 + i * 0.09)), night: '#1a0a16', board: true });
      }
    });
    still(c, `front${i}`, (g) => front(g, i), 0, TIERS[i].y - 60, W, 280);
  }
  still(c, 'boxes', boxes);
  // The stalls: backs of red seats, and somebody in nearly every one.
  for (let r = 0; r < 4; r++) {
    const s = 1.5 + r * 0.44;
    const y = 598 + r * 68;
    const step = 82 * s;
    const n = Math.ceil(1700 / step) + 1;
    row(`near${r}`, r + 7, y - 160 * s, 300 * s, (g) => { for (let k = 0; k < n; k++) {
      const seed = 700 + r * 53 + k;
      const x = 800 + (k - (n - 1) / 2) * step + (r % 2 ? step / 2 : 0);
      const empty = hash(seed) < 0.06;
      if (!empty) {
        const wrong = r === 2 && (k === 3 || k === n - 3);
        drawSitter(g, sitterAt(10 + r, k), x, y - 22 * s, s, { px: r < 1 ? 0.5 : 1, flip: hash(seed + 0.6) < 0.5, lean: (hash(seed + 0.9) - 0.5) * 0.08 + (lit > 0.6 && r === 1 && k === 4 ? 0.28 : 0), dark: clamp(dark * 0.93 + 0.05 - r * 0.02), night: '#1a0a16', board: true, side: wrong && lit > 0.2 ? 'back' : 'front' });
      }
    } });
    still(c, `stalls${r}`, (g) => stalls(g, r, s, y, step, n), 0, y - 40, W, 200);
    if (dark > 0.02) fill(c, `rgba(20,6,14,${dark * 0.5})`, 0, y + 4, W, 74);
  }
  if (lit > 0) {
    beam(c, 800, 700, 24, 800, 120, 620, '255,200,120', 0.1 * lit);
    glow(c, 800, 600, 860, '255,170,80', 0.34 * lit, 0.8);
  }
  vignette(c, 0.72 - lit * 0.3, 800, 520);
  dust(c, t, 60, 200, 60, 1200, 640, 0.25 + lit * 0.55);
  still(c, 'apron', (g) => {
    g.clearRect(0, 780, W, 120);
    boards(g, 806, H, '#8a5230', 800, 560, 16, 7);
    fill(g, shades(g, 0, 796, 0, 812, [[0, '#d9a24c'], [1, '#6e4420']]), 0, 800, W, 9);
  }, 0, 780, W, 120);
  footlights(c, t);
  const bow = lit > 0 ? 0 : 0.5 * ease(Math.sin(Math.min(age, 6) * 1.1 - 0.6) * 0.5 + 0.5);
  const pose: Pose = { ...REST, lean: bow, head: -0.05 + bow * 0.4 - lit * 0.14, af: [-0.35 - bow, -0.2], ab: [0.4 + bow, 0.1] };
  c.save();
  c.translate(800, 766);
  c.scale(3.6, 3.6);
  glow(c, 0, -22, 66, '255,214,140', 0.34 + lit * 0.4);
  paintPuppet(c, pose, SKIN(0.7 + lit * 0.3, true), 0.7 + lit * 0.3, { spin: t, filament: 1 });
  c.restore();
}

function stalls(g: C, r: number, s: number, y: number, step: number, n: number): void {
  const b = new Brush(g, 'theatre', undefined, 1.5);
  for (let k = -1; k <= n; k++) {
    const x = 800 + (k - (n - 1) / 2) * step + (r % 2 ? step / 2 : 0);
    const w = step * 0.47;
    b.blob(mat(['#7a1f2a', '#84232c', '#8e2830', '#982c34'][r]), [x - w, y + 130, x - w, y + 130, x - w, y + 24 * s, x - w * 0.7, y + 4 * s, x, y - 3 * s, x + w * 0.7, y + 4 * s, x + w, y + 24 * s, x + w, y + 130, x + w, y + 130], { shade: 11, rim: 4 });
    b.stroke([x - w * 0.78, y + 60, x - w * 0.76, y + 22 * s, x - w * 0.55, y + 11 * s, x, y + 5 * s, x + w * 0.55, y + 11 * s, x + w * 0.76, y + 22 * s, x + w * 0.78, y + 60], 2.6 * s, '#d9a24c', 0.5);
    b.egg(mat('#e8d5a8'), x, y + 22 * s, 8 * s, 6 * s, 0, { shade: 2, line: 0.7 });
    g.fillStyle = '#2a1414';
    g.font = `${10 * s}px "League Gothic", sans-serif`;
    g.textAlign = 'center';
    g.fillText(String(k + 2), x, y + 25.6 * s);
  }
}

export function footlights(c: C, t: number): void {
  for (let i = 0; i < 11; i++) {
    const x = 90 + i * 142;
    glow(c, x, 802, 118, '255,190,100', 0.5 * (0.84 + 0.16 * Math.sin(t * 7 + i * 2.1)), 0.9);
  }
  still(c, 'shells', (g) => {
    const b = new Brush(g, 'theatre', undefined, 1.5);
    for (let i = 0; i < 11; i++) {
      const x = 90 + i * 142;
      b.blob(mat('#b9853a'), [x - 34, 838, x - 34, 838, x - 32, 816, x - 16, 798, x, 793, x + 16, 798, x + 32, 816, x + 34, 838, x + 34, 838], { shade: 8, rim: 3 });
      for (const q of [-0.6, -0.2, 0.2, 0.6]) b.stroke([x + q * 14, 836, x + q * 40, 803 + Math.abs(q) * 9], 2.4, '#5a3614', 0.4);
    }
  }, 0, 786, W, 60);
}

