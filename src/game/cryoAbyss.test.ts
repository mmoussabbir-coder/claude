// Chapter 8 — Le Cryo-Abysse (The Cryo-Abyss): every room has a recorded solution verified against
// the real engine (scripts/solve-rooms.ts cryo) and must replay to completion. Key rooms also assert
// engagement with Cryo-Freeze, Cryo Pistons, Frozen Water, Glass, Sticky Mag-Grip, Kinetic Memory,
// Switch Selectors, Dream Blocks, and Gravity Flip.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createProtocolWorld, protocolRoomLabel } from './worlds/protocolWorld';
import { CH8_ROOMS } from './worlds/cryoAbyssRooms';
import { compileWorldToContinuousPlayfield } from './worldSchema';
import { replayPath, traceSolution, type SolverMove } from './roomSolver';
import { roomSpawnPoint } from './chapterStats';
import { TileType } from './types';

const solutions = JSON.parse(
  readFileSync(new URL('./worlds/cryoAbyssSolutions.json', import.meta.url), 'utf8')
) as Record<string, SolverMove[]>;
const world = createProtocolWorld();
const compiled = compileWorldToContinuousPlayfield(world, null);

function optsFor(id: string) {
  const room = world.rooms.find((r) => r.level.id === id)!;
  const def = CH8_ROOMS.find((r) => r.id === id)!;
  const region = compiled.regions.find((r) => r.id === id)!;
  const hasPickup = room.level.entities.some((e) => e.kind === 'ability_pickup' && e.abilityKey === 'freeze');
  return {
    abilities: {
      dash: true,
      gravityFlip: true,
      ...(hasPickup ? {} : { freeze: true }),
    },
    worldCol0: region.localCol0,
    worldRow0: region.localRow0,
    exitRow: room.level.entities.some((e) => e.kind === 'exit') ? undefined : def.exit + 1,
  };
}

test('Le Cryo-Abysse: 10 rooms in zone 7 after Le Cœur, ending with Exit Portal in pw_j10_trone', () => {
  const rooms = world.rooms.filter((r) => r.level.id.startsWith('pw_j'));
  assert.equal(rooms.length, 10);
  const heartEnd = world.rooms.find((r) => r.level.id === 'pw_i4_coeur')!;
  for (const room of rooms) {
    assert.equal(room.level.zone, 7, `${room.level.id} belongs to Bio-Abyss (Zone 7)`);
    assert.ok(room.worldCol > heartEnd.worldCol, `${room.level.id} lies to the right of Le Cœur`);
    const sp = roomSpawnPoint(room.level);
    assert.ok(sp.x < 4 * 64, `${room.level.id}: Nova enters near the left edge`);
    assert.ok(protocolRoomLabel(room.level.id, 'en')?.name.startsWith('THE CRYO-ABYSS — '), `${room.level.id} has EN label`);
    assert.ok(protocolRoomLabel(room.level.id, 'fr')?.name.startsWith('LE CRYO-ABYSSE — '), `${room.level.id} has FR label`);
  }
  for (let i = 1; i < rooms.length; i++) {
    assert.equal(
      rooms[i].worldCol,
      rooms[i - 1].worldCol + rooms[i - 1].level.cols,
      `${rooms[i].level.id} follows ${rooms[i - 1].level.id}`
    );
  }
  const exits = world.rooms.filter((r) => r.level.entities.some((e) => e.kind === 'exit')).map((r) => r.level.id);
  assert.deepEqual(exits, ['pw_j10_trone']);

  // Verify the chapter genuinely uses all 7 newly introduced campaign block types.
  const tileSet = new Set<number>();
  for (const { level } of rooms) {
    for (const row of level.tiles) for (const t of row) tileSet.add(t);
  }
  for (const tile of [
    TileType.CRYO_PISTON,
    TileType.WATER,
    TileType.GLASS,
    TileType.STICKY,
    TileType.ONEWAY,
    TileType.LASER_GATE,
    TileType.KINETIC_MEM,
  ]) {
    assert.ok(tileSet.has(tile), `Chapter 8 must use tile type ${TileType[tile]}`);
  }
});

for (const def of CH8_ROOMS) {
  test(`Le Cryo-Abysse: ${def.id} is beatable (recorded solution replays to exit)`, () => {
    const moves = solutions[def.id];
    assert.ok(moves?.length, `no recorded solution for ${def.id}: run scripts/solve-rooms.ts cryo`);
    const room = world.rooms.find((r) => r.level.id === def.id)!;
    assert.equal(replayPath(room, optsFor(def.id), moves), true, `${def.id}: recorded path failed`);
  });
}

test('Le Cryo-Abysse: signature rooms actively engage Cryo & new block mechanics', () => {
  const trace = (id: string) => traceSolution(world.rooms.find((r) => r.level.id === id)!, optsFor(id), solutions[id]);

  const r1 = trace('pw_j1_degel');
  assert.ok(r1.freezes >= 1, 'Le Dégel: picks up Cryo module and triggers freeze');

  const r2 = trace('pw_j2_catapulte');
  assert.ok(r2.freezes >= 1 && r2.pistonLaunches >= 1 && r2.stickyFrames > 0, 'Double Catapulte: freeze + piston launch + sticky perch');

  const r3 = trace('pw_j3_pont_canons');
  assert.ok(r3.freezes >= 1 && r3.dashes >= 2, 'Ponts & Canons: uses freeze and dashes');

  const r4 = trace('pw_j4_verre_givre');
  assert.ok(r4.freezes >= 1 && r4.pistonLaunches >= 1 && r4.glassFrames > 0, 'Verre & Givre: freeze + piston + glass');

  const r6 = trace('pw_j6_memoire');
  assert.ok(r6.freezes >= 1 && r6.frozenWaterFrames > 0, 'Mémoire Gelée: freezes water crossing');

  const r8 = trace('pw_j8_synchro');
  assert.ok(r8.freezes >= 1 && r8.switchToggles >= 1 && r8.dreams >= 1 && r8.frozenWaterFrames > 0, 'Cryo-Tempo: freeze + frozen water + switch + dream');

  const r9 = trace('pw_j9_inversion');
  assert.ok(r9.freezes >= 1 && r9.flips >= 1 && r9.dreams >= 1, 'Abysse Inversé: freeze + gravity flip + dream');

  const r10 = trace('pw_j10_trone');
  assert.ok(
    r10.reached && r10.freezes >= 1 && r10.glassFrames > 0 && r10.frozenWaterFrames > 0 && r10.kineticTriggers >= 2,
    'Le Sanctuaire Cryo: freeze + glass + frozen water + kinetic memory nodes to Exit Portal'
  );
});
