// The room: its cells, its moving solids, its things, and every question one can ask about space.
import { Cell, STEP, type GameEvent, type GoutteState, type Input, type RoomSpec, type Side, type Sim, type Thing } from '../core/types.ts';
import { PANE_H0, PANE_H1, PANE_V0, PANE_V1, T } from './tuning.ts';
import { stepGoutte } from './goutte.ts';
import { makeActor, type Actor } from './kinds.ts';

/** Contact slack: two things this close touch, they don't overlap. */
export const E = 1e-5;
const SNUG = 0.012;

/** What the picture may also want to know about her. All of it is safe to read at any time. */
export interface GoutteMore extends GoutteState {
  /** 0 to 1, cold and falling: looks at the ground below. Under 0.45: she will hold, but not by much. Above 0.5: she WILL break unless something changes; it grows as she falls. */
  danger: number;
  /** The ground she is on: 0 flat, 1 rises to the right, -1 falls to the right. */
  slope: number;
  /** How far down to draw her so that a round drop touches the slope her square corner rests on. */
  settle: number;
  /** Cold and going fast along the ground. */
  sliding: boolean;
  /** Hot, but the ceiling is too low to stand up. */
  squashed: boolean;
  /** 0 to 1: filled by moving air. */
  puff: number;
  /** Where the pull points, or where she sends a light beam (one of 8 directions, length 1). */
  lookX: number; lookY: number;
  /** The thing she hangs from (index in `things`), or -1. */
  hangsOn: number;
  /** Passing through a grate. */
  oozing: boolean;
  /** Flying from a sling, until she touches something. */
  flung: boolean;
}

/** A solid that is not a cell: a cart, a door, a boss's arm. Top left corner, size. */
export interface Box {
  x: number; y: number; w: number; h: number;
  /** How it behaves to the touch: Brick and Glass can be held, Iron can't. */
  cell: Cell;
  on: boolean;
  vx: number; vy: number;
  owner: number;
}

export const enum Mode { Free, Cling, Stretch, Hang }

/** What only the rules need to remember about her. Numbers and booleans only, so that the prover can copy it. */
export function freshMind() {
  return {
    mode: Mode.Free as Mode,
    wasJump: false, wasTurn: false,
    buffer: 0, coyote: 0, lock: 0,
    /** Speed along the ground, signed. */
    gs: 0,
    /** Rising from her own jump: letting go cuts it short. */
    rising: false,
    slingT: 0,
    clingT: 0, noCling: 0,
    /** The up (or down) key was let go since she took hold. */
    freshAim: false,
    baseX: 0, baseY: 0, ext: 0, aimX: 0, aimY: 0, wantX: 0, wantY: 0, wantT: 0,
    /** Index of the box she stands on or holds. */
    groundBox: -1, clingBox: -1,
    ground: Cell.Air as Cell,
    wallSide: 0, wallT: 0, wallV: 0,
    shockT: 0, wasWet: false, fuseT: 0,
    belt: 0, wind: 0, windX: 0, windY: 0,
    liftX: 0, liftY: 0, liftT: 0,
    hangCool: 0, embers: 0, slideT: 0, brazier: -1,
  };
}
export type Mind = ReturnType<typeof freshMind>;

const COLD_CODE: Record<string, Cell> = {
  '.': Cell.Air, ' ': Cell.Air, '#': Cell.Brick, '=': Cell.Glass, I: Cell.Iron, '%': Cell.Grate, '|': Cell.PaneV, '-': Cell.PaneH,
  '~': Cell.Water, '*': Cell.Embers, ':': Cell.Sand, '/': Cell.SlopeUp, '\\': Cell.SlopeDown,
};

export function holdable(c: Cell): boolean {
  return c === Cell.Brick || c === Cell.Glass || c === Cell.Fused || c === Cell.PaneV || c === Cell.PaneH;
}
export const isThin = (c: Cell): boolean => c === Cell.PaneV || c === Cell.PaneH;

