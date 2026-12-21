import test from 'node:test';
import assert from 'node:assert/strict';
import { createProtocolWorld } from './worlds/protocolWorld';
import { createStarterWorld, compileWorldToContinuousPlayfield } from './worldSchema';
import { chaptersOf } from './chapterStats';
import {
  assignPlayerInputDevice,
  deviceKey,
  listInputDeviceChoices,
  swapPlayerInputDevices,
} from './controls';
import { GameSimulation, type InputState } from './simulation';
import {
  CHAIN_MAX_LEN,
  evaluateSyncPlates,
  triggerSoloEchoTwin,
} from './simulation/coopMechanics';
import { TILE_SIZE, TileType, type LevelData, type PlayerSlotConfig } from './types';

const IDLE: InputState = {
  left: false,
  right: false,
  up: false,
  down: false,
  jumpHeld: false,
  dashHeld: false,
};

function makeArena(cols = 32, rows = 14): LevelData {
  const tiles: TileType[][] = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) =>
      r === 0 || r === rows - 1 || c === 0 || c === cols - 1 ? TileType.SOLID : TileType.AIR
    )
  );
  return {
    id: 'coop_chain_arena',
    name: 'Chain Arena',
    hint: '',
    zone: 1,
    precision: true,
    cols,
    rows,
    tiles,
    wires: Array.from({ length: rows }, () => Array.from({ length: cols }, () => 0)),
    rotations: Array.from({ length: rows }, () => Array.from({ length: cols }, () => 0)),
    abilities: {
      gravityFlip: true,
      dash: true,
      freeze: false,
      slowTime: false,
      doubleJump: false,
    },
    entities: [
      { id: 'sp', kind: 'spawn', col: 3, row: rows - 2 },
      { id: 'ex', kind: 'exit', col: cols - 3, row: rows - 2 },
    ],
  };
}

function makeSlots(n: number): PlayerSlotConfig[] {
  const colors = ['#ff4d5a', '#22e6f0', '#ffe033', '#2ee56e'];
  return Array.from({ length: n }, (_, i) => ({
    index: i,
    colorHex: colors[i % colors.length],
    inputKind: i === 0 ? 'kbd_p1' : i === 1 ? 'kbd_p2' : 'pad',
    padIndex: i >= 2 ? i - 2 : undefined,
  }));
}

function stepAll(sim: GameSimulation, inputs: InputState[], frames: number): void {
  const dt = 1 / 60;
  for (let f = 0; f < frames; f++) {
    sim.stepMulti(dt, inputs);
  }
}

test('campaign has 10 chapters and 140 rooms including Chapter 9 Labo Cryo and Chapter 10 La Cathédrale', () => {
  const world = createProtocolWorld();
  const chapters = chaptersOf(world);
  assert.equal(chapters.length, 10);
  assert.equal(world.rooms.length, 140);
  assert.equal(
    world.rooms.filter((r) => r.level.id.startsWith('pw_j')).length,
    10
  );
});

test('chainedPlayers OFF lets P1 run freely far past CHAIN_MAX_LEN', () => {
  const lvl = makeArena(40, 14);
  const sim = new GameSimulation(lvl);
  sim.loadLevel(lvl, true, {
    multiplayer: { mode: 'coop', slots: makeSlots(2), solidPlayers: false, chainedPlayers: false },
  });
  stepAll(sim, [{ ...IDLE, right: true }, IDLE], 150);
  const dist = Math.hypot(sim.players[0].x - sim.players[1].x, sim.players[0].y - sim.players[1].y);
  assert.ok(dist > CHAIN_MAX_LEN + 140, `Expected free separation > ${CHAIN_MAX_LEN + 140}, got ${dist}`);
});

