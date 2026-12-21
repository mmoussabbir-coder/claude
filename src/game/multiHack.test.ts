import test from 'node:test';
import assert from 'node:assert/strict';
import { GameSimulation, type EnemyEntity, type InputState } from './simulation';
import { TileType, type LevelData, type PlayerSlotConfig } from './types';

const IDLE: InputState = {
  left: false,
  right: false,
  up: false,
  down: false,
  jumpHeld: false,
  dashHeld: false,
};

function makeSlots(): PlayerSlotConfig[] {
  return [
    { index: 0, colorHex: '#38f9d7', inputKind: 'pad', padIndex: 0 },
    { index: 1, colorHex: '#ff9f43', inputKind: 'pad', padIndex: 1 },
  ];
}

function makeCoopHackSim(): { sim: GameSimulation; droneA: EnemyEntity; droneB: EnemyEntity } {
  const cols = 24;
  const rows = 14;
  const tiles: TileType[][] = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) =>
      r === 0 || r === rows - 1 || c === 0 || c === cols - 1 ? TileType.SOLID : TileType.AIR
    )
  );
  const lvl: LevelData = {
    id: 'coop_hack_test',
    name: 'Coop Hack Arena',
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
      hacking: true,
    },
    entities: [
      { id: 'sp', kind: 'spawn', col: 4, row: rows - 2 },
      { id: 'ex', kind: 'exit', col: cols - 3, row: rows - 2 },
      { id: 'drone_a', kind: 'drone', col: 10, row: rows - 4 },
      { id: 'drone_b', kind: 'drone', col: 14, row: rows - 4 },
    ],
  };

  const sim = new GameSimulation(lvl);
  sim.loadLevel(lvl, true, {
    multiplayer: { mode: 'coop', slots: makeSlots(), solidPlayers: false },
  });

  const droneA = sim.enemies.find((e) => e.id === 'drone_a')!;
  const droneB = sim.enemies.find((e) => e.id === 'drone_b')!;
  assert.ok(droneA && droneB, 'both drones should spawn from level entities');
  droneA.hackCyanWindowTimer = 5.0;
  droneB.hackCyanWindowTimer = 5.0;

  // Disable stun/cooldown interference at start
  sim.players[0].hackCooldown = 0;
  sim.players[1].hackCooldown = 0;

  return { sim, droneA, droneB };
}

test('player 2 hacking an enemy gives control to player 2, not player 1', () => {
  const { sim, droneA } = makeCoopHackSim();
  // Put P2 right next to droneA and P1 far away
  sim.players[0].x = 180;
  sim.players[0].y = droneA.y + 40;
  sim.players[1].x = droneA.x;
  sim.players[1].y = droneA.y + 40;

  sim.triggerHack(IDLE, 1);

  assert.equal(sim.players[1].hackedEnemyId, droneA.id);
  assert.equal(sim.players[0].hackedEnemyId, null);
});

test('cannot hack an enemy that is already hacked by another player', () => {
  const { sim, droneA } = makeCoopHackSim();
  sim.enemies = [droneA];
  sim.players[0].x = droneA.x;
  sim.players[0].y = droneA.y + 40;
  sim.players[1].x = droneA.x;
  sim.players[1].y = droneA.y + 40;

  sim.triggerHack(IDLE, 1);
  assert.equal(sim.players[1].hackedEnemyId, droneA.id);
  assert.equal(sim.isEnemyHackable(droneA), false);

  // P1 tries to steal droneA -> denied!
  sim.triggerHack(IDLE, 0);
  assert.equal(sim.players[0].hackedEnemyId, null);
  assert.equal(sim.players[1].hackedEnemyId, droneA.id);
});

test('each player can hack and independently control their own enemy at the same time', () => {
  const { sim, droneA, droneB } = makeCoopHackSim();
  sim.players[0].x = droneB.x;
  sim.players[0].y = droneB.y + 30;
  sim.players[1].x = droneA.x;
  sim.players[1].y = droneA.y + 30;

  sim.triggerHack(IDLE, 1);
  assert.equal(sim.players[1].hackedEnemyId, droneA.id);

  sim.triggerHack(IDLE, 0);
  assert.equal(sim.players[0].hackedEnemyId, droneB.id);

  const ax0 = droneA.x;
  const bx0 = droneB.x;

  // P1 moves LEFT, P2 moves RIGHT
  const p1Input: InputState = { ...IDLE, left: true };
  const p2Input: InputState = { ...IDLE, right: true };
  for (let i = 0; i < 8; i++) {
    sim.stepMulti(1 / 60, [p1Input, p2Input], false);
  }

  assert.ok(droneB.x < bx0 - 5, `expected P1's droneB to move left (was ${bx0}, now ${droneB.x})`);
  assert.ok(droneA.x > ax0 + 5, `expected P2's droneA to move right (was ${ax0}, now ${droneA.x})`);

  // Ejecting P2 releases only droneA, P1 keeps droneB
  sim.triggerHack(IDLE, 1);
  assert.equal(sim.players[1].hackedEnemyId, null);
  assert.equal(sim.players[0].hackedEnemyId, droneB.id);
});

test('stepMulti updates hackCandidateId per player and excludes already-hacked enemy', () => {
  const { sim, droneA, droneB } = makeCoopHackSim();
  sim.players[0].x = droneA.x;
  sim.players[0].y = droneA.y + 30;
  sim.players[1].x = droneA.x;
  sim.players[1].y = droneA.y + 30;

  sim.triggerHack(IDLE, 1);
  assert.equal(sim.players[1].hackedEnemyId, droneA.id);

  sim.stepMulti(1 / 60, [IDLE, IDLE], false);

  // P1 should NOT target droneA (already controlled by P2); should lock droneB if in range or null
  assert.notEqual(sim.players[0].hackCandidateId, droneA.id);
  assert.equal(sim.players[0].hackCandidateId, droneB.id);
  assert.equal(sim.players[1].hackCandidateId, null);
});
