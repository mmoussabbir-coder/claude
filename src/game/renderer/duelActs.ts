// What the confrontations of simulation/duelActs.ts look like: the clockwork rabbit and its hats, the smoke machines,
// the sewing machine and its thread, the winches and their string, the Bill Poster under his bills, the ink cat.
// World coordinates, in the three looks (./brush.ts). Pieces are cut out once and pinned (./parts.ts).

import type { GameSimulation } from '../simulation';
import { markOf, type Duel, type Mark, type Strike } from '../simulation/duels';
import { BILL_H, BILL_W, EYE, floorOf, hidden, HOP, PASTE, stringOf, threadOf } from '../simulation/duelActs';
import type { GameStyle } from '../style';
import { Brush, type Mat } from './brush';
import { drawFolk } from './folk';
import { Rig } from './parts';

type C = CanvasRenderingContext2D;
const T = 64;
const FONT = '"League Gothic", "Arial Narrow", sans-serif';
const BLACK: Mat = ['#1f1722', 'K', 'k'];
const IRON: Mat = ['#33404a', 'K', 'k'];
const WHITE: Mat = ['#fff6e2', 'W', 'p'];
const TIN: Mat = ['#efe9dc', 'W', 'p'];
const RED: Mat = ['#c4281c', 'R', 'r'];
const PINK: Mat = ['#e59a8c', 'R', 'r'];
const BRASS: Mat = ['#dca544', 'B', 'p'];
const STEEL: Mat = ['#c9d2dc', 'W', 'p'];
const WOOD: Mat = ['#b07c42', 'W', 'p'];
const CLOTH: Mat = ['#e9dcc0', 'W', 'w'];

const pen = (c: C, look: GameStyle, lw = 1.05): Brush => new Brush(c, look, undefined, lw);
const hash = (n: number): number => {
  const x = Math.sin(n * 57.3 + 4.7) * 43758.5453;
  return x - Math.floor(x);
};
const clamp = (x: number, a = 0, b = 1): number => Math.max(a, Math.min(b, x));
const alarm = (look: GameStyle): string => (look === 'affiche' ? '#e0261a' : '#d9261c');

/** A string that must be seen on any ground. */
function cord(b: Brush, p: number[], w: number, m: Mat): void {
  if (b.look !== 'theatre' && b.look !== 'neon') b.stroke(p, w + 6, b.look === 'affiche' ? '#ffffff' : '#f6eedb', 1);
  b.stroke(p, w + 2.6, b.dark, 1);
  b.stroke(p, w, b.color(m), 1);
}

/** Where something is about to land, or strike. */
function target(c: C, look: GameStyle, x: number, y: number, r: number, k: number): void {
  c.save();
  c.translate(x, y);
  c.scale(1, 0.26);
  c.strokeStyle = alarm(look);
  c.lineWidth = 7;
  c.beginPath();
  c.arc(0, 0, r, 0, 7);
  c.stroke();
  c.globalAlpha *= 0.3 + k * 0.45;
  c.fillStyle = alarm(look);
  c.beginPath();
  c.arc(0, 0, r * k, 0, 7);
  c.fill();
  c.restore();
}

/* ------------------------------------------------------------ the rabbit */

function ear(b: Brush): void {
  b.blob(TIN, [-9, 6, -17, -36, -15, -74, -3, -104, 9, -76, 13, -36, 10, 6], { shade: 7, rim: 3 });
  b.mark(PINK, [-3, -8, -9, -40, -7, -70, -3, -88, 3, -68, 5, -38]);
  b.stroke([-12, -52, 0, -49, 12, -52], 2, b.dark, 0.4);
}
function key(b: Brush): void {
  b.limb(BRASS, [0, 0, 9, -26, 0, 9], { shade: 3 });
  for (const s of [-1, 1]) {
    b.egg(BRASS, -38, s * 17, 17, 16, 0, { shade: 5, rim: 3 });
    b.egg(BLACK, -39, s * 17, 7, 6.5, 0, { shade: 0, flat: true });
  }
}
function rabbitBody(b: Brush): void {
  b.egg(WHITE, -62, -30, 17, 16, 0, { shade: 5 });
  const p = b.blob(TIN, [-50, -6, -62, -44, -46, -88, -8, -106, 28, -94, 46, -56, 40, -8, 0, 0], { shade: 15, rim: 5 });
  b.inside(p, () => {
    // A stage waistcoat painted on the tin, and the seam of the two halves.
    b.mark(RED, [-2, -112, 34, -100, 56, -56, 46, 6, 10, 6, -6, -30, -12, -74]);
    b.stroke([-4, -108, -14, -74, -8, -30, 8, 4], 4, b.color(BRASS), 0.7);
    for (let i = 0; i < 3; i++) b.egg(BRASS, 22 + i * 3 - (i === 2 ? 5 : 0), -76 + i * 25, 4.6, 4.6, 0, { shade: 1 });
    b.stroke([-56, -56, -30, -50, -12, -56], 2.4, b.dark, 0.5);
    for (let i = 0; i < 5; i++) b.dot(b.dark, -52 + i * 10, -62 + Math.sin(i) * 2, 2);
  });
}
function haunch(b: Brush): void {
  b.limb(TIN, [-6, 22, 18, 24, 26, 17, 48, 27, 13], { shade: 5, rim: 2 });
  b.stroke([32, 22, 38, 30], 2.4, b.dark, 0.4);
  b.stroke([41, 23, 46, 30], 2.4, b.dark, 0.4);
  b.blob(TIN, [-30, 14, -34, -10, -12, -32, 16, -24, 26, 4, 12, 26, -14, 28], { shade: 9, rim: 3 });
  b.egg(BRASS, -2, -2, 6, 6, 0, { shade: 2 });
  b.stroke([-5, -2, 1, -2], 2, b.dark, 0.9);
}
const foreleg = (b: Brush): void => {
  b.limb(TIN, [0, 0, 17, 9, 28, 14, 12, 52, 16], { shade: 5, rim: 2 });
  b.stroke([14, 49, 17, 57], 2.2, b.dark, 0.4);
};
function rabbitHead(b: Brush): void {
  const p = b.blob(TIN, [-24, 2, -34, -30, -14, -60, 22, -60, 50, -38, 58, -18, 42, 0, 8, 8], { shade: 10, rim: 4 });
  b.inside(p, () => {
    b.stroke([-30, -14, -10, -6, 6, 6], 2.4, b.dark, 0.5);
    b.mark(PINK, [20, -8, 27, -15, 36, -10, 29, -2], 0.55);
  });
  // A glass eye: what it wants shines in it.
  b.egg(BLACK, 16, -34, 14.5, 15.5, 0, { shade: 0 });
  b.egg(['#ffcf4a', 'W', 'p'], 17, -34, 10.5, 11.5, 0, { shade: 3, rim: 0 });
  b.dot(b.dark, 20, -33, 4.6, 7);
  b.dot('#ffffff', 14, -39, 3, 3);
  b.mark(b.dark, [1, -52, 14, -56, 30, -50, 14, -50]);
  b.blob(PINK, [52, -27, 62, -25, 57, -16], { shade: 1 });
  b.stroke([56, -16, 50, -6, 36, -5], 2.6, b.dark, 0.3);
  b.solid(WHITE, [43, -6, 53, -8, 53, 5, 44, 6], { shade: 2 });
  b.stroke([48, -7, 48, 5], 1.8, b.dark, 0.8);
  for (const y of [-16, -10, -4]) b.stroke([42, -13, 62, y - 6, 80, y - 3], 1.8, b.dark, 0.1);
}
const bow = (b: Brush): void => {
  b.blob(BLACK, [0, 0, 0, 0, -25, -16, -28, 0, -23, 15], { shade: 3 });
  b.blob(BLACK, [0, 0, 0, 0, 25, -15, 28, 1, 22, 16], { shade: 3 });
  b.egg(RED, 0, 0, 7, 8, 0, { shade: 2 });
};

