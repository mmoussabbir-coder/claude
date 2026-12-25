// The posters of the rooms, printed once each (twice: right way up, and gravity reversed) and then only copied.

import { doing } from '../../hitches';
import { forgetOld, letGo } from '../memory';
import type { GameSimulation } from '../../simulation';
import { TileType, type ContinuousRoomRegion } from '../../types';
import type { Glass } from '../glass';
import { rgbOf } from '../helpers';
import { twoFaces } from '../faces';
import { onlyOnCard } from '../glass';
import { onPainterLost, pagePainter, sparse, takeAll } from '../theatre/painter';
import type { Room } from './posters';
import { groundPath, groundRuns, isGround, pressRoom, printWalls, type PrintJob } from './print';
import { canvas, inksOf, letterOf, wearOf, underOf, whenType, T, type Ctx, type Inks } from './ink';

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
  /** Index 0: gravity down; 1: gravity up. Null while a worker prints them: the bare paper and the ground are laid. */
  prints: [HTMLCanvasElement, HTMLCanvasElement] | null;
  /** Everything that is not solid ground, in world px: moving ink is clipped to it. */
  air: Path2D;
  /** Its ground, as runs of squares: column, row, length. For the bare sheet. */
  ground?: Array<readonly [number, number, number]>;
  key: string;
  used: number;
}

/** The graphics card, when it lays the sheets. */
let glass: Glass | null = null;
const heard = new WeakSet<Glass>();
export function useGlass(g: Glass | null): void {
  glass = g;
  if (!g || heard.has(g)) return;
  heard.add(g);
  g.onLost(() => {
    sheets.clear();
    asked.clear();
  });
}

const sheets = new Map<string, Sheet>();
/** Being printed by the worker: the bare sheets, laid if the room comes into view before they are ready. */
const asked = new Map<string, Sheet>();
onPainterLost(() => asked.clear());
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

/** Sheets being printed ahead, a few strips per frame. */
const jobs = new Map<string, { key: string; work: Generator<void, Sheet> }>();

function* printSheet(sim: GameSimulation, g: ContinuousRoomRegion, scale: number, key: string): Generator<void, Sheet> {
  const s = blankSheet(sim, g, key);
  const prints = yield* pressRoom(jobOf(sim, s, scale));
  return { ...s, prints };
}

/** The sheet of a room, before anything is printed on it. */
function blankSheet(sim: GameSimulation, g: ContinuousRoomRegion, key: string): Sheet {
  const room = roomOf(sim, g, sim.continuousRegions.length ? regionsOf(sim).indexOf(g) + 1 : numberOnTable.get(g.id) ?? 1);
  const inks = inksOf(room.letter);
  const region = { c0: g.localCol0, r0: g.localRow0, cols: g.cols, rows: g.rows };
  return { room, inks, under: twoFaces() ? underOf(room.letter) : inks, region, prints: null, air: groundPath(sim, region, false), key, used: ++clock };
}

const jobOf = (sim: GameSimulation, { room, inks, under, region }: Sheet, scale: number): PrintJob => ({ tiles: sim.tiles, box: region, room, inks, under, two: twoFaces(), scale, wear: wearOf(room.letter, spoiledOf(room.id).length) });

const keyOf = (sim: GameSimulation, g: ContinuousRoomRegion, scale: number): string =>
  `${sim.level.id}|${groundsOf(sim)}|${scale}|${typeEpoch}${twoFaces() ? 'f' : ''}|${g.name}|${letterOf(g.id, g.zone)}|${wearOf(letterOf(g.id, g.zone), spoiledOf(g.id).length)}`;

/** The same sheet, but for the wear of its type. A sheet keeps the type it was printed with: printing it again while she
 *  plays in it, because she has fallen once more, would hold up the game at the worst moment. */
const sameSheet = (a: string | undefined, b: string): boolean => a !== undefined && a.slice(0, a.lastIndexOf('|')) === b.slice(0, b.lastIndexOf('|'));

function file(g: ContinuousRoomRegion, s: Sheet): Sheet {
  letGo(...(sheets.get(g.id)?.prints ?? []));
  sheets.set(g.id, s);
  glass?.expect(...s.prints!);
  if (sheets.size > MAX_SHEETS) {
    let oldest: string | null = null;
    for (const [id, o] of sheets) if (oldest === null || o.used < sheets.get(oldest)!.used) oldest = id;
    if (oldest) {
      letGo(...sheets.get(oldest)!.prints!);
      sheets.delete(oldest);
    }
  }
  return s;
}

