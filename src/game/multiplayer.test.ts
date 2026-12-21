import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateAllGamepads,
  resolveSplitKeyboardAction,
  type GamepadLike,
} from './controls';
import {
  GhostRecorder,
  interpolateGhostPose,
  nearestGhostTimeDiff,
} from './ghosts';
import {
  RACE_RECORDS_STORAGE_KEY,
  loadRaceRecords,
  recordChapterRaceWin,
} from './raceRecords';
import { GameSimulation, type InputState } from './simulation';
import { TILE_SIZE, TileType, type LevelData, type PlayerSlotConfig } from './types';

const IDLE: InputState = {
  left: false,
  right: false,
  up: false,
  down: false,
  jumpHeld: false,
  dashHeld: false,
};

function makeTestArena(cols = 24, rows = 14): LevelData {
  const tiles: TileType[][] = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) =>
      r === 0 || r === rows - 1 || c === 0 || c === cols - 1 ? TileType.SOLID : TileType.AIR
    )
  );
  return {
    id: 'mp_test_arena',
    name: 'MP Arena',
    hint: '',
    zone: 3,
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

function makeSlots(count: number): PlayerSlotConfig[] {
  const colors = ['#ff4d5a', '#ff9429', '#ffe033', '#2ee56e', '#22e6f0', '#4f8cff', '#b366ff', '#ff66c4'];
  return Array.from({ length: count }, (_, i) => ({
    index: i,
    colorHex: colors[i] ?? '#8affc8',
    inputKind: i === 0 ? 'kbd_p1' : i === 1 ? 'kbd_p2' : 'pad',
    padIndex: i >= 2 ? i - 2 : undefined,
  }));
}

test('split keyboard maps P1 left side and P2 right side cleanly in AZERTY and QWERTY without collisions', () => {
  // P1 AZERTY (ZQSD) & QWERTY (WASD)
  assert.deepEqual(resolveSplitKeyboardAction('KeyW', 'z', 'azerty'), { playerIndex: 0, action: 'up' });
  assert.deepEqual(resolveSplitKeyboardAction('KeyA', 'q', 'azerty'), { playerIndex: 0, action: 'left' });
  assert.deepEqual(resolveSplitKeyboardAction('KeyS', 's', 'azerty'), { playerIndex: 0, action: 'down' });
  assert.deepEqual(resolveSplitKeyboardAction('KeyD', 'd', 'azerty'), { playerIndex: 0, action: 'right' });
  assert.deepEqual(resolveSplitKeyboardAction('Space', ' ', 'azerty'), { playerIndex: 0, action: 'jump' });
  assert.deepEqual(resolveSplitKeyboardAction('ShiftLeft', 'Shift', 'azerty'), { playerIndex: 0, action: 'dash' });
  assert.deepEqual(resolveSplitKeyboardAction('KeyF', 'f', 'azerty'), { playerIndex: 0, action: 'flip' });

  assert.deepEqual(resolveSplitKeyboardAction('KeyW', 'w', 'qwerty'), { playerIndex: 0, action: 'up' });
  assert.deepEqual(resolveSplitKeyboardAction('KeyA', 'a', 'qwerty'), { playerIndex: 0, action: 'left' });

  // P2 Right side (Arrows + K/L/J + RShift/Enter/Period + Numpad)
  assert.deepEqual(resolveSplitKeyboardAction('ArrowLeft', 'ArrowLeft', 'azerty'), { playerIndex: 1, action: 'left' });
  assert.deepEqual(resolveSplitKeyboardAction('ArrowRight', 'ArrowRight', 'qwerty'), { playerIndex: 1, action: 'right' });
  assert.deepEqual(resolveSplitKeyboardAction('KeyK', 'k', 'azerty'), { playerIndex: 1, action: 'jump' });
  assert.deepEqual(resolveSplitKeyboardAction('ShiftRight', 'Shift', 'qwerty'), { playerIndex: 1, action: 'jump' });
  assert.deepEqual(resolveSplitKeyboardAction('KeyL', 'l', 'azerty'), { playerIndex: 1, action: 'dash' });
  assert.deepEqual(resolveSplitKeyboardAction('Enter', 'Enter', 'qwerty'), { playerIndex: 1, action: 'dash' });
  assert.deepEqual(resolveSplitKeyboardAction('KeyJ', 'j', 'azerty'), { playerIndex: 1, action: 'flip' });
  assert.deepEqual(resolveSplitKeyboardAction('KeyH', 'h', 'azerty'), { playerIndex: 0, action: 'hack' });
  assert.deepEqual(resolveSplitKeyboardAction('KeyU', 'u', 'qwerty'), { playerIndex: 1, action: 'hack' });
  assert.deepEqual(resolveSplitKeyboardAction('Numpad4', '4', 'qwerty'), { playerIndex: 1, action: 'hack' });

  // P1 & P2 movement/action codes never collide across the same key
  const p1Codes = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'KeyF', 'KeyH', 'KeyC', 'KeyV'];
  const p2Codes = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyK', 'KeyL', 'KeyJ', 'KeyU', 'Numpad4', 'ShiftRight', 'Slash', 'Period'];
  for (const c of p1Codes) {
    assert.equal(resolveSplitKeyboardAction(c, '', 'qwerty')?.playerIndex, 0);
  }
  for (const c of p2Codes) {
    assert.equal(resolveSplitKeyboardAction(c, '', 'qwerty')?.playerIndex, 1);
  }
});

