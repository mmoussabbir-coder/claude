// Room solver: proves that a precision room can be finished, by playing it with the real engine.
//
// It explores short input "moves" (run, jump, dash in 8 directions, flip gravity, steer on a Tesla wire) from the room's
// entrance, copying the whole simulation at each branch, and stops when Nova reaches the room's exit
// opening. A best-first search ranks states by how close they are to the exit; states that look the
// same (position, speed, dash, gravity, switches, timers) are only explored once. Randomness is made
// deterministic so that the path found can be replayed exactly from a fresh start.

import { GameSimulation, type InputState } from './simulation';
import { compileWorldToContinuousPlayfield } from './worldSchema';
import { roomSpawnPoint } from './chapterStats';
import { aimOf } from './simulation/duels';
import { TILE_SIZE, TileType, type LevelAbilities, type LevelData, type WorldData, type WorldRoom } from './types';
import { isPortalTile, levelPortalNetwork } from './portals';

const IDLE: InputState = { left: false, right: false, up: false, down: false, jumpHeld: false, dashHeld: false, magnetAttract: false, magnetRepel: false };

export interface SolverMove {
  /** -1 left, 0 none, 1 right. */
  dx: -1 | 0 | 1;
  /** Vertical aim for a dash: -1 up, 0 none, 1 down. */
  dy: -1 | 0 | 1;
  jump: 'press' | 'hold' | 'none';
  dash: boolean;
  flip: boolean;
  frames: number;
  /** Frames the jump button stays held (default: all of them, or none for jump 'none'). */
  holdFrames?: number;
  /** Press Cryo Freeze [E] at the start of the move. */
  freeze?: boolean;
  /** Press the grapple [C] at the start of the move. */
  grab?: boolean;
}

export interface SolveResult {
  solved: boolean;
  moves: SolverMove[];
  /** Seconds of play in the path found. */
  seconds: number;
  explored: number;
  /** Furthest column reached (helps to see where a room blocks). */
  bestCol: number;
  bestRow: number;
  /** How many of the `via` spots were reached, when it failed. */
  far?: number;
  ms: number;
}

export interface SolveOptions {
  abilities: Partial<LevelAbilities>;
  /** Give up after this many expanded states. */
  maxNodes?: number;
  /**
   * Takes states close to one another for the same: a rougher search that gets much further in big open
   * rooms (long flights, falls), but may miss a narrow way through.
   */
  coarse?: boolean;
  /** Frames per move (60 fps). */
  frames?: number;
  /** Start with a gravity charge (as when arriving with one from the previous room). */
  gravCharge?: number;
  /** Row of the exit opening (default: any row of the last column). */
  exitRow?: number;
  /**
   * Where the room sits in the whole compiled world (its first column and row there). Moving platforms
   * take their phase from their world position, so this keeps their timing as in the real game.
   */
  worldCol0?: number;
  worldRow0?: number;
  /** The way through as its author sees it: spots (column, row, side, selector on, comes out of a portal) to reach one after the other. Guides the search. */
  via?: ReadonlyArray<readonly [number, number, (0 | 1 | null)?, (boolean | null)?, boolean?]>;
  /** Frames Nova waits at the entrance before the search starts (another arrival time). */
  startDelay?: number;
}

/* ------------------------------------------------------------- determinism */

