// How the "pendulum" enemy moves and attacks. What touches it, and what a dash does to it, is in zones.ts.

import type { EnemyEntity, GameSimulation } from '../../simulation';
import { bobOf } from './zones';

const WEIGHT = 1500;

/** A blade that swings from the ceiling, always at the same beat. The blade cannot be hurt; the hook it hangs from can. */
export function updatePendulum(this: GameSimulation, e: EnemyEntity, dt: number, _alerted: boolean): void {
  if (!e.pendTargetArmLen || e.state !== 'swing') {
    // First frame: swings as wide as the walls allow.
    e.state = 'swing';
    e.pendZenithDur = 0.3;
    for (let a = 1.12; a > 0.3; a -= 0.06) {
      const free = [1, -1].every((s) => this.isCircleFree(e.x + Math.sin(a * s) * e.pendBaseArmLen, e.pendPivotY + Math.cos(a) * e.pendBaseArmLen, 16));
      if (free) {
        e.pendZenithDur = a;
        break;
      }
    }
  }
  e.timer += dt;
  const w = Math.sqrt(WEIGHT / Math.max(60, e.pendBaseArmLen));
  const before = e.pendTheta;
  e.pendTheta = e.pendZenithDur * Math.cos(e.timer * w);
  e.pendOmega = dt > 0 ? (e.pendTheta - before) / dt : 0;
  e.pendTorsionBend = Math.max(-14, Math.min(14, -e.pendOmega * 3));
  e.pendCoreExposure = 1;
  e.pendClutchDrop = 8;
  e.y = e.pendPivotY;
  const b = bobOf(e);
  e.pendSweepVeil = e.pendSweepVeil.filter((v) => (v.life -= dt) > 0);
  const back = (r: number) => ({ x: e.x + Math.sin(e.pendTheta) * (e.pendBaseArmLen + r), y: e.pendPivotY + Math.cos(e.pendTheta) * (e.pendBaseArmLen + r) });
  const [o, i] = [back(12), back(-11)];
  if (Math.abs(e.pendOmega) > 0.8) e.pendSweepVeil.unshift({ ox: o.x, oy: o.y, ix: i.x, iy: i.y, life: 0.2, maxLife: 0.2 });
  if (before > 0 !== e.pendTheta > 0) {
    const p = this.nearestLivingPlayer(b.x, b.y);
    if (Math.hypot(p.x - b.x, p.y - b.y) < 360) this.audio?.pendulumWhip();
  }
}
