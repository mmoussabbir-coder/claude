// Chapter 6 — L’Abîme: every room has a recorded solution, found by the room solver with the real
// engine (scripts/solve-rooms.ts), and it must still reach the exit when replayed. Each room must also
// need what it teaches. If a room or the physics changes, run
// `npx tsx scripts/solve-rooms.ts abyss <room ids>` to prove it again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createProtocolWorld } from './worlds/protocolWorld';
import { CH6_ROOMS } from './worlds/abyssRooms';
import { compileWorldToContinuousPlayfield } from './worldSchema';
import { replayPath, traceSolution, type SolverMove } from './roomSolver';
import { roomSpawnPoint } from './chapterStats';

const solutions = JSON.parse(readFileSync(new URL('./worlds/abyssSolutions.json', import.meta.url), 'utf8')) as Record<string, SolverMove[]>;
const world = createProtocolWorld();
const compiled = compileWorldToContinuousPlayfield(world, null);

function optsFor(id: string) {
  const region = compiled.regions.find((r) => r.id === id)!;
  return { abilities: { dash: true, gravityFlip: true }, worldCol0: region.localCol0, worldRow0: region.localRow0 };
}

test('L’Abîme: 13 rooms in zone 2 after the Foundry, entered from the left; its edge opens on chapter 7', () => {
  const rooms = world.rooms.filter((r) => r.level.id.startsWith('pw_h'));
  assert.equal(rooms.length, 13);
  const bay = world.rooms.find((r) => r.level.id === 'pw_g13_baie')!;
  for (const room of rooms) {
    assert.equal(room.level.zone, 2);
    assert.ok(room.worldCol > bay.worldCol, `${room.level.id} lies to the right of the Foundry`);
    const sp = roomSpawnPoint(room.level);
    assert.ok(sp.x < 3 * 64, `${room.level.id}: Nova enters at the left opening`);
  }
  // Always to the right: each room starts where the previous one ends.
  for (let i = 1; i < rooms.length; i++) {
    assert.equal(rooms[i].worldCol, rooms[i - 1].worldCol + rooms[i - 1].level.cols, `${rooms[i].level.id} follows ${rooms[i - 1].level.id}`);
  }
  const exits = world.rooms.filter((r) => r.level.entities.some((e) => e.kind === 'exit')).map((r) => r.level.id);
  assert.ok(!exits.includes('pw_h13_bord'), 'the Edge of the Abyss leads on to La Centrale');
});

for (const def of CH6_ROOMS) {
  test(`L’Abîme: ${def.id} is beatable (recorded solution replays to the exit)`, () => {
    const moves = solutions[def.id];
    assert.ok(moves?.length, `no recorded solution for ${def.id}: run scripts/solve-rooms.ts abyss`);
    const room = world.rooms.find((r) => r.level.id === def.id)!;
    assert.equal(replayPath(room, optsFor(def.id), moves), true, `${def.id}: the recorded path no longer reaches the exit`);
  });
}

test('L’Abîme: each room needs what it teaches', () => {
  const trace = (id: string) => traceSolution(world.rooms.find((r) => r.level.id === id)!, optsFor(id), solutions[id]);
  for (const id of ['pw_h1_lisiere', 'pw_h3_diagonale', 'pw_h4_mur', 'pw_h13_bord']) assert.ok(trace(id).dreams >= 1, `${id} goes through a dream block`);
  const relance = trace('pw_h2_relance');
  assert.ok(relance.dreams >= 1 && relance.dashes >= 2, 'The Relaunch: through the dream, then the dash it gives back');
  const arrow = trace('pw_h5_fleches');
  assert.ok(arrow.arrows >= 1 && arrow.dreams >= 1, 'Arrow and Dream: the arrow, then the dream');
  assert.ok(trace('pw_h6_chapelet').dreams >= 3, 'The Rosary: three dreams in a row');
  assert.ok(trace('pw_h8_tempo').dreams >= 2, 'Syncopated Dream: both dreams, past both tempo walls');
  const envers = trace('pw_h9_envers');
  assert.ok(envers.flips >= 2 && envers.dreams >= 1, 'Upside Down: flip, the dream on the ceiling, flip back');
  assert.ok(trace('pw_h11_puits').dreams >= 2, 'The Dream Shaft climbs from dream to dream');
  const verrou = trace('pw_h10_verrou');
  assert.ok(verrou.switchToggles >= 1 && verrou.dreams >= 2, 'The Locked Dream: the selector opens the second dream');
  const exam = trace('pw_h12_examen');
  assert.ok(exam.arrows >= 1 && exam.dreams >= 1 && exam.dashes >= 2, 'The Exam: arrow, the tempo landing, then the dream');
});