export function rabbit(c: C, look: GameStyle, d: Duel, sim: GameSimulation): void {
  const t = sim.worldTime;
  const age = t - d.since;
  const rig = new Rig(c, look, 'lapin');
  const floor = floorOf(d);
  if (d.phase === 'in') {
    // Only the ears, looking for the way out.
    const out = clamp((d.until - t) / 0.3);
    c.save();
    c.translate(d.x, floor - 62 + (1 - Math.min(1, age / 0.18)) * -50 - (1 - out) * 12);
    for (const s of [-1, 1]) rig.pin('ear', [24, 110, 20, 12], ear, s * 15, 26, s * 0.2 + Math.sin(t * 13 + s) * 0.13, s * 0.94, 0.94);
    rig.show();
    c.restore();
    hat(c, look, d.x, floor, Math.sin(t * 38) * 0.05 * Math.max(0, 1 - age), 1);
    return;
  }
  const hop = d.phase === 'hop';
  const u = hop ? clamp(age / HOP) : 0;
  const dir = hop ? (d.toX >= d.fromX ? 1 : -1) : sim.player.x < d.x ? -1 : 1;
  const left = d.until - t;
  // Down on its springs before it goes, long in the air, flat when it lands.
  const crouch = hop ? 0 : Math.max(clamp(1 - left / 0.32), clamp(1 - age / 0.2));
  const sy = hop ? 1.06 - Math.sin(u * Math.PI) * 0.02 : 1 - crouch * 0.24 + Math.sin(t * 7) * 0.012;
  if (hop) target(c, look, d.toX, floor - 2, 74, u);
  c.save();
  c.translate(d.x, d.y);
  c.scale(dir, 1);
  c.rotate(hop ? (u - 0.5) * 0.95 : 0);
  c.scale(2 - sy, sy);
  const back = hop ? 0.9 * Math.sin(Math.PI * Math.min(1, u * 1.15)) : 0;
  rig.pin('key', [60, 38, 8, 38], key, -52, -66, 0.35, 1, Math.cos(t * (crouch > 0.1 ? 30 : 9)));
  rig.pin('fore', [14, 14, 26, 66], foreleg, 20, -58, hop ? -0.9 * Math.sin(u * Math.PI) : 0.1);
  rig.pin('ear', [24, 110, 20, 12], ear, 14, -146, -0.12 - (hop ? 1.0 * (1 - u * 0.7) : 0) + Math.sin(t * 3.1) * 0.05 - crouch * 0.5);
  rig.pin('body', [84, 112, 62, 10], rabbitBody);
  rig.pin('haunch', [42, 40, 60, 40], haunch, -22, -32, back);
  rig.pin('fore', [14, 14, 26, 66], foreleg, 34, -58, hop ? -1.15 * Math.sin(u * Math.PI) : -0.06);
  rig.pin('head', [40, 70, 86, 16], rabbitHead, 14, -96, hop ? (0.5 - u) * 0.5 : Math.sin(t * 2.2) * 0.04 + crouch * 0.18);
  rig.pin('ear', [24, 110, 20, 12], ear, 2, -148, -0.3 - (hop ? 1.05 * (1 - u * 0.7) : 0) + Math.sin(t * 3.1 + 0.7) * 0.06 - crouch * 0.55);
  rig.pin('bow', [32, 20, 32, 20], bow, 28, -94, 0.1);
  rig.show();
  c.restore();
}

