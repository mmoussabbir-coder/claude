// The grapple in precision rooms (older rooms keep their simpler anchor: see tryGrappleSnap in playerActions.ts).
// Methods of GameSimulation, attached to its prototype in ../simulation.ts.
//
// Two anchors, one button (C):
// - the hook (rotation 0) pulls Nova straight to it, then throws her past it, along the line of the rope: where
//   she stands when she fires decides where she is thrown. JUMP during the pull lets go early, same direction;
// - the swing anchor (rotation 1) holds her at the end of the rope: she swings, the rope as long as it was when
//   she fired. Left and right push the swing. JUMP (or C) lets go along the arrow; feet on the ground let go too.
//   Fast enough, the swing goes through cracked walls.
// Rules for both:
// - firing gives the dash back; a dash lets go, in the direction held;
// - the rope needs a clear line: a wall in the way, and it can't be fired; a wall that comes in the way cuts it;
// - an anchor works once per flight. It is ready again when she lands (or at the next try).
// An anchor with a travel distance (moveDist) slides on a rail; rotation 2 and 3 are the same two anchors,
// starting from the other end of the rail.

import { TILE_SIZE, TileType } from '../types';
import type { GameSimulation, GrappleNodeEntity, PlayerState } from '../simulation';
import { clamp } from './helpers';

/** Reach of the rope, for both anchors. */
export const GRAPPLE_RANGE = 290;
const PULL_SPEED = 760;
/** Speed at which the hook throws her past it. */
const THROW_SPEED = 600;
/** Upward help of a throw, and the least she rises after a level one. */
const THROW_LIFT = 140;
const THROW_MIN_RISE = 300;
/** A pull steeper than this toward the ground throws her down. */
const DIVE = 0.4;
/** Speed of an anchor on its rail: there and back in 4 seconds. */
export const ANCHOR_RAIL_SPEED = Math.PI / 2;
/** Seconds C pressed too early (out of reach) is remembered. */
const GRAB_BUFFER = 0.13;

/** Shortest rope of the swing anchor. */
export const ROPE_MIN = 100;
const SWING_GRAVITY = 2050;
const SWING_PUSH = 620;
export const SWING_MAX = 820;
const SWING_LIFT = 90;
/** Speed from which a swing breaks cracked walls. */
const WRECK_SPEED = 420;

export interface GrappleState {
  nodeId: string;
  x: number;
  y: number;
  timer: number;
  dirX: number;
  dirY: number;
  /** Set on a swing anchor: the rope, and the speed along the arc (positive = clockwise on screen). */
  swing?: { len: number; speed: number; time: number; tx: number; ty: number; blocked: number };
}

export function isSwingAnchor(gn: GrappleNodeEntity): boolean {
  return (gn.rotation & 1) === 1;
}

/** The anchor C would fire at now: the nearest ready one in clear view, those in front of her first. */
export function grappleTarget(this: GameSimulation, p: PlayerState): GrappleNodeEntity | null {
  if (this.grappleNodes.length === 0) return null;
  let best: GrappleNodeEntity | null = null;
  let bestScore = Infinity;
  for (const gn of this.grappleNodes) {
    const dx = gn.x - p.x;
    const d = Math.hypot(dx, gn.y - p.y);
    if (d > GRAPPLE_RANGE || d <= 24 || p.grappleSpent.includes(gn.id)) continue;
    const score = d + (Math.abs(dx) > 48 && Math.sign(dx) !== p.facing ? 110 : 0);
    if (score >= bestScore || !this.hasLineOfSight(p.x, p.y, gn.x, gn.y)) continue;
    best = gn;
    bestScore = score;
  }
  return best;
}

/** C in a precision room. True if the rope caught, or if she let go of a swing. */
export function triggerGrapple(this: GameSimulation, p: PlayerState): boolean {
  if (this.grappleNodes.length === 0 || this.outcome !== 'none') return false;
  if (p.grappleActive) {
    if (p.grappleActive.swing) p.jumpBuf = Math.max(p.jumpBuf, 0.05);
    return true;
  }
  p.grappleBuf = GRAB_BUFFER;
  return this.tryGrab(p);
}

