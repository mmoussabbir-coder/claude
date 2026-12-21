// Labo Cryo: chapter 9 of the game, and a world to start from in the World Studio (the same rooms). Every
// room has a recorded solution, found with the real engine (scripts/solve-rooms.ts cryo), and it must still
// reach the exit when replayed. scripts/check-cryo-freeze.ts showed that no room can be crossed without
// freezing, dash and gravity flips included (too slow for the test suite); here the recorded paths fail
// without the power.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CH9_ROOMS, CRYO_LAB_ROOMS, createCryoLabWorld } from './worlds/cryoLabWorld';
import { createProtocolWorld, protocolRoomLabel } from './worlds/protocolWorld';
import { chaptersOf, roomSpawnPoint } from './chapterStats';
import { makeRoomSim, replayPath, type SolverMove } from './roomSolver';
import { compileWorldToContinuousPlayfield, validateWorld } from './worldSchema';
import { GameSimulation } from './simulation';
import { draftFromTemplate } from './studioWorlds';
import { FREEZE_RADIUS, TILE_SIZE, TileType } from './types';

const solutions = JSON.parse(readFileSync(new URL('./worlds/cryoChapterSolutions.json', import.meta.url), 'utf8')) as Record<string, SolverMove[]>;
const world = createCryoLabWorld();

test('Labo Cryo: the template is the chapter, room for room, with the powers it needs and one exit at the end', () => {
  assert.equal(CRYO_LAB_ROOMS.length, 16);
  assert.equal(world.rooms.length, CRYO_LAB_ROOMS.length);
  // Only the first room differs: a start point instead of the way in and the freeze module.
  for (let i = 1; i < CH9_ROOMS.length; i++) assert.deepEqual(CH9_ROOMS[i].map, CRYO_LAB_ROOMS[i].map);
  assert.deepEqual([world.startAbilities.freeze, world.startAbilities.dash, world.startAbilities.gravityFlip], [true, true, true]);
  const exits = world.rooms.filter((r) => r.level.entities.some((e) => e.kind === 'exit')).map((r) => r.level.id);
  assert.deepEqual(exits, ['cryo_16_examen']);
  assert.deepEqual(validateWorld(world).filter((i) => i.severity === 'error'), []);
});