let rngFrame = 0;
let rngCall = 0;
function deterministicRandom(): number {
  // Hash of (frame, call index): the same frame always draws the same numbers.
  let h = (rngFrame * 374761393 + rngCall++ * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/* ------------------------------------------------------------- deep copy */

// Shared between copies instead of copied: the audio engine, purely visual particles, and data that
// never changes while a room is played (the level description, wiring, rotations).
const SHARED_KEYS = new Set(['audio', 'particles', 'level', 'wires', 'rotations', 'roomIndexGrid', 'wireQueueBuf', 'powered', 'continuousRegions', 'entityOriginRoom']);

export function deepCopy<T>(value: T, seen = new Map<unknown, unknown>()): T {
  if (value === null || typeof value !== 'object') return value;
  if (seen.has(value)) return seen.get(value) as T;
  if (ArrayBuffer.isView(value)) {
    const copy = (value as unknown as { slice: () => unknown }).slice();
    seen.set(value, copy);
    return copy as T;
  }
  if (Array.isArray(value)) {
    const arr: unknown[] = new Array(value.length);
    seen.set(value, arr);
    for (let i = 0; i < value.length; i++) arr[i] = deepCopy(value[i], seen);
    return arr as T;
  }
  if (value instanceof Map) {
    const m = new Map();
    seen.set(value, m);
    for (const [k, v] of value) m.set(k, deepCopy(v, seen));
    return m as T;
  }
  if (value instanceof Set) {
    const s = new Set();
    seen.set(value, s);
    for (const v of value) s.add(deepCopy(v, seen));
    return s as T;
  }
  const out = Object.create(Object.getPrototypeOf(value));
  seen.set(value, out);
  for (const key of Object.keys(value as object)) {
    const v = (value as Record<string, unknown>)[key];
    out[key] = SHARED_KEYS.has(key) || typeof v === 'function' ? v : deepCopy(v, seen);
  }
  return out;
}

/* ------------------------------------------------------------- moves */

function movesFor(frames: number, canFlip: boolean, canSteer = false, canFreeze = false): SolverMove[] {
  const list: SolverMove[] = [];
  for (const dx of [1, 0, -1] as const) {
    // Whole jumps as single moves: a full jump to its apex, and a short hop.
    // (Releasing the button cuts a jump short, so the full jump holds it until the apex.)
    list.push({ dx, dy: 0, jump: 'press', dash: false, flip: false, frames: 34, holdFrames: 34 });
    list.push({ dx, dy: 0, jump: 'press', dash: false, flip: false, frames: 18, holdFrames: 12 });
    list.push({ dx, dy: 0, jump: 'press', dash: false, flip: false, frames: 12, holdFrames: 5 });
    list.push({ dx, dy: 0, jump: 'hold', dash: false, flip: false, frames });
    list.push({ dx, dy: 0, jump: 'none', dash: false, flip: false, frames });
    if (canFlip) list.push({ dx, dy: 0, jump: 'none', dash: false, flip: true, frames });
    // Cryo Freeze [E]: a press while walking or standing (pressing again during a freeze freezes again).
    if (canFreeze) list.push({ dx, dy: 0, jump: 'none', dash: false, flip: false, frames, freeze: true });
  }
  // Waiting half a second in one move: rooms with tempo blocks or lifts are often about the right moment,
  // and twenty short waits in a row rank too low for the search to reach them.
  list.push({ dx: 0, dy: 0, jump: 'none', dash: false, flip: false, frames: 30 });
  // On a Tesla wire, the held direction picks the branch at each junction (up / down without a dash).
  if (canSteer) for (const dx of [1, 0, -1] as const) for (const dy of [-1, 1] as const) list.push({ dx, dy, jump: 'none', dash: false, flip: false, frames });
  for (const dx of [1, 0, -1] as const) {
    for (const dy of [-1, 0, 1] as const) {
      if (dx === 0 && dy === 0) continue;
      list.push({ dx, dy, jump: 'none', dash: true, flip: false, frames });
    }
  }
  return list;
}

/** On a star: wait a little, let go by jumping (steering either way after), or by a dash. */
function orbitMoves(canFlip: boolean): SolverMove[] {
  const rest = { dy: 0, jump: 'none', dash: false, flip: false } as const;
  const list: SolverMove[] = [{ ...rest, dx: 0, frames: 3 }, { ...rest, dx: 0, frames: 12 }];
  for (const dx of [1, 0, -1] as const) {
    list.push({ ...rest, dx, jump: 'press', frames: 10 });
    for (const dy of [-1, 0, 1] as const) if (dx || dy) list.push({ ...rest, dx, dy, dash: true, frames: 11 });
  }
  if (canFlip) list.push({ ...rest, dx: 0, flip: true, frames: 3 });
  return list;
}

/** On a rope: push the swing or wait, let go by jumping, or by a dash. */
function ropeMoves(canFlip: boolean, swing: boolean): SolverMove[] {
  const rest = { dy: 0, jump: 'none', dash: false, flip: false } as const;
  const list: SolverMove[] = swing ? [{ ...rest, dx: 0, frames: 4 }, { ...rest, dx: 1, frames: 5 }, { ...rest, dx: -1, frames: 5 }, { ...rest, dx: 1, frames: 16 }, { ...rest, dx: -1, frames: 16 }] : [{ ...rest, dx: 0, frames: 3 }, { ...rest, dx: 1, frames: 12 }];
  for (const dx of [1, 0, -1] as const) {
    list.push({ ...rest, dx, jump: 'press', frames: 8 });
    for (const dy of [-1, 0, 1] as const) if (dx || dy) list.push({ ...rest, dx, dy, dash: true, frames: 11 });
  }
  if (canFlip) list.push({ ...rest, dx: 0, flip: true, frames: 4 });
  return list;
}

export function applyMove(sim: GameSimulation, move: SolverMove, frameRef: { f: number }, each?: (sim: GameSimulation) => void): boolean {
  const deaths = sim.deaths;
  const input: InputState = {
    ...IDLE,
    left: move.dx < 0,
    right: move.dx > 0,
    up: move.dy < 0,
    down: move.dy > 0,
    jumpHeld: move.jump !== 'none',
  };
  const holdFrames = move.holdFrames ?? (move.jump === 'none' ? 0 : move.frames);
  for (let i = 0; i < move.frames; i++) {
    rngFrame = frameRef.f++;
    rngCall = 0;
    input.jumpHeld = i < holdFrames;
    if (i === 0) {
      if (move.jump === 'press') sim.triggerJump(input);
      if (move.dash) sim.triggerDash({ ...input, dashHeld: true });
      if (move.flip) sim.triggerFlip();
      if (move.freeze) sim.triggerFreeze();
      if (move.grab) sim.triggerInteract();
    }
    sim.step(1 / 60, input);
    each?.(sim);
    if (sim.deaths !== deaths || sim.celesteRespawn) return false;
  }
  return true;
}

/* ------------------------------------------------------------- setup */

/** A world holding only this room, Nova at its entrance with the given powers. */
export function makeRoomSim(room: WorldRoom, opts: SolveOptions): GameSimulation {
  const level = JSON.parse(JSON.stringify(room.level));
  level.abilities = { ...level.abilities, ...opts.abilities };
  const world: WorldData = {
    id: 'solver',
    name: 'solver',
    startRoomId: level.id,
    startAbilities: { ...level.abilities },
    rooms: [{ level, worldCol: 0, worldRow: 0 }],
    cutscenes: [],
  };
  const compiled = compileWorldToContinuousPlayfield(world, null);
  compiled.level.abilities = { ...compiled.level.abilities, ...opts.abilities };
  // Story triggers would start cutscenes: the solver plays without them.
  compiled.level.entities = compiled.level.entities.filter((e) => e.kind !== 'story_trigger');
  const realRandom = Math.random;
  Math.random = deterministicRandom;
  try {
    const sim = new GameSimulation(compiled.level);
    sim.loadLevel(compiled.level, true, { worldMode: true, continuousWorld: compiled });
    const sp = roomSpawnPoint(room.level);
    sim.player.x = sp.x;
    sim.player.y = sp.y;
    sim.player.prevX = sp.x;
    sim.player.prevY = sp.y;
    if (opts.gravCharge) sim.player.gravCharge = opts.gravCharge;
    for (const pl of sim.platforms) {
      if (pl.ampX && !pl.ampY) pl.phase += (opts.worldCol0 ?? 0) * 0.4;
      else if (pl.ampY && !pl.ampX) pl.phase += (opts.worldRow0 ?? 0) * 0.4;
    }
    const idle = { ...IDLE };
    for (let i = 0; i < (opts.startDelay ?? 0); i++) {
      rngFrame = -1 - i;
      rngCall = 0;
      sim.step(1 / 60, idle);
    }
    return sim;
  } finally {
    Math.random = realRandom;
  }
}

function stateKey(sim: GameSimulation, timePhase: boolean, coarse = false): string {
  const [dx, dv] = coarse ? [20, 130] : [6, 50];
  const p = sim.player;
  const crystals = sim.dashCrystals.map((d) => (d.active ? 1 : 0)).join('');
  const crumbles = sim.crumbles.map((c) => c.state[0]).join('');
  // Which cracked walls are broken: a room where breaking one is a choice has different states after it.
  let cracks = 0;
  for (const idx of sim.brokenCrackCells) cracks = (cracks + Math.imul(idx + 1, 2654435761)) >>> 0;
  const phase = sim.duels.some((d) => d.on && !d.beaten) ? Math.floor(sim.worldTime * 5) : timePhase ? Math.floor(sim.elapsedTime / 0.2) % 40 : 0;
  return [
    Math.round(p.x / dx),
    Math.round(p.y / dx),
    Math.round(p.vx / dv),
    Math.round(p.vy / dv),
    p.grounded ? 1 : 0,
    p.airDashUsed ? 1 : 0,
    p.dashTimer > 0 ? 1 : 0,
    p.inDreamBlock ? 1 : 0,
    p.gravDir,
    p.gravCharge,
    sim.switchBlockOn ? 1 : 0,
    sim.worldSide,
    sim.zipTracks.map((z) => (z.sail ? Math.round((z.x + z.y) / 24) + z.state[0] : '')).join(''),
    sim.teslaSurf ? `t${sim.teslaSurf.dirX}${sim.teslaSurf.dirY}` : sim.teslaExitCd > 0 ? 'c' : '',
    crystals,
    crumbles,
    cracks,
    phase,
    // Ice: how long it lasts and how much of it there is.
    // Portals still recharging, the movement in memory, and broken glass.
    p.portalCd > 0 ? Object.entries(p.portalBusy ?? {}).filter(([, t]) => t > sim.worldTime).map(([k, t]) => `${k}${Math.ceil((t - sim.worldTime) * 4)}`).sort().join('/') : '',
    p.orbit ? `o${p.orbit.spin}${Math.round(p.orbit.speed / 60)}.${Math.floor(p.orbit.time * 1.5)}` : p.orbitCd > 0 ? 'oc' : '',
    p.grappleActive ? `g${p.grappleActive.nodeId}${p.grappleActive.swing ? Math.round(p.grappleActive.swing.speed / 70) : ''}` : '',
    p.grappleSpent.length ? p.grappleSpent.join('/') : '',
    sim.starDark.size ? [...sim.starDark].filter(([, t]) => t > sim.worldTime).map(([k, t]) => `${k}:${Math.ceil(t - sim.worldTime)}`).join('/') : '',
    p.kineticWave ? `k${Math.round(p.kineticWave.vx / 50)}.${Math.round(p.kineticWave.vy / 50)}.${Math.ceil(p.kineticWave.timer * 2)}` : '',
    // Only the glass within reach: every pattern of panes broken far behind her would be a new state.
    sim.glassBlocks.filter((g) => Math.abs(g.col * TILE_SIZE - p.x) < 3 * TILE_SIZE && Math.abs(g.row * TILE_SIZE - p.y) < 3 * TILE_SIZE).map((g) => g.state[1]).join(''),
    sim.critters.length ? sim.critters.filter((k) => Math.abs(k.x - p.x) < 9 * TILE_SIZE).map((k) => `${k.state[0]}${Math.round(k.x / 40)}.${Math.round(k.y / 40)}${k.kind === 'masque' && k.state === 'warn' ? Math.floor(k.t * 5) : k.kind === 'aiguille' && k.facing < 0 ? '-' : ''}`).join('/') : '',
    p.freezeTimer > 0 ? `f${Math.ceil(p.freezeTimer * 4)}.${p.frozenCells.size}` : p.freezeCd > 0 ? 'fc' : '',
  ].join(',');
}

/**
 * The search's compass: how many cells separate a spot from the exit, going around walls (physics
 * ignored), for each state of the selectors. When the exit is closed off in the current state, it
 * points to a selector whose strike opens the way (several in a row if the room chains them).
 *
 * Tesla wires make it two layers of the same grid: on foot (layer 0) and in the current (layer 1). Nova
 * goes into the current only at a node, and out of it anywhere the wire runs through open air (a jump,
 * or the end of the wire); in the current she follows the wire, through the rock too.
 */
export class DistanceFields {
  private cache = new Map<boolean, Float64Array>();
  /**
   * Cost of one cell of climbing on foot. In rooms with Tesla wires, climbing costs 5: Nova can't fly, so
   * the air beside a wall must not look like a way up when a wire climbs it (riding costs 1 per cell).
   */
  private upCost: number;
  private cells: number;
  /** For a portal's cell, the cells of the portals that lead to it. */
  private warps = new Map<number, number[]>();
  /**
   * Tesla rooms only: cells with ground at most 3 rows below (or on a wire). Crossing open air with no
   * ground under it costs 3 per cell, for the same reason: launches cross it, walking doesn't.
   */
  private support: Uint8Array | null = null;
  /** Rooms with stars: cells a star's launch reaches, where climbing is cheap. */
  private lift: Uint8Array | null = null;
  constructor(private level: LevelData, private exitRow?: number) {
    const tesla = level.tiles.some((row) => row.some((t) => t === TileType.TESLA_NODE));
    const stars: [number, number][] = [];
    level.tiles.forEach((row, r) => row.forEach((t, c) => t === TileType.STAR && stars.push([c, r])));
    // Anchors too: the rope reaches 4.5 cells, and throws a little further.
    for (const e of level.entities) if (e.kind === 'grapple_node') for (let k = -Math.ceil(e.moveDist ?? 0); k <= Math.ceil(e.moveDist ?? 0); k++) if (e.col + k >= 0 && e.col + k < level.cols) stars.push([e.col + k, e.row]);
    this.upCost = tesla || stars.length ? 5 : 1;
    // Portals: from a cell beside an exit portal, the way back leads to the portals that send there.
    const net = levelPortalNetwork(level);
    for (const node of net.nodes) {
      const dest = net.destinationOf(node);
      if (!dest) continue;
      const at = dest.row * level.cols + dest.col;
      this.warps.set(at, [...(this.warps.get(at) ?? []), node.row * level.cols + node.col]);
    }
    this.cells = level.cols * level.rows;
    if (stars.length) {
      this.lift = new Uint8Array(this.cells);
      for (const [c, r] of stars)
        for (let j = Math.max(0, r - 4); j <= Math.min(level.rows - 1, r + 3); j++)
          for (let i = Math.max(0, c - 4); i <= Math.min(level.cols - 1, c + 4); i++) this.lift[j * level.cols + i] = 1;
    }
    if (tesla || stars.length) {
      const open = new Set<number>([TileType.AIR, TileType.SPIKE, TileType.PLASMA, TileType.DREAM, TileType.TESLA_NODE, TileType.WATER, TileType.ANTIGRAV, TileType.LASER_GATE, TileType.STAR, TileType.KINETIC_MEM, TileType.GLASS]);
      this.support = new Uint8Array(this.cells);
      for (let r = 0; r < level.rows; r++)
        for (let c = 0; c < level.cols; c++) {
          let ok = this.wired(r, c) || !!this.lift?.[r * level.cols + c];
          for (let k = 1; k <= 3 && !ok && r + k < level.rows; k++) ok = !open.has(level.tiles[r + k][c]);
          this.support[r * level.cols + c] = ok ? 1 : 0;
        }
    }
  }

  private wired(r: number, c: number): boolean {
    return (this.level.wires?.[r]?.[c] ?? 0) !== 0 || this.level.tiles[r][c] === TileType.TESLA_NODE;
  }

  private passable(t: number, switchOn: boolean): boolean {
    if (t === TileType.SWITCH_A) return !switchOn;
    if (t === TileType.SWITCH_B) return switchOn;
    return (
      t === TileType.TESLA_NODE ||
      t === TileType.AIR ||
      t === TileType.ONEWAY ||
      t === TileType.CONVEY_L ||
      t === TileType.CONVEY_R ||
      t === TileType.BRIDGE_DECK ||
      t === TileType.ANTIGRAV ||
      t === TileType.BEAT_A ||
      t === TileType.BEAT_B ||
      t === TileType.FALL ||
      t === TileType.CRACK ||
      t === TileType.GLASS ||
      t === TileType.FACE_FRONT ||
      t === TileType.FACE_BACK ||
      t === TileType.CURTAIN ||
      t === TileType.SPIKE_FRONT ||
      t === TileType.SPIKE_BACK ||
      t === TileType.KINETIC_MEM ||
      t === TileType.STAR ||
      isPortalTile(t) ||
      t === TileType.DREAM
    );
  }

  /**
   * Distances from seed cells (on foot) that each start at their own cost (Dijkstra, integer costs), for
   * both layers: index i on foot, cells + i in the current.
   */
  private spread(switchOn: boolean, seeds: Map<number, number>): Float64Array {
    const { cols, rows, tiles } = this.level;
    const n = this.cells;
    const dist = new Float64Array(2 * n).fill(Infinity);
    const buckets: number[][] = [];
    const relax = (k: number, cost: number) => {
      if (cost >= dist[k]) return;
      dist[k] = cost;
      (buckets[cost] ??= []).push(k);
    };
    for (const [i, cost] of seeds) relax(i, cost);
    // The spread runs from the exit outwards: each step finds a state from which Nova reaches a known one.
    for (let cost = 0; cost < buckets.length; cost++) {
      for (const k of buckets[cost] ?? []) {
        if (dist[k] !== cost) continue;
        const onWire = k >= n;
        const i = onWire ? k - n : k;
        const c = i % cols;
        const r = (i - c) / cols;
        if (onWire) {
          // Into the current: a dash into the node, from the same cell on foot.
          if (tiles[r][c] === TileType.TESLA_NODE) relax(i, cost + 1);
        } else if (this.wired(r, c)) {
          // Out of the current into open air, anywhere along the wire.
          relax(n + i, cost + 1);
        }
        if (!onWire) for (const from of this.warps.get(i) ?? []) relax(from, cost + 1);
        for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nc = c + dc;
          const nr = r + dr;
          if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
          const j = nr * cols + nc;
          if (onWire) {
            // Along the wire, through the rock too.
            if (this.wired(nr, nc)) relax(n + j, cost + 1);
          } else if (this.passable(tiles[nr][nc], switchOn)) {
            // Nova goes from j to i, so dr = 1 means she climbs.
            relax(j, cost + (dr === 1 && !this.lift?.[i] ? this.upCost : this.support && !this.support[i] ? 3 : 1));
          }
        }
      }
    }
    return dist;
  }

  private build(): void {
    const { cols, rows, tiles, entities } = this.level;
    const exitSeeds = (on: boolean) => {
      const seeds = new Map<number, number>();
      const exitEnt = entities.find((e) => e.kind === 'exit');
      if (exitEnt) seeds.set(exitEnt.row * cols + exitEnt.col, 0);
      else {
        for (let r = 0; r < rows; r++) {
          if (this.exitRow !== undefined && Math.abs(r - this.exitRow) > 1) continue;
          if (this.passable(tiles[r][cols - 1], on)) seeds.set(r * cols + cols - 1, 0);
        }
      }
      return seeds;
    };
    // Cells from which a selector can be struck (next to one, open in both states).
    const strikeCells: number[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (tiles[r][c] !== TileType.SWITCH_TRIG) continue;
        for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nc = c + dc;
          const nr = r + dr;
          if (nc >= 0 && nr >= 0 && nc < cols && nr < rows) strikeCells.push(nr * cols + nc);
        }
      }
    }
    // Value iteration over the two states: striking a selector costs a detour (40 cells) and then
    // the distance left in the other state. Only selectors that lead somewhere attract the search.
    let on = this.spread(true, exitSeeds(true));
    let off = this.spread(false, exitSeeds(false));
    for (let iter = 0; iter < 4 && strikeCells.length; iter++) {
      const withStrikes = (state: boolean, other: Float64Array) => {
        const seeds = exitSeeds(state);
        for (const i of strikeCells) {
          if (!Number.isFinite(other[i])) continue;
          const cost = 40 + other[i];
          if (cost < (seeds.get(i) ?? Infinity)) seeds.set(i, cost);
        }
        return this.spread(state, seeds);
      };
      const nextOn = withStrikes(true, off);
      const nextOff = withStrikes(false, on);
      on = nextOn;
      off = nextOff;
    }
    this.cache.set(true, on);
    this.cache.set(false, off);
  }

  private field(switchOn: boolean): Float64Array {
    if (!this.cache.size) this.build();
    return this.cache.get(switchOn)!;
  }

  /** Distance to the exit from a spot, on foot or (onWire) riding the current. */
  distance(switchOn: boolean, col: number, row: number, onWire = false): number {
    const { cols, rows } = this.level;
    const c = Math.max(0, Math.min(cols - 1, Math.floor(col)));
    const r = Math.max(0, Math.min(rows - 1, Math.floor(row)));
    const d = this.field(switchOn)[(onWire ? this.cells : 0) + r * cols + c];
    return Number.isFinite(d) ? d : 200;
  }
}

