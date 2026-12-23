// The small life of the theatre. Six of them, each answering something she does:
//   mite     comes to her light. A dash burns it, and gives the dash back.
//   sac      a sandbag on its wire (a rubber stamp, an ink bottle): it falls on whoever passes underneath.
//   ciseaux  scissors that run at her along their row, then stay stuck in the wall: a springboard.
//   pate     a blot that jumps when she jumps.
//   aiguille a needle that sews the set: three cells in front, three behind, and so on. It only pricks on its side.
//   masque   a face on each side. Whoever stays in front of it wakes it, and it bites; turn the set, it sleeps again.
// Each lives on one side of the set, or on both. From the other side it neither sees her nor touches her.
// Methods of GameSimulation, attached to its prototype in ../simulation.ts.

import { TILE_SIZE as T, TileType, type PlacedEntity } from '../types';
import type { GameSimulation, PlayerState } from '../simulation';

export type CritterKind = 'mite' | 'sac' | 'ciseaux' | 'pate' | 'aiguille' | 'masque';
export const CRITTERS: readonly CritterKind[] = ['mite', 'sac', 'ciseaux', 'pate', 'aiguille', 'masque'];
export const isCritter = (kind: string): kind is CritterKind => (CRITTERS as readonly string[]).includes(kind);

export interface Critter {
  id: string;
  kind: CritterKind;
  /** 0 in front, 1 behind, 2 on both sides. The needle goes from one to the other. */
  side: 0 | 1 | 2;
  /** The side it was given (needle), the side it is being looked at from (mask). */
  first: 0 | 1;
  hx: number;
  hy: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  /** home: waiting. warn: about to. act: at it. rest: harmless for a while. gone: burnt, back in a moment. */
  state: 'home' | 'warn' | 'act' | 'rest' | 'gone';
  /** Seconds in this state. */
  t: number;
  /** Something of its own to animate by. */
  seed: number;
  /** She was on the ground at the last step (blot). */
  stood: boolean;
}

const MITE_SEES = 6.5 * T;
const MITE_LEASH = 6 * T;
const MITE_SPEED = 2.5 * T;
export const MITE_BACK = 2.6;
const SAC_WARN = 0.2;
const SAC_REST = 0.8;
const SAC_LIFT = 2.4 * T;
const CUT_SEES = 11 * T;
const CUT_WARN = 0.42;
const CUT_SPEED = 11.5 * T;
export const CUT_STUCK = 1.5;
const CUT_BACK = 3.2 * T;
const CUT_SPRING = -920;
const BLOT_SEES = 9 * T;
const BLOT_UP = -960;
const BLOT_G = 2350;
const BLOT_CREEP = 0.9 * T;
/** Cells of one stitch, and how far the thread goes on each side of its place. */
export const STITCH = 3 * T;
const NEEDLE_RUN = 11 * T;
const NEEDLE_SPEED = 4.6 * T;
const NEEDLE_TURNS = 0.35;
const MASK_SEES = 7.5 * T;
/** Seconds in front of it before it bites. */
export const MASK_WAKES = 1.5;
const MASK_AIMS = 0.24;
const MASK_SPEED = 14 * T;
export const MASK_REACH = 7 * T;
const MASK_BACK = 8 * T;
/** Further than this from every player, nothing moves. */
const NEAR = 24 * T;

export function addCritter(this: GameSimulation, e: PlacedEntity): void {
  if (!isCritter(e.kind)) return;
  const x = (e.col + 0.5) * T;
  // The blot sits on the ground, the bag hangs from the top of its cell.
  const y = e.kind === 'pate' ? (e.row + 1) * T - 20 : e.kind === 'sac' ? e.row * T + 34 : (e.row + 0.5) * T;
  const first = e.face === 1 ? 1 : 0;
  this.critters.push({ id: e.id, kind: e.kind, side: e.kind === 'masque' ? 2 : e.kind === 'aiguille' ? first : e.face ?? 0, first, hx: x, hy: y, x, y, vx: 0, vy: 0, facing: 1, state: 'home', t: 0, seed: ((e.col * 7 + e.row * 13) % 10) / 10, stood: true });
}

const wall = (sim: GameSimulation, x: number, y: number): boolean => sim.isTileSolid(Math.floor(x / T), Math.floor(y / T));

/** Everybody goes home, at once: somebody fell. */
export function resetCritters(this: GameSimulation): void {
  for (const k of this.critters) Object.assign(k, { x: k.hx, y: k.hy, vx: 0, vy: 0, state: 'home', t: 0, stood: true, facing: 1, ...(k.kind === 'aiguille' ? { side: k.first } : {}) });
}