export class World implements Sim {
  readonly room: RoomSpec;
  readonly cols: number;
  readonly rows: number;
  readonly cells: Uint8Array;
  readonly born: Uint8Array;
  cellsVersion = 1;
  readonly me: GoutteMore;
  readonly p: Mind = freshMind();
  readonly things: Thing[] = [];
  readonly actors: Actor[] = [];
  readonly boxes: Box[] = [];
  readonly events: GameEvent[] = [];
  /** What the player's hand does during this step. */
  readonly input: Input = { x: 0, y: 0, jump: false, turn: false };
  /** Reused by everybody who wants to set me.anchor. */
  readonly anchorAt = { x: 0, y: 0 };
  time = 0;
  leaving: Sim['leaving'] = null;
  spawnX = 0; spawnY = 0;

  /** Grates let her through: true when hot, or while she is still inside one. */
  soft = true;

  // Answer of the last cast.
  hit: Cell = Cell.Air;
  hitBox = -1;
  hitC = 0; hitR = 0;
  hitSlope = 0;
  /** moveX had to climb a slope. */
  climbed = 0;

  private readonly openL: Uint8Array;
  private readonly openR: Uint8Array;
  private readonly openU: Uint8Array;
  private readonly openD: Uint8Array;
  // Answer of shape().
  private x0 = 0; private y0 = 0; private x1 = 0; private y1 = 0;

