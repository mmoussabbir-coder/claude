// Proof that a room can be finished: a recorded hand to play again, and a search that finds one.
import { Cell, type Input, type RoomSpec, type Thing } from '../core/types.ts';
import { createSim, Mode, type World } from './index.ts';
import { rayLength } from './things/light.ts';
import { allOn, names } from './kinds.ts';

/** A hand written down: how many steps, then what is held. x, y: -1 0 1; keys: 1 jump, 2 hot/cold. */
export type Hand = [steps: number, x: number, y: number, keys: number][];

const held: Input = { x: 0, y: 0, jump: false, turn: false };
function hold(h: Hand[number]): Input { held.x = h[1]; held.y = h[2]; held.jump = (h[3] & 1) !== 0; held.turn = (h[3] & 2) !== 0; return held; }

/** Plays a written hand from the start of the room. `each` sees every step. */
export function replay(room: RoomSpec, hand: Hand, at?: { x: number; y: number }, each?: (w: World) => void): World {
  const w = createSim(room, at);
  for (const h of hand) for (let k = 0; k < h[0]; k++) { w.step(hold(h)); each?.(w); if (w.leaving) return w; }
  return w;
}

// ------------------------------------------------------------------ copying a room in the middle of its life

type Bag = Record<string, unknown>;
const SIDES = [null, 'left', 'right', 'up', 'down'];
const plain = (o: Bag) => Object.keys(o).filter((k) => typeof o[k] === 'number' || typeof o[k] === 'boolean');

export interface Moment { n: Float64Array; cells: Uint8Array; tints: number[] }

/** Saves and restores a World completely. One per World. */
export class Memory {
  private readonly me: Bag; private readonly p: Bag;
  private readonly meK: string[]; private readonly meB: boolean[]; private readonly pK: string[]; private readonly pB: boolean[];
  private readonly dataK: string[][]; private readonly dataB: boolean[][];
  private readonly size: number;
  private last: Uint8Array;
  private readonly w: World;
  constructor(w: World) {
    this.w = w;
    this.me = w.me as unknown as Bag; this.p = w.p as unknown as Bag;
    this.meK = plain(this.me); this.meB = this.meK.map((k) => typeof this.me[k] === 'boolean');
    this.pK = plain(this.p); this.pB = this.pK.map((k) => typeof this.p[k] === 'boolean');
    this.dataK = w.things.map((t) => plain(t.data)); this.dataB = w.things.map((t, i) => this.dataK[i].map((k) => typeof t.data[k] === 'boolean'));
    this.size = 10 + this.meK.length + this.pK.length + w.boxes.length * 7 + w.things.length * 7 + this.dataK.reduce((a, b) => a + b.length, 0) + w.actors.reduce((a, b) => a + (b.mem?.length ?? 0), 0);
    this.last = w.cells.slice();
  }
  save(): Moment {
    const w = this.w, n = new Float64Array(this.size);
    let i = 0;
    n[i++] = w.time; n[i++] = w.spawnX; n[i++] = w.spawnY; n[i++] = w.soft ? 1 : 0; n[i++] = w.me.heat === 'hot' ? 1 : 0;
    n[i++] = SIDES.indexOf(w.me.cling); n[i++] = w.me.anchor ? 1 : 0; n[i++] = w.anchorAt.x; n[i++] = w.anchorAt.y; n[i++] = w.cellsVersion;
    for (const k of this.meK) n[i++] = Number(this.me[k]);
    for (const k of this.pK) n[i++] = Number(this.p[k]);
    for (const b of w.boxes) { n[i++] = b.x; n[i++] = b.y; n[i++] = b.w; n[i++] = b.h; n[i++] = b.on ? 1 : 0; n[i++] = b.vx; n[i++] = b.vy; }
    for (let t = 0; t < w.things.length; t++) {
      const q = w.things[t], keys = this.dataK[t], mem = w.actors[t].mem;
      n[i++] = q.x; n[i++] = q.y; n[i++] = q.px; n[i++] = q.py; n[i++] = q.a; n[i++] = q.on ? 1 : 0; n[i++] = q.since;
      for (const k of keys) n[i++] = Number(q.data[k]);
      if (mem) for (let m = 0; m < mem.length; m++) n[i++] = mem[m];
    }
    // Cells rarely change: moments share the same copy as long as they are equal.
    let same = true;
    for (let k = 0; k < w.cells.length; k++) if (w.cells[k] !== this.last[k]) { same = false; break; }
    if (!same) this.last = w.cells.slice();
    return { n, cells: this.last, tints: w.me.tints.slice() };
  }
  load(m: Moment): void {
    const w = this.w, n = m.n;
    let i = 0;
    w.time = n[i++]; w.spawnX = n[i++]; w.spawnY = n[i++]; w.soft = n[i++] === 1; w.me.heat = n[i++] === 1 ? 'hot' : 'cold';
    w.me.cling = SIDES[n[i++]] as World['me']['cling']; w.me.anchor = n[i++] === 1 ? w.anchorAt : null; w.anchorAt.x = n[i++]; w.anchorAt.y = n[i++]; w.cellsVersion = n[i++];
    for (let k = 0; k < this.meK.length; k++) { const v = n[i++]; this.me[this.meK[k]] = this.meB[k] ? v === 1 : v; }
    for (let k = 0; k < this.pK.length; k++) { const v = n[i++]; this.p[this.pK[k]] = this.pB[k] ? v === 1 : v; }
    for (const b of w.boxes) { b.x = n[i++]; b.y = n[i++]; b.w = n[i++]; b.h = n[i++]; b.on = n[i++] === 1; b.vx = n[i++]; b.vy = n[i++]; }
    for (let t = 0; t < w.things.length; t++) {
      const q = w.things[t], keys = this.dataK[t], mem = w.actors[t].mem;
      q.x = n[i++]; q.y = n[i++]; q.px = n[i++]; q.py = n[i++]; q.a = n[i++]; q.on = n[i++] === 1; q.since = n[i++];
      for (let k = 0; k < keys.length; k++) { const v = n[i++]; q.data[keys[k]] = this.dataB[t][k] ? v === 1 : v; }
      if (mem) for (let k = 0; k < mem.length; k++) mem[k] = n[i++];
    }
    w.cells.set(m.cells);
    this.last = m.cells;
    w.me.tints.length = 0; for (const c of m.tints) w.me.tints.push(c);
    w.leaving = null; w.events.length = 0;
  }
}

