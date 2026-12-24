// What a theatre is made of, in card: red cloth, balconies, rows of hats. And the house itself: full, in the dark; and
// what it really is when her lamp turns to it.

import { blend } from '../brush';
import { camera, clamp, dust, FONT, glow, H, hash, still, TAU, veil, W, type C } from '../stagecraft';
import { AMBER, card, hole, lamp, lit, press, shape, sheet, tone, type Paper } from './cut';

export const RED: Paper = { tones: ['#ff9d62', '#dc4a30', '#a32528', '#6c1825', '#3a0e1e', '#15060f'], glow: '255,190,110' };

export interface Cam { x: number; y: number; z: number; a?: number }
/** Draws a plane of the paper theatre: the farther (k small), the less it moves when the eye does. */
export const plane = (c: C, cam: Cam, k: number, draw: () => void): void => camera(c, 800 + (cam.x - 800) * k, 450 + (cam.y - 450) * k, 1 + (cam.z - 1) * k, draw, (cam.a ?? 0) * k);
export const WIDE = { x: -200, y: -100, w: 2000, h: 1100, sharp: 1 } as const;

/* ------------------------------------------------------------------------------------------------------ people */

const HATS: readonly string[] = [
  'M-18 -10C-24 -40 24 -40 18 -10Z',
  'M-26 -24H26V-29H17L20 -64H-20L-17 -29H-26Z',
  'M-26 -23H26C26 -28 20 -29 17 -29C19 -52 -19 -52 -17 -29C-20 -29 -26 -28 -26 -23Z',
  'M-15 -24C-16 -36 16 -36 15 -24ZM-10 -40A10 9 0 1 0 10 -40A10 9 0 1 0 -10 -40Z',
  'M-32 -21C-12 -34 14 -36 32 -20L28 -17C10 -27 -10 -27 -29 -17ZM-15 -26C-12 -46 13 -46 17 -26ZM10 -36C18 -62 36 -66 42 -52C34 -52 24 -46 15 -31Z',
  'M-18 -20C-20 -44 18 -46 19 -26L32 -19L30 -15L10 -21Z',
  'M-22 -12C-24 -46 24 -46 22 -12L26 -8C10 -16 -10 -16 -26 -8Z',
  'M-19 -14A5 7 0 1 0 -9 -14A5 7 0 1 0 -19 -14ZM9 -14A5 7 0 1 0 19 -14A5 7 0 1 0 9 -14Z',
  'M-17 -20C-18 -38 18 -38 17 -20ZM-27 -34A8 8 0 1 0 -11 -34A8 8 0 1 0 -27 -34ZM11 -34A8 8 0 1 0 27 -34A8 8 0 1 0 11 -34Z',
  'M-19 -8C-26 -36 -10 -44 0 -40C10 -46 28 -36 19 -8L24 4H12V-14H-12V4H-24Z',
  'M-15 -28C-9 -40 9 -40 15 -28ZM2 -34C-2 -58 10 -72 22 -70C14 -62 12 -48 8 -34Z',
];
const BODY = 'M-42 74C-43 32 -28 18 -10 13L-9 2H9L10 13C28 18 43 32 42 74Z';
/** Somebody in a seat, cut in card: chin at (x, y). */
export function sitter(g: C, seed: number, x: number, y: number, s: number): void {
  g.save();
  g.translate(x, y);
  g.rotate((hash(seed + 0.2) - 0.5) * 0.12);
  const f = hash(seed + 0.7) < 0.5 ? -1 : 1;
  g.scale(s * f, s * (0.94 + hash(seed + 0.4) * 0.14));
  g.fill(shape(BODY));
  g.beginPath();
  g.ellipse(0, -13, 14.5, 18.5, 0, 0, TAU);
  g.fill();
  g.fill(shape(HATS[Math.floor(hash(seed + 0.9) * HATS.length)]), 'nonzero');
  g.restore();
}
/** A row of them. */
export function row(g: C, x0: number, x1: number, y: (x: number) => number, s: number, seed: number, gaps = 0.06): void {
  const step = 74 * s;
  const n = Math.ceil((x1 - x0) / step);
  for (let i = 0; i <= n; i++) if (hash(seed + i) > gaps) { const x = x0 + (i + (hash(seed + i + 0.3) - 0.5) * 0.24) * step; sitter(g, seed * 3 + i, x, y(x), s); }
}

/* ------------------------------------------------------------------------------------------------------- cloth */