test('evaluateAllGamepads reads 2 to 4 connected gamepads with independent held inputs and edges', () => {
  const mkPad = (id: string, axisX: number, downButtons: number[]): GamepadLike => ({
    connected: true,
    id,
    axes: [axisX, 0, 0, 0],
    buttons: Array.from({ length: 16 }, (_, i) => ({
      pressed: downButtons.includes(i),
      value: downButtons.includes(i) ? 1 : 0,
    })),
  });

  const pads: Array<GamepadLike | null> = [
    mkPad('Xbox Controller 1', -0.9, [0]), // Jump + left
    mkPad('DualSense 2', 0.95, [2]),      // Dash + right
    null,
    mkPad('Pro Controller 3', 0, [1]),    // Flip
  ];
  const prevByPad: Record<number, boolean[]> = {
    0: Array(16).fill(false),
    1: Array(16).fill(false),
    3: Array(16).fill(false),
  };

  const results = evaluateAllGamepads(pads, prevByPad, 'precision');
  assert.equal(results.length, 3);

  assert.equal(results[0].padIndex, 0);
  assert.equal(results[0].held.left, true);
  assert.equal(results[0].edges.jump, true);
  assert.equal(results[0].edges.dash, false);

  assert.equal(results[1].padIndex, 1);
  assert.equal(results[1].family, 'playstation');
  assert.equal(results[1].held.right, true);
  assert.equal(results[1].edges.dash, true);

  assert.equal(results[2].padIndex, 3);
  assert.equal(results[2].family, 'nintendo');
  assert.equal(results[2].edges.flip, true);
});

test('stepMulti simulates 3 players independently (run, jump, dash) and updates framing zoom', () => {
  const lvl = makeTestArena(36, 16);
  const sim = new GameSimulation(lvl);
  sim.loadLevel(lvl, true, {
    multiplayer: { mode: 'coop', slots: makeSlots(3), solidPlayers: false },
  });

  assert.equal(sim.players.length, 3);
  assert.equal(sim.player, sim.players[0]);

  // Settle players on ground
  for (let i = 0; i < 12; i++) sim.stepMulti(1 / 60, [IDLE, IDLE, IDLE]);

  const startX0 = sim.players[0].x;
  const startX1 = sim.players[1].x;
  const startY2 = sim.players[2].y;

  // Player 2 jumps while Player 0 runs right and Player 1 dashes right
  sim.triggerJump(IDLE, 2);
  sim.triggerDash({ ...IDLE, right: true }, 1);

  for (let i = 0; i < 18; i++) {
    sim.stepMulti(1 / 60, [
      { ...IDLE, right: true },
      { ...IDLE, right: true, dashHeld: true },
      { ...IDLE, jumpHeld: true },
    ]);
  }

  assert.ok(sim.players[0].x > startX0 + 30, 'P1 runs right');
  assert.ok(sim.players[1].x > startX1 + 80, 'P2 dashes further right');
  assert.ok(sim.players[2].y < startY2 - 20, 'P3 jumps upward independently');

  // Spread players far apart (within 1050px catch-up pull) and verify framing zoom zooms out within [0.70, 1.0]
  sim.players[0].x = TILE_SIZE * 2;
  sim.players[1].x = TILE_SIZE * 18;
  sim.players[2].x = TILE_SIZE * 10;
  for (let i = 0; i < 40; i++) {
    sim.stepMulti(1 / 60, [IDLE, IDLE, IDLE]);
  }
  assert.ok(sim.cameraZoom < 0.98 && sim.cameraZoom >= 0.7, `cameraZoom=${sim.cameraZoom}`);
});

