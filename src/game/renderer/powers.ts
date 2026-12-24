// What abilities, devices and creatures show round themselves while they act: rings, beams, clocks, waves.
// The neon look draws these in worldPass.ts. The three printed looks each draw all of them in their own hand
// (encre/powers.ts, affiche/powers.ts, theatre/powers.ts); this file says when and where. The type below is the list:
// a look that forgets one does not compile.

import type { FriendlyHackBolt, GameSimulation, PlayerState } from '../simulation';
import type { EnemyShockwave } from '../simulation';
import { FREEZE_FLASH_TIME, FREEZE_RADIUS, FREEZE_WARN_TIME, TILE_SIZE as T } from '../types';
import type { GameStyle } from '../style';
import type { GravityRenderer } from '../renderer';
import { bobOf } from '../simulation/enemyAI/zones';
import { clamp } from './helpers';
import { markOf } from './players';
import { AFFICHE_POWERS } from './affiche/powers';
import { ENCRE_POWERS } from './encre/powers';
import { THEATRE_POWERS } from './theatre/powers';

type Ctx = CanvasRenderingContext2D;
export type Dir = 1 | -1;
export interface Spot { x: number; y: number }

/** `left` is always what remains of a delay, from 1 down to 0. `up` points away from the floor she stands on. */
export interface Powers {
  /** Somebody who is not there: the echo that holds a plate, the twin to swap with, the place to snap back to. */
  figure(c: Ctx, x: number, y: number, facing: Dir, grav: Dir, time: number): void;
  /** A small dial that empties. `last`: it is about to end. */
  clock(c: Ctx, x: number, y: number, left: number, last: boolean, time: number): void;
  /** A key to press, on what the look writes its keys on. */
  key(c: Ctx, x: number, y: number, label: string): void;
  /** This plate waits for somebody, and will wait a moment without her. */
  invite(c: Ctx, x: number, y: number, up: Dir, time: number): void;
  /** Two plates to hold together. */
  pair(c: Ctx, a: Spot, b: Spot, held: boolean, time: number): void;
  /** The curved track of a swinging platform, and the arm that carries it. */
  track(c: Ctx, x: number, y: number, r: number, a0: number, a1: number, at: Spot): void;
  /** Time runs slowly round her: a big dial of ticks. */
  slow(c: Ctx, x: number, y: number, left: number, time: number): void;
  /** On creatures: slowed; caught in the cold; has just seen her; told where she is. */
  slowed(c: Ctx, x: number, y: number, r: number, time: number): void;
  frozen(c: Ctx, x: number, y: number, r: number): void;
  spotted(c: Ctx, x: number, y: number, r: number, k: number): void;
  told(c: Ctx, x: number, y: number, time: number): void;
  /** The alarm passes the word; the magnet drags her in. Both run from a to b. */
  relay(c: Ctx, a: Spot, b: Spot, time: number): void;
  drag(c: Ctx, a: Spot, b: Spot, strength: number, time: number): void;
  /** The long trail of the slingshot, newest point first. */
  sling(c: Ctx, pts: readonly Spot[], ink: string | null): void;
  shot(c: Ctx, x: number, y: number, vx: number, vy: number, r: number): void;
  bolt(c: Ctx, b: FriendlyHackBolt): void;
  wave(c: Ctx, w: EnemyShockwave): void;
  /** A thing carried on a thread. */
  thread(c: Ctx, a: Spot, b: Spot): void;
  /** The lock a key is flying to: k runs from 0 (leaves her hand) to 1 (turned). */
  lock(c: Ctx, x: number, y: number, k: number): void;
  cold(c: Ctx, x: number, y: number, r: number, flash: number): void;
  thaw(c: Ctx, x: number, y: number, left: number): void;
  grind(c: Ctx, x: number, y: number, grav: Dir, time: number): void;
  pogo(c: Ctx, x: number, y: number, grav: Dir, k: number, ink: string | null): void;
  slam(c: Ctx, x: number, y: number, grav: Dir, time: number): void;
  slide(c: Ctx, x: number, y: number, grav: Dir, time: number): void;
  /** Her magnet: toward her (in) or away; `to` is what it holds, if anything. */
  magnet(c: Ctx, x: number, y: number, pull: boolean, to: Spot | null, time: number): void;
  /** The rope of the old hook. */
  rope(c: Ctx, a: Spot, b: Spot): void;
  /** Set down here by the map. */
  arrive(c: Ctx, x: number, y: number, left: number): void;
  splash(c: Ctx, x: number, y: number, r: number, left: number): void;
  link(c: Ctx, a: Spot, b: Spot, k: number): void;
  warp(c: Ctx, x: number, y: number, into: boolean, k: number): void;
  /** Alone on a wire. */
  current(c: Ctx, p: PlayerState, time: number): void;
  /** She is hurt but not down: (dx, dy) is where it came from. In screen pixels. */
  hurt(c: Ctx, w: number, h: number, dx: number, dy: number, k: number): void;
}

