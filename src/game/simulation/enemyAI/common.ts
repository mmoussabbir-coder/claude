// What all enemies share. The rules of the house:
//  1. an attack is always announced: `chargeAmt` runs from 0 to 1, and `strikeTarget` shows where it will land;
//  2. a dash destroys (and gives the dash back), except on the few parts that are drawn as armour;
//  3. the cold stops them for real: a frozen enemy hurts nobody, and any dash breaks it;
//  4. nothing is left to chance: the same moves bring the same answer;
//  5. in the rooms of precision, a new try puts them back where they were (resetEnemies).

import { TILE_SIZE, TileType } from '../../types';
import type { EnemyEntity, GameSimulation, PlayerState } from '../../simulation';

const T = TILE_SIZE;

/** An enemy called by the alarm goes faster. */
export const haste = (alerted: boolean): number => (alerted ? 1.4 : 1);

const HAZARDS = new Set<number>([TileType.SPIKE, TileType.PLASMA, TileType.WATER, TileType.LASER_GATE]);

/** Is there still something to walk on `reach` pixels ahead, and nothing in the way? */
export function wayAhead(sim: GameSimulation, x: number, e: EnemyEntity, dir: number, reach: number): boolean {
  const col = Math.floor((x + dir * reach) / T);
  const row = e.surface > 0 ? Math.floor((e.floorY - 4) / T) : Math.floor((e.floorY + 4) / T);
  const under = row + e.surface;
  const there = sim.tiles[row]?.[col] ?? TileType.SOLID;
  if (sim.isTileSolid(col, row, false) || HAZARDS.has(there) || sim.spikeUp(there)) return false;
  return sim.isTileSolid(col, under, e.surface > 0);
}

/** What each kind does when nothing happens. */
export function restState(kind: EnemyEntity['kind']): EnemyEntity['state'] {
  const own: Partial<Record<EnemyEntity['kind'], EnemyEntity['state']>> = { manta: 'swim', dredge: 'swim', turret: 'cooldown', glaive: 'ready', shooter: 'idle', tether: 'rest', pendulum: 'swing' };
  return own[kind] ?? 'active';
}

/** The attack is over, or given up. */
export function calm(e: EnemyEntity, state: EnemyEntity['state'], timer: number): void {
  e.state = state;
  e.timer = timer;
  e.chargeAmt = 0;
  e.strikeTarget = null;
  e.aimLocked = false;
}

/** Counts a warning down. True on the frame it ends. */
export function warned(e: EnemyEntity, dt: number, length: number): boolean {
  e.timer -= dt;
  e.chargeAmt = Math.min(1, Math.max(0, 1 - e.timer / length));
  return e.timer <= 0;
}

/** Straight line of light from (x, y), thrown back by walls. Returns the corners, the start included. */
export function bouncingRay(sim: GameSimulation, x: number, y: number, ang: number, bounces: number, reach: number): Array<{ x: number; y: number }> {
  const pts = [{ x, y }];
  let dx = Math.cos(ang);
  let dy = Math.sin(ang);
  const step = 3;
  const solid = (px: number, py: number) => sim.isTileSolid(Math.floor(px / T), Math.floor(py / T), false);
  for (let left = reach; left > 0; left -= step) {
    const nx = x + dx * step;
    const ny = y + dy * step;
    if (!solid(nx, ny)) {
      x = nx;
      y = ny;
      continue;
    }
    pts.push({ x, y });
    if (pts.length > bounces + 1) return pts;
    const side = solid(nx, y);
    const flat = solid(x, ny);
    if (side || !flat) dx = -dx;
    if (flat || !side) dy = -dy;
  }
  pts.push({ x, y });
  return pts;
}

/** What the thrown blade follows: out along one side, back along the other. `u` goes from 0 to 1. */
export function bladeAt(b: { startX: number; startY: number; apexX: number; apexY: number; curveSign: number }, u: number): { x: number; y: number } {
  const dx = b.apexX - b.startX;
  const dy = b.apexY - b.startY;
  const len = Math.hypot(dx, dy) || 1;
  const along = (1 - Math.cos(u * Math.PI * 2)) / 2;
  const aside = Math.sin(u * Math.PI * 2) * Math.min(44, len * 0.22) * b.curveSign;
  return { x: b.startX + dx * along - (dy / len) * aside, y: b.startY + dy * along + (dx / len) * aside };
}

/** Destroyed: its dash comes back to the one who did it. */
export function destroyEnemy(sim: GameSimulation, e: EnemyEntity, p: PlayerState): void {
  const boss = e.kind === 'boss';
  e.alive = false;
  e.hp = 0;
  e.koTimer = boss ? 0.85 : 0.36;
  e.hitFlash = 0.16;
  e.chargeAmt = 0;
  e.strikeTarget = null;
  e.shooterLaserStart = e.shooterLaserEnd = null;
  e.vx = (p.dashDirX || p.facing) * (boss ? 120 : 280);
  e.vy = boss ? -90 : -190;
  sim.refillDash(true, p);
  p.dashCd = 0;
  sim.hitstop = boss ? 0.14 : 0.055;
  sim.trauma = Math.min(1, sim.trauma + (boss ? 1 : 0.5));
  sim.chromaticFlash = Math.max(sim.chromaticFlash, boss ? 0.9 : 0.25);
  sim.score += boss ? 2000 : 300;
  sim.audio?.destroy();
  sim.addShockwave(e.x, e.y, boss ? 340 : 120, '#4ef2d2', boss ? 620 : 480);
  sim.spawnEnemyExplosion(e.x, e.y, '#e879f9', '#4ef2d2', boss);
  if (e.kind === 'parasite') sim.audio?.powerUp();
  if (boss) {
    sim.audio?.powerUp();
    sim.enemyWaves = [];
    sim.projectiles = [];
  }
}

/** The dash met armour: she is thrown back, safe for a moment, and nothing else happens. */
export function parryDash(sim: GameSimulation, e: EnemyEntity, p: PlayerState, x: number, y: number): void {
  const away = p.x >= x ? 1 : -1;
  p.dashTimer = 0;
  p.vx = away * 320;
  p.vy = -210 * p.gravDir;
  p.invuln = Math.max(p.invuln, 0.42);
  e.blockFlash = 0.34;
  e.blockRipple = 1;
  sim.hitstop = 0.045;
  sim.trauma = Math.min(1, sim.trauma + 0.3);
  sim.audio?.armoredParry();
  sim.addShockwave(x, y, 82, '#e879f9', 380);
  sim.spawnParticles(x, y, 14, '#e879f9', 220, 0.35, 3.4, 40);
}
