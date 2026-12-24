// What stands on one side of the set only (simulation/sides.ts), in every look. Blocks that touch are one board:
// they are drawn as whole pieces, and turn over like boards when the world turns.
//
//   front: a painted flat, with a sun.   back: bare wood, with a moon.
//
// On the side they are not on, only the chalk marks of where they will stand are left, so that a jump can be planned.

import type { GameSimulation } from '../simulation';
import { sideOfTile, type WorldSide } from '../simulation/sides';
import { TILE_SIZE as T, TileType, type Rotation } from '../types';
import type { GameStyle } from '../style';
import { BLACK, BLUE, WHITE, inks } from './affiche/ink';
import { box, Rng, strokePath, type Page } from './encre/ink';
import { still } from './pen';
import * as encre from './encre/ink';
import { drawSpike as inkSpike } from './encre/walls';

type Ctx = CanvasRenderingContext2D;

interface Board { side: WorldSide; c: number; r: number; w: number; h: number }
interface Teeth { side: WorldSide; c: number; r: number; rot: Rotation }
interface Curtain { c: number; r: number; h: number }
interface Marks { boards: Board[]; teeth: Teeth[]; curtains: Curtain[] }

const kept = new WeakMap<object, { key: string; marks: Marks }>();

/** Every piece of the level, the blocks that touch taken together as large rectangles. */
function marksOf(sim: GameSimulation): Marks {
  const tiles = sim.tiles;
  const key = `${sim.level.id}|${sim.level.updatedAt ?? 0}|${tiles.length}`;
  const old = kept.get(tiles);
  // Nothing that breaks during play is one of these pieces: only the editor changes them in place, in one room.
  if (old && old.key === key && (!sim.autoTileDirty || sim.continuousRegions.length > 0)) return old.marks;
  const marks: Marks = { boards: [], teeth: [], curtains: [] };
  const done = new Set<number>();
  const cols = sim.level.cols;
  for (let r = 0; r < tiles.length; r++) {
    const row = tiles[r];
    for (let c = 0; c < row.length; c++) {
      const t = row[c];
      if (t < TileType.FACE_FRONT || t > TileType.CURTAIN || done.has(r * cols + c)) continue;
      if (t === TileType.CURTAIN) {
        let h = 0;
        while (tiles[r + h]?.[c] === t) done.add((r + h++) * cols + c);
        marks.curtains.push({ c, r, h });
      } else if (t === TileType.SPIKE_FRONT || t === TileType.SPIKE_BACK) {
        marks.teeth.push({ side: sideOfTile(t)!, c, r, rot: ((sim.rotations[r]?.[c] ?? 0) & 3) as Rotation });
      } else {
        const free = (cc: number, rr: number) => tiles[rr]?.[cc] === t && !done.has(rr * cols + cc);
        let w = 1;
        while (free(c + w, r)) w++;
        let h = 1;
        while (Array.from({ length: w }, (_, i) => i).every((i) => free(c + i, r + h))) h++;
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) done.add((r + j) * cols + c + i);
        marks.boards.push({ side: sideOfTile(t)!, c, r, w, h });
      }
    }
  }
  kept.set(tiles, { key, marks });
  return marks;
}

export const hasSides = (sim: GameSimulation): boolean => {
  const m = marksOf(sim);
  return m.boards.length + m.teeth.length + m.curtains.length > 0;
};

/* ------------------------------------------------------------------ pictures kept */

const pictures = new Map<string, HTMLCanvasElement>();
let scaleKept = 0;
function picture(c: Ctx, key: string, x: number, y: number, w: number, h: number, pad: number, paint: (g: Ctx) => void): void {
  const m = c.getTransform();
  const s = Math.max(0.4, Math.min(3, Math.round(Math.hypot(m.a, m.b) * 50) / 50)) || 1;
  if (Math.abs(s - scaleKept) > 0.03 && Math.abs(m.b) < 0.001 && m.a > 0) {
    pictures.clear();
    scaleKept = s;
  }
  let cv = pictures.get(key);
  if (!cv) {
    cv = document.createElement('canvas');
    cv.width = Math.ceil((w + pad * 2) * scaleKept);
    cv.height = Math.ceil((h + pad * 2) * scaleKept);
    const g = cv.getContext('2d')!;
    g.scale(scaleKept, scaleKept);
    g.translate(pad, pad);
    paint(g);
    if (pictures.size > 260) pictures.clear();
    pictures.set(key, still(cv));
  }
  c.drawImage(cv, x - pad, y - pad, cv.width / scaleKept, cv.height / scaleKept);
}