function hatShape(b: Brush): void {
  b.solid(BLACK, [-50, 0, 50, 0, 53, -30, 60, -80, -60, -80, -53, -30], { shade: 12, rim: 4 });
  b.solid(RED, [-60, -76, 60, -76, 57.500, -56, -57.500, -56], { shade: 5 });
  b.stroke([-36, -48, -34, -26, -31, -8], 4, b.look === 'theatre' ? '#5c5268' : b.paper, 0.2);
  b.egg(BLACK, 0, -82, 90, 14, 0, { shade: 4, rim: 3 });
  b.egg(['#4a1420', 'K', 'k'], 0, -84, 60, 8, 0, { shade: 0 });
  b.stroke([-58, -83, 0, -92, 58, -83], 2.4, b.look === 'theatre' ? '#8a7f96' : b.paper, 0.2);
}
export function hat(c: C, look: GameStyle, x: number, floor: number, a: number, k: number): void {
  const rig = new Rig(c, look, 'lapin');
  rig.pin('hat', [96, 100, 96, 8], hatShape, x, floor, a, k);
  rig.show();
}

/** A board of the floor that lifts, and the two after it. */
export function wave(c: C, look: GameStyle, s: Strike & { type: 'wave' }): void {
  const dir = Math.sign(s.vx);
  const rig = new Rig(c, look, 'duel');
  for (let i = 2; i >= 0; i--) {
    const lift = [1, 0.62, 0.28][i];
    rig.pin('board', [22, 60, 22, 8], (b) => {
      b.solid(WOOD, [-15, 4, 15, 4, 14, -50, 3, -46, -4, -54, -15, -49], { shade: 6, rim: 3 });
      b.stroke([-6, -42, -4, -20, -7, 0], 2.2, b.dark, 0.3);
      b.stroke([6, -40, 5, -18, 8, 0], 2.2, b.dark, 0.3);
      b.dot(b.dark, 0, -8, 2.4);
    }, s.x - dir * i * 25, s.y + 4, dir * (0.42 - i * 0.1), 1, lift);
  }
  rig.show();
  const b = pen(c, look);
  for (let i = 0; i < 5; i++) {
    const p = (s.x * 0.011 + i * 0.23) % 1;
    b.dot(look === 'theatre' ? '#e8d2a4' : look === 'affiche' ? '#ffffff' : '#f6eedb', s.x - dir * (24 + p * 74), s.y - 6 - p * 30, 8 * (1 - p) + 2, undefined, 0, 0.8 * (1 - p));
  }
}

/* ------------------------------------------------------------- Falot's fire */

export function smoker(c: C, look: GameStyle, t: number, here: boolean): void {
  c.save();
  c.globalAlpha *= here ? 1 : 0.5;
  const rig = new Rig(c, look, 'duel');
  const grey = look === 'theatre' ? ['#efe2d2', '#d8c4b8', '#bda5a4'] : look === 'affiche' ? ['#ffffff', '#ffffff', '#ffffff'] : ['#f6eedb', '#f6eedb', '#ded3ba'];
  // Smoke cut out of paper, that grows as it rises.
  for (let i = 6; i >= 0; i--) {
    const p = (t * 0.32 + i / 7) % 1;
    const x = 26 + Math.sin(p * 5 + i) * 13 + p * 10;
    const y = -42 - p * 118;
    const r = 8 + p * 21;
    c.save();
    c.globalAlpha *= Math.min(1, (1 - p) * 2.4);
    const b = pen(c, look);
    b.blob([grey[i % 3], 'W', 'p'], [x - r, y, x - r * 0.6, y - r * 0.8, x, y - r * 0.62, x + r * 0.7, y - r * 0.8, x + r, y, x + r * 0.5, y + r * 0.6, x - r * 0.5, y + r * 0.55], { shade: r * 0.3 });
    c.restore();
  }
  rig.pin('smoker', [50, 52, 52, 36], (b) => {
    b.solid(IRON, [16, -22, 38, -22, 36, -46, 42, -50, 12, -50, 18, -46], { shade: 4, rim: 2 });
    b.solid(RED, [-44, -24, 44, -24, 46, 24, -46, 24], { shade: 9, rim: 3 });
    b.limb(BLACK, [-34, 27, 10, -26, 28, 10], { shade: 1 });
    b.limb(BLACK, [26, 28, 10, 34, 27, 10], { shade: 1 });
    b.solid(WHITE, [-37, -13, 11, -13, 11, 14, -37, 14], { shade: 2 });
    b.c.fillStyle = b.look === 'affiche' ? '#15100f' : '#1f1722';
    b.c.font = `23px ${FONT}`;
    b.c.textAlign = 'center';
    b.c.fillText('FUMÉE', -13, 9);
    b.egg(BRASS, 28, 0, 11, 11, 0, { shade: 3 });
    b.stroke([28, 0, 33, -7], 3, b.dark, 0.8);
    b.limb(BRASS, [-26, -26, 5, -20, -36, 5, 4, -36, 5, 8, -26, 5], { shade: 1 });
  }, 0, 0, Math.sin(t * 31) * 0.012);
  rig.show();
  c.restore();
}

/* ------------------------------------------------------ the sewing machine */

