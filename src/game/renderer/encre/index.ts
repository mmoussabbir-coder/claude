// The notebook look: every gameplay frame is a page drawn in ink on coloured paper. See docs/styles/encre.md.
// Reads the simulation, never writes to it.

import { doing } from '../../hitches';
import type { Fan, Glass } from '../glass';
import { rgbOf } from '../helpers';
import { letGo } from '../memory';
import { still } from '../pen';
import { TILE_SIZE as T, type ZoneId } from '../../types';
import type { GameSimulation } from '../../simulation';
import { drawFallen } from '../fallen';
import { drawBoards, drawChalk, drawTeeth, inkTooth } from '../faceTiles';
import type { GravityRenderer } from '../../renderer';
import { getLang } from '../../i18n';
import { dipPen, layPaper, negativeOf, noise1, PAGES, PEN, pageOf, paperZone, Rng, type Ctx, type Page } from './ink';
import { facesNow, frontOf, goneOf, topSide, type Side, type Wave } from '../faces';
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
  page: Page;
  /** With two faces each side is a page of its own, and needs the shadows of one gravity only. */
  gravs: ReadonlyArray<1 | -1>;
}

/** The graphics card, when it lays the pages. */
let glass: Glass | null = null;

const baked = new Map<string, Baked>();
const drop = (b: Baked): void => letGo(b.scene, b.walls, b.front[1], b.front[-1]);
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
  const page = b.page;
  const W = a.cols * T;
  const H = a.rows * T;
  const sc = b.scene.getContext('2d')!;
  yield* bakeScene(sc, g, a, page, SLIDE, k, b.movers);
  if (b.gravs.length === 1 && b.gravs[0] === -1) nightSky(sc, g, a, page);
  glass?.expect(b.scene);
  yield* bakeWalls(b.walls.getContext('2d')!, g, a, page);
  for (const grav of b.gravs) {
    const [cv, c] = sheet(W, H, k);
    yield* bakeShade(c, g, a, page, grav);
    drawNotes(c, a, page, grav);
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(b.walls, 0, 0);
    c.restore();
    b.front[grav] = cv;
    glass?.expect(cv);
    b.ready = true;
    yield;
  }
  b.walls.width = b.walls.height = 1;
}