function sun(g: Ctx, x: number, y: number, r: number, col: string): void {
  g.fillStyle = col;
  g.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
    const d = i % 2 ? r * 0.72 : r * 1.25;
    g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  g.closePath();
  g.fill();
}
function moon(g: Ctx, x: number, y: number, r: number, col: string): void {
  g.fillStyle = col;
  g.beginPath();
  g.arc(x, y, r, Math.PI * 0.32, Math.PI * 1.68);
  g.arc(x + r * 0.52, y, r * 0.78, Math.PI * 1.55, Math.PI * 0.45, true);
  g.closePath();
  g.fill();
}
const sign = (g: Ctx, side: WorldSide, x: number, y: number, r: number, col: string): void => (side ? moon : sun)(g, x, y, r, col);
const signSize = (w: number, h: number): number => Math.min(30, Math.min(w, h) * 0.25);

/* ------------------------------------------------------------------ the theatre */

function flatFront(g: Ctx, w: number, h: number): void {
  g.fillStyle = 'rgba(8,5,12,0.42)';
  g.fillRect(8, 11, w, h);
  g.fillStyle = '#1b1210';
  g.fillRect(-1, -1, w + 2, h + 2);
  const f = g.createLinearGradient(0, 0, 0, h);
  f.addColorStop(0, '#f7ecd2');
  f.addColorStop(1, '#dcc596');
  g.fillStyle = f;
  g.fillRect(1, 1, w - 2, h - 2);
  // A gilt frame with its corners, like the mouths of the boxes in the house.
  g.strokeStyle = '#b07c2c';
  g.lineWidth = 5;
  g.strokeRect(9, 9, w - 18, h - 18);
  g.strokeStyle = '#f9dc92';
  g.lineWidth = 1.6;
  g.strokeRect(7.5, 7.5, w - 15, h - 15);
  g.strokeStyle = 'rgba(90,56,20,0.55)';
  g.lineWidth = 1.2;
  g.strokeRect(13, 13, w - 26, h - 26);
  g.fillStyle = '#b07c2c';
  for (const [x, y] of [[9, 9], [w - 9, 9], [9, h - 9], [w - 9, h - 9]]) {
    g.beginPath();
    g.arc(x, y, 5.5, 0, 7);
    g.fill();
  }
  const r = signSize(w, h);
  sign(g, 0, w / 2, h / 2, r, '#b8802e');
  g.fillStyle = '#fbf2dc';
  g.beginPath();
  g.arc(w / 2, h / 2, r * 0.5, 0, 7);
  g.fill();
  g.fillStyle = 'rgba(255,252,240,0.9)';
  g.fillRect(1, 1, w - 2, 3);
}