function machineBody(b: Brush): void {
  // The head, the long arm, the pillar: black, varnished, with gold on it.
  const p = b.blob(IRON, [-40, 62, -40, 62, -44, -20, -34, -58, 10, -66, 110, -60, 176, -66, 200, -40, 200, 60, 200, 60, 128, 60, 128, 60, 122, 14, 96, -4, 58, -2, 40, 12, 36, 62, 36, 62], { shade: 15, rim: 5 });
  const gold = b.look === 'theatre' ? '#dca544' : b.look === 'affiche' ? '#ffd23a' : b.paper;
  b.inside(p, () => {
    b.stroke([-36, 40, -36, -20, -26, -50, 12, -58, 110, -52, 172, -57], 4, gold, 0.6);
    b.stroke([136, 52, 134, 8, 104, -14, 60, -14], 3, gold, 0.4);
    for (let i = 0; i < 3; i++) { const y = -8 + i * 22; b.stroke([146, y + 14, 158, y - 4, 172, y + 4, 164, y + 14, 156, y + 4], 3, gold, 0.2); }
  });
  b.solid(STEEL, [-34, 20, 22, 20, 22, 54, -34, 54], { shade: 5, rim: 2 });
  for (const [x, y] of [[-27, 27], [15, 27], [-27, 47], [15, 47]]) b.dot(b.dark, x, y, 2.4);
  b.egg(BRASS, -6, -20, 15, 15, 0, { shade: 4 });
  b.stroke([-14, -20, 2, -20], 4, b.dark, 0.9);
}
function wheel(b: Brush): void {
  b.egg(BLACK, 0, 0, 42, 42, 0, { shade: 6, rim: 4 });
  b.egg(BRASS, 0, 0, 33, 33, 0, { shade: 4 });
  for (let i = 0; i < 5; i++) b.at(0, 0, (i / 5) * Math.PI * 2, 1, () => { b.egg(BLACK, 0, -20, 7, 8, 0, { shade: 0, flat: true }); });
  b.egg(BLACK, 0, 0, 9, 9, 0, { shade: 1 });
  b.limb(RED, [0, -37, 12, 0, -40, 13], { shade: 3 });
}
function reel(b: Brush): void {
  b.solid(RED, [-30, -30, 30, -30, 34, 0, 30, 30, -30, 30, -34, 0], { shade: 10, rim: 3 });
  for (let i = 0; i < 8; i++) b.stroke([-31, -25 + i * 7, 0, -21 + i * 7, 31, -27 + i * 7], 2.4, b.look === 'theatre' ? '#7a1210' : b.dark, 0.5);
  for (const y of [-38, 38]) {
    b.limb(WOOD, [-36, y, 17, 36, y, 17], { shade: 5, rim: 2 });
    b.stroke([-28, y - 1, 0, y + 2, 28, y - 1], 2, b.dark, 0.2);
  }
}

export function sewing(c: C, look: GameStyle, d: Duel, sim: GameSimulation): void {
  const t = sim.worldTime;
  const age = t - d.since;
  const b = pen(c, look);
  const floor = floorOf(d);
  const rest = d.y + 62 + 96;
  const down = d.phase === 'stab' || d.phase === 'stuck';
  const tip = d.phase === 'stab' ? rest + (floor + 10 - rest) * clamp(age / 0.05) : d.phase === 'stuck' ? floor + 10 : d.phase === 'aim' ? rest - 44 * clamp(age / 0.2) + Math.sin(t * 70) * 3 : d.phase === 'lift' || d.phase === 'hurt' ? floor - (floor - rest) * clamp(age / 0.16) : rest + (d.phase === 'still' ? 0 : Math.sin(t * 16) * 14);
  // The rail it runs along.
  for (const y of [0, 14]) cord(b, [d.left + T, d.top + T + 8 + y, (d.left + d.right) / 2, d.top + T + 8 + y, d.right - T, d.top + T + 8 + y], 5, STEEL);
  if (d.phase === 'aim') {
    c.save();
    c.strokeStyle = alarm(look);
    c.lineWidth = 3 + clamp(age / 0.5) * 5;
    c.setLineDash([18, 12]);
    c.lineDashOffset = -t * 120;
    c.beginPath();
    c.moveTo(d.x, tip + 8);
    c.lineTo(d.x, floor);
    c.stroke();
    c.restore();
    target(c, look, d.x, floor - 2, 38, clamp(age / 0.5));
  }
  const m = markOf(d);
  const eye = tip - (EYE + 10);
  const thread = threadOf(d);
  if (m) {
    const here = m.side === 2 || m.side === sim.worldSide;
    c.save();
    c.globalAlpha *= here ? 1 : 0.4;
    if (thread) {
      const tw = Math.sin(t * 90) * 3;
      cord(b, [thread[0], thread[1], (thread[0] + thread[2]) / 2 + tw, (thread[1] + thread[3]) / 2 - tw, thread[2], thread[3]], here ? 9 : 5, RED);
    } else cord(b, [m.x, m.y, m.x + (d.x - m.x) * 0.3, m.y + 60 + Math.sin(t * 2) * 8, m.x + (d.x - m.x) * 0.75, d.y + 84, d.x - 4, Math.min(eye, d.y + 90)], 4, RED);
    const rig = new Rig(c, look, 'duel');
    rig.pin('reel', [48, 50, 48, 50], reel, m.x, m.y, Math.sin(t * (thread ? 40 : 6)) * 0.05);
    rig.show();
    c.restore();
  }
  // The needle, as thick as an arm, with its eye.
  b.solid(STEEL, [d.x - 11, d.y + 40, d.x + 11, d.y + 40, d.x + 11, Math.max(d.y + 60, tip - 260), d.x - 11, Math.max(d.y + 60, tip - 260)], { shade: 5, rim: 2 });
  b.solid(STEEL, [d.x - 8, Math.max(d.y + 56, tip - 270), d.x + 8, Math.max(d.y + 56, tip - 270), d.x + 8, tip - 40, d.x + 1, tip, d.x - 1, tip, d.x - 8, tip - 40], { shade: 4, rim: 2 });
  if (eye > d.y + 70) {
    b.egg(STEEL, d.x, eye, 14, 21, 0, { shade: 3 });
    b.egg(BLACK, d.x, eye, 6, 13, 0, { shade: 0, flat: true });
  }
  const flip = d.x > (d.left + d.right) / 2 ? -1 : 1;
  const hurt = t - d.hitT0 < 0.8;
  c.save();
  c.translate(d.x + (hurt ? Math.sin(t * 60) * 5 : 0), d.y + (d.phase === 'aim' ? -8 * clamp(age / 0.2) : down ? 6 : 0));
  c.scale(flip, 1);
  const rig = new Rig(c, look, 'couture');
  for (const x of [0, 150]) rig.pin('trolley', [26, 44, 26, 16], (q) => { q.limb(BLACK, [0, -26, 13, 0, 8, 15], { shade: 2 }); q.egg(BRASS, 0, -30, 13, 13, 0, { shade: 3 }); q.egg(BLACK, 0, -30, 4, 4, 0, { shade: 0 }); }, x, -62);
  rig.pin('wheel', [50, 50, 50, 50], wheel, 214, -18, d.phase === 'still' ? 0.4 : d.phase === 'track' ? t * 11 : d.phase === 'stuck' ? Math.sin(t * 50) * 0.09 : t * 22, 0.9);
  rig.pin('body', [52, 74, 208, 70], machineBody);
  rig.pin('name', [56, 24, 56, 24], (q) => {
    q.c.fillStyle = q.look === 'theatre' ? '#dca544' : q.look === 'affiche' ? '#ffd23a' : q.paper;
    q.c.font = `38px ${FONT}`;
    q.c.textAlign = 'center';
    q.c.fillText('SANS FIN', 0, 14, 104);
  }, 70, -33, 0, flip, 1);
  rig.pin('lever', [12, 50, 24, 10], (q) => { q.limb(STEEL, [0, 0, 9, 4, -22, 8, 14, -38, 9], { shade: 2 }); q.egg(BLACK, 15, -39, 3, 3, 0, { shade: 0, flat: true }); }, -26, 6 - (down || d.phase === 'still' ? 0 : Math.sin(t * 16) * 8), -0.2);
  rig.show();
  if (hurt || d.phase === 'stuck') {
    // It strains: steam, and little lines round the head.
    const q = pen(c, look);
    for (let i = 0; i < 6; i++) { const a = -2.7 + i * 0.36; const r = 92 + ((t * 5 + i) % 1) * 18; q.stroke([Math.cos(a) * r, Math.sin(a) * r, Math.cos(a) * (r + 24), Math.sin(a) * (r + 24)], 5, look === 'encre' ? '#d9261c' : hurt ? '#ffd23a' : '#ffffff', 0.4); }
  }
  c.restore();
}

