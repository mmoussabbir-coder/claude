// La Cathédrale de Verre: chapter 10 of the game, and a world to start from in the World Studio. Every room
// has a recorded path (scripts/solve-rooms.ts cathedral) that must still reach the exit when replayed, and that
// must fail once the block the room is about is taken away. Also: the portal rules the chapter leans on.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CH10_ROOMS, createCathedralWorld } from './worlds/glassCathedralWorld';
import { createProtocolWorld, protocolRoomLabel } from './worlds/protocolWorld';
import { compileAsciiRoom } from './worlds/asciiRooms';
import { chaptersOf, roomSpawnPoint } from './chapterStats';
import { makeRoomSim, replayPath, type SolverMove } from './roomSolver';
import { compileWorldToContinuousPlayfield, validateWorld } from './worldSchema';
import { GameSimulation } from './simulation';
import { draftFromTemplate } from './studioWorlds';
import { TILE_SIZE, TileType } from './types';

const solutions = JSON.parse(readFileSync(new URL('./worlds/cathedralSolutions.json', import.meta.url), 'utf8')) as Record<string, SolverMove[]>;
const game = createProtocolWorld();
const compiled = compileWorldToContinuousPlayfield(game, null);
const inGame = (id: string) => {
  const region = compiled.regions.find((r) => r.id === id)!;
  return { abilities: { dash: true, gravityFlip: true, freeze: false }, worldCol0: region.localCol0, worldRow0: region.localRow0 };
};
const roomOf = (id: string) => game.rooms.find((r) => r.level.id === id)!;
const idle = { left: false, right: false, up: false, down: false, jumpHeld: false };
const right = { ...idle, right: true };

/** What each room is about: its path must not work without it. */
const NEEDS: Record<string, string> = {
  pw_l1_premier: '0', pw_l2_chute: '0', pw_l3_labyrinthe: '0', pw_l4_verre: 'G', pw_l5_plafond: '0', pw_l7_fusee: '0',
  pw_l9_echo: 'J', pw_l10_envers: '0', pw_l11_elan: '0', pw_l12_ricochet: 'J', pw_l13_souvenir: 'J', pw_l14_plongeon: '0',
  pw_l15_memoire_chute: 'J', pw_l16_examen: 'J',
};

test('La Cathédrale: the template is a world of its own, valid, with one exit at the end', () => {
  const world = createCathedralWorld();
  assert.equal(world.rooms.length, 16);
  assert.deepEqual(validateWorld(world).filter((i) => i.severity === 'error'), []);
  const exits = world.rooms.filter((r) => r.level.entities.some((e) => e.kind === 'exit')).map((r) => r.level.id);
  assert.deepEqual(exits, ['cath_16_examen']);
  const draft = draftFromTemplate('cathedral', 5000)!;
  assert.ok(draft.id.startsWith('draft_'));
  assert.equal(draft.rooms.length, 16);
});

test('Chapter 10 — La Cathédrale: after the Labo Cryo, in zone 8, and it leads on to L’Observatoire', () => {
  const rooms = game.rooms.filter((r) => r.level.id.startsWith('pw_l'));
  assert.deepEqual(rooms.map((r) => r.level.id), CH10_ROOMS.map((r) => r.id));
  const exam = roomOf('pw_k16_examen');
  for (const room of rooms) {
    assert.equal(room.level.zone, 8);
    assert.ok(room.worldCol > exam.worldCol);
    assert.ok(roomSpawnPoint(room.level).x < 3 * TILE_SIZE, `${room.level.id}: Nova comes in at the left opening`);
  }
  const last = chaptersOf(game)[9];
  assert.deepEqual([last.index, last.firstRoomId], [10, 'pw_l1_premier']);
  assert.equal(protocolRoomLabel('pw_l9_echo', 'fr')?.name, 'LA CATHÉDRALE — L’Écho');
  assert.equal(protocolRoomLabel('pw_l9_echo', 'en')?.name, 'THE CATHEDRAL — The Echo');
  assert.ok(!roomOf('pw_l16_examen').level.entities.some((e) => e.kind === 'exit'), 'the last chamber opens on chapter 11');
});

test('Chapter 10 — La Cathédrale: walking out of the Exam leads to the first portal, and walking back leads to the Exam', () => {
  const level = { ...compiled.level, entities: compiled.level.entities.filter((e) => e.kind !== 'story_trigger') };
  const sim = new GameSimulation(level);
  sim.loadLevel(level, true, { worldMode: true, continuousWorld: { ...compiled, level } });
  const region = (id: string) => compiled.regions.find((r) => r.id === id)!;
  const isIn = (id: string) => {
    const r = region(id);
    const col = sim.player.x / TILE_SIZE - r.localCol0;
    const row = sim.player.y / TILE_SIZE - r.localRow0;
    return col >= 0 && col < r.cols && row >= 0 && row < r.rows;
  };
  const walk = (dir: -1 | 1) => {
    for (let i = 0; i < 90; i++) sim.step(1 / 60, { ...idle, left: dir < 0, right: dir > 0 });
  };
  const exam = region('pw_k16_examen');
  sim.player.x = sim.player.prevX = (exam.localCol0 + exam.cols - 3) * TILE_SIZE;
  sim.player.y = sim.player.prevY = (exam.localRow0 + 8.6) * TILE_SIZE;
  walk(1);
  assert.ok(isIn('pw_l1_premier'), 'she is in the Cathedral');
  assert.equal(sim.deaths, 0);
  walk(-1);
  assert.ok(isIn('pw_k16_examen'), 'she is back in the Exam');
});

