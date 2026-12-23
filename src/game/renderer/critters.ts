// The six creatures of the theatre (simulation/critters.ts), pieced together like puppets, in card, in print and in ink.
// One silhouette each, so that they are known at once in every look; red is what hurts. World coordinates, over the light.

import { Brush, type Mat } from './brush';
import { Rig, type Box } from './parts';
import { CUT_STUCK, MASK_WAKES, MITE_BACK, needleRun, needleSide, STITCH, type Critter } from '../simulation/critters';
import type { GameSimulation } from '../simulation';
import type { GameStyle } from '../style';
import { getLang } from '../i18n';

type C = CanvasRenderingContext2D;
type Dir = readonly [number, number];
const T = 64;

const WHITE: Mat = ['#fff6e2', 'W', 'p'];
const BLACK: Mat = ['#1f1722', 'K', 'k'];
const RED: Mat = ['#c4281c', 'R', 'r'];
const BRASS: Mat = ['#dca544', 'B', 'p'];
const STEEL: Mat = ['#c9d2dc', 'W', 'p'];

const clamp = (v: number): number => Math.max(0, Math.min(1, v));
const wave = (n: number): number => {
  const x = Math.sin(n * 57.3 + 4.7) * 43758.5453;
  return x - Math.floor(x);
};
/** What is drawn by hand each frame uses one pen. */
const pen = (c: C, look: GameStyle): Brush => new Brush(c, look, undefined, 1.05);

export function drawCritters(look: GameStyle, c: C, sim: GameSimulation, x0: number, y0: number, w: number, h: number): void {
  for (const k of sim.critters) {
    const wide = k.kind === 'aiguille' ? T * 12 : 160;
    if (Math.max(k.x, k.hx) < x0 - wide || Math.min(k.x, k.hx) > x0 + w + wide || Math.max(k.y, k.hy) < y0 - 160 || Math.min(k.y, k.hy) > y0 + h + 160) continue;
    const here = k.side === 2 || k.side === sim.worldSide;
    c.save();
    c.lineJoin = c.lineCap = 'round';
    if (k.kind === 'aiguille') thread(c, look, k, sim);
    if (!here) c.globalAlpha = 0.24;
    if (k.kind === 'mite') mite(c, look, k, sim);
    else if (k.kind === 'sac') (look === 'affiche' ? stamp : look === 'encre' ? bottle : sac)(c, look, k, sim);
    else if (k.kind === 'ciseaux') scissors(c, look, k, sim);
    else if (k.kind === 'aiguille') needle(c, look, k, sim);
    else if (k.kind === 'masque') mask(c, look, k, sim);
    else blot(c, look, k, sim);
    c.restore();
  }
}

/** One of them standing in the editor. */
export function drawCritterStill(look: GameStyle, c: C, kind: Critter['kind'], x: number, y: number, time: number, side: 0 | 1 | 2): void {
  const oy = kind === 'pate' ? y + T / 2 - 20 : kind === 'sac' ? y + 2 : y;
  const first = side === 1 ? 1 : 0;
  const k: Critter = { id: 'still', kind, side, first, hx: x, hy: oy, x, y: oy, vx: 0, vy: 0, facing: 1, state: 'home', t: 9, seed: 0.3, stood: true };
  const solid = (col: number): boolean => (kind === 'aiguille' ? Math.abs(col - Math.floor(x / T)) > 5 : true);
  const sim = { critters: [k], worldSide: first, worldTime: time, player: { x: x + 200, y }, isTileSolid: solid } as unknown as GameSimulation;
  drawCritters(look, c, sim, x - 100, y - 100, 200, 200);
  if (side === 0 || kind === 'masque') return;
  c.save();
  c.fillStyle = '#1b1216';
  c.fillRect(x + 12, y - 32, 20, 16);
  c.fillStyle = '#ffe2a0';
  c.font = '700 13px sans-serif';
  c.textAlign = 'center';
  c.fillText(side === 1 ? '☾' : '☀☾', x + 22, y - 19);
  c.restore();
}

function towards(k: Critter, sim: GameSimulation): Dir {
  const dx = sim.player.x - k.x;
  const dy = sim.player.y - k.y;
  const d = Math.hypot(dx, dy) || 1;
  return [dx / d, dy / d];
}
const blinks = (t: number, k: Critter): boolean => (t + k.seed * 9) % 3.1 < 0.12;

type Lid = 'open' | 'shut' | 'angry' | 'wide' | 'dizzy' | 'happy';
/** An eye: a disc of white, a pupil that shines, and the lid that says what it thinks. `s` −1 on the left of a face. */
function orb(b: Brush, x: number, y: number, r: number, [lx, ly]: Dir, lid: Lid, s = 1, skin: Mat = BLACK, t = 0): void {
  if (lid === 'shut' || lid === 'happy') {
    const up = lid === 'happy' ? -1 : 1;
    b.stroke([x - r, y - up * r * 0.1, x, y + up * r * 0.6, x + r, y - up * r * 0.1], r * 0.42, skin === BLACK ? (b.look === 'theatre' ? '#e9dfff' : b.look === 'affiche' ? '#ffffff' : b.paper) : b.dark, 0.4);
    return;
  }
  const big = lid === 'wide' ? 1.16 : 1;
  const e = b.egg(WHITE, x, y, r * big, r * big, 0, { shade: r * 0.2, line: 0.8, rim: 0 });
  if (lid === 'dizzy') {
    const p: number[] = [];
    for (let i = 0; i < 22; i++) p.push(x + Math.cos(i * 0.62 + t * 9) * r * 0.036 * i, y + Math.sin(i * 0.62 + t * 9) * r * 0.036 * i);
    b.stroke(p, r * 0.2, b.dark, 0.6);
    return;
  }
  b.inside(e, () => {
    const q = lid === 'wide' ? 0.36 : 0.52;
    b.dot(b.dark, x + lx * r * 0.42, y + ly * r * 0.42, r * q);
    b.dot('#ffffff', x + lx * r * 0.42 - r * 0.17, y + ly * r * 0.42 - r * 0.2, r * 0.17);
    if (lid === 'angry') b.solid(skin, [x - r * 1.5, y - r * 1.5, x + r * 1.5, y - r * 1.5, x + r * 1.5, y - r * (s < 0 ? 0 : 0.95), x - r * 1.5, y - r * (s < 0 ? 0.95 : 0)], { shade: 0, rim: 0, line: 0.8, flat: true });
  });
}

