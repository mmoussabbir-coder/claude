// Chapter 7 — La Centrale: every room has a recorded solution, found by the room solver with the real
// engine (scripts/solve-rooms.ts), and it must still reach the exit when replayed. Each room must also
// need what it teaches. If a room or the physics changes, run
// `npx tsx scripts/solve-rooms.ts central <room ids>` to prove it again. While designing rooms,
// `npx tsx scripts/try-rooms.ts central --without=$` also checks they can't be finished without the nodes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createProtocolWorld } from './worlds/protocolWorld';
import { CH7_ROOMS } from './worlds/centralRooms';
import { compileAsciiRoom } from './worlds/asciiRooms';
import { compileWorldToContinuousPlayfield } from './worldSchema';
import { makeRoomSim, replayPath, traceSolution, type SolverMove } from './roomSolver';
import { roomSpawnPoint } from './chapterStats';
import { TileType, WireType } from './types';
import type { InputState } from './simulation';

const solutions = JSON.parse(readFileSync(new URL('./worlds/centralSolutions.json', import.meta.url), 'utf8')) as Record<string, SolverMove[]>;
const world = createProtocolWorld();
const compiled = compileWorldToContinuousPlayfield(world, null);
const IDLE: InputState = { left: false, right: false, up: false, down: false, jumpHeld: false, dashHeld: false, magnetAttract: false, magnetRepel: false };

function optsFor(id: string) {
  const region = compiled.regions.find((r) => r.id === id)!;
  return { abilities: { dash: true, gravityFlip: true }, worldCol0: region.localCol0, worldRow0: region.localRow0 };
}

test('La Centrale: 15 rooms in zone 6 (its own) after the Abyss, entered from the left; the Transformer opens onto the Archives', () => {
  const rooms = world.rooms.filter((r) => r.level.id.startsWith('pw_i'));
  assert.equal(rooms.length, 15);
  const edge = world.rooms.find((r) => r.level.id === 'pw_h13_bord')!;
  for (const room of rooms) {
    assert.equal(room.level.zone, 6);
    assert.ok(room.worldCol > edge.worldCol, `${room.level.id} lies to the right of the Abyss`);
    assert.ok(roomSpawnPoint(room.level).x < 3 * 64, `${room.level.id}: Nova enters at the left opening`);
  }
  for (let i = 1; i < rooms.length; i++) {
    assert.equal(rooms[i].worldCol, rooms[i - 1].worldCol + rooms[i - 1].level.cols, `${rooms[i].level.id} follows ${rooms[i - 1].level.id}`);
  }
  const exits = world.rooms.filter((r) => r.level.entities.some((e) => e.kind === 'exit')).map((r) => r.level.id);
  assert.ok(!exits.includes('pw_i13_transformateur'), 'the Transformer opens onto chapter 8: no exit of its own');
});

test('Room maps: ":" is a Tesla wire in the air, ";" a Tesla wire inside the rock, "$" a Tesla node', () => {
  // The Conducting Rock: the node on the ledge, the wire into the rock, out into the air on the far side.
  const { level } = compileAsciiRoom({ ...CH7_ROOMS[2], x: 0, y: 0 }, 6);
  const cell = (c: number, r: number) => [level.tiles[r][c], level.wires[r][c]];
  assert.deepEqual(cell(5, 6), [TileType.TESLA_NODE, WireType.NONE]);
  assert.deepEqual(cell(6, 6), [TileType.SOLID, WireType.CONDUIT]);
  assert.deepEqual(cell(19, 11), [TileType.AIR, WireType.CONDUIT]);
  assert.deepEqual(cell(20, 11), [TileType.AIR, WireType.NONE]);
});

for (const def of CH7_ROOMS) {
  test(`La Centrale: ${def.id} is beatable (recorded solution replays to the exit)`, () => {
    const moves = solutions[def.id];
    assert.ok(moves?.length, `no recorded solution for ${def.id}: run scripts/solve-rooms.ts central`);
    const room = world.rooms.find((r) => r.level.id === def.id)!;
    assert.equal(replayPath(room, optsFor(def.id), moves), true, `${def.id}: the recorded path no longer reaches the exit`);
  });
}

test('La Centrale: each room needs what it teaches', () => {
  const trace = (id: string) => traceSolution(world.rooms.find((r) => r.level.id === id)!, optsFor(id), solutions[id]);
  for (const id of ['pw_i1_prise', 'pw_i2_jaillissement', 'pw_i3_roche', 'pw_i4_aiguillage', 'pw_i5_saut_de_ligne', 'pw_i11_court_circuit', 'pw_i13_transformateur']) {
    assert.ok(trace(id).teslaRides >= 1, `${id} rides a Tesla wire`);
  }
  assert.ok(trace('pw_i6_relais').teslaRides >= 3, 'The Relay: three nodes, one after the other');
  assert.ok(trace('pw_i7_turbines').glueFrames > 0, 'The Turbine Hall shows the Mag-Grip');
  const brake = trace('pw_i8_frein');
  assert.ok(brake.teslaRides >= 2 && brake.glueFrames > 0, 'The Brake: thrown onto the glue pad, then the next node');
  const noRunUp = trace('pw_i9_sans_elan');
  assert.ok(noRunUp.teslaRides >= 1 && noRunUp.glueFrames > 0, 'No Run-Up: from the glue, through the node');
  assert.ok(trace('pw_i10_rythme').teslaRides >= 2, 'Grid Rhythm: bounced off the full wall into the second node');
  const exam = trace('pw_i12_examen');
  assert.ok(exam.teslaRides >= 2 && exam.glueFrames > 0, 'The Exam: the junction, the chimney, the glue, the last node');
});