/** Searches a path from the room's entrance to its exit opening (the last column). */
export function solveRoom(room: WorldRoom, opts: SolveOptions): SolveResult {
  const t0 = Date.now();
  const frames = opts.frames ?? 5;
  const maxNodes = opts.maxNodes ?? 60000;
  const level = room.level;
  const goalX = (level.cols - 0.7) * TILE_SIZE;
  const timePhase = level.tiles.some((row) => row.some((t) => t === 27 || t === 28)) || level.entities.some((e) => /plat_|turret|drone|pendulum/.test(e.kind) || (e.kind === 'grapple_node' && !!e.moveDist));
  const realRandom = Math.random;
  Math.random = deterministicRandom;
  try {
    const start = makeRoomSim(room, opts);
    const hasTesla = level.tiles.some((row) => row.some((t) => t === TileType.TESLA_NODE));
    const moves = movesFor(frames, !!opts.abilities.gravityFlip || !!opts.abilities.envers, hasTesla, !!opts.abilities.freeze);
    // F turns the world over (sides.ts): as many times as wanted, so turning is no progress in itself.
    const turns = !!opts.abilities.envers;
    const onStar = orbitMoves(!!opts.abilities.gravityFlip);
    const onHook = ropeMoves(!!opts.abilities.gravityFlip, false);
    const onSwing = ropeMoves(!!opts.abilities.gravityFlip, true);
    const grabs = ([1, 0, -1] as const).map((dx): SolverMove => ({ dx, dy: 0, jump: 'none', dash: false, flip: false, frames: 5, grab: true }));
    interface Node { sim: GameSimulation; path: SolverMove[]; frame: number; score: number; at: number }
    const open: Node[] = [];
    const push = (n: Node) => {
      // Binary heap on score (lower is better).
      open.push(n);
      let i = open.length - 1;
      while (i > 0) {
        const parent = (i - 1) >> 1;
        if (open[parent].score <= open[i].score) break;
        [open[parent], open[i]] = [open[i], open[parent]];
        i = parent;
      }
    };
    // Memory guard: every waiting state holds a whole copy of the game; keep only the most promising.
    const maxOpen = 12000;
    const trim = () => {
      if (open.length <= maxOpen) return;
      open.sort((x, y) => x.score - y.score);
      open.length = maxOpen / 2;
    };
    const pop = (): Node => {
      const top = open[0];
      const last = open.pop()!;
      if (open.length) {
        open[0] = last;
        let i = 0;
        for (;;) {
          const l = i * 2 + 1;
          const r = l + 1;
          let m = i;
          if (l < open.length && open[l].score < open[m].score) m = l;
          if (r < open.length && open[r].score < open[m].score) m = r;
          if (m === i) break;
          [open[m], open[i]] = [open[i], open[m]];
          i = m;
        }
      }
      return top;
    };
    const exitY = opts.exitRow !== undefined ? (opts.exitRow + 0.5) * TILE_SIZE : null;
    const fields = new DistanceFields(level, opts.exitRow);
    // A gravity charge is progress, in hand or spent: a flip is what lets Nova reach a ceiling or come back
    // down. So the score counts the charges held plus the flips made on the way: counting only the charge
    // in hand, every flip looked like a loss, and the search starved it for jumps that only seem close.
    // The weight is moderate: too high (20) and the search flips at once, the very trap of La Gravité Comptée.
    // A ride, and the launch just after it, also come first: otherwise the many jumps that only look
    // close (falling off a ledge toward the next node, doomed) starve the ride that really gets there.
    const duelScore = (sim: GameSimulation, path: SolverMove[]): number | null => {
      const d = sim.duels.find((q) => !q.beaten);
      if (!d) return null;
      const m = aimOf(sim, d);
      return path.length * 0.5 + (d.need - d.hits) * 90 + (m ? Math.max(0, Math.hypot(sim.player.x - m.x, sim.player.y - m.y) / TILE_SIZE - m.near) + (m.side < 2 && m.side !== sim.worldSide ? 1 : 0) : 0);
    };
    // Guided: tiles left to the next spot, then along all the others.
    const via = opts.via ?? [];
    const legs = via.map((v, i) => (i + 1 < via.length ? Math.abs(via[i + 1][0] - v[0]) + Math.abs(via[i + 1][1] - v[1]) + 4 : 0));
    const after = legs.map((_, i) => legs.slice(i).reduce((a, b) => a + b, 0));
    // Being above the next spot costs little: a flight goes over it before it lands.
    const height = (dy: number): number => (dy < 0 ? -dy * 0.25 : dy);
    const to = (sim: GameSimulation, v: readonly [number, number, ...unknown[]]): number => Math.abs((sim.player.x + sim.player.vx * 0.3) / TILE_SIZE - v[0] - 0.5) + height(sim.player.y / TILE_SIZE - v[1] - 0.5);
    // Until she is through the portal, what counts is its mouth, not where it leads.
    const span = (sim: GameSimulation, at: number): number => (via[at][4] && at > 0 ? Math.min(to(sim, via[at]), to(sim, via[at - 1]) + 1) : to(sim, via[at]));
    const passed = (sim: GameSimulation, at: number): number => {
      const v = via[at];
      if (!v) return at;
      const near = Math.abs(sim.player.x / TILE_SIZE - v[0] - 0.5) < 1.1 && Math.abs(sim.player.y / TILE_SIZE - v[1] - 0.5) < 1.1;
      return near && (v[2] == null || v[2] === sim.worldSide) && (v[3] == null || v[3] === sim.switchBlockOn) ? passed(sim, at + 1) : at;
    };
    const score = (sim: GameSimulation, path: SolverMove[], at = 0) =>
      duelScore(sim, path) ??
      (at < via.length ? path.length * 0.35 + 60 + after[at] + span(sim, at) + (via[at][2] != null && via[at][2] !== sim.worldSide ? 0.6 : 0) + (via[at][3] != null && via[at][3] !== sim.switchBlockOn ? 3 : 0) - (sim.player.orbit || sim.player.grappleActive ? 5 : 0) : null) ??
      path.length * 0.35 +
      fields.distance(sim.switchBlockOn, sim.player.x / TILE_SIZE, sim.player.y / TILE_SIZE, !!sim.teslaSurf) -
      (turns ? path.filter((m) => m.flip).length * -1.2 : (sim.player.gravCharge + path.filter((m) => m.flip).length) * 6) -
      (sim.teslaSurf ? 12 : sim.teslaExitCd > 0 ? 8 : 0) -
      // A movement held in memory is worth a detour: it is what the next memory block plays back.
      (sim.player.kineticWave ? 6 : 0) -
      // On a rope, the way on is often to swing back first.
      (sim.player.grappleActive ? 6 : 0);
    const seen = new Set<string>([stateKey(start, timePhase, opts.coarse)]);
    push({ sim: start, path: [], frame: 0, score: score(start, []), at: 0 });
    let explored = 0;
    let bestCol = 0;
    let bestRow = 0;
    let far = 0;
    while (open.length && explored < maxNodes) {
      const node = pop();
      explored++;
      const pl = node.sim.player;
      const choice = pl.orbit ? onStar : pl.grappleActive ? (pl.grappleActive.swing ? onSwing : onHook) : node.sim.grappleTarget(pl) ? [...moves, ...grabs] : moves;
      for (const move of choice) {
        const p = node.sim.player;
        if (move.dash && (p.airDashUsed || p.dashCd > 0) && !p.grounded) continue;
        if (move.flip && !turns && p.gravCharge < 1) continue;
        const sim = deepCopy(node.sim);
        const frameRef = { f: node.frame };
        if (!applyMove(sim, move, frameRef)) continue;
        const col = sim.player.x / TILE_SIZE;
        if (col > bestCol) {
          bestCol = col;
          bestRow = sim.player.y / TILE_SIZE;
        }
        const path = [...node.path, move];
        if (sim.outcome === 'victory' || (sim.player.x >= goalX && (exitY === null || Math.abs(sim.player.y - exitY) < TILE_SIZE * 1.5))) {
          return { solved: true, moves: path, seconds: frameRef.f / 60, explored, bestCol, bestRow, ms: Date.now() - t0 };
        }
        const at = passed(sim, node.at);
        const key = stateKey(sim, timePhase, opts.coarse) + (via.length ? `v${at}` : '');
        if (seen.has(key)) continue;
        seen.add(key);
        push({ sim, path, frame: frameRef.f, score: score(sim, path, at), at });
        if (at > far) far = at;
      }
      trim();
    }
    return { solved: false, moves: [], seconds: 0, explored, bestCol, bestRow, far, ms: Date.now() - t0 };
  } finally {
    Math.random = realRandom;
  }
}

