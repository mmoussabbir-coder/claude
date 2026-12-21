// Labo Cryo: the World Studio's world for learning Cryo Freeze [E]. Every room has a recorded solution,
// found by the room solver with the real engine (scripts/solve-cryo-lab.ts), and it must still reach the
// exit when replayed. `solve-cryo-lab.ts --without` showed that no room can be crossed without freezing
// (too slow for the test suite); here the recorded paths fail without the power.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CRYO_LAB_ROOMS, createCryoLabWorld } from './worlds/cryoLabWorld';
import { replayPath, type SolverMove } from './roomSolver';
import { validateWorld } from './worldSchema';
import { draftFromTemplate } from './studioWorlds';
import { FREEZE_RADIUS, TILE_SIZE, TileType } from './types';

const solutions = JSON.parse(readFileSync(new URL('./worlds/cryoLabSolutions.json', import.meta.url), 'utf8')) as Record<string, SolverMove[]>;
const world = createCryoLabWorld();
const WITH = { abilities: { freeze: true, dash: false, gravityFlip: false } };
const WITHOUT = { abilities: { freeze: false, dash: false, gravityFlip: false } };

test('Labo Cryo: four rooms in a row, freeze from the start, one exit at the end, nothing for the studio to flag', () => {
  assert.equal(world.rooms.length, CRYO_LAB_ROOMS.length);
  assert.equal(world.startAbilities.freeze, true);
  assert.equal(world.startAbilities.dash, false);
  const exits = world.rooms.filter((r) => r.level.entities.some((e) => e.kind === 'exit')).map((r) => r.level.id);
  assert.deepEqual(exits, ['cryo_4_pont']);
  assert.deepEqual(validateWorld(world).filter((i) => i.severity === 'error'), []);
});

for (const def of CRYO_LAB_ROOMS) {
  test(`Labo Cryo: ${def.id} is beatable with freeze, and its path fails without it`, () => {
    const moves = solutions[def.id];
    assert.ok(moves?.length, `no recorded solution for ${def.id}: run scripts/solve-cryo-lab.ts`);
    assert.ok(moves.some((m) => m.freeze), 'the path presses E');
    const room = world.rooms.find((r) => r.level.id === def.id)!;
    assert.equal(replayPath(room, WITH, moves), true, `${def.id}: the recorded path no longer reaches the exit`);
    assert.equal(replayPath(room, WITHOUT, moves), false, `${def.id}: the same path works without freezing`);
  });
}

test('Labo Cryo: the lake and the piston bridge each need more than one press of E', () => {
  // The lake is wider than one freeze circle.
  const lake = world.rooms.find((r) => r.level.id === 'cryo_1_lac')!.level;
  const water = lake.tiles[12].map((t, c) => (t === TileType.WATER ? c : -1)).filter((c) => c >= 0);
  assert.ok((water.length * TILE_SIZE) > 2 * FREEZE_RADIUS, `lake ${water.length} tiles wide`);
  assert.ok(solutions.cryo_1_lac.filter((m) => m.freeze).length >= 2);
  // No spot lies within the freeze radius of both bridge pistons.
  const bridge = world.rooms.find((r) => r.level.id === 'cryo_4_pont')!.level;
  const pistons: number[] = [];
  bridge.tiles.forEach((row, r) => row.forEach((t, c) => t === TileType.CRYO_PISTON && pistons.push(c, r)));
  assert.equal(pistons.length, 4);
  const apart = Math.hypot(pistons[2] - pistons[0], pistons[3] - pistons[1]) * TILE_SIZE;
  assert.ok(apart > 2 * FREEZE_RADIUS, `pistons ${apart}px apart`);
});

test('Labo Cryo: offered in the studio as a world to start from, never the game', () => {
  const draft = draftFromTemplate('cryo_lab', 5000)!;
  assert.ok(draft.id.startsWith('draft_'));
  assert.equal(draft.rooms.length, CRYO_LAB_ROOMS.length);
  assert.equal(draft.startAbilities.freeze, true);
});
