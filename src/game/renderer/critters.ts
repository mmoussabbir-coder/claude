// The four creatures of the theatre (simulation/critters.ts), in card, in print and in ink. One silhouette each, so
// that they are known at once in every look; red is what hurts. World coordinates, over the light.

import { CUT_STUCK, MITE_BACK, type Critter } from '../simulation/critters';
import type { GameSimulation } from '../simulation';
import type { GameStyle } from '../style';
import { getLang } from '../i18n';

type C = CanvasRenderingContext2D;
const T = 64;

interface Pal { line: string; lw: number; body: string; body2: string; light: string; red: string; halo: string | null }
const PALS: Record<GameStyle, Pal> = {
  neon: { line: '#0b1020', lw: 3, body: '#7b88a8', body2: '#c6d2ee', light: '#ffffff', red: '#ff4a5e', halo: null },
  theatre: { line: '#1b1216', lw: 3, body: '#a9855a', body2: '#ead8b0', light: '#fff3d2', red: '#c4281c', halo: null },
  affiche: { line: '#15100f', lw: 3, body: '#15100f', body2: '#ffffff', light: '#ffffff', red: '#ff3a1d', halo: '#ffffff' },
  encre: { line: '#16110f', lw: 3, body: '#16110f', body2: '#f6eedb', light: '#fffdf3', red: '#d9261c', halo: '#f6eedb' },
};

export function drawCritters(look: GameStyle, c: C, sim: GameSimulation, x0: number, y0: number, w: number, h: number): void {
  const p = PALS[look];
  for (const k of sim.critters) {
    if (Math.max(k.x, k.hx) < x0 - 160 || Math.min(k.x, k.hx) > x0 + w + 160 || Math.max(k.y, k.hy) < y0 - 160 || Math.min(k.y, k.hy) > y0 + h + 160) continue;
    const here = k.side === 2 || k.side === sim.worldSide;
    c.save();
    c.lineJoin = c.lineCap = 'round';
    if (!here) c.globalAlpha = 0.24;
    if (k.kind === 'mite') mite(c, p, k, sim);
    else if (k.kind === 'sac') sac(c, p, k, sim, look);
    else if (k.kind === 'ciseaux') scissors(c, p, k, sim);
    else blot(c, p, k, sim);
    c.restore();
  }
}

/** One of them standing in the editor. */
export function drawCritterStill(look: GameStyle, c: C, kind: Critter['kind'], x: number, y: number, time: number, side: 0 | 1 | 2): void {
  const oy = kind === 'pate' ? y + T / 2 - 20 : kind === 'sac' ? y + 2 : y;
  const k: Critter = { id: 'still', kind, side, hx: x, hy: oy, x, y: oy, vx: 0, vy: 0, facing: 1, state: 'home', t: 9, seed: 0.3, stood: true };
  const sim = { critters: [k], worldSide: side === 1 ? 1 : 0, worldTime: time, player: { x: x + 200, y }, isTileSolid: () => true } as unknown as GameSimulation;
  drawCritters(look, c, sim, x - 100, y - 100, 200, 200);
  if (side === 0) return;
  c.save();
  c.fillStyle = '#1b1216';
  c.fillRect(x + 12, y - 32, 20, 16);
  c.fillStyle = '#ffe2a0';
  c.font = '700 13px sans-serif';
  c.textAlign = 'center';
  c.fillText(side === 1 ? '☾' : '☀☾', x + 22, y - 19);
  c.restore();
}

/** Fills and outlines a path; in print and in ink a pale line runs round it, to stand off a dark ground. */
function shape(c: C, p: Pal, fill: string | null, path: () => void, lw = p.lw): void {
  c.beginPath();
  path();
  if (p.halo) {
    c.strokeStyle = p.halo;
    c.lineWidth = lw + 5;
    c.stroke();
  }
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  c.strokeStyle = p.line;
  c.lineWidth = lw;
  c.stroke();
}

function eye(c: C, p: Pal, x: number, y: number, r: number, look: readonly [number, number], shut = false): void {
  if (shut) {
    c.strokeStyle = p.light;
    c.lineWidth = 2.6;
    c.beginPath();
    c.arc(x, y - 2, r * 0.8, 0.3, Math.PI - 0.3);
    c.stroke();
    return;
  }
  c.fillStyle = p.light;
  c.strokeStyle = p.line;
  c.lineWidth = 2;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
  c.stroke();
  c.fillStyle = p.line;
  c.beginPath();
  c.arc(x + look[0] * r * 0.42, y + look[1] * r * 0.42, r * 0.46, 0, 7);
  c.fill();
}