/** A tuft: a ring of points, like fur or a torn edge. */
const tuft = (x: number, y: number, rx: number, ry: number, n: number, k: number): number[] => {
  const p: number[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2;
    const q = i % 2 ? 1 : k + wave(i) * 0.08;
    p.push(x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q);
  }
  return p;
};

/* ------------------------------------------------------------------ the moth: it has eaten velvet, brocade and a wig */

const WING: Mat = ['#e2bd80', 'W', 'p'];
const FUR: Mat = ['#f6e6c6', 'W', 'p'];
function upperWing(b: Brush): void {
  // The edge is scalloped; two bites are missing.
  const w = b.blob(WING, [0, 3, 2, -12, 14, -30, 30, -41, 43, -42, 50, -36, 50, -36, 44, -33, 46, -27, 52, -28, 52, -28, 50, -17, 43, -8, 34, -6, 34, -6, 32, -1, 24, 4, 10, 8], { shade: 7, rim: 2 });
  b.inside(w, () => {
    b.mark(['#8f3d2c', 'B', 'w'], [40, -50, 60, -40, 56, -10, 36, 0, 26, 8, 30, -6, 40, -14, 44, -26, 38, -36], 1);
    b.mark(['#6a2a26', 'K', 'k'], [34, -52, 42, -42, 46, -28, 42, -13, 30, -4, 40, -16, 42, -28, 36, -40], 1);
    for (const p of [[3, 0, 16, -14, 28, -36], [4, 2, 20, -8, 38, -18], [4, 4, 16, 1, 30, -2]]) b.stroke(p, 1.6, b.look === 'theatre' ? '#a97a42' : b.dark, 0.2);
    // A square of blue cloth, badly sewn on.
    b.solid(['#3d6476', 'B', 'w'], [8, -16, 17, -21, 21, -13, 12, -8], { shade: 1.6, line: 0.6 });
    for (const [x, y] of [[8, -12], [13, -20], [20, -17], [16, -9]]) b.stroke([x - 2.4, y - 1, x + 2.4, y + 1], 1.3, b.dark, 0.7);
  });
  b.egg(BRASS, 31, -23, 9, 9, 0, { shade: 2, line: 0.8 });
  b.egg(RED, 31, -23, 6.6, 6.6, 0, { shade: 1.6, line: 0.6 });
  b.dot(b.dark, 31, -23, 2.8);
  b.dot('#ffffff', 29, -25.4, 1.5);
}
function lowerWing(b: Brush): void {
  const w = b.blob(['#cf9d5c', 'W', 'p'], [0, 0, 12, 1, 26, 6, 31, 15, 31, 15, 25, 17, 27, 25, 27, 25, 19, 25, 16, 31, 16, 31, 8, 24, 2, 12], { shade: 5, rim: 1.6 });
  b.inside(w, () => {
    b.stroke([2, 3, 12, 12, 17, 28], 1.5, b.look === 'theatre' ? '#8f6230' : b.dark, 0.2);
    b.stroke([3, 2, 16, 7, 29, 15], 1.5, b.look === 'theatre' ? '#8f6230' : b.dark, 0.2);
  });
  b.egg(['#6a2a26', 'K', 'k'], 19, 16, 4.4, 4.4, 0, { shade: 0, line: 0.6 });
  b.dot(b.look === 'theatre' ? '#f1c04e' : '#ffffff', 19, 16, 1.8);
}
function mothBody(b: Brush): void {
  b.blob(['#9a6a44', 'K', 'k'], [-8, 0, 8, 0, 10, 12, 6, 24, 0, 31, -6, 24, -10, 12], { shade: 4, rim: 1.6 });
  for (let i = 0; i < 3; i++) b.stroke([-8 + i, 9 + i * 6, 0, 12 + i * 6, 8 - i, 9 + i * 6], 2.4, b.look === 'theatre' ? '#5c3826' : '#ffffff', 0.3);
  // The wig it ate last, worn as a boa.
  b.solid(FUR, tuft(0, -1, 17, 11, 11, 0.76), { shade: 4, rim: 1.4 });
}
function mothHead(b: Brush): void {
  for (const s of [-1, 1]) {
    b.stroke([s * 4, -8, s * 9, -21, s * 20, -27], 3, b.dark, 0.5);
    for (let i = 0; i < 5; i++) {
      const u = 0.25 + i * 0.17;
      const x = s * (4 + u * 16);
      const y = -9 - u * 18 - Math.sin(u * 2.4) * 3;
      b.stroke([x, y, x - s * 1, y - 7 + i * 0.5], 1.9, b.dark, 0.5);
      b.stroke([x, y, x + s * 5, y + 4 - i * 0.4], 1.9, b.dark, 0.5);
    }
  }
  b.solid(['#b9824f', 'K', 'k'], tuft(0, 0, 14, 12.5, 12, 0.86), { shade: 4, rim: 1.6 });
}
const UPPER: Box = [6, 48, 58, 14];
const LOWER: Box = [6, 6, 36, 36];

