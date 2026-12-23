// The other side of the set: what stands, what lets her through, what refuses, and the picture that follows.

import assert from 'node:assert/strict';
import test from 'node:test';
import { facesNow, frontOf, goneOf, topSide, TURN } from './renderer/faces';
import { solveRoom } from './roomSolver';
import { GameSimulation, type InputState } from './simulation';
import { TILE_SIZE as T, type LevelData } from './types';
import { compileAsciiRoom } from './worlds/asciiRooms';

const IDLE: InputState = { left: false, right: false, up: false, down: false, jumpHeld: false };
const room = (map: string[], envers = true): LevelData => {
  const { level } = compileAsciiRoom({ id: 'sides', name: 'SIDES', x: 0, y: 0, map }, 0);
  level.abilities.envers = envers;
  level.abilities.dash = true;
  return level;
};
const run = (sim: GameSimulation, s: number, input: InputState = IDLE): void => {
  for (let i = 0; i < Math.round(s * 60); i++) {
    sim.step(1 / 60, { ...input });
    facesNow(sim);
  }
};

const FLOOR = ['############', '#..........#', '#..........#', '#..........#', '#...@......#', '#..■■■■■...#', '#..........#', '#..........#', '############'];

test('a front block carries her in front and lets her fall behind', () => {
  const sim = new GameSimulation(room(FLOOR));
  run(sim, 0.4);
  const y = sim.player.y;
  assert.ok(sim.player.grounded);
  sim.triggerFlip();
  assert.equal(sim.worldSide, 1);
  run(sim, 0.8);
  assert.ok(sim.player.y > y + 2 * T, 'the floor is not there behind');
  assert.equal(sim.player.gravDir, 1, 'gravity has nothing to do with it');
});

test('without the power F does nothing, and a curtain turns the world once each time it is crossed', () => {
  const sim = new GameSimulation(room(['###########', '#.........#', '#....◐....#', '#.@..◐....#', '###########'], false));
  run(sim, 0.2);
  sim.triggerFlip();
  assert.equal(sim.worldSide, 0);
  run(sim, 1.2, { ...IDLE, right: true });
  assert.equal(sim.worldSide, 1);
  run(sim, 1.4, { ...IDLE, left: true });
  assert.equal(sim.worldSide, 0);
});

test('the set never closes on her: it refuses, or moves her a little aside', () => {
  const sim = new GameSimulation(room(['#########', '#.......#', '#..□□□..#', '#..□@□..#', '#########']));
  run(sim, 0.2);
  // She stands in the one free cell; one step to the right is a block of the back.
  sim.player.x = 5.5 * T;
  sim.triggerFlip();
  assert.equal(sim.worldSide, 0);
  assert.ok(sim.sideDenied > 0);
  sim.player.x = 4.5 * T + 24;
  sim.triggerFlip();
  assert.equal(sim.worldSide, 1, 'a few pixels in the block are forgiven');
  assert.ok(sim.player.x < 4.5 * T + 24);
});

test('spikes of one side only kill on that side', () => {
  const map = ['#######', '#.....#', '#..@..#', '#..▲..#', '#######'];
  const a = new GameSimulation(room(map));
  run(a, 0.5);
  assert.equal(a.deaths, 1);
  const b = new GameSimulation(room(map.map((l) => l.replace('▲', '△'))));
  run(b, 0.5);
  assert.equal(b.deaths, 0);
});

test('the picture turns from Nova to the corners', () => {
  const plain = new GameSimulation(room(['#####', '#.@.#', '#####'], false));
  assert.equal(facesNow(plain), null, 'a room without sides has one face');
  const sim = new GameSimulation(room(FLOOR));
  run(sim, 0.3);
  sim.triggerFlip();
  run(sim, 0.05);
  const f = facesNow(sim)!;
  assert.equal(f.waves.length, 1);
  assert.equal(f.base, 0);
  assert.equal(topSide(f), 1);
  const w = f.waves[0];
  assert.ok(goneOf(w, sim.worldTime) < 0.4);
  assert.ok(frontOf(w, w.t0 + TURN, { x: 0, y: 0, w: 1820, h: 1024 }) > Math.hypot(1820 - w.x, 1024 - w.y));
  run(sim, TURN);
  assert.equal(facesNow(sim)!.base, 1);
});

test('the solver finds a way that needs both sides', () => {
  const map = [
    '####################',
    '#..................#',
    '#..................#',
    '#..................#',
    '...................#',
    '...................#',
    '..@.................',
    '####..■■■..□□□......',
    '####............####',
    '####^^^^^^^^^^^^####',
    '####################',
  ];
  const at = (envers: boolean) => ({ level: room(map, envers), worldCol: 0, worldRow: 0 });
  const yes = solveRoom(at(true), { abilities: { envers: true, dash: false }, maxNodes: 8000 });
  assert.ok(yes.solved);
  assert.ok(yes.moves.some((m) => m.flip));
  assert.ok(!solveRoom(at(false), { abilities: { dash: false }, maxNodes: 3000 }).solved);
});