/** Three hoops of thread left in the floor. */
export function stitch(c: C, look: GameStyle, s: Strike & { type: 'stitch' }, t: number): void {
  const rig = new Rig(c, look, 'duel');
  const k = clamp((t - s.t0) / 0.14) * clamp((s.end - t) / 0.25);
  rig.pin('stitch', [44, 52, 44, 8], (b) => {
    for (const x of [-24, 0, 24]) {
      const p = [x - 13, 4, x - 14, -26, x, -45, x + 14, -26, x + 13, 4];
      b.stroke(p, 11, b.dark, 1);
      b.stroke(p, 7, b.color(RED), 1);
      b.stroke([x - 11, -24, x - 1, -40], 2.4, b.look === 'theatre' ? '#ff9a80' : '#ffffff', 0.2);
    }
  }, s.x, s.y, 0, 1, Math.max(0.02, k));
  rig.show();
}

/* ------------------------------------------------------------ the winches */

function winchFrame(b: Brush): void {
  b.limb(IRON, [-34, 30, 13, -4, -26, 12], { shade: 3, rim: 2 });
  b.limb(IRON, [34, 30, 13, 4, -26, 12], { shade: 3, rim: 2 });
  b.limb(WOOD, [-54, 31, 13, 54, 31, 13], { shade: 4, rim: 2 });
  for (const x of [-44, 44]) b.egg(BRASS, x, 30, 4.6, 4.6, 0, { shade: 1 });
}
function gear(b: Brush): void {
  const p: number[] = [];
  for (let i = 0; i < 14; i++) for (const [r, o] of [[37, -0.15], [47, -0.08], [47, 0.08], [37, 0.15]]) { const a = (i / 14) * Math.PI * 2 + o; p.push(Math.cos(a) * r, Math.sin(a) * r); }
  b.solid(RED, p, { shade: 7, rim: 3 });
  b.egg(BLACK, 0, 0, 29, 29, 0, { shade: 2 });
}
function drum(b: Brush): void {
  b.egg(WOOD, 0, 0, 25, 25, 0, { shade: 6, rim: 2 });
  for (let r = 21; r > 7; r -= 4.5) { b.c.strokeStyle = b.look === 'theatre' ? '#6a4420' : b.dark; b.c.lineWidth = 2; b.c.beginPath(); b.c.arc(0, 0, r, 0.3, 5.9); b.c.stroke(); }
  b.egg(BRASS, 0, 0, 6, 6, 0, { shade: 1 });
}
const crank = (b: Brush): void => {
  b.limb(STEEL, [0, 0, 10, 0, -44, 9], { shade: 2 });
  b.limb(WOOD, [-2, -46, 13, 22, -46, 12], { shade: 3 });
};