export interface SolutionTrace {
  reached: boolean;
  switchToggles: number;
  beltFrames: number;
  platformFrames: number;
  dashes: number;
  flips: number;
  crystals: number;
  springs: number;
  /** Dream blocks crossed (entered while dashing). */
  dreams: number;
  /** Turbo arrow launches. */
  arrows: number;
  /** Rides on a Tesla wire (entered with a dash into a node). */
  teslaRides: number;
  /** Frames standing on Mag-Grip. */
  glueFrames: number;
  /** Times the grapple caught an anchor. */
  ropes: number;
  /** Cracked-wall cells broken along the path. */
  cracks: number;
  /** Frame of the first selector toggle, and of the first cracked cell broken (-1: never). */
  firstSwitchFrame: number;
  firstCrackFrame: number;
}

/** True if a tile of this type is in the 3×3 cells around Nova (a spring launch happens on its contact). */
function nearTile(sim: GameSimulation, type: TileType): boolean {
  const c0 = Math.floor(sim.player.x / TILE_SIZE);
  const r0 = Math.floor(sim.player.y / TILE_SIZE);
  for (let r = r0 - 1; r <= r0 + 1; r++) for (let c = c0 - 1; c <= c0 + 1; c++) if (sim.tiles[r]?.[c] === type) return true;
  return false;
}

