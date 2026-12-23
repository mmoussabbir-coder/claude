// Walking, then running; and the powers a room is tried with.
import assert from 'node:assert/strict';
import test from 'node:test';
import { powersAt, powersToTry, withEntranceSpawn } from './chapterStats';
import { createCampaign } from './doublure/campaign';
import { createEmptyLevel } from './levelSchema';
import { asRoomId } from './onlineProtocol';
import { GameSimulation } from './simulation';
import { RUN_SPEED, WALK_SPEED } from './simulation/stride';
import { TILE_SIZE, TileType, type LevelData, type PlayerSlotConfig } from './types';

const IDLE = { left: false, right: false, up: false, down: false, jumpHeld: false, dashHeld: false, magnetAttract: false, magnetRepel: false };
const RIGHT = { ...IDLE, right: true };
const LEFT = { ...IDLE, left: true };

function floor(): LevelData {
  const l = createEmptyLevel('floor', 4, 60, 14);
  l.tiles = l.tiles.map((row, r) => row.map((_, c) => (r === 0 || r >= 12 || c === 0 || c === 59 ? TileType.SOLID : TileType.AIR)));
  l.entities = [{ id: 's', kind: 'spawn', col: 20, row: 11 }];
  return l;
}
function standing(players = 1): GameSimulation {
  const sim = new GameSimulation(floor());
  const slots: PlayerSlotConfig[] = Array.from({ length: players }, (_, i) => ({ index: i, colorHex: '#ffffff', inputKind: 'pad', padIndex: i }));
  sim.loadLevel(floor(), true, players > 1 ? { multiplayer: { mode: 'coop', slots, solidPlayers: false } } : undefined);
  for (let i = 0; i < 30; i++) players > 1 ? sim.stepMulti(1 / 60, slots.map(() => IDLE)) : sim.step(1 / 60, IDLE);
  assert.ok(sim.player.grounded);
  return sim;
}
const run = (sim: GameSimulation, frames: number, input = RIGHT): number[] => Array.from({ length: frames }, () => (sim.step(1 / 60, input), sim.player.vx));

test('she sets off at a walk, and runs after about half a second, faster and faster', () => {
  const v = run(standing(), 48);
  assert.ok(v[5] >= WALK_SPEED * 0.9 && v[5] < WALK_SPEED * 1.2, `after 0.1 s: ${v[5]}`);
  assert.ok(v[14] < 185, `a quarter of a second is still a walk: ${v[14]}`);
  assert.ok(v[41] >= RUN_SPEED - 1, `0.7 s: ${v[41]}`);
  // Each tenth of a second adds more than the one before, until the run is reached.
  const gain = [12, 18, 24, 30].map((i) => v[i] - v[i - 6]);
  for (let i = 1; i < gain.length; i++) assert.ok(gain[i] > gain[i - 1], gain.join(' '));
});

test('a tap is a step, a turn in full run keeps some of the run, and a stop starts from the walk again', () => {
  const tap = standing();
  const from = tap.player.x;
  run(tap, 6);
  run(tap, 30, IDLE);
  assert.ok(tap.player.x - from < TILE_SIZE / 2, `${tap.player.x - from}px`);
  const sim = standing();
  run(sim, 60);
  const back = run(sim, 40, LEFT);
  assert.ok(back[16] < -WALK_SPEED * 1.4, `turning: ${back[16]}`);
  run(sim, 30, IDLE);
  assert.ok(run(sim, 6)[5] < WALK_SPEED * 1.2);
});

test('a jump from a standstill reaches as far as a jump at the walk or the run would let it: the air is not slowed', () => {
  const sim = standing();
  const from = sim.player.x;
  sim.triggerJump({ ...RIGHT, jumpHeld: true });
  let frames = 0;
  do sim.step(1 / 60, { ...RIGHT, jumpHeld: true });
  while (++frames < 200 && !(frames > 5 && sim.player.grounded));
  assert.ok((sim.player.x - from) / TILE_SIZE > 3.6, `${(sim.player.x - from) / TILE_SIZE} cells`);
  // She lands running, and goes on running.
  assert.ok(run(sim, 3)[2] >= RUN_SPEED - 1);
});

test('several players walk and run as one alone does', () => {
  const one = run(standing(), 45);
  const sim = standing(2);
  const two = Array.from({ length: 45 }, () => (sim.stepMulti(1 / 60, [RIGHT, IDLE]), sim.players[0].vx));
  for (const i of [5, 20, 44]) assert.ok(Math.abs(one[i] - two[i]) < 1, `${i}: ${one[i]} ${two[i]}`);
});

test('a room of the story is tried with the powers she has there', () => {
  const world = createCampaign();
  const at = (id: string) => world.rooms.find((r) => r.level.id === id)!.level;
  const door = world.rooms.findIndex((r) => r.level.entities.some((e) => e.abilityKey === 'envers'));
  const [before, after] = [world.rooms[door].level, world.rooms[door + 1].level];
  assert.deepEqual([Boolean(powersAt(world, before.id).envers), powersAt(world, after.id).envers], [false, true]);
  for (const id of ['pw_g50_recto', after.id]) {
    const got = powersToTry(at(id), world);
    assert.ok(got.envers && got.dash, id);
    const room = withEntranceSpawn({ ...at(id), abilities: got });
    const sim = new GameSimulation(room);
    sim.loadLevel(room, true);
    for (let i = 0; i < 30; i++) sim.step(1 / 60, IDLE);
    sim.triggerFlip();
    assert.equal(sim.worldSide, 1, `${id}: the set turns`);
  }
  // The other side is still a surprise in the rooms before it.
  assert.ok(!powersToTry(before, world).envers);
});

test('a room of one’s own with blocks of one side only can be turned, unless a curtain does it', () => {
  const own = floor();
  own.tiles[8][30] = TileType.FACE_BACK;
  assert.equal(powersToTry(own, null).envers, true);
  own.tiles[9][34] = TileType.CURTAIN;
  assert.ok(!powersToTry(own, null).envers);
  assert.ok(!powersToTry(floor(), null).envers);
});

test('online, the place to start from is the id of a room and nothing else', () => {
  assert.equal(asRoomId('pw_g50_recto'), 'pw_g50_recto');
  for (const bad of ['', '<b>', 'a b', 'x'.repeat(80), 4, null, undefined, {}]) assert.equal(asRoomId(bad), null);
});
