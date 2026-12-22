// Stars (TileType.STAR): Nova is caught when she comes within reach in the air, and circles the star.
// Methods of GameSimulation, attached to its prototype in ../simulation.ts.
//
// The rules, all visible on screen:
// - the side she comes in from decides the way she turns, and her speed how fast (within limits);
// - JUMP lets go: she leaves straight ahead, along the arrow. DASH lets go too, in the direction held;
// - being caught gives the dash back;
// - a wall on the ring turns her round (a selector on the ring is struck, and turns her round);
// - spikes on the ring kill, as anywhere;
// - a star holds her for a while, then lets go by itself. A dying star (rotation 1) holds her for less than a
//   second, then goes dark for a few seconds, or until the next try.

import { TILE_SIZE, TileType } from '../types';
import type { GameSimulation, PlayerState } from '../simulation';
import { clamp } from './helpers';

/** Radius of the ring Nova circles on, and distance at which a star catches her. */
export const ORBIT_RADIUS = 104;
/** Speed on the ring: hers when she is caught, kept between these two. */
export const ORBIT_MIN_SPEED = 460;
export const ORBIT_MAX_SPEED = 640;
/** Letting go sends her off faster than she was turning. */
export const ORBIT_LAUNCH = 1.35;
/** Seconds a star holds her, and a dying star. */
export const ORBIT_HOLD = 2.6;
export const DYING_STAR_HOLD = 0.9;
/** Seconds a dying star stays dark once it has let go. */
export const DYING_STAR_DARK = 3.5;
/** The star she has just left does not catch her again before this. */
const SAME_STAR_CD = 0.45;

export interface OrbitState {
  /** The star: its cell (row × columns + column) and centre. */
  star: number;
  cx: number;
  cy: number;
  /** 1 = clockwise on screen, -1 = the other way. */
  spin: 1 | -1;
  speed: number;
  time: number;
  hold: number;
  dying: boolean;
  /** Where this step should take her on the ring: anywhere else means a wall stopped her. */
  tx: number;
  ty: number;
  /** Steps in a row against a wall. */
  blocked: number;
}

/** Whether the star of a cell is lit (dying stars go dark after use). */
export function isStarLit(this: GameSimulation, star: number): boolean {
  return (this.starDark.get(star) ?? 0) <= this.worldTime;
}

/** Catches a player who comes within reach of a star in the air. */
export function tryStarCatch(this: GameSimulation, p: PlayerState, dt: number): void {
  p.orbitCd = Math.max(0, p.orbitCd - dt);
  if (!this.hasStars || p.orbit || p.grounded || p.inDreamBlock || p.teslaSurf || p.grappleActive || p.bubbleRespawn || this.outcome !== 'none') return;
  const reach = 2;
  const pc = Math.floor(p.x / TILE_SIZE);
  const pr = Math.floor(p.y / TILE_SIZE);
  let best = -1;
  let bestD = ORBIT_RADIUS;
  for (let r = Math.max(0, pr - reach); r <= Math.min(this.level.rows - 1, pr + reach); r++) {
    for (let c = Math.max(0, pc - reach); c <= Math.min(this.level.cols - 1, pc + reach); c++) {
      if (this.tiles[r][c] !== TileType.STAR) continue;
      const star = r * this.level.cols + c;
      const cx = (c + 0.5) * TILE_SIZE;
      const cy = (r + 0.5) * TILE_SIZE;
      const d = Math.hypot(p.x - cx, p.y - cy);
      if (d > bestD || (p.orbitCd > 0 && star === p.lastStar) || !this.isStarLit(star) || !this.hasLineOfSight(cx, cy, p.x, p.y)) continue;
      best = star;
      bestD = d;
    }
  }
  if (best < 0) return;
  const col = best % this.level.cols;
  const row = Math.floor(best / this.level.cols);
  const cx = (col + 0.5) * TILE_SIZE;
  const cy = (row + 0.5) * TILE_SIZE;
  const cross = (p.x - cx) * p.vy - (p.y - cy) * p.vx;
  const dying = ((this.rotations[row]?.[col] ?? 0) & 3) === 1;
  p.orbit = {
    star: best,
    cx,
    cy,
    spin: Math.abs(cross) > 1 ? (cross > 0 ? 1 : -1) : p.facing,
    speed: clamp(Math.hypot(p.vx, p.vy), ORBIT_MIN_SPEED, ORBIT_MAX_SPEED),
    time: 0,
    hold: dying ? DYING_STAR_HOLD : ORBIT_HOLD,
    dying,
    tx: p.x,
    ty: p.y,
    blocked: 0,
  };
  p.dashTimer = 0;
  p.jumpBuf = 0;
  p.slamming = false;
  p.bounceLockTimer = 0;
  p.airMomentumTimer = 0;
  p.wallCoyoteTimer = 0;
  p.wallSlideDir = 0;
  p.lastWallJumpDir = 0;
  p.glueJump = false;
  p.coyote = 0;
  this.refillDash(true, p);
  this.audio?.starCatch(dying);
  this.addShockwave(cx, cy, ORBIT_RADIUS, dying ? '#fb923c' : '#e9d5ff', 420);
  this.spawnParticles(p.x, p.y, 12, dying ? '#fdba74' : '#e9d5ff', 170, 0.34, 3, 0, 'spark');
}

