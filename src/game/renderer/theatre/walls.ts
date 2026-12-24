// The solid parts of a set: pale card boxes seen from the front, with their real depth.
// The front face is baked per chunk; the sides that face the camera are drawn each frame in one-point
// perspective, so the set opens and closes like a box when the camera moves. The front edge is the edge that blocks.

import type { Glass } from '../glass';
import type { GameSimulation } from '../../simulation';
import { TILE_SIZE, TileType, type ZoneId } from '../../types';
import { canvas, fibreOver, getDensity, hash, type Ctx, smaller } from './bake';
import { mix, rgba, type Gel } from './gels';
import { finishAt, gelAt, paintFinish, roomAt } from './finish';
import type { Finish } from './scenes1';
import { backGel, paintBack } from './backstage';
import { forgetOld, letGo } from '../memory';

const T = TILE_SIZE;
export const CHUNK = 16;
/** Size of the back edge of a box compared with its front edge. */
export const DEPTH = 0.9;

export const isCard = (t: number | undefined): boolean => t === undefined || t === TileType.SOLID || t === TileType.STICKY;
export const isGlass = (t: number | undefined): boolean => t === TileType.ICE;

/** One straight free edge. dir: 0 floor, 1 right side, 2 underside, 3 left side. */
interface Edge {
  dir: 0 | 1 | 2 | 3;
  a: number;
  b: number;
  at: number;
  glass: boolean;
}
interface Chunk {
  /** The last time it was looked at, and what it was made of. */
  rev: number;
  sum: number;
  key: string;
  /** When it was last asked for (ms). */
  used: number;
  face: HTMLCanvasElement | null;
  edges: Edge[];
  zone: ZoneId;
}

const chunks = new Map<string, Chunk>();
/** Pieces kept: those in view on both sides, and those around them. */
const KEPT = 40;
export function clearWalls(): void {
  for (const c of chunks.values()) letGo(c.face);
  chunks.clear();
}
/** The pieces painted keep their picture, with fewer pixels. */
export function shrinkWalls(by: number): void {
  for (const c of chunks.values()) {
    if (!c.face) continue;
    const small = smaller(c.face, by);
    letGo(c.face);
    c.face = small;
  }
}
let rev = 0;
/** Something changed on the map: each piece of wall is looked at again, and painted again only if it is one that changed. */
export function recheckWalls(): void {
  rev++;
}
/** What a piece of wall is made of, with the squares around it. */
function sumOf(sim: GameSimulation, c0: number, r0: number, c1: number, r1: number): number {
  let h = sim.getZoneAtCell(c0, r0) + 2166136261;
  for (let r = r0 - 3; r < r1 + 3; r++) {
    const row = sim.tiles[r];
    const rot = sim.rotations[r];
    for (let c = c0 - 3; c < c1 + 3; c++) {
      const t = row?.[c];
      h = Math.imul(h ^ (isCard(t) || isGlass(t) ? ((t ?? 60) + 1) * 4 + ((rot?.[c] ?? 0) & 3) : 0), 16777619);
    }
  }
  return h;
}

function buildEdges(sim: GameSimulation, c0: number, r0: number, c1: number, r1: number): Edge[] {
  const tiles = sim.tiles;
  const out: Edge[] = [];
  const at = (c: number, r: number) => tiles[r]?.[c];
  const free = (own: boolean, c: number, r: number) => (own ? !isGlass(at(c, r)) && !isCard(at(c, r)) : !isCard(at(c, r)));
  for (const glass of [false, true]) {
    const mine = (c: number, r: number) => (glass ? isGlass(at(c, r)) : at(c, r) !== undefined && isCard(at(c, r)));
    for (let r = r0; r < r1; r++) {
      for (const dir of [0, 2] as const) {
        let start = -1;
        for (let c = c0; c <= c1; c++) {
          const on = c < c1 && mine(c, r) && free(glass, c, r + (dir === 0 ? -1 : 1));
          if (on && start < 0) start = c;
          if (!on && start >= 0) {
            out.push({ dir, a: start * T, b: c * T, at: (r + (dir === 0 ? 0 : 1)) * T, glass });
            start = -1;
          }
        }
      }
    }
    for (let c = c0; c < c1; c++) {
      for (const dir of [1, 3] as const) {
        let start = -1;
        for (let r = r0; r <= r1; r++) {
          const on = r < r1 && mine(c, r) && free(glass, c + (dir === 1 ? 1 : -1), r);
          if (on && start < 0) start = r;
          if (!on && start >= 0) {
            out.push({ dir, a: start * T, b: r * T, at: (c + (dir === 1 ? 1 : 0)) * T, glass });
            start = -1;
          }
        }
      }
    }
  }
  return out;
}

