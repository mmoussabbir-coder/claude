// L'Observatoire: chapter 11 of the game, and a world to start from in the World Studio. Every room has a
// recorded path (scripts/solve-rooms.ts observatory) that must still reach the exit when replayed, and that must
// fail once the stars are taken away. Also: the rules of the star (simulation/orbit.ts), and the rooms added to
// the demo's chapters 1 and 4, which have recorded paths too.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CH11_ROOMS, createObservatoryWorld } from './worlds/observatoryWorld';
import { createProtocolWorld, protocolRoomLabel } from './worlds/protocolWorld';
import { compileAsciiRoom } from './worlds/asciiRooms';
import { chaptersOf, roomSpawnPoint } from './chapterStats';
import { makeRoomSim, replayPath, type SolverMove } from './roomSolver';
import { compileWorldToContinuousPlayfield, validateWorld } from './worldSchema';
import { GameSimulation } from './simulation';
import { draftFromTemplate } from './studioWorlds';
import { TILE_SIZE } from './types';

const load = (file: string) => JSON.parse(readFileSync(new URL(`./worlds/${file}`, import.meta.url), 'utf8')) as Record<string, SolverMove[]>;
const solutions = load('observatorySolutions.json');
const game = createProtocolWorld();
const compiled = compileWorldToContinuousPlayfield(game, null);
const regionOf = (id: string) => compiled.regions.find((r) => r.id === id)!;
const inGame = (id: string, gravityFlip = true) => {
  const region = regionOf(id);
  return { abilities: { dash: true, gravityFlip, freeze: false }, worldCol0: region.localCol0, worldRow0: region.localRow0 };
};
const roomOf = (id: string) => game.rooms.find((r) => r.level.id === id)!;
const idle = { left: false, right: false, up: false, down: false, jumpHeld: false };
const right = { ...idle, right: true };

test('L’Observatoire: the template is a world of its own, valid, with one exit at the end', () => {
  const world = createObservatoryWorld();
  assert.equal(world.rooms.length, 20);
  assert.deepEqual(validateWorld(world).filter((i) => i.severity === 'error'), []);
  const exits = world.rooms.filter((r) => r.level.entities.some((e) => e.kind === 'exit')).map((r) => r.level.id);
  assert.deepEqual(exits, ['obs_20_finale']);
  assert.equal(draftFromTemplate('observatory', 5000)!.rooms.length, 20);
});

test('Chapter 11 — L’Observatoire: after La Cathédrale, in zone 11, and its last room opens on Les Amarres', () => {
  const rooms = game.rooms.filter((r) => r.level.id.startsWith('pw_m'));
  assert.deepEqual(rooms.map((r) => r.level.id), CH11_ROOMS.map((r) => r.id));
  const before = roomOf('pw_l16_examen');
  for (const room of rooms) {
    assert.equal(room.level.zone, 11);
    assert.ok(room.worldCol > before.worldCol);
    assert.ok(roomSpawnPoint(room.level).x < 3 * TILE_SIZE, `${room.level.id}: Nova comes in at the left opening`);
  }
  const last = chaptersOf(game)[10];
  assert.deepEqual([last.index, last.firstRoomId], [11, 'pw_m1_premiere']);
  assert.equal(protocolRoomLabel('pw_m20_finale', 'fr')?.name, 'L’OBSERVATOIRE — L’Aube');
  assert.equal(protocolRoomLabel('pw_m20_finale', 'en')?.name, 'THE OBSERVATORY — Dawn');
  assert.ok(!roomOf('pw_m20_finale').level.entities.some((e) => e.kind === 'exit'), 'the exit is at the end of chapter 12 now');
  assert.ok(!game.cutscenes.some((c) => c.id === 'st_c10_finale'), 'and no longer at the end of chapter 10');
});

test('Chapter 11 — L’Observatoire: walking out of the Rose Window leads to the first star, and walking back leads to it', () => {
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
  const rose = regionOf('pw_l16_examen');
  sim.player.x = sim.player.prevX = (rose.localCol0 + rose.cols - 3) * TILE_SIZE;
  sim.player.y = sim.player.prevY = (rose.localRow0 + 17.6) * TILE_SIZE;
  walk(1);
  assert.ok(isIn('pw_m1_premiere'), 'she is in the Observatory');
  assert.equal(sim.deaths, 0);
  walk(-1);
  assert.ok(isIn('pw_l16_examen'), 'she is back in the Rose Window');
});

for (const def of CH11_ROOMS) {
  const calm = def.id === 'pw_m8_coupole';
  test(`Chapter 11 — L’Observatoire: ${def.id} is beatable in the game${calm ? '' : ', and its path fails without its stars'}`, () => {
    const moves = solutions[def.id];
    assert.ok(moves?.length, `no recorded solution for ${def.id}: run scripts/solve-rooms.ts observatory`);
    assert.equal(replayPath(roomOf(def.id), inGame(def.id), moves), true, `${def.id}: the recorded path no longer reaches the exit`);
    if (calm) return;
    const map = def.map.map((line) => line.replace(/[zq]/g, '.'));
    const bare = compileAsciiRoom({ ...def, map, x: 0, y: 0 }, 11);
    assert.equal(replayPath(bare, inGame(def.id), moves), false, `${def.id}: the same path works without the stars`);
  });
}