/** A drape in folded card, from x0 to x1. `sway` moves its hem. */
export function drape(c: C, p: Paper, x0: number, x1: number, top: number, bottom: number, folds: number, depth: number, o: { sway?: (u: number) => number; light?: number; hem?: boolean } = {}): void {
  const w = (x1 - x0) / folds;
  const lx = o.light ?? 800;
  for (let i = 0; i < folds; i++) {
    const a = x0 + i * w;
    const mid = a + w / 2;
    const near = clamp(1 - Math.abs(mid - lx) / 900);
    const d = depth - near * 0.16 + (i % 2 ? 0.05 : 0);
    const [s0, s1] = [o.sway?.(i / folds) ?? 0, o.sway?.((i + 1) / folds) ?? 0];
    // Each fold: a flat strip, lit on one side, dark in the crease.
    const g = c.createLinearGradient(a, 0, a + w, 0);
    const [l, r] = mid < lx ? [d + 0.18, d - 0.05] : [d - 0.05, d + 0.18];
    g.addColorStop(0, tone(p, l));
    g.addColorStop(0.5, tone(p, d));
    g.addColorStop(1, tone(p, r));
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(a - 0.7, top);
    c.lineTo(a + w + 0.7, top);
    c.quadraticCurveTo(a + w + s1 * 0.25, (top + bottom) / 2, a + w + s1 + 0.7, bottom);
    c.quadraticCurveTo(mid + (s0 + s1) / 2, bottom + w * 0.42, a + s0 - 0.7, bottom);
    c.quadraticCurveTo(a + s0 * 0.25, (top + bottom) / 2, a - 0.7, top);
    c.fill();
    if (o.hem) {
      c.strokeStyle = tone(p, d - 0.34);
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(a + s0, bottom - 16);
      c.quadraticCurveTo(mid + (s0 + s1) / 2, bottom - 16 + w * 0.42, a + w + s1, bottom - 16);
      c.stroke();
    }
  }
}
/** Swags across the top. */
export function valance(g: C, y: number, h: number, n: number, x0 = -200, x1 = 1800): void {
  const w = (x1 - x0) / n;
  g.beginPath();
  g.moveTo(x0, -120);
  g.lineTo(x1, -120);
  g.lineTo(x1, y);
  for (let i = n - 1; i >= 0; i--) g.quadraticCurveTo(x0 + (i + 0.5) * w, y + h, x0 + i * w, y);
  g.closePath();
  g.fill();
  for (let i = 0; i <= n; i++) {
    const x = x0 + i * w;
    g.beginPath();
    g.moveTo(x - 9, y - 10);
    g.lineTo(x + 9, y - 10);
    g.lineTo(x + 5, y + h * 0.34);
    g.lineTo(x + 12, y + h * 0.62);
    g.lineTo(x - 12, y + h * 0.62);
    g.lineTo(x - 5, y + h * 0.34);
    g.fill();
  }
  hole(g, () => {
    g.lineWidth = 3;
    for (let i = 0; i < n; i++) for (const q of [0.36, 0.58]) {
      g.beginPath();
      g.moveTo(x0 + i * w + 24, y - 8 + h * 0.06);
      g.quadraticCurveTo(x0 + (i + 0.5) * w, y - 8 + h * (q + 0.2) * 1.1, x0 + (i + 1) * w - 24, y - 8 + h * 0.06);
      g.stroke();
    }
  });
}
/** Boards of the stage, seen from low down: cuts that meet far behind. */
export function planks(g: C, y0: number, y1: number, vx = 800, far = 260, n = 15): void {
  g.fillRect(-300, y0, 2200, y1 - y0);
  hole(g, () => {
    g.lineWidth = 2;
    for (let i = -n; i <= n; i++) {
      const at = (y: number): number => vx + (i * 2400) / n * ((y - y0 + far) / (y1 - y0 + far)) * 0.5;
      g.beginPath();
      g.moveTo(at(y0 + 6), y0 + 6);
      g.lineTo(at(y1), y1);
      g.stroke();
    }
  });
}

/* --------------------------------------------------------------------------------------------- the balconies */