function get(sim: GameSimulation, a: Area, k: number, now: boolean, side: Side | null = null): Baked {
  const id = side === null ? a.id : `${a.id}/${side}`;
  const g: Grid = { tiles: sim.tiles, rot: sim.rotations, cols: sim.level.cols, rows: sim.level.rows };
  let b = baked.get(id);
  // The map of a room only changes when a wall breaks: look again from time to time.
  if (!b || b.hands !== hands || frameNo % 40 === 0 || !b.key.startsWith(k.toFixed(3)) || sim.autoTileDirty) {
    const key = `${k.toFixed(3)}|${hands}${getLang()}|${a.zone}|${sim.level.id}|${signature(g, a)}`;
    if (!b || b.key !== key) {
      const [scene, sc] = sheet(a.cols * T + SLIDE * 2, a.rows * T, k);
      sc.translate(SLIDE, 0);
      const [walls] = sheet(a.cols * T, a.rows * T, k);
      b = { key, zone: a.zone as ZoneId, scene, movers: [], walls, front: { 1: null, [-1]: null }, job: null, ready: false, used: frameNo, hands, page: side ? negativeOf(PAGES[a.zone as ZoneId]) : PAGES[a.zone as ZoneId], gravs: side === null ? [1, -1] : [side ? -1 : 1] };
      b.job = bake(b, g, a, k);
      const was = baked.get(id);
      if (was) drop(was);
      baked.set(id, b);
    }
  }
  if (b.job && now) {
    if (!b.ready) doing('page');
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

/** A room she will be carried to, that is not next door: drawn ahead like the others. True once it is ready. */
export function drawAhead(sim: GameSimulation, g: { id: string }, k: number, side: Side | null): boolean {
  const a = areasOf(sim).find((x) => x.id === g.id);
  if (!a) return true;
  frameNo++;
  loadHands();
  const b = get(sim, a, k, false, side);
  b.used = frameNo;
  if (!b.job) return true;
  work(2);
  return false;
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

/** What only the negative of a page shows: the dots the point of the pen left, that are stars once the page is night. */
function nightSky(c: Ctx, g: Grid, a: Area, p: Page): void {
  const r = new Rng(`night${a.id}`);
  const dots = (n: number, s0: number, s1: number, col: string): void => {
    c.fillStyle = col;
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const x = r.range(0, a.cols * T);
      // More of them high up.
      const y = r.range(0, 1) * r.range(0.25, 1) * a.rows * T;
      if (g.tiles[a.row0 + Math.floor(y / T)]?.[a.col0 + Math.floor(x / T)] === 1) continue;
      const s = r.range(s0, s1);
      c.moveTo(x + s, y);
      c.ellipse(x, y, s, s * r.range(0.75, 1), r.range(0, 3), 0, Math.PI * 2);
    }
    c.fill();
  };
  const area = a.cols * a.rows;
  dots(Math.round(area * 0.5), 0.9, 1.7, p.far);
  dots(Math.round(area * 0.16), 1.6, 2.8, p.ink);
  // A few that shine: five short strokes of the pen.
  c.fillStyle = p.ink;
  for (let i = 0; i < area / 70; i++) {
    const x = r.range(1, a.cols - 1) * T;
    const y = r.range(1, a.rows * 0.7) * T;
    if (g.tiles[a.row0 + Math.floor(y / T)]?.[a.col0 + Math.floor(x / T)] === 1) continue;
    const s = r.range(8, 17);
    c.beginPath();
    for (let q = 0; q < 10; q++) {
      const d = q % 2 ? s * 0.3 : s * 0.8;
      const t = (q / 10) * Math.PI * 2 - Math.PI / 2 + s;
      if (q) c.lineTo(x + Math.cos(t) * d, y + Math.sin(t) * d);
      else c.moveTo(x + Math.cos(t) * d, y + Math.sin(t) * d);
    }
    c.fill();
  }
}

/** Ink spilt from where she let go: a blot that runs ahead in places, and the drops it throws. */
function spill(w: Wave, now: number, v: View, z: number): Fan[] {
  const R = frontOf(w, now, v) * z;
  const x = (w.x - v.x) * z;
  const y = (w.y - v.y) * z;
  const u = goneOf(w, now);
  const r = new Rng(w.seed * 31 + 7);
  const n = 220;
  const blot: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    // Broad lobes, and a few runs of ink well ahead of the rest.
    const run = Math.max(0, noise1(i * 0.3, w.seed + 9) - 0.35) ** 1.5 * 0.8;
    const d = R * (0.93 + noise1(i * 0.09, w.seed) * 0.12 + noise1(i * 0.5, w.seed + 4) * 0.025 + run * (0.4 + 0.6 * (1 - u)));
    blot.push(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  const out: Fan[] = [{ x, y, around: blot }];
  for (let i = 0; i < 46; i++) {
    const a = r.range(0, 6.283);
    const d = R * r.range(1.02, 1.42) + r.range(4, 60) * z;
    const s = r.range(2, 15) * r.range(0.4, 1.3) * z * (0.6 + u * 0.8);
    const px = x + Math.cos(a) * d;
    const py = y + Math.sin(a) * d;
    // A drop is thrown: longer along its flight.
    const drop: number[] = [];
    for (let q = 0; q < 20; q++) {
      const g = Math.cos((q / 20) * Math.PI * 2) * s * 1.7;
      const h = Math.sin((q / 20) * Math.PI * 2) * s;
      drop.push(px + Math.cos(a) * g - Math.sin(a) * h, py + Math.sin(a) * g + Math.cos(a) * h);
    }
    out.push({ x: px, y: py, around: drop });
  }
  return out;
}

function trace(c: Ctx, fans: readonly Fan[]): void {
  c.beginPath();
  for (const { around: p } of fans) {
    for (let i = 0; i < p.length; i += 2) {
      if (i) c.lineTo(p[i], p[i + 1]);
      else c.moveTo(p[i], p[i + 1]);
    }
    c.closePath();
  }
}

export function renderNotebook(rd: GravityRenderer, ctx: Ctx, sim: GameSimulation, view: View & { z: number }, screenW: number, screenH: number): void {
  const z = view.z;
  frameNo++;
  loadHands();
  const m = ctx.getTransform();
  // With the card, `ctx` is the pen: glass.ink() before what is drawn with it, and the pages go under.
  glass = rd.glass && rd.glass.works && rd.glassOn ? rd.glass : null;
  if (rd.glass) rd.glass.used = !!glass;
  if (glass) {
    glass.begin(ctx.canvas.width, ctx.canvas.height);
    ctx = glass.pen;
    ctx.setTransform(m);
  }
  const k = m.a * z;
  const p = sim.player;
  const recto = pageOf(sim.currentRegionId ?? sim.level.id, sim.level.zone);
  const faces = facesNow(sim);
  const pageFor = (side: Side): Page => (side ? negativeOf(recto) : recto);
  const top = pageFor(faces ? topSide(faces) : 0);
  setPageColours(top.paper, top.ink);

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

  /** The whole page, on one of its faces. */
  const lay = (side: Side): void => {
  const page = pageFor(side);
  if (glass) glass.plain([0, 0, screenW * m.a, screenH * m.a], ...rgbOf(page.ink));
  else {
    ctx.fillStyle = page.ink;
    ctx.fillRect(0, 0, screenW, screenH);
  }
  // Bitmaps go down in device pixels: one baked pixel is one screen pixel, or the line turns to felt.
  const grav = faces ? (side ? -1 : 1) : p.gravDir;
  const wipe = faces ? null : flipWipe(sim, view);
  for (const a of shown) {
    const b = get(sim, a, k, true, faces ? side : null);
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
      const to = [X0, Y0, X1, Y1] as const;
      if (glass) glass.image(b.scene, to, { from: [sx, Y0 - dy, sx + X1 - X0, Y1 - dy] });
      else ctx.drawImage(b.scene, sx, Y0 - dy, X1 - X0, Y1 - Y0, X0, Y0, X1 - X0, Y1 - Y0);
      if (b.movers.length) {
        glass?.within([to]);
        ctx.save();
        ctx.beginPath();
        ctx.rect(X0, Y0, X1 - X0, Y1 - Y0);
        ctx.clip();
        glass?.ink();
        for (const mv of b.movers) {
          // The scene is read at `sx`: the moving pieces slide with it.
          ctx.setTransform(1, 0, 0, 1, X0 - sx + (SLIDE + mv.x) * k, dy + mv.y * k);
          ctx.rotate(mv.angle(sim));
          ctx.drawImage(still(mv.cv), -mv.ox * k, -mv.oy * k, mv.cv.width, mv.cv.height);
        }
        ctx.restore();
        glass?.lay();
        glass?.within(null);
      }
      const put = (g: 1 | -1) => {
        const f = b.front[g] ?? b.front[1];
        if (f && glass) glass.image(f, to, { from: [X0 - dx, Y0 - dy, X1 - dx, Y1 - dy] });
        else if (f) ctx.drawImage(f, X0 - dx, Y0 - dy, X1 - X0, Y1 - Y0, X0, Y0, X1 - X0, Y1 - Y0);
      };
      if (wipe && glass) {
        const x = (wipe.x - view.x) * k;
        const y = (wipe.y - view.y) * k;
        const old = glass.cutOut([{ x, y, around: wipe.around(x, y, k, -1) }]);
        glass.inside(-old);
        put((-grav) as 1 | -1);
        glass.inside(glass.cutOut([{ x, y, around: wipe.around(x, y, k, 1) }]));
        put(grav);
        glass.inside(0);
      } else if (wipe) {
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
  glass?.ink();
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
  ctx.save();
  if (z !== 1) ctx.scale(z, z);
  ctx.translate(-view.x, -view.y);
  dipPen(side ? page.ink : PEN);
  usePage(page);
  layPaper(page.paper);
  drawBoards('encre', ctx, sim, view, page);
  drawTeeth(sim, view, inkTooth(ctx));
  drawChalk('encre', ctx, sim, view, page);
  drawFallen('encre', ctx, sim, view, page);
  drawObjects(rd, ctx, sim, page, view);
  drawPeople(rd, ctx, sim, page, view);
  drawEffects(rd, ctx, sim, page, view);
  rd.drawNeuralHackWorldFX(ctx, sim);
  if (sim.outcome === 'none') rd.drawNeuralHackScreenHUD(ctx, sim, view.x, view.y, view.w, view.h);
  ctx.restore();
  dipPen(PEN);
  };

  if (faces) {
    lay(faces.base);
    for (const w of faces.waves) {
      const blot = spill(w, sim.worldTime, view, z);
      ctx.save();
      trace(ctx, blot);
      // The card is told once what the pen has drawn so far is laid.
      glass?.inside(glass.cutOut(blot.map((f) => ({ x: f.x * m.a, y: f.y * m.a, around: f.around.map((q) => q * m.a) }))));
      ctx.clip();
      lay(w.side);
      ctx.restore();
      glass?.inside(0);
    }
    // The other face is drawn ahead: a flip must not wait for it.
    for (const a of shown) for (const side of [0, 1] as const) get(sim, a, k, false, side).used = frameNo;
    for (const a of near) get(sim, a, k, false, topSide(faces)).used = frameNo;
  } else {
    lay(0);
    for (const a of near) get(sim, a, k, false).used = frameNo;
  }
  sim.autoTileDirty = false;
  work(sim.worldTime < 1 ? 12 : 3.5);
  if (baked.size > 9) {
    let old: [string, Baked] | null = null;
    for (const e of baked) if (e[1].used < frameNo - 1 && (!old || e[1].used < old[1].used)) old = e;
    if (old) {
      baked.delete(old[0]);
      drop(old[1]);
    }
  }

  glass?.ink();
  ctx.save();
  if (z !== 1) ctx.scale(z, z);
  ctx.translate(-view.x, -view.y);
  rd.drawActors(ctx, sim, view.x, view.y, view.w, view.h);
  ctx.restore();
  screenPowers(rd, ctx, sim, screenW, screenH);
  drawBanner(ctx, sim, screenW, screenH);
  drawRespawnWipe(ctx, sim, screenW, screenH);
  glass?.end();
}