function mite(c: C, look: GameStyle, k: Critter, sim: GameSimulation): void {
  const t = sim.worldTime;
  const b = pen(c, look);
  if (k.state === 'gone') {
    if (k.t < 0.5) {
      // Burnt: scraps of cloth that glow, curl and go up.
      const a = 1 - k.t / 0.5;
      for (let i = 0; i < 9; i++) {
        const s = Math.sin(i * 2.4) * 34 * (1 - a * 0.5);
        const up = (1 - a) * (34 + wave(i) * 60);
        b.at(k.x + s, k.y - up + Math.cos(i * 1.7) * 10, i + t * 5, 0.5 + a * 0.6, () => {
          b.mark('#ff9a2e', [-9, -4, 2, -8, 10, 0, 3, 7, -7, 5], a);
          b.mark('#ffe9a8', [-4, -2, 2, -4, 5, 0, 0, 3], a);
        });
      }
    } else if (k.t > MITE_BACK - 0.7) {
      const a = (k.t - MITE_BACK + 0.7) / 0.7;
      c.globalAlpha *= a * 0.7;
      c.strokeStyle = look === 'theatre' ? '#f6e6c6' : look === 'affiche' ? '#ffffff' : '#f6eedb';
      c.lineWidth = 3;
      c.setLineDash([4, 7]);
      c.beginPath();
      c.arc(k.hx, k.hy, 36 - a * 14, 0, 7);
      c.stroke();
    }
    return;
  }
  const near = k.state === 'act';
  const l = towards(k, sim);
  c.translate(k.x, k.y);
  c.rotate(Math.max(-0.4, Math.min(0.4, k.vx / 480)) + Math.sin(t * 5 + k.seed * 9) * 0.08);
  if (near) {
    // Her light falls on it.
    const g = c.createRadialGradient(0, 0, 6, 0, 0, 66);
    g.addColorStop(0, 'rgba(255,196,92,0.42)');
    g.addColorStop(1, 'rgba(255,196,92,0)');
    c.fillStyle = g;
    c.fillRect(-66, -66, 132, 132);
  }
  const p = t * (near ? 32 : 14) + k.seed * 20;
  const rig = new Rig(c, look, 'mite');
  for (const s of [-1, 1]) {
    rig.pin('low', LOWER, lowerWing, s * 3, 5, s * (0.06 + Math.sin(p - 0.7) * 0.14), s * (0.86 + Math.sin(p - 0.7) * 0.2), 1);
    rig.pin('up', UPPER, upperWing, s * 3, 1, s * Math.sin(p) * 0.2, s * (0.84 + Math.sin(p) * 0.26), 1);
  }
  rig.pin('body', [20, 14, 20, 34], mothBody, 0, 4, Math.sin(p * 0.5) * 0.06);
  rig.pin('head', [26, 32, 26, 16], mothHead, 0, -13, l[0] * 0.12);
  rig.show();
  const lid: Lid = near ? 'wide' : blinks(t, k) ? 'shut' : 'open';
  orb(b, -5.6, -14, 6.2, l, lid, -1, BLACK);
  orb(b, 5.6, -14, 6.2, l, lid, 1, BLACK);
  // A tongue rolled like a watch spring: out when it smells her.
  const curl: number[] = [];
  const out = near ? clamp(k.t * 3) * (0.7 + Math.sin(t * 12) * 0.3) : 0;
  for (let i = 0; i < 13; i++) {
    const a = 1.6 + i * (0.62 - out * 0.44);
    const r = 6.4 - i * (0.42 - out * 0.3);
    curl.push(l[0] * (4 + out * i * 1.5) + Math.cos(a) * r, -3 + out * i * 1.2 + Math.sin(a) * r * 0.8);
  }
  b.stroke(curl, 2.5, b.color(RED), 0.6);
}

/* ------------------------------------------------- the bag, the stamp, the bottle */

/** The wire, its hook, and where the whole thing hangs from. Returns the shake. */
function hang(c: C, look: GameStyle, k: Critter, sim: GameSimulation, top: number, col: string): void {
  const col0 = Math.floor(k.hx / T);
  let row = Math.floor(k.hy / T);
  for (let n = 0; n < 16 && row > 0 && !sim.isTileSolid(col0, row - 1); n++) row--;
  const jig = k.state === 'warn' ? Math.sin(sim.worldTime * 70) * 4 : 0;
  const b = pen(c, look);
  const y0 = row * T;
  // Slack while it falls, and a wave runs along it.
  const slack = k.state === 'act' ? 12 : k.state === 'rest' && k.t < 0.5 ? 16 * (1 - k.t * 2) : 0;
  const p: number[] = [];
  const n = Math.max(2, Math.ceil((k.y + top - y0) / 44));
  for (let i = 0; i <= n; i++) p.push(k.hx + jig * (i / n) + Math.sin(i * 1.6 + sim.worldTime * 26) * slack * Math.sin((i / n) * Math.PI), y0 + ((k.y + top - y0) * i) / n);
  if (look !== 'theatre') b.stroke(p, 8, look === 'affiche' ? '#ffffff' : '#f6eedb', 1);
  b.stroke(p, 3.6, b.dark, 1);
  if (look === 'theatre') b.stroke(p, 1.8, col, 1);
  c.save();
  c.translate(k.hx, y0);
  b.solid(BRASS, [-11, -3, 11, -3, 8, 6, -8, 6], { shade: 2, line: 0.8 });
  c.restore();
  c.translate(k.x + jig, k.y);
  // Pressed flat when it lands, long when it falls.
  const land = k.state === 'rest' ? Math.exp(-k.t * 9) * Math.cos(k.t * 26) * 0.26 : 0;
  const s = k.state === 'act' ? [0.88, 1.14] : [1 + land, 1 - land];
  c.translate(0, 32);
  c.scale(s[0], s[1]);
  c.translate(0, -32);
}
const moodOf = (k: Critter, t: number): Lid => (k.state === 'home' ? 'shut' : k.state === 'warn' ? 'wide' : k.state === 'act' ? 'angry' : k.t < 0.55 ? 'dizzy' : blinks(t, k) ? 'shut' : 'open');

const JUTE: Mat = ['#b98f5a', 'W', 'p'];
function bag(b: Brush): void {
  const s = b.blob(JUTE, [-8, -24, 8, -24, 20, -15, 31, 0, 35, 16, 32, 29, 26, 33, 0, 32, -27, 33, -33, 28, -35, 14, -30, -2, -19, -16], { shade: 10, rim: 2.6 });
  b.inside(s, () => {
    // Weave, creases from the neck, a wet patch where the sand is heavy.
    if (b.look === 'theatre') {
      for (let i = -9; i < 10; i++) { b.stroke([i * 5, -26, i * 5.6, 4, i * 5, 36], 0.8, 'rgba(70,40,16,0.4)', 0.8); b.stroke([-38, i * 4 + 6, 0, i * 4 + 9, 38, i * 4 + 6], 0.8, 'rgba(70,40,16,0.34)', 0.8); }
      b.mark('#6e4a24', [-40, 22, -10, 26, 14, 22, 40, 26, 40, 40, -40, 40], 0.4);
    }
    for (const p of [[-5, -24, -9, -15, -17, -6], [5, -24, 8, -14, 17, -7], [0, -24, 0, -16, -2, -10]]) b.stroke(p, 2.2, b.look === 'theatre' ? '#6e4a24' : b.dark, 0.2);
    // Stencilled.
    b.c.save();
    b.c.translate(15, 24);
    b.c.rotate(-0.1);
    b.c.fillStyle = b.look === 'theatre' ? '#5a2c1c' : b.dark;
    b.c.font = '400 13px "League Gothic", sans-serif';
    b.c.textAlign = 'center';
    b.c.fillText('25 KG', 0, 4);
    b.c.restore();
  });
  // A patch, for the last time it burst.
  b.solid(['#7d5c86', 'B', 'w'], [-29, 12, -16, 10, -14, 23, -27, 26], { shade: 2.4, line: 0.8 });
  for (const [x, y, a] of [[-23, 10, 1.5], [-15, 16, 0], [-21, 25, 1.4], [-29, 19, 0.1]]) b.stroke([x - Math.cos(a) * 3, y - Math.sin(a) * 3, x + Math.cos(a) * 3, y + Math.sin(a) * 3], 1.6, b.dark, 0.7);
}
function knot(b: Brush): void {
  b.blob(JUTE, [-9, 3, -18, -9, -18, -9, -9, -9, -4, -13, -4, -13, 1, -9, 9, -14, 9, -14, 11, -8, 19, -7, 19, -7, 9, 3], { shade: 4, rim: 1.8 });
  b.limb(RED, [-10, 2, 6, 0, 4, 7, 10, 2, 6], { shade: 1.8 });
  b.limb(RED, [8, 4, 4, 14, 9, 4, 16, 16, 3], { shade: 1, line: 0.8 });
}

