import { TILE_SIZE, type GravityDir } from '../types';
import type { GameSimulation } from '../simulation';

export const COOP_TETHER_RANGE = 230;
export const COOP_BOOST_IMPULSE = 740;
export const COOP_DASH_RELAY_DIST = 68;
export const CHAIN_MAX_LEN = 260;

/**
 * Physical Team Chain (`Chained Together` style, ON/OFF option in Multiplayer):
 * Links living teammates sequentially (P1 — P2 — P3 — ... — P8) by a real length constraint.
 * If one player races too far ahead, the taut chain physically halts and pulls them back
 * toward their teammate so the team must progress together. Grounded players act as heavier
 * anchors so a sprinting partner has to wait for them to follow.
 */
export function stepChainedPlayers(sim: GameSimulation, dt: number): void {
  if (!sim.chainedPlayers || sim.outcome !== 'none') return;
  const living = sim.livingPlayers();
  if (living.length < 2) return;

  // Iterative projection stabilizes 2..8-player chains cleanly without jitter
  for (let iter = 0; iter < 3; iter++) {
    for (let i = 0; i < living.length - 1; i++) {
      const a = living[i];
      const b = living[i + 1];
      if (a.inDreamBlock || b.inDreamBlock) continue;

      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= CHAIN_MAX_LEN || dist < 0.001) continue;

      const nx = dx / dist;
      const ny = dy / dist;
      const excess = dist - CHAIN_MAX_LEN;

      // Grounded / stationary teammate acts as a heavier anchor (0.25 vs 0.75) so fast players wait!
      const aSlow = a.grounded && Math.abs(a.vx) < 35;
      const bSlow = b.grounded && Math.abs(b.vx) < 35;
      const wA = aSlow && !bSlow ? 0.22 : bSlow && !aSlow ? 0.78 : 0.5;
      const wB = 1 - wA;

      const tryMove = (p: typeof a, mx: number, my: number) => {
        const nextX = p.x + mx;
        const nextY = p.y + my;
        const c = Math.floor(nextX / TILE_SIZE);
        const r = Math.floor(nextY / TILE_SIZE);
        if (!sim.isTileSolid(c, r, false)) {
          p.x = nextX;
          p.y = nextY;
        } else {
          // Slide axis-independently so chain tug never jams a player inside a wall
          if (!sim.isTileSolid(Math.floor((p.x + mx) / TILE_SIZE), Math.floor(p.y / TILE_SIZE), false)) {
            p.x += mx;
          }
          if (!sim.isTileSolid(Math.floor(p.x / TILE_SIZE), Math.floor((p.y + my) / TILE_SIZE), false)) {
            p.y += my;
          }
        }
      };

      const pull = Math.min(excess, 48 + 420 * dt);
      tryMove(a, nx * pull * wA, ny * pull * wA);
      tryMove(b, -nx * pull * wB, -ny * pull * wB);

      // Cancel outward velocity component along the taut axis so the runner physically feels the chain hold!
      const relVx = b.vx - a.vx;
      const relVy = b.vy - a.vy;
      const outward = relVx * nx + relVy * ny;
      if (outward > 0) {
        a.vx += nx * outward * wA;
        a.vy += ny * outward * wA;
        b.vx -= nx * outward * wB;
        b.vy -= ny * outward * wB;
      }

      // If one player falls below a grounded teammate, damp downward fall speed slightly like a rope catch
      if (dy > 140 && a.grounded && !b.grounded && b.vy > 120) {
        b.vy *= 0.6;
      } else if (dy < -140 && b.grounded && !a.grounded && a.vy > 120) {
        a.vy *= 0.6;
      }
    }
  }
}

export interface CoopEchoTwin {
  x: number;
  y: number;
  gravDir: GravityDir;
  facing: 1 | -1;
  boostCd: number;
  pulse: number;
}

/**
 * Evaluates all plates belonging to a `syncGroup`.
 * - In Duo/Trio/Quad: ALL plates sharing a `syncGroup` must be held down TOGETHER
 *   (within the same frame) to unlock and latch the group with a golden "SYNCHRO !" pulse.
 * - In Solo: a player can leave their Holographic Echo Twin (`[C]`) on one plate while
 *   stepping on the other — OR let the adaptive relay echo hold it.
 */
