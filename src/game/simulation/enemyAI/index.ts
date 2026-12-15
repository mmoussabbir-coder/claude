// Dispatches each enemy to the update function of its kind.
// Returns true when the shared steps (conveyor push, contact damage) must be skipped.

import type { GameSimulation, EnemyEntity } from '../../simulation';
import { updateSentinel } from './sentinel';
import { updateDrone } from './drone';
import { updateTurret } from './turret';
import { updateJumper } from './jumper';
import { updateShield } from './shield';
import { updateBlinker } from './blinker';
import { updateShooter } from './shooter';
import { updateParasite } from './parasite';
import { updateAlarm } from './alarm';
import { updateMagnet } from './magnet';
import { updateManta } from './manta';
import { updateCutter } from './cutter';
import { updateLens } from './lens';
import { updateCoil } from './coil';
import { updateBoss } from './boss';
import { updateTether } from './tether';
import { updateLattice } from './lattice';
import { updateHorizon } from './horizon';
import { updatePendulum } from './pendulum';
import { updateGlaive } from './glaive';
import { updateDredge } from './dredge';

export function updateEnemyBehavior(this: GameSimulation, e: EnemyEntity, dt: number, isAlerted: boolean): boolean {
  switch (e.kind) {
    case 'sentinel':
      return updateSentinel.call(this, e, dt, isAlerted);
    case 'drone':
      return updateDrone.call(this, e, dt, isAlerted);
    case 'turret':
      return updateTurret.call(this, e, dt, isAlerted);
    case 'jumper':
      return updateJumper.call(this, e, dt, isAlerted);
    case 'shield':
      return updateShield.call(this, e, dt, isAlerted);
    case 'blinker':
      return updateBlinker.call(this, e, dt, isAlerted);
    case 'shooter':
      return updateShooter.call(this, e, dt, isAlerted);
    case 'parasite':
      return updateParasite.call(this, e, dt, isAlerted);
    case 'alarm':
      return updateAlarm.call(this, e, dt, isAlerted);
    case 'magnet':
      return updateMagnet.call(this, e, dt, isAlerted);
    case 'manta':
      return updateManta.call(this, e, dt, isAlerted);
    case 'cutter':
      return updateCutter.call(this, e, dt, isAlerted);
    case 'lens':
      return updateLens.call(this, e, dt, isAlerted);
    case 'coil':
      return updateCoil.call(this, e, dt, isAlerted);
    case 'boss':
      return updateBoss.call(this, e, dt, isAlerted);
    case 'tether':
      return updateTether.call(this, e, dt, isAlerted);
    case 'lattice':
      return updateLattice.call(this, e, dt, isAlerted);
    case 'horizon':
      return updateHorizon.call(this, e, dt, isAlerted);
    case 'pendulum':
      return updatePendulum.call(this, e, dt, isAlerted);
    case 'glaive':
      return updateGlaive.call(this, e, dt, isAlerted);
    case 'dredge':
      return updateDredge.call(this, e, dt, isAlerted);
    default:
      return false;
  }
}
