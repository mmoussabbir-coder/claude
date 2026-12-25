// What is given to the workers that draw the rooms, and what is shown until they answer.
import assert from 'node:assert/strict';
import test from 'node:test';
import { groundRuns } from './renderer/affiche/print';
import { angleOf } from './renderer/encre/scene';
import { sparse } from './renderer/theatre/painter';
import type { GameSimulation } from './simulation';

const tiles = [
  [1, 1, 1, 1, 1, 1],
  [1, 0, 0, 1, 0, 1],
  [1, 0, 0, 0, 0, 1],
  [1, 1, 0, 0, 1, 1],
];

test('ground is given as runs of squares, and with the air it covers the whole room', () => {
  const box = { c0: 1, r0: 1, cols: 4, rows: 3 };
  const ground = groundRuns({ tiles }, box, true);
  const air = groundRuns({ tiles }, box, false);
  assert.deepEqual(ground, [[2, 0, 1], [0, 2, 1], [3, 2, 1]]);
  assert.equal([...ground, ...air].reduce((n, [, , w]) => n + w, 0), 12);
});

test('a worker gets the squares around a room only, and they keep their row and column', () => {
  const part = sparse(tiles, 2, 2, 2, 1, 1);
  assert.equal(part[0], undefined);
  for (let r = 1; r < 4; r++) for (let c = 1; c < 5; c++) assert.equal(part[r][c], tiles[r][c]);
  assert.equal(part[1][0], undefined);
  assert.equal(part[1][5], undefined);
  assert.deepEqual(sparse(tiles, 0, 0, 6, 4, 8), tiles);
});

test('the pieces of scenery that move can be described to a worker, and still keep time with the room', () => {
  const at = (o: object) => o as GameSimulation;
  assert.equal(angleOf(['still'], at({ worldTime: 4 })), 0);
  assert.equal(angleOf(['wheel'], at({ worldTime: 4 })), 0.2);
  const beat = { beatPhaseOn: true, beatPeriod: 2 };
  assert.equal(angleOf(['pendulum', 0.5], at({ ...beat, beatTimer: 0 })), 0.5);
  assert.ok(Math.abs(angleOf(['pendulum', 0.5], at({ ...beat, beatTimer: 1 }))) < 1e-9);
  assert.equal(angleOf(['pendulum', 0.5], at({ ...beat, beatTimer: 2 })), -0.5);
  assert.deepEqual(structuredClone(['pendulum', 0.5]), ['pendulum', 0.5]);
});