function towards(k: Critter, sim: GameSimulation): readonly [number, number] {
  const dx = sim.player.x - k.x;
  const dy = sim.player.y - k.y;
  const d = Math.hypot(dx, dy) || 1;
  return [dx / d, dy / d];
}

/* ------------------------------------------------------------------ the moth */

function mite(c: C, p: Pal, k: Critter, sim: GameSimulation): void {
  const t = sim.worldTime;
  if (k.state === 'gone') {
    if (k.t < 0.45) {
      // Burnt: two wings of ash going up.
      const a = 1 - k.t / 0.45;
      c.globalAlpha *= a;
      c.fillStyle = '#ff9a2e';
      for (let i = 0; i < 6; i++) {
        const s = Math.sin(i * 2.4) * 26 * (1 - a * 0.4);
        c.beginPath();
        c.ellipse(k.x + s, k.y - (1 - a) * (40 + i * 9), 7 * a + 1, 4 * a + 1, i, 0, 7);
        c.fill();
      }
    } else if (k.t > MITE_BACK - 0.7) {
      const a = (k.t - MITE_BACK + 0.7) / 0.7;
      c.globalAlpha *= a * 0.6;
      c.strokeStyle = p.halo ?? p.body2;
      c.lineWidth = 2;
      c.setLineDash([4, 6]);
      c.beginPath();
      c.arc(k.hx, k.hy, 34 - a * 12, 0, 7);
      c.stroke();
    }
    return;
  }
  const near = k.state === 'act';
  c.translate(k.x, k.y);
  c.rotate(Math.max(-0.4, Math.min(0.4, k.vx / 500)) + Math.sin(t * 5 + k.seed * 9) * 0.08);
  if (near) {
    // What it sees of her light.
    const g = c.createRadialGradient(0, 0, 6, 0, 0, 62);
    g.addColorStop(0, 'rgba(255,196,92,0.4)');
    g.addColorStop(1, 'rgba(255,196,92,0)');
    c.fillStyle = g;
    c.fillRect(-62, -62, 124, 124);
  }
  const beat = Math.sin(t * (near ? 34 : 15) + k.seed * 20);
  const open = 0.78 + beat * 0.3;
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s * open, 1);
    shape(c, p, p.body2, () => {
      c.moveTo(3, 2);
      c.bezierCurveTo(12, 8, 27, 8, 25, 21);
      c.bezierCurveTo(18, 31, 7, 22, 3, 8);
    });
    shape(c, p, p.body2, () => {
      c.moveTo(3, 0);
      c.bezierCurveTo(8, -26, 38, -38, 43, -22);
      c.bezierCurveTo(46, -6, 24, 8, 3, 6);
    });
    c.fillStyle = p.red;
    c.beginPath();
    c.arc(28, -15, 6.4, 0, 7);
    c.fill();
    c.fillStyle = p.line;
    c.beginPath();
    c.arc(28, -15, 2.6, 0, 7);
    c.arc(15, 16, 3, 0, 7);
    c.fill();
    c.restore();
  }
  shape(c, p, p.body, () => c.ellipse(0, 6, 7, 17, 0, 0, 7));
  shape(c, p, p.body, () => c.arc(0, -11, 10, 0, 7));
  c.strokeStyle = p.line;
  c.lineWidth = 2.6;
  for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(s * 4, -19);
    c.quadraticCurveTo(s * 8, -31, s * 17, -31 + beat * 2);
    c.stroke();
  }
  const l = towards(k, sim);
  eye(c, p, -5, -12, 5, l);
  eye(c, p, 5, -12, 5, l);
}

/* ------------------------------------------------- the bag, the stamp, the bottle */

