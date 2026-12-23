// The other side of the set. Some blocks and spikes stand only on the front, some only on the back; Nova turns the
// world over with F and does not move herself. One side for everyone: with several players, whoever turns it turns it
// for all.
// Methods of GameSimulation, attached to its prototype in ../simulation.ts.

import { TILE_SIZE, TileType } from '../types';
import type { GameSimulation } from '../simulation';

export type WorldSide = 0 | 1;

/** Between two turnings: shorter than a jump, long enough that a trembling key does not turn it twice. */
const TURN_CD = 0.1;
/** How far the world may push Nova aside rather than refuse to turn. */
const NUDGE = 15;

const SIDE_OF: Partial<Record<number, WorldSide>> = {
  [TileType.FACE_FRONT]: 0,
  [TileType.FACE_BACK]: 1,
  [TileType.SPIKE_FRONT]: 0,
  [TileType.SPIKE_BACK]: 1,
};

/** The side a tile stands on, null when it stands on both. */
export const sideOfTile = (t: number | undefined): WorldSide | null => (t === undefined ? null : SIDE_OF[t] ?? null);
export const isFaceBlock = (t: number | undefined): boolean => t === TileType.FACE_FRONT || t === TileType.FACE_BACK;
export const isFaceSpike = (t: number | undefined): boolean => t === TileType.SPIKE_FRONT || t === TileType.SPIKE_BACK;

/** Spikes that are there now: the ordinary ones, and those of the side the world shows. */
export function spikeUp(this: GameSimulation, t: number): boolean {
  return t === TileType.SPIKE || (t === TileType.SPIKE_FRONT && this.worldSide === 0) || (t === TileType.SPIKE_BACK && this.worldSide === 1);
}

/** A player's body would be inside something solid if the world showed `side`. */
function buried(sim: GameSimulation, x: number, y: number, w: number, h: number, side: WorldSide): boolean {
  const was = sim.worldSide;
  sim.worldSide = side;
  const c0 = Math.floor((x - w / 2 + 2) / TILE_SIZE);
  const c1 = Math.floor((x + w / 2 - 2) / TILE_SIZE);
  const r0 = Math.floor((y - h / 2 + 2) / TILE_SIZE);
  const r1 = Math.floor((y + h / 2 - 2) / TILE_SIZE);
  let hit = false;
  for (let r = r0; r <= r1 && !hit; r++) for (let c = c0; c <= c1 && !hit; c++) hit = sim.isTileSolid(c, r);
  sim.worldSide = was;
  return hit;
}

/** F: the world turns over. Refused when a block would close on somebody; a near miss moves her aside instead. */
export function triggerTurn(this: GameSimulation): boolean {
  if (this.outcome !== 'none' || this.celesteRespawn || !this.level.abilities.envers) return false;
  if (this.worldTime - this.sideT0 < TURN_CD) return false;
  return this.turnWorld((this.worldSide ? 0 : 1) as WorldSide);
}

export function turnWorld(this: GameSimulation, side: WorldSide, force = false): boolean {
  if (side === this.worldSide) return false;
  const moves: Array<[number, number]> = [];
  if (!force)
    for (const pl of this.livingPlayers()) {
      let ok: [number, number] | null = null;
      if (!buried(this, pl.x, pl.y, pl.w, pl.h, side)) ok = [0, 0];
      else
        for (let d = 3; d <= NUDGE && !ok; d += 3)
          for (const [ux, uy] of [[0, -pl.gravDir], [-1, 0], [1, 0], [0, pl.gravDir]] as const)
            if (!buried(this, pl.x + ux * d, pl.y + uy * d, pl.w, pl.h, side)) {
              ok = [ux * d, uy * d];
              break;
            }
      if (!ok) {
        this.sideDenied = 0.32;
        this.audio?.turnRefused();
        this.haptic('dashDenied');
        return false;
      }
      moves.push(ok);
    }
  this.livingPlayers().forEach((pl, i) => {
    const m = moves[i];
    if (!m) return;
    pl.x += m[0];
    pl.y += m[1];
    // The floor she stood on may be gone: she falls at once, without the grace of an edge.
    if (pl.grounded && !buried(this, pl.x, pl.y + pl.gravDir * 6, pl.w, pl.h, side)) {
      pl.grounded = false;
      pl.coyote = 0;
    }
  });
  this.worldSide = side;
  this.sideT0 = this.worldTime;
  this.sideTurns++;
  this.sideDenied = 0;
  this.audio?.setOtherFace(side === 1);
  this.pushFx('turn', this.player.x, this.player.y, side ? 1 : -1, '#ffe2a0');
  return true;
}

/** Back to the side she had when she came into the room, with nothing thrown in the air. */
export function setSideQuiet(this: GameSimulation, side: WorldSide): void {
  if (side === this.worldSide) return;
  this.worldSide = side;
  this.sideT0 = this.worldTime;
  this.audio?.setOtherFace(side === 1, true);
}

/** A curtain she walks through turns the world as F does; it turns again only once she has come out of it. */
export function checkCurtains(this: GameSimulation): void {
  const p = this.player;
  const c = Math.floor(p.x / TILE_SIZE);
  let within = false;
  for (const y of [p.y - p.h * 0.3, p.y + p.h * 0.3]) within ||= this.tiles[Math.floor(y / TILE_SIZE)]?.[c] === TileType.CURTAIN;
  if (within && !p.inCurtain) this.turnWorld((this.worldSide ? 0 : 1) as WorldSide);
  p.inCurtain = within;
}