function order(sim: GameSimulation, g: ContinuousRoomRegion, scale: number): void {
  const key = keyOf(sim, g, scale);
  if (sameSheet(sheets.get(g.id)?.key, key) || sameSheet(jobs.get(g.id)?.key, key) || sameSheet(asked.get(g.id)?.key, key)) return;
  if (glass?.holds(g.cols * T * scale, g.rows * T * scale) && pagePainter.here) {
    const s: Sheet = { ...blankSheet(sim, g, key), ground: groundRuns(sim, { c0: g.localCol0, r0: g.localRow0, cols: g.cols, rows: g.rows }, true) };
    asked.set(g.id, s);
    const job = jobOf(sim, s, scale);
    pagePainter.order({ print: { ...job, tiles: sparse(sim.tiles, g.localCol0, g.localRow0, g.cols, g.rows, 1) } }, (d) =>
      takeAll('affiche', d, glass, inView.has(g.id), (cvs) => {
        if (asked.get(g.id) !== s) return letGo(...cvs);
        asked.delete(g.id);
        file(g, { ...s, prints: [cvs[0], cvs[1]] });
      }));
    return;
  }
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
  if (s && (!sameSheet(s.key, key) || (!glass && onlyOnCard(s.prints![0])))) {
    if (!glass) sheets.delete(g.id);
    s = undefined;
  }
  if (!s) {
    order(sim, g, scale);
    const bare = asked.get(g.id);
    if (bare && !jobs.has(g.id)) return bare;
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
function outsideBlock(sim: GameSimulation, bc: number, br: number, scale: number, side: 0 | 1): Block {
  const id = `${bc}_${br}${side ? 'b' : ''}`;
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
  const inks = (side ? underOf : inksOf)(near ? letterOf(near.id, near.zone) : letterOf('', zone));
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

const inView = new Set<string>();
/** Regions on screen; the ones next door are printed ahead. */
export function visibleSheets(sim: GameSimulation, v: View): Sheet[] {
  const out: Sheet[] = [];
  let ahead: ContinuousRoomRegion | null = null;
  const near = 20 * T;
  let bd = near;
  inView.clear();
  for (const g of regionsOf(sim)) {
    const x = g.localCol0 * T;
    const y = g.localRow0 * T;
    const dx = Math.max(x - v.camX - v.w, v.camX - x - g.cols * T);
    const dy = Math.max(y - v.camY - v.h, v.camY - y - g.rows * T);
    const d = Math.max(dx, dy);
    if (d < 0) {
      inView.add(g.id);
      out.push(sheetOf(sim, g, v.scale));
    }
    else if (d < bd && !sameSheet(sheets.get(g.id)?.key, keyOf(sim, g, v.scale))) {
      bd = d;
      ahead = g;
    }
  }
  if (ahead && !jobs.size && !asked.size) order(sim, ahead, v.scale);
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
  if (!jobs.size && !asked.size) order(sim, g, scale);
  workAhead(sim);
  return false;
}

/** Copies the ground outside the rooms, on one of its faces. `ctx` must be in device px. */
export function layOutside(ctx: Ctx, sim: GameSimulation, v: View, face: 0 | 1 = 0): void {
  const s = v.scale;
  const size = OUT * T;
  for (let br = Math.max(0, Math.floor(v.camY / size)); br * size < v.camY + v.h; br++) {
    for (let bc = Math.max(0, Math.floor(v.camX / size)); bc * size < v.camX + v.w; bc++) {
      if (covered(sim, bc * OUT, br * OUT)) continue;
      const { img, plain } = outsideBlock(sim, bc, br, s, face);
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
  const img = sheet.prints?.[which];
  const x = Math.round((sheet.region.c0 * T - v.camX) * s);
  const y = Math.round((sheet.region.r0 * T - v.camY) * s);
  const top = Math.max(y, 0, Math.round(y0));
  const bottom = Math.min(y + (img?.height ?? Math.ceil(sheet.region.rows * T * s)), Math.ceil(v.h * s), Math.round(y1));
  const left = Math.max(x, 0);
  const right = Math.min(x + (img?.width ?? Math.ceil(sheet.region.cols * T * s)), Math.ceil(v.w * s));
  if (bottom <= top || right <= left) return;
  if (!img) return layBare(sheet, which, x, y, s, [left, top, right, bottom]);
  if (glass) return glass.image(img, [left, top, right, bottom], { from: [left - x, top - y, right - x, bottom - y] });
  ctx.drawImage(img, left - x, top - y, right - left, bottom - top, left, top, right - left, bottom - top);
}

/** The worker has not printed it yet: paper, and what she can stand on. */
function layBare(sheet: Sheet, which: 0 | 1, x: number, y: number, s: number, [left, top, right, bottom]: [number, number, number, number]): void {
  if (!glass) return;
  const k = which ? sheet.under : sheet.inks;
  glass.plain([left, top, right, bottom], ...rgbOf(k.stock));
  const key = rgbOf(k.key);
  for (const [c, r, n] of sheet.ground ??= []) {
    const box = [Math.max(left, x + c * T * s), Math.max(top, y + r * T * s), Math.min(right, x + (c + n) * T * s), Math.min(bottom, y + (r + 1) * T * s)] as const;
    if (box[2] > box[0] && box[3] > box[1]) glass.plain(box, ...key);
  }
}
