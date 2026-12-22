// The room on the work table, in its own look. Two sheets are kept: the decor, which does not move while you work, and
// the walls, where only the changed cells are painted again. Everything else is drawn each frame from a simulation
// that is built from the room and never stepped.

import { GameSimulation } from '../../simulation';
import { styleOfRoom } from '../../style';
import { ensureRotationsGrid } from '../../levelSchema';
import { TILE_SIZE as T, WireType, type LevelData } from '../../types';
import { computeWiringPower } from '../../wiring';
import type { GravityRenderer } from '../../renderer';
import { POSTER_STUDIO } from '../affiche/studio';
import { INK_STUDIO } from '../encre/studio';
import { STAGE_STUDIO } from '../theatre/studio';
import { sheetOfPaper, type Bake, type Ctx, type LookName, type StudioLook, type StudioRoom, type StudioView } from './look';

export const STUDIO_LOOKS: Record<LookName, StudioLook> = { affiche: POSTER_STUDIO, encre: INK_STUDIO, theatre: STAGE_STUDIO };

/** Largest sheet, in pixels: a room of 96 x 36 at its natural size. Closer than that, it is enlarged a little. */
const MAX_SHEET = 14.2e6;
/** Work done per frame on a sheet that is not finished, in ms. */
const SLICE = 7;
/** Quiet time after a change before the walls are finished, and after a zoom before they are drawn at the new size. */
const HAND_STILL = 70;
const ZOOM_STILL = 160;
const TITLE_STILL = 450;

/** A room as the play would show it at its first instant. `wiring` false: without its cables. */
export function frozenRoom(level: LevelData, sheet = 1, wiring = true): StudioRoom {
  const sim = new GameSimulation(level);
  if (!wiring) for (const row of sim.wires) row.fill(WireType.NONE);
  else if (level.wires.some((row) => row.some((w) => w !== WireType.NONE))) {
    const switches = new Set<number>();
    const charges = new Map<number, number>();
    level.wires.forEach((row, r) =>
      row.forEach((w, c) => {
        if (w === WireType.CAPACITOR) charges.set(r * level.cols + c, 1);
        else if (w === WireType.SWITCH) switches.add(r * level.cols + c);
      }),
    );
    // Shown with the current on, as the editor always has: one sees at once what is connected to what.
    computeWiringPower({ cols: level.cols, rows: level.rows, tiles: level.tiles, wires: level.wires, rotations: ensureRotationsGrid(level), activeSwitches: switches, activePlates: [], aliveParasites: [], capacitorCharges: charges, outPowered: sim.powered });
    for (const i of switches) sim.activeSwitches.add(i);
    for (const [i, v] of charges) sim.capacitorCharges.set(i, v);
  }
  return { level, sim, sheet };
}

/** Sets the clock of a frozen room: machines turn and platforms go along their path, nothing else happens. */
function setClock({ sim }: StudioRoom, time: number): void {
  sim.worldTime = time;
  for (const mp of sim.platforms) {
    if (mp.axis === 'arc') {
      const a = (mp.arcCenterAngle ?? 0) + (mp.arcFullCircle ? time * mp.speed : Math.sin(time * mp.speed) * (mp.arcHalfRad ?? 0));
      mp.x = mp.baseX + Math.cos(a) * (mp.arcRadiusPx ?? 0);
      mp.y = mp.baseY + Math.sin(a) * (mp.arcRadiusPx ?? 0);
    } else {
      const u = Math.sin(time * mp.speed + mp.phase);
      mp.x = mp.baseX + u * mp.ampX;
      mp.y = mp.baseY + u * mp.ampY;
    }
  }
}

function codesOf(look: StudioLook, { sim }: StudioRoom): Uint8Array {
  const { cols, rows } = sim.level;
  const out = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out[r * cols + c] = look.wallCode(sim.tiles[r][c], sim.rotations[r]?.[c] ?? 0);
  return out;
}

function paintWalls(look: StudioLook, g: Ctx, room: StudioRoom, c0: number, r0: number, c1: number, r1: number): void {
  c0 = Math.max(0, c0);
  r0 = Math.max(0, r0);
  c1 = Math.min(room.level.cols, c1);
  r1 = Math.min(room.level.rows, r1);
  if (c1 <= c0 || r1 <= r0) return;
  g.save();
  g.beginPath();
  g.rect(c0 * T, r0 * T, (c1 - c0) * T, (r1 - r0) * T);
  g.clip();
  g.clearRect(c0 * T, r0 * T, (c1 - c0) * T, (r1 - r0) * T);
  look.walls(g, room, c0, r0, c1, r1);
  g.restore();
}

interface Layer {
  cv: HTMLCanvasElement;
  /** Pixels per world pixel it was made for. */
  d: number;
  key: string;
}
interface Job {
  key: string;
  d: number;
  bake: Bake;
}

