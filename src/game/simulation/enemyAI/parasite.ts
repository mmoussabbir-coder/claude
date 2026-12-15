// AI and behaviour of the "parasite" enemy.
// Returns true when the shared steps (conveyor push, contact damage) must be skipped.

import type { GameSimulation, EnemyEntity } from '../../simulation';

export function updateParasite(this: GameSimulation, e: EnemyEntity, dt: number, _isAlerted: boolean): boolean {
  // Unit P-06: Conduit siphon limpet
  if (this.activeSwitches.size > 0 && Math.random() < 0.25) {
    this.spawnParticles(e.x - 14, e.y, 1, Math.random() < 0.5 ? '#e879f9' : '#4ef2d2', 95, 0.28, 3, 20);
  }
  return false;
}
