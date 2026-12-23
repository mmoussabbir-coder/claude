// The three confrontations (simulation/duels.ts): Falot in his basket with the hose, the Bill Poster and his bills,
// the pen that strikes out. World coordinates; drawn over the light, like what runs after her.

import type { GameSimulation } from '../simulation';
import { markOf, REACH, type Duel, type Strike } from '../simulation/duels';
import { getLang } from '../i18n';
import type { GameStyle } from '../style';
import { Brush, type Mat } from './brush';
import { hand } from './cast';
import { drawFolk } from './folk';
import { Rig } from './parts';

type C = CanvasRenderingContext2D;
const T = 64;
const FONT = '"League Gothic", "Arial Narrow", sans-serif';
const HAND = '"La Belle Aurore", cursive';
/** The last line of the play, word by word. */
export const LAST_LINE: readonly [readonly string[], readonly string[]] = [['« Tenez', 'la', 'corde,', 'j’arrive', 'jusqu’à', 'vous. »'], ['“Hold', 'the', 'rope,', 'I am', 'coming', 'to you.”']];

const hash = (n: number): number => {
  const x = Math.sin(n * 57.3 + 4.7) * 43758.5453;
  return x - Math.floor(x);
};

export function drawDuels(look: GameStyle, c: C, sim: GameSimulation): void {
  const t = sim.worldTime;
  for (const d of sim.duels) {
    if (!d.on && !d.beaten) gate(c, look, d);
    if (!d.on) continue;
    if (!d.beaten) gate(c, look, d);
    for (const s of d.strikes) strike(c, look, d, s, t, sim.worldSide);
    if (!d.beaten) opponent(c, look, d, sim);
    marks(c, look, d, t, sim.worldSide);
    count(c, look, d);
  }
}

const BLACK: Mat = ['#1f1722', 'K', 'k'];
const WHITE: Mat = ['#fff6e2', 'W', 'p'];
const RED: Mat = ['#c4281c', 'R', 'r'];
const BRASS: Mat = ['#dca544', 'B', 'p'];
const CANE: Mat = ['#b07c42', 'W', 'p'];
const HEMP: Mat = ['#c9a468', 'W', 'p'];
const pen = (c: C, look: GameStyle, lw = 1.05): Brush => new Brush(c, look, undefined, lw);
const halo = (look: GameStyle): string => (look === 'affiche' ? '#ffffff' : '#f6eedb');
/** A rope or a line that must be seen on any ground. */
function cord(b: Brush, p: readonly number[], w: number, m: Mat): void {
  if (b.look !== 'theatre' && b.look !== 'neon') b.stroke(p, w + 6, halo(b.look), 1);
  b.stroke(p, w + 2.6, b.dark, 1);
  b.stroke(p, w, b.color(m), 1);
}

/** The way out stays shut until it is over: three ropes, a knot, a padlock. */
function gate(c: C, look: GameStyle, d: Duel): void {
  const x = d.right - T * 1.2;
  const b = pen(c, look);
  for (let i = 0; i < 3; i++) cord(b, [x + i * 22, d.top + T, x + i * 22 + 3, (d.top + d.bottom) / 2, x + i * 22, d.bottom - T], 6, i === 1 ? RED : HEMP);
  const y = (d.top + d.bottom) / 2;
  cord(b, [x - 10, y - 8, x + 22, y + 4, x + 54, y - 8], 7, HEMP);
  c.save();
  c.translate(x + 22, y + 14);
  const rig = new Rig(c, look, 'duel');
  rig.pin('lock', [30, 40, 30, 40], (q) => {
    q.stroke([-13, 2, -13, -16, 0, -27, 13, -16, 13, 2], 9, q.dark, 1);
    q.stroke([-13, 2, -13, -16, 0, -27, 13, -16, 13, 2], 5, q.color(['#c9d2dc', 'W', 'p']), 1);
    q.blob(BRASS, [-23, 0, -20, -4, 20, -4, 23, 0, 23, 28, 0, 34, -23, 28], { shade: 6 });
    q.egg(BLACK, 0, 12, 5, 5, 0, { shade: 0 });
    q.stroke([0, 13, 0, 23], 5, q.dark, 0.8);
  });
  rig.show();
  c.restore();
}