export function evaluateSyncPlates(sim: GameSimulation): void {
  const groups = new Map<string, typeof sim.plates>();
  for (const pl of sim.plates) {
    if (!pl.syncGroup) continue;
    let list = groups.get(pl.syncGroup);
    if (!list) {
      list = [];
      groups.set(pl.syncGroup, list);
    }
    list.push(pl);
  }
  if (groups.size === 0) return;

  for (const [groupId, list] of groups) {
    if (sim.coopSyncLatched.has(groupId)) {
      for (const pl of list) pl.pressed = true;
      continue;
    }
    if (list.length > 0 && list.every((pl) => pl.pressed)) {
      sim.coopSyncLatched.add(groupId);
      let sx = 0;
      let sy = 0;
      for (const pl of list) {
        sx += (pl.col + 0.5) * TILE_SIZE;
        sy += (pl.row + 0.5) * TILE_SIZE;
      }
      sx /= list.length;
      sy /= list.length;
      sim.addShockwave(sx, sy, 220, '#ffd166', 480);
      sim.spawnParticles(sx, sy, 28, '#ffd166', 250, 0.7, 3.8, 12, 'spark');
      sim.addFloatingText(sx, sy - 48, 'SYNCHRO !', '#ffd166', 1.2);
      sim.audio?.checkpoint();
      sim.wiringDirty = true;
    } else {
      // Un-latched sync plates stay OFF until ALL paired plates are active together.
      // (In Solo, echoTimer from `soloHoldSec` or the `[C]` Echo Twin keeps the first plate pressed!)
      for (const pl of list) pl.pressed = false;
    }
  }
}

/**
 * Live 2–8 player teamwork physics run each frame during `stepMulti`:
 * 1. Shoulder Boost / Human Pyramid — falling onto or jumping from a teammate's head launches
 *    the jumper upward at 1.35x jump force and refills their air dash! Chains across 2, 3, 4+ players.
 * 2. Tether Dash Relay — dashing past a tethered teammate refills BOTH players' air dashes!
 */
export function stepCoopTeamwork(sim: GameSimulation, dt: number): void {
  const living = sim.livingPlayers();
  if (living.length < 2 || sim.outcome !== 'none') return;

  // Cooldown tick
  if (sim.coopRelayCd > 0) sim.coopRelayCd = Math.max(0, sim.coopRelayCd - dt);
  for (const p of living) {
    const cur = sim.coopBoostCds.get(p.playerIndex) ?? 0;
    if (cur > 0) sim.coopBoostCds.set(p.playerIndex, Math.max(0, cur - dt));
  }

  for (let i = 0; i < living.length; i++) {
    const a = living[i];
    for (let j = 0; j < living.length; j++) {
      if (i === j) continue;
      const b = living[j];

      // 1. Shoulder Boost / Human Pyramid (when pass-through co-op is active, falling onto a
      // teammate's head launches the jumper upward at 1.35x jump force and refills their air dash!
      // When solidPlayers is ON, players can stand stably on each other's heads to form towers.)
      const cdA = sim.coopBoostCds.get(a.playerIndex) ?? 0;
      if (
        !sim.solidPlayers &&
        cdA <= 0 &&
        a.gravDir === b.gravDir &&
        !a.inZeroG &&
        !a.inDreamBlock &&
        Math.abs(a.x - b.x) <= 30 &&
        a.vy * a.gravDir >= -10
      ) {
        const aFoot = a.y + a.gravDir * (a.h * 0.5);
        const bHead = b.y - b.gravDir * (b.h * 0.5);
        const distHead = (aFoot - bHead) * a.gravDir;
        if (distHead >= -14 && distHead <= 22) {
          a.vy = -COOP_BOOST_IMPULSE * a.gravDir;
          a.grounded = false;
          a.airDashUsed = false;
          a.dashCd = 0;
          a.sx = 0.72;
          a.sy = 1.34;
          b.sx = 1.24;
          b.sy = 0.78;
          sim.coopBoostCds.set(a.playerIndex, 0.34);
          sim.addShockwave(b.x, bHead, 90, '#ffd166', 290);
          sim.spawnParticles(b.x, bHead, 14, a.colorHex || '#57d2ff', 170, 0.42, 3, 6, 'spark');
          sim.addFloatingText(a.x, a.y - 36, 'BOOST !', '#ffd166', 0.95);
          sim.audio?.bounce?.();
        }
      }

      // 2. Tether Dash Relay (one dashing teammate brushes another -> both dashes refill!)
      if (
        i < j &&
        sim.coopRelayCd <= 0 &&
        (a.dashTimer > 0 || b.dashTimer > 0) &&
        Math.hypot(a.x - b.x, a.y - b.y) <= COOP_DASH_RELAY_DIST
      ) {
        const refilledA = a.airDashUsed || a.dashCd > 0;
        const refilledB = b.airDashUsed || b.dashCd > 0;
        if (refilledA || refilledB) {
          a.airDashUsed = false;
          a.dashCd = 0;
          b.airDashUsed = false;
          b.dashCd = 0;
          sim.coopRelayCd = 0.45;
          const mx = (a.x + b.x) * 0.5;
          const my = (a.y + b.y) * 0.5;
          sim.addShockwave(mx, my, 110, '#8affc8', 320);
          sim.spawnParticles(mx, my, 18, '#8affc8', 190, 0.45, 3.2, 8, 'spark');
          sim.addFloatingText(mx, my - 30, 'RELAIS !', '#8affc8', 0.95);
          sim.audio?.crystalRefill();
        }
      }
    }
  }
}

