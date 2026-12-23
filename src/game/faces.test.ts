// The two faces of the world: which side shows, when, and that it never touches the game itself.

import assert from 'node:assert/strict';
import test from 'node:test';
import { faceRoom } from '../trial/faceRoom';
import { facesNow, frontOf, goneOf, setTwoFaces, topSide, TURN } from './renderer/faces';
import { solveRoom } from './roomSolver';
import { GameSimulation, type InputState } from './simulation';

const IDLE: InputState = { left: false, right: false, up: false, down: false, jumpHeld: false };

test('the picture turns with gravity, from Nova to the corners', () => {
  const sim = new GameSimulation(faceRoom('encre'));
  sim.assist.infiniteFlip = true;
  const wait = (s: number): void => {
    for (let i = 0; i < Math.round(s * 60); i++) {
      sim.step(1 / 60, { ...IDLE });
      facesNow(sim);
    }
  };

  assert.equal(facesNow(sim), null, 'one face only unless asked for');
  setTwoFaces(true);
  wait(0.5);
  let f = facesNow(sim)!;
  assert.equal(topSide(f), 0);
  assert.equal(f.waves.length, 0, 'nothing turns by itself');

  sim.triggerFlip();
  wait(0.05);
  f = facesNow(sim)!;
  assert.equal(f.waves.length, 1);
  assert.equal(f.base, 0, 'the old side holds where the wave has not come');
  assert.equal(topSide(f), 1);
  const view = { x: 0, y: 0, w: 1820, h: 1024 };
  const w = f.waves[0];
  assert.ok(goneOf(w, sim.worldTime) < 0.4);
  const far = Math.max(...[[0, 0], [1820, 0], [0, 1024], [1820, 1024]].map(([x, y]) => Math.hypot(x - w.x, y - w.y)));
  assert.ok(frontOf(w, w.t0 + TURN, view) > far, 'the wave has passed every corner when it ends');
  wait(TURN);
  f = facesNow(sim)!;
  assert.equal(f.waves.length, 0);
  assert.equal(f.base, 1);

  // Flipped twice in a hurry: the second wave covers the first, and the last side wins.
  sim.triggerFlip();
  wait(0.25);
  sim.triggerFlip();
  wait(0.05);
  assert.equal(facesNow(sim)!.waves.length, 2);
  wait(1);
  assert.equal(facesNow(sim)!.base, sim.player.gravDir < 0 ? 1 : 0);
  setTwoFaces(false);
});

test('the trial room can be finished', () => {
  // The trial room can be finished by the rules of the campaign: one flip for each crystal.
  const solved = solveRoom({ level: faceRoom('theatre'), worldCol: 0, worldRow: 0 }, { abilities: { dash: true, gravityFlip: true }, maxNodes: 40000, coarse: true });
  assert.ok(solved.solved, 'the trial room has a way out');
});
