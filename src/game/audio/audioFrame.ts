// Builds the world-ambience input for one frame (ported from the demo renderer's collectAudioFrame).
//
// Lives next to the renderer because stereo positions are relative to what the camera shows.
// Robots call now and then when the player is within their range (only the nearest due one per frame,
// at most every 0.45 s), and a robot that just died plays its falling call once.

import type { GameSimulation } from '../simulation';
import { ENEMY_CALLS } from './sfxPatches';
import type { AmbienceEvent, AudioFrame, EnemyVoice, ProximityHum } from './worldAmbience';

/** Enemy "soul" events (alert / search / give up) and the overall tension. Provided by the enemy AI layer. */
export interface EnemySoulSource {
  tension: number;
  drainEvents(): Array<{ type: AmbienceEvent['type']; kind?: string; x: number; y: number; voice: EnemyVoice }>;
}

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

export class AudioFrameCollector {
  /** Camera centre (world px) and half visible width, updated by the renderer each frame. */
  camCX = 0;
  halfW = 640;
  private nextCallAt = new Map<string, number>();
  private wasAlive = new Map<string, boolean>();
  private lastCallAt = -9;
  private lastTime = 0;

  collect(sim: GameSimulation, soul: EnemySoulSource | null = null): AudioFrame {
    const panOf = (x: number) => clamp((x - this.camCX) / this.halfW, -1, 1) * 0.85;
    const p = sim.player;
    const events: AmbienceEvent[] = (soul?.drainEvents() ?? []).map((e) => ({
      type: e.type,
      kind: e.kind,
      pan: panOf(e.x),
      near: clamp(1 - Math.hypot(e.x - p.x, e.y - p.y) / 700, 0, 1),
      voice: e.voice,
    }));

    const now = sim.worldTime;
    // Time went backwards (new level / respawn): forget the call schedule.
    if (now < this.lastTime) this.nextCallAt.clear();
    this.lastTime = now;

    let due: { id: string; kind: string; x: number; dist: number } | null = null;
    for (const e of sim.enemies) {
      const was = this.wasAlive.get(e.id);
      this.wasAlive.set(e.id, e.alive);
      const def = ENEMY_CALLS[e.kind];
      if (!def) continue;
      const dist = Math.hypot(e.x - p.x, e.y - p.y);
      if (was && !e.alive) {
        events.push({ type: 'death', kind: e.kind, pan: panOf(e.x), near: clamp(1 - dist / 700, 0, 1), voice: 'nervous' });
        continue;
      }
      if (!e.alive || dist > def.range || e.hackStunTimer > 0 || sim.hackedEnemyId === e.id) continue;
      let at = this.nextCallAt.get(e.id);
      if (at === undefined) {
        // First time in range: a short random wait so a room full of robots doesn't call in unison.
        at = now + 0.6 + Math.random() * def.every[1];
        this.nextCallAt.set(e.id, at);
      }
      if (now >= at && (!due || dist < due.dist)) due = { id: e.id, kind: e.kind, x: e.x, dist };
    }
    if (due && now - this.lastCallAt > 0.45) {
      const def = ENEMY_CALLS[due.kind];
      this.lastCallAt = now;
      this.nextCallAt.set(due.id, now + def.every[0] + Math.random() * (def.every[1] - def.every[0]));
      events.push({ type: 'call', kind: due.kind, pan: panOf(due.x), near: clamp(1 - due.dist / def.range, 0, 1), voice: 'nervous' });
    }
    if (this.wasAlive.size > sim.enemies.length + 64) {
      this.wasAlive.clear();
      this.nextCallAt.clear();
    }

    let droneHum: ProximityHum | null = null;
    let sentinelHum: ProximityHum | null = null;
    for (const e of sim.enemies) {
      if (!e.alive || (e.kind !== 'drone' && e.kind !== 'sentinel')) continue;
      const near = clamp(1 - Math.hypot(e.x - p.x, e.y - p.y) / 520, 0, 1);
      if (near <= 0) continue;
      const hum = { level: near * near, pan: panOf(e.x) };
      if (e.kind === 'drone') {
        if (!droneHum || hum.level > droneHum.level) droneHum = hum;
      } else if (!sentinelHum || hum.level > sentinelHum.level) {
        sentinelHum = hum;
      }
    }

    return { tension: soul?.tension ?? 0, events, droneHum, sentinelHum };
  }
}