// ------------------------------------------------------------------ how far is it?

const wallish = (k: Cell) => k === Cell.Brick || k === Cell.Glass || k === Cell.Iron || k === Cell.Embers || k === Cell.Sand || k === Cell.Fused;

/** What a thing is about to be, now that these eyes are awake (it only learns it at the next step). */
function called(w: World, k: number): boolean {
  const spec = w.room.things[k], ids = names(spec.needs);
  return spec.kind === 'door' ? ids.length > 0 && allOn(w, ids) !== (spec.invert === true) : allOn(w, ids);
}

/** Walking distance from every cell to the nearest goal cell, as if she could fly. Doors that are not opening are walls. */
function flood(w: World, goals: [number, number][]): Float32Array {
  const { cols, rows } = w, d = new Float32Array(cols * rows).fill(1e6), shut = new Uint8Array(cols * rows);
  for (let k = 0; k < d.length; k++) if (wallish(w.cells[k])) shut[k] = 1;
  for (const b of w.boxes) if (b.on && w.things[b.owner]?.kind === 'door' && !called(w, b.owner)) for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (c + 0.5 > b.x && c + 0.5 < b.x + b.w && r + 0.5 > b.y && r + 0.5 < b.y + b.h) shut[r * cols + c] = 1;
  const queue: number[] = [];
  for (const [c, r] of goals) if (c >= 0 && r >= 0 && c < cols && r < rows) { d[r * cols + c] = 0; queue.push(r * cols + c); }
  for (let head = 0; head < queue.length; head++) {
    const k = queue[head], c = k % cols, r = (k - c) / cols;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const nc = c + dc, nr = r + dr;
      if ((dc === 0 && dr === 0) || nc < 0 || nr < 0 || nc >= cols || nr >= rows || shut[nr * cols + nc]) continue;
      if (dc !== 0 && dr !== 0 && (shut[r * cols + nc] || shut[nr * cols + c])) continue;
      const v = d[k] + (dc !== 0 && dr !== 0 ? 1.41 : 1);
      if (v < d[nr * cols + nc] - 1e-3) { d[nr * cols + nc] = v; queue.push(nr * cols + nc); }
    }
  }
  return d;
}