test('bubble respawn rescues one fallen player on teammate touch, while total wipe resets room', () => {
  const lvl = makeTestArena(24, 14);
  const sim = new GameSimulation(lvl);
  sim.loadLevel(lvl, true, {
    multiplayer: { mode: 'coop', slots: makeSlots(2), solidPlayers: false },
  });

  // Settle players on ground
  for (let i = 0; i < 15; i++) sim.stepMulti(1 / 60, [IDLE, IDLE]);
  sim.players[0].invuln = 0;
  sim.players[1].invuln = 0;

  // P2 dies to a hazard while P1 lives -> P2 enters bubbleRespawn (no celesteRespawn wipe)
  sim.damagePlayer(true, sim.players[1]);
  assert.ok(sim.players[1].bubbleRespawn !== null, 'P2 enters bubble when P1 is still alive');
  assert.equal(sim.celesteRespawn, null);
  assert.equal(sim.players[1].deaths, 1);

  // Move P2 bubble onto P1 after bubble grace expires -> pops immediately!
  sim.players[1].bubbleRespawn!.grace = 0;
  sim.players[1].x = sim.players[0].x;
  sim.players[1].y = sim.players[0].y;
  sim.stepMulti(1 / 60, [IDLE, IDLE]);
  assert.equal(sim.players[1].bubbleRespawn, null, 'P2 pops out of bubble when touched by P1');

  // Now kill both remaining living players -> celesteRespawn triggers room reset
  sim.players[0].invuln = 0;
  sim.players[1].invuln = 0;
  sim.damagePlayer(true, sim.players[0]);
  sim.damagePlayer(true, sim.players[1]);
  assert.ok(sim.celesteRespawn !== null, 'Full squad wipe triggers room celesteRespawn');
});

test('solidPlayers option allows P2 to stand cleanly on P1 head', () => {
  const lvl = makeTestArena(20, 14);
  const sim = new GameSimulation(lvl);
  sim.loadLevel(lvl, true, {
    multiplayer: { mode: 'coop', slots: makeSlots(2), solidPlayers: true },
  });

  // Settle P1 on floor
  for (let i = 0; i < 20; i++) sim.stepMulti(1 / 60, [IDLE, IDLE]);

  // Drop P2 directly onto P1's head
  sim.players[1].x = sim.players[0].x;
  sim.players[1].y = sim.players[0].y - sim.players[0].h - 6;
  sim.players[1].vx = 0;
  sim.players[1].vy = 40;
  for (let i = 0; i < 20; i++) sim.stepMulti(1 / 60, [IDLE, IDLE]);

  assert.equal(sim.players[1].grounded, true, 'P2 stands grounded on P1');
  assert.ok(sim.players[1].y < sim.players[0].y - sim.players[0].h * 0.8, 'P2 rests atop P1');
});