/** The sheets of the room now on the table of one renderer. */
class Board {
  private look: StudioLook | null = null;
  private name = '';
  private roomKey = '';
  private room: StudioRoom | null = null;
  private codes: Uint8Array = new Uint8Array(0);
  private wholeKey = '';
  private decor: Layer | null = null;
  private walls: Layer | null = null;
  private finished = true;
  private decorJob: Job | null = null;
  private wallJob: Job | null = null;
  private lastEdit = -1e9;
  private wantD = 0;
  private wantDSince = 0;
  private wantDecor = '';
  private wantDecorSince = 0;

  /** True while a sheet is not finished: the editor then draws the next frame at once. */
  get busy(): boolean {
    return Boolean(this.decorJob || this.wallJob) || !this.finished || this.walls?.d !== this.wantD || this.decor?.key !== this.wantDecor;
  }

  /** Takes the room as it is now; `key` changes whenever the room does. */
  open(name: LookName, level: LevelData, key: string, sheet: number, wiring: boolean): StudioRoom {
    const look = STUDIO_LOOKS[name];
    const roomKey = `${key}|${sheet}|${wiring}`;
    if (this.room && this.name === name && this.roomKey === roomKey && this.room.level === level) return this.room;
    const room = frozenRoom(level, sheet, wiring);
    const before = this.room?.level;
    const same = this.name === name && before && before.id === level.id && before.zone === level.zone && before.cols === level.cols && before.rows === level.rows;
    const codes = codesOf(look, room);
    this.look = look;
    this.name = name;
    this.roomKey = roomKey;
    this.room = room;
    if (!same) {
      this.decor = this.walls = null;
      this.decorJob = this.wallJob = null;
      this.codes = codes;
      return room;
    }
    const was = this.codes;
    this.codes = codes;
    const whole = look.wallsKey?.(room) ?? '';
    const { cols, rows } = level;
    const changed: number[] = [];
    for (let i = 0; i < codes.length; i++) if (codes[i] !== was[i]) changed.push(i);
    if ((!changed.length && whole === this.wholeKey) || !this.walls) return room;
    const g = this.walls.cv.getContext('2d')!;
    if (whole !== this.wholeKey || changed.length > 60) paintWalls(look, g, room, 0, 0, cols, rows);
    else for (const i of changed) paintWalls(look, g, room, (i % cols) - look.reach, Math.floor(i / cols) - look.reach, (i % cols) + look.reach + 1, Math.floor(i / cols) + look.reach + 1);
    this.wholeKey = whole;
    this.wallJob = null;
    this.finished = !look.finish;
    this.lastEdit = performance.now();
    return room;
  }

  /** Brings the sheets up to date, a few milliseconds at a time. */
  private work(d: number): void {
    const { look, room } = this;
    if (!look || !room) return;
    const t = performance.now();
    const { cols, rows } = room.level;
    if (d !== this.wantD) {
      this.wantD = d;
      this.wantDSince = t;
    }
    const decorKey = `${d}|${look.decorKey(room)}`;
    if (decorKey !== this.wantDecor) {
      // A new size waits for the zoom to stop, a new title for the end of the word.
      this.wantDecorSince = t + (this.decor && this.decor.d === d ? TITLE_STILL : ZOOM_STILL);
      this.wantDecor = decorKey;
    }
    if (!this.walls) {
      const [cv, g] = sheetOfPaper(cols * T, rows * T, d);
      paintWalls(look, g, room, 0, 0, cols, rows);
      this.walls = { cv, d, key: '' };
      this.wholeKey = look.wallsKey?.(room) ?? '';
      this.finished = !look.finish;
      this.lastEdit = -1e9;
    } else if (this.walls.d !== d && !look.finish && t - this.wantDSince > ZOOM_STILL && t - this.lastEdit > HAND_STILL && this.wallJob?.d !== d) {
      this.wallJob = { key: '', d, bake: repaint(look, room, d) };
    } else if (look.finish && (!this.finished || this.walls.d !== d) && t - this.lastEdit > HAND_STILL && (this.walls.d === d || t - this.wantDSince > ZOOM_STILL) && this.wallJob?.d !== d) {
      this.wallJob = { key: '', d, bake: look.finish(room, d) };
    }
    if (this.decor?.key !== decorKey && this.decorJob?.key !== decorKey && (!this.decor || t > this.wantDecorSince)) this.decorJob = { key: decorKey, d, bake: look.decor(room, d) };

    const first = !this.decor;
    const end = t + (first ? 30 : SLICE);
    while (performance.now() < end && (this.wallJob || this.decorJob)) {
      const job = this.wallJob ?? this.decorJob!;
      const step = job.bake.next();
      if (!step.done) continue;
      // `d` of a sheet is the size asked for; it may have been made smaller, it is stretched to the room anyway.
      const layer: Layer = { cv: step.value, d: job.d, key: job.key };
      if (job === this.wallJob) {
        layer.cv.getContext('2d')!.setTransform(job.d, 0, 0, job.d, 0, 0);
        this.walls = layer;
        this.wallJob = null;
        this.finished = true;
      } else {
        this.decor = layer;
        this.decorJob = null;
      }
    }
  }

