// The notebook look: every gameplay frame is a page drawn in ink on coloured paper. See docs/styles/encre.md.
// Reads the simulation, never writes to it.

import { TILE_SIZE as T, type ZoneId } from '../../types';
import type { GameSimulation } from '../../simulation';
import type { GravityRenderer } from '../../renderer';
import { getLang } from '../../i18n';
import { PAGES, pageOf, paperZone, type Ctx } from './ink';
import { bakeShade, bakeWalls, type Area, type Grid } from './walls';
import { bakeScene, type Mover } from './scene';
import { drawNotes } from './notes';
import { drawObjects } from './objects';
import { dropSprites } from './sprites';
import { drawPeople } from './people';
import { screenPowers } from '../powers';
import { usePage } from './powers';
import { drawBanner, drawEffects, drawRespawnWipe, flipWipe } from './fx';

/** Extra width baked round the scenery, for a slight slide behind the walls. */
const SLIDE = 48;
const SLIDE_K = 0.06;

interface Baked {
  key: string;
  zone: ZoneId;
  scene: HTMLCanvasElement;
  movers: Mover[];
  /** Walls, shadows and notes, for gravity down and gravity up. */
  front: { 1: HTMLCanvasElement | null; [-1]: HTMLCanvasElement | null };
  walls: HTMLCanvasElement;
  job: Generator<void> | null;
  ready: boolean;
  used: number;
  hands: number;
}

const baked = new Map<string, Baked>();
/** The hands must be loaded before anything is written on a baked page. */
let hands = 0;
let asked = 0;
function loadHands(): void {
  if (hands || performance.now() - asked < 400) return;
  asked = performance.now();
  void Promise.all([document.fonts.load('30px "La Belle Aurore"'), document.fonts.load('30px "Mansalva"')]).then((l) => {
    if (hands || !l.every((f) => f.length > 0)) return;
    hands = 1;
    dropSprites();
  });
}
/** 1 once the notes can be written. */
export function handsReady(): number {
  loadHands();
  return hands;
}
let frameNo = 0;

const sheet = (w: number, h: number, k: number): [HTMLCanvasElement, Ctx] => {
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.ceil(w * k));
  cv.height = Math.max(1, Math.ceil(h * k));
  const c = cv.getContext('2d')!;
  c.scale(k, k);
  return [cv, c];
};

function signature(g: Grid, a: Area): number {
  let h = 2166136261;
  for (let r = a.row0 - 1; r <= a.row0 + a.rows; r++)
    for (let c = a.col0 - 1; c <= a.col0 + a.cols; c++) h = Math.imul(h ^ ((g.tiles[r]?.[c] ?? 1) * 4 + ((g.rot[r]?.[c] ?? 0) & 3)), 16777619);
  return h >>> 0;
}

function* bake(b: Baked, g: Grid, a: Area, k: number): Generator<void> {
  const page = PAGES[b.zone];
  const W = a.cols * T;
  const H = a.rows * T;
  const sc = b.scene.getContext('2d')!;
  yield* bakeScene(sc, g, a, page, SLIDE, k, b.movers);
  yield* bakeWalls(b.walls.getContext('2d')!, g, a, page);
  for (const grav of [1, -1] as const) {
    const [cv, c] = sheet(W, H, k);
    yield* bakeShade(c, g, a, page, grav);
    drawNotes(c, a, page, grav);
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(b.walls, 0, 0);
    c.restore();
    b.front[grav] = cv;
    if (grav === 1) b.ready = true;
    yield;
  }
  b.walls.width = b.walls.height = 1;
}