test('exit victory pulls teammates and Race mode records winner room wins and finish time', () => {
  const lvl = makeTestArena(20, 14);
  const sim = new GameSimulation(lvl);
  sim.loadLevel(lvl, true, {
    multiplayer: { mode: 'race', slots: makeSlots(2), solidPlayers: false },
  });

  for (let i = 0; i < 10; i++) sim.stepMulti(1 / 60, [IDLE, IDLE]);

  // P2 reaches exit portal first
  sim.players[1].x = sim.exitPoint.x;
  sim.players[1].y = sim.exitPoint.y - 52;
  sim.stepMulti(1 / 60, [IDLE, IDLE]);

  assert.ok(sim.victoryAscension !== null, 'exit triggers victoryAscension');
  assert.equal(sim.raceLastWinner, 1);
  assert.equal(sim.players[1].raceRoomWins, 1);
  assert.ok(typeof sim.players[1].raceFinishTime === 'number');

  // Complete ascension -> all players arrive at portal and outcome becomes victory
  for (let i = 0; i < 60; i++) sim.stepMulti(1 / 60, [IDLE, IDLE]);
  assert.equal(sim.outcome, 'victory');
  assert.ok(Math.hypot(sim.players[0].x - sim.exitPoint.x, sim.players[0].y - (sim.exitPoint.y - 52)) < 8);
});

test('GhostRecorder, interpolation, split delta, and recordChapterRaceWin work accurately', () => {
  const rec = new GhostRecorder(2);
  rec.record(0, 100, 200, 1, 1, false);
  rec.record(0.5, 200, 160, 1, 1, true);
  assert.equal(rec.samples.length, 2);

  const run = {
    chapterIndex: 2,
    totalTime: 12.5,
    samples: rec.samples,
    updatedAt: Date.now(),
  };

  const mid = interpolateGhostPose(run, 0.25);
  assert.ok(mid !== null);
  assert.ok(Math.abs(mid.x - 150) < 0.5);
  assert.ok(Math.abs(mid.y - 180) < 0.5);
  assert.equal(mid.dashing, true);

  const diffBehind = nearestGhostTimeDiff(run, 0.8, 202, 160);
  assert.ok(diffBehind !== null && Math.abs(diffBehind - 0.3) < 0.05);

  // Mock localStorage for race records check
  const store = new Map<string, string>();
  const prevStorage = (globalThis as { localStorage?: Storage }).localStorage;
  (globalThis as { localStorage: Storage }).localStorage = {
    get length() { return store.size; },
    clear() { store.clear(); },
    getItem(k: string) { return store.get(k) ?? null; },
    key(i: number) { return Array.from(store.keys())[i] ?? null; },
    removeItem(k: string) { store.delete(k); },
    setItem(k: string, v: string) { store.set(k, v); },
  };
  try {
    const r1 = recordChapterRaceWin(3, 45.2, 1);
    assert.equal(r1.newBest, true);
    assert.equal(r1.records[3].winnerSlot, 1);

    const r2 = recordChapterRaceWin(3, 52.0, 0);
    assert.equal(r2.newBest, false);
    assert.equal(r2.records[3].bestTime, 45.2);

    const r3 = recordChapterRaceWin(3, 39.8, 0);
    assert.equal(r3.newBest, true);
    assert.equal(loadRaceRecords()[3].bestTime, 39.8);
    assert.ok(store.has(RACE_RECORDS_STORAGE_KEY));
  } finally {
    if (prevStorage) (globalThis as { localStorage: Storage }).localStorage = prevStorage;
    else delete (globalThis as { localStorage?: Storage }).localStorage;
  }
});