function sac(c: C, look: GameStyle, k: Critter, sim: GameSimulation): void {
  const t = sim.worldTime;
  hang(c, look, k, sim, -34, '#d9c08a');
  if (k.state === 'home') {
    // A few grains leak: one knows where not to stand.
    c.fillStyle = '#e8cf96';
    for (let i = 0; i < 4; i++) {
      const u = (t * 0.8 + i * 0.27 + k.seed) % 1;
      c.globalAlpha *= 1 - u * 0.6;
      c.fillRect(11 + wave(i) * 4, 33 + u * u * 110, 2.2, 3);
      c.globalAlpha /= 1 - u * 0.6;
    }
  }
  const rig = new Rig(c, look, 'sac');
  rig.pin('bag', [38, 28, 38, 36], bag, 0, 0, Math.sin(t * 1.3 + k.seed * 9) * 0.03);
  rig.pin('knot', [22, 18, 22, 20], knot, 0, -25);
  rig.show();
  const b = pen(c, look);
  const lid = moodOf(k, t);
  const l = towards(k, sim);
  if (lid === 'shut' && k.state === 'home') {
    // Sewn: two stitches each.
    for (const s of [-1, 1]) for (const q of [-1, 1]) b.stroke([s * 10 - 5, 1 - q * 5, s * 10 + 5, 1 + q * 5], 2.8, b.dark, 0.6);
  } else for (const s of [-1, 1]) orb(b, s * 10, 1, 7.4, l, lid, s, JUTE, t);
  if (k.state === 'act' || k.state === 'warn') {
    const m = b.blob(['#3a1414', 'K', 'k'], [-11, 13, 0, 10, 11, 13, 9, 22, 0, 25, -9, 22], { shade: 0, line: 0.8 });
    b.inside(m, () => b.mark(WHITE, [-9, 9, 9, 9, 9, 9, 5, 15, 5, 15, 2, 11, 2, 11, -2, 15, -2, 15, -6, 11, -6, 11, -9, 14, -9, 14], 1));
  } else {
    b.stroke([-10, 17, 0, 15, 10, 17], 2.2, b.dark, 0.5);
    for (let i = -8; i <= 8; i += 4) b.stroke([i, 12.6, i + 0.6, 20], 1.7, b.dark, 0.6);
  }
}

/** In print: the stamp of an office, with the head of whoever holds the office. */
function stampBody(b: Brush): void {
  b.solid(BLACK, [-10, -13, 10, -13, 13, 4, -13, 4], { shade: 3 });
  b.limb(BRASS, [-10, -12, 6, 10, -12, 6], { shade: 1.4 });
  b.solid(BLACK, [-41, 2, 41, 2, 41, 25, -41, 25], { shade: 5 });
  b.solid(RED, [-41, 25, 41, 25, 39, 32, -39, 32], { shade: 0 });
  b.solid(WHITE, [-37, 5.5, 37, 5.5, 37, 21.5, -37, 21.5], { shade: 0, line: 0 });
  b.c.fillStyle = '#ff3a1d';
  b.c.font = '400 17px "League Gothic", sans-serif';
  b.c.textAlign = 'center';
  b.c.fillText(getLang() === 'en' ? 'REFUSED' : 'REFUSÉ', 0, 20);
}
function stampHead(b: Brush): void {
  b.blob(RED, [-14, 6, -22, -8, -19, -25, 0, -32, 19, -25, 22, -8, 14, 6], { shade: 7 });
  // A moustache, waxed: he has the last word.
  b.blob(BLACK, [0, -6, 7, -9, 15, -6, 21, -8, 28, -17, 28, -17, 27, -6, 19, 0, 8, 0, 0, -3, -8, 0, -19, 0, -27, -6, -28, -17, -28, -17, -21, -8, -15, -6, -7, -9], { shade: 0 });
}
function stamp(c: C, look: GameStyle, k: Critter, sim: GameSimulation): void {
  const t = sim.worldTime;
  hang(c, look, k, sim, -44, '#ffffff');
  const rig = new Rig(c, look, 'stamp');
  const nod = k.state === 'warn' ? Math.sin(t * 60) * 0.1 : 0;
  rig.pin(`body${getLang()}`, [44, 16, 44, 34], stampBody);
  rig.pin('head', [32, 36, 32, 12], stampHead, 0, -15, nod);
  rig.show();
  const b = pen(c, look);
  for (const s of [-1, 1]) orb(b, s * 8, -28, 6.6, towards(k, sim), moodOf(k, t), s, RED, t);
}

