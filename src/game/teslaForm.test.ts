// Conducteur Tesla look: on a wire Nova is only electricity; she reforms when she leaves it.

import assert from 'node:assert/strict';
import test from 'node:test';
import { TESLA_REFORM_TIME, teslaReformProgress, updateTeslaForm } from './renderer/teslaForm';
import type { GameSimulation } from './simulation';

/** The few fields the Tesla look reads. */
function fakeSim(): GameSimulation {
  return { worldTime: 0, teslaSurf: null, player: { x: 100, y: 200 } } as unknown as GameSimulation;
}

const surf = { curCol: 1, curRow: 1, prevCol: 1, prevRow: 1, targetCol: 2, targetRow: 1, dirX: 1, dirY: 0, trail: [] };

test('On a wire Nova is the current; off it she reforms over a quarter second', () => {
  const sim = fakeSim() as unknown as { worldTime: number; teslaSurf: unknown; player: { x: number; y: number } };
  const s = sim as unknown as GameSimulation;
  let state = updateTeslaForm(s);
  assert.equal(teslaReformProgress(s, state), 1, 'before any wire she is whole');

  sim.worldTime = 1;
  sim.teslaSurf = surf;
  state = updateTeslaForm(s);
  assert.equal(state.enterT, 1, 'the entry is noted where she joins the wire');
  assert.deepEqual([state.enterX, state.enterY], [100, 200]);
  assert.equal(teslaReformProgress(s, state), 0, 'on the wire: no body drawn');

  sim.worldTime = 2;
  sim.teslaSurf = null;
  state = updateTeslaForm(s);
  assert.equal(teslaReformProgress(s, state), 0, 'leaving the wire starts her reform');
  sim.worldTime = 2 + TESLA_REFORM_TIME / 2;
  state = updateTeslaForm(s);
  const half = teslaReformProgress(s, state);
  assert.ok(half > 0.4 && half < 0.6, `half way through (${half.toFixed(2)})`);
  sim.worldTime = 2 + TESLA_REFORM_TIME + 0.01;
  state = updateTeslaForm(s);
  assert.equal(teslaReformProgress(s, state), 1, 'then she is whole again');

  // A level load restarts the clock: an old exit must not replay a reform.
  sim.worldTime = 2.1;
  sim.teslaSurf = surf;
  updateTeslaForm(s);
  sim.teslaSurf = null;
  updateTeslaForm(s);
  sim.worldTime = 0.05;
  state = updateTeslaForm(s);
  assert.equal(teslaReformProgress(s, state), 1);
});
