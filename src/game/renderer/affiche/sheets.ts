// The posters of the rooms, printed once each (twice: right way up, and gravity reversed) and then only copied.

import { doing } from '../../hitches';
import { forgetOld, letGo } from '../memory';
import type { GameSimulation } from '../../simulation';
import { TileType, type ContinuousRoomRegion } from '../../types';
import type { Glass } from '../glass';
import { rgbOf } from '../helpers';
import { twoFaces } from '../faces';
import { compose, composeUnder, type Room } from './posters';
import { Press } from './press';
import { canvas, inksOf, letterOf, typeFont, wearOf, underOf, whenType, T, type Ctx, type Inks } from './ink';

/** The rooms to print: those of the world, or the one room played alone (a room tried from the editor, a single level). */
export function regionsOf(sim: GameSimulation): ContinuousRoomRegion[] {
  if (sim.continuousRegions.length) return sim.continuousRegions;
  const { id, name, hint, zone, cols, rows } = sim.level;
  if (!alone || alone.id !== id || alone.name !== name || alone.zone !== zone || alone.cols !== cols || alone.rows !== rows)
    alone = { id, name, hint, zone, localCol0: 0, localRow0: 0, cols, rows };
  return [alone];
}
let alone: ContinuousRoomRegion | null = null;

/** Number painted on the wall of a room played alone: the one it has on the table of the editor. */
export const numberOnTable = new Map<string, number>();

/** Tells two states of the same room apart: a room changed in the editor keeps its name and its number. */
function groundsOf(sim: GameSimulation): number {
  let n = grounds.get(sim.tiles);
  if (n === undefined) {
    n = 2166136261;
    for (const row of sim.tiles) {
      for (let c = 0; c < row.length; c++) {
        const t = row[c];
        n = Math.imul(n ^ (t === TileType.SOLID || t === TileType.STICKY || t === TileType.ICE ? t : 0), 16777619);
      }
    }
    grounds.set(sim.tiles, n);
  }
  return n;
}
const grounds = new WeakMap<object, number>();

export interface Sheet {
  room: Room;
  inks: Inks;
  /** Inks of the second print: the same plates pulled again, or another poster (see ../faces). */
  under: Inks;
  region: { c0: number; r0: number; cols: number; rows: number };
  /** Index 0: gravity down; 1: gravity up. */
  prints: [HTMLCanvasElement, HTMLCanvasElement];
  /** Everything that is not solid ground, in world px: moving ink is clipped to it. */
  air: Path2D;
  key: string;
  used: number;
}

/** The graphics card, when it lays the sheets. */
let glass: Glass | null = null;
export function useGlass(g: Glass | null): void {
  glass = g;
}

const sheets = new Map<string, Sheet>();
const MAX_SHEETS = 6;
let clock = 0;
let typeEpoch = 0;
whenType(() => {
  typeEpoch = 1;
});

/** 1 once the big letters can be printed. */
export const typeReady = (): number => typeEpoch;

/** Copies spoiled in each room this session: they wear its type and stay on its sheet as pale prints. */
export interface Spoiled { x: number; y: number; flip: number; facing: number; n: number }
const spoiledIn = new Map<string, Spoiled[]>();
export const spoiledOf = (roomId: string): Spoiled[] => spoiledIn.get(roomId) ?? [];
export function spoil(roomId: string, copy: Spoiled): void {
  const list = spoiledIn.get(roomId) ?? [];
  list.push(copy);
  if (list.length > 40) list.shift();
  spoiledIn.set(roomId, list);
}

/** "LA CHUTE — L’Examen" → "L’EXAMEN" */
export const titleOf = (name: string): string => (name.split(' — ').pop() ?? name).toUpperCase().replace(/’/g, "'");

const isGround = (t: number | undefined): boolean => t === undefined || t === TileType.SOLID || t === TileType.STICKY;