/** What stops a needle: not the blocks of one side only, it sews those too. */
function cloth(sim: GameSimulation, x: number, y: number): boolean {
  const t = sim.tiles?.[Math.floor(y / T)]?.[Math.floor(x / T)];
  return t !== TileType.FACE_FRONT && t !== TileType.FACE_BACK && wall(sim, x, y);
}

/** From where to where a needle sews: up to the first wall on each side. */
export function needleRun(sim: GameSimulation, k: Critter): readonly [number, number] {
  const end = (dir: 1 | -1): number => {
    let d = 0;
    while (d < NEEDLE_RUN && !cloth(sim, k.hx + dir * (d + T * 0.75), k.hy)) d += T / 4;
    return k.hx + dir * d;
  };
  return [end(-1), end(1)];
}
/** The side of the set on which it is, at that place of its row. */
export const needleSide = (k: Critter, x: number): 0 | 1 => ((k.first + Math.abs(Math.round((x - k.hx) / STITCH))) % 2) as 0 | 1;

export function updateCritters(this: GameSimulation, dt: number): void {
  if (!this.critters.length || this.celesteRespawn) return;
  if (this.wipes !== this.critterWipes) {
    this.critterWipes = this.wipes;
    this.resetCritters();
  }
  const living = this.livingPlayers();
  for (const k of this.critters) {
    const p = living.reduce<PlayerState | null>((a, q) => (!a || Math.hypot(q.x - k.x, q.y - k.y) < Math.hypot(a.x - k.x, a.y - k.y) ? q : a), null);
    if (!p || Math.hypot(p.x - k.hx, p.y - k.hy) > NEAR) continue;
    k.t += dt;
    const here = k.side === 2 || k.side === this.worldSide;
    if (k.kind === 'mite') mite(this, k, p, here, dt);
    else if (k.kind === 'sac') sac(this, k, p, here, dt);
    else if (k.kind === 'ciseaux') scissors(this, k, p, here, dt);
    else if (k.kind === 'aiguille') needle(this, k, dt);
    else if (k.kind === 'masque') mask(this, k, p, dt);
    else blot(this, k, p, here, dt);
    if (k.side !== 2 && k.side !== this.worldSide) continue;
    for (const q of living) touch(this, k, q);
  }
}

const go = (k: Critter, state: Critter['state']): void => {
  k.state = state;
  k.t = 0;
};

function mite(sim: GameSimulation, k: Critter, p: PlayerState, here: boolean, dt: number): void {
  if (k.state === 'gone') {
    if (k.t < MITE_BACK) return;
    Object.assign(k, { x: k.hx, y: k.hy, vx: 0, vy: 0 });
    go(k, 'home');
    return;
  }
  const d = Math.hypot(p.x - k.x, p.y - k.y);
  const sees = here && d < MITE_SEES && Math.hypot(p.x - k.hx, p.y - k.hy) < MITE_SEES + MITE_LEASH;
  if (sees !== (k.state === 'act')) {
    go(k, sees ? 'act' : 'home');
    if (sees) sim.audio?.lensAlign();
  }
  // To her light, or back to its place.
  let tx = sees ? p.x : k.hx;
  let ty = sees ? p.y - 6 : k.hy;
  const far = Math.hypot(tx - k.hx, ty - k.hy);
  if (far > MITE_LEASH) {
    tx = k.hx + ((tx - k.hx) / far) * MITE_LEASH;
    ty = k.hy + ((ty - k.hy) / far) * MITE_LEASH;
  }
  const dd = Math.hypot(tx - k.x, ty - k.y) || 1;
  const v = Math.min(sees ? MITE_SPEED * Math.min(1, k.t / 0.5) : MITE_SPEED * 0.8, dd * 3);
  const a = 1 - Math.exp(-dt * 5);
  k.vx += ((tx - k.x) / dd * v - k.vx) * a;
  k.vy += ((ty - k.y) / dd * v - k.vy) * a;
  const flutter = sim.worldTime * 7 + k.seed * 20;
  k.x += (k.vx + Math.cos(flutter * 0.7) * 46) * dt;
  k.y += (k.vy + Math.sin(flutter) * 82) * dt;
  if (Math.abs(k.vx) > 8) k.facing = k.vx < 0 ? -1 : 1;
}