/** Asked at each call: the looks and this file import one another. */
export const powersOf = (look: GameStyle): Powers | null =>
  look === 'encre' ? ENCRE_POWERS : look === 'affiche' ? AFFICHE_POWERS : look === 'theatre' ? THEATRE_POWERS : null;

const inkOf = (p: PlayerState): string | null => markOf(p)?.ink ?? null;

/** In the rooms with hull points she cannot be hurt again at once: true on the beats when that is to be shown. */
export const untouchable = (sim: GameSimulation, p: PlayerState): boolean =>
  p.invuln > 0 && p.dashTimer <= 0 && !sim.level.precision && Math.floor(sim.worldTime * 10) % 2 === 0;

/** Over the plates: who holds them, for how long, and which go together. */
export function platePowers(d: Powers, c: Ctx, sim: GameSimulation): void {
  const time = sim.worldTime;
  const groups = new Map<string, Spot[]>();
  for (const pl of sim.plates) {
    const up: Dir = pl.rotation === 2 ? 1 : -1;
    const x = (pl.col + 0.5) * T;
    const y = pl.rotation === 2 ? pl.row * T : (pl.row + 1) * T;
    const hold = pl.soloHoldSec ?? 0;
    if (pl.syncGroup) groups.set(pl.syncGroup, [...(groups.get(pl.syncGroup) ?? []), { x, y: y + up * 26 }]);
    if (hold <= 0 || pl.latchedByCrate) continue;
    if (pl.echoTimer > 0) {
      d.figure(c, x, y + up * 31, 1, up === 1 ? -1 : 1, time);
      d.clock(c, x, y + up * 84, clamp(pl.echoTimer / hold, 0, 1), pl.echoTimer < 2.5, time);
    } else if (!pl.pressed) d.invite(c, x, y + up * (pl.syncGroup ? 46 : 26), up, time);
  }
  for (const [id, list] of groups) for (let i = 1; i < list.length; i++) d.pair(c, list[i - 1], list[i], sim.coopSyncLatched.has(id), time);
  const tw = sim.coopEchoTwin;
  if (tw && sim.players.length === 1) {
    d.figure(c, tw.x, tw.y, tw.facing, tw.gravDir, time);
    d.key(c, tw.x, tw.y - tw.gravDir * 58, 'C');
  }
}

export function trackPowers(d: Powers, c: Ctx, sim: GameSimulation): void {
  for (const mp of sim.platforms) {
    if (mp.axis !== 'arc' || mp.trapeze) continue;
    const mid = mp.arcCenterAngle ?? Math.PI * 0.5;
    const half = mp.arcFullCircle ? Math.PI : mp.arcHalfRad ?? Math.PI * 0.4;
    d.track(c, mp.baseX, mp.baseY, mp.arcRadiusPx ?? 140, mid - half, mid + half, mp);
  }
}