function flatBack(g: Ctx, w: number, h: number): void {
  g.fillStyle = 'rgba(8,5,12,0.42)';
  g.fillRect(8, 11, w, h);
  g.fillStyle = '#160f12';
  g.fillRect(-1, -1, w + 2, h + 2);
  const wide = w >= h;
  const n = Math.max(1, Math.round((wide ? h : w) / 21));
  for (let i = 0; i < n; i++) {
    const a = ((wide ? h : w) / n) * i;
    const d = (wide ? h : w) / n;
    g.fillStyle = ['#a5794f', '#97693f', '#b0865a'][(i * 7 + 1) % 3];
    if (wide) g.fillRect(1, a + 1, w - 2, d - 1.5);
    else g.fillRect(a + 1, 1, d - 1.5, h - 2);
    g.strokeStyle = 'rgba(60,34,18,0.34)';
    g.lineWidth = 1;
    g.beginPath();
    if (wide) {
      g.moveTo(4, a + d * 0.42);
      g.bezierCurveTo(w * 0.3, a + d * 0.3, w * 0.6, a + d * 0.66, w - 4, a + d * 0.45);
    } else {
      g.moveTo(a + d * 0.42, 4);
      g.bezierCurveTo(a + d * 0.3, h * 0.3, a + d * 0.66, h * 0.6, a + d * 0.45, h - 4);
    }
    g.stroke();
  }
  // Battens nailed across.
  g.fillStyle = '#d3ab78';
  const at = wide ? [16, w - 32] : [16, h - 32];
  for (const p of at) {
    if (wide) g.fillRect(p, 2, 16, h - 4);
    else g.fillRect(2, p, w - 4, 16);
  }
  g.fillStyle = '#3a2417';
  for (const p of at)
    for (const q of [9, (wide ? h : w) - 9]) {
      g.beginPath();
      if (wide) g.arc(p + 8, q, 2.4, 0, 7);
      else g.arc(q, p + 8, 2.4, 0, 7);
      g.fill();
    }
  const r = signSize(w, h);
  g.fillStyle = 'rgba(24,15,18,0.82)';
  g.beginPath();
  g.arc(w / 2, h / 2, r * 1.32, 0, 7);
  g.fill();
  sign(g, 1, w / 2 - r * 0.08, h / 2, r * 0.92, '#e8e4f4');
  g.fillStyle = 'rgba(255,238,210,0.75)';
  g.fillRect(1, 1, w - 2, 2.4);
}

/* ------------------------------------------------------------------ the poster */

function printed(g: Ctx, side: WorldSide, w: number, h: number): void {
  g.fillStyle = WHITE;
  g.fillRect(-4, -4, w + 8, h + 8);
  g.fillStyle = BLUE;
  g.fillRect(0, 0, w, h);
  g.fillStyle = WHITE;
  if (side) {
    g.save();
    g.beginPath();
    g.rect(0, 0, w, h);
    g.clip();
    g.globalAlpha = 0.24;
    for (let i = -h; i < w; i += 18) {
      g.beginPath();
      g.moveTo(i, h);
      g.lineTo(i + 7, h);
      g.lineTo(i + 7 + h, 0);
      g.lineTo(i + h, 0);
      g.fill();
    }
    g.restore();
    const r = signSize(w, h);
    g.fillStyle = BLACK;
    g.beginPath();
    g.arc(w / 2, h / 2, r * 1.4, 0, 7);
    g.fill();
  }
  sign(g, side, w / 2, h / 2, signSize(w, h) * (side ? 0.95 : 1.1), WHITE);
}

/* ------------------------------------------------------------------ the ink */

function drawn(g: Ctx, side: WorldSide, w: number, h: number, p: Page): void {
  const r = new Rng(`face${side}${w}x${h}`);
  g.fillStyle = p.ink;
  g.fillRect(0, 0, w, h);
  g.beginPath();
  strokePath(g, [[0, 0], [w, 0], [w, h], [0, h], [0, 0]], 4, r, { taper: 0, wob: 0.8 });
  g.fill();
  if (side) {
    // Behind: planks scratched in the black.
    g.fillStyle = p.reserveDim;
    g.beginPath();
    for (let y = 16; y < h - 6; y += 16) strokePath(g, [[8, y], [w - 8, y]], 1.7, r, { taper: 0.2, wob: 1.1 });
    g.fill();
  }
  box(g, 7, 7, w - 14, h - 14, null, 2.2, p.reserve, r, 0);
  const s = signSize(w, h);
  g.fillStyle = p.ink;
  g.beginPath();
  g.arc(w / 2, h / 2, s * 1.55, 0, 7);
  g.fill();
  sign(g, side, w / 2, h / 2, s, p.reserve);
}

/* ------------------------------------------------------------------ marks on the floor */

const CHALK: Record<GameStyle, string> = { theatre: '#f4ead2', affiche: BLACK, encre: '#000', neon: '#e6f0ff' };