function sac(sim: GameSimulation, k: Critter, p: PlayerState, here: boolean, dt: number): void {
  if (k.state === 'home') {
    if (here && Math.abs(p.x + p.vx * 0.12 - k.x) < T * 0.95 && p.y > k.y && p.y < k.y + T * 12) {
      let clear = true;
      for (let y = k.y + 40; y < p.y - 10 && clear; y += T / 2) clear = !wall(sim, k.x, y);
      if (clear) {
        go(k, 'warn');
        sim.audio?.crumbleShake();
      }
    }
  } else if (k.state === 'warn') {
    if (k.t >= SAC_WARN) go(k, 'act');
  } else if (k.state === 'act') {
    k.vy = Math.min(k.vy + 3600 * dt, 1500);
    k.y += k.vy * dt;
    const r = Math.floor((k.y + 32) / T);
    const under = sim.tiles[r]?.[Math.floor(k.x / T)];
    if (r >= sim.level.rows || wall(sim, k.x, k.y + 32) || sim.spikeUp(under ?? 0) || k.y > k.hy + T * 14) {
      k.y = r * T - 32;
      k.vy = 0;
      go(k, 'rest');
      sim.audio?.slamImpact();
      sim.trauma = Math.min(1, sim.trauma + 0.3);
      sim.spawnParticles(k.x, k.y + 28, 12, '#d9c49a', 170, 0.4, 3, -Math.PI / 2);
    }
  } else if (k.t > SAC_REST) {
    k.y = Math.max(k.hy, k.y - SAC_LIFT * dt);
    if (k.y <= k.hy) go(k, 'home');
  }
}

function scissors(sim: GameSimulation, k: Critter, p: PlayerState, here: boolean, dt: number): void {
  if (k.state === 'home') {
    const dx = p.x - k.x;
    if (!here || Math.abs(p.y - k.y) > T * 0.85 || Math.abs(dx) > CUT_SEES || k.t < 0.3) return;
    for (let x = T / 2; x < Math.abs(dx); x += T / 2) if (wall(sim, k.x + Math.sign(dx) * x, k.y)) return;
    k.facing = dx < 0 ? -1 : 1;
    go(k, 'warn');
    sim.audio?.cutterArm();
  } else if (k.state === 'warn') {
    if (k.t < CUT_WARN) return;
    go(k, 'act');
    sim.audio?.cutterSlash();
  } else if (k.state === 'act') {
    k.x += k.facing * CUT_SPEED * dt;
    if (wall(sim, k.x + k.facing * 40, k.y) || Math.abs(k.x - k.hx) > T * 18) {
      k.x = Math.abs(k.x - k.hx) > T * 18 ? k.x : k.facing > 0 ? Math.floor((k.x + 40) / T) * T - 34 : (Math.floor((k.x - 40) / T) + 1) * T + 34;
      go(k, 'rest');
      sim.audio?.pogoClang();
      sim.trauma = Math.min(1, sim.trauma + 0.28);
      sim.spawnParticles(k.x + k.facing * 34, k.y, 9, '#fff6e2', 200, 0.35, 3, 0);
    }
  } else if (k.state === 'rest') {
    if (k.t < CUT_STUCK) return;
    const dx = k.hx - k.x;
    k.facing = dx < 0 ? -1 : 1;
    k.x += Math.sign(dx) * Math.min(Math.abs(dx), CUT_BACK * dt);
    if (Math.abs(k.hx - k.x) < 1) go(k, 'home');
  }
}

function blot(sim: GameSimulation, k: Critter, p: PlayerState, here: boolean, dt: number): void {
  const stands = p.grounded;
  const sees = here && Math.abs(p.x - k.x) < BLOT_SEES && Math.abs(p.y - k.y) < T * 6;
  if (k.state !== 'act') {
    if (sees && k.stood && !stands && p.vy < -200) {
      k.vy = BLOT_UP;
      go(k, 'act');
      sim.audio?.bubblePop();
    } else if (sees && stands) {
      // It creeps towards her, no further than two and a half cells from its place, and not over an edge.
      const dx = p.x - k.x;
      const nx = k.x + Math.sign(dx) * Math.min(Math.abs(dx), BLOT_CREEP * dt);
      k.facing = dx < 0 ? -1 : 1;
      if (Math.abs(nx - k.hx) < T * 2.5 && wall(sim, nx + Math.sign(dx) * 22, k.hy + 30) && !wall(sim, nx + Math.sign(dx) * 26, k.hy)) k.x = nx;
    }
  } else {
    k.vy += BLOT_G * dt;
    k.y += k.vy * dt;
    if (k.vy < 0 && wall(sim, k.x, k.y - 24)) k.vy = 0;
    if (k.y >= k.hy) {
      k.y = k.hy;
      k.vy = 0;
      go(k, 'home');
      sim.spawnParticles(k.x, k.y + 16, 7, '#1b1216', 120, 0.3, 3, -Math.PI / 2);
    }
  }
  k.stood = stands;
}