/** Round the creatures, over their drawings. */
export function enemyPowers(d: Powers, c: Ctx, sim: GameSimulation): void {
  const time = sim.worldTime;
  const slow = sim.players.some((p) => p.slowTimer > 0);
  for (const e of sim.enemies) {
    if (!e.alive) continue;
    if (e.kind === 'alarm') for (const to of e.alarmRelayTargets) d.relay(c, e, to, time);
    if (e.kind === 'magnet' && e.state === 'attract') {
      for (const p of sim.livingPlayers()) {
        const far = Math.hypot(p.x - e.x, p.y - e.y);
        if (far > 20 && far < 520) d.drag(c, p, e, clamp(1 - far / 520, 0.3, 1), time);
      }
      for (const cr of sim.crates) {
        const far = Math.hypot(cr.x - e.x, cr.y - e.y);
        if (far > 28 && far < 480) d.drag(c, cr, e, 0, time);
      }
    }
    if (sim.players.some((p) => p.hackedEnemyId === e.id)) continue;
    if (e.frozenLeft > 0) {
      // On what would hurt her, when that is not where it hangs.
      const held = e.kind === 'pendulum' ? [bobOf(e)] : e.kind === 'tether' ? e.tetherNodes : [e];
      for (const at of held) d.frozen(c, at.x, at.y, held[0] === e ? e.radius + 9 : 24);
    }
    if (slow) d.slowed(c, e.x, e.y, e.radius + 14, time);
    if (e.alertFlashTimer > 0) d.spotted(c, e.x, e.y, e.radius + 8, 1 - clamp(e.alertFlashTimer / 0.42, 0, 1));
    if (e.alertedTimer > 0 && e.kind !== 'alarm') d.told(c, e.x, e.y - (e.kind === 'boss' ? 92 : e.kind === 'horizon' ? 58 : 44), time);
  }
}

/** Everything thrown. */
export function shotPowers(d: Powers, c: Ctx, sim: GameSimulation): void {
  for (const p of sim.players) if (p.slingshotTrail.length > 1) d.sling(c, p.slingshotTrail, inkOf(p));
  for (const s of sim.projectiles) d.shot(c, s.x, s.y, s.vx, s.vy, s.radius);
  for (const b of sim.hackBolts) d.bolt(c, b);
  for (const w of sim.enemyWaves) if (w.alpha > 0.03) d.wave(c, w);
}

/** Threads of the things being carried, drawn under them. */
export function threadPowers(d: Powers, c: Ctx, sim: GameSimulation): void {
  for (const it of sim.collectibles) {
    if (it.collected) continue;
    const by = it.carriedByEnemyId !== null ? sim.enemies.find((e) => e.id === it.carriedByEnemyId && e.alive) : it.deliveringToPlayer ? sim.nearestLivingPlayer(it.x, it.y) : null;
    if (by) d.thread(c, by, it);
  }
}

/** A key flies to its lock, goes in and turns. `draw` draws the key of the look, centred. */
export function keyPowers(d: Powers, c: Ctx, sim: GameSimulation, draw: () => void): void {
  for (const f of sim.keyFlights) {
    const k = clamp(f.t / f.dur, 0, 1);
    d.lock(c, f.targetX, f.targetY, k);
    const turn = clamp((k - 0.58) / 0.36, 0, 1);
    const fly = clamp(k / 0.3, 0, 1);
    c.save();
    if (k < 0.58) c.translate(f.curX, f.curY);
    else c.translate(f.targetX, f.targetY);
    c.rotate(k < 0.38 ? fly * Math.PI * 2.5 : Math.PI * 0.5 + turn * turn * (3 - 2 * turn) * Math.PI);
    c.scale(0.9, 0.9);
    draw();
    c.restore();
  }
}