export function winches(c: C, look: GameStyle, d: Duel, sim: GameSimulation): void {
  const t = sim.worldTime;
  const live = markOf(d);
  const seen = new Set<string>();
  const b = pen(c, look);
  const line = stringOf(sim, d);
  for (const m of live ? [live, ...d.marks] : d.marks) {
    if (seen.has(`${m.x}`)) continue;
    seen.add(`${m.x}`);
    const on = m === live;
    const pull = on && d.phase === 'pull';
    const face = m.x < (d.left + d.right) / 2 ? 1 : -1;
    c.save();
    c.translate(m.x, floorOf(d));
    c.scale(face, 1);
    const rig = new Rig(c, look, 'treuil');
    const a = pull ? -d.len / 22 : on ? Math.sin(t * 30) * 0.05 : 0.4;
    c.scale(1.55, 1.55);
    c.translate(0, -36);
    rig.pin('gear', [52, 52, 52, 52], gear, 0, -10, a);
    rig.pin('frame', [66, 44, 66, 42], winchFrame);
    rig.pin('drum', [30, 30, 30, 30], drum, 0, -10, a);
    rig.pin('crank', [14, 60, 40, 12], crank, 0, -10, a * 1.0);
    rig.show();
    if (on && !pull) {
      // The string is wound up, ready to be thrown: a loop turns over it.
      const q = Math.sin(t * 12);
      b.stroke([0, -10, 20 * q, -70, 34 + q * 20, -112, 60 - q * 26, -92, 34 + q * 12, -74], 9, b.dark, 0.9);
      b.stroke([0, -10, 20 * q, -70, 34 + q * 20, -112, 60 - q * 26, -92, 34 + q * 12, -74], 5, b.color(CLOTH), 0.9);
    }
    c.restore();
  }
  if (!line) return;
  const [x0, y0, x1, y1] = line;
  const slack = Math.max(0, d.len - Math.hypot(x1 - x0, y1 - y0));
  const taut = slack < 6;
  const sag = Math.min(150, Math.sqrt(slack) * 9);
  const hum = taut ? Math.sin(t * 80) * 2.4 : 0;
  const mid = [(x0 + x1) / 2, Math.min(floorOf(d) - 4, (y0 + y1) / 2 + sag + hum)];
  // It turns red as it becomes short: scissors, quick.
  const short = clamp(1 - d.len / (9 * T));
  cord(b, [x0, y0 - 38, mid[0], mid[1], x1, y1 + 2], taut ? 5 : 6, short > 0.35 && Math.sin(t * (10 + short * 20)) > 0 ? RED : CLOTH);
  b.egg(CLOTH, x1, y1 + 2, 9, 7, 0.4, { shade: 2 });
}

/* -------------------------------------------------------- the Bill Poster */

const COLOURS = ['#ffd23a', '#3ad1c0', '#ff8a3a', '#ffffff'];

/** The bills on the wall. From the front they are all alike; from behind one sees the paste, and him. */
export function wall(c: C, look: GameStyle, d: Duel, sim: GameSimulation, bill: (b: Brush, w: number, h: number, n: number, paper: string, wide: boolean, en: boolean) => void, en: boolean): void {
  const t = sim.worldTime;
  const behind = sim.worldSide === 1;
  const age = t - d.since;
  const k = d.phase === 'paste' ? clamp(age / (PASTE * 0.8)) : 1;
  const n = d.count % 4;
  for (const i of d.up) {
    const m = d.marks[i];
    const rig = new Rig(c, look, 'wall');
    const [w, h] = [BILL_W, BILL_H];
    c.save();
    c.translate(m.x, m.y);
    c.rotate((hash(i + d.count * 7) - 0.5) * 0.07);
    c.save();
    if (k < 1) {
      // Unrolled from the top, behind the brush.
      c.beginPath();
      c.rect(-w, -h / 2 - 14, w * 2, (h + 28) * k);
      c.clip();
    }
    if (behind) {
      rig.pin(`back`, [w / 2 + 8, h / 2 + 8, w / 2 + 8, h / 2 + 8], (b) => {
        const p = b.solid(CLOTH, [-w / 2, -h / 2, w / 2, -h / 2 + 3, w / 2 - 3, h / 2, -w / 2 + 2, h / 2 - 3], { shade: 6 });
        b.inside(p, () => { for (let q = 0; q < 9; q++) { const y = -h / 2 + 10 + q * 22; b.stroke([-w / 2 + 8, y + 10, -20, y - 6, 30, y + 14, w / 2 - 8, y], 7, b.look === 'theatre' ? '#d8c8a4' : b.look === 'affiche' ? '#d4dcff' : '#ded3ba', 0.4); } });
      });
    } else rig.pin(`front${n}${en ? 'en' : ''}`, [w / 2 + 8, h / 2 + 8, w / 2 + 8, h / 2 + 8], (b) => bill(b, w, h, n, COLOURS[n], false, en));
    rig.show();
    c.restore();
    if (k < 1) {
      const y = -h / 2 + h * k;
      const x = Math.sin(age * 26 + i) * w * 0.32;
      rig.pin('brush', [40, 16, 40, 74], (b) => {
        b.limb(WOOD, [0, 12, 14, 0, 66, 12], { shade: 3 });
        b.solid(RED, [-32, -2, 32, -2, 30, 14, -30, 14], { shade: 3 });
        for (let q = -4; q <= 4; q++) b.stroke([q * 7, 0, q * 7.4, -12], 5, b.color(CLOTH), 0.7);
      }, x, y);
      rig.show();
    }
    c.restore();
  }
  if (d.phase === 'paste') return;
  const him = hidden(d, t);
  if (behind) {
    const going = d.going >= 0;
    const face = going ? (d.marks[d.going].x < d.marks[d.at].x ? -1 : 1) : sim.player.x < him.x ? -1 : 1;
    c.save();
    c.translate(him.x, him.y + BILL_H / 2 - 12 + (going ? -Math.abs(Math.sin(t * 16)) * 7 : 0));
    if (going) c.rotate(face * 0.12);
    drawFolk(c, 'colleur', look, 0, 0, t, { talk: false, facing: face, mood: going ? 'worry' : 'joy' });
    c.restore();
  } else if (d.going >= 0) {
    // From the front, only a lump that runs under the paper.
    const b = pen(c, look);
    const y = him.y + Math.sin(t * 22) * 3;
    const paper = look === 'theatre' ? '#e9dcc0' : look === 'affiche' ? '#ffffff' : '#f6eedb';
    b.blob([paper, 'W', 'p'], [him.x - 46, y + 40, him.x - 40, y - 14, him.x, y - 44, him.x + 40, y - 14, him.x + 46, y + 40, him.x, y + 52], { shade: 13 });
    // His boots stick out.
    for (const s of [-1, 1]) {
      const run = Math.sin(t * 22 + (s > 0 ? 0 : Math.PI));
      b.limb(BLACK, [him.x + s * 14, y + 44, 13, him.x + s * 14 + run * 12, y + 64, 11, him.x + s * 14 + run * 12 + Math.sign(d.marks[d.going].x - him.x) * 14, y + 67 - Math.max(0, run) * 8, 13], { shade: 2 });
    }
    for (const s of [-1, 1]) b.stroke([him.x + s * 18, y - 24, him.x + s * 26, y + 4, him.x + s * 22, y + 32], 3, b.dark, 0.1);
  }
}