/** What the press must know of a room; `sheet` is its place in the world. */
export function roomOf(sim: GameSimulation, g: Pick<ContinuousRoomRegion, 'id' | 'name' | 'zone' | 'localCol0' | 'localRow0' | 'cols' | 'rows'>, sheet: number): Room {
  let c0 = g.cols;
  let r0 = g.rows;
  let c1 = 0;
  let r1 = 0;
  for (let r = 0; r < g.rows; r++) {
    for (let c = 0; c < g.cols; c++) {
      if (isGround(sim.tiles[g.localRow0 + r]?.[g.localCol0 + c])) continue;
      c0 = Math.min(c0, c);
      c1 = Math.max(c1, c + 1);
      r0 = Math.min(r0, r);
      r1 = Math.max(r1, r + 1);
    }
  }
  if (c1 <= c0) [c0, r0, c1, r1] = [0, 0, g.cols, g.rows];
  return { id: g.id, title: titleOf(g.name), under: titleOf(g.name) === "L'ENDROIT" ? "L'ENVERS" : undefined, letter: letterOf(g.id, g.zone), cols: g.cols, rows: g.rows, sheet, free: { c0, r0, c1, r1 } };
}

/** Largest rectangle of plain wall, at least 3 tiles by 2: room for a painted number. */
export function widestWall(sim: GameSimulation, g: { c0: number; r0: number; cols: number; rows: number }): { c: number; r: number; w: number; h: number } | null {
  const heights = new Array<number>(g.cols).fill(0);
  let best: { c: number; r: number; w: number; h: number; score: number } | null = null;
  for (let r = 0; r < g.rows; r++) {
    for (let c = 0; c < g.cols; c++) heights[c] = sim.tiles[g.r0 + r]?.[g.c0 + c] === TileType.SOLID ? heights[c] + 1 : 0;
    for (let c = 0; c < g.cols; c++) {
      let h = Infinity;
      for (let e = c; e < g.cols; e++) {
        h = Math.min(h, heights[e]);
        if (h < 2) break;
        const w = e - c + 1;
        const score = Math.min(w / 1.8, h);
        if (w >= 3 && (!best || score > best.score + 0.01)) best = { c, r: r - h + 1, w, h, score };
      }
    }
  }
  return best;
}

function groundPath(sim: GameSimulation, g: { c0: number; r0: number; cols: number; rows: number }, ground: boolean): Path2D {
  const p = new Path2D();
  for (let r = 0; r < g.rows; r++) {
    let from = -1;
    for (let c = 0; c <= g.cols; c++) {
      const hit = c < g.cols && isGround(sim.tiles[g.r0 + r]?.[g.c0 + c]) === ground;
      if (hit && from < 0) from = c;
      if (!hit && from >= 0) {
        p.rect(from * T, r * T, (c - from) * T, T);
        from = -1;
      }
    }
  }
  return p;
}

/** Ice: a bare block of paper with a few long cuts. Its outline is the key ink, its cuts run along the slope. */
function printIce(g: Ctx, sim: GameSimulation, box: { c0: number; r0: number; cols: number; rows: number }, inks: Inks): void {
  const ice = (c: number, r: number) => sim.tiles[box.r0 + r]?.[box.c0 + c] === TileType.ICE;
  const block = new Path2D();
  let any = false;
  for (let r = 0; r < box.rows; r++) for (let c = 0; c < box.cols; c++) if (ice(c, r)) { block.rect(c * T, r * T, T, T); any = true; }
  if (!any) return;
  g.save();
  g.fillStyle = inks.w;
  g.fill(block);
  g.save();
  g.clip(block);
  g.lineWidth = T * 0.16;
  g.strokeStyle = inks.b;
  g.beginPath();
  for (let k = -box.rows; k < box.cols + box.rows; k += 1) {
    // Pairs of cuts, then a wide quiet band.
    if (((k % 5) + 5) % 5 > 1) continue;
    g.moveTo((k + box.rows * 0.6) * T, 0);
    g.lineTo(k * T, box.rows * T);
  }
  g.stroke();
  g.restore();
  g.fillStyle = inks.key;
  const e = 5;
  for (let r = 0; r < box.rows; r++) {
    for (let c = 0; c < box.cols; c++) {
      if (!ice(c, r)) continue;
      const x = c * T;
      const y = r * T;
      if (!ice(c, r - 1)) g.fillRect(x, y, T, e);
      if (!ice(c, r + 1)) g.fillRect(x, y + T - e, T, e);
      if (!ice(c - 1, r)) g.fillRect(x, y, e, T);
      if (!ice(c + 1, r)) g.fillRect(x + T - e, y, e, T);
    }
  }
  g.restore();
}