/**
 * Solo Holographic Echo Twin update: lets a solo player shoulder-boost off their own `[C]` Echo!
 */
export function stepSoloEchoTwin(sim: GameSimulation, dt: number): void {
  const twin = sim.coopEchoTwin;
  if (!twin) return;
  if (sim.players.length > 1) {
    sim.coopEchoTwin = null;
    return;
  }
  twin.pulse += dt * 4.5;
  if (twin.boostCd > 0) twin.boostCd = Math.max(0, twin.boostCd - dt);

  const p = sim.player;
  if (
    twin.boostCd <= 0 &&
    p.gravDir === twin.gravDir &&
    !p.inZeroG &&
    !p.inDreamBlock &&
    Math.abs(p.x - twin.x) <= 30 &&
    p.vy * p.gravDir >= -10
  ) {
    const pFoot = p.y + p.gravDir * (p.h * 0.5);
    const tHead = twin.y - twin.gravDir * 20;
    const distHead = (pFoot - tHead) * p.gravDir;
    if (distHead >= -14 && distHead <= 20) {
      p.vy = -COOP_BOOST_IMPULSE * p.gravDir;
      p.grounded = false;
      p.airDashUsed = false;
      p.dashCd = 0;
      p.sx = 0.74;
      p.sy = 1.32;
      twin.boostCd = 0.36;
      sim.addShockwave(twin.x, tHead, 92, '#57d2ff', 280);
      sim.spawnParticles(twin.x, tHead, 14, '#57d2ff', 170, 0.42, 3, 6, 'spark');
      sim.addFloatingText(p.x, p.y - 36, 'ÉCHO BOOST !', '#57d2ff', 0.92);
      sim.audio?.bounce?.();
    }
  }
}

/**
 * Toggles, repositions, or swaps with the Solo Holographic Echo Twin (`[C]` / `[↑+C]`).
 * Returns true if the interaction was handled by a co-op relay room.
 */
export function triggerSoloEchoTwin(sim: GameSimulation, upHeld: boolean): boolean {
  if (sim.players.length > 1) return false;
  const hasRelay = sim.plates.some((pl) => (pl.soloHoldSec ?? 0) > 0 || Boolean(pl.syncGroup));
  if (!hasRelay) return false;

  const p = sim.player;
  const twin = sim.coopEchoTwin;
  if (upHeld && twin) {
    // Swap positions between Nova and her Echo Twin (It Takes Two / Talos style!)
    const tx = twin.x;
    const ty = twin.y;
    const tGrav = twin.gravDir;
    twin.x = p.x;
    twin.y = p.y;
    twin.gravDir = p.gravDir;
    twin.facing = p.facing;
    p.x = tx;
    p.y = ty;
    p.prevX = tx;
    p.prevY = ty;
    p.gravDir = tGrav;
    p.vx = 0;
    p.vy = 0;
    p.airDashUsed = false;
    sim.addShockwave(p.x, p.y, 85, '#57d2ff', 290);
    sim.addShockwave(twin.x, twin.y, 85, '#ffd166', 290);
    sim.addFloatingText(p.x, p.y - 38, 'ÉCHANGE !', '#57d2ff', 0.95);
    sim.audio?.crystalRefill();
    return true;
  }

  if (twin && Math.hypot(twin.x - p.x, twin.y - p.y) < 42) {
    sim.coopEchoTwin = null;
    sim.spawnParticles(p.x, p.y, 12, '#57d2ff', 130, 0.35, 2.5, 4, 'spark');
    sim.addFloatingText(p.x, p.y - 36, 'ÉCHO RAPPELÉ', '#93c5fd', 0.82);
    return true;
  }

  sim.coopEchoTwin = {
    x: p.x,
    y: p.y,
    gravDir: p.gravDir,
    facing: p.facing,
    boostCd: 0.35,
    pulse: 0,
  };
  sim.addShockwave(p.x, p.y, 80, '#57d2ff', 250);
  sim.spawnParticles(p.x, p.y, 14, '#57d2ff', 140, 0.38, 2.8, 5, 'spark');
  sim.addFloatingText(p.x, p.y - 38, 'ÉCHO PLACÉ', '#57d2ff', 0.88);
  sim.audio?.checkpoint();
  return true;
}
