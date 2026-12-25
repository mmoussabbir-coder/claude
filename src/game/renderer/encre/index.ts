// The notebook look: every gameplay frame is a page drawn in ink on coloured paper. See docs/styles/encre.md.
// Reads the simulation, never writes to it.

import { doing } from '../../hitches';
import { onlyOnCard, type Fan, type Glass } from '../glass';
import { rgbOf } from '../helpers';
import { letGo } from '../memory';
import { still } from '../pen';
import { TILE_SIZE as T, type ZoneId } from '../../types';
import type { GameSimulation } from '../../simulation';
import { drawFallen } from '../fallen';
import { drawBoards, drawChalk, drawTeeth, inkTooth } from '../faceTiles';
import type { GravityRenderer } from '../../renderer';
import { onPainterLost, pagePainter, sparse, takeAll } from '../theatre/painter';
import { getLang } from '../../i18n';
import { dipPen, layPaper, negativeOf, noise1, PAGES, PEN, pageOf, paperZone, Rng, type Ctx, type Page } from './ink';
import { facesNow, frontOf, goneOf, topSide, type Side, type Wave } from '../faces';
import { isMass, tileAt, type Area, type Grid } from './walls';
import { angleOf } from './scene';
import { bakePage, blankLeaf, SLIDE, type Leaf, type PageJob } from './bake';
import { drawObjects } from './objects';
import { dropSprites } from './sprites';
import { drawPeople } from './people';
import { screenPowers } from '../powers';
import { usePage } from './powers';
import { drawBanner, drawEffects, drawRespawnWipe, flipWipe } from './fx';

const SLIDE_K = 0.06;

interface Baked {
  key: string;
  /** Null as long as the worker has not sent anything: bare paper and the ground are shown. */
  leaf: Leaf | null;
  job: Generator<void> | null;
  used: number;
  hands: number;
  page: Page;
  /** The ground, as runs of squares, for the bare page. */
  ground?: Array<readonly [number, number, number]>;
}

/** The graphics card, when it lays the pages. */
let glass: Glass | null = null;

const baked = new Map<string, Baked>();
const drop = ({ leaf: l }: Baked): void => void (l && letGo(l.scene, l.walls, l.front[1], l.front[-1], ...l.movers.map((m) => m.cv)));
/** Pages the worker is drawing, by their key. */
const ordered = new Map<string, string>();
onPainterLost(() => ordered.clear());
const heard = new WeakSet<Glass>();
function hear(g: Glass): void {
  if (heard.has(g)) return;
  heard.add(g);
  g.onLost(() => {
    baked.clear();
    ordered.clear();
  });
}

/** Has the worker draw a page. What is shown stays until it is there. */
function ask(id: string, key: string, job: PageJob): void {
  if (ordered.get(id) === key) return;
  ordered.set(id, key);
  const { a, g } = job;
  const tiles = sparse(g.tiles, a.col0, a.row0, a.cols, a.rows, 8);
  const rot = sparse(g.rot, a.col0, a.row0, a.cols, a.rows, 8);
  pagePainter.order({ page: { ...job, g: { ...g, tiles, rot } }, lang: getLang() }, (d) => {
    const late = baked.get(id);
    takeAll('encre', d, glass, !!late && late.used >= frameNo - 1 && !late.leaf, (cvs) => {
      const b = baked.get(id);
      if (ordered.get(id) === key) ordered.delete(id);
      else return letGo(...cvs);
      if (!b) return letGo(...cvs);
      drop(b);
      const front: Leaf['front'] = { 1: null, [-1]: null };
      job.gravs.forEach((grav, i) => (front[grav] = cvs[i + 1]));
      b.leaf = { scene: cvs[0], walls: cvs[0], front, ready: true, movers: d.movers!.map(({ bits, ...m }) => ({ ...m, cv: copyOf(bits) })) };
      b.key = key;
      b.job = null;
    });
  });
}
/** The moving pieces are drawn with the pen: in main memory, like it. */
function copyOf(bits: ImageBitmap): HTMLCanvasElement {
  const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  c.canvas.width = bits.width;
  c.canvas.height = bits.height;
  c.drawImage(bits, 0, 0);
  bits.close();
  return c.canvas;
}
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

function signature(g: Grid, a: Area): number {
  let h = 2166136261;
  for (let r = a.row0 - 1; r <= a.row0 + a.rows; r++)
    for (let c = a.col0 - 1; c <= a.col0 + a.cols; c++) h = Math.imul(h ^ ((g.tiles[r]?.[c] ?? 1) * 4 + ((g.rot[r]?.[c] ?? 0) & 3)), 16777619);
  return h >>> 0;
}

const sameButWalls = (a: string, b: string): boolean => a.slice(0, a.lastIndexOf('|')) === b.slice(0, b.lastIndexOf('|'));

function groundOf(g: Grid, a: Area): Array<readonly [number, number, number]> {
  const out: Array<readonly [number, number, number]> = [];
  for (let r = 0; r < a.rows; r++)
    for (let c = 0; c < a.cols; c++) {
      if (!isMass(tileAt(g, a.col0 + c, a.row0 + r))) continue;
      const from = c;
      while (c < a.cols && isMass(tileAt(g, a.col0 + c, a.row0 + r))) c++;
      out.push([from, r, c - from]);
    }
  return out;
}