/** Falot's basket: borrowed from a balloon, in an act nobody remembers. */
function basket(b: Brush): void {
  const p = b.solid(CANE, [-60, -4, 60, -4, 54, 26, 47, 54, -47, 54, -54, 26], { shade: 11, rim: 3 });
  b.inside(p, () => {
    const line = b.look === 'theatre' ? '#6a4420' : b.dark;
    for (let r = 0; r < 6; r++) for (let i = -6; i <= 6; i++) b.stroke([i * 11 - 6 + (r % 2) * 5.5, 6 + r * 9, i * 11 + (r % 2) * 5.5, 2.4 + r * 9, i * 11 + 6 + (r % 2) * 5.5, 6 + r * 9], 2.6, line, 0.3);
    for (let i = -3; i <= 3; i++) b.stroke([i * 18, -6, i * 16.6, 26, i * 14.6, 56], 2, line, 0.6);
  });
  b.limb(CANE, [-63, -4, 12, 0, 1, 13, 63, -4, 12], { shade: 3, rim: 2 });
  for (let i = -5; i <= 5; i++) b.stroke([i * 11 - 3, -8, i * 11 + 4, 5], 2.4, b.look === 'theatre' ? '#6a4420' : b.dark, 0.5);
  b.limb(CANE, [-49, 54, 9, 49, 54, 9], { shade: 2 });
  // Regulation plate.
  b.solid(RED, [-20, 16, 20, 16, 20, 36, -20, 36], { shade: 3 });
  b.c.fillStyle = b.look === 'encre' ? '#f6eedb' : '#fff6e2';
  b.c.font = `17px ${FONT}`;
  b.c.textAlign = 'center';
  b.c.fillText('ART. 40', 0, 32);
}
const ballast = (b: Brush): void => {
  b.stroke([0, -20, 0, 0], 2.6, b.dark, 1);
  b.blob(['#b98f5a', 'W', 'p'], [-5, -4, 5, -4, 12, 8, 11, 21, 0, 23, -11, 21, -12, 8], { shade: 4 });
  b.stroke([-6, 0, 0, 2, 6, 0], 3, b.color(RED), 0.6);
};
function nozzle(b: Brush): void {
  b.limb(RED, [-60, 26, 19, -44, 10, 19, -14, 0, 18], { shade: 4 });
  for (let i = 0; i < 4; i++) b.stroke([-52 + i * 10, 10 - i * 4, -44 + i * 10, 24 - i * 4], 2, b.dark, 0.5);
  b.solid(BRASS, [-16, -12, 0, -12, 34, -7, 34, 7, 0, 12, -16, 12], { shade: 4, rim: 2 });
  b.solid(BRASS, [32, -10, 41, -10, 41, 10, 32, 10], { shade: 3, rim: 2 });
  b.stroke([-6, -12, -6, 12], 3, b.dark, 0.9);
  hand(b, ['#e8dcc0', 'W', 'p'], -26, 2, 0.1, 'grip', 1.1);
}

/** The pen, as long as a mast, and whoever holds it: a sleeve, a cuff, an old man's hand. */
function quill(b: Brush): void {
  b.solid(BLACK, [-13, -64, 13, -64, 15, -150, 11, -292, 0, -304, -11, -292, -15, -150], { shade: 9, flat: true });
  b.stroke([-6, -80, -8, -160, -6, -270], 4, b.look === 'theatre' ? '#5c5268' : b.paper, 0.2);
  b.solid(BRASS, [-15, -70, 15, -70, 14, -58, -14, -58], { shade: 3 });
  b.solid(['#dfe4ea', 'W', 'p'], [0, 0, 0, 0, -13, -34, -11, -58, 11, -58, 13, -34], { shade: 5 });
  b.stroke([0, -4, 0, -36], 2.4, b.dark, 0.7);
  b.egg(BLACK, 0, -38, 3.4, 3.4, 0, { shade: 0, flat: true });
  b.mark(RED, [0, 1, -8, -22, 0, -18, 8, -22], 1);
}
function sleeve(b: Brush): void {
  // Black cloth, undone at the end into what it is made of.
  b.blob(BLACK, [14, -48, 14, 48, 90, 66, 200, 88, 330, 104, 420, 120, 470, 104, 438, 88, 500, 70, 446, 50, 520, 22, 450, 10, 490, -24, 430, -30, 462, -66, 400, -62, 300, -66, 180, -62, 80, -54], { shade: 16, rim: 4 });
  for (const p of [[70, -30, 120, 10, 110, 52], [170, -44, 210, 20, 190, 76], [290, -50, 330, 30, 300, 92]]) b.stroke(p, 5, b.look === 'theatre' ? '#4a3f56' : b.look === 'affiche' ? '#1b35ff' : b.paper, 0.1);
  for (const [x, y, r] of [[500, 112, 11], [548, 60, 8], [560, -10, 12], [512, -58, 7], [590, 34, 5]]) b.egg(BLACK, x, y, r, r * 0.8, 0.3, { shade: r * 0.3 });
  b.solid(WHITE, [-24, -40, 26, -52, 28, 52, -24, 42], { shade: 8, rim: 3 });
  b.egg(BRASS, 8, 20, 8, 8, 0, { shade: 2 });
}