const LEVELS = [{ y: 176, s: 0.56, d: 0.44 }, { y: 336, s: 0.72, d: 0.58 }, { y: 512, s: 0.92, d: 0.72 }] as const;
const dip = (x: number, s: number): number => (1 - ((x - 800) / 1000) ** 2) * 62 * s;
function parapet(g: C, y: number, s: number): void {
  const h = 78 * s;
  g.beginPath();
  for (let x = -220; x <= 1820; x += 40) g.lineTo(x, y + dip(x, s));
  for (let x = 1820; x >= -220; x -= 40) g.lineTo(x, y + dip(x, s) + h);
  g.closePath();
  g.fill();
  hole(g, () => {
    const n = 21;
    for (let i = 0; i < n; i++) {
      const x = -180 + (i * 1960) / (n - 1);
      const yy = y + dip(x, s);
      g.lineWidth = 3 * s;
      g.beginPath();
      g.arc(x, yy + h * 0.2, 34 * s, 0.35, Math.PI - 0.35);
      g.stroke();
      g.beginPath();
      g.arc(x, yy + h * 0.2, 24 * s, 0.35, Math.PI - 0.35);
      g.stroke();
      g.beginPath();
      g.arc(x, yy + h * 0.34, 7 * s, 0, TAU);
      g.fill();
      g.beginPath();
      g.moveTo(x + 49 * s, yy + h * 0.22);
      g.lineTo(x + 54 * s, yy + h * 0.42);
      g.lineTo(x + 49 * s, yy + h * 0.72);
      g.lineTo(x + 44 * s, yy + h * 0.42);
      g.fill();
    }
    g.lineWidth = 2.4 * s;
    g.beginPath();
    for (let x = -220; x <= 1820; x += 40) g.lineTo(x, y + dip(x, s) + h * 0.88);
    g.stroke();
  });
}
/** Three balconies and everybody in them, seen from the stage. */
export function balconies(c: C, cam: Cam, p: Paper, key: string, light: readonly [number, number] = [800, 380]): void {
  LEVELS.forEach(({ y, s, d }, i) => {
    plane(c, cam, 0.35 + i * 0.2, () => {
      sheet(c, `${key}people${i}`, { paper: p, depth: d - 0.02, light, ...WIDE }, (g) => {
        row(g, -180, 1780, (x) => y + dip(x, s) - 44 * s, s * 0.94, 31 + i * 40);
        row(g, -210, 1790, (x) => y + dip(x, s) - 10 * s, s * 1.06, 91 + i * 40);
      });
      sheet(c, `${key}front${i}`, { paper: p, depth: d + 0.08, light, ...WIDE }, (g) => parapet(g, y, s));
      for (let k = 0; k < 11; k++) { const x = -100 + k * 180; glow(c, x, y + dip(x, s) + 27 * s, 46 * s, p.glow, 0.55); }
    });
  });
}

/* ------------------------------------------------------------------------- what is really sitting in the house */