  /** The decor and the walls. `ctx` is in world pixels. */
  ground(ctx: Ctx, view: StudioView, scale: number): void {
    const { look, room } = this;
    if (!look || !room) return;
    const W = room.level.cols * T;
    const H = room.level.rows * T;
    this.work(sizeOf(W, H, scale));
    ctx.fillStyle = look.paper(room);
    ctx.fillRect(0, 0, W, H);
    for (const l of [this.decor, this.walls]) if (l) lay(ctx, l.cv, W, H, view);
  }

  things(r: GravityRenderer, ctx: Ctx, view: StudioView, scale: number, time: number): void {
    const { look, room } = this;
    if (!look || !room) return;
    const d = sizeOf(room.level.cols * T, room.level.rows * T, scale);
    // While the zoom moves, small pictures keep the size of the walls: they are redrawn once it has stopped.
    const dNow = this.walls && this.walls.d !== d ? this.walls.d : d;
    setClock(room, time);
    ctx.save();
    look.things(r, ctx, room, view, dNow);
    ctx.restore();
    if (!room.level.entities.some((e) => e.kind === 'spawn')) return;
    ctx.save();
    look.nova(r, ctx, room, view, dNow);
    ctx.restore();
  }
}

function sizeOf(W: number, H: number, scale: number): number {
  return Math.min(scale, Math.sqrt(MAX_SHEET / (W * H)));
}

/** All the walls again at another size, by blocks. */
function* repaint(look: StudioLook, room: StudioRoom, d: number): Bake {
  const { cols, rows } = room.level;
  const [cv, g] = sheetOfPaper(cols * T, rows * T, d);
  if (look.wallsKey) paintWalls(look, g, room, 0, 0, cols, rows);
  else
    for (let r = 0; r < rows; r += 12)
      for (let c = 0; c < cols; c += 12) {
        paintWalls(look, g, room, c, r, c + 12, r + 12);
        yield;
      }
  return cv;
}

/** Copies the part in view of a sheet that covers the room; pixel for pixel when it is at the size of the screen. */
function lay(ctx: Ctx, cv: HTMLCanvasElement, W: number, H: number, v: StudioView): void {
  const m = ctx.getTransform();
  const x0 = Math.max(0, v.x);
  const y0 = Math.max(0, v.y);
  const x1 = Math.min(W, v.x + v.w);
  const y1 = Math.min(H, v.y + v.h);
  if (x1 <= x0 || y1 <= y0) return;
  const kx = cv.width / Math.ceil(W * m.a);
  if (Math.abs(kx - 1) < 1e-6) {
    const ox = Math.round(m.e);
    const oy = Math.round(m.f);
    const sx = Math.max(0, Math.floor(x0 * m.a));
    const sy = Math.max(0, Math.floor(y0 * m.a));
    const sw = Math.min(cv.width - sx, Math.ceil((x1 - x0) * m.a) + 2);
    const sh = Math.min(cv.height - sy, Math.ceil((y1 - y0) * m.a) + 2);
    if (sw <= 0 || sh <= 0) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(cv, sx, sy, sw, sh, ox + sx, oy + sy, sw, sh);
    ctx.restore();
    return;
  }
  const fx = cv.width / W;
  const fy = cv.height / H;
  ctx.drawImage(cv, x0 * fx, y0 * fy, (x1 - x0) * fx, (y1 - y0) * fy, x0, y0, x1 - x0, y1 - y0);
}

const boards = new WeakMap<GravityRenderer, Board>();
export function boardOf(r: GravityRenderer): Board {
  let b = boards.get(r);
  if (!b) {
    b = new Board();
    boards.set(r, b);
  }
  return b;
}
export type { Board };

/** Draws a whole room at once in its look, `scale` pixels per world pixel, in the corner of `ctx`. The renderer must wear the look. */
export function paintRoomWhole(r: GravityRenderer, ctx: Ctx, level: LevelData, scale: number, sheet = 1, time = 0.85): void {
  const look = STUDIO_LOOKS[styleOfRoom(level) as LookName];
  const room = frozenRoom(level, sheet);
  const W = level.cols * T;
  const H = level.rows * T;
  const finish = (b: Bake): HTMLCanvasElement => {
    for (;;) {
      const s = b.next();
      if (s.done) return s.value;
    }
  };
  const view = { x: 0, y: 0, w: W, h: H };
  ctx.save();
  ctx.scale(scale, scale);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(finish(look.decor(room, scale)), 0, 0, W, H);
  ctx.drawImage(finish(look.finish ? look.finish(room, scale) : repaint(look, room, scale)), 0, 0, W, H);
  setClock(room, time);
  look.things(r, ctx, room, view, scale);
  if (level.entities.some((e) => e.kind === 'spawn')) look.nova(r, ctx, room, view, scale);
  ctx.restore();
}
