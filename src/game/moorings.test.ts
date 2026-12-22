// Les Amarres: chapter 12 of the game, and a world to start from in the World Studio. Every room has a recorded
// path (scripts/solve-rooms.ts moorings) that must still reach the exit when replayed, and that must fail once the
// anchors are taken away. Also: the rules of the grapple (simulation/grapple.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CH12_ROOMS, createMooringsWorld } from './worlds/mooringsWorld';
import { createProtocolWorld, protocolRoomLabel } from './worlds/protocolWorld';
import { compileAsciiRoom } from './worlds/asciiRooms';
import { chaptersOf, roomSpawnPoint } from './chapterStats';
import { evaluateGamepadSnapshot } from './controls';
import { makeRoomSim, replayPath, type SolverMove } from './roomSolver';
import { compileWorldToContinuousPlayfield, validateWorld } from './worldSchema';
import { GameSimulation } from './simulation';
import { GRAPPLE_RANGE } from './simulation/grapple';
import { draftFromTemplate } from './studioWorlds';
import { TILE_SIZE, TileType } from './types';

const solutions = JSON.parse(readFileSync(new URL('./worlds/mooringsSolutions.json', import.meta.url), 'utf8')) as Record<string, SolverMove[]>;
const game = createProtocolWorld();
const compiled = compileWorldToContinuousPlayfield(game, null);
const regionOf = (id: string) => compiled.regions.find((r) => r.id === id)!;
const inGame = (id: string) => ({ abilities: { dash: true, gravityFlip: true, freeze: false }, worldCol0: regionOf(id).localCol0, worldRow0: regionOf(id).localRow0 });
const roomOf = (id: string) => game.rooms.find((r) => r.level.id === id)!;
const idle = { left: false, right: false, up: false, down: false, jumpHeld: false };
const right = { ...idle, right: true };

test('Les Amarres: the template is a world of its own, valid, with one exit at the end', () => {
  const world = createMooringsWorld();
  assert.equal(world.rooms.length, 20);
  assert.deepEqual(validateWorld(world).filter((i) => i.severity === 'error'), []);
  const exits = world.rooms.filter((r) => r.level.entities.some((e) => e.kind === 'exit')).map((r) => r.level.id);
  assert.deepEqual(exits, ['mor_20_finale']);
  assert.equal(draftFromTemplate('moorings', 5000)!.rooms.length, 20);
});

test('Chapter 12 — Les Amarres: after L’Observatoire, in zone 10, and the game ends there', () => {
  const rooms = game.rooms.filter((r) => r.level.id.startsWith('pw_n'));
  assert.deepEqual(rooms.map((r) => r.level.id), CH12_ROOMS.map((r) => r.id));
  const before = roomOf('pw_m20_finale');
  for (const room of rooms) {
    assert.equal(room.level.zone, 10);
    assert.ok(room.worldCol > before.worldCol);
    assert.ok(roomSpawnPoint(room.level).x < 3 * TILE_SIZE, `${room.level.id}: Nova comes in at the left opening`);
    assert.ok(protocolRoomLabel(room.level.id, 'en')!.hint, `${room.level.id}: an English hint`);
  }
  const last = chaptersOf(game).at(-1)!;
  assert.deepEqual([last.index, last.firstRoomId], [12, 'pw_n1_crochet']);
  assert.equal(protocolRoomLabel('pw_n20_finale', 'fr')?.name, 'LES AMARRES — Larguez les Amarres');
  assert.equal(protocolRoomLabel('pw_n20_finale', 'en')?.name, 'THE MOORINGS — Cast Off');
  const cards = (id: string) => JSON.stringify(game.cutscenes.find((c) => c.id === id)).includes('PROTOTYPE');
  assert.ok(cards('st_c12_finale'), 'the end card plays at the end of chapter 12');
  assert.ok(!cards('st_c11_finale'), 'and no longer at the end of chapter 11');
});

