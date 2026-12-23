// The two faces of the world: when gravity turns over, so does the picture. Each look draws its own other side
// (the back of the set, the poster under the poster, the negative of the page); this file only says which side is
// up, and how far the turning has gone out from Nova. Drawing only: walls, dangers and timing never change.
//
// A trial for now: off everywhere in the game, switched on by the trial page (src/trial).

import type { GameSimulation } from '../simulation';

/** 0: gravity down, the side the game always had. 1: gravity up. */
export type Side = 0 | 1;

/** One turning on its way: everything nearer to (x, y) than its front shows `side`. */
export interface Wave {
  x: number;
  y: number;
  t0: number;
  side: Side;
  seed: number;
}

export interface Faces {
  /** The side shown where no wave has come yet. */
  base: Side;
  /** Oldest first: a later one covers those before it. */
  waves: Wave[];
  /** Every turning of the last second and a half, those that have arrived too: what it threw is still in the air. */
  thrown: Wave[];
}

/** Seconds a wave takes to reach the far corner of the screen. */
export const TURN = 0.46;

let on = false;
export const setTwoFaces = (v: boolean): void => {
  on = v;
};
export const twoFaces = (): boolean => on;

interface Kept extends Faces {
  t: number;
  serial: number;
}
const kept = new WeakMap<GameSimulation, Kept>();
const sideOf = (sim: GameSimulation): Side => (sim.player.gravDir < 0 ? 1 : 0);

/** The state of the picture this frame; null while the world has one face only. Call it once a frame. */
export function facesNow(sim: GameSimulation): Faces | null {
  if (!on) return null;
  const now = sim.worldTime;
  const side = sideOf(sim);
  let k = kept.get(sim);
  // A new try, a room loaded, a page left open: no wave, the right side at once.
  if (!k || now < k.t - 0.05 || now > k.t + 1.5) {
    k = { base: side, waves: [], thrown: [], t: now, serial: k?.serial ?? 0 };
    kept.set(sim, k);
  }
  k.t = now;
  const last = k.waves[k.waves.length - 1];
  if (side !== (last ? last.side : k.base)) {
    // Down again to where she comes back after a fall: the picture goes back with her, nothing is thrown.
    const w: Wave = { x: sim.player.x, y: sim.player.y, t0: now, side, seed: ++k.serial };
    k.waves.push(w);
    if (!sim.celesteRespawn) k.thrown.push(w);
  }
  while (k.thrown.length && now - k.thrown[0].t0 > 1.5) k.thrown.shift();
  while (k.waves.length && now - k.waves[0].t0 >= TURN) k.base = k.waves.shift()!.side;
  return k;
}

/** How far a wave has gone, 0 to 1: it leaves fast and is never seen to hesitate. */
export const goneOf = (w: Wave, now: number): number => Math.max(0, Math.min(1, (now - w.t0) / TURN));

/** Its front, in world pixels: at 1 it has passed every corner of the view. */
export function frontOf(w: Wave, now: number, v: { x: number; y: number; w: number; h: number }): number {
  const far = Math.max(Math.hypot(w.x - v.x, w.y - v.y), Math.hypot(v.x + v.w - w.x, w.y - v.y), Math.hypot(w.x - v.x, v.y + v.h - w.y), Math.hypot(v.x + v.w - w.x, v.y + v.h - w.y));
  const u = goneOf(w, now);
  return 26 + (u * 0.72 + u * u * 0.28) * far * 1.12;
}

/** Side showing at a place, and the last wave gone over it. */
export const topSide = (f: Faces): Side => (f.waves.length ? f.waves[f.waves.length - 1].side : f.base);