function get(sim: GameSimulation, a: Area, k: number, now: boolean): Baked {
  const g: Grid = { tiles: sim.tiles, rot: sim.rotations, cols: sim.level.cols, rows: sim.level.rows };
  let b = baked.get(a.id);
  // The map of a room only changes when a wall breaks: look again from time to time.
  if (!b || b.hands !== hands || frameNo % 40 === 0 || !b.key.startsWith(k.toFixed(3)) || sim.autoTileDirty) {
    const key = `${k.toFixed(3)}|${hands}${getLang()}|${a.zone}|${sim.level.id}|${signature(g, a)}`;
    if (!b || b.key !== key) {
      const [scene, sc] = sheet(a.cols * T + SLIDE * 2, a.rows * T, k);
      sc.translate(SLIDE, 0);
      const [walls] = sheet(a.cols * T, a.rows * T, k);
      b = { key, zone: a.zone as ZoneId, scene, movers: [], walls, front: { 1: null, [-1]: null }, job: null, ready: false, used: frameNo, hands };
      b.job = bake(b, g, a, k);
      baked.set(a.id, b);
    }
  }
  if (b.job && now) {
    while (!b.ready) if (b.job.next().done) break;
  }
  return b;
}

/** Finishes pending pages a little at a time, so entering a room never stalls. */
function work(budgetMs: number): void {
  const t0 = performance.now();
  for (const b of baked.values()) {
    while (b.job && performance.now() - t0 < budgetMs) if (b.job.next().done) b.job = null;
  }
}

function areasOf(sim: GameSimulation): Area[] {
  if (sim.continuousRegions.length > 0) return sim.continuousRegions.map((r) => ({ id: r.id, zone: paperZone(r.id, r.zone), col0: r.localCol0, row0: r.localRow0, cols: r.cols, rows: r.rows }));
  return [{ id: sim.level.id, zone: paperZone(sim.level.id, sim.level.zone), col0: 0, row0: 0, cols: sim.level.cols, rows: sim.level.rows }];
}