test('chainedPlayers ON holds P1 back at CHAIN_MAX_LEN and anchors grounded P2', () => {
  const lvl = makeArena(40, 14);
  const sim = new GameSimulation(lvl);
  sim.loadLevel(lvl, true, {
    multiplayer: { mode: 'coop', slots: makeSlots(2), solidPlayers: false, chainedPlayers: true },
  });
  const startP2X = sim.players[1].x;
  stepAll(sim, [{ ...IDLE, right: true }, IDLE], 160);
  const p1 = sim.players[0];
  const p2 = sim.players[1];
  const dist = Math.hypot(p1.x - p2.x, p1.y - p2.y);
  assert.ok(dist <= CHAIN_MAX_LEN + 6, `Expected chain clamp <= ${CHAIN_MAX_LEN + 6}, got ${dist}`);
  assert.ok(p2.x > startP2X + 10, 'Taut chain should slightly tug grounded P2');
  assert.ok(p1.vx < 100, `Expected outward sprint velocity cancelled when taut, got vx=${p1.vx}`);
});

test('chainedPlayers ON constrains a 4-player sequential chain (P1-P2-P3-P4)', () => {
  const lvl = makeArena(44, 14);
  const sim = new GameSimulation(lvl);
  sim.loadLevel(lvl, true, {
    multiplayer: { mode: 'coop', slots: makeSlots(4), solidPlayers: false, chainedPlayers: true },
  });
  stepAll(sim, [{ ...IDLE, right: true }, IDLE, IDLE, IDLE], 180);
  for (let i = 0; i < 3; i++) {
    const a = sim.players[i];
    const b = sim.players[i + 1];
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    assert.ok(d <= CHAIN_MAX_LEN + 12, `Link P${i + 1}-P${i + 2} exceeded max len: ${d}`);
  }
});

test('Shoulder Boost launches P2 when solidPlayers is OFF and stays disabled when solidPlayers is ON', () => {
  const lvl = makeArena();
  const simOff = new GameSimulation(lvl);
  simOff.loadLevel(lvl, true, {
    multiplayer: { mode: 'coop', slots: makeSlots(2), solidPlayers: false },
  });
  const baseP1 = simOff.players[0];
  const jumper = simOff.players[1];
  baseP1.x = 10 * TILE_SIZE;
  baseP1.y = 12 * TILE_SIZE;
  baseP1.grounded = true;
  baseP1.vx = 0;
  baseP1.vy = 0;
  jumper.x = baseP1.x;
  jumper.y = baseP1.y - 44;
  jumper.vy = 180;
  jumper.grounded = false;
  jumper.airDashUsed = true;
  stepAll(simOff, [IDLE, IDLE], 2);
  assert.ok(jumper.vy < -400, `Expected Shoulder Boost launch, got vy=${jumper.vy}`);
  assert.equal(jumper.airDashUsed, false);

  const simOn = new GameSimulation(lvl);
  simOn.loadLevel(lvl, true, {
    multiplayer: { mode: 'coop', slots: makeSlots(2), solidPlayers: true },
  });
  simOn.players[0].x = 10 * TILE_SIZE;
  simOn.players[0].y = 12 * TILE_SIZE;
  simOn.players[0].grounded = true;
  simOn.players[1].x = 10 * TILE_SIZE;
  simOn.players[1].y = 12 * TILE_SIZE - 44;
  simOn.players[1].vy = 180;
  simOn.players[1].grounded = false;
  stepAll(simOn, [IDLE, IDLE], 2);
  assert.ok(simOn.players[1].vy > -200, `Expected solidPlayers to suppress auto boost, got vy=${simOn.players[1].vy}`);
});

test('Dash Relay refills both teammates air dashes when brushing past', () => {
  const lvl = makeArena();
  const sim = new GameSimulation(lvl);
  sim.loadLevel(lvl, true, {
    multiplayer: { mode: 'coop', slots: makeSlots(2), solidPlayers: false },
  });
  const a = sim.players[0];
  const b = sim.players[1];
  a.x = 10 * TILE_SIZE;
  a.y = 12 * TILE_SIZE;
  b.x = a.x + 32;
  b.y = a.y;
  a.dashTimer = 0.1;
  a.airDashUsed = true;
  b.airDashUsed = true;
  stepAll(sim, [IDLE, IDLE], 1);
  assert.equal(a.airDashUsed, false);
  assert.equal(b.airDashUsed, false);
});