function opponent(c: C, look: GameStyle, d: Duel, sim: GameSimulation): void {
  const t = sim.worldTime;
  const face = sim.player.x < d.x ? -1 : 1;
  const hurt = t - d.hitT0 < 0.7;
  const shake = hurt ? Math.sin(t * 60) * 5 : 0;
  const rig = new Rig(c, look, 'duel');
  c.save();
  if (d.kind === 'falot') {
    const jet = [...d.strikes].reverse().find((s) => s.type === 'jet');
    const firing = Boolean(jet && t > jet.at && t < jet.end);
    const a = jet && jet.type === 'jet' ? jet.angle : Math.atan2(sim.player.y - d.y, sim.player.x - d.x);
    // The water pushes him back: he is heavy, but it is a good pump.
    const swing = Math.sin(t * 1.4) * 0.05 + (hurt ? Math.sin(t * 22) * 0.12 : 0) + (firing ? Math.cos(a) * 0.05 + Math.sin(t * 47) * 0.008 : 0);
    c.translate(d.x + shake, d.top);
    c.rotate(swing);
    const y = d.y - d.top;
    const b = pen(c, look);
    for (const s of [-1, 1]) {
      cord(b, [s * 30, 0, s * 42, y * 0.5, s * 58, y + 16], 4.4, HEMP);
      rig.pin('ballast', [16, 24, 16, 28], ballast, s * 50, y + 46, -swing * 2 + Math.sin(t * 2 + s) * 0.08);
    }
    drawFolk(c, 'falot', look, 0, y + 62, t, { talk: hurt || firing, facing: face, mood: hurt ? 'worry' : firing ? 'anger' : 'plain' });
    rig.pin('basket', [72, 16, 72, 64], basket, 0, y + 18);
    rig.show();
    const left = Math.cos(a - swing) < 0;
    rig.pin('nozzle', [76, 20, 50, 46], nozzle, (left ? -1 : 1) * 12, y + 4 + (firing ? Math.sin(t * 53) * 1.6 : 0), a - swing, 1, left ? -1 : 1);
    rig.show();
  } else if (d.kind === 'colleur') {
    // He leans back with his brush, then slaps the bill on with all his length.
    const next = d.strikes.filter((s) => s.type === 'bill').find((s) => t < s.at + 0.25);
    const u = next ? (t < next.at ? -Math.max(0, 1 - (next.at - t) / 0.45) : 1 - (t - next.at) / 0.25) : 0;
    c.translate(d.x + shake + face * u * 16, d.bottom - T * 2);
    c.rotate(face * u * 0.13);
    c.scale(1.7 * (1 - u * 0.05), 1.7 * (1 + u * 0.05));
    drawFolk(c, 'colleur', look, 0, 0, t, { talk: hurt, facing: face, mood: hurt ? 'worry' : u ? 'anger' : 'joy' });
  } else {
    const next = d.strikes.find((s) => s.type === 'line' && s.at > t);
    const wait = next && next.type === 'line';
    c.translate(d.x + shake, d.y + (wait ? Math.sin(t * 34) * 2 : Math.sin(t * 1.7) * 7));
    c.rotate(0.5 + (wait ? next.angle * 0.4 : Math.sin(t * 2) * 0.12));
    // Drops, from the nib.
    const b = pen(c, look);
    const dr = (t * 0.9) % 1;
    b.at(0, 0, -0.5, 1, () => b.egg(BLACK, 0, 6 + dr * dr * 120, 4.6 * (1 - dr * 0.5), 6 * (1 - dr * 0.3), 0, { shade: 1 }));
    const grip = -128;
    const turn = -0.62 + Math.sin(t * 1.3) * 0.03;
    rig.pin('sleeve', [30, 74, 600, 130], sleeve, 104, grip - 66, turn);
    rig.show();
    rig.pin('hand', [30, 130, 170, 90], (q) => q.at(0, 0, 0, 1, () => { q.lwAt(0.36, (p) => p.at(0, 0, 0, 4.6, () => hand(p, ['#efd9bd', 'W', 'p'], 0, 0, 0, 'pinch'))); }), 104, grip - 66, Math.PI + 0.5, 1, -1);
    rig.pin('quill', [20, 310, 20, 8], quill);
    rig.show();
    // Two fingers in front of it.
    rig.pin('fingers', [16, 34, 88, 44], (q) => { q.limb(['#efd9bd', 'W', 'p'], [74, -14, 28, 34, -14, 24, -4, 6, 18], { shade: 6 }); q.limb(['#efd9bd', 'W', 'p'], [80, 20, 27, 38, 28, 23, 2, 26, 17], { shade: 6 }); q.stroke([-9, 1, -5, -4, 2, -3], 2, q.dark, 0.4); }, 4, grip - 14, -0.42);
    rig.show();
  }
  c.restore();
}