/** Cells of a beam from which light, bent one of eight ways, falls on a sleeping eye. */
function bendSpots(w: World, eyes: Thing[]): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < w.things.length; i++) {
    const b = w.things[i];
    if (b.kind !== 'beam' || !called(w, i)) continue;
    const far = rayLength(w, b.x, b.y, Math.cos(b.a), Math.sin(b.a));
    for (let s = 0.5; s < far; s += 0.5) {
      const x = b.x + Math.cos(b.a) * s, y = b.y + Math.sin(b.a) * s;
      for (const e of eyes) for (let q = 0; q < 8; q++) {
        const dx = Math.cos((q * Math.PI) / 4), dy = Math.sin((q * Math.PI) / 4), along = (e.x - x) * dx + (e.y - y) * dy;
        if (along > 0 && Math.hypot(x + dx * along - e.x, y + dy * along - e.y) < 0.45 && rayLength(w, x, y, dx, dy) > along - 0.5) out.push([Math.floor(x), Math.floor(y)]);
      }
    }
  }
  for (const e of eyes) out.push([Math.floor(e.x), Math.floor(e.y)]);
  return out;
}

// ------------------------------------------------------------------ the search

export interface Search {
  /** Name of the room behind the exit, or id of a thing to reach (a drop, a brazier, an eye). Without it: the first exit. */
  to?: string;
  from?: { x: number; y: number };
  /** Give up after so many seconds. */
  seconds?: number;
  /** She must arrive without ever dying (always true); steps of the hand between two decisions. */
  beat?: number;
}
export interface Found { ok: boolean; hand: Hand; seconds: number; looked: number; took: number; closest: { x: number; y: number; left: number } }

interface Node { m: Moment; g: number; f: number; up: number; h: Hand[number][] }

/** Looks roughly first, which is quick and often enough, then more and more closely. */
export function search(room: RoomSpec, how: Search = {}): Found {
  const all = how.seconds ?? 45, t0 = performance.now();
  let looked = 0, best: Found | null = null;
  for (const [grain, beat] of how.beat ? [[1, how.beat]] : [[0.5, 12], [0.75, 9], [1, 9], [1.6, 6]]) {
    const left = all - (performance.now() - t0) / 1000;
    if (left < 0.2) break;
    const f = look(room, how, grain, beat, grain < 1.6 ? left * (grain < 1 ? 0.35 : 0.7) : left);
    looked += f.looked;
    if (!best || f.ok || f.closest.left < best.closest.left) best = f;
    if (f.ok) break;
  }
  return { ...best!, looked, took: (performance.now() - t0) / 1000 };
}