export function tryGrab(this: GameSimulation, p: PlayerState): boolean {
  if (p.grappleActive || p.orbit || p.teslaSurf || p.inDreamBlock || p.bubbleRespawn || this.celesteRespawn) return false;
  const gn = this.grappleTarget(p);
  if (!gn) return false;
  const dx = gn.x - p.x;
  const dy = gn.y - p.y;
  const d = Math.hypot(dx, dy) || 1;
  const g: GrappleState = { nodeId: gn.id, x: gn.x, y: gn.y, timer: clamp(d / PULL_SPEED + 0.08, 0.14, 0.46), dirX: dx / d, dirY: dy / d };
  if (isSwingAnchor(gn)) {
    // Tangent, clockwise on screen: (-ry, rx) / d, with r from the anchor to her.
    const along = (dy * p.vx - dx * p.vy) / d;
    const speed = Math.min(Math.hypot(p.vx, p.vy), 640);
    // Most of her speed goes into the swing, whatever its direction was; hanging still, she starts by falling.
    const kept = Math.abs(along) * 0.45 + speed * 0.55;
    g.swing = {
      // From the ground, the rope is a little short, so it lifts her off her feet.
      len: Math.max(ROPE_MIN, d - (p.grounded ? 34 : 0)),
      speed: Math.abs(along) > 30 ? Math.sign(along) * kept : 0,
      time: 0,
      tx: p.x,
      ty: p.y,
      blocked: 0,
    };
  }
  p.grappleActive = g;
  p.grappleBuf = 0;
  gn.activeFlash = 0.45;
  p.dashTimer = 0;
  p.jumpBuf = 0;
  p.slamming = false;
  p.grounded = false;
  p.coyote = 0;
  p.wallCoyoteTimer = 0;
  p.wallSlideDir = 0;
  p.lastWallJumpDir = 0;
  p.bounceLockTimer = 0;
  p.airMomentumTimer = 0;
  p.glueJump = false;
  this.refillDash(true, p);
  p.airJumpsLeft = this.level.abilities.doubleJump ? 1 : 0;
  this.audio?.grappleSnap();
  const color = g.swing ? '#57d2ff' : '#f59e0b';
  this.addShockwave(gn.x, gn.y, 72, color, 420);
  this.spawnParticles(gn.x, gn.y, 14, color, 190, 0.32, 3.2, 0, 'spark');
  return true;
}

function letGo(sim: GameSimulation, p: PlayerState): void {
  const g = p.grappleActive;
  if (!g) return;
  p.grappleSpent.push(g.nodeId);
  p.grappleActive = null;
}

function thrown(sim: GameSimulation, p: PlayerState, color: string): void {
  p.jumpBuf = 0;
  p.grounded = false;
  p.airMomentumTimer = 0.8;
  p.bounceLockTimer = 0.34;
  if (Math.abs(p.vx) > 40) p.facing = p.vx > 0 ? 1 : -1;
  letGo(sim, p);
  sim.applySquash(0.78, 1.28, p);
  sim.audio?.grappleRelease();
  sim.addShockwave(p.x, p.y, 62, color, 420);
  sim.spawnParticles(p.x, p.y, 12, color, 200, 0.32, 3, 0, 'spark');
}