/* ----------------------------------------------------------------- the cat */

const CAT: Mat = ['#1c1a24', 'K', 'k'];
const EYES: Mat = ['#ffd23a', 'W', 'p'];

function catBody(b: Brush): void {
  b.blob(CAT, [-84, 0, -92, -34, -66, -72, -8, -84, 52, -70, 80, -30, 78, 0, 0, 3], { shade: 12, rim: 4 });
  const white = b.look === 'theatre' ? '#5c5268' : b.paper;
  b.stroke([-66, -58, -40, -70, -12, -74], 3, white, 0.1);
  b.stroke([-72, -40, -50, -52, -30, -56], 2.4, white, 0.1);
  for (const [x, w] of [[36, 34], [62, 30]]) { b.limb(CAT, [x - 8, -10, 20, x + w * 0.4, -8, 19], { shade: 2 }); b.stroke([x + 7, -12, x + 9, -4], 2, white, 0.4); }
}
function catLong(b: Brush): void {
  b.blob(CAT, [-96, 6, -88, -22, -40, -34, 30, -34, 78, -26, 88, 0, 60, 18, -10, 16, -64, 24], { shade: 9, rim: 4 });
  for (const [x, y, a, z] of [[70, 6, 122, 28], [58, 14, 104, 44], [-78, 12, -128, 34], [-66, 18, -112, 52]]) b.limb(CAT, [x, y, 25, (x + a) / 2, (y + z) / 2 + 3, 19, a, z, 17], { shade: 3 });
}
const catHead = (open: number) => (b: Brush): void => {
  for (const s of [-1, 1]) {
    b.blob(CAT, [s * 12, -38, s * 12, -38, s * 34, -78 - open * 10, s * 34, -78 - open * 10, s * 46, -24, s * 46, -24], { shade: 3 });
    b.mark(RED, [s * 22, -42, s * 22, -42, s * 33, -66 - open * 9, s * 33, -66 - open * 9, s * 39, -34, s * 39, -34], 0.9);
  }
  b.blob(CAT, [-50, -14, -44, -40, 0, -50, 44, -40, 50, -14, 30, 10, 0, 16, -30, 10], { shade: 8, rim: 3 });
  const paper = b.look === 'theatre' ? '#fff6e2' : b.paper;
  for (const s of [-1, 1]) {
    if (open < 0.2) b.stroke([s * 34, -20, s * 21, -13, s * 9, -18], 5, paper, 0.3);
    else {
      b.egg(EYES, s * 21, -18, 15 + open * 2, 5 + open * 11, 0, { shade: 0, line: 0.4 });
      b.dot(open > 0.8 ? '#d9261c' : b.dark, s * 21 + 1, -18, open > 0.8 ? 4.6 : 3, 4 + open * 9);
    }
    for (const y of [-4, 2, 8]) b.stroke([s * 16, 1, s * 42, y - 4, s * 68, y], 2.2, paper, 0.1);
  }
  b.blob(RED, [-6, -3, 6, -3, 0, 4], { shade: 0 });
  b.stroke([-10, 9, -4, 11, 0, 5, 4, 11, 10, 9], 2.6, paper, 0.4);
};
const HEADS = [catHead(0), catHead(0.45), catHead(1)] as const;

function tail(b: Brush, t: number, x: number, y: number, up: number): void {
  const s = Math.sin(t * (up > 0.5 ? 9 : 2)) * (up > 0.5 ? 8 : 16);
  b.limb(CAT, [x, y, 20, x - 40, y - 6 - up * 20, 19, x - 62 + s * 0.4, y - 34 - up * 46, 17, x - 44 + s, y - 66 - up * 60, 13], { shade: 4, rim: 2 });
}