test('evaluateSyncPlates latches group only when all paired plates are pressed together', () => {
  const lvl = makeArena();
  const sim = new GameSimulation(lvl);
  sim.loadLevel(lvl, true);
  sim.plates = [
    { id: 'pl1', col: 5, row: 12, rotation: 0, pressed: true, latchedByCrate: false, echoTimer: 0, syncGroup: 'g1' },
    { id: 'pl2', col: 10, row: 12, rotation: 0, pressed: false, latchedByCrate: false, echoTimer: 0, syncGroup: 'g1' },
  ];
  evaluateSyncPlates(sim);
  assert.equal(sim.coopSyncLatched.has('g1'), false);
  assert.equal(sim.plates[0].pressed, false);

  sim.plates[0].pressed = true;
  sim.plates[1].pressed = true;
  evaluateSyncPlates(sim);
  assert.equal(sim.coopSyncLatched.has('g1'), true);
  assert.equal(sim.plates[0].pressed, true);
  assert.equal(sim.plates[1].pressed, true);
});

test('triggerSoloEchoTwin places on [C] and swaps on [Up+C]', () => {
  const lvl = makeArena();
  const sim = new GameSimulation(lvl);
  sim.loadLevel(lvl, true);
  sim.plates = [
    { id: 'pl1', col: 5, row: 12, rotation: 0, pressed: false, latchedByCrate: false, echoTimer: 0, syncGroup: 's1' },
  ];
  sim.player.x = 200;
  sim.player.y = 500;
  assert.equal(triggerSoloEchoTwin(sim, false), true);
  assert.ok(sim.coopEchoTwin);
  assert.equal(sim.coopEchoTwin?.x, 200);

  sim.player.x = 600;
  sim.player.y = 500;
  assert.equal(triggerSoloEchoTwin(sim, true), true);
  assert.equal(sim.player.x, 200);
  assert.equal(sim.coopEchoTwin?.x, 600);
});

test('multiplayer camera glides smoothly with zero ping-pong when players straddle a doorway between two rooms', () => {
  const world = createStarterWorld();
  const compiled = compileWorldToContinuousPlayfield(world);
  const reg1 = compiled.regions.find((r) => r.id === world.rooms[0].level.id)!;
  const reg2 = compiled.regions.find((r) => r.id === world.rooms[1].level.id)!;
  const seamX = (reg1.localCol0 + reg1.cols) * TILE_SIZE;
  const floorY = (reg1.localRow0 + 11.5) * TILE_SIZE;

  const sim = new GameSimulation(compiled.level, undefined, {
    worldMode: true,
    continuousWorld: compiled,
    unlockedAbilities: { ...world.startAbilities },
    playedCutscenes: [],
    multiplayer: { mode: 'coop', slots: makeSlots(2), solidPlayers: false, chainedPlayers: true },
  });

  // Scenario 1: P2 in Room 1 (left of seam), P1 in Room 2 (right of seam), linked by chain
  sim.players[1].x = seamX - 90;
  sim.players[1].y = floorY;
  sim.players[1].vx = 0;
  sim.players[1].vy = 0;
  sim.players[1].grounded = true;
  sim.players[0].x = seamX + 90;
  sim.players[0].y = floorY;
  sim.players[0].vx = 0;
  sim.players[0].vy = 0;
  sim.players[0].grounded = true;

  let regionFlips = 0;
  let lastReg = sim.currentRegionId;
  const camXs: number[] = [];
  for (let i = 0; i < 90; i++) {
    sim.stepMulti(1 / 60, [IDLE, IDLE]);
    if (sim.currentRegionId !== lastReg) {
      regionFlips++;
      lastReg = sim.currentRegionId;
    }
    camXs.push(sim.camera.x);
  }
  assert.equal(regionFlips, 0, 'currentRegionId must NOT ping-pong while teammates straddle a doorway');
  assert.equal(sim.currentRegionId, reg1.id);

  // Measure direction reversals after settling (ignore tiny float noise)
  let reversals = 0;
  let prevDir = 0;
  for (let i = 1; i < camXs.length; i++) {
    const d = camXs[i] - camXs[i - 1];
    if (Math.abs(d) > 0.5) {
      const dir = d > 0 ? 1 : -1;
      if (prevDir !== 0 && dir !== prevDir) reversals++;
      prevDir = dir;
    }
  }
  assert.equal(reversals, 0, `Camera must converge monotonically with zero zigzag, got ${reversals} reversals`);

  // Both players stay visible inside the camera view across the seam
  const viewW = sim.camera.w / Math.max(0.5, sim.cameraZoom);
  assert.ok(sim.players[1].x >= sim.camera.x && sim.players[1].x <= sim.camera.x + viewW, 'P2 visible in frame');
  assert.ok(sim.players[0].x >= sim.camera.x && sim.players[0].x <= sim.camera.x + viewW, 'P1 visible in frame');

  // Scenario 2: Both players cross into Room 2 -> currentRegionId advances cleanly to Room 2
  sim.players[1].x = seamX + 40;
  sim.players[0].x = seamX + 180;
  for (let i = 0; i < 10; i++) sim.stepMulti(1 / 60, [IDLE, IDLE]);
  assert.equal(sim.currentRegionId, reg2.id, 'Region advances cleanly when both players enter Room 2');

  // Scenario 3: P2 walks back into Room 1 while P1 stays in Room 2 -> stays on Room 2, zero flips!
  sim.players[1].x = seamX - 60;
  sim.players[0].x = seamX + 120;
  regionFlips = 0;
  lastReg = sim.currentRegionId;
  for (let i = 0; i < 60; i++) {
    sim.stepMulti(1 / 60, [IDLE, IDLE]);
    if (sim.currentRegionId !== lastReg) {
      regionFlips++;
      lastReg = sim.currentRegionId;
    }
  }
  assert.equal(regionFlips, 0, 'Returning teammate must NOT flip currentRegionId back and forth');
  assert.equal(sim.currentRegionId, reg2.id);
});