function chalk(g: Ctx, look: GameStyle, side: WorldSide, w: number, h: number, col: string): void {
  if (look === 'theatre' || look === 'neon') {
    g.strokeStyle = 'rgba(8,6,14,0.45)';
    g.lineWidth = 4.6;
    g.strokeRect(4, 4, w - 8, h - 8);
  }
  g.fillStyle = col;
  g.globalAlpha = look === 'affiche' ? 0.07 : 0.05;
  g.fillRect(4, 4, w - 8, h - 8);
  g.globalAlpha = 1;
  g.strokeStyle = col;
  g.lineWidth = look === 'affiche' ? 3 : 2.2;
  g.setLineDash(look === 'affiche' ? [14, 9] : [10, 7]);
  g.strokeRect(4, 4, w - 8, h - 8);
  g.setLineDash([]);
  sign(g, side, w / 2, h / 2, signSize(w, h) * 0.62, col);
}

/* ------------------------------------------------------------------ what the looks call */

export interface FaceView { x: number; y: number; w: number; h: number }

const TURN_TIME = 0.17;
const seen = (v: FaceView, x: number, y: number, w: number, h: number): boolean => x < v.x + v.w + 20 && x + w > v.x - 20 && y < v.y + v.h + 20 && y + h > v.y - 20;

/** How far a piece has turned, from the side it was on: 0 to 1. Solid at once in the game; the eye follows. */
function turnedOf(sim: GameSimulation, x: number, y: number): number {
  const wait = Math.min(0.12, Math.hypot(x - sim.player.x, y - sim.player.y) / 9000);
  return Math.max(0, Math.min(1, (sim.worldTime - sim.sideT0 - wait) / TURN_TIME));
}

/** The pieces that stand now. `page`: the ink look, which draws a page for each side. */
export function drawBoards(look: GameStyle, c: Ctx, sim: GameSimulation, v: FaceView, page?: Page): void {
  const { boards, curtains } = marksOf(sim);
  for (const b of boards) {
    const x = b.c * T;
    const y = b.r * T;
    const w = b.w * T;
    const h = b.h * T;
    if (!seen(v, x, y, w, h)) continue;
    const u = turnedOf(sim, x + w / 2, y + h / 2);
    const here = b.side === sim.worldSide;
    if (!here && u >= 1) continue;
    const s = here ? u : 1 - u;
    if (s <= 0.02) continue;
    c.save();
    if (s < 1) {
      const e = 1 - (1 - s) * (1 - s);
      const flat = w <= h * 1.2;
      c.translate(x + w / 2, y + h / 2);
      c.scale(flat ? e : 1, flat ? 1 : e);
      c.translate(-x - w / 2, -y - h / 2);
    }
    const key = `${look}|${b.side}|${b.w}x${b.h}|${look === 'encre' ? page!.ink : ''}`;
    picture(c, key, x, y, w, h, 14, (g) => {
      if (look === 'affiche') printed(g, b.side, w, h);
      else if (look === 'encre') drawn(g, b.side, w, h, page!);
      else if (b.side) flatBack(g, w, h);
      else flatFront(g, w, h);
    });
    c.restore();
  }
  for (const q of curtains) if (seen(v, q.c * T, q.r * T, T, q.h * T)) drawCurtain(look, c, sim, q, page);
}

/** Where the pieces of the other side will stand, and the teeth that are not there. Drawn after the light. */
export function drawChalk(look: GameStyle, c: Ctx, sim: GameSimulation, v: FaceView, page?: Page): void {
  const { boards, teeth } = marksOf(sim);
  const col = look === 'encre' ? page!.ink : look === 'affiche' ? inks().key : CHALK[look];
  // Refused: the outlines that were in the way flash.
  const no = sim.sideDenied > 0 ? sim.sideDenied / 0.32 : 0;
  c.save();
  for (const b of boards) {
    if (b.side === sim.worldSide) continue;
    const x = b.c * T;
    const y = b.r * T;
    const w = b.w * T;
    const h = b.h * T;
    if (!seen(v, x, y, w, h)) continue;
    const near = no && Math.abs(sim.player.x - x - w / 2) < w / 2 + 30 && Math.abs(sim.player.y - y - h / 2) < h / 2 + 40;
    c.globalAlpha = near ? 1 : (look === 'encre' ? 0.5 : 0.66) * turnedOf(sim, x + w / 2, y + h / 2);
    const jog = near ? Math.sin(no * 40) * 4 * no : 0;
    picture(c, `chalk|${look}|${col}|${b.side}|${b.w}x${b.h}`, x + jog, y, w, h, 6, (g) => chalk(g, look, b.side, w, h, col));
  }
  for (const s of teeth) {
    if (s.side === sim.worldSide || !seen(v, s.c * T, s.r * T, T, T)) continue;
    c.globalAlpha = 0.62;
    picture(c, `teeth|${look}|${col}|${s.rot}`, s.c * T, s.r * T, T, T, 4, (g) => {
      g.translate(T / 2, T / 2);
      g.rotate((s.rot * Math.PI) / 2);
      g.translate(-T / 2, -T / 2);
      g.strokeStyle = look === 'affiche' ? '#ff3a1d' : look === 'encre' ? encre.RED : '#ff8a70';
      g.lineWidth = 2;
      g.setLineDash([6, 5]);
      g.beginPath();
      for (let i = 0; i < 3; i++) {
        g.moveTo((i * T) / 3 + 2, T - 3);
        g.lineTo(((i + 0.5) * T) / 3, 27);
        g.lineTo(((i + 1) * T) / 3 - 2, T - 3);
      }
      g.stroke();
    });
  }
  c.restore();
}