/** In ink: a bottle; the eyes are in what it holds. */
function glass(b: Brush): void {
  b.blob(WHITE, [-9, -26, -9, -26, 9, -26, 9, -26, 10, -15, 24, -9, 31, 3, 31, 27, 31, 27, 27, 32, 27, 32, -27, 32, -27, 32, -31, 27, -31, 27, -31, 3, -24, -9, -10, -15], { shade: 7 });
}
function cork(b: Brush): void {
  b.solid(RED, [-13, -11, 13, -11, 11, 2, -11, 2], { shade: 2 });
  b.stroke([-8, -6, 0, -4, 8, -7], 1.6);
}
function tag(b: Brush): void {
  b.solid(WHITE, [-15, -7, 15, -8, 15, 7, -15, 8], { shade: 0, line: 0.8 });
  b.c.fillStyle = '#16110f';
  b.c.font = '15px "La Belle Aurore", cursive';
  b.c.textAlign = 'center';
  b.c.fillText('n° 5', 0, 5);
}
function bottle(c: C, look: GameStyle, k: Critter, sim: GameSimulation): void {
  const t = sim.worldTime;
  hang(c, look, k, sim, -36, '#f6eedb');
  const rig = new Rig(c, look, 'bottle');
  rig.pin('glass', [34, 30, 34, 36], glass);
  rig.pin('cork', [18, 16, 18, 8], cork, 0, -25 - (k.state === 'act' ? 6 : 0));
  rig.show();
  const b = pen(c, look);
  const tilt = Math.sin(t * 3 + k.seed * 9) * (k.state === 'home' ? 2 : 6);
  const v = k.state === 'act' ? -8 : 0;
  b.mark(BLACK, [-28, 6 + tilt + v, -28, 6 + tilt + v, -14, 3 + v, 0, 5 - tilt * 0.4 + v, 14, 7 + v, 28, 5 - tilt + v, 28, 5 - tilt + v, 28, 27, 25, 29.5, -25, 29.5, -28, 27, -28, 6 + tilt + v]);
  b.stroke([-23, 0, -24, 12, -23, 22], 3, 'rgba(246,238,219,0.7)', 0.4);
  for (const s of [-1, 1]) orb(b, s * 9, 16 + tilt * 0.4, 6.8, towards(k, sim), moodOf(k, t), s, BLACK, t);
  rig.pin('tag', [18, 12, 18, 12], tag, 20, -9, 0.5 + Math.sin(t * 2.4) * 0.12, 0.8);
  rig.show();
}

/* -------------------------------------------------------------- the scissors: pinking shears, with the manners of a pike */

function blade(b: Brush): void {
  // Half of them: the blade down on the right, its ring up on the left. Inner edge cut in teeth.
  b.limb(STEEL, [2, 0, 12, -9, -5, 9, -14, -9, 7], { shade: 3 });
  const teeth: number[] = [66, 0.5];
  for (let i = 0; i < 9; i++) teeth.push(59.5 - i * 6.2, i % 1 ? 0 : -1, 56.4 - i * 6.2, 4);
  const p = b.solid(STEEL, [...teeth, 0, -5, -7, 0, -4, 8, 8, 11.5, 26, 11, 48, 6.4], { shade: 4, rim: 1.8 });
  b.inside(p, () => {
    b.stroke([0, 6, 26, 7.6, 60, 2], 1.6, b.look === 'theatre' ? '#7d8a99' : b.dark, 0.2);
    // What it has bitten already.
    for (let i = 0; i < 9; i++) b.mark(RED, [59.5 - i * 6.2 + 3, -3, 59.5 - i * 6.2, -3, 56.4 - i * 6.2, 4.4, 56.4 - i * 6.2, 4.4, 55 - i * 6.2, 1], 0.95);
  });
}
function ring(b: Brush, rx: number, ry: number): void {
  const p: number[] = [];
  for (let i = 0; i <= 22; i++) p.push(Math.cos((i / 22) * Math.PI * 2) * rx, Math.sin((i / 22) * Math.PI * 2) * ry, 8.4);
  b.limb(RED, p, { shade: 2.6, rim: 1.8 });
  b.stroke([-rx * 0.8, -ry * 0.62, -rx * 0.2, -ry * 1.04, rx * 0.5, -ry * 0.9], 1.8, b.look === 'theatre' ? '#ff9a80' : '#ffffff', 0.2);
}
function screw(b: Brush): void {
  b.egg(BRASS, 0, 0, 7.4, 7.4, 0, { shade: 2.2, rim: 1.4 });
  b.stroke([-4, -2.6, 4, 2.6], 2.6, b.dark, 0.8);
}

function scissors(c: C, look: GameStyle, k: Critter, sim: GameSimulation): void {
  const t = sim.worldTime;
  const stuck = k.state === 'rest' && k.t < CUT_STUCK;
  let open = 0.12 + Math.sin(t * 2 + k.seed * 9) * 0.05;
  if (k.state === 'warn') open = 0.16 + clamp(k.t / 0.3) * 0.44;
  else if (k.state === 'act') open = 0.06 + Math.abs(Math.sin(t * 26)) * 0.44;
  else if (stuck) open = 0.03;
  const b = pen(c, look);
  if (k.state === 'warn') {
    // The line along which it will cut.
    for (let i = 0; i < 24; i++) {
      const x = k.x + k.facing * (70 + ((i * 26 + t * 120) % 624));
      if (sim.isTileSolid(Math.floor(x / T), Math.floor(k.y / T))) continue;
      b.stroke([x, k.y, x + k.facing * 13, k.y], 4.4, b.color(RED), 0.6);
    }
  }
  c.translate(k.x + (k.state === 'warn' ? -k.facing * (10 + clamp(k.t / 0.3) * 8) : 0), k.y + (stuck ? Math.sin(t * 40) * 5 * Math.max(0, 0.6 - k.t) : k.state === 'home' ? Math.sin(t * 2.2 + k.seed * 7) * 4 : 0));
  c.scale(k.facing, 1);
  if (stuck) c.rotate(Math.sin(k.t * 34) * 0.1 * Math.exp(-k.t * 4));
  if (k.state === 'act') for (let i = 0; i < 4; i++) b.stroke([-48 - i * 13, -16 + i * 11, -78 - wave(i + Math.floor(t * 20)) * 46, -16 + i * 11], 3, look === 'encre' ? '#16110f' : 'rgba(255,246,226,0.8)', 0.1);
  const rig = new Rig(c, look, 'ciseaux');
  const eyes: Dir[] = [];
  for (const s of [-1, 1] as const) {
    const a = s * open;
    rig.pin('blade', [20, 18, 70, 16], blade, 0, 0, a, 1, s);
    const [rx, ry] = s > 0 ? [13.5, 12] : [17, 12];
    const x = s > 0 ? -25 : -28;
    const y = s > 0 ? -16 : 16;
    rig.pin(s > 0 ? 'thumb' : 'grip', [24, 20, 24, 20], (q) => ring(q, rx, ry), x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), a + s * 0.3);
    eyes.push([x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]);
  }
  rig.pin('screw', [12, 12, 12, 12], screw, 0, 0, open * 2);
  rig.show();
  const [lx, ly] = towards(k, sim);
  const lid: Lid = stuck ? 'dizzy' : k.state === 'home' ? (blinks(t, k) ? 'shut' : 'open') : 'angry';
  eyes.forEach(([x, y], i) => orb(b, x, y, 9, [lx * k.facing, ly], lid, i ? 1 : -1, RED, t));
  if (stuck) {
    // Good to jump on: a small arrow up.
    const y = Math.sin(t * 9) * 4;
    c.scale(k.facing, 1);
    b.blob(['#ffd24a', 'B', 'p'], [0, -64 + y, 0, -64 + y, 14, -48 + y, 14, -48 + y, 5, -49 + y, 5, -49 + y, 5, -38 + y, 5, -38 + y, -5, -38 + y, -5, -38 + y, -5, -49 + y, -5, -49 + y, -14, -48 + y, -14, -48 + y], { shade: 2 });
  }
}