function sac(c: C, p: Pal, k: Critter, sim: GameSimulation, look: GameStyle): void {
  const t = sim.worldTime;
  const warn = k.state === 'warn';
  const jig = warn ? Math.sin(t * 70) * 4 : 0;
  const col = Math.floor(k.hx / T);
  let top = Math.floor(k.hy / T);
  for (let n = 0; n < 16 && top > 0 && !sim.isTileSolid(col, top - 1); n++) top--;
  c.strokeStyle = p.halo ?? '#d9c08a';
  c.lineWidth = p.halo ? 6 : 3;
  c.beginPath();
  c.moveTo(k.hx, top * T);
  c.lineTo(k.x + jig, k.y - 26);
  c.stroke();
  if (p.halo) {
    c.strokeStyle = p.line;
    c.lineWidth = 2.6;
    c.stroke();
  }
  c.translate(k.x + jig, k.y);
  const s = k.state === 'act' ? [0.88, 1.14] : k.state === 'rest' && k.t < 0.16 ? [1.24, 0.76] : [1, 1];
  c.translate(0, 32);
  c.scale(s[0], s[1]);
  c.translate(0, -32);
  if (look === 'affiche') {
    shape(c, p, p.red, () => {
      c.moveTo(-10, -26);
      c.quadraticCurveTo(-20, -44, 0, -46);
      c.quadraticCurveTo(20, -44, 10, -26);
      c.quadraticCurveTo(6, -8, 14, 4);
      c.lineTo(-14, 4);
      c.quadraticCurveTo(-6, -8, -10, -26);
    });
    shape(c, p, p.line, () => c.rect(-38, 4, 76, 20));
    shape(c, p, p.red, () => c.rect(-38, 24, 76, 8));
    c.fillStyle = '#ffffff';
    c.font = '400 17px "League Gothic", sans-serif';
    c.textAlign = 'center';
    c.fillText(getLang() === 'en' ? 'REFUSED' : 'REFUSÉ', 0, 20);
  } else if (look === 'encre') {
    shape(c, p, p.body2, () => {
      c.moveTo(-10, -28);
      c.lineTo(10, -28);
      c.lineTo(12, -14);
      c.quadraticCurveTo(32, -8, 30, 32);
      c.lineTo(-30, 32);
      c.quadraticCurveTo(-32, -8, -12, -14);
      c.closePath();
    });
    c.fillStyle = p.body;
    c.beginPath();
    const tilt = Math.sin(t * 3 + k.seed * 9) * 3;
    c.moveTo(-28, 6 + tilt);
    c.lineTo(28, 6 - tilt);
    c.lineTo(28, 30);
    c.lineTo(-28, 30);
    c.fill();
    shape(c, p, p.red, () => c.rect(-13, -38, 26, 11));
    eye(c, p, -9, 17, 6, towards(k, sim), k.state === 'home');
    eye(c, p, 9, 17, 6, towards(k, sim), k.state === 'home');
  } else {
    shape(c, p, p.body, () => {
      c.moveTo(-9, -22);
      c.bezierCurveTo(-26, -12, -38, 10, -28, 32);
      c.lineTo(28, 32);
      c.bezierCurveTo(38, 10, 26, -12, 9, -22);
      c.closePath();
    });
    shape(c, p, p.body2, () => {
      c.moveTo(-9, -22);
      c.lineTo(-16, -36);
      c.lineTo(0, -31);
      c.lineTo(16, -36);
      c.lineTo(9, -22);
      c.closePath();
    });
    c.fillStyle = p.red;
    c.fillRect(-11, -25, 22, 6);
    // Sewn shut while it sleeps.
    const l = towards(k, sim);
    eye(c, p, -10, 4, 6.5, l, k.state === 'home');
    eye(c, p, 10, 4, 6.5, l, k.state === 'home');
    c.strokeStyle = p.line;
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(-10, 19);
    c.lineTo(10, 19);
    for (let i = -8; i <= 8; i += 5) {
      c.moveTo(i, 15);
      c.lineTo(i, 23);
    }
    c.stroke();
  }
}

/* -------------------------------------------------------------- the scissors */