export function cat(c: C, look: GameStyle, d: Duel, sim: GameSimulation): void {
  const t = sim.worldTime;
  const age = t - d.since;
  const rig = new Rig(c, look, 'chat');
  const b = pen(c, look);
  const face = (d.phase === 'leap' ? d.toX < d.fromX : sim.player.x < d.x) ? -1 : 1;
  const flying = d.phase === 'leap' || d.phase === 'pounce';
  const u = d.phase === 'pounce' ? clamp(age / 0.14) : 0;
  const x = d.x + (d.phase === 'pounce' ? (d.toX - d.x) * u : 0);
  const y = d.y + (d.phase === 'pounce' ? (d.toY - d.y) * u : 0);
  if (d.phase === 'pounce') b.stroke([d.x, d.y, (d.x + x) / 2, (d.y + y) / 2 - 20, x, y], 60, b.dark, 0.05);
  c.save();
  if (flying) {
    const a = d.phase === 'pounce' ? Math.atan2(d.toY - d.y, Math.abs(d.toX - d.x)) : (age / 1.15 - 0.5) * 1.1;
    c.translate(x, y);
    c.scale(face, 1);
    c.rotate(a);
    tail(b, t, -84, 0, 0.3);
    rig.pin('long', [138, 44, 132, 64], catLong);
    rig.pin('head2', [78, 96, 78, 24], HEADS[2], 86, -20, -0.1);
    rig.show();
  } else {
    const look3 = d.phase === 'look' ? 2 : d.phase === 'prick' ? 1 : 0;
    const up = look3 === 2 ? 1 : look3 === 1 ? 0.6 : 0;
    const breath = Math.sin(t * 2.2) * 0.02 * (1 - up);
    c.translate(d.x, d.y + 32);
    c.scale(face, 1);
    tail(b, t, -70, -14, up);
    rig.pin('body', [100, 92, 92, 10], catBody, 0, 0, 0, 1 - up * 0.06, 1 + breath + up * 0.12);
    const jolt = age < 0.16 && look3 ? (1 - age / 0.16) * 12 : 0;
    rig.pin(`head${look3}`, [78, 96, 78, 24], HEADS[look3], 44, -52 - up * 40 - jolt, up ? 0 : 0.14 + breath, 1 + up * 0.14);
    rig.show();
    if (!look3) {
      // Asleep: little curls that rise. Purring when it is over.
      for (let i = 0; i < 3; i++) {
        const p = (t * 0.35 + i / 3) % 1;
        c.save();
        c.globalAlpha *= Math.sin(p * Math.PI);
        b.stroke([92 + p * 34, -100 - p * 64, 104 + p * 34, -108 - p * 64, 110 + p * 34, -98 - p * 64, 102 + p * 34, -94 - p * 64], 4, look === 'encre' ? b.dark : '#fff6e2', 0.3);
        c.restore();
      }
    } else if (look3 === 2) for (let i = 0; i < 9; i++) { const a = -Math.PI * (i / 8); const r = 92 + ((t * 3 + i * 0.37) % 1) * 26; b.stroke([44 + Math.cos(a) * r, -104 + Math.sin(a) * r, 44 + Math.cos(a) * (r + 34), -104 + Math.sin(a) * (r + 34)], 6, alarm(look), 0.2); }
  }
  c.restore();
  if (d.phase === 'leap' || !markOf(d)) return;
  // Over each of them, what he sees: an eye that opens. Red: do not move.
  const open = d.phase === 'look' || d.phase === 'pounce' ? 1 : d.phase === 'prick' ? 0.5 : 0;
  for (const p of sim.livingPlayers()) {
    if (p.x < d.left || p.x > d.right || p.y < d.top || p.y > d.bottom) continue;
    const s = open === 1 ? 1.25 + Math.sin(t * 26) * 0.06 : open ? 1.3 : 0.85;
    b.at(p.x, p.y - 66, 0, s, () => {
      if (!open) {
        cord(b, [-17, -2, 0, 7, 17, -2], 4, WHITE);
        return;
      }
      b.blob(open === 1 ? RED : WHITE, [-22, 0, -22, 0, 0, -15 * open - 2, 22, 0, 22, 0, 0, 15 * open + 2], { shade: 0 });
      b.dot(open === 1 ? '#ffffff' : b.dark, 0, 0, 7, 7 * Math.min(1, open + 0.2));
      b.dot(b.dark, 0, 0, 3.4, 3.4);
    });
  }
}

/** The mark to reach, whose drawing is the duel's own. */
export function markOwn(c: C, look: GameStyle, d: Duel, m: Mark, t: number, here: boolean): void {
  if (d.kind !== 'lapin') return;
  c.save();
  c.globalAlpha *= here ? 1 : 0.42;
  hat(c, look, m.x, floorOf(d), Math.sin(t * 9) * 0.015, 1);
  c.restore();
}

/** Before it starts, and once it is over: each in its place, at rest. */
export function atRest(d: Duel, now: number): Duel | null {
  const still = { ...d, on: false, strikes: [], hitT0: -9, since: now - 9, until: now + 9 };
  const last = d.marks[d.marks.length - 1];
  if (d.kind === 'falot') return still;
  if (d.kind === 'lapin') return d.beaten ? { ...still, phase: 'in', x: last.x, y: floorOf(d) } : { ...still, phase: 'sit', x: d.left + T * 12.5, y: floorOf(d) };
  if (d.kind === 'machine') return { ...still, phase: 'still', x: d.beaten && d.on ? d.x : (d.left + d.right) / 2, y: d.top + T * 2.6 };
  if (d.kind === 'treuil') return { ...still, phase: 'still' };
  if (d.kind === 'chat') return { ...still, phase: 'away', ...(d.beaten ? { x: last.x, y: last.y } : { x: d.marks[0].x, y: d.marks[0].y }) };
  return null;
}

/** He has come down from the wall, and has something to give. */
export function foundPoster(c: C, look: GameStyle, d: Duel, sim: GameSimulation): void {
  const x = clamp(d.x, d.left + T * 5, d.right - T * 5);
  drawFolk(c, 'colleur', look, x, floorOf(d), sim.worldTime, { talk: false, facing: sim.player.x < x ? -1 : 1, mood: 'sad' });
}