/* ------------------------------------------------------------ the front faces */

/** Flats are about five by four tiles: which flat a cell belongs to, so that joints run across chunks. */
const flatCol = (c: number) => Math.floor((c + 2) / 5);
const flatRow = (c: number, r: number) => Math.floor((r + Math.floor(hash(flatCol(c), 3) * 4)) / 4);

export function paintFace(g: Ctx, sim: GameSimulation, c0: number, r0: number, c1: number, r1: number): void {
  const tiles = sim.tiles;
  const at = (c: number, r: number) => tiles[r]?.[c];
  const card = (c: number, r: number) => isCard(at(c, r));
  g.save();
  g.translate(-c0 * T, -r0 * T);
  // 1. the board, one tone per flat
  for (let r = r0; r < r1; r++) {
    for (let c = c0; c < c1; c++) {
      if (!card(c, r) || at(c, r) === undefined) continue;
      const gel = gelAt(sim, c, r);
      const v = hash(flatCol(c), flatRow(c, r), 5);
      g.fillStyle = mix(gel.card, gel.cardShade, 0.02 + v * 0.13);
      g.fillRect(c * T, r * T, T + 0.5, T + 0.5);
    }
  }
  // or what this set is made of
  const made = new Map<Finish, Array<[number, number]>>();
  for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) if (card(c, r) && at(c, r) !== undefined) {
    const f = finishAt(sim, c, r);
    if (f) made.set(f, [...(made.get(f) ?? []), [c, r]]);
  }
  for (const [f, cells] of made) {
    g.save();
    g.beginPath();
    for (const [c, r] of cells) g.rect(c * T, r * T, T + 0.5, T + 0.5);
    g.clip();
    const cs = cells.map((q) => q[0]);
    const rs = cells.map((q) => q[1]);
    paintFinish(g, f, Math.min(...cs), Math.min(...rs), Math.max(...cs) + 1, Math.max(...rs) + 1);
    g.restore();
  }
  const plain = (c: number, r: number): boolean => made.size === 0 || !finishAt(sim, c, r);
  // 2. the tooth of the card
  g.save();
  g.beginPath();
  for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) if (card(c, r) && at(c, r) !== undefined) g.rect(c * T, r * T, T, T);
  g.clip();
  fibreOver(g, c0 * T, r0 * T, (c1 - c0) * T, (r1 - r0) * T, 1);
  g.restore();
  // 3. joints between flats: a hairline of shadow and the lit edge of the next board
  for (let r = r0; r < r1; r++) {
    for (let c = c0; c < c1; c++) {
      if (!card(c, r) || !plain(c, r)) continue;
      const x = c * T;
      const y = r * T;
      if (card(c - 1, r) && flatCol(c) !== flatCol(c - 1)) {
        g.fillStyle = 'rgba(20,18,30,0.34)';
        g.fillRect(x - 1, y, 2, T);
        g.fillStyle = 'rgba(255,255,255,0.22)';
        g.fillRect(x + 1, y, 1.5, T);
      }
      if (card(c, r - 1) && flatRow(c, r) !== flatRow(c, r - 1)) {
        g.fillStyle = 'rgba(20,18,30,0.34)';
        g.fillRect(x, y - 1, T, 2);
        g.fillStyle = 'rgba(255,255,255,0.22)';
        g.fillRect(x, y + 1, T, 1.5);
        // a pair of pins at some joints
        if (hash(c, r, 21) < 0.16) {
          for (const dy of [-13, 13]) {
            g.fillStyle = 'rgba(20,18,30,0.4)';
            g.beginPath();
            g.arc(x + 21, y + dy + 1.4, 3, 0, 7);
            g.fill();
            g.fillStyle = 'rgba(240,235,220,0.75)';
            g.beginPath();
            g.arc(x + 20, y + dy, 2.4, 0, 7);
            g.fill();
          }
        }
      }
    }
  }
  // where one set stops and the next one begins: a post, nailed over the joint
  if (made.size) for (let r = r0; r < r1; r++) for (let c = c0 - 1; c <= c1; c++) {
    if (!card(c, r) || !card(c - 1, r) || roomAt(sim, c, r)?.id === roomAt(sim, c - 1, r)?.id) continue;
    const x = c * T;
    const y = r * T;
    g.fillStyle = 'rgba(28,18,32,0.4)';
    g.fillRect(x - 11, y, 28, T + 0.5);
    g.fillStyle = '#d8b27e';
    g.fillRect(x - 13, y, 24, T + 0.5);
    g.fillStyle = 'rgba(255,248,228,0.55)';
    g.fillRect(x - 13, y, 2.4, T + 0.5);
    g.fillStyle = 'rgba(60,34,16,0.42)';
    g.fillRect(x + 8, y, 3, T + 0.5);
    g.fillRect(x - 5, y + 6, 1.4, T - 16);
    if (r % 2 === 0) for (const dx of [-7, 5]) {
      g.beginPath();
      g.arc(x + dx, y + 32, 2.6, 0, 7);
      g.fill();
    }
  }
  // 4. the cut edge of the board, all around the opening
  for (let r = r0; r < r1; r++) {
    for (let c = c0; c < c1; c++) {
      if (!card(c, r) || at(c, r) === undefined) continue;
      const x = c * T;
      const y = r * T;
      const open = (cc: number, rr: number) => !card(cc, rr);
      if (open(c, r + 1)) {
        g.fillStyle = 'rgba(18,16,28,0.42)';
        g.fillRect(x, y + T - 2.6, T, 2.6);
      }
      if (open(c - 1, r)) {
        g.fillStyle = 'rgba(255,252,242,0.9)';
        g.fillRect(x, y, 2.6, T);
      }
      if (open(c + 1, r)) {
        g.fillStyle = 'rgba(18,16,28,0.34)';
        g.fillRect(x + T - 2.6, y, 2.6, T);
      }
      if (open(c, r - 1)) {
        g.fillStyle = 'rgba(18,16,28,0.2)';
        g.fillRect(x, y + 5, T, 2);
        g.fillStyle = '#fffdf6';
        g.fillRect(x, y, T, 5);
      }
    }
  }
  g.restore();
}