/** What the players do. */
export function playerPowers(d: Powers, c: Ctx, sim: GameSimulation): void {
  const time = sim.worldTime;
  for (const p of sim.players) {
    if (p.bubbleRespawn || sim.celesteRespawn) continue;
    const g: Dir = p.gravDir < 0 ? -1 : 1;
    if (p.freezeTimer > 0) {
      if (p.freezeFlash > 0) d.cold(c, p.freezeX, p.freezeY, FREEZE_RADIUS, clamp(p.freezeFlash / FREEZE_FLASH_TIME, 0, 1));
      if (p.freezeTimer < FREEZE_WARN_TIME) d.thaw(c, p.x + 40, p.y - g * 46, p.freezeTimer / FREEZE_WARN_TIME);
    }
    if (p.slowTimer > 0) d.slow(c, p.x, p.y, clamp(p.slowTimer / slowSpan(p), 0, 1), time);
    if (p.grappleActive && !sim.level.precision) d.rope(c, p, p.grappleActive);
    if (p.chronoAnchor) {
      const a = p.chronoAnchor;
      const left = clamp(a.timer / Math.max(0.1, a.maxTimer), 0, 1);
      if (Math.hypot(a.x - p.x, a.y - p.y) > 70) d.thread(c, p, a);
      d.figure(c, a.x, a.y, a.facing, a.gravDir < 0 ? -1 : 1, time);
      d.clock(c, a.x, a.y - (a.gravDir < 0 ? -1 : 1) * 56, left, left < 0.25, time);
    }
    if (p.laserGrindTimer > 0) d.grind(c, p.x, p.y + g * 24, g, time);
    if (p.pogoAnimTimer > 0) d.pogo(c, p.x, p.y + g * 22, g, 1 - clamp(p.pogoAnimTimer / 0.22, 0, 1), inkOf(p));
    if (p.slamming) d.slam(c, p.x, p.y, g, time);
    if (p.wallSlideDir !== 0 && !p.grounded) d.slide(c, p.x + p.wallSlideDir * (p.w * 0.5 + 1), p.y, g, time);
    if (p.magnetMode !== 'off') d.magnet(c, p.x, p.y, p.magnetMode === 'attract', p.magnetTarget, time);
  }
  if (sim.botwWarpTimer > 0) d.arrive(c, sim.player.x, sim.player.y, clamp(sim.botwWarpTimer / 0.65, 0, 1));
}

/** The dial of slow time empties from the moment she cast it, whatever its length. */
const spans = new WeakMap<PlayerState, { most: number; last: number }>();
function slowSpan(p: PlayerState): number {
  let s = spans.get(p);
  if (!s || p.slowTimer > s.last + 0.05) spans.set(p, (s = { most: p.slowTimer, last: 0 }));
  s.last = p.slowTimer;
  return Math.max(0.1, s.most);
}

/** Answers of the world: water, wires, portals. */
export function worldAnswers(d: Powers, c: Ctx, sim: GameSimulation): void {
  for (const w of sim.waterSplashes) if (w.r > 0 && w.alpha > 0.04) d.splash(c, w.x, w.y, w.r, clamp(w.alpha, 0, 1));
  for (const l of sim.switchLinkPulses) d.link(c, { x: l.x0, y: l.y0 }, { x: l.x1, y: l.y1 }, clamp(l.t / Math.max(0.01, l.dur), 0, 1));
  const w = sim.portalWarpAnim;
  if (w) d.warp(c, w.x, w.y, w.kind === 'in', clamp(w.timer / Math.max(0.01, w.dur), 0, 1));
}

/** Over the finished frame. */
export function screenPowers(rd: GravityRenderer, c: Ctx, sim: GameSimulation, w: number, h: number): void {
  const d = powersOf(rd.look);
  if (!d || sim.celesteRespawn || sim.damageVignetteAlpha <= 0.02) return;
  d.hurt(c, w, h, sim.damageVignetteDirX, sim.damageVignetteDirY, clamp(sim.damageVignetteAlpha, 0, 1));
}