  constructor(room: RoomSpec, at?: { x: number; y: number }) {
    this.room = room;
    this.rows = room.map.length;
    let cols = 0;
    for (const row of room.map) cols = Math.max(cols, row.length);
    this.cols = cols;
    this.cells = new Uint8Array(this.cols * this.rows);
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < cols; c++) {
      const ch = room.map[r][c] ?? '.';
      const k = COLD_CODE[ch];
      if (k === undefined) throw new Error(`Room ${room.id}: unknown character "${ch}" at column ${c}, row ${r}`);
      this.cells[r * cols + c] = k;
    }
    this.born = this.cells.slice();
    this.openL = new Uint8Array(this.rows); this.openR = new Uint8Array(this.rows);
    this.openU = new Uint8Array(cols); this.openD = new Uint8Array(cols);
    for (const e of room.exits) {
      const a = e.side === 'left' ? this.openL : e.side === 'right' ? this.openR : e.side === 'up' ? this.openU : this.openD;
      for (let i = Math.max(0, Math.floor(e.from)); i <= Math.min(a.length - 1, Math.floor(e.to)); i++) a[i] = 1;
    }
    this.me = {
      x: 0, y: 0, vx: 0, vy: 0, px: 0, py: 0, hw: T.hw, hh: T.coldHh, heat: 'hot', warmth: 1, facing: 1, grounded: false, cling: null, anchor: null,
      pull: 0, inWater: false, alive: true, sinceDeath: 99, sinceTurn: 99, tints: [],
      danger: 0, slope: 0, settle: 0, sliding: false, squashed: false, puff: 0, lookX: 1, lookY: 0, hangsOn: -1, oozing: false, flung: false,
    };
    room.things.forEach((spec, i) => {
      const t: Thing = { id: spec.id ?? `${spec.kind}${i}`, kind: spec.kind, x: spec.x, y: spec.y, px: spec.x, py: spec.y, a: 0, on: false, since: 0, data: {} };
      this.things.push(t);
      this.actors.push(makeActor(t, spec, this, i));
      t.px = t.x; t.py = t.y;
    });
    const s = at ?? room.start;
    this.place(s.x, s.y);
    this.spawnX = this.me.x; this.spawnY = this.me.y;
    this.wake();
  }

  /** Whole numbers name a cell, and she stands on its floor. Anything else is the exact middle of her body. If something is there, the nearest free spot. */
  private place(x: number, y: number): void {
    const me = this.me;
    if (Number.isInteger(x) && Number.isInteger(y)) { x += 0.5; y += 1 - me.hh; }
    if (!this.free(x, y, me.hw, me.hh)) {
      search: for (let d = 0.125; d < 6; d += 0.125) for (let k = 0; k < 16; k++) {
        const nx = x + Math.sin((k * Math.PI) / 8) * d, ny = y - Math.cos((k * Math.PI) / 8) * d;
        if (this.free(nx, ny, me.hw, me.hh)) { x = nx; y = ny; break search; }
      }
    }
    me.x = me.px = x; me.y = me.py = y;
  }

  /** New body, same place: at the entrance, and after each death. */
  private wake(): void {
    const me = this.me;
    Object.assign(this.p, freshMind());
    me.vx = me.vy = 0; me.hh = T.coldHh; me.heat = 'hot'; me.warmth = 1; me.cling = null; me.anchor = null; me.pull = 0;
    me.inWater = false; me.alive = true; me.sinceTurn = 99; me.danger = 0; me.slope = 0; me.settle = 0; me.sliding = false; me.puff = 0;
    me.lookX = me.facing; me.lookY = 0; me.hangsOn = -1; me.oozing = false; me.flung = false; me.grounded = false;
    this.soft = true;
  }

  // ---------------------------------------------------------------- time

  step(input: Input): void {
    const me = this.me, i = this.input;
    i.x = input.x; i.y = input.y; i.jump = input.jump; i.turn = input.turn;
    this.time += STEP;
    me.px = me.x; me.py = me.y;
    const p = this.p;
    p.belt = 0; p.wind = 0; p.windX = 0; p.windY = 0;
    if (p.liftT > 0) p.liftT -= STEP;
    for (let k = 0; k < this.things.length; k++) {
      const t = this.things[k];
      t.px = t.x; t.py = t.y; t.since += STEP;
    }
    for (let k = 0; k < this.actors.length; k++) this.actors[k].step?.(this);
    stepGoutte(this);
    for (let k = 0; k < this.actors.length; k++) this.actors[k].after?.(this);
    if (me.alive) this.checkBorders();
  }

  private checkBorders(): void {
    const me = this.me, room = this.room;
    if (this.leaving === null) for (let k = 0; k < room.exits.length; k++) {
      const e = room.exits[k];
      const along = e.side === 'left' || e.side === 'right' ? me.y : me.x;
      const out = e.side === 'left' ? -me.x : e.side === 'right' ? me.x - this.cols : e.side === 'up' ? -me.y : me.y - this.rows;
      if (out > 0 && along > e.from - 0.5 && along < e.to + 1.5) {
        this.leaving = { room: e.room, at: e.at };
        this.emit('exit', me.x, me.y, 1, undefined, e.room);
        return;
      }
    }
    if (this.leaving === null && me.y > this.rows + 1.2) this.kill('shatter', 'pit');
  }

  emit(type: GameEvent['type'], x: number, y: number, power: number, cell?: Cell, what?: string): void {
    // If nobody empties the list (a test, the prover), it must not grow for ever.
    if (this.events.length > 256) this.events.length = 0;
    this.events.push({ type, x, y, power: power < 0 ? 0 : power > 1 ? 1 : power, cell, what });
  }

  kill(type: 'shatter' | 'shock', what?: string): void {
    const me = this.me;
    if (!me.alive || this.leaving) return;
    me.alive = false; me.sinceDeath = 0;
    me.cling = null; me.anchor = null; me.pull = 0; me.hangsOn = -1; me.grounded = false; me.sliding = false; me.flung = false; me.danger = 0;
    this.p.mode = Mode.Free;
    this.emit(type, me.x, me.y, 1, undefined, what);
    me.vx = me.vy = 0;
  }

  /** Back at the last brazier, the room as it was found (what she collected stays with her). */
  rebirth(): void {
    let changed = false;
    for (let k = 0; k < this.cells.length; k++) if (this.cells[k] !== this.born[k]) { this.cells[k] = this.born[k]; changed = true; }
    if (changed) this.cellsVersion++;
    const kept = this.p.brazier;
    for (let k = 0; k < this.actors.length; k++) this.actors[k].reset?.(this);
    this.wake();
    this.p.brazier = kept;
    this.place(this.spawnX, this.spawnY);
    this.emit('reborn', this.me.x, this.me.y, 1);
  }

  /** Is the thing with this name lit, open, answered? */
  signal(id: string): boolean {
    for (let k = 0; k < this.things.length; k++) if (this.things[k].id === id) return this.things[k].on;
    return false;
  }

  // ---------------------------------------------------------------- space

  /** Outside the room: open where there is an exit, bottomless below, iron at the sides, and the top row goes on for ever upwards. */
  at(c: number, r: number): Cell {
    if (c < 0) return r >= 0 && r < this.rows && this.openL[r] ? Cell.Air : r >= this.rows ? Cell.Air : Cell.Iron;
    if (c >= this.cols) return r >= 0 && r < this.rows && this.openR[r] ? Cell.Air : r >= this.rows ? Cell.Air : Cell.Iron;
    if (r >= this.rows) return Cell.Air;
    if (r < 0) {
      if (this.openU[c]) return Cell.Air;
      const k = this.cells[c];
      return k === Cell.Water || k === Cell.PaneV || k === Cell.SlopeDown || k === Cell.SlopeUp ? Cell.Air : k;
    }
    return this.cells[r * this.cols + c];
  }

  /** 0 nothing solid, 1 a box (x0..y1 say where), 2 '/', 3 '\'. */
  private shape(c: number, r: number): number {
    const k = this.at(c, r);
    if (k === Cell.Air || k === Cell.Water || (k === Cell.Grate && this.soft)) return 0;
    if (k === Cell.SlopeUp) return 2;
    if (k === Cell.SlopeDown) return 3;
    this.x0 = c; this.x1 = c + 1; this.y0 = r; this.y1 = r + 1;
    if (k === Cell.PaneV) { this.x0 = c + PANE_V0; this.x1 = c + PANE_V1; }
    else if (k === Cell.PaneH) { this.y0 = r + PANE_H0; this.y1 = r + PANE_H1; }
    return 1;
  }

  /** Is there room for a body here? */
  free(x: number, y: number, hw: number, hh: number): boolean {
    const l = x - hw + E, r = x + hw - E, t = y - hh + E, b = y + hh - E;
    const c1 = Math.floor(r), r1 = Math.floor(b);
    for (let row = Math.floor(t); row <= r1; row++) for (let c = Math.floor(l); c <= c1; c++) {
      const s = this.shape(c, row);
      if (s === 0) continue;
      if (s === 1) { if (this.x0 < r && this.x1 > l && this.y0 < b && this.y1 > t) return false; }
      else if (b > surface(s, c, row, x - hw, x + hw) + E) return false;
    }
    for (let k = 0; k < this.boxes.length; k++) {
      const q = this.boxes[k];
      if (q.on && q.x < r && q.x + q.w > l && q.y < b && q.y + q.h > t) return false;
    }
    return true;
  }

  /** How far can she go sideways, at most |d|? Says what stopped her in `hit`. Slopes only count from their upright side. */
  castX(d: number): number {
    const me = this.me, dir = d > 0 ? 1 : -1, from = me.x + dir * me.hw, t = me.y - me.hh + E, b = me.y + me.hh - E;
    let best = Math.abs(d);
    this.hit = Cell.Air; this.hitBox = -1; this.hitSlope = 0;
    const to = from + d, r0 = Math.floor(t), r1 = Math.floor(b);
    const c0 = Math.floor(Math.min(from, to) - SNUG), c1 = Math.floor(Math.max(from, to));
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      const s = this.shape(c, r);
      if (s === 0) continue;
      let near: number;
      if (s === 1) {
        if (this.y0 >= b || this.y1 <= t) continue;
        near = dir > 0 ? this.x0 : this.x1;
      } else {
        if ((s === 2) === (dir > 0)) continue;
        near = dir > 0 ? c : c + 1;
      }
      const gap = (near - from) * dir;
      if (gap >= -SNUG && gap < best) { best = gap; this.hit = this.at(c, r); this.hitC = c; this.hitR = r; }
    }
    for (let k = 0; k < this.boxes.length; k++) {
      const q = this.boxes[k];
      if (!q.on || q.y >= b || q.y + q.h <= t) continue;
      const gap = ((dir > 0 ? q.x : q.x + q.w) - from) * dir;
      if (gap >= -SNUG && gap < best) { best = gap; this.hit = q.cell; this.hitBox = k; }
    }
    return best;
  }

  /** How far down before something carries her? */
  castDown(d: number): number {
    const me = this.me, from = me.y + me.hh, l = me.x - me.hw, r = me.x + me.hw;
    let best = d;
    this.hit = Cell.Air; this.hitBox = -1; this.hitSlope = 0;
    const c1 = Math.floor(r - E), r1 = Math.floor(from + d);
    for (let row = Math.floor(from - 0.05); row <= r1; row++) for (let c = Math.floor(l + E); c <= c1; c++) {
      const s = this.shape(c, row);
      if (s === 0) continue;
      let top: number;
      if (s === 1) { if (this.x0 >= r - E || this.x1 <= l + E) continue; top = this.y0; }
      else top = surface(s, c, row, l, r);
      const gap = top - from;
      if (gap >= (s === 1 ? -SNUG : -0.05) && gap < best) { best = gap; this.hit = this.at(c, row); this.hitC = c; this.hitR = row; this.hitSlope = s === 2 && r < c + 1 - E ? 1 : s === 3 && l > c + E ? -1 : 0; }
    }
    for (let k = 0; k < this.boxes.length; k++) {
      const q = this.boxes[k];
      if (!q.on || q.x >= r - E || q.x + q.w <= l + E) continue;
      const gap = q.y - from;
      if (gap >= -SNUG && gap <= best) { best = gap; this.hit = q.cell; this.hitBox = k; this.hitSlope = 0; }
    }
    return best;
  }

  /** How far up before her head touches? */
  castUp(d: number): number {
    const me = this.me, from = me.y - me.hh, l = me.x - me.hw + E, r = me.x + me.hw - E;
    let best = d;
    this.hit = Cell.Air; this.hitBox = -1; this.hitSlope = 0;
    const c1 = Math.floor(r), r0 = Math.floor(from - d);
    for (let row = Math.floor(from + SNUG); row >= r0; row--) for (let c = Math.floor(l); c <= c1; c++) {
      const s = this.shape(c, row);
      if (s === 0) continue;
      let low = row + 1;
      if (s === 1) { if (this.x0 >= r || this.x1 <= l) continue; low = this.y1; }
      const gap = from - low;
      if (gap >= -SNUG && gap < best) { best = gap; this.hit = this.at(c, row); this.hitC = c; this.hitR = row; }
    }
    for (let k = 0; k < this.boxes.length; k++) {
      const q = this.boxes[k];
      if (!q.on || q.x >= r || q.x + q.w <= l) continue;
      const gap = from - (q.y + q.h);
      if (gap >= -SNUG && gap < best) { best = gap; this.hit = q.cell; this.hitBox = k; }
    }
    return best;
  }

  /**
   * Go sideways by d, climbing slopes. `up` and `down`: how much of a corner is forgiven.
   * True when something stopped her (then `hit` says what). Never leaves her inside anything.
   */
  moveX(d: number, up: number, down: number): boolean {
    const me = this.me;
    this.climbed = 0;
    let rest = d;
    for (let guard = 0; guard < 16 && Math.abs(rest) > 1e-9; guard++) {
      let q = rest > 0.2 ? 0.2 : rest < -0.2 ? -0.2 : rest;
      const dir = q > 0 ? 1 : -1, edge = me.x + dir * me.hw;
      // Stop at each column: that is where one slope hands her over to the next.
      const wall = (dir > 0 ? Math.floor(edge + 1e-6) + 1 : Math.ceil(edge - 1e-6) - 1) - edge;
      if (Math.abs(wall) < Math.abs(q)) q = wall;
      rest -= q;
      const go = this.castX(q);
      let nx = me.x + dir * go;
      if (this.hit !== Cell.Air) {
        const hit = this.hit, box = this.hitBox, hc = this.hitC, hr = this.hitR;
        if (box < 0 && this.breaks(hit, Math.abs(me.vx))) { this.breakPane(hc, hr, Math.abs(me.vx)); me.vx *= T.breakKeep; this.p.gs *= T.breakKeep; rest += q; continue; }
        // A lip under her feet, a lintel over her head: go round it.
        const y0 = box >= 0 ? this.boxes[box].y : hr, y1 = box >= 0 ? y0 + this.boxes[box].h : hr + (hit === Cell.PaneH ? PANE_H1 : 1);
        const raise = me.y + me.hh - y0, lower = y1 - (me.y - me.hh), want = me.x + q;
        if (raise > 0 && raise <= up && this.free(want, me.y - raise, me.hw, me.hh) && this.free(me.x, me.y - raise, me.hw, me.hh)) { me.x = want; me.y -= raise; continue; }
        if (lower > 0 && lower <= down && this.free(want, me.y + lower, me.hw, me.hh) && this.free(me.x, me.y + lower, me.hw, me.hh)) { me.x = want; me.y += lower; continue; }
        if (this.free(nx, me.y, me.hw, me.hh)) me.x = nx;
        this.hit = hit; this.hitBox = box; this.hitC = hc; this.hitR = hr;
        return true;
      }
      // Slopes: the corner rides on them.
      nx = me.x + q;
      const lift = this.slopeLift(nx);
      if (lift > E) {
        if (lift <= Math.abs(q) + 0.03 && this.free(nx, me.y - lift, me.hw, me.hh)) { me.x = nx; me.y -= lift; this.climbed = dir; continue; }
        this.hit = dir > 0 ? Cell.SlopeUp : Cell.SlopeDown; this.hitBox = -1;
        return true;
      }
      me.x = nx;
    }
    return false;
  }

  /** At this x, how deep is her corner in a slope? */
  private slopeLift(x: number): number {
    const me = this.me, l = x - me.hw, r = x + me.hw, t = me.y - me.hh + E, b = me.y + me.hh;
    let lift = 0;
    for (let row = Math.floor(t); row <= Math.floor(b - E); row++) for (let c = Math.floor(l + E); c <= Math.floor(r - E); c++) {
      const k = this.at(c, row);
      if (k !== Cell.SlopeUp && k !== Cell.SlopeDown) continue;
      const deep = b - surface(k === Cell.SlopeUp ? 2 : 3, c, row, l, r);
      if (deep > lift) lift = deep;
    }
    return lift;
  }

  /** Go up or down by d. True when stopped. */
  moveY(d: number): boolean {
    const me = this.me;
    let rest = d;
    for (let guard = 0; guard < 12 && Math.abs(rest) > 1e-9; guard++) {
      const q = rest > 0.2 ? 0.2 : rest < -0.2 ? -0.2 : rest;
      rest -= q;
      const go = q > 0 ? this.castDown(q) : this.castUp(-q);
      if (this.hit !== Cell.Air) {
        if (this.hitBox < 0 && this.breaks(this.hit, Math.abs(me.vy))) { this.breakPane(this.hitC, this.hitR, Math.abs(me.vy)); me.vy *= T.breakKeep; rest += q; continue; }
        const ny = me.y + (q > 0 ? go : -go);
        const hit = this.hit, box = this.hitBox, slope = this.hitSlope;
        if (this.free(me.x, ny, me.hw, me.hh)) me.y = ny;
        this.hit = hit; this.hitBox = box; this.hitSlope = slope;
        return true;
      }
      me.y += q;
    }
    return false;
  }

  private breaks(k: Cell, speed: number): boolean {
    return isThin(k) && this.me.heat === 'cold' && speed >= T.breakSpeed;
  }

  /** The whole sheet goes at once, not one cell of it. */
  breakPane(c: number, r: number, speed: number): void {
    const k = this.at(c, r), dc = k === Cell.PaneH ? 1 : 0, dr = 1 - dc;
    if (!isThin(k)) return;
    let a = 0, b = 0;
    while (this.inside(c - (a + 1) * dc, r - (a + 1) * dr) && this.at(c - (a + 1) * dc, r - (a + 1) * dr) === k) a++;
    while (this.inside(c + (b + 1) * dc, r + (b + 1) * dr) && this.at(c + (b + 1) * dc, r + (b + 1) * dr) === k) b++;
    for (let i = -a; i <= b; i++) if (this.inside(c + i * dc, r + i * dr)) this.cells[(r + i * dr) * this.cols + c + i * dc] = Cell.Air;
    this.cellsVersion++;
    this.emit('paneBreak', c + 0.5, r + 0.5, speed / T.coldMax, k);
  }
  inside(c: number, r: number): boolean { return c >= 0 && r >= 0 && c < this.cols && r < this.rows; }
  setCell(c: number, r: number, k: Cell): void {
    if (!this.inside(c, r) || this.cells[r * this.cols + c] === k) return;
    this.cells[r * this.cols + c] = k;
    this.cellsVersion++;
  }

  /** The solid at one point, or Air. `hitBox` says which moving solid, if it is one. */
  solidAt(x: number, y: number): Cell {
    this.hitBox = -1;
    const c = Math.floor(x), r = Math.floor(y), s = this.shape(c, r);
    if (s === 1) { if (x >= this.x0 && x <= this.x1 && y >= this.y0 && y <= this.y1) return this.at(c, r); }
    else if (s === 2) { if (y - r > 1 - (x - c)) return Cell.SlopeUp; }
    else if (s === 3) { if (y - r > x - c) return Cell.SlopeDown; }
    for (let k = 0; k < this.boxes.length; k++) {
      const q = this.boxes[k];
      if (q.on && x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h) { this.hitBox = k; return q.cell; }
    }
    return Cell.Air;
  }

  /** Can a hot Goutte hold the surface on that side of her? She needs a third of her body on it. */
  grip(side: Side): boolean {
    const me = this.me, across = side === 'left' || side === 'right';
    const half = across ? me.hh : me.hw;
    for (let k = -1; k <= 1; k++) {
      const o = k * half * 0.62;
      const x = across ? me.x + (side === 'right' ? 1 : -1) * (me.hw + 0.04) : me.x + o;
      const y = across ? me.y + o : me.y + (side === 'down' ? 1 : -1) * (me.hh + 0.04);
      if (holdable(this.solidAt(x, y))) return true;
    }
    this.hitBox = -1;
    return false;
  }

  /** Does her body touch such a cell? */
  overlaps(k: Cell): boolean {
    const me = this.me;
    const c1 = Math.floor(me.x + me.hw - E), r1 = Math.floor(me.y + me.hh - E);
    for (let r = Math.floor(me.y - me.hh + E); r <= r1; r++) for (let c = Math.floor(me.x - me.hw + E); c <= c1; c++) if (this.at(c, r) === k) return true;
    return false;
  }

  // ---------------------------------------------------------------- moving solids

  addBox(owner: number, x: number, y: number, w: number, h: number, cell: Cell): Box {
    const b: Box = { x, y, w, h, cell, on: true, vx: 0, vy: 0, owner };
    this.boxes.push(b);
    return b;
  }

  /**
   * Move a solid. It carries her if she stands on it or holds it, and pushes her if she is in the way.
   * It never crushes her: if she has nowhere to go it stays where it is, and says false.
   */
  moveBox(b: Box, dx: number, dy: number): boolean {
    const me = this.me, p = this.p, k = this.boxes.indexOf(b);
    b.vx = b.vy = 0;
    if (dx === 0 && dy === 0) return true;
    const riding = me.alive && b.on && ((me.grounded && p.groundBox === k) || (p.clingBox === k && (p.mode === Mode.Cling || p.mode === Mode.Stretch)));
    if (!me.alive || !b.on) { b.x += dx; b.y += dy; b.vx = dx / STEP; b.vy = dy / STEP; return true; }
    const x = me.x, y = me.y, soft = this.soft;
    b.on = false;
    const keepVx = me.vx, keepVy = me.vy;
    if (riding) {
      me.vx = me.vy = 0;
      this.moveX(dx, 0, 0); this.moveY(dy);
      if (p.mode === Mode.Stretch) { p.baseX += dx; p.baseY += dy; }
    }
    b.x += dx; b.y += dy; b.on = true;
    if (!this.free(me.x, me.y, me.hw, me.hh) && this.boxHits(b)) {
      const px = dx > 0 ? b.x + b.w - (me.x - me.hw) : dx < 0 ? b.x - (me.x + me.hw) : 0;
      const py = dy > 0 ? b.y + b.h - (me.y - me.hh) : dy < 0 ? b.y - (me.y + me.hh) : 0;
      b.on = false;
      me.vx = me.vy = 0;
      if (py !== 0 && (px === 0 || Math.abs(py) <= Math.abs(px))) this.moveY(py); else this.moveX(px, 0, 0);
      b.on = true;
      if (!this.free(me.x, me.y, me.hw, me.hh)) {
        me.x = x; me.y = y; b.x -= dx; b.y -= dy;
        if (riding && p.mode === Mode.Stretch) { p.baseX -= dx; p.baseY -= dy; }
        me.vx = keepVx; me.vy = keepVy; this.soft = soft;
        return false;
      }
    }
    me.vx = keepVx; me.vy = keepVy;
    b.vx = dx / STEP; b.vy = dy / STEP;
    if (riding) { p.liftX = b.vx; p.liftY = b.vy; p.liftT = 0.1; }
    return true;
  }
  private boxHits(b: Box): boolean {
    const me = this.me;
    return b.x < me.x + me.hw - E && b.x + b.w > me.x - me.hw + E && b.y < me.y + me.hh - E && b.y + b.h > me.y - me.hh + E;
  }
}

/** Height of a slope under a body that spans l..r: its lower corner is what touches. */
function surface(s: number, c: number, r: number, l: number, right: number): number {
  return s === 2 ? r + 1 - (Math.min(right, c + 1) - c) : r + (Math.max(l, c) - c);
}