/** Dashes right into the first node of a room and rides holding `held`; where does Nova end up? */
function rideHolding(id: string, held: Partial<InputState>): 'exit' | 'dead' | 'stuck' {
  const def = CH7_ROOMS.find((r) => r.id === id)!;
  const room = compileAsciiRoom({ ...def, x: 0, y: 0 }, 6);
  const sim = makeRoomSim(room, { abilities: { dash: true } });
  const node = def.map.findIndex((line) => line.includes('$'));
  const nodeCol = def.map[node].indexOf('$');
  for (let i = 0; i < 200 && sim.player.x < (nodeCol - 0.6) * 64; i++) sim.step(1 / 60, { ...IDLE, right: true });
  sim.triggerDash({ ...IDLE, right: true, dashHeld: true });
  for (let f = 0; f < 300; f++) {
    sim.step(1 / 60, { ...IDLE, ...held });
    if (sim.deaths) return 'dead';
    if (sim.player.x >= (def.map[0].length - 0.7) * 64) return 'exit';
  }
  return 'stuck';
}

test('Tesla junctions: the direction held across the wire takes the side branch, even with forward held too', () => {
  // The Junction: holding up-right on a wire running right turns up (it used to go straight on, into spikes).
  const sim = makeRoomSim(compileAsciiRoom({ ...CH7_ROOMS[3], x: 0, y: 0 }, 3), { abilities: { dash: true } });
  for (let i = 0; i < 200 && sim.player.x < 4.4 * 64; i++) sim.step(1 / 60, { ...IDLE, right: true });
  sim.triggerDash({ ...IDLE, right: true, dashHeld: true });
  let turnedUp = false;
  for (let f = 0; f < 60; f++) {
    sim.step(1 / 60, { ...IDLE, right: true, up: true });
    if (sim.teslaSurf && sim.teslaSurf.dirY < 0) turnedUp = true;
  }
  assert.ok(turnedUp, 'up-right at the junction takes the branch up');
  // The Short Circuit: two junctions, one inside the rock. Down-right the whole way is the line that lives.
  assert.equal(rideHolding('pw_i11_court_circuit', { right: true, down: true }), 'exit');
  assert.equal(rideHolding('pw_i11_court_circuit', {}), 'dead', 'straight on at the first junction: spikes');
  assert.equal(rideHolding('pw_i11_court_circuit', { down: true }), 'dead', 'straight down at the second junction: spikes');
});

test('Grid Rhythm: whatever the arrival time, arriving on a full wall wins and a hollow one kills', () => {
  const room = world.rooms.find((r) => r.level.id === 'pw_i10_rythme')!;
  const region = compiled.regions.find((r) => r.id === 'pw_i10_rythme')!;
  let full = 0;
  let hollow = 0;
  for (const startDelay of [0, 80, 160]) {
    for (let wait = 0; wait <= 190; wait += 10) {
      const sim = makeRoomSim(room, { abilities: { dash: true }, worldCol0: region.localCol0, worldRow0: region.localRow0, startDelay });
      const p = sim.player;
      for (let i = 0; i < 80 && p.x < 3.6 * 64; i++) sim.step(1 / 60, { ...IDLE, right: true });
      for (let i = 0; i < wait; i++) sim.step(1 / 60, IDLE);
      sim.triggerDash({ ...IDLE, right: true, dashHeld: true });
      let out = -1;
      let wallFull = false;
      let won = false;
      for (let f = 0; f < 260 && !sim.deaths && !won; f++) {
        const riding = !!sim.teslaSurf;
        // The same answer every time: dash up-right a quarter second after leaving the wire.
        if (out >= 0 && f === out + 17) sim.triggerDash({ ...IDLE, right: true, up: true, dashHeld: true });
        sim.step(1 / 60, IDLE);
        if (riding && !sim.teslaSurf && out < 0) {
          out = f;
          wallFull = sim.beatPhaseOn;
        }
        won = p.x >= 27.3 * 64;
      }
      if (wallFull) full++;
      else hollow++;
      assert.equal(won, wallFull, `arriving ${startDelay + wait} frames late on a ${wallFull ? 'full' : 'hollow'} wall`);
    }
  }
  assert.ok(full >= 20 && hollow >= 20, `both cases happen (${full} full, ${hollow} hollow)`);
});
