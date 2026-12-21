// Reach of wind turbines and cryo pistons: a per-cell studio setting; unset = the old fixed reach.

import assert from 'node:assert/strict';
import test from 'node:test';
import { applyBrushAt, rotateCellAt } from './editorLogic';
import { cloneLevel, createEmptyLevel, parseLevelJson, serializeLevelJson } from './levelSchema';
import { BEAT_HEAR_TILES, WIND_HEAR_TILES, beatNearness, windNearness } from './audio/windFalloff';
import { nearestBeatBlockTiles } from './simulation/worldMechanics';
import { PISTON_REACH, WIND_REACH, tileReach, withReach } from './reach';
import { GameSimulation, type InputState } from './simulation';
import { PALETTE_ITEMS, TileType, type LevelData } from './types';

const idle: InputState = { left: false, right: false, up: false, down: false, jumpHeld: false };

test('Reach is stored per cell, kept by the brush, rotation and saves; unset is the old reach', () => {
  assert.equal(tileReach(TileType.WIND, 0), 4, 'a turbine from before the setting pushes 4 blocks');
  assert.equal(tileReach(TileType.CRYO_PISTON, 2), 3, 'a piston from before the setting pushes 3 blocks');
  for (let n = WIND_REACH.min; n <= WIND_REACH.max; n++) assert.equal(tileReach(TileType.WIND, withReach(TileType.WIND, 1, n)), n);
  for (let n = PISTON_REACH.min; n <= PISTON_REACH.max; n++)
    assert.equal(tileReach(TileType.CRYO_PISTON, withReach(TileType.CRYO_PISTON, 3, n)), n);
  assert.equal(withReach(TileType.WIND, 3, 9) & 3, 3, 'the rotation bits are untouched');
  assert.equal(withReach(TileType.WIND, 2, 4), 2, 'the default is stored as unset');
  assert.equal(tileReach(TileType.CRYO_PISTON, withReach(TileType.CRYO_PISTON, 0, 99)), PISTON_REACH.max, 'clamped');

  const item = PALETTE_ITEMS.find((p) => p.id === 'tile_wind')!;
  let lvl = createEmptyLevel('Wind', 0, 20, 10);
  lvl = applyBrushAt(lvl, 5, 7, item, withReach(TileType.WIND, 0, 9));
  assert.equal(tileReach(TileType.WIND, lvl.rotations![7][5]), 9, 'the brush stamps the reach');
  const turned = rotateCellAt(lvl, 5, 7).level;
  assert.equal(turned.rotations![7][5] & 3, 1, 'the rotate tool turns the turbine');
  assert.equal(tileReach(TileType.WIND, turned.rotations![7][5]), 9, 'and keeps its reach');
  assert.equal(tileReach(TileType.WIND, cloneLevel(turned).rotations![7][5]), 9);
  const parsed = parseLevelJson(serializeLevelJson(turned));
  assert.ok(parsed.ok);
  if (parsed.ok) assert.equal(tileReach(TileType.WIND, parsed.level.rotations![7][5]), 9, 'JSON keeps it');
});

/** An up-turbine on the floor at col 10; Nova held still `above` cells over it. */
function windLift(reach: number | null, above: number): number {
  const lvl = createEmptyLevel('Wind', 0, 24, 20);
  for (let c = 1; c < 23; c++) lvl.tiles[18][c] = TileType.SOLID;
  lvl.tiles[17][10] = TileType.WIND;
  lvl.rotations![17][10] = reach === null ? 0 : withReach(TileType.WIND, 0, reach);
  lvl.entities = lvl.entities.filter((e) => e.kind !== 'spawn' && e.kind !== 'exit');
  lvl.entities.push({ id: 'sp', kind: 'spawn', col: 3, row: 16 });
  const sim = new GameSimulation(lvl);
  sim.step(1 / 60, idle);
  let vy = 0;
  for (let i = 0; i < 6; i++) {
    sim.player.x = 10.5 * 64;
    sim.player.y = (17 - above + 0.5) * 64;
    sim.player.vx = 0;
    sim.player.vy = 0;
    sim.step(1 / 60, idle);
    vy = sim.player.vy;
  }
  return vy;
}

