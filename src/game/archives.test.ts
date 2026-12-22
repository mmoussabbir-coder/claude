// Chapter 8 — Les Archives: puzzle rooms. Every room has a recorded solution, found by the room solver with
// the real engine (scripts/solve-rooms.ts archives), and it must still reach the exit when replayed. While
// designing, scripts/try-rooms.ts archives --variant=... proves the key of each room: the room without it
// (or with the naive move done) fails. Those searches are too slow for the test suite; what the recorded
// paths use is checked here instead.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createProtocolWorld } from './worlds/protocolWorld';
import { CH8_ROOMS } from './worlds/archivesRooms';
import { compileAsciiRoom } from './worlds/asciiRooms';
import { compileWorldToContinuousPlayfield } from './worldSchema';
import { makeRoomSim, replayPath, traceSolution, type SolverMove } from './roomSolver';
import { roomSpawnPoint } from './chapterStats';
import { TileType } from './types';

const solutions = JSON.parse(readFileSync(new URL('./worlds/archivesSolutions.json', import.meta.url), 'utf8')) as Record<string, SolverMove[]>;
const world = createProtocolWorld();
const compiled = compileWorldToContinuousPlayfield(world, null);

function optsFor(id: string) {
  const region = compiled.regions.find((r) => r.id === id)!;
  return { abilities: { dash: true, gravityFlip: true }, worldCol0: region.localCol0, worldRow0: region.localRow0 };
}

test('Les Archives: rooms in zone 7 (its own) after the Power Plant, entered from the left; the Reading Room leads on to the Labo Cryo', () => {
  const rooms = world.rooms.filter((r) => r.level.id.startsWith('pw_j'));
  assert.equal(rooms.length, CH8_ROOMS.length);
  const transformer = world.rooms.find((r) => r.level.id === 'pw_i13_transformateur')!;
  for (const room of rooms) {
    assert.equal(room.level.zone, 7);
    assert.ok(room.worldCol > transformer.worldCol, `${room.level.id} lies to the right of the Power Plant`);
    assert.ok(roomSpawnPoint(room.level).x < 3 * 64, `${room.level.id}: Nova enters at the left opening`);
  }
  const exits = world.rooms.filter((r) => r.level.entities.some((e) => e.kind === 'exit')).map((r) => r.level.id);
  assert.deepEqual(exits, ['pw_n20_finale'], 'the game now ends at the end of chapter 12');
});

for (const def of CH8_ROOMS) {
  test(`Les Archives: ${def.id} is beatable (recorded solution replays to the exit)`, () => {
    const moves = solutions[def.id];
    assert.ok(moves?.length, `no recorded solution for ${def.id}: run scripts/solve-rooms.ts archives`);
    const room = world.rooms.find((r) => r.level.id === def.id)!;
    assert.equal(replayPath(room, optsFor(def.id), moves), true, `${def.id}: the recorded path no longer reaches the exit`);
  });
}

test('Les Archives: each lock is opened with its key', () => {
  const trace = (id: string) => traceSolution(world.rooms.find((r) => r.level.id === id)!, optsFor(id), solutions[id]);
  assert.equal(trace('pw_j1_selecteur').switchToggles, 2, 'The Selector: struck twice, from the side, then from below');
  assert.equal(trace('pw_j3_budget').crystals, 2, 'The Budget: both crystals, no spare');
  const gravity = trace('pw_j4_gravite_comptee');
  assert.equal(gravity.flips, 2, 'Counted Gravity: up to the ceiling, then back down');
  assert.equal(gravity.crystals, 2, 'Counted Gravity: both violet crystals');
  const breaker = trace('pw_j6_disjoncteur');
  assert.equal(breaker.teslaRides, 1, 'The Breaker: one ride, up at the junction');
  assert.equal(breaker.switchToggles, 1, 'The Breaker: the end of the wire strikes the selector once');
  assert.ok(trace('pw_j7_parite').switchToggles > 0, 'Parity: the ceiling is struck on the way');
  assert.equal(trace('pw_j12_demi_tour').switchToggles, 1, 'The Lost Bridge: the bridge is given up once');
  assert.equal(trace('pw_j13_envers').flips, 2, 'Behind the Scenery: onto the underside, then back down');
  assert.ok(trace('pw_j14_cheminee').switchToggles >= 2, 'The Counting Chimney: the wall opposite changes on the way up');
  assert.equal(trace('pw_j15_plafond_fele').flips, 2, 'The Cracked Ceiling: broken from upside down');
});