test('Chapter 12 — Les Amarres: walking out of Dawn leads to the first hook, and walking back leads to it', () => {
  const level = { ...compiled.level, entities: compiled.level.entities.filter((e) => e.kind !== 'story_trigger') };
  const sim = new GameSimulation(level);
  sim.loadLevel(level, true, { worldMode: true, continuousWorld: { ...compiled, level } });
  const isIn = (id: string) => {
    const r = regionOf(id);
    const col = sim.player.x / TILE_SIZE - r.localCol0;
    const row = sim.player.y / TILE_SIZE - r.localRow0;
    return col >= 0 && col < r.cols && row >= 0 && row < r.rows;
  };
  const walk = (dir: -1 | 1) => {
    for (let i = 0; i < 90; i++) sim.step(1 / 60, { ...idle, left: dir < 0, right: dir > 0 });
  };
  const dawn = regionOf('pw_m20_finale');
  sim.player.x = sim.player.prevX = (dawn.localCol0 + dawn.cols - 3) * TILE_SIZE;
  sim.player.y = sim.player.prevY = (dawn.localRow0 + 12.6) * TILE_SIZE;
  walk(1);
  assert.ok(isIn('pw_n1_crochet'), 'she is on the docks');
  assert.equal(sim.deaths, 0);
  walk(-1);
  assert.ok(isIn('pw_m20_finale'), 'she is back in Dawn');
});

for (const def of CH12_ROOMS) {
  const calm = def.id === 'pw_n8_quai';
  test(`Chapter 12 — Les Amarres: ${def.id} is beatable in the game${calm ? '' : ', and its path fails without its anchors'}`, () => {
    const moves = solutions[def.id];
    assert.ok(moves?.length, `no recorded solution for ${def.id}: run scripts/solve-rooms.ts moorings`);
    assert.equal(replayPath(roomOf(def.id), inGame(def.id), moves), true, `${def.id}: the recorded path no longer reaches the exit`);
    if (calm) return;
    const bare = compileAsciiRoom({ ...def, extra: [], map: def.map.map((line) => line.replace(/[+g]/g, '.')), x: 0, y: 0 }, 10);
    assert.equal(replayPath(bare, inGame(def.id), moves), false, `${def.id}: the same path works without the anchors`);
  });
}

/* ------------------------------------------------- the rules of the grapple */

const OPEN = ['##############################', ...Array.from({ length: 14 }, () => '#............................#'), '##############################'];
/** An open room with anchors, and Nova in the air at a cell with a speed. */
function yard(anchors: Array<['+' | 'g', number, number]>, x: number, y: number, vx = 0, vy = 0, change?: (put: (c: number, r: number, ch: string) => void) => void, extra?: unknown[]) {
  const map = [...OPEN];
  const put = (c: number, r: number, ch: string) => (map[r] = map[r].slice(0, c) + ch + map[r].slice(c + 1));
  for (const [ch, c, r] of anchors) put(c, r, ch);
  put(2, 14, 'x');
  change?.(put);
  const sim = makeRoomSim(compileAsciiRoom({ id: 'lab', name: 'LAB — lab', hint: '', map, x: 0, y: 0, extra } as never, 10), { abilities: { dash: true, gravityFlip: true } });
  Object.assign(sim.player, { x: x * TILE_SIZE, prevX: x * TILE_SIZE, y: y * TILE_SIZE, prevY: y * TILE_SIZE, vx, vy, grounded: false });
  return sim;
}
const run = (sim: GameSimulation, frames: number, input = idle) => {
  for (let i = 0; i < frames; i++) sim.step(1 / 60, input);
};

test('Grapple: the hook pulls Nova in and throws her along the line of the rope', () => {
  const thrown = (x: number, y: number) => {
    const sim = yard([['+', 12, 8]], x, y);
    sim.player.airDashUsed = true;
    sim.triggerInteract();
    sim.step(1 / 60, idle);
    assert.ok(sim.player.grappleActive, 'caught');
    assert.equal(sim.player.airDashUsed, false, 'her dash is back');
    for (let i = 0; i < 60 && sim.player.grappleActive; i++) sim.step(1 / 60, idle);
    return sim.player;
  };
  const flat = thrown(9, 8.5);
  const steep = thrown(11, 12);
  const dive = thrown(11, 5);
  assert.ok(flat.vx > 500 && flat.vy < 0, 'level: far, and a little up');
  assert.ok(steep.vy < -600 && steep.vx < flat.vx, 'from below: up');
  assert.ok(dive.vy > 300, 'from above: down');
});