/* --------------------------------------------------------------- glass */

export function paintGlass(g: Ctx, sim: GameSimulation, c0: number, r0: number, c1: number, r1: number): void {
  const at = (c: number, r: number) => sim.tiles[r]?.[c];
  const glass = (c: number, r: number) => isGlass(at(c, r));
  g.save();
  g.translate(-c0 * T, -r0 * T);
  for (let r = r0; r < r1; r++) {
    for (let c = c0; c < c1; c++) {
      if (!glass(c, r)) continue;
      const gel = gelAt(sim, c, r);
      const x = c * T;
      const y = r * T;
      g.fillStyle = rgba(gel.glass, 0.34);
      g.fillRect(x, y, T, T);
    }
  }
  // Cellophane over a frame: a few large folds, each a flat facet, running through the whole block.
  g.save();
  g.beginPath();
  for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) if (glass(c, r)) g.rect(c * T, r * T, T, T);
  g.clip();
  for (let r = Math.floor(r0 / 2) * 2 - 2; r < r1; r += 2) {
    for (let c = Math.floor(c0 / 2) * 2 - 2; c < c1; c += 2) {
      const x = c * T;
      const y = r * T;
      const j = (k: number) => hash(c, r, k);
      const px = x + (0.25 + j(1) * 0.5) * T * 2;
      const py = y + (0.2 + j(2) * 0.6) * T * 2;
      const quad: Array<[number, number]> = [[x, y], [x + 2 * T, y], [x + 2 * T, y + 2 * T], [x, y + 2 * T]];
      for (let k = 0; k < 4; k++) {
        const p = quad[k];
        const q = quad[(k + 1) % 4];
        const v = j(10 + k);
        g.fillStyle = v < 0.42 ? `rgba(255,255,255,${(0.05 + v * 0.55).toFixed(3)})` : `rgba(10,40,60,${((v - 0.42) * 0.26).toFixed(3)})`;
        g.beginPath();
        g.moveTo(p[0], p[1]);
        g.lineTo(q[0], q[1]);
        g.lineTo(px, py);
        g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.22)';
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(p[0], p[1]);
        g.lineTo(px, py);
        g.stroke();
      }
    }
  }
  g.restore();
  for (let r = r0; r < r1; r++) {
    for (let c = c0; c < c1; c++) {
      if (!glass(c, r)) continue;
      const x = c * T;
      const y = r * T;
      const open = (cc: number, rr: number) => !glass(cc, rr);
      g.fillStyle = 'rgba(255,255,255,0.92)';
      if (open(c, r - 1)) g.fillRect(x, y, T, 5);
      if (open(c, r + 1)) g.fillRect(x, y + T - 4, T, 4);
      g.fillStyle = 'rgba(255,255,255,0.8)';
      if (open(c - 1, r)) g.fillRect(x, y, 4, T);
      if (open(c + 1, r)) g.fillRect(x + T - 4, y, 4, T);
      g.fillStyle = 'rgba(255,255,255,0.3)';
      if (open(c - 1, r)) g.fillRect(x + 9, y, 7, T);
      if (open(c + 1, r)) g.fillRect(x + T - 12, y, 2, T);
    }
  }
  g.restore();
}