test('Selectors: touching one beside another block still strikes it', () => {
  // A wall of rock over a selector, Nova rising against both (as when a Tesla wire throws her up a wall):
  // the side scan meets the rock first, and the selector must fire all the same.
  const map = [
    '############################',
    '############################',
    ...Array.from({ length: 5 }, () => '#..........................#'),
    '#..........#...............#',
    '#..........Z...............#',
    ...Array.from({ length: 4 }, () => '...........................#'),
    ...Array.from({ length: 3 }, () => '############################'),
  ];
  const room = compileAsciiRoom({ id: 'pw_test_wall', name: 'test', map, x: 0, y: 0 }, 7);
  const sim = makeRoomSim(room, { abilities: { dash: true } });
  const p = sim.player;
  p.x = p.prevX = 11 * 64 - 30;
  p.y = p.prevY = 8 * 64 - 4;
  p.vx = 300;
  p.vy = -200;
  p.grounded = false;
  assert.equal(sim.switchBlockOn, true);
  const right = { left: false, right: true, up: false, down: false, jumpHeld: false, dashHeld: false, magnetAttract: false, magnetRepel: false };
  for (let i = 0; i < 6; i++) sim.step(1 / 60, right);
  assert.equal(sim.switchBlockOn, false, 'the selector fired');
});

test('Les Archives: the Load-Bearing Wall still stands when the path leaves it', () => {
  // Replaying the solution: the pillar is never broken whole, its top is the step. (The path does break its
  // two lower cells: a dash on the ground only breaks what it hits, see docs/chapter8-progress.md.)
  const def = CH8_ROOMS.find((r) => r.id === 'pw_j2_mur_porteur')!;
  const room = world.rooms.find((r) => r.level.id === def.id)!;
  const pillar = room.level.tiles.map((row) => row.filter((t) => t === TileType.CRACK).length).reduce((a, b) => a + b, 0);
  assert.equal(pillar, 4);
  const trace = traceSolution(room, optsFor(def.id), solutions[def.id]);
  assert.equal(trace.reached, true);
  assert.ok(trace.cracks < pillar, `the pillar was broken whole (${trace.cracks} cells)`);
});

test('Les Archives: the Definitive Path strikes the selector first, then breaks the bridge', () => {
  // Breaking the bridge first drops Nova to the closed door, too deep to climb back
  // (try-rooms.ts with the bridge gone and Nova below fails): the order is the lock.
  const id = 'pw_j8_chemin_definitif';
  const trace = traceSolution(world.rooms.find((r) => r.level.id === id)!, optsFor(id), solutions[id]);
  assert.equal(trace.switchToggles, 1);
  assert.ok(trace.cracks > 0, 'the bridge is broken by a dash downward');
  assert.ok(trace.firstSwitchFrame >= 0 && trace.firstSwitchFrame < trace.firstCrackFrame, 'strike, then break');
});

test('Les Archives: the Fall and the Far Shore use what they teach', () => {
  const trace = (id: string) => traceSolution(world.rooms.find((r) => r.level.id === id)!, optsFor(id), solutions[id]);
  // The Drop: up with the charge carried over the bridge (the strike opens the door), down with the second.
  const fall = trace('pw_j9_chute');
  assert.equal(fall.flips, 2, 'The Drop: up to the far ceiling, then back down');
  assert.equal(fall.crystals, 2, 'The Drop: the start crystal, carried, and the one under the far ceiling');
  assert.equal(fall.switchToggles % 2, 1, 'The Drop: the door is open (struck an odd number of times)');
  // The Far Shore: one ride, the start charge spent past the pit, the far one to come down.
  const shore = trace('pw_j10_autre_rive');
  assert.equal(shore.teslaRides, 1);
  assert.equal(shore.flips, 2);
  assert.equal(shore.crystals, 2);
});

test('Precision rules: a cracked wall broken in a try stands again when Nova respawns', () => {
  const def = CH8_ROOMS.find((r) => r.id === 'pw_j2_mur_porteur')!;
  const room = compileAsciiRoom({ ...def, x: 0, y: 0 }, 7);
  const sim = makeRoomSim(room, { abilities: { dash: true, gravityFlip: true } });
  sim.shatterCrackTile(12, 12);
  sim.shatterCrackTile(12, 13);
  assert.equal(sim.tiles[12][12], TileType.AIR);
  assert.equal(sim.tiles[13][12], TileType.AIR);
  sim.restoreCracksSinceAnchor();
  assert.equal(sim.tiles[12][12], TileType.CRACK, 'the wall is back');
  assert.equal(sim.tiles[13][12], TileType.CRACK);
  assert.equal(sim.brokenCrackCells.size, 0);
});
test('Labo Cryo and Les Amarres climb, yet stay below the highest room of the other chapters (they would shift the timing of every lift)', () => {
  const top = (rooms: typeof world.rooms) => Math.min(...rooms.map((r) => r.worldRow));
  for (const chapter of ['pw_k', 'pw_n']) {
    const inside = world.rooms.filter((r) => r.level.id.startsWith(chapter));
    assert.ok(top(inside) >= top(world.rooms.filter((r) => !r.level.id.startsWith(chapter))), chapter);
  }
});