function strike(c: C, look: GameStyle, d: Duel, s: Strike, t: number, face: number): void {
  if (t < s.t0) return;
  const here = s.side === 2 || s.side === face;
  const warn = t < s.at;
  const k = warn ? (t - s.t0) / Math.max(0.01, s.at - s.t0) : 0;
  c.save();
  c.globalAlpha = here ? 1 : 0.34;
  const red = look === 'affiche' ? '#e0261a' : '#d9261c';
  if (s.type === 'jet' || s.type === 'line') {
    c.translate(s.x, s.y);
    c.rotate(s.angle);
    const from = s.type === 'jet' ? 34 : -REACH;
    if (warn) {
      c.strokeStyle = red;
      c.lineWidth = 2.5 + k * 4;
      c.setLineDash([18, 12]);
      c.lineDashOffset = -t * 90;
      c.beginPath();
      c.moveTo(from, 0);
      c.lineTo(REACH, 0);
      c.stroke();
    } else if (s.type === 'jet') {
      const len = REACH * Math.min(1, (t - s.at) / 0.16);
      if (!here) {
        c.strokeStyle = '#cfe6ee';
        c.lineWidth = 2;
        c.setLineDash([10, 8]);
        c.strokeRect(from, -s.width / 2, len, s.width);
      } else {
        // Water, cut out of three papers; it widens, and falls to pieces at the end.
        const band = (k: number, col: string, ph: number): void => {
          c.fillStyle = col;
          c.beginPath();
          c.moveTo(from - 2, -8 * k);
          for (let x = from; x <= len; x += 14) c.lineTo(x, -(s.width / 2) * k * (0.62 + Math.min(1, x / 260) * 0.38) - Math.sin(x * 0.05 - t * 34 + ph) * 4.5);
          c.quadraticCurveTo(len + 26 * k, 0, len, (s.width / 2) * k);
          for (let x = len; x >= from; x -= 14) c.lineTo(x, (s.width / 2) * k * (0.62 + Math.min(1, x / 260) * 0.38) + Math.sin(x * 0.06 - t * 31 + ph) * 4.5);
          c.closePath();
          c.fill();
        };
        band(1.24, look === 'affiche' ? '#ffffff' : look === 'encre' ? '#16110f' : '#143044', 0);
        band(1.02, look === 'affiche' ? '#1b35ff' : look === 'encre' ? '#f6eedb' : '#4f97b4', 0);
        band(0.66, look === 'encre' ? '#ded3ba' : '#a9dcea', 1.4);
        band(0.3, '#f8feff', 2.6);
        const b = pen(c, look);
        for (let i = 0; i < 16; i++) {
          const x = from + ((hash(i) + t * (1.7 + hash(i + 3))) % 1) * (len - from);
          const y = (hash(i + 20) - 0.5) * s.width * 0.8;
          b.stroke([x, y, x + 30, y + Math.sin(i) * 4, x + 64, y], 3, i % 3 ? '#f8feff' : look === 'encre' ? '#16110f' : '#2f7694', 0.1);
        }
        c.fillStyle = '#f4fcff';
        for (let i = 0; i < 26; i++) {
          const p = (hash(i) + t * 2.6) % 1;
          c.beginPath();
          c.arc(from + p * len, (hash(i + 40) - 0.5) * 80 * (0.4 + p), 3 + hash(i + 9) * 5, 0, 7);
          c.fill();
        }
      }
    } else {
      const u = Math.min(1, (t - s.at) / 0.07);
      const fade = Math.min(1, (s.end - t) / 0.16);
      c.fillStyle = '#16110f';
      c.beginPath();
      const w = (s.width / 2 + 5) * fade;
      for (let x = -REACH; x <= -REACH + 2 * REACH * u; x += 18) c.lineTo(x, -w - 3 - Math.sin(x * 0.013 + s.t0 * 7) * 5 - hash(Math.round(x) + s.t0) * 3);
      for (let x = -REACH + 2 * REACH * u; x >= -REACH; x -= 18) c.lineTo(x, w + 3 + Math.sin(x * 0.017 + s.t0 * 5) * 5 + hash(Math.round(x) + s.t0 + 5) * 3);
      c.closePath();
      if (here) {
        c.save();
        c.strokeStyle = look === 'affiche' ? '#ffffff' : '#f6eedb';
        c.lineWidth = 8;
        c.lineJoin = 'round';
        c.stroke();
        c.fill();
        // Dry bristles: the paper shows through in long scratches.
        const b = pen(c, look);
        for (let i = 0; i < 26; i++) { const x = -REACH + hash(i + s.t0) * 2 * REACH * u; const y = (hash(i * 3 + s.t0) - 0.5) * w * 1.7; b.stroke([x, y, x + 60, y + 1.5, x + 90 + hash(i) * 130, y], 2.2, i % 5 ? 'rgba(246,238,219,0.4)' : '#d9261c', 0.05); }
        c.restore();
      } else {
        c.strokeStyle = '#16110f';
        c.lineWidth = 2;
        c.setLineDash([10, 9]);
        c.stroke();
      }
    }
  } else if (s.type === 'bill') {
    const paper = ['#ffd23a', '#ffffff', '#3ad1c0', '#ff8a3a'][s.n % 4];
    if (warn) {
      c.strokeStyle = red;
      c.lineWidth = 4 + k * 5;
      c.setLineDash([22, 14]);
      c.lineDashOffset = -t * 80;
      c.strokeRect(s.x, s.y, s.w, s.h);
      c.globalAlpha *= 0.1 + k * 0.3;
      c.fillStyle = paper;
      c.fillRect(s.x, s.y, s.w, s.h);
    } else {
      const p = Math.min(1, (t - s.at) / 0.09);
      const z = 1.25 - 0.25 * p;
      c.globalAlpha *= Math.min(1, (s.end - t) / 0.12);
      c.translate(s.x + s.w / 2, s.y + s.h / 2);
      c.rotate((hash(s.n) - 0.5) * 0.06);
      c.scale(z, z);
      const en = getLang() === 'en';
      const wide = s.w > s.h * 1.6;
      const rig = new Rig(c, look, 'bill');
      const [w, h] = [s.w, s.h];
      rig.pin(`${s.n % 4}.${Math.round(w)}x${Math.round(h)}${en ? 'en' : ''}`, [w / 2 + 8, h / 2 + 8, w / 2 + 8, h / 2 + 8], (b) => bill(b, w, h, s.n, paper, wide, en));
      rig.show();
    }
  } else {
    const y = warn ? s.y + Math.sin(t * 40) * 2 : s.y;
    if (warn) {
      c.strokeStyle = red;
      c.lineWidth = 3;
      c.setLineDash([8, 10]);
      c.beginPath();
      c.moveTo(s.x, s.y + 30);
      c.lineTo(s.x, d.bottom - T * 2);
      c.stroke();
      c.setLineDash([]);
    }
    c.translate(s.x, y);
    const rig = new Rig(c, look, 'duel');
    if (!warn) c.rotate(Math.sin(t * 7 + s.x) * 0.2);
    rig.pin('bucket', [32, 50, 32, 34], bucket);
    rig.show();
  }
  c.restore();
}