/** Moves a player on the rope. False when she is on none (any more): the usual movement applies. */
export function stepGrapple(this: GameSimulation, p: PlayerState, dt: number, ix: number): boolean {
  if (!this.level.precision || this.grappleNodes.length === 0) return false;
  if (!p.grappleActive && p.grappleBuf > 0) {
    p.grappleBuf -= dt;
    this.tryGrab(p);
  }
  const g = p.grappleActive;
  if (!g) return false;
  const node = this.grappleNodes.find((n) => n.id === g.nodeId);
  if (!node) {
    letGo(this, p);
    return false;
  }
  if (p.dashTimer > 0 || p.slamming) {
    letGo(this, p);
    this.audio?.grappleRelease();
    return false;
  }
  const nodeVx = dt > 0 ? (node.x - g.x) / dt : 0;
  g.x = node.x;
  g.y = node.y;

  if (!g.swing) {
    g.timer -= dt;
    const dx = g.x - p.x;
    const dy = g.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 26 && g.timer > 0 && p.jumpBuf <= 0) {
      g.dirX = dx / d;
      g.dirY = dy / d;
      p.vx = g.dirX * PULL_SPEED;
      p.vy = g.dirY * PULL_SPEED;
      p.grounded = false;
      if (Math.abs(g.dirX) > 0.1) p.facing = g.dirX > 0 ? 1 : -1;
      return true;
    }
    const down = g.dirY * p.gravDir;
    p.vx = g.dirX * THROW_SPEED;
    p.vy = p.gravDir * (down > DIVE ? down * THROW_SPEED : Math.min(-THROW_MIN_RISE, down * THROW_SPEED - THROW_LIFT));
    thrown(this, p, '#f59e0b');
    return true;
  }

  const s = g.swing;
  s.time += dt;
  const rx = p.x - g.x;
  const ry = p.y - g.y;
  const d = Math.hypot(rx, ry) || 1;
  // Tangent, clockwise on screen.
  const tx = -ry / d;
  const ty = rx / d;
  if (p.jumpBuf > 0 && this.outcome === 'none') {
    p.vx = tx * s.speed + clamp(nodeVx, -260, 260);
    p.vy = ty * s.speed - SWING_LIFT * p.gravDir;
    thrown(this, p, '#57d2ff');
    return true;
  }
  if (!this.hasLineOfSight(p.x, p.y, g.x, g.y)) {
    p.vx = tx * s.speed;
    p.vy = ty * s.speed;
    letGo(this, p);
    this.audio?.grappleRelease();
    return false;
  }
  s.speed += (SWING_GRAVITY * p.gravDir * ty + ix * SWING_PUSH * tx) * dt;
  s.speed *= Math.pow(0.9, dt);
  s.speed = clamp(s.speed, -SWING_MAX, SWING_MAX);
  const radius = d + clamp(s.len - d, -300 * dt, 300 * dt);
  const angle = Math.atan2(ry, rx) + (s.speed * dt) / Math.max(60, radius);
  s.tx = g.x + Math.cos(angle) * radius;
  s.ty = g.y + Math.sin(angle) * radius;
  if (dt > 0) {
    p.vx = (s.tx - p.x) / dt;
    p.vy = (s.ty - p.y) / dt;
  }
  p.grounded = false;
  if (Math.abs(p.vx) > 60) p.facing = p.vx > 0 ? 1 : -1;
  return true;
}

/** After the walls have had their say: the ground takes her off the rope, a wall sends the swing back. */
export function settleGrapple(this: GameSimulation, p: PlayerState, launched: boolean): void {
  if (!this.level.precision) return;
  const g = p.grappleActive;
  if (g?.swing) {
    const s = g.swing;
    const off = Math.hypot(p.x - s.tx, p.y - s.ty);
    if (launched || off > TILE_SIZE) letGo(this, p);
    else if (p.grounded && s.time > 0.12) letGo(this, p);
    else {
      p.grounded = false;
      if (off > 1.5) {
        s.blocked++;
        if (Math.abs(s.speed) > WRECK_SPEED && this.wreck(s.tx, s.ty)) s.blocked = 0;
        else if (s.blocked > 14) letGo(this, p);
        else if (s.blocked === 1) {
          if (Math.abs(s.speed) > 120) this.spawnParticles(p.x, p.y, 8, '#ffffff', 150, 0.24, 2.6, 0, 'spark');
          s.speed *= -0.35;
        }
      } else s.blocked = 0;
    }
  } else if (g && launched) letGo(this, p);
  if (p.grounded && !p.grappleActive && p.grappleSpent.length) p.grappleSpent.length = 0;
}

/** A fast swing goes through cracked walls: breaks the ones it touches at a spot. True if there were any. */
export function wreck(this: GameSimulation, x: number, y: number): boolean {
  const reach = 30;
  let broken = false;
  for (let r = Math.floor((y - reach) / TILE_SIZE); r <= Math.floor((y + reach) / TILE_SIZE); r++)
    for (let c = Math.floor((x - reach) / TILE_SIZE); c <= Math.floor((x + reach) / TILE_SIZE); c++) {
      if (this.tiles[r]?.[c] !== TileType.CRACK) continue;
      this.shatterCrackTile(c, r);
      broken = true;
    }
  return broken;
}

/** After a death: no rope, every anchor ready. */
export function resetGrapple(this: GameSimulation, p: PlayerState): void {
  p.grappleActive = null;
  p.grappleSpent.length = 0;
  p.grappleBuf = 0;
}

/** Anchors on a rail: same clock for all, so that a room can count on them. */
export function moveAnchors(this: GameSimulation): void {
  for (const gn of this.grappleNodes) {
    if (gn.amp) gn.x = gn.baseX + Math.sin(this.worldTime * gn.speed) * gn.amp * (gn.rotation & 2 ? -1 : 1);
  }
}