for (const [file, count, flip] of [['fallSolutions.json', 15, false], ['labSolutions.json', 22, false], ['coreSolutions.json', 20, true], ['zeroSolutions.json', 15, true]] as const) {
  const paths = load(file);
  test(`The rooms of the demo's chapters: ${file} has ${count} paths, and each one still works`, () => {
    assert.equal(Object.keys(paths).length, count);
    for (const [id, moves] of Object.entries(paths)) assert.equal(replayPath(roomOf(id), inGame(id, flip), moves), true, `${id}: the recorded path no longer reaches the exit`);
  });
}

/* ------------------------------------------------- the rules of the star */

const OPEN = ['##############################', ...Array.from({ length: 12 }, () => '#............................#'), '#####........................#', '##############################'];
/** An open room with one star at (12, 7), and Nova in the air at a cell with a speed. */
function sky(star: 'z' | 'q', x: number, y: number, vx: number, vy: number, change?: (map: string[]) => void) {
  const map = [...OPEN];
  const put = (c: number, r: number, ch: string) => (map[r] = map[r].slice(0, c) + ch + map[r].slice(c + 1));
  put(12, 7, star);
  put(2, 12, 'x');
  change?.(map);
  const sim = makeRoomSim(compileAsciiRoom({ id: 'lab', name: 'LAB — lab', hint: '', map, x: 0, y: 0 } as never, 11), { abilities: { dash: true, gravityFlip: true } });
  Object.assign(sim.player, { x: x * TILE_SIZE, prevX: x * TILE_SIZE, y: y * TILE_SIZE, prevY: y * TILE_SIZE, vx, vy, grounded: false });
  return sim;
}
/** Steps until `done`, and gives the number of frames (-1 if never). */
function until(sim: GameSimulation, max: number, done: () => boolean, input = idle): number {
  for (let i = 0; i < max; i++) {
    if (done()) return i;
    sim.step(1 / 60, input);
  }
  return done() ? max : -1;
}

test('Star: it catches Nova in the air, gives her dash back, and she turns the way she came', () => {
  const above = sky('z', 10.8, 6, 420, -160);
  above.player.airDashUsed = true;
  assert.ok(until(above, 60, () => !!above.player.orbit, right) >= 0, 'caught');
  assert.equal(above.player.airDashUsed, false);
  const below = sky('z', 10.8, 8.8, 420, -160);
  assert.ok(until(below, 60, () => !!below.player.orbit, right) >= 0, 'caught from below too');
  assert.deepEqual([above.player.orbit!.spin, below.player.orbit!.spin], [1, -1], 'over the top she turns clockwise, underneath the other way');
});

test('Star: a jump lets go in a straight line, faster than she was turning', () => {
  const sim = sky('z', 10, 6.4, 400, 0);
  until(sim, 60, () => !!sim.player.orbit);
  const speed = sim.player.orbit!.speed;
  for (let i = 0; i < 12; i++) sim.step(1 / 60, idle);
  sim.triggerJump(idle);
  sim.step(1 / 60, idle);
  assert.equal(sim.player.orbit, null);
  assert.ok(Math.hypot(sim.player.vx, sim.player.vy) > speed * 1.2, 'thrown');
});

test('Star: a dying star lets go much sooner, goes dark, and is lit again after a death', () => {
  const held = (star: 'z' | 'q') => {
    const sim = sky(star, 10, 6.4, 400, 0);
    until(sim, 60, () => !!sim.player.orbit);
    return { sim, frames: until(sim, 300, () => !sim.player.orbit) };
  };
  const star = held('z');
  const dying = held('q');
  assert.ok(star.frames > 2.3 * dying.frames, `a star ${star.frames} frames, a dying star ${dying.frames}`);
  const cell = 7 * dying.sim.level.cols + 12;
  assert.equal(star.sim.isStarLit(cell), true);
  assert.equal(dying.sim.isStarLit(cell), false);
  dying.sim.damagePlayer(true);
  assert.ok(until(dying.sim, 240, () => !dying.sim.celesteRespawn && dying.sim.isStarLit(cell)) >= 0, 'lit again for the next try');
});

test('Star: a wall on the circle turns her round, spikes on it kill her', () => {
  const wall = sky('z', 10, 6.4, 400, 0, (map) => (map[7] = map[7].slice(0, 14) + '#' + map[7].slice(15)));
  until(wall, 60, () => !!wall.player.orbit);
  const spin = wall.player.orbit!.spin;
  assert.ok(until(wall, 90, () => wall.player.orbit?.spin === -spin) >= 0, 'turned round');
  const spikes = sky('z', 10, 6.4, 400, 0, (map) => (map[7] = map[7].slice(0, 13) + '^' + map[7].slice(14)));
  assert.ok(until(spikes, 120, () => spikes.deaths > 0 || !!spikes.celesteRespawn) >= 0, 'killed');
});

test('Star: walking under it is just walking', () => {
  const sim = sky('z', 3, 12.6, 0, 0, (map) => {
    map[12] = map[12].replace('x', '.');
    map[13] = '##############################';
    map[7] = map[7].replace('z', '.');
    map[11] = map[11].slice(0, 12) + 'z' + map[11].slice(13);
    map[12] = map[12].slice(0, 2) + 'x' + map[12].slice(3);
  });
  let caught = false;
  for (let i = 0; i < 200; i++) {
    sim.step(1 / 60, right);
    caught ||= !!sim.player.orbit;
  }
  assert.equal(caught, false);
  assert.ok(sim.player.x > 18 * TILE_SIZE, 'she walked past');
});