/** Replays a path and reports which mechanics it really used (to catch rooms that can be skipped around). */
export function traceSolution(room: WorldRoom, opts: SolveOptions, moves: SolverMove[]): SolutionTrace {
  const realRandom = Math.random;
  Math.random = deterministicRandom;
  try {
    const sim = makeRoomSim(room, opts);
    const trace: SolutionTrace = { reached: false, switchToggles: 0, beltFrames: 0, platformFrames: 0, dashes: 0, flips: 0, crystals: 0, springs: 0, dreams: 0, arrows: 0, teslaRides: 0, glueFrames: 0, ropes: 0, cracks: 0, firstSwitchFrame: -1, firstCrackFrame: -1 };
    let f = 0;
    for (const move of moves) {
      const input: InputState = { ...IDLE, left: move.dx < 0, right: move.dx > 0, up: move.dy < 0, down: move.dy > 0 };
      const holdFrames = move.holdFrames ?? (move.jump === 'none' ? 0 : move.frames);
      for (let i = 0; i < move.frames; i++) {
        rngFrame = f++;
        rngCall = 0;
        input.jumpHeld = i < holdFrames;
        const p = sim.player;
        const before = { sw: sim.switchBlockOn, cracks: sim.brokenCrackCells.size, grav: p.gravDir, dash: p.dashTimer, vy: p.vy, dream: p.inDreamBlock, bumperCd: p.bumperCd, tesla: !!sim.teslaSurf, rope: p.grappleActive?.nodeId ?? '', crystals: sim.dashCrystals.filter((d) => d.active).length };
        if (i === 0) {
          if (move.jump === 'press') sim.triggerJump(input);
          if (move.dash) sim.triggerDash({ ...input, dashHeld: true });
          if (move.flip) sim.triggerFlip();
          if (move.freeze) sim.triggerFreeze();
          if (move.grab) sim.triggerInteract();
        }
        sim.step(1 / 60, input);
        if (sim.switchBlockOn !== before.sw) {
          trace.switchToggles++;
          if (trace.firstSwitchFrame < 0) trace.firstSwitchFrame = f - 1;
        }
        if (sim.brokenCrackCells.size > before.cracks) {
          trace.cracks += sim.brokenCrackCells.size - before.cracks;
          if (trace.firstCrackFrame < 0) trace.firstCrackFrame = f - 1;
        }
        if (p.gravDir !== before.grav) trace.flips++;
        if (before.dash <= 0 && p.dashTimer > 0) trace.dashes++;
        if (sim.dashCrystals.filter((d) => d.active).length < before.crystals) trace.crystals++;
        if (p.vy * p.gravDir <= -900 && before.vy * p.gravDir > -900 && nearTile(sim, TileType.BOUNCE)) trace.springs++;
        if (!before.dream && p.inDreamBlock) trace.dreams++;
        if (before.bumperCd <= 0 && p.bumperCd > 0) trace.arrows++;
        if (!before.tesla && sim.teslaSurf) trace.teslaRides++;
        if (p.grappleActive && p.grappleActive.nodeId !== before.rope) trace.ropes++;
        if (p.grounded && p.onSurface === 'sticky') trace.glueFrames++;
        if (p.grounded && p.underfootMaterial === 'conveyor') trace.beltFrames++;
        if (p.grounded && p.underfootMaterial === 'hover') trace.platformFrames++;
      }
    }
    trace.reached = sim.outcome === 'victory' || sim.player.x >= (room.level.cols - 0.7) * TILE_SIZE;
    return trace;
  } finally {
    Math.random = realRandom;
  }
}