/** One of the forty thousand bills he has put up: the same show, always tomorrow. */
function bill(b: Brush, w: number, h: number, n: number, paper: string, wide: boolean, en: boolean): void {
  const { c } = b;
  const red = n % 2 ? '#e0261a' : '#1b35ff';
  const [x, y] = [-w / 2, -h / 2];
  c.fillStyle = '#15100f';
  c.fillRect(x + 7, y + 7, w, h);
  // Torn by hand along the edge.
  const edge: number[] = [];
  const side = (x0: number, y0: number, x1: number, y1: number): void => { const m = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 13)); for (let i = 0; i < m; i++) edge.push(x0 + ((x1 - x0) * i) / m + (hash(i + n * 9) - 0.5) * 5, y0 + ((y1 - y0) * i) / m + (hash(i * 3 + n) - 0.5) * 5); };
  side(x, y, x + w, y); side(x + w, y, x + w, y + h); side(x + w, y + h, x, y + h); side(x, y + h, x, y);
  const p = b.solid([paper, 'W', 'p'], edge, { shade: 0 });
  b.inside(p, () => {
    c.fillStyle = paper;
    c.fillRect(x, y, w, h);
    // A sun of rays from one corner, printed first.
    c.globalAlpha = 0.9;
    c.fillStyle = n % 2 ? '#ff9d2e' : '#ffb8a0';
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + n; c.beginPath(); c.moveTo(0, h * 0.1); c.lineTo(Math.cos(a) * 900, h * 0.1 + Math.sin(a) * 900); c.lineTo(Math.cos(a + 0.26) * 900, h * 0.1 + Math.sin(a + 0.26) * 900); c.fill(); }
    c.globalAlpha = 1;
    c.strokeStyle = '#15100f';
    c.lineWidth = 5;
    c.strokeRect(x + 11, y + 11, w - 22, h - 22);
    c.lineWidth = 2;
    c.strokeRect(x + 18, y + 18, w - 36, h - 36);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const words = wide ? [en ? 'LAST NIGHT TOMORROW' : 'DERNIÈRE DEMAIN'] : en ? ['LAST', 'NIGHT', 'TOMORROW'] : ['DERNIÈRE', 'DEMAIN'];
    const room = h - 44;
    words.forEach((word, i) => {
      const size = (room / words.length) * 0.94;
      c.font = `${size}px ${FONT}`;
      const ty = y + 24 + (room / words.length) * (i + 0.53);
      const max = w - 50;
      // Printed twice, not quite in the same place.
      c.fillStyle = red;
      c.fillText(word, 4, ty + 4, max);
      c.fillStyle = '#15100f';
      c.fillText(word, 0, ty, max);
    });
    // Bubbles and folds: the paste is still wet.
    for (let i = 0; i < 4; i++) { const fx = x + hash(n + i) * w; const fy = y + hash(n * 3 + i) * h; b.stroke([fx, fy, fx + 30, fy + 9, fx + 66, fy + 4], 3, 'rgba(255,255,255,0.6)', 0.1); b.stroke([fx, fy + 4, fx + 30, fy + 13, fx + 66, fy + 8], 2, 'rgba(0,0,0,0.35)', 0.1); }
  });
}
function bucket(b: Brush): void {
  b.stroke([-23, -22, -15, -42, 0, -46, 15, -42, 23, -22], 7, b.dark, 1);
  b.stroke([-23, -22, -15, -42, 0, -46, 15, -42, 23, -22], 3, b.color(['#c9d2dc', 'W', 'p']), 1);
  b.solid(RED, [-26, -21, 26, -21, 19, 25, -19, 25], { shade: 8, rim: 3 });
  b.egg(['#dcc48a', 'W', 'p'], 0, -21, 26, 7, 0, { shade: 3 });
  b.stroke([-14, -22, -2, -26, 12, -22], 3, b.look === 'theatre' ? '#a88c50' : b.dark, 0.2);
  b.c.fillStyle = '#fff6e2';
  b.c.font = `25px ${FONT}`;
  b.c.textAlign = 'center';
  b.c.fillText('FEU', -1, 13);
  b.stroke([-21, 18, 0, 21, 20, 18], 2.4, b.dark, 0.4);
}