function get(sim: GameSimulation, a: Area, k: number, now: boolean, side: Side | null = null): Baked {
  const id = side === null ? a.id : `${a.id}/${side}`;
  const g: Grid = { tiles: sim.tiles, rot: sim.rotations, cols: sim.level.cols, rows: sim.level.rows };
  let b = baked.get(id);
  // The map of a room only changes when a wall breaks: look again from time to time.
  if (!b || b.hands !== hands || frameNo % 40 === 0 || !b.key.startsWith(k.toFixed(3)) || sim.autoTileDirty) {
    const key = `${k.toFixed(3)}|${hands}${getLang()}|${a.zone}|${sim.level.id}|${signature(g, a)}`;
    if (!b || b.key !== key || (!glass && onlyOnCard(b.leaf?.scene))) {
      const zone = a.zone as ZoneId;
      const page = side ? negativeOf(PAGES[zone]) : PAGES[zone];
      const job: PageJob = { g, a, k, page, gravs: side === null ? [1, -1] : [side ? -1 : 1] };
      if (glass?.holds((a.cols * T + SLIDE * 2) * k, a.rows * T * k) && pagePainter.here) {
        // A wall has given way: the page stays as it was for the few images it takes to draw it again.
        if (!b || !b.leaf || !sameButWalls(b.key, key)) {
          if (b) drop(b);
          baked.set(id, (b = { key, leaf: null, job: null, used: frameNo, hands, page, ground: groundOf(g, a) }));
        }
        b.hands = hands;
        ask(id, key, job);
        return b;
      }
      const leaf = blankLeaf(a, k);
      if (b) drop(b);
      b = { key, leaf, job: bakePage(leaf, job, (cv) => glass?.expect(cv)), used: frameNo, hands, page };
      baked.set(id, b);
    }
  }
  if (b.job && now) {
    if (!b.leaf!.ready) doing('page');
    while (!b.leaf!.ready) if (b.job.next().done) break;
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
  if (b.leaf && !b.job) return true;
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
    hear(glass);
  }
  const k = m.a * z;
  // The card lays a page at any size: while the view draws back, nothing is drawn again.
  const kb = glass ? m.a : k;
  const q = k / kb;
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
    const b = get(sim, a, kb, true, faces ? side : null);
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
      const to = [X0, Y0, X1, Y1] as const;
      const { leaf } = b;
      if (!leaf) {
        // Not drawn yet: bare paper, and what she can stand on.
        if (glass) {
          glass.plain(to, ...rgbOf(b.page.paper));
          for (const [c, r, n] of b.ground ?? []) {
            const box = [Math.max(X0, dx + c * T * k), Math.max(Y0, dy + r * T * k), Math.min(X1, dx + (c + n) * T * k), Math.min(Y1, dy + (r + 1) * T * k)] as const;
            if (box[2] > box[0] && box[3] > box[1]) glass.plain(box, ...rgbOf(b.page.ink));
          }
        }
        ctx.restore();
        continue;
      }
      const sx = Math.max(0, Math.min(leaf.scene.width * q - (X1 - X0), X0 - dx + Math.round((SLIDE + slide) * k)));
      /** A part of a picture, in its own pixels. */
      const part = (x0: number, y0: number, x1: number, y1: number) => [x0 / q, y0 / q, x1 / q, y1 / q] as const;
      if (glass) glass.image(leaf.scene, to, { from: part(sx, Y0 - dy, sx + X1 - X0, Y1 - dy) });
      else ctx.drawImage(leaf.scene, sx, Y0 - dy, X1 - X0, Y1 - Y0, X0, Y0, X1 - X0, Y1 - Y0);
      if (leaf.movers.length) {
        glass?.within([to]);
        ctx.save();
        ctx.beginPath();
        ctx.rect(X0, Y0, X1 - X0, Y1 - Y0);
        ctx.clip();
        glass?.ink();
        for (const mv of leaf.movers) {
          // The scene is read at `sx`: the moving pieces slide with it.
          ctx.setTransform(1, 0, 0, 1, X0 - sx + (SLIDE + mv.x) * k, dy + mv.y * k);
          ctx.rotate(angleOf(mv.turn, sim));
          if (q !== 1) ctx.scale(q, q);
          ctx.drawImage(still(mv.cv), -mv.ox * kb, -mv.oy * kb, mv.cv.width, mv.cv.height);
        }
        ctx.restore();
        glass?.lay();
        glass?.within(null);
      }
      const put = (g: 1 | -1) => {
        const f = leaf.front[g] ?? leaf.front[1];
        if (f && glass) glass.image(f, to, { from: part(X0 - dx, Y0 - dy, X1 - dx, Y1 - dy) });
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
    for (const a of shown) for (const side of [0, 1] as const) get(sim, a, kb, false, side).used = frameNo;
    for (const a of near) get(sim, a, kb, false, topSide(faces)).used = frameNo;
  } else {
    lay(0);
    for (const a of near) get(sim, a, kb, false).used = frameNo;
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
  glass?.ink();
  rd.last?.(ctx);
  glass?.end();
}