function scissors(c: C, p: Pal, k: Critter, sim: GameSimulation): void {
  const t = sim.worldTime;
  const stuck = k.state === 'rest' && k.t < CUT_STUCK;
  let open = 0.16 + Math.sin(t * 2 + k.seed * 9) * 0.06;
  if (k.state === 'warn') open = 0.2 + Math.min(1, k.t / 0.3) * 0.5;
  else if (k.state === 'act') open = 0.1 + Math.abs(Math.sin(t * 26)) * 0.42;
  else if (stuck) open = 0.05;
  if (k.state === 'warn') {
    // The line along which it will cut.
    c.strokeStyle = p.red;
    c.lineWidth = 3;
    c.setLineDash([12, 10]);
    c.beginPath();
    c.moveTo(k.x + k.facing * 60, k.y);
    c.lineTo(k.x + k.facing * T * 10, k.y);
    c.stroke();
    c.setLineDash([]);
  }
  c.translate(k.x + (k.state === 'warn' ? -k.facing * 12 : 0), k.y + (stuck ? Math.sin(t * 40) * 5 * Math.max(0, 0.6 - k.t) : k.state === 'home' ? Math.sin(t * 2.2 + k.seed * 7) * 4 : 0));
  c.scale(k.facing, 1);
  for (const s of [-1, 1]) {
    c.save();
    c.rotate(s * open);
    shape(c, p, p.body2, () => {
      c.moveTo(-4, s * 6);
      c.lineTo(60, s * -1);
      c.lineTo(-2, s * -7);
      c.closePath();
    });
    // Its edge.
    c.strokeStyle = p.red;
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(6, s * -5);
    c.lineTo(56, s * -1);
    c.stroke();
    shape(c, p, null, () => c.ellipse(-22, s * 13, 16, 11, s * 0.5, 0, 7), 7);
    c.strokeStyle = p.red;
    c.lineWidth = 5;
    c.beginPath();
    c.ellipse(-22, s * 13, 16, 11, s * 0.5, 0, 7);
    c.stroke();
    c.restore();
  }
  shape(c, p, p.body, () => c.arc(0, 0, 6.5, 0, 7));
  // Eyes in the rings.
  const [lx, ly] = towards(k, sim);
  const l = [lx * k.facing, ly] as const;
  eye(c, p, -22, -14 - open * 14, 7.5, l, stuck && k.t > 0.3);
  eye(c, p, -22, 14 + open * 14, 7.5, l, stuck && k.t > 0.3);
  if (stuck) {
    // Good to jump on: a small arrow up.
    c.scale(k.facing, 1);
    const b = Math.sin(t * 9) * 4;
    c.strokeStyle = p.halo ?? p.light;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(-10, -40 + b);
    c.lineTo(0, -51 + b);
    c.lineTo(10, -40 + b);
    c.stroke();
  }
}

/* ------------------------------------------------------------------ the blot */

function blot(c: C, p: Pal, k: Critter, sim: GameSimulation): void {
  const t = sim.worldTime;
  const v = k.vy / 1000;
  const breathe = k.state === 'act' ? 0 : Math.sin(t * 3 + k.seed * 9) * 0.05;
  const sy = 1 + Math.min(0.35, Math.abs(v) * 0.32) + breathe;
  const sx = 1 / sy;
  if (k.state === 'act') {
    // Where it will come down.
    c.fillStyle = p.red;
    c.globalAlpha *= 0.5;
    c.beginPath();
    c.ellipse(k.x, k.hy + 19, 24, 4, 0, 0, 7);
    c.fill();
    c.globalAlpha /= 0.5;
  }
  c.translate(k.x, k.y + 20);
  c.scale(sx, sy);
  const body = p.halo ? p.body : '#2b1f3a';
  shape(c, p, body, () => {
    c.moveTo(-33, 0);
    c.quadraticCurveTo(-36, -9, -25, -12);
    c.bezierCurveTo(-25, -34, -10, -42, 2, -40);
    c.bezierCurveTo(17, -41, 26, -28, 25, -13);
    c.quadraticCurveTo(37, -9, 33, 0);
    c.closePath();
  });
  // A splash of it, thrown off when it leaves the ground.
  c.fillStyle = body;
  if (k.state === 'act') for (const [dx, dy, r] of [[-20, 16, 5], [6, 24, 4], [21, 13, 3]]) {
    c.beginPath();
    c.ellipse(dx, dy, r, r * 1.7, 0, 0, 7);
    c.fill();
  }
  const l = towards(k, sim);
  eye(c, p, -9, -24, 7.5, l);
  eye(c, p, 9, -24, 7.5, l);
  c.fillStyle = p.red;
  c.beginPath();
  if (k.state === 'act') c.ellipse(0, -9, 7, 6, 0, 0, 7);
  else {
    c.moveTo(-9, -12);
    c.quadraticCurveTo(0, -4, 9, -12);
    c.quadraticCurveTo(0, -9, -9, -12);
  }
  c.fill();
}