function marks(c: C, look: GameStyle, d: Duel, t: number, face: number): void {
  const now = markOf(d);
  d.marks.forEach((m, i) => {
    if (i < d.hits && d.kind !== 'rature') return;
    const live = m === now;
    if (!live && d.kind !== 'rature') return;
    const here = m.side === 2 || m.side === face;
    c.save();
    c.translate(m.x, m.y);
    if (live) {
      // A ring that closes in, so that the eye finds it.
      const p = (t * 1.1) % 1;
      c.globalAlpha = 1 - p;
      c.strokeStyle = look === 'theatre' ? '#ffd23a' : look === 'affiche' ? '#1b35ff' : '#d9261c';
      c.lineWidth = 5;
      c.beginPath();
      c.arc(0, 0, 100 - p * 62, 0, 7);
      c.stroke();
      c.globalAlpha = here ? 1 : 0.45;
    }
    if (d.kind === 'falot') bell(c, look, t, here);
    else if (d.kind === 'colleur') corner(c, look, t, here);
    else word(c, i, live, i < d.hits, here, t);
    c.restore();
  });
}

function bell(c: C, look: GameStyle, t: number, here: boolean): void {
  c.globalAlpha *= here ? 1 : 0.6;
  const rig = new Rig(c, look, 'duel');
  const ring = Math.sin(t * 44) * 0.3 * Math.max(0, Math.sin(t * 5));
  rig.pin('clapper', [10, 8, 10, 46], (b) => { b.limb(BLACK, [0, 0, 6, 0, 30, 6], { shade: 1 }); b.egg(BRASS, 0, 34, 8.6, 8.6, 0, { shade: 3 }); }, 0, 0, -0.9 + ring);
  rig.pin('bell', [38, 38, 38, 40], (b) => {
    b.egg(BLACK, 0, 0, 33, 33, 0, { shade: 4 });
    b.egg(RED, 0, 0, 29, 29, 0, { shade: 9, rim: 3 });
    b.egg(BRASS, 0, 0, 17, 17, 0, { shade: 6, rim: 3 });
    b.egg(BRASS, 0, 0, 6, 6, 0, { shade: 2 });
    b.stroke([-20, -14, -9, -22, 5, -23], 4, b.look === 'theatre' ? '#ff9a80' : '#ffffff', 0.2);
  }, 0, 0, Math.sin(t * 9) * 0.06);
  rig.show();
}