export function printWalls(g: Ctx, sim: GameSimulation, box: { c0: number; r0: number; cols: number; rows: number }, room: Room | null, inks: Inks, wear: number): void {
  const ground = groundPath(sim, box, true);
  g.fillStyle = inks.key;
  g.fill(ground);
  if (room) {
    const wall = widestWall(sim, box);
    if (wall) {
      const text = String(room.sheet);
      g.font = typeFont(100, wear);
      const natural = g.measureText(text).width / 100;
      const cap = Math.min(wall.h - 0.9, (wall.w - 0.9) / (natural / 0.75), 5);
      g.font = typeFont((cap * T) / 0.75, wear);
      g.textBaseline = 'alphabetic';
      g.fillStyle = inks.a;
      g.fillText(text, (wall.c + 0.45) * T, (wall.r + wall.h - 0.45) * T);
    }
  }
  printIce(g, sim, box, inks);
}

function* printSheet(sim: GameSimulation, g: ContinuousRoomRegion, scale: number, key: string): Generator<void, Sheet> {
  const room = roomOf(sim, g, sim.continuousRegions.length ? regionsOf(sim).indexOf(g) + 1 : numberOnTable.get(g.id) ?? 1);
  const inks = inksOf(room.letter);
  const wear = wearOf(room.letter, spoiledOf(g.id).length);
  const press = new Press(g.cols * T, g.rows * T, scale, wear);
  yield;
  compose(press, room);
  yield;
  const box = { c0: g.localCol0, r0: g.localRow0, cols: g.cols, rows: g.rows };
  const prints: HTMLCanvasElement[] = [];
  const two = twoFaces();
  const under = two ? underOf(room.letter) : inks;
  for (const flipped of [false, true]) {
    const other = two && flipped;
    let from = press;
    if (other) {
      from = new Press(g.cols * T, g.rows * T, scale, Math.min(4, wear + 2));
      composeUnder(from, room);
      yield;
    }
    const [cv, out] = canvas(g.cols * T * scale, g.rows * T * scale);
    yield* from.run(out, other ? under : inks, flipped && !two);
    yield;
    out.setTransform(scale, 0, 0, scale, 0, 0);
    printWalls(out, sim, box, room, other ? under : inks, wear);
    prints.push(cv);
    if (other) from.clear();
    yield;
  }
  press.clear();
  return { room, inks, under, region: box, prints: [prints[0], prints[1]], air: groundPath(sim, box, false), key, used: ++clock };
}

/** Sheets being printed ahead, a few strips per frame. */
const jobs = new Map<string, { key: string; work: Generator<void, Sheet> }>();

const keyOf = (sim: GameSimulation, g: ContinuousRoomRegion, scale: number): string =>
  `${sim.level.id}|${groundsOf(sim)}|${scale}|${typeEpoch}${twoFaces() ? 'f' : ''}|${g.name}|${letterOf(g.id, g.zone)}|${wearOf(letterOf(g.id, g.zone), spoiledOf(g.id).length)}`;

/** The same sheet, but for the wear of its type. A sheet keeps the type it was printed with: printing it again while she
 *  plays in it, because she has fallen once more, would hold up the game at the worst moment. */
const sameSheet = (a: string | undefined, b: string): boolean => a !== undefined && a.slice(0, a.lastIndexOf('|')) === b.slice(0, b.lastIndexOf('|'));

function file(g: ContinuousRoomRegion, s: Sheet): Sheet {
  letGo(...(sheets.get(g.id)?.prints ?? []));
  sheets.set(g.id, s);
  glass?.expect(...s.prints);
  if (sheets.size > MAX_SHEETS) {
    let oldest: string | null = null;
    for (const [id, o] of sheets) if (oldest === null || o.used < sheets.get(oldest)!.used) oldest = id;
    if (oldest) {
      letGo(...sheets.get(oldest)!.prints);
      sheets.delete(oldest);
    }
  }
  return s;
}