function leaveStar(sim: GameSimulation, p: PlayerState): void {
  const o = p.orbit;
  if (!o) return;
  p.lastStar = o.star;
  p.orbitCd = SAME_STAR_CD;
  p.orbit = null;
  if (o.dying) {
    sim.starDark.set(o.star, sim.worldTime + DYING_STAR_DARK);
    sim.spawnParticles(o.cx, o.cy, 18, '#fb923c', 240, 0.5, 3.6, 0, 'shard');
  }
}

/** Turns a held player one step along the ring. False when she is on no star (any more): the usual movement applies. */
export function stepOrbit(this: GameSimulation, p: PlayerState, dt: number): boolean {
  const o = p.orbit;
  if (!o) return false;
  if (p.dashTimer > 0 || p.slamming) {
    // A dash lets go in its own direction.
    leaveStar(this, p);
    this.audio?.starRelease();
    return false;
  }
  const rx = p.x - o.cx;
  const ry = p.y - o.cy;
  const angle = Math.atan2(ry, rx);
  o.time += dt;
  if ((p.jumpBuf > 0 && this.outcome === 'none') || o.time >= o.hold) {
    const v = o.speed * ORBIT_LAUNCH;
    p.vx = -Math.sin(angle) * o.spin * v;
    p.vy = Math.cos(angle) * o.spin * v;
    if (Math.abs(p.vx) > 40) p.facing = p.vx > 0 ? 1 : -1;
    p.jumpBuf = 0;
    p.grounded = false;
    p.airMomentumTimer = 0.8;
    p.bounceLockTimer = 0.4;
    p.airJumpsLeft = this.level.abilities.doubleJump ? 1 : 0;
    leaveStar(this, p);
    this.applySquash(0.78, 1.28, p);
    this.audio?.starRelease();
    this.addShockwave(p.x, p.y, 70, '#99f6e4', 440);
    this.spawnParticles(p.x, p.y, 14, '#99f6e4', 220, 0.34, 3.2, 0, 'spark');
    return true;
  }
  const d = Math.hypot(rx, ry);
  // Caught nearer than the ring, she drifts out to it.
  const radius = d + clamp(ORBIT_RADIUS - d, -260 * dt, 260 * dt);
  const next = angle + (o.spin * o.speed * dt) / Math.max(48, radius);
  o.tx = o.cx + Math.cos(next) * radius;
  o.ty = o.cy + Math.sin(next) * radius;
  if (dt > 0) {
    p.vx = (o.tx - p.x) / dt;
    p.vy = (o.ty - p.y) / dt;
  }
  p.grounded = false;
  if (Math.abs(p.vx) > 60) p.facing = p.vx > 0 ? 1 : -1;
  if (Math.floor((o.time * o.speed) / (Math.PI * ORBIT_RADIUS)) !== Math.floor(((o.time - dt) * o.speed) / (Math.PI * ORBIT_RADIUS))) {
    this.audio?.starTurn(o.time / o.hold);
  }
  return true;
}

/** After the walls have had their say: one on the ring turns her round; a spring or a portal takes her off it. */
export function settleOrbit(this: GameSimulation, p: PlayerState, launched: boolean): void {
  const o = p.orbit;
  if (!o) return;
  const off = Math.hypot(p.x - o.tx, p.y - o.ty);
  if (launched || off > TILE_SIZE) {
    leaveStar(this, p);
    return;
  }
  p.grounded = false;
  p.wallSlideDir = 0;
  p.wallCoyoteTimer = 0;
  if (off > 1.5) {
    o.blocked++;
    // Wedged between two walls: the star gives up.
    if (o.blocked > 6) return leaveStar(this, p);
    o.spin = o.spin === 1 ? -1 : 1;
    if (o.blocked === 1) {
      this.audio?.starTurn(0);
      this.spawnParticles(p.x, p.y, 8, '#ffffff', 150, 0.24, 2.6, 0, 'spark');
    }
  } else o.blocked = 0;
}

/** After a death: nobody on a ring, every star lit. */
export function resetStars(this: GameSimulation, p: PlayerState): void {
  p.orbit = null;
  p.orbitCd = 0;
  p.lastStar = -1;
  this.starDark.clear();
}