test('stepMulti simulates 8 simultaneous players cleanly and evaluateAllGamepads supports 6+ gamepads', () => {
  const lvl = makeTestArena(36, 16);
  const sim = new GameSimulation(lvl);
  sim.loadLevel(lvl, true, {
    multiplayer: { mode: 'race', slots: makeSlots(8), solidPlayers: false },
  });

  assert.equal(sim.players.length, 8);
  const uniqueColors = new Set(sim.players.map((p) => p.colorHex));
  assert.equal(uniqueColors.size, 8, 'all 8 players should receive distinct colors');

  // Verify spawn stagger stays bounded inside arena and off left/right walls
  for (const pl of sim.players) {
    assert.ok(pl.x > TILE_SIZE && pl.x < (lvl.cols - 1) * TILE_SIZE);
  }

  const idle8 = Array.from({ length: 8 }, () => IDLE);
  for (let i = 0; i < 12; i++) sim.stepMulti(1 / 60, idle8);

  const startX0 = sim.players[0].x;
  const startY7 = sim.players[7].y;
  sim.triggerJump(IDLE, 7);
  for (let i = 0; i < 18; i++) {
    const inputs = idle8.map((inp, idx) =>
      idx === 0 ? { ...inp, right: true } : idx === 7 ? { ...inp, jumpHeld: true } : inp
    );
    sim.stepMulti(1 / 60, inputs);
  }
  assert.ok(sim.players[0].x > startX0 + 30, 'P1 runs independently in 8-player match');
  assert.ok(sim.players[7].y < startY7 - 20, 'P8 jumps independently in 8-player match');

  // Killing P8 while P1..P7 live sends P8 to bubble without wiping room
  sim.players[7].invuln = 0;
  sim.damagePlayer(true, sim.players[7]);
  assert.ok(sim.players[7].bubbleRespawn !== null, 'P8 enters bubble respawn');
  assert.equal(sim.celesteRespawn, null);

  // P8 reaches exit first in race mode after popping out -> crowns P8 cleanly
  sim.players[7].bubbleRespawn = null;
  sim.players[7].x = sim.exitPoint.x;
  sim.players[7].y = sim.exitPoint.y - 52;
  sim.stepMulti(1 / 60, idle8);
  assert.equal(sim.raceLastWinner, 7);
  assert.equal(sim.players[7].raceRoomWins, 1);

  // Verify evaluateAllGamepads handles 6 gamepads (plus 2 keyboard slots = 8 players total)
  const pads: Array<GamepadLike | null> = Array.from({ length: 6 }, (_, i) => ({
    connected: true,
    id: `Pad ${i + 1}`,
    axes: [i % 2 === 0 ? 1 : -1, 0, 0, 0],
    buttons: Array.from({ length: 16 }, (_, b) => ({ pressed: b === 0 && i === 5, value: b === 0 && i === 5 ? 1 : 0 })),
  }));
  const results = evaluateAllGamepads(pads, {}, 'precision');
  assert.equal(results.length, 6);
  assert.equal(results[5].padIndex, 5);
  assert.equal(results[5].edges.jump, true);
  assert.equal(results[5].held.left, true);
});


test('each player freezes only the water around themself, and that ice holds until their freeze ends', () => {
  const lvl = makeTestArena(44, 14);
  lvl.abilities.freeze = true;
  for (let c = 1; c < 43; c++) lvl.tiles[12][c] = TileType.SOLID;
  for (let c = 10; c < 40; c++) lvl.tiles[11][c] = TileType.WATER;
  const sim = new GameSimulation(lvl);
  sim.loadLevel(lvl, true, {
    multiplayer: { mode: 'coop', slots: makeSlots(2), solidPlayers: false },
  });
  const [p1, p2] = sim.players;
  // Both stay within the co-op catch-up distance (about 16 tiles) of each other.
  p1.x = 6.5 * TILE_SIZE;
  p1.y = 10.5 * TILE_SIZE;
  p2.x = 16.5 * TILE_SIZE;
  p2.y = 9.5 * TILE_SIZE;

  sim.triggerFreeze(1);
  assert.ok(p2.freezeTimer > 0 && p1.freezeTimer === 0, 'only P2 cast it');
  assert.equal(sim.isTileSolid(16, 11), true, 'water under P2 freezes');
  assert.equal(sim.isTileSolid(10, 11), false, 'water next to P1, out of P2 reach, stays liquid');

  // P2 walks on: the ice she made stays, and the water she reaches freezes.
  p2.x = 22.5 * TILE_SIZE;
  sim.stepMulti(1 / 60, [IDLE, IDLE]);
  assert.equal(p2.bubbleRespawn, null);
  assert.equal(sim.isTileSolid(13, 11), true, 'ice left behind holds');
  assert.equal(sim.isTileSolid(26, 11), true, 'water she walked up to freezes');
  assert.equal(sim.isTileSolid(30, 11), false, 'water beyond her reach stays liquid');

  p2.freezeTimer = 0.01;
  sim.stepMulti(1 / 60, [IDLE, IDLE]);
  assert.equal(sim.isTileSolid(13, 11), false, 'all of it thaws when her freeze ends');
  assert.equal(p2.frozenCells.size, 0);
});