function order(sim: GameSimulation, g: ContinuousRoomRegion, scale: number): void {
  const key = keyOf(sim, g, scale);
  if (sameSheet(sheets.get(g.id)?.key, key) || sameSheet(jobs.get(g.id)?.key, key)) return;
  jobs.set(g.id, { key, work: printSheet(sim, g, scale, key) });
}

/** A little more of the first sheet waiting: as many strips as fit in two milliseconds. */
function workAhead(sim: GameSimulation): void {
  for (const [id, job] of jobs) {
    const g = regionsOf(sim).find((x) => x.id === id);
    let step = g ? job.work.next() : null;
    const t0 = performance.now();
    for (let n = 0; n < 3 && step && !step.done && performance.now() - t0 < 2; n++) step = job.work.next();
    if (!g || !step) jobs.delete(id);
    else if (step.done) {
      jobs.delete(id);
      file(g, step.value);
    }
    return;
  }
}

/** The sheet of a room on screen: finished at once if it must be. */
export function sheetOf(sim: GameSimulation, g: ContinuousRoomRegion, scale: number): Sheet {
  const key = keyOf(sim, g, scale);
  let s = sheets.get(g.id);
  if (s && !sameSheet(s.key, key)) s = undefined;
  if (!s) {
    order(sim, g, scale);
    const work = jobs.get(g.id)!.work;
    doing('affiche');
    let step = work.next();
    while (!step.done) step = work.next();
    jobs.delete(g.id);
    s = file(g, step.value);
  }
  s.used = ++clock;
  return s;
}

/* ------------------------------------------------- the station around the posters */

const OUT = 12;
interface Block { key: string; img: HTMLCanvasElement | null; /** Nothing but ground: one ink. */ plain: string | null; used: number }
const outside = new Map<string, Block>();

/** Ground outside every room (between chapters, above and below): plain key ink, printed by blocks of 12 tiles. */
function outsideBlock(sim: GameSimulation, bc: number, br: number, scale: number): Block {
  const id = `${bc}_${br}`;
  const zone = sim.getZoneAtCell(bc * OUT + 6, br * OUT + 6);
  const key = `${sim.level.id}|${groundsOf(sim)}|${zone}|${scale}`;
  const had = outside.get(id);
  const now = performance.now();
  if (had && had.key === key) {
    had.used = now;
    return had;
  }
  letGo(had?.img);
  const near = nearestRegion(sim, bc * OUT + 6, br * OUT + 6);
  const inks = inksOf(near ? letterOf(near.id, near.zone) : letterOf('', zone));
  const block: Block = { key, img: null, plain: inks.key, used: now };
  search: for (let r = br * OUT; r < (br + 1) * OUT; r++)
    for (let c = bc * OUT; c < (bc + 1) * OUT; c++)
      if (!isGround(sim.tiles[r]?.[c])) {
        block.plain = null;
        break search;
      }
  if (block.plain === null) {
    const [img, g] = canvas(OUT * T * scale, OUT * T * scale);
    g.scale(scale, scale);
    g.fillStyle = inks.stock;
    g.fillRect(0, 0, OUT * T, OUT * T);
    printWalls(g, sim, { c0: bc * OUT, r0: br * OUT, cols: OUT, rows: OUT }, null, inks, 0);
    block.img = img;
  }
  outside.set(id, block);
  forgetOld(outside, 60, 1500, now, (b) => letGo(b.img));
  return block;
}

function nearestRegion(sim: GameSimulation, col: number, row: number): ContinuousRoomRegion | null {
  let best: ContinuousRoomRegion | null = null;
  let bd = Infinity;
  for (const g of regionsOf(sim)) {
    const dx = Math.max(g.localCol0 - col, 0, col - (g.localCol0 + g.cols));
    const dy = Math.max(g.localRow0 - row, 0, row - (g.localRow0 + g.rows));
    const d = dx * dx + dy * dy;
    if (d < bd) {
      bd = d;
      best = g;
    }
  }
  return best;
}