/** `behind`: the same boards from the other side (see ../faces). */
export function getChunk(sim: GameSimulation, cc: number, cr: number, behind = false, made: HTMLCanvasElement | null = null): Chunk {
  const id = `${cc}_${cr}${behind ? 'b' : ''}`;
  const key = `${sim.level.id}_${sim.level.updatedAt ?? 0}`;
  const had = chunks.get(id);
  const asked = performance.now();
  if (had) had.used = asked;
  if (had && had.key === key && had.rev === rev) return had;
  const c0 = cc * CHUNK;
  const r0 = cr * CHUNK;
  const c1 = Math.min(sim.level.cols, c0 + CHUNK);
  const r1 = Math.min(sim.level.rows, r0 + CHUNK);
  const sum = sumOf(sim, c0, r0, c1, r1);
  if (had && had.key === key && had.sum === sum) {
    had.rev = rev;
    return had;
  }
  let any = false;
  for (let r = r0; r < r1 && !any; r++) for (let c = c0; c < c1; c++) if (isCard(sim.tiles[r]?.[c]) || isGlass(sim.tiles[r]?.[c])) { any = true; break; }
  let face: HTMLCanvasElement | null = any ? made : null;
  if (any && !made) {
    const k = getDensity();
    const [cv, g] = canvas((c1 - c0) * T * k, (r1 - r0) * T * k);
    g.scale(k, k);
    if (behind) paintBack(g, sim, backGel(gelAt(sim, c0, r0)), c0, r0, c1, r1);
    else paintFace(g, sim, c0, r0, c1, r1);
    paintGlass(g, sim, c0, r0, c1, r1);
    face = cv;
  }
  if (had) letGo(had.face);
  const piece: Chunk = { key, used: asked, rev, sum, face, edges: buildEdges(sim, c0, r0, c1, r1), zone: sim.getZoneAtCell(c0, r0) };
  chunks.set(id, piece);
  forgetOld(chunks, KEPT, 1500, asked, (c) => letGo(c.face));
  return piece;
}

/** Whether a piece of wall is painted as it is now; else what it is made of, as a number (`null`: it is painted). */
export function wanted(sim: GameSimulation, cc: number, cr: number, behind: boolean): number | null {
  const had = chunks.get(`${cc}_${cr}${behind ? 'b' : ''}`);
  const same = had?.key === `${sim.level.id}_${sim.level.updatedAt ?? 0}`;
  if (had && same && had.rev === rev) return null;
  const c0 = cc * CHUNK;
  const r0 = cr * CHUNK;
  const sum = sumOf(sim, c0, r0, Math.min(sim.level.cols, c0 + CHUNK), Math.min(sim.level.rows, r0 + CHUNK));
  if (!had || !same || had.sum !== sum) return sum;
  had.rev = rev;
  return null;
}

/* ------------------------------------------------------- the depth of the box */

const rgbs = new Map<string, readonly [number, number, number]>();
/** A colour as the card wants it, from 0 to 1. */
export function rgbOf(colour: string): readonly [number, number, number] {
  let out = rgbs.get(colour);
  if (!out) {
    const hex = /^#([0-9a-f]{6})/i.exec(colour);
    const v = hex ? [0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16)) : (colour.match(/[\d.]+/g) ?? ['0', '0', '0']).slice(0, 3).map(Number);
    if (rgbs.size > 600) rgbs.clear();
    rgbs.set(colour, (out = [v[0] / 255, v[1] / 255, v[2] / 255]));
  }
  return out;
}

/** How bright each of the four faces is for a house light at `up` (1: above, -1: below) and `side` (-1..1, from the left). */
export function tones(gel: Gel, up: number): [string, string, string, string] {
  const lit = mix(gel.card, '#ffffff', 0.35);
  const low = mix(gel.cardShade, gel.shade, 0.62);
  const u = (up + 1) / 2;
  return [mix(low, lit, u), mix(gel.cardShade, gel.shade, 0.2), mix(lit, low, u), mix(gel.cardShade, gel.shade, 0.48)];
}