function needle(sim: GameSimulation, k: Critter, dt: number): void {
  if (k.state === 'rest') {
    if (k.t < NEEDLE_TURNS) return;
    k.facing = k.facing > 0 ? -1 : 1;
    go(k, 'home');
  }
  const [a, b] = needleRun(sim, k);
  k.x += k.facing * NEEDLE_SPEED * dt;
  if (k.x >= b || k.x <= a) {
    k.x = Math.max(a, Math.min(b, k.x));
    go(k, 'rest');
  }
  const side = needleSide(k, k.x);
  if (side === k.side) return;
  k.side = side;
  sim.audio?.tubeSnap();
}

function mask(sim: GameSimulation, k: Critter, p: PlayerState, dt: number): void {
  const turned = k.first !== sim.worldSide;
  k.first = sim.worldSide === 1 ? 1 : 0;
  const dx = p.x - k.hx;
  const dy = p.y - k.hy;
  const d = Math.hypot(dx, dy) || 1;
  const sees = (): boolean => {
    if (d > MASK_SEES) return false;
    for (let u = T / 2; u < d - 20; u += T / 2) if (wall(sim, k.hx + (dx / d) * u, k.hy + (dy / d) * u)) return false;
    return true;
  };
  if (k.state === 'home') {
    if (k.t > 0.2 && sees()) go(k, 'warn');
  } else if (k.state === 'warn') {
    if (turned || !sees()) return go(k, 'home');
    if (k.t < MASK_WAKES - MASK_AIMS) {
      // The last quarter of a second, it has chosen: she can still step aside.
      k.vx = dx / d;
      k.vy = dy / d;
      k.facing = dx < 0 ? -1 : 1;
      if (k.t + dt >= MASK_WAKES - MASK_AIMS) sim.audio?.cutterArm();
    }
    if (k.t < MASK_WAKES) return;
    go(k, 'act');
    sim.audio?.cutterSlash();
  } else if (k.state === 'act') {
    k.x += k.vx * MASK_SPEED * dt;
    k.y += k.vy * MASK_SPEED * dt;
    if (turned || Math.hypot(k.x - k.hx, k.y - k.hy) > MASK_REACH || wall(sim, k.x + k.vx * 26, k.y + k.vy * 26)) go(k, 'rest');
  } else if (k.t > 0.3) {
    const bx = k.hx - k.x;
    const by = k.hy - k.y;
    const l = Math.hypot(bx, by);
    const step = MASK_BACK * dt;
    if (l <= step) {
      k.x = k.hx;
      k.y = k.hy;
      go(k, 'home');
    } else {
      k.x += (bx / l) * step;
      k.y += (by / l) * step;
    }
  }
}

export const HALF: Record<CritterKind, readonly [number, number]> = { aiguille: [40, 9], masque: [24, 27], mite: [17, 15], sac: [27, 30], ciseaux: [36, 17], pate: [23, 18] };

function touch(sim: GameSimulation, k: Critter, p: PlayerState): void {
  if (k.state === 'gone') return;
  const [w, h] = HALF[k.kind];
  if (Math.abs(p.x - k.x) > w + p.w / 2 - 5 || Math.abs(p.y - k.y) > h + p.h / 2 - 5) return;
  if (k.kind === 'mite') {
    if (p.dashTimer <= 0) return sim.damagePlayer(true, p);
    go(k, 'gone');
    p.airDashUsed = false;
    p.dashCd = Math.min(p.dashCd, 0.05);
    sim.hitstop = Math.max(sim.hitstop, 0.045);
    sim.addShockwave(k.x, k.y, 90, '#ffb43a', 420);
    sim.spawnParticles(k.x, k.y, 18, '#ff9a2e', 240, 0.5, 4, 0);
    sim.audio?.crystalRefill();
    return;
  }
  if (k.kind === 'sac' || k.kind === 'masque') {
    if (k.state === 'act') sim.damagePlayer(true, p);
    return;
  }
  if (k.kind === 'ciseaux') {
    // From above, while it is not running: a springboard.
    if (k.state !== 'act' && p.vy > 60 && p.y < k.y - 8) {
      p.vy = CUT_SPRING;
      p.grounded = false;
      p.airDashUsed = false;
      sim.audio?.bounce();
      sim.addShockwave(p.x, k.y - 10, 60, '#fff6e2', 300);
      return;
    }
    if (k.state === 'act') sim.damagePlayer(true, p);
    return;
  }
  sim.damagePlayer(true, p);
}