test('A turbine pushes Nova over exactly its reach', () => {
  assert.ok(windLift(null, 4) < 0, 'default: lifted 4 blocks up');
  assert.ok(windLift(null, 5) > 0, 'default: not 5 blocks up (falls)');
  assert.ok(windLift(8, 8) < 0, 'reach 8: lifted 8 blocks up');
  assert.ok(windLift(8, 9) > 0, 'reach 8: not 9');
  assert.ok(windLift(2, 2) < 0, 'reach 2: lifted 2 blocks up');
  assert.ok(windLift(2, 3) > 0, 'reach 2: not 3');
});

/** An up-piston at (10, 17); returns how many cells above it are ice once Cryo is on. */
function pistonIce(reach: number | null, ceilingRow?: number): number {
  const lvl: LevelData = createEmptyLevel('Piston', 0, 24, 20);
  for (let c = 1; c < 23; c++) lvl.tiles[18][c] = TileType.SOLID;
  lvl.tiles[17][10] = TileType.CRYO_PISTON;
  lvl.rotations![17][10] = reach === null ? 0 : withReach(TileType.CRYO_PISTON, 0, reach);
  if (ceilingRow !== undefined) lvl.tiles[ceilingRow][10] = TileType.SOLID;
  lvl.abilities.freeze = true;
  lvl.entities = lvl.entities.filter((e) => e.kind !== 'spawn' && e.kind !== 'exit');
  // Nova stands two tiles from the piston, well inside her freeze circle.
  lvl.entities.push({ id: 'sp', kind: 'spawn', col: 8, row: 16 });
  const sim = new GameSimulation(lvl);
  sim.freezeAround(sim.player);
  for (let i = 0; i < 40; i++) {
    sim.player.freezeTimer = 2;
    sim.step(1 / 60, idle);
  }
  let n = 0;
  for (let r = 16; r >= 1 && sim.cryoPistonSolidSet.has(r * lvl.cols + 10); r--) n++;
  return n;
}

test('A cryo piston pushes out as many ice blocks as its reach, stopped by a wall', () => {
  assert.equal(pistonIce(null), 3, 'default: 3 blocks');
  assert.equal(pistonIce(1), 1);
  assert.equal(pistonIce(6), 6);
  assert.equal(pistonIce(8), 8);
  assert.equal(pistonIce(6, 13), 3, 'a wall 4 cells up leaves room for 3');
});

/** A right-blowing turbine at col 4; Nova runs right through it (jumping at frame 20 if `jump`). */
function windRun(jump: boolean): number[] {
  const lvl = createEmptyLevel('Wind', 0, 60, 14);
  for (let c = 1; c < 59; c++) lvl.tiles[12][c] = TileType.SOLID;
  lvl.tiles[11][4] = TileType.WIND;
  lvl.rotations![11][4] = 1;
  lvl.entities = lvl.entities.filter((e) => e.kind !== 'spawn' && e.kind !== 'exit');
  lvl.entities.push({ id: 'sp', kind: 'spawn', col: 5, row: 11 });
  const sim = new GameSimulation(lvl);
  const vx: number[] = [];
  for (let f = 0; f < 150; f++) {
    if (jump && f === 20) sim.player.jumpBuf = 0.1;
    sim.step(1 / 60, { ...idle, right: true, jumpHeld: jump && f >= 20 && f < 34 });
    vx.push(sim.player.vx);
  }
  return vx;
}

test('Speed from a wind stream is kept after it, not cut to a run in one frame', () => {
  const run = windRun(false);
  const peak = Math.max(...run);
  assert.ok(peak > 500, `the stream speeds her up past a run (${Math.round(peak)})`);
  const out = run.findIndex((v, i) => i > 10 && v < peak - 1);
  for (let i = out; i < out + 6; i++) assert.ok(run[i] - run[i + 1] < 60, `on the ground it eases (frame ${i}: ${Math.round(run[i])} → ${Math.round(run[i + 1])})`);
  assert.ok(run[out + 12] > 400, 'still well above a run 0.2 s after the stream');
  assert.ok(Math.abs(run[149] - 325) < 15, 'and back to a run after a while');

  const air = windRun(true);
  assert.ok(Math.min(...air.slice(30, 65)) > 520, 'in the air she keeps it for the whole jump');
});