function corner(c: C, look: GameStyle, t: number, here: boolean): void {
  c.globalAlpha *= here ? 1 : 0.6;
  const rig = new Rig(c, look, 'duel');
  rig.pin('corner', [42, 42, 42, 42], (b) => {
    b.solid(WHITE, [-36, -36, 36, -35, 35, 10, 8, 36, -35, 35], { shade: 3 });
    b.c.fillStyle = '#e0261a';
    b.c.font = `34px ${FONT}`;
    b.c.textAlign = 'center';
    b.c.fillText('DE', -10, -4);
    b.c.fillStyle = '#15100f';
    b.c.fillText('MA', -10, 28);
  });
  rig.pin('curl', [46, 46, 14, 14], (b) => { b.blob(['#1b35ff', 'B', 'w'], [0, -30, 0, -30, -6, -12, -28, 0, -28, 0, -34, -24, -34, -24, -18, -28], { shade: 5 }); }, 36, 38, Math.sin(t * 4) * 0.12, 1 + Math.sin(t * 4) * 0.1);
  rig.show();
}

function word(c: C, i: number, live: boolean, saved: boolean, here: boolean, t: number): void {
  const text = LAST_LINE[getLang() === 'en' ? 1 : 0][i] ?? '';
  c.font = `${live ? 62 : 48}px ${HAND}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.rotate((hash(i) - 0.5) * 0.16 + (live ? Math.sin(t * 3) * 0.03 : 0));
  c.lineWidth = 9;
  c.strokeStyle = '#fffdf3';
  c.lineJoin = 'round';
  c.strokeText(text, 0, 0);
  c.fillStyle = saved ? '#d9261c' : '#16110f';
  c.globalAlpha *= live || saved ? 1 : 0.35;
  if (!here) c.globalAlpha *= 0.6;
  c.fillText(text, 0, 0);
}

/** How many are left, small, above the room. */
function count(c: C, look: GameStyle, d: Duel): void {
  const n = d.marks.length;
  c.save();
  c.translate((d.left + d.right) / 2 - (n - 1) * 17, d.top + 34);
  for (let i = 0; i < n; i++) {
    c.beginPath();
    c.arc(i * 34, 0, 10, 0, 7);
    c.fillStyle = i < d.hits ? (look === 'affiche' ? '#1b35ff' : '#ffd23a') : 'rgba(0,0,0,0.35)';
    c.fill();
    c.lineWidth = 3;
    c.strokeStyle = look === 'encre' ? '#16110f' : look === 'affiche' ? '#15100f' : '#efe6cf';
    c.stroke();
  }
  c.restore();
}