/* ------------------------------------------------------------------ the blot: it was a comma once */

const INKY: Mat = ['#33245a', 'K', 'k'];
function blob(b: Brush): void {
  const p = b.blob(INKY, [-34, 0, -39, -5, -33, -11, -27, -12, -28, -24, -20, -37, -5, -42, 8, -41, 21, -33, 27, -20, 26, -12, 34, -10, 40, -4, 33, 1, 0, 1], { shade: 8, rim: 2.6 });
  b.inside(p, () => {
    // Wet: the window of the studio, twice, and a light from below.
    b.mark(b.look === 'theatre' ? '#9a86d8' : b.look === 'affiche' ? '#ffffff' : '#f6eedb', [-19, -30, -13, -36, -6, -37, -9, -32, -15, -26, -19, -24], 0.9);
    b.dot(b.look === 'theatre' ? '#9a86d8' : b.look === 'affiche' ? '#ffffff' : '#f6eedb', -21, -19, 2, 3, 0.3, 0.8);
    if (b.look === 'theatre') b.stroke([-28, -3, 0, -1, 30, -4], 3, '#6b57ad', 0.2);
  });
}
/** The nib that made it, still stuck in the top of its head. */
function plume(b: Brush): void {
  b.limb(STEEL, [0, 4, 4, 2, -8, 6, 4, -14, 5], { shade: 1.4, line: 0.9 });
  b.blob(['#e8dcc0', 'W', 'p'], [3, -12, 0, -20, 4, -34, 14, -46, 26, -52, 26, -52, 27, -40, 21, -36, 23, -30, 16, -28, 15, -20, 9, -18, 7, -12], { shade: 3, rim: 1.4 });
  b.stroke([4, -13, 10, -28, 24, -49], 1.6, b.dark, 0.4);
  b.mark(RED, [20, -50, 27, -53, 27, -42, 20, -40], 1);
}

function blot(c: C, look: GameStyle, k: Critter, sim: GameSimulation): void {
  const t = sim.worldTime;
  const v = k.vy / 1000;
  const up = k.state === 'act';
  const sy = 1 + Math.min(0.35, Math.abs(v) * 0.32) + (up ? 0 : Math.sin(t * 3 + k.seed * 9) * 0.05);
  const b = pen(c, look);
  if (up) {
    // Where it will come down.
    c.globalAlpha *= 0.6;
    b.dot(b.color(RED), k.x, k.hy + 19, 26, 5);
    c.globalAlpha /= 0.6;
  } else {
    // The trail it leaves.
    c.globalAlpha *= 0.5;
    b.dot(b.color(INKY), k.x - k.facing * 16, k.hy + 19, 40, 3.4);
    c.globalAlpha /= 0.5;
  }
  c.translate(k.x, k.y + 20);
  const rig = new Rig(c, look, 'pate');
  c.save();
  c.scale(1 / sy, sy);
  rig.pin('plume', [8, 58, 32, 8], plume, 6, -37, -0.1 + Math.sin(t * 3 + k.seed * 9) * 0.06 - v * 0.3);
  rig.pin('blob', [44, 46, 44, 6], blob);
  c.restore();
  rig.show();
  c.scale(1 / sy, sy);
  if (up) for (const [dx, dy, r] of [[-20, 14, 5], [6, 24, 4], [21, 11, 3.4], [-6, 32, 2.6]]) b.egg(INKY, dx, dy + Math.sin(t * 20 + dx) * 2, r, r * 1.7, 0, { shade: r * 0.3, line: 0.7 });
  const l = towards(k, sim);
  const lid: Lid = up ? 'wide' : blinks(t, k) ? 'shut' : 'open';
  // One eye bigger than the other: nobody drew it on purpose.
  orb(b, -10, -23, 8.6, l, lid, -1, INKY);
  orb(b, 9, -25, 6.8, l, lid, 1, INKY);
  if (up) {
    const m = b.blob(['#6a1024', 'K', 'k'], [-9, -10, 0, -13, 10, -10, 8, -2, 0, 1, -7, -2], { shade: 0, line: 0.7 });
    b.inside(m, () => { b.mark(WHITE, [-7, -14, 8, -14, 8, -9, -7, -9]); b.dot(b.color(RED), 1, 0, 6, 4); });
  } else {
    b.stroke([-10, -10, -2, -5, 6, -6, 12, -11], 3, b.look === 'theatre' ? '#d8ccff' : b.look === 'affiche' ? '#ffffff' : '#f6eedb', 0.4);
    b.mark(WHITE, [3, -7, 7.6, -8.4, 7.6, -4, 4, -3], 1);
  }
}

/* ------------------------------------------------------------------ the needle: its eye is an eye */

const YARN: Mat = ['#d0342a', 'R', 'r'];
function steel(b: Brush): void {
  // Point to the right, eye to the left.
  const p = b.solid(STEEL, [-46, -4, -40, -9, -26, -9.4, -8, -6.4, 24, -3.6, 52, 0, 24, 3.6, -8, 6.4, -26, 9.4, -40, 9, -46, 4], { shade: 4, rim: 2 });
  b.inside(p, () => {
    b.stroke([-20, -3.4, 10, -2, 44, -0.6], 2, b.look === 'theatre' ? '#ffffff' : b.dark, 0.1);
    b.mark(RED, [36, -6, 60, -6, 60, 6, 36, 6, 41, 0], 1);
  });
}