test('A turbine gets louder steadily as Nova walks up to it, never in a jump', () => {
  assert.equal(windNearness(Infinity), 0);
  assert.equal(windNearness(WIND_HEAR_TILES), 0, 'silent from its hearing range');
  assert.ok(windNearness(WIND_HEAR_TILES - 2) > 0, 'heard from far away');
  assert.equal(windNearness(1), 1, 'loudest right next to it');
  let prev = 0;
  for (let d = WIND_HEAR_TILES; d >= 1; d -= 0.25) {
    const v = windNearness(d);
    assert.ok(v >= prev - 1e-9, `louder as she gets closer (${d} tiles)`);
    assert.ok(v - prev < 0.09, `no jump over a quarter tile (${d} tiles: ${prev.toFixed(2)} → ${v.toFixed(2)})`);
    prev = v;
  }
  // The old ramp went from silent at 8 tiles to full at 2; now 8 tiles is still clearly audible.
  assert.ok(windNearness(8) > 0.2 && windNearness(8) < 0.45, `8 tiles: ${windNearness(8).toFixed(2)}`);
  assert.ok(Math.abs(windNearness(4) - 0.5) < 0.05, 'half as loud at 4 tiles');
});

test('A turbine is a solid block: Nova stands on it and cannot walk through it', () => {
  const lvl = createEmptyLevel('Solid', 0, 24, 14);
  for (let c = 1; c < 23; c++) lvl.tiles[12][c] = TileType.SOLID;
  lvl.tiles[11][10] = TileType.WIND;
  lvl.rotations![11][10] = 2; // blowing down, so its stream does not lift her
  lvl.entities = lvl.entities.filter((e) => e.kind !== 'spawn' && e.kind !== 'exit');
  lvl.entities.push({ id: 'sp', kind: 'spawn', col: 5, row: 11 });
  const sim = new GameSimulation(lvl);
  assert.equal(sim.isTileSolid(10, 11), true);
  for (let i = 0; i < 120; i++) sim.step(1 / 60, { ...idle, right: true });
  assert.ok(sim.player.x < 10 * 64, `walking right she is stopped by it (x ${Math.round(sim.player.x)})`);

  sim.player.x = 10.5 * 64;
  sim.player.y = 9.5 * 64;
  sim.player.vy = 0;
  for (let i = 0; i < 60; i++) sim.step(1 / 60, idle);
  assert.ok(sim.player.grounded && sim.player.y < 11 * 64, 'dropped on it, she lands on top');
});

test('Beat blocks tick loud beside them and fade out with distance', () => {
  assert.equal(beatNearness(1), 1, 'full right beside a block');
  assert.ok(Math.abs(beatNearness(3) - 0.5) < 0.05, 'half at 3 tiles');
  assert.equal(beatNearness(BEAT_HEAR_TILES), 0, 'silent from its hearing range');
  assert.equal(beatNearness(30), 0, 'not heard across the room any more');
  let prev = 0;
  for (let d = BEAT_HEAR_TILES; d >= 1; d -= 0.25) {
    const v = beatNearness(d);
    assert.ok(v >= prev - 1e-9 && v - prev < 0.12, `steady, no jump over a quarter tile (${d} tiles)`);
    prev = v;
  }

  const lvl = createEmptyLevel('Beat', 0, 60, 14);
  for (let c = 1; c < 59; c++) lvl.tiles[12][c] = TileType.SOLID;
  lvl.tiles[11][40] = TileType.BEAT_A;
  lvl.tiles[11][41] = TileType.BEAT_B;
  lvl.entities = lvl.entities.filter((e) => e.kind !== 'spawn' && e.kind !== 'exit');
  lvl.entities.push({ id: 'sp', kind: 'spawn', col: 5, row: 11 });
  const sim = new GameSimulation(lvl);
  sim.player.x = 5.5 * 64;
  sim.player.y = 11.5 * 64;
  assert.ok(Math.abs(nearestBeatBlockTiles(sim) - 35) < 0.01, 'distance to the nearest block');
  assert.equal(beatNearness(nearestBeatBlockTiles(sim)), 0, 'so far away it is silent');
  sim.player.x = 38.5 * 64;
  assert.ok(beatNearness(nearestBeatBlockTiles(sim)) > 0.5, 'two tiles away it is clearly heard');
});