/** The teeth of the side shown. Each look has its own spikes: `tooth` draws one. */
export function drawTeeth(sim: GameSimulation, v: FaceView, tooth: (x: number, y: number, rot: Rotation) => void): void {
  for (const s of marksOf(sim).teeth) if (s.side === sim.worldSide && seen(v, s.c * T, s.r * T, T, T)) tooth(s.c * T, s.r * T, s.rot);
}
export const inkTooth = (c: Ctx) => (x: number, y: number, rot: Rotation): void => {
  picture(c, `inktooth${rot}${encre.INK}`, x, y, T, T, 8, (g) => inkSpike(g, 0, 0, rot, new Rng(`tooth${rot}`)));
};

/** A curtain to walk through: half sun, half moon, and it swings when somebody has passed. */
function drawCurtain(look: GameStyle, c: Ctx, sim: GameSimulation, q: Curtain, page?: Page): void {
  const x = q.c * T;
  const y = q.r * T;
  const h = q.h * T;
  const p = sim.player;
  const by = p.y > y - 20 && p.y < y + h + 20 ? Math.max(0, 1 - Math.abs(p.x - x - T / 2) / 90) : 0;
  const t = sim.worldTime;
  const a = look === 'affiche' ? BLUE : look === 'encre' ? page!.ink : '#7d2f6b';
  const b = look === 'affiche' ? WHITE : look === 'encre' ? page!.paper : '#e4c98d';
  const folds = 6;
  c.save();
  for (let i = 0; i < folds; i++) {
    const at = (k: number, yy: number) => x + 4 + ((T - 8) / folds) * k + Math.sin(t * 1.7 + k * 1.3 + yy * 0.012) * (2 + yy * 0.012) + (k - folds / 2) * by * (yy / h) * 9;
    c.beginPath();
    c.moveTo(at(i, 0), y);
    for (let j = 1; j <= 6; j++) c.lineTo(at(i, (h * j) / 6), y + (h * j) / 6);
    for (let j = 6; j >= 0; j--) c.lineTo(at(i + 1, (h * j) / 6) + 0.6, y + (h * j) / 6);
    c.closePath();
    c.fillStyle = i % 2 ? b : a;
    c.fill();
    if (look === 'theatre' || look === 'neon') {
      c.fillStyle = i % 2 ? 'rgba(120,80,30,0.25)' : 'rgba(20,4,24,0.35)';
      c.fill();
      c.globalAlpha = 0.5;
      c.fillStyle = i % 2 ? '#fff2cf' : '#b35a9d';
      c.fillRect(at(i, 0) + 2, y, 1.6, h);
      c.globalAlpha = 1;
    } else {
      c.strokeStyle = look === 'encre' ? page!.ink : BLACK;
      c.lineWidth = 2;
      c.stroke();
    }
  }
  c.fillStyle = look === 'encre' ? page!.ink : look === 'affiche' ? BLACK : '#c79a4b';
  c.fillRect(x - 4, y - 3, T + 8, 7);
  c.restore();
}