test('Labo Cryo: the lake and the piston bridge each need more than one press of E', () => {
  // The lake is wider than one freeze circle.
  const lake = world.rooms.find((r) => r.level.id === 'cryo_1_lac')!.level;
  const water = lake.tiles[12].map((t, c) => (t === TileType.WATER ? c : -1)).filter((c) => c >= 0);
  assert.ok((water.length * TILE_SIZE) > 2 * FREEZE_RADIUS, `lake ${water.length} tiles wide`);
  assert.ok(solutions.pw_k1_lac.filter((m) => m.freeze).length >= 2);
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

/* ------------------------------------------------- chapter 9 of the game */
// After Les Archives, where Nova also has her dash and gravity flip.

const game = createProtocolWorld();
const compiled = compileWorldToContinuousPlayfield(game, null);
const inGame = (id: string, freeze: boolean) => {
  const region = compiled.regions.find((r) => r.id === id)!;
  return { abilities: { dash: true, gravityFlip: true, freeze }, worldCol0: region.localCol0, worldRow0: region.localRow0 };
};

test('Chapter 9 — Labo Cryo: after the Reading Room, through an airlock, in zone 2; the freeze module waits in the first room', () => {
  const rooms = game.rooms.filter((r) => r.level.id.startsWith('pw_k'));
  assert.deepEqual(rooms.map((r) => r.level.id), CH9_ROOMS.map((r) => r.id));
  const reading = game.rooms.find((r) => r.level.id === 'pw_j5_lecture')!;
  for (const room of rooms) {
    assert.equal(room.level.zone, 2);
    assert.ok(room.worldCol > reading.worldCol);
  }
  const chapters = chaptersOf(game);
  const last = chapters[chapters.length - 1];
  assert.equal(last.index, 9);
  assert.equal(last.firstRoomId, 'pw_k1_lac');
  const lake = rooms[0].level;
  assert.ok(lake.entities.some((e) => e.kind === 'ability_pickup' && e.abilityKey === 'freeze'), 'the freeze module');
  assert.ok(roomSpawnPoint(lake).x < 3 * TILE_SIZE, 'Nova comes in at the left opening');
  assert.equal(protocolRoomLabel('pw_k3_rail', 'fr')?.name, 'LABO CRYO — Le Rail Laser');
  assert.equal(protocolRoomLabel('pw_k3_rail', 'en')?.name, 'CRYO LAB — The Laser Rail');
  // The prototype's end card plays at the end of the chapter now.
  const finale = game.cutscenes.find((c) => c.id === 'st_c9_finale');
  assert.ok(finale);
});

test('Chapter 9 — Labo Cryo: walking out of the Reading Room leads to the lake, and walking back leads to the Reading Room', () => {
  const level = { ...compiled.level, entities: compiled.level.entities.filter((e) => e.kind !== 'story_trigger') };
  const sim = new GameSimulation(level);
  sim.loadLevel(level, true, { worldMode: true, continuousWorld: { ...compiled, level } });
  const region = (id: string) => compiled.regions.find((r) => r.id === id)!;
  const isIn = (id: string) => {
    const r = region(id);
    const col = sim.player.x / TILE_SIZE - r.localCol0;
    const row = sim.player.y / TILE_SIZE - r.localRow0;
    return col >= 0 && col < r.cols && row >= 0 && row < r.rows;
  };
  const walk = (dir: -1 | 1) => {
    for (let i = 0; i < 90; i++) sim.step(1 / 60, { left: dir < 0, right: dir > 0, up: false, down: false, jumpHeld: false });
  };
  const reading = region('pw_j5_lecture');
  sim.player.x = sim.player.prevX = (reading.localCol0 + 25) * TILE_SIZE;
  sim.player.y = sim.player.prevY = (reading.localRow0 + 9.6) * TILE_SIZE;
  walk(1);
  assert.ok(isIn('pw_k1_lac'), 'she is at the lake');
  assert.equal(sim.deaths, 0);
  walk(-1);
  assert.ok(isIn('pw_j5_lecture'), 'she is back in the Reading Room');
});

for (const def of CH9_ROOMS) {
  test(`Chapter 9 — Labo Cryo: ${def.id} is beatable in the game, and its path fails without freezing`, () => {
    const moves = solutions[def.id];
    assert.ok(moves?.length, `no recorded solution for ${def.id}: run scripts/solve-rooms.ts cryo`);
    assert.ok(moves.some((m) => m.freeze), 'the path presses E');
    const room = game.rooms.find((r) => r.level.id === def.id)!;
    assert.equal(replayPath(room, inGame(def.id, true), moves), true, `${def.id}: the recorded path no longer reaches the exit`);
    // Without the power, and without the module lying in the first room either.
    const bare = { ...room, level: { ...room.level, entities: room.level.entities.filter((e) => e.kind !== 'ability_pickup') } };
    assert.equal(replayPath(bare, inGame(def.id, false), moves), false, `${def.id}: the same path works without freezing`);
  });
}

/** A room of the chapter with Nova put down at a cell, able to freeze. */
function standingIn(id: string, col: number, row: number) {
  const sim = makeRoomSim(game.rooms.find((r) => r.level.id === id)!, inGame(id, true));
  const p = sim.player;
  p.x = p.prevX = col * TILE_SIZE;
  p.y = p.prevY = row * TILE_SIZE;
  return sim;
}

test('The Right Spot: at the edge the press also freezes the ceiling piston; a few steps back, only the bridge', () => {
  const edge = standingIn('pw_k9_bon_endroit', 7, 11.6);
  edge.triggerFreeze();
  assert.ok(edge.isCellFrozen(7, 12) && edge.isCellFrozen(9, 8), 'at the edge: both pistons');
  const back = standingIn('pw_k9_bon_endroit', 5, 11.6);
  back.triggerFreeze();
  assert.ok(back.isCellFrozen(7, 12) && !back.isCellFrozen(9, 8), 'a few steps back: the bridge alone');
});

test('The Updraft: a press from the floor stops the turbines; from higher up it freezes the laser and leaves them blowing', () => {
  const low = standingIn('pw_k10_courant', 9.5, 16.5);
  low.triggerFreeze();
  assert.ok(low.isCellFrozen(9, 17) && !low.isCellFrozen(9, 8), 'from the floor: the turbines, not the laser');
  const high = standingIn('pw_k10_courant', 9.5, 11);
  high.triggerFreeze();
  assert.ok(!high.isCellFrozen(9, 17) && high.isCellFrozen(9, 8), 'higher up: the laser, not the turbines');
});

test('The Drop: from the top of the shaft the freeze does not reach the pool', () => {
  const top = standingIn('pw_k6_chute', 7.5, 5);
  top.triggerFreeze();
  assert.ok([6, 7, 8].every((c) => !top.isCellFrozen(c, 19)));
  const near = standingIn('pw_k6_chute', 7.5, 16);
  near.triggerFreeze();
  assert.ok([6, 7, 8].every((c) => near.isCellFrozen(c, 19)));
});

test('A death gives the freeze back at once, and thaws what the failed try had frozen', () => {
  const sim = standingIn('pw_k1_lac', 3, 11.6);
  const idle = { left: false, right: false, up: false, down: false, jumpHeld: false };
  for (let i = 0; i < 30; i++) sim.step(1 / 60, idle);
  sim.triggerFreeze();
  assert.ok(sim.player.freezeCd > 0 && sim.player.frozenCells.size > 0);
  sim.damagePlayer(true);
  for (let i = 0; i < 180; i++) sim.step(1 / 60, idle);
  assert.equal(sim.celesteRespawn, null, 'she is back');
  assert.equal(sim.player.freezeCd, 0);
  assert.equal(sim.player.frozenCells.size, 0);
});