/** The stitches already made: whole where they lie on this side, dotted where they run behind. */
function thread(c: C, look: GameStyle, k: Critter, sim: GameSimulation): void {
  const [a, z] = needleRun(sim, k);
  const b = pen(c, look);
  const first = Math.round((a - k.hx) / STITCH);
  const last = Math.round((z - k.hx) / STITCH);
  for (let i = first; i <= last; i++) {
    const mid = k.hx + i * STITCH;
    const x0 = Math.max(a - 16, mid - STITCH / 2);
    const x1 = Math.min(z + 16, mid + STITCH / 2);
    if (x1 - x0 < 6) continue;
    const here = needleSide(k, mid) === sim.worldSide;
    if (here) {
      const p = [x0, k.hy, (x0 + x1) / 2, k.hy - 3, x1, k.hy];
      if (look !== 'theatre') b.stroke(p, 10, look === 'affiche' ? '#ffffff' : '#f6eedb', 0.9);
      else b.stroke([x0 + 4, k.hy + 6, (x0 + x1) / 2, k.hy + 4, x1 + 4, k.hy + 6], 5, 'rgba(8,4,12,0.3)', 0.8);
      b.stroke(p, 6.4, b.dark, 0.9);
      b.stroke(p, 3.6, b.color(YARN), 0.9);
      for (let x = x0 + 8; x < x1 - 4; x += 11) b.stroke([x - 2.4, k.hy + 0.6, x + 2.4, k.hy - 4], 1.2, look === 'theatre' ? '#7a1812' : b.dark, 0.6);
    } else for (let x = x0 + 10; x < x1 - 8; x += 15) b.stroke([x, k.hy, x + 7, k.hy], 2.6, look === 'theatre' ? 'rgba(240,190,160,0.42)' : look === 'affiche' ? 'rgba(21,16,15,0.4)' : 'rgba(22,17,15,0.42)', 0.8);
    // The holes, at the places where it goes through.
    if (i < last) b.at(x1, k.hy, 0, 1, () => {
      b.egg(BLACK, 0, 0, 5.4, 7.4, 0, { shade: 0, line: 0.7 });
      for (const [q, w] of [[-1, 5], [1, 5], [-0.4, 8], [0.5, 8]]) b.stroke([q * 4, -w, q * 9, -w - 5], 1.6, b.dark, 0.4);
    });
  }
}

function needle(c: C, look: GameStyle, k: Critter, sim: GameSimulation): void {
  const t = sim.worldTime;
  const b = pen(c, look);
  // Nearer the hole, it dives; in the middle of the stitch it stands off the cloth.
  const u = (k.x - k.hx) / STITCH;
  const mid = 1 - Math.min(1, Math.abs(u - Math.round(u)) * 2);
  const turn = k.state === 'rest' ? clamp(k.t / 0.35) : 0;
  c.translate(k.x, k.y - mid * 5);
  c.scale(k.facing * Math.cos(turn * Math.PI), 1);
  const lean = (0.5 - mid) * 0.16 + Math.sin(t * 9) * 0.03;
  c.rotate(lean);
  // The end of the thread, whipping behind it.
  const tail: number[] = [-38, 0];
  for (let i = 1; i < 8; i++) tail.push(-38 - i * 9, Math.sin(t * 11 - i * 0.8) * i * 1.7 + i * 0.6);
  if (look !== 'theatre') b.stroke(tail, 9, look === 'affiche' ? '#ffffff' : '#f6eedb', 0.5);
  b.stroke(tail, 6, b.dark, 0.5);
  b.stroke(tail, 3.4, b.color(YARN), 0.5);
  const rig = new Rig(c, look, 'aiguille');
  rig.pin('steel', [50, 14, 56, 14], steel);
  rig.show();
  const [lx, ly] = towards(k, sim);
  orb(b, -33, 0, 7.4, [lx * k.facing, ly], blinks(t, k) ? 'shut' : 'angry', 1, STEEL, t);
}

/* ------------------------------------------------------------------ the mask: it laughs in front, it weeps behind */

const CHINA: Mat = ['#f6e8cd', 'W', 'p'];
const MOON: Mat = ['#bccbe0', 'W', 'p'];
function face(b: Brush, weeps: boolean): void {
  const m = weeps ? MOON : CHINA;
  const p = b.blob(m, [-29, -26, -14, -33, 0, -35, 14, -33, 29, -26, 32, -8, 28, 12, 17, 28, 0, 36, -17, 28, -28, 12, -32, -8], { shade: 9, rim: 3 });
  b.inside(p, () => {
    // Gilding on the brow, cracks in the glaze.
    b.mark(BRASS, [-34, -40, 34, -40, 34, -25, 18, -25, 0, -17, -18, -25, -34, -25], 1);
    b.stroke([-30, -23, -16, -24, 0, -15.5, 16, -24, 30, -23], 1.8);
    b.stroke([24, 6, 18, 12, 20, 18, 14, 24], 1.3, b.dark, 0.2);
    b.stroke([18, 12, 12, 13], 1, b.dark, 0.2);
    if (!weeps) { b.dot(b.look === 'theatre' ? '#e88a6e' : b.color(RED), -20, 9, 6.6, 6, 0, b.look === 'theatre' ? 0.8 : 1); b.dot(b.look === 'theatre' ? '#e88a6e' : b.color(RED), 20, 9, 6.6, 6, 0, b.look === 'theatre' ? 0.8 : 1); }
  });
  b.egg(RED, 0, -28, 5, 5, 0, { shade: 1.4, line: 0.8 });
  // Brows and nose, in relief.
  for (const s of [-1, 1]) b.limb(m, weeps ? [s * 5, -15, 5, s * 14, -13, 5.4, s * 24, -7, 3.6] : [s * 5, -9, 4, s * 14, -17, 5.6, s * 25, -11, 3.6], { shade: 1.8, line: 0.9 });
  b.blob(m, [-3, -11, 3, -11, 6, 4, 8, 9, 0, 12, -8, 9, -6, 4], { shade: 3, line: 0.8 });
}

