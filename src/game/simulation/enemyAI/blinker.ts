// How the "blinker" enemy moves and attacks. What touches it, and what a dash does to it, is in zones.ts.

import type { EnemyEntity, GameSimulation } from '../../simulation';
import { calm, haste, warned } from './common';

const STAY = 1.7;
const WARNING = 0.95;

/** Goes round a few places without travelling. The next one is always shown before it goes there. */
export function updateBlinker(this: GameSimulation, e: EnemyEntity, dt: number, alerted: boolean): void {
  const here = e.anchors[e.anchorIdx];
  if (!here) return;
  const near = (): boolean => {
    const p = this.nearestLivingPlayer(e.x, e.y);
    return Math.hypot(p.x - e.x, p.y - e.y) < 680;
  };
  const t = dt * haste(alerted);
  e.x = here.x;
  e.y = here.y + Math.sin(this.worldTime * 3.1 + e.anchorIdx) * 5;
  if (e.state === 'active') {
    e.timer -= t;
    if (e.timer > 0 || e.anchors.length < 2) return;
    e.state = 'telegraph';
    e.timer = WARNING;
    e.nextAnchorIdx = (e.anchorIdx + 1) % e.anchors.length;
    e.strikeTarget = { ...e.anchors[e.nextAnchorIdx] };
    if (near()) this.audio?.blinkerPing();
  } else if (warned(e, t, WARNING)) {
    this.spawnParticles(e.x, e.y, 12, '#e879f9', 160, 0.34, 3.2, 0);
    e.anchorIdx = e.nextAnchorIdx;
    e.x = e.anchors[e.anchorIdx].x;
    e.y = e.anchors[e.anchorIdx].y;
    calm(e, 'active', STAY);
    e.vulnTimer = 0.7;
    this.spawnParticles(e.x, e.y, 14, '#4ef2d2', 180, 0.36, 3.5, 0);
    this.addShockwave(e.x, e.y, 72, '#4ef2d2', 360);
    if (near()) this.audio?.blinkerWarp();
  }
}