export interface TimingTolerance {
  /** Share of the path's inputs that can come this many frames early or late and still win (0–1). */
  at2: number;
  at4: number;
}

/**
 * How forgiving a path is: each input in turn is pressed 2 (then 4) frames early and late, the rest of
 * the path unchanged, and the share of those variants that still reach the exit is returned. A room
 * whose path survives being 4 frames (1/15 s) off almost everywhere is lenient; one where most inputs
 * must be exact is demanding. The path is one the solver found, so this is a ceiling on difficulty:
 * a player may find a gentler line.
 */
export function timingTolerance(room: WorldRoom, opts: SolveOptions, moves: SolverMove[]): TimingTolerance {
  const share = (shift: number) => {
    let ok = 0;
    let total = 0;
    for (let i = 1; i < moves.length; i++) {
      for (const d of [-shift, shift]) {
        const prev = moves[i - 1];
        const frames = prev.frames + d;
        if (frames < 1) continue;
        const variant = moves.slice();
        variant[i - 1] = { ...prev, frames, holdFrames: prev.holdFrames === undefined ? undefined : Math.min(prev.holdFrames, frames) };
        total++;
        if (replayPath(room, opts, variant)) ok++;
      }
    }
    return total ? ok / total : 1;
  };
  return { at2: share(2), at4: share(4) };
}

/** Replays a path from a fresh start; true if it still reaches the exit (the path is real). `each` sees every frame. */
export function replayPath(room: WorldRoom, opts: SolveOptions, moves: SolverMove[], each?: (sim: GameSimulation) => void): boolean {
  const realRandom = Math.random;
  Math.random = deterministicRandom;
  try {
    const sim = makeRoomSim(room, opts);
    const frameRef = { f: 0 };
    for (const m of moves) if (!applyMove(sim, m, frameRef, each)) return false;
    return sim.outcome === 'victory' || sim.player.x >= (room.level.cols - 0.7) * TILE_SIZE;
  } finally {
    Math.random = realRandom;
  }
}
