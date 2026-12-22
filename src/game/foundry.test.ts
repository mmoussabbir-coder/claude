// Chapter 5 — La Fonderie: every room has a recorded solution, found by the room solver with the real
// engine (scripts/solve-rooms.ts), and it must still reach the exit when replayed. If a room or the
// physics changes, run `npx tsx scripts/solve-rooms.ts foundry <room ids>` to prove it again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createProtocolWorld } from './worlds/protocolWorld';
import { CH5_ROOMS } from './worlds/foundryRooms';
import { compileWorldToContinuousPlayfield } from './worldSchema';
import { makeRoomSim, replayPath, traceSolution, type SolverMove } from './roomSolver';
import { roomSpawnPoint } from './chapterStats';
import { TileType } from './types';

const solutions = JSON.parse(readFileSync(new URL('./worlds/foundrySolutions.json', import.meta.url), 'utf8')) as Record<string, SolverMove[]>;
const world = createProtocolWorld();
const compiled = compileWorldToContinuousPlayfield(world, null);

function optsFor(id: string) {
  const region = compiled.regions.find((r) => r.id === id)!;
  return { abilities: { dash: true, gravityFlip: true }, worldCol0: region.localCol0, worldRow0: region.localRow0 };
}

test('La Fonderie: 15 rooms in zone 5, entered from the left at a safe spot', () => {
  const rooms = world.rooms.filter((r) => r.level.id.startsWith('pw_g'));
  assert.equal(rooms.length, 15);
  for (const { level } of rooms) {
    assert.equal(level.zone, 5);
    const sp = roomSpawnPoint(level);
    assert.ok(sp.x < 3 * 64, `${level.id}: Nova enters at the left opening`);
  }
  // The Assembly Bay opens onto the Abyss (chapter 6): the campaign no longer ends here.
});

test('La Fonderie: selector blocks stay clear of the doorways (they reset when a room is entered)', () => {
  for (const def of CH5_ROOMS) {
    const room = world.rooms.find((r) => r.level.id === def.id)!;
    room.level.tiles.forEach((row, r) =>
      row.forEach((t, c) => {
        if (t === TileType.SWITCH_A || t === TileType.SWITCH_B) {
          assert.ok(c >= 3 && c <= room.level.cols - 4, `${def.id}: selector block at (${c}, ${r}) is too close to a doorway`);
        }
      })
    );
  }
});

for (const def of CH5_ROOMS) {
  test(`La Fonderie: ${def.id} is beatable (recorded solution replays to the exit)`, () => {
    const moves = solutions[def.id];
    assert.ok(moves?.length, `no recorded solution for ${def.id}: run scripts/solve-rooms.ts foundry`);
    const room = world.rooms.find((r) => r.level.id === def.id)!;
    assert.equal(replayPath(room, optsFor(def.id), moves), true, `${def.id}: the recorded path no longer reaches the exit`);
  });
}

test('Selectors: a respawn puts them back as they were at the anchor; one touch fires one toggle', () => {
  const room = world.rooms.find((r) => r.level.id === 'pw_g4_selecteur')!;
  const sim = makeRoomSim(room, optsFor('pw_g4_selecteur'));
  const idle = { left: false, right: false, up: false, down: false, jumpHeld: false, dashHeld: false } as never;
  for (let i = 0; i < 30; i++) sim.step(1 / 60, idle); // lands, takes the anchor with the selectors ON
  assert.equal(sim.switchBlockOn, true);
  sim.switchBlockOn = false;
  sim.damagePlayer(false);
  for (let i = 0; i < 180 && sim.celesteRespawn; i++) sim.step(1 / 60, idle);
  assert.equal(sim.celesteRespawn, null, 'The respawn finished');
  assert.equal(sim.switchBlockOn, true, 'Selectors are back as they were when the room was entered');

  // Landing on a selector fires it once; staying on it fires nothing more; leaving and coming back
  // fires it again.
  const z = { col: 8, row: 11 }; // the first selector of The Selector
  const dropOnto = (heightTiles: number) => {
    sim.player.x = (z.col + 0.5) * 64;
    sim.player.y = (z.row - heightTiles) * 64 - sim.player.h * 0.5;
    sim.player.vx = 0;
    sim.player.vy = 0;
  };
  const toggles = (frames: number) => {
    let n = 0;
    for (let i = 0; i < frames; i++) {
      const before = sim.switchBlockOn;
      sim.step(1 / 60, idle);
      if (sim.switchBlockOn !== before) n++;
    }
    return n;
  };
  sim.switchToggleCd = 0;
  dropOnto(1);
  assert.equal(toggles(120), 1, 'landing fires it once, then two seconds standing on it fire nothing');
  dropOnto(2); // she leaves it (up in the air) and lands on it again
  assert.equal(toggles(120), 1, 'coming back fires it again, once');
});

test('Spring: a conveyor that sets Nova down on a floor pad still launches her', () => {
  const room = world.rooms.find((r) => r.level.id === 'pw_g11_laminoir')!;
  const sim = makeRoomSim(room, optsFor('pw_g11_laminoir'));
  assert.equal(room.level.tiles[13][10], TileType.BOUNCE, 'The Rolling Mill spring stands on the floor at (10, 13)');
  const idle = { left: false, right: false, up: false, down: false, jumpHeld: false, dashHeld: false } as never;
  sim.player.x = 10.3 * 64;
  sim.player.y = 14 * 64 - sim.player.h * 0.5 - 0.01;
  sim.player.vx = 0;
  sim.player.vy = 0;
  let launched = false;
  for (let i = 0; i < 6 && !launched; i++) {
    sim.step(1 / 60, idle);
    launched = sim.player.vy < -700;
  }
  assert.ok(launched, `Resting on the pad must fire it (vy=${sim.player.vy.toFixed(0)})`);
});

test('La Fonderie: the rooms really ask for their mechanic', () => {
  const trace = (id: string) => traceSolution(world.rooms.find((r) => r.level.id === id)!, optsFor(id), solutions[id]);
  assert.ok(trace('pw_g4_selecteur').switchToggles >= 2, 'The Selector needs both selectors');
  assert.ok(trace('pw_g5_navette').switchToggles >= 1, 'The Shuttle needs its selector');
  assert.ok(trace('pw_g9_pressoir').flips >= 2 && trace('pw_g9_pressoir').switchToggles >= 1, 'The Press: flip to the selector and back');
  assert.ok(trace('pw_g7_monte_charge').platformFrames > 0, 'The Freight Lift rides the lifts');
  assert.ok(trace('pw_g8_navettes').platformFrames > 0, 'The Ferries rides the ferries');
  assert.ok(trace('pw_g3_tri').beltFrames > 0, 'The Sorting Line climbs the belts');
  assert.ok(trace('pw_g11_laminoir').switchToggles >= 1, 'The Rolling Mill needs its selector');
  assert.ok(trace('pw_g11_laminoir').springs >= 1, 'The Rolling Mill needs its spring');
  assert.ok(trace('pw_g12_examen').switchToggles >= 1, 'The Exam needs its selector');
  assert.ok(trace('pw_g14_vitesses').beltFrames > 0, 'Two Speeds rides the belts');
  assert.ok(trace('pw_g15_trois_coups').switchToggles >= 2, 'Three Strikes: the floor is made on the way');
});