test('Grapple: an anchor works once per flight, and again after landing', () => {
  const sim = yard([['+', 8, 11]], 5.5, 12);
  sim.triggerInteract();
  run(sim, 24);
  assert.equal(sim.player.grappleActive, null);
  assert.equal(sim.grappleTarget(sim.player), null, 'spent');
  for (let i = 0; i < 120 && !sim.player.grounded; i++) sim.step(1 / 60, idle);
  sim.player.x = 6 * TILE_SIZE;
  sim.step(1 / 60, idle);
  assert.ok(sim.grappleTarget(sim.player), 'ready again');
});

test('Grapple: out of reach or behind a wall, the rope is not fired', () => {
  const far = yard([['+', 12, 8]], 12.5 - GRAPPLE_RANGE / TILE_SIZE - 0.4, 8.5);
  assert.equal(far.grappleTarget(far.player), null);
  const hidden = yard([['+', 12, 8]], 9, 8.5, 0, 0, (put) => put(10, 8, '#'));
  assert.equal(hidden.grappleTarget(hidden.player), null);
});

test('Grapple: the swing anchor keeps the rope’s length, and a jump lets go along the swing', () => {
  const sim = yard([['g', 12, 5]], 9, 6.5, 300, 0);
  const length = Math.hypot(sim.player.x - 12.5 * TILE_SIZE, sim.player.y - 5.5 * TILE_SIZE);
  sim.triggerInteract();
  let worst = 0;
  for (let i = 0; i < 36; i++) {
    sim.step(1 / 60, right);
    worst = Math.max(worst, Math.abs(Math.hypot(sim.player.x - 12.5 * TILE_SIZE, sim.player.y - 5.5 * TILE_SIZE) - length));
  }
  assert.ok(sim.player.grappleActive?.swing, 'still holding on');
  assert.ok(worst < 14, `the rope stretched by ${worst.toFixed(1)} px`);
  sim.triggerJump(right);
  sim.step(1 / 60, right);
  assert.equal(sim.player.grappleActive, null);
  assert.ok(sim.player.vx > 300 && sim.player.vy < 0, 'thrown forward and up');
});

test('Grapple: a fast swing breaks cracked walls, which come back after a death', () => {
  const sim = yard([['g', 12, 5]], 9, 6.5, 300, 0, (put) => [6, 7, 8, 9].forEach((r) => put(14, r, 'C')));
  const cracks = () => sim.tiles.flat().filter((t) => t === TileType.CRACK).length;
  sim.triggerInteract();
  run(sim, 60, right);
  assert.ok(cracks() < 4, 'broken');
  sim.damagePlayer(true);
  run(sim, 240);
  assert.equal(cracks(), 4, 'back for the next try');
  assert.equal(sim.player.grappleActive, null);
  assert.deepEqual(sim.player.grappleSpent, []);
});

test('Grapple: an anchor on a rail travels, and carries whoever hangs from it', () => {
  const sim = yard([], 12, 9, 0, 0, undefined, [{ kind: 'grapple_node', rotation: 1, col: 12, row: 5, moveDist: 5 }]);
  sim.worldTime = 0;
  sim.step(1 / 60, idle);
  sim.triggerInteract();
  run(sim, 58);
  assert.ok(sim.grappleNodes[0].x > 16.5 * TILE_SIZE, 'at the end of its rail');
  assert.ok(sim.player.grappleActive && sim.player.x > 13 * TILE_SIZE, 'and Nova with it');
});

test('Controller, precision rooms: the grapple is on RB as well as Y, Cryo Freeze on LB', () => {
  const press = (index: number) =>
    evaluateGamepadSnapshot(
      { id: 'Xbox', connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: i === index, value: i === index ? 1 : 0, touched: false })) } as never,
      new Array(17).fill(false),
      'precision'
    ).edges;
  assert.equal(press(5).interact, true);
  assert.equal(press(3).interact, true);
  assert.equal(press(4).freeze, true);
});