test('assignPlayerInputDevice assigns free device and auto-swaps when target device is already taken', () => {
  const initial: PlayerSlotConfig[] = [
    { index: 0, colorHex: '#ff4d5a', inputKind: 'kbd_p1' },
    { index: 1, colorHex: '#22e6f0', inputKind: 'pad', padIndex: 0 },
    { index: 2, colorHex: '#ffe033', inputKind: 'pad', padIndex: 1 },
  ];

  // Assign P1 to free Right Keyboard -> only P1 changes, pads stay intact
  const freeAssign = assignPlayerInputDevice(initial, 0, { kind: 'kbd_p2' });
  assert.equal(deviceKey(freeAssign[0]), 'kbd_p2');
  assert.equal(deviceKey(freeAssign[1]), 'pad:0');
  assert.equal(deviceKey(freeAssign[2]), 'pad:1');
  assert.equal(freeAssign[0].colorHex, '#ff4d5a');

  // Assign P1 to Pad #1 (owned by P3) -> P1 and P3 SWAP devices cleanly!
  const swapped = assignPlayerInputDevice(initial, 0, { kind: 'pad', padIndex: 1 });
  assert.equal(deviceKey(swapped[0]), 'pad:1');
  assert.equal(deviceKey(swapped[1]), 'pad:0');
  assert.equal(deviceKey(swapped[2]), 'kbd_p1');
  assert.equal(swapped[0].colorHex, '#ff4d5a');
  assert.equal(swapped[2].colorHex, '#ffe033');
  assert.equal(swapped[0].padIndex, 1);
  assert.equal(swapped[2].padIndex, undefined);

  // Explicit swap P1 <-> P2 preserves colors and player indices
  const pairSwapped = swapPlayerInputDevices(initial, 0, 1);
  assert.equal(deviceKey(pairSwapped[0]), 'pad:0');
  assert.equal(deviceKey(pairSwapped[1]), 'kbd_p1');
  assert.equal(pairSwapped[0].colorHex, '#ff4d5a');
  assert.equal(pairSwapped[1].colorHex, '#22e6f0');

  // Device choices include both keyboards and deduplicated sorted connected/assigned pads
  const choices = listInputDeviceChoices(initial, [2, 0]);
  assert.deepEqual(
    choices.map((c) => deviceKey(c)),
    ['kbd_p1', 'kbd_p2', 'pad:0', 'pad:1', 'pad:2']
  );
});