export interface View {
  camX: number;
  camY: number;
  /** World px seen. */
  w: number;
  h: number;
  /** Device px per world px. */
  scale: number;
}

/** Regions on screen; the ones next door are printed ahead. */
export function visibleSheets(sim: GameSimulation, v: View): Sheet[] {
  const out: Sheet[] = [];
  let ahead: ContinuousRoomRegion | null = null;
  const near = 20 * T;
  let bd = near;
  for (const g of regionsOf(sim)) {
    const x = g.localCol0 * T;
    const y = g.localRow0 * T;
    const dx = Math.max(x - v.camX - v.w, v.camX - x - g.cols * T);
    const dy = Math.max(y - v.camY - v.h, v.camY - y - g.rows * T);
    const d = Math.max(dx, dy);
    if (d < 0) out.push(sheetOf(sim, g, v.scale));
    else if (d < bd && !sameSheet(sheets.get(g.id)?.key, keyOf(sim, g, v.scale))) {
      bd = d;
      ahead = g;
    }
  }
  if (ahead && !jobs.size) order(sim, ahead, v.scale);
  workAhead(sim);
  return out;
}

/** A room she will be carried to, that is not next door: printed ahead like the others. True once it is ready. */
export function printAhead(sim: GameSimulation, g: ContinuousRoomRegion, scale: number): boolean {
  const had = sheets.get(g.id);
  if (had && sameSheet(had.key, keyOf(sim, g, scale))) {
    had.used = clock;
    return true;
  }
  if (!jobs.size) order(sim, g, scale);
  workAhead(sim);
  return false;
}

/** Copies the ground outside the rooms, then the posters. `ctx` must be in device px. */
export function layOutside(ctx: Ctx, sim: GameSimulation, v: View): void {
  const s = v.scale;
  const size = OUT * T;
  for (let br = Math.max(0, Math.floor(v.camY / size)); br * size < v.camY + v.h; br++) {
    for (let bc = Math.max(0, Math.floor(v.camX / size)); bc * size < v.camX + v.w; bc++) {
      if (covered(sim, bc * OUT, br * OUT)) continue;
      const { img, plain } = outsideBlock(sim, bc, br, s);
      const x = Math.round((bc * size - v.camX) * s);
      const y = Math.round((br * size - v.camY) * s);
      const side = Math.ceil(size * s);
      if (glass) {
        if (img) glass.image(img, [x, y, x + img.width, y + img.height]);
        else if (plain) glass.plain([x, y, x + side, y + side], ...rgbOf(plain));
      } else if (img) ctx.drawImage(img, x, y);
      else if (plain) {
        ctx.fillStyle = plain;
        ctx.fillRect(x, y, side, side);
      }
    }
  }
}

function covered(sim: GameSimulation, c: number, r: number): boolean {
  return regionsOf(sim).some((g) => c >= g.localCol0 && r >= g.localRow0 && c + OUT <= g.localCol0 + g.cols && r + OUT <= g.localRow0 + g.rows);
}

export function layPart(ctx: Ctx, sheet: Sheet, which: 0 | 1, v: View, y0 = 0, y1 = Infinity): void {
  const s = v.scale;
  const img = sheet.prints[which];
  const x = Math.round((sheet.region.c0 * T - v.camX) * s);
  const y = Math.round((sheet.region.r0 * T - v.camY) * s);
  const top = Math.max(y, 0, Math.round(y0));
  const bottom = Math.min(y + img.height, Math.ceil(v.h * s), Math.round(y1));
  const left = Math.max(x, 0);
  const right = Math.min(x + img.width, Math.ceil(v.w * s));
  if (bottom <= top || right <= left) return;
  if (glass) return glass.image(img, [left, top, right, bottom], { from: [left - x, top - y, right - x, bottom - y] });
  ctx.drawImage(img, left - x, top - y, right - left, bottom - top, left, top, right - left, bottom - top);
}