function look(room: RoomSpec, how: Search, grain: number, beat: number, seconds: number): Found {
  const t0 = performance.now(), limit = seconds * 1000;
  const w = createSim(room, how.from), mem = new Memory(w);
  const target = how.to === undefined ? undefined : w.things.find((t) => t.id === how.to);
  const exit = target ? undefined : room.exits.find((e) => how.to === undefined || e.room === how.to);
  if (!target && !exit) throw new Error(`${room.id}: no exit or thing called ${how.to ?? '(none at all)'}`);
  const ends: [number, number][] = [];
  if (target) ends.push([Math.floor(target.x), Math.floor(target.y)]);
  else for (let k = Math.floor(exit!.from); k <= Math.floor(exit!.to); k++) ends.push(exit!.side === 'left' ? [0, k] : exit!.side === 'right' ? [w.cols - 1, k] : exit!.side === 'up' ? [k, 0] : [k, w.rows - 1]);
  const done = () => (target ? target.on && (target.kind !== 'brazier' || w.p.brazier === w.things.indexOf(target)) : w.leaving !== null && w.leaving.room === exit!.room);

  const doors = w.things.filter((t) => t.kind === 'door'), eyes = w.things.filter((t) => t.kind === 'receiver');
  const fields = new Map<string, Float32Array>();
  const cellAt = () => Math.max(0, Math.min(w.rows - 1, Math.floor(w.me.y))) * w.cols + Math.max(0, Math.min(w.cols - 1, Math.floor(w.me.x)));
  const left = (): number => {
    let key = '';
    for (const e of eyes) key += e.on ? '1' : '0';
    let f = fields.get(key), g = fields.get(key + 'x');
    if (!f) { f = flood(w, ends); fields.set(key, f); }
    const d = f[cellAt()];
    if (d < 1e5) return d;
    if (!g) { const asleep = eyes.filter((e) => !e.on); g = flood(w, bendSpots(w, asleep.length ? asleep : eyes)); fields.set(key + 'x', g); }
    // The way is shut: go and see about the light first.
    return 60 + 20 * eyes.filter((e) => !e.on).length + Math.min(g[cellAt()], 200);
  };
  const lively = w.things.map((t, i) => ({ t, i })).filter(({ t }) => t.kind === 'cart' || t.kind === 'platform' || t.kind === 'lamp' || (w.actors[w.things.indexOf(t)].mem && t.kind !== 'receiver' && t.kind !== 'prism'));
  const cellsSeen = new Map<Uint8Array, number>();
  const name = (m: Moment): string => {
    const me = w.me, p = w.p;
    let c = cellsSeen.get(m.cells); if (c === undefined) { c = cellsSeen.size; cellsSeen.set(m.cells, c); }
    let s = `${Math.round(me.x * 2 * grain)},${Math.round(me.y * 2 * grain)},${Math.round((me.vx / 3.5) * grain)},${Math.round((me.vy / 4) * grain)},${me.heat === 'hot' ? 1 : 0}${p.mode}${SIDES.indexOf(me.cling)}${me.grounded ? 1 : 0}${me.flung ? 1 : 0},${c}`;
    if (p.mode === Mode.Stretch) s += `:${Math.round(me.pull * 3)},${Math.round(p.aimX * 2)},${Math.round(p.aimY * 2)}`;
    if (me.heat === 'cold' && eyes.length) s += `;${Math.round(me.lookX)}${Math.round(me.lookY)}`;
    for (const d of doors) s += (d.data.open as number) > 0.9 ? 'o' : 'c';
    for (const e of eyes) s += e.on ? '1' : '0';
    for (const { t } of lively) { const near = Math.abs(t.x - me.x) < 7 && Math.abs(t.y - me.y) < 7; if (near) s += `|${Math.round(t.x)},${Math.round(t.y)}`; }
    return s;
  };

  // Let her settle, then look around.
  const nodes: Node[] = [];
  const first: Hand[number] = [24, 0, 0, 0];
  for (let k = 0; k < first[0]; k++) w.step(hold(first));
  if (done()) return { ok: true, hand: [first], seconds: first[0] / 120, looked: 1, took: 0, closest: { x: w.me.x, y: w.me.y, left: 0 } };
  const heap: number[] = [];
  const less = (a: number, b: number) => nodes[a].f < nodes[b].f;
  const push = (i: number) => { heap.push(i); let k = heap.length - 1; while (k > 0) { const q = (k - 1) >> 1; if (!less(heap[k], heap[q])) break; [heap[k], heap[q]] = [heap[q], heap[k]]; k = q; } };
  const pop = (): number => { const top = heap[0], end = heap.pop()!; if (heap.length) { heap[0] = end; let k = 0; for (;;) { let m = k; const a = 2 * k + 1, b = a + 1; if (a < heap.length && less(heap[a], heap[m])) m = a; if (b < heap.length && less(heap[b], heap[m])) m = b; if (m === k) break; [heap[k], heap[m]] = [heap[m], heap[k]]; k = m; } } return top; };
  const seen = new Set<string>();
  const start = mem.save(); seen.add(name(start));
  const closest = { x: w.me.x, y: w.me.y, left: left() };
  nodes.push({ m: start, g: first[0], f: 0, up: -1, h: [first] }); push(0);

  const acts: Hand[number][][] = [];
  const add = (x: number, y: number, keys: number, n = beat) => { acts.push(keys & 2 ? [[3, x, y, keys], [n - 3, x, y, keys & 1]] : [[n, x, y, keys]]); };
  let looked = 0;
  while (heap.length && performance.now() - t0 < limit) {
    const at = pop(), node = nodes[at];
    mem.load(node.m);
    looked++;
    acts.length = 0;
    const mode = w.p.mode, me = w.me, wasJump = w.p.wasJump, cold = me.heat === 'cold';
    if (mode === Mode.Stretch) {
      for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) if ((x || y) && !(me.cling === 'left' && x < 0) && !(me.cling === 'right' && x > 0) && !(me.cling === 'up' && y <= 0)) add(x, y, 0);
      if (me.pull > 0.15) { add(0, 0, 0); add(Math.sign(w.p.aimX), 0, 1); add(Math.sign(w.p.aimX), 0, 2); }
    } else if (mode === Mode.Cling) {
      for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) add(x, y, 0);
      if (!wasJump) for (let x = -1; x <= 1; x++) add(x, 0, 1);
      add(0, 0, 2);
    } else {
      const looks = me.inWater ? false : me.oozing || (!cold && !me.grounded) || (cold && w.things.some((t) => t.kind === 'beam' && t.data.bent));
      for (let x = -1; x <= 1; x++) {
        add(x, 0, 0); add(x, 0, 1); add(x, 0, 2);
        if (looks) { add(x, -1, 0); add(x, -1, 1); add(x, 1, 0); }
      }
    }
    for (const act of acts) {
      if (act !== acts[0]) mem.load(node.m);
      let steps = 0, end = false, dead = false;
      for (const h of act) { const i = hold(h); for (let k = 0; k < h[0] && !end; k++) { w.step(i); steps++; if (!w.me.alive) { dead = true; break; } if (done()) end = true; } if (dead || end) break; }
      if (dead) continue;
      if (end) {
        const hand: Hand = [];
        let rest = steps; const tail: Hand = [];
        for (const h of act) { const n = Math.min(rest, h[0]); if (n > 0) tail.push([n, h[1], h[2], h[3]]); rest -= n; }
        const line: Hand[] = [tail];
        for (let k = at; k >= 0; k = nodes[k].up) line.push(nodes[k].h);
        for (let k = line.length - 1; k >= 0; k--) for (const h of line[k]) { const q = hand[hand.length - 1]; if (q && q[1] === h[1] && q[2] === h[2] && q[3] === h[3]) q[0] += h[0]; else hand.push([...h]); }
        return { ok: true, hand, seconds: (node.g + steps) / 120, looked, took: (performance.now() - t0) / 1000, closest: { x: w.me.x, y: w.me.y, left: 0 } };
      }
      if (w.leaving) continue; // the wrong door
      const m = mem.save(), key = name(m);
      if (seen.has(key)) continue;
      seen.add(key);
      const d = left(), g = node.g + steps;
      if (d < closest.left) { closest.left = d; closest.x = w.me.x; closest.y = w.me.y; }
      nodes.push({ m, g, f: g / 120 + d * 0.28, up: at, h: act }); push(nodes.length - 1);
    }
    // What was looked at will not be loaded again: let go of it.
    node.m = undefined as unknown as Moment;
  }
  return { ok: false, hand: [], seconds: 0, looked, took: (performance.now() - t0) / 1000, closest };
}

/** The room with her path drawn on it: o hot, c cold, + where she turned. */
export function drawn(room: RoomSpec, hand: Hand, from?: { x: number; y: number }): string {
  const g = room.map.map((r) => r.split(''));
  let was = 'hot';
  replay(room, hand, from, (w) => {
    const c = Math.floor(w.me.x), r = Math.floor(w.me.y), t = w.me.heat !== was; was = w.me.heat;
    if (g[r]?.[c] !== undefined && (g[r][c] === '.' || t || g[r][c] === '~' || g[r][c] === '%')) g[r][c] = t ? '+' : w.me.heat === 'hot' ? 'o' : 'c';
  });
  return g.map((r) => r.join('')).join('\n');
}