for (const def of CH10_ROOMS) {
  test(`Chapter 10 — La Cathédrale: ${def.id} is beatable in the game${NEEDS[def.id] ? ', and its path fails without its blocks' : ''}`, () => {
    const moves = solutions[def.id];
    assert.ok(moves?.length, `no recorded solution for ${def.id}: run scripts/solve-rooms.ts cathedral`);
    assert.equal(replayPath(roomOf(def.id), inGame(def.id), moves), true, `${def.id}: the recorded path no longer reaches the exit`);
    const block = NEEDS[def.id];
    if (!block) return;
    const map = def.map.map((line) => line.replaceAll(block, '.'));
    const bare = compileAsciiRoom({ ...def, map, portals: block === '0' ? undefined : def.portals, x: 0, y: 0 }, 8);
    assert.equal(replayPath(bare, inGame(def.id), moves), false, `${def.id}: the same path works without '${block}'`);
  });
}

/** A small room from a map, with Nova at a cell. */
function lab(map: string[], portals: string[], col: number, row: number) {
  const sim = makeRoomSim(compileAsciiRoom({ id: 'lab', name: 'LAB — lab', hint: '', map, portals, x: 0, y: 0 } as never, 8), { abilities: { dash: true } });
  sim.player.x = sim.player.prevX = col * TILE_SIZE;
  sim.player.y = sim.player.prevY = row * TILE_SIZE;
  return sim;
}

test('Portals: one just used recharges, and the other colours stay open', () => {
  // A leads straight in front of B, which leads to the right-hand cell.
  const sim = lab(['####################', '#.....#.......#....#', '#.....#.......#....#', '#..x.0#0...0..#0...#', '####################'], ['A<', 'A>', 'B<', 'B>!'], 3, 3.6);
  let crossed = 0;
  for (let i = 0; i < 110 && !crossed; i++) {
    sim.step(1 / 60, right);
    if (sim.player.x > 14 * TILE_SIZE) crossed = i;
  }
  assert.ok(crossed > 0, 'through A then B in under two seconds');
});

test('Portals: a fast fall comes out as a flight, a slow step does not', () => {
  const map = ['##############################', '#.x.##.......................#', '#...##.......................#', '#...##.......................#', '#...##.......................#', '#...##0......................#', '#...##.......................#', '#...##.......................#', '#.0.##.......................#', '##############################'];
  const flight = (row: number) => {
    const sim = lab(map, ['A>!', 'A^'], 2.5, row);
    for (let i = 0; i < 200; i++) {
      sim.step(1 / 60, sim.player.x > 6 * TILE_SIZE ? right : idle);
      if (sim.player.x > 6 * TILE_SIZE && sim.player.grounded) break;
    }
    return sim.player.x / TILE_SIZE - 6;
  };
  const high = flight(1.6), low = flight(7.2);
  assert.ok(high > low + 2, `from high up ${high.toFixed(1)} tiles, from low down ${low.toFixed(1)}`);
});

test('A death closes nothing behind her: portals open again, memory empty, glass whole', () => {
  const sim = lab(['##################', '#................#', '#.....J..........#', '#.x...J....0...0.#', '######GG##########', '######..##########', '######^^##########', '##################'], ['A<', 'A>'], 2, 3.6);
  for (let i = 0; i < 30; i++) sim.step(1 / 60, right);
  sim.player.x = sim.player.prevX = 6.9 * TILE_SIZE;
  sim.player.vx = 0;
  for (let i = 0; i < 40 && !sim.celesteRespawn; i++) sim.step(1 / 60, idle);
  assert.ok(sim.glassBlocks.some((g) => g.state !== 'solid'), 'the glass broke');
  if (!sim.celesteRespawn) sim.damagePlayer(true);
  for (let i = 0; i < 100; i++) sim.step(1 / 60, idle);
  assert.equal(sim.celesteRespawn, null, 'she is back');
  assert.equal(sim.player.kineticWave ?? null, null);
  assert.equal(sim.player.portalCd, 0);
  assert.ok(sim.glassBlocks.every((g) => g.state === 'solid'), 'the glass is whole');
  assert.equal(sim.tiles[4][6], TileType.GLASS);
});