export function drawDepth(ctx: Ctx, list: Chunk[], gel: Gel, vpx: number, vpy: number, up: number, view: [number, number, number, number], card?: { glass: Glass; scale: number } | null): void {
  const tone = tones(gel, up);
  const back = gel.shade;
  const px = (x: number) => vpx + (x - vpx) * DEPTH;
  const py = (y: number) => vpy + (y - vpy) * DEPTH;
  const [vx0, vy0, vx1, vy1] = view;
  for (const ch of list) {
    for (const e of ch.edges) {
      if (e.dir === 0 || e.dir === 2) {
        const y = e.at;
        if (e.dir === 0 ? y <= vpy : y >= vpy) continue;
        if (y < vy0 - 60 || y > vy1 + 60 || e.b < vx0 || e.a > vx1) continue;
        const y2 = py(y);
        const a2 = px(e.a);
        const b2 = px(e.b);
        if (card) {
          const { glass, scale: k } = card;
          const X = (x: number): number => (x - vx0) * k;
          const Y = (v: number): number => (v - vy0) * k;
          const near = e.glass ? ([1, 1, 1, e.dir === 0 ? 0.4 : 0.14] as const) : ([...rgbOf(tone[e.dir]), 1] as const);
          const far = e.glass ? near : ([...rgbOf(mix(tone[e.dir], back, 0.5)), 1] as const);
          glass.shape([[X(e.a), Y(y)], [X(e.b), Y(y)], [X(b2), Y(y2)], [X(a2), Y(y2)]], [near, near, far, far]);
          if (e.glass) glass.plain([X(a2) - 0.8 * k, Y(y2) - 0.8 * k, X(b2) + 0.8 * k, Y(y2) + 0.8 * k], 1, 1, 1, 0.55);
          else {
            const ink = [...rgbOf(gel.shade), 0.3] as const;
            for (let x = Math.ceil(e.a / 128) * 128; x < e.b; x += 128) {
              if (x <= e.a || x < vx0 || x > vx1) continue;
              glass.shape([[X(x - 0.7), Y(y)], [X(x + 0.7), Y(y)], [X(px(x) + 0.7), Y(y2)], [X(px(x) - 0.7), Y(y2)]], [ink, ink, ink, ink]);
            }
          }
          continue;
        }
        if (e.glass) {
          ctx.fillStyle = e.dir === 0 ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.14)';
        } else {
          const g = ctx.createLinearGradient(0, y, 0, y2);
          g.addColorStop(0, tone[e.dir]);
          g.addColorStop(1, mix(tone[e.dir], back, 0.5));
          ctx.fillStyle = g;
        }
        ctx.beginPath();
        ctx.moveTo(e.a, y);
        ctx.lineTo(e.b, y);
        ctx.lineTo(b2, y2);
        ctx.lineTo(a2, y2);
        ctx.fill();
        if (!e.glass) {
          // the boards of the floor run to the vanishing point
          ctx.strokeStyle = rgba(gel.shade, 0.3);
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          for (let x = Math.ceil(e.a / 128) * 128; x < e.b; x += 128) {
            if (x <= e.a || x < vx0 || x > vx1) continue;
            ctx.moveTo(x, y);
            ctx.lineTo(px(x), y2);
          }
          ctx.stroke();
        } else {
          ctx.strokeStyle = 'rgba(255,255,255,0.55)';
          ctx.lineWidth = 1.6;
          ctx.strokeRect(a2, y2, b2 - a2, 0.01);
        }
      } else {
        const x = e.at;
        if (e.dir === 1 ? x >= vpx : x <= vpx) continue;
        if (x < vx0 - 80 || x > vx1 + 80 || e.b < vy0 || e.a > vy1) continue;
        const x2 = px(x);
        const a2 = py(e.a);
        const b2 = py(e.b);
        if (card) {
          const { glass, scale: k } = card;
          const X = (v: number): number => (v - vx0) * k;
          const Y = (v: number): number => (v - vy0) * k;
          const near = e.glass ? ([1, 1, 1, 0.2] as const) : ([...rgbOf(tone[e.dir]), 1] as const);
          const far = e.glass ? near : ([...rgbOf(mix(tone[e.dir], back, 0.55)), 1] as const);
          glass.shape([[X(x), Y(e.a)], [X(x), Y(e.b)], [X(x2), Y(b2)], [X(x2), Y(a2)]], [near, near, far, far]);
          continue;
        }
        if (e.glass) {
          ctx.fillStyle = 'rgba(255,255,255,0.2)';
        } else {
          const g = ctx.createLinearGradient(x, 0, x2, 0);
          g.addColorStop(0, tone[e.dir]);
          g.addColorStop(1, mix(tone[e.dir], back, 0.55));
          ctx.fillStyle = g;
        }
        ctx.beginPath();
        ctx.moveTo(x, e.a);
        ctx.lineTo(x, e.b);
        ctx.lineTo(x2, b2);
        ctx.lineTo(x2, a2);
        ctx.fill();
      }
    }
  }
}
export type { Chunk };
