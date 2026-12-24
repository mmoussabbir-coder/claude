// Something comes from the left and swallows the room: a safety curtain, a bill poster's roller, a stroke of ink.
// It wakes when a player passes its mark, never lets itself be left far behind, and stops at the end of the room.
// Methods of GameSimulation, attached to its prototype in ../simulation.ts.

import { TILE_SIZE as T, type PlacedEntity } from '../types';
import type { GameSimulation } from '../simulation';

export interface Chase {
  id: string;
  /** The mark that wakes it, and the room it runs through, in pixels. */
  mark: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
  /** Its front edge. */
  x: number;
  speed: number;
  on: boolean;
  /** It has shown itself since somebody came in: the music keeps running through the falls. */
  woken: boolean;
  /** When it woke. */
  t0: number;
  wipes: number;
}

export const CHASE_SPEED = 4.1;
/** It starts this far behind the edge of the room, and is never further than this behind the last player. */
const START = 2.5 * T;
const LEASH = 11.5 * T;

export function addChase(this: GameSimulation, e: PlacedEntity): void {
  const reg = this.continuousRegions.find((r) => e.col >= r.localCol0 && e.col < r.localCol0 + r.cols && e.row >= r.localRow0 && e.row < r.localRow0 + r.rows);
  const left = (reg?.localCol0 ?? 0) * T;
  const top = (reg?.localRow0 ?? 0) * T;
  this.chases.push({
    id: e.id,
    mark: (e.col + 0.5) * T,
    left,
    right: left + (reg?.cols ?? this.level.cols) * T,
    top,
    bottom: top + (reg?.rows ?? this.level.rows) * T,
    x: left - START,
    speed: Math.max(1, Math.min(9, Number(e.moveSpeed ?? CHASE_SPEED))) * T,
    on: false,
    woken: false,
    t0: 0,
    wipes: 0,
  });
}

export function updateChases(this: GameSimulation, dt: number): void {
  for (const ch of this.chases) {
    const inside = this.livingPlayers().filter((p) => p.x > ch.left - 8 && p.x < ch.right + 8 && p.y > ch.top - T * 2 && p.y < ch.bottom + T * 2);
    if (ch.on && (this.wipes !== ch.wipes || !inside.length)) {
      // Everybody fell, or is out: back behind the wall.
      ch.on = false;
      ch.x = ch.left - START;
    }
    if (!inside.length && !this.celesteRespawn) ch.woken = false;
    if (!inside.length || this.celesteRespawn) continue;
    if (!ch.on) {
      if (!inside.some((p) => p.x > ch.mark)) continue;
      ch.on = true;
      ch.woken = true;
      ch.t0 = this.worldTime;
      ch.wipes = this.wipes;
      this.audio?.alarmPing();
      this.trauma = Math.min(1, this.trauma + 0.35);
    }
    const last = Math.min(...inside.map((p) => p.x));
    ch.x += ch.speed * Math.min(1, (this.worldTime - ch.t0) / 0.5) * dt;
    ch.x = Math.min(ch.right + T, Math.max(ch.x, last - LEASH));
    // It rumbles as it gets near.
    const gap = last - ch.x;
    if (gap < 4 * T) this.trauma = Math.max(this.trauma, 0.2 * (1 - gap / (4 * T)));
    // About once a second and no more: heard all along the room, it must not cover what she does.
    if (Math.floor(ch.x / 260) !== Math.floor((ch.x - ch.speed * dt) / 260)) this.audio?.chaseDrag(Math.max(0, 1 - gap / (7 * T)));
    for (const p of inside) if (p.x - 10 < ch.x) this.damagePlayer(true, p);
  }
}

/** What the music should know: 0 nothing, 1 something runs after her or stands in her way, 2 the end of a confrontation. */
export function tension(this: GameSimulation): 0 | 1 | 2 {
  const duel = this.duels.find((d) => d.on && !d.beaten);
  if (duel) return duel.hits * 3 >= duel.marks.length * 2 ? 2 : 1;
  return this.chases.some((c) => c.woken) ? 1 : 0;
}