export interface View {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The interface is written on the same paper, with the same ink. */
let pageShown = '';
export function setPageColours(paper: string, ink: string): void {
  if (pageShown === paper) return;
  pageShown = paper;
  document.documentElement.style.setProperty('--gp-paper', paper);
  document.documentElement.style.setProperty('--gp-ink', ink);
}

export function renderNotebook(rd: GravityRenderer, ctx: Ctx, sim: GameSimulation, view: View & { z: number }, screenW: number, screenH: number): void {
  const z = view.z;
  frameNo++;
  loadHands();
  const m = ctx.getTransform();
  const k = m.a * z;
  const p = sim.player;
  const page = pageOf(sim.currentRegionId ?? sim.level.id, sim.level.zone);

  setPageColours(page.paper, page.ink);
  ctx.fillStyle = page.ink;
  ctx.fillRect(0, 0, screenW, screenH);

  const near: Area[] = [];
  const shown: Area[] = [];
  for (const a of areasOf(sim)) {
    const x0 = a.col0 * T;
    const y0 = a.row0 * T;
    const x1 = x0 + a.cols * T;
    const y1 = y0 + a.rows * T;
    if (x1 > view.x && x0 < view.x + view.w && y1 > view.y && y0 < view.y + view.h) shown.push(a);
    else if (x1 > view.x - 900 && x0 < view.x + view.w + 900 && y1 > view.y - 600 && y0 < view.y + view.h + 600) near.push(a);
  }

  // Bitmaps go down in device pixels: one baked pixel is one screen pixel, or the line turns to felt.
  const grav = p.gravDir;
  const wipe = flipWipe(sim, view);
  for (const a of shown) {
    const b = get(sim, a, k, true);
    b.used = frameNo;
    const dx = Math.round((a.col0 * T - view.x) * k);
    const dy = Math.round((a.row0 * T - view.y) * k);
    const slide = Math.max(-SLIDE, Math.min(SLIDE, ((a.col0 + a.cols / 2) * T - (view.x + view.w / 2)) * -SLIDE_K));
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const w = Math.ceil(a.cols * T * k);
    const h = Math.ceil(a.rows * T * k);
    const cw = Math.round(screenW * m.a);
    const ch = Math.round(screenH * m.a);
    const X0 = Math.max(0, dx);
    const Y0 = Math.max(0, dy);
    const X1 = Math.min(cw, dx + w);
    const Y1 = Math.min(ch, dy + h);
    if (X1 > X0 && Y1 > Y0) {
      const sx = Math.max(0, Math.min(b.scene.width - (X1 - X0), X0 - dx + Math.round((SLIDE + slide) * k)));
      ctx.drawImage(b.scene, sx, Y0 - dy, X1 - X0, Y1 - Y0, X0, Y0, X1 - X0, Y1 - Y0);
      if (b.movers.length) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(X0, Y0, X1 - X0, Y1 - Y0);
        ctx.clip();
        for (const mv of b.movers) {
          // The scene is read at `sx`: the moving pieces slide with it.
          ctx.setTransform(1, 0, 0, 1, X0 - sx + (SLIDE + mv.x) * k, dy + mv.y * k);
          ctx.rotate(mv.angle(sim));
          ctx.drawImage(mv.cv, -mv.ox * k, -mv.oy * k);
        }
        ctx.restore();
      }
      const put = (g: 1 | -1) => {
        const f = b.front[g] ?? b.front[1];
        if (f) ctx.drawImage(f, X0 - dx, Y0 - dy, X1 - X0, Y1 - Y0, X0, Y0, X1 - X0, Y1 - Y0);
      };
      if (wipe) {
        // The page is being turned over: the new shadows come out from where she let go of the floor.
        ctx.save();
        wipe.path(ctx, (wipe.x - view.x) * k, (wipe.y - view.y) * k, k, true);
        ctx.clip('evenodd');
        put((-grav) as 1 | -1);
        ctx.restore();
        ctx.save();
        wipe.path(ctx, (wipe.x - view.x) * k, (wipe.y - view.y) * k, k, false);
        ctx.clip();
        put(grav);
        ctx.restore();
      } else put(grav);
    }
    ctx.restore();
  }
  // Two rooms open on one another are two sheets sewn together: the thread hides the change of drawing.
  for (const a of shown)
    for (const b of shown) {
      if (a.col0 + a.cols !== b.col0) continue;
      const y0 = Math.max(a.row0, b.row0) * T;
      const y1 = Math.min(a.row0 + a.rows, b.row0 + b.rows) * T;
      const x = (b.col0 * T - view.x) * z;
      for (let y = y0; y < y1; y += T) {
        const col = b.col0;
        const row = Math.floor(y / T);
        if (sim.tiles[row]?.[col] || sim.tiles[row]?.[col - 1]) continue;
        const sy = (y - view.y) * z;
        ctx.fillStyle = page.far;
        ctx.fillRect(x - 1, sy, 2, T * z);
        for (let i = 0; i < 2; i++) {
          ctx.save();
          ctx.translate(x, sy + (i + 0.5) * 32 * z);
          ctx.rotate(-0.35 + ((row * 7 + i * 3) % 5) * 0.05);
          ctx.fillStyle = page.ink;
          ctx.fillRect(-8 * z, -1.8 * z, 16 * z, 3.6 * z);
          ctx.restore();
        }
      }
    }
  for (const a of near) get(sim, a, k, false).used = frameNo;
  sim.autoTileDirty = false;
  work(sim.worldTime < 1 ? 12 : 3.5);
  if (baked.size > 7) {
    let old: [string, Baked] | null = null;
    for (const e of baked) if (e[1].used < frameNo - 1 && (!old || e[1].used < old[1].used)) old = e;
    if (old) baked.delete(old[0]);
  }

  ctx.save();
  if (z !== 1) ctx.scale(z, z);
  ctx.translate(-view.x, -view.y);
  usePage(page);
  drawObjects(rd, ctx, sim, page, view);
  drawPeople(rd, ctx, sim, page, view);
  drawEffects(rd, ctx, sim, page, view);
  rd.drawNeuralHackWorldFX(ctx, sim);
  if (sim.outcome === 'none') rd.drawNeuralHackScreenHUD(ctx, sim, view.x, view.y, view.w, view.h);
  ctx.restore();

  screenPowers(rd, ctx, sim, screenW, screenH);
  drawBanner(ctx, sim, screenW, screenH);
  drawRespawnWipe(ctx, sim, screenW, screenH);
}