const KRAFT = '#c8965a';
/** The same people, in the light: packing card on a stick, with what was printed on it. */
function cardboard(g: C, seed: number, x: number, y: number, s: number, shade: number): void {
  g.save();
  g.fillStyle = blend('#7a5632', '#180b10', shade);
  g.fillRect(x - 5 * s, y + 40 * s, 10 * s, 150 * s);
  g.translate(4 * s, 5 * s);
  g.fillStyle = 'rgba(20,8,12,0.55)';
  sitter(g, seed, x, y, s);
  g.translate(-6.5 * s, -7 * s);
  g.fillStyle = blend('#f0cf98', '#180b10', shade * 0.8);
  sitter(g, seed, x, y, s);
  g.translate(2.5 * s, 2 * s);
  g.fillStyle = blend(blend(KRAFT, '#dcb07a', hash(seed) * 0.6), '#180b10', shade);
  sitter(g, seed, x, y, s);
  g.restore();
  // Printed by the box maker; and somebody, in pencil, drew what a face needs.
  g.save();
  g.translate(x, y);
  g.rotate((hash(seed + 0.2) - 0.5) * 0.12);
  g.scale(s, s);
  g.strokeStyle = g.fillStyle = blend('#4a2a1c', '#180b10', shade);
  g.lineWidth = 1.7;
  g.lineCap = 'round';
  const v = Math.floor(hash(seed + 0.55) * 4);
  g.beginPath();
  for (const q of [-1, 1]) { g.moveTo(q * 5.5 + 1, -16); g.arc(q * 5.5, -16, 1, 0, TAU); }
  if (v < 2) g.arc(0, -10, 5.5, 0.4, Math.PI - 0.4);
  else { g.moveTo(-4, -5); g.lineTo(4, -5); }
  g.stroke();
  g.textAlign = 'center';
  g.font = `15px ${FONT}`;
  if (v === 0) { g.fillText('HAUT', 0, 50); g.fillRect(-1.4, 24, 2.8, 14); g.beginPath(); g.moveTo(-6, 27); g.lineTo(0, 18); g.lineTo(6, 27); g.fill(); }
  else if (v === 1) { g.font = `13px ${FONT}`; g.fillText('NE PAS PLIER', 0, 42); }
  else if (v === 2) g.fillText(`N° ${100 + Math.floor(hash(seed) * 800)}`, 0, 42);
  else for (let i = 0; i < 6; i++) g.fillRect(-26 + i * 10, 30, 2 + (i % 3) * 1.6, 20);
  g.restore();
}
/** `on`: how far her lamp has turned to them. */
export function house(c: C, t: number, on: number, age: number): void {
  const cam: Cam = { x: 800, y: 450, z: 1.03 + Math.min(age, 8) * 0.006 };
  lit(c, AMBER, 800, 330, 1150, 0.98);
  veil(c, 0.42 - on * 0.3, '30,8,20');
  balconies(c, cam, RED, 'salle');
  veil(c, 0.5 - on * 0.34, '24,6,18');
  // The stalls. In the dark they breathe.
  for (let r = 0; r < 3; r++) {
    const s = 1.5 + r * 0.5;
    const y = 566 + r * 84;
    const up = Math.sin(t * 0.8 + r * 1.7) * 1.8 * (1 - on);
    plane(c, cam, 0.9 + r * 0.12, () => {
      if (on < 1) { c.save(); c.translate(0, up); sheet(c, `stalls${r}`, { paper: RED, depth: 0.88 + r * 0.05, light: [800, 380], ...WIDE }, (g) => row(g, -190 + r * 40, 1790, () => y, s, 401 + r * 31, 0.05)); c.restore(); }
      if (on > 0) {
        c.save();
        c.globalAlpha = on;
        still(c, `kraft${r}`, (g) => {
          const step = 74 * s;
          for (let i = 0; i <= Math.ceil(1980 / step); i++) { const k = 401 + r * 31; if (hash(k + i) <= 0.05) continue; const x = -190 + r * 40 + (i + (hash(k + i + 0.3) - 0.5) * 0.24) * step; cardboard(g, k * 3 + i, x, y, s, clamp(Math.abs(x - 800) / 1250) * 0.8 + (2 - r) * 0.05); }
        }, -200, 380, 2000, 620, 1);
        c.restore();
      }
      // Backs of the seats
      sheet(c, `seats${r}`, { paper: RED, depth: 0.7 + r * 0.06, light: [800, 500], x: -200, y: y + 40, w: 2000, h: 260, sharp: 1 }, (g) => {
        const w = 96 * s;
        for (let i = -1; i < 2100 / w; i++) { const x = -190 + i * w + (r % 2) * w * 0.5; g.beginPath(); g.moveTo(x + 4, y + 300); g.lineTo(x + 4, y + 84 * s * 0.8); g.quadraticCurveTo(x + w / 2, y + 44 * s * 0.8, x + w - 4, y + 84 * s * 0.8); g.lineTo(x + w - 4, y + 300); g.fill(); }
      });
    });
  }
  if (on > 0) { glow(c, 800, 620, 1000, '255,196,110', 0.42 * on, 0.8); }
  // The edge of the stage, its shells, and her.
  sheet(c, 'apron', { paper: AMBER, depth: 0.86, light: [800, 700], x: -200, y: 780, w: 2000, h: 220 }, (g) => planks(g, 822, 1000, 800, 120));
  for (let i = 0; i < 9; i++) { const x = 80 + i * 180; glow(c, x, 826, 120, '255,190,100', 0.36 + 0.06 * Math.sin(t * 7 + i * 2.1), 0.8); }
  sheet(c, 'shells', { paper: AMBER, depth: 0.98, light: [800, 700], x: 0, y: 780, w: 1600, h: 120 }, (g) => {
    for (let i = 0; i < 9; i++) { const x = 80 + i * 180; g.beginPath(); g.moveTo(x - 40, 860); g.bezierCurveTo(x - 40, 806, x + 40, 806, x + 40, 860); g.fill(); hole(g, () => { g.lineWidth = 2.4; for (const q of [-0.7, -0.35, 0, 0.35, 0.7]) { g.beginPath(); g.moveTo(x + q * 10, 856); g.lineTo(x + q * 34, 826 + Math.abs(q) * 8); g.stroke(); } }); }
  });
  const bow = on > 0 ? 0 : clamp(Math.sin(Math.min(age, 6) * 1.1 - 0.6) * 0.5 + 0.5);
  lamp(c, card(AMBER, 0.98, 0, -1, 0.7), { x: 800, y: 856, s: 3.7, on: 0.7 + on * 0.3, lean: bow * 0.34, head: -0.05 + bow * 0.4 - on * 0.2, arms: [0.3 + bow * 0.5, -0.24 - bow * 0.9], key: t * 0.9 });
  dust(c, t, 50, 200, 60, 1200, 640, 0.25 + on * 0.5);
  press(c, 0.72 - on * 0.2, 800, 540);
  void H; void W;
}
