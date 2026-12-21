// Precision-mode helpers and small shared gameplay hooks (dash refill, juice events, airlocks).
// Methods of GameSimulation, attached to its prototype in ../simulation.ts.

import { ZoneId, ZONES } from '../types';
import type { FxEventKind, GameSimulation, HapticKind, PlayerState } from '../simulation';
import { getPortalSeams } from '../portalSeams';

/** Gives the air dash back; with resetCooldown the dash is usable immediately. */
export function refillDash(this: GameSimulation, resetCooldown = true, target?: PlayerState): void {
  const p = target ?? this.player;
  p.airDashUsed = false;
  if (resetCooldown) p.dashCd = 0;
}

/** Queues a controller rumble cue; the app drains the queue every frame. */
export function haptic(this: GameSimulation, kind: HapticKind): void {
  if (this.haptics.length < 8) this.haptics.push(kind);
}

/** Records a short screen-space effect (and its rumble) for the renderer. */
export function pushFx(this: GameSimulation, kind: FxEventKind, x: number, y: number, dir: number, color: string): void {
  this.haptic(kind);
  const now = this.worldTime;
  this.fxEvents = this.fxEvents.filter((e) => now - e.t0 < 1.2);
  if (this.fxEvents.length >= 16) this.fxEvents.shift();
  this.fxEvents.push({ kind, x, y, t0: now, dir, color });
}

/** Starts an airlock jump when any living Nova walks into the open edge of a chapter. */
export function checkPortalEntry(this: GameSimulation): void {
  if (this.continuousRegions.length === 0) return;
  const seams = getPortalSeams(this);
  for (const p of this.livingPlayers()) {
    for (const pair of seams) {
      for (const [from, to] of [
        [pair.a, pair.b],
        [pair.b, pair.a],
      ] as const) {
        if (p.y < from.y0 || p.y > from.y1 + 4) continue;
        const entering =
          from.side === 'right'
            ? p.x + p.w / 2 >= from.x - 3 && p.x < from.x + 10 && p.vx >= 0
            : p.x - p.w / 2 <= from.x + 3 && p.x > from.x - 10 && p.vx <= 0;
        if (entering) {
          this.portalJump = { t: 0, half: 0.3, from, to, swapped: false };
          this.audio?.portalPass();
          return;
        }
      }
    }
  }
}

/** Arrival burst when Nova enters a new chapter of a precision world. */
export function startZoneShutter(this: GameSimulation, _fromZone: ZoneId, _toZone: ZoneId): void {
  if (!this.level.precision) return;
  const accent = ZONES[this.level.zone].accent;
  this.spawnParticles(this.player.x, this.player.y, 26, accent, 260, 0.55, 3.2);
  this.addShockwave(this.player.x, this.player.y, 140, accent);
}

/** Shards not yet collected, optionally only among entities that come from the given rooms. */
export function shardsRemainingIn(this: GameSimulation, roomIds: Set<string> | null): number {
  let n = 0;
  for (const c of this.collectibles) {
    if ((c.kind !== 'shard' && c.kind !== 'mega_shard') || c.collected) continue;
    const origin = this.entityOriginRoom[c.id];
    if (!roomIds || (origin && roomIds.has(origin))) n++;
  }
  return n;
}

/** Renames rooms in place (used when the language changes mid-game). */
export function relabelRegions(this: GameSimulation, lookup: (roomId: string) => { name: string; hint: string } | null): void {
  for (const reg of this.continuousRegions) {
    const label = lookup(reg.id);
    if (!label) continue;
    reg.name = label.name;
    reg.hint = label.hint;
    if (reg.id === this.currentRegionId) {
      this.level.name = label.name;
      this.level.hint = label.hint;
    }
  }
}