function mask(c: C, look: GameStyle, k: Critter, sim: GameSimulation): void {
  const t = sim.worldTime;
  const b = pen(c, look);
  const weeps = sim.worldSide === 1;
  const wake = k.state === 'warn' ? clamp(k.t / MASK_WAKES) : k.state === 'act' ? 1 : k.state === 'rest' ? 0.5 : 0;
  const away = Math.hypot(k.x - k.hx, k.y - k.hy);
  // Its nail in the set, and the spring that holds it.
  if (away > 6) {
    const a = Math.atan2(k.y - k.hy, k.x - k.hx);
    b.at(k.hx, k.hy, a, 1, () => {
      const n = 22;
      const p: number[] = [];
      for (let i = 0; i <= n; i++) p.push((away * i) / n, Math.sin(i * Math.PI) + (i % 2 ? 1 : -1) * 11 * Math.min(1, i / 2, (n - i) / 2));
      if (look !== 'theatre') b.stroke(p, 11, look === 'affiche' ? '#ffffff' : '#f6eedb', 1);
      b.stroke(p, 6, b.dark, 1);
      b.stroke(p, 3, look === 'theatre' ? '#d3dbe4' : look === 'affiche' ? '#1b35ff' : '#f6eedb', 1);
    });
  }
  b.egg(BRASS, k.hx, k.hy, 7, 7, 0, { shade: 2 });
  c.save();
  const shake = k.state === 'warn' ? wake ** 3 * 3.4 : 0;
  c.translate(k.x + Math.sin(t * 61) * shake, k.y + Math.cos(t * 53) * shake);
  // Ribbons.
  for (const s of [-1, 1]) {
    const p: number[] = [s * 27, -14];
    for (let i = 1; i < 6; i++) p.push(s * (27 + i * 6) + Math.sin(t * 2.6 + i + s) * i * 0.9 - k.vx * (k.state === 'act' ? i * 9 : 0), -14 + i * 9 + Math.sin(t * 3 + i * 0.9) * 2);
    if (look !== 'theatre') b.stroke(p, 12, look === 'affiche' ? '#ffffff' : '#f6eedb', 0.7);
    b.stroke(p, 9, b.dark, 0.7);
    b.stroke(p, 6, weeps ? (look === 'theatre' ? '#3d6476' : b.color(['', 'B', 'k'])) : b.color(RED), 0.7);
  }
  c.rotate(k.state === 'home' ? Math.sin(t * 1.4 + k.seed * 9) * 0.05 : k.state === 'act' ? k.vx * 0.2 : 0);
  const z = 1 + wake * 0.08 + (k.state === 'act' ? 0.1 : 0);
  c.scale(z, z);
  const rig = new Rig(c, look, 'masque');
  rig.pin(weeps ? 'weeps' : 'laughs', [36, 38, 36, 40], (q) => face(q, weeps));
  rig.show();
  // Eyes: two slits, that open as it wakes.
  const [lx, ly] = k.state === 'act' ? [k.vx, k.vy] : towards(k, sim);
  for (const s of [-1, 1]) {
    const h = wake * 8.6;
    if (h < 1) b.stroke(weeps ? [s * 7, -5, s * 14, -1, s * 21, 0] : [s * 7, -3, s * 14, 0, s * 21, -4], 3, b.dark, 0.4);
    else {
      const e = b.blob(BLACK, [s * 6, -3, s * 13, -3 - h, s * 22, weeps ? 0 : -4, s * 14, -3 + h * 0.8], { shade: 0, line: 0.6, flat: true });
      b.inside(e, () => {
        b.dot(look === 'theatre' ? '#ffd24a' : look === 'affiche' ? '#ff3a1d' : '#d9261c', s * 14 + lx * 3, -3 + ly * 2.4, 4.6);
        b.dot('#fff6d6', s * 14 + lx * 3.6, -3 + ly * 3, 1.9);
      });
    }
  }
  // The mouth, up or down; when it bites, all of it.
  const gape = k.state === 'act' ? 1 : k.state === 'warn' ? Math.max(0, wake - 0.55) * 1.2 : 0;
  const w = 16;
  const e = weeps ? 1 : -1;
  const m = b.blob(BLACK, [-w, 18 + e * 4, 0, 18 - e * (3 - gape * 3) - gape * 3, w, 18 + e * 4, 8, 24 + (weeps ? -4 : 2) + gape * 10, -8, 24 + (weeps ? -4 : 2) + gape * 10], { shade: 0, line: 0.7, flat: true });
  b.inside(m, () => {
    if (gape < 0.1) return;
    for (let i = -3; i < 4; i++) {
      b.mark(WHITE, [i * 5 - 2.6, 9, i * 5 + 2.6, 9, i * 5 + 2.6, 15, i * 5, 21 + gape * 2, i * 5, 21 + gape * 2, i * 5 - 2.6, 15]);
      b.mark(WHITE, [i * 5 - 0.2, 42, i * 5 + 5, 42, i * 5 + 5, 33, i * 5 + 2.4, 26, i * 5 + 2.4, 26, i * 5 - 0.2, 33]);
    }
  });
  if (weeps) {
    const u = (t * 0.6 + k.seed) % 1;
    b.egg(['#5aa6c8', 'B', 'k'], 15, 4 + u * 26, 2.8 * (1 - u * 0.4), 4.4 * (1 - u * 0.4), 0, { shade: 0.8, line: 0.6 });
  }
  c.restore();
  if (k.state === 'warn') {
    // How long one may still stay on this side.
    c.lineCap = 'round';
    for (const [lw, col] of [[8, look === 'theatre' ? 'rgba(20,8,16,0.6)' : look === 'affiche' ? '#ffffff' : '#f6eedb'], [4.4, b.color(RED)]] as const) {
      c.strokeStyle = col;
      c.lineWidth = lw;
      c.beginPath();
      c.arc(k.hx, k.hy, 50, -Math.PI / 2, -Math.PI / 2 + wake * Math.PI * 2);
      c.stroke();
    }
    if (k.t > MASK_WAKES - 0.24) for (let i = 0; i < 9; i++) b.stroke([k.x + k.vx * (58 + i * 44), k.y + k.vy * (58 + i * 44), k.x + k.vx * (80 + i * 44), k.y + k.vy * (80 + i * 44)], 5, b.color(RED), 0.5);
  }
}

