// Chapter 7 — Le Cœur (Finale): every room has a recorded solution found by the room solver with
// the real engine (scripts/solve-rooms.ts finale) and must still replay to completion. Each room
// also combines at least two mechanics cleanly.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createProtocolWorld, protocolRoomLabel } from './worlds/protocolWorld';
import { CH7_ROOMS } from './worlds/finaleRooms';
import { compileWorldToContinuousPlayfield } from './worldSchema';
import { replayPath, traceSolution, type SolverMove } from './roomSolver';
import { roomSpawnPoint } from './chapterStats';

const solutions = JSON.parse(readFileSync(new URL('./worlds/finaleSolutions.json', import.meta.url), 'utf8')) as Record<string, SolverMove[]>;
const world = createProtocolWorld();
const compiled = compileWorldToContinuousPlayfield(world, null);

function optsFor(id: string) {
  const region = compiled.regions.find((r) => r.id === id)!;
  return { abilities: { dash: true, gravityFlip: true }, worldCol0: region.localCol0, worldRow0: region.localRow0 };
}

test('Le Cœur: 4 rooms in zone 4 after L’Abîme, leading into Chapter 8 Le Cryo-Abysse', () => {
  const rooms = world.rooms.filter((r) => r.level.id.startsWith('pw_i'));
  assert.equal(rooms.length, 4);
  const abyssEnd = world.rooms.find((r) => r.level.id === 'pw_h13_bord')!;
  for (const room of rooms) {
    assert.equal(room.level.zone, 4);
    assert.ok(room.worldCol > abyssEnd.worldCol, `${room.level.id} lies to the right of L’Abîme`);
    const sp = roomSpawnPoint(room.level);
    assert.ok(sp.x < 4 * 64, `${room.level.id}: Nova enters near the left edge`);
    assert.ok(protocolRoomLabel(room.level.id, 'en')?.name.startsWith('THE HEART — '), `${room.level.id} has EN label`);
    assert.ok(room.level.entities.some((e) => e.kind === 'shard' || e.kind === 'mega_shard'), `${room.level.id} has optional shard`);
  }
  for (let i = 1; i < rooms.length; i++) {
    assert.equal(rooms[i].worldCol, rooms[i - 1].worldCol + rooms[i - 1].level.cols, `${rooms[i].level.id} follows ${rooms[i - 1].level.id}`);
  }
  const finalRoom = rooms[rooms.length - 1].level;
  assert.equal(finalRoom.id, 'pw_i4_coeur');
  const cryoStart = world.rooms.find((r) => r.level.id === 'pw_j1_degel')!;
  assert.ok(cryoStart.worldCol > rooms[rooms.length - 1].worldCol, 'Chapter 8 lies to the right of pw_i4_coeur');
});

for (const def of CH7_ROOMS) {
  test(`Le Cœur: ${def.id} is beatable (recorded solution replays to exit)`, () => {
    const moves = solutions[def.id];
    assert.ok(moves?.length, `no recorded solution for ${def.id}: run scripts/solve-rooms.ts finale`);
    const room = world.rooms.find((r) => r.level.id === def.id)!;
    assert.equal(replayPath(room, optsFor(def.id), moves), true, `${def.id}: recorded path failed`);
  });
}

test('Le Cœur: each finale room engages combined precision mechanics', () => {
  const trace = (id: string) => traceSolution(world.rooms.find((r) => r.level.id === id)!, optsFor(id), solutions[id]);
  const r1 = trace('pw_i1_seuil');
  assert.ok(r1.dreams >= 2 && r1.dashes >= 2, 'Le Seuil: chains multiple dream blocks and dashes');
  const r2 = trace('pw_i2_cadence');
  assert.ok(r2.beltFrames > 0 && r2.dashes >= 1, 'Contretemps: uses conveyor momentum and dash/beat blocks');
  const r3 = trace('pw_i3_miroir');
  assert.ok(r3.switchToggles >= 1 && r3.flips >= 1 && r3.dreams >= 1, 'Inversion Onirique: flips gravity, toggles selector, dashes through dream');
  const r4 = trace('pw_i4_coeur');
  assert.ok(r4.dreams >= 2 && r4.dashes >= 2, 'Le Cœur Souverain: traverses dream blocks to the Sovereign Exit');
});
