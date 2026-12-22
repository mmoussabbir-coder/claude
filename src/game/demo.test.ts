import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { groupChapters } from './chapterStats';
import { DEMO_CHAPTERS, FULL_GAME_CHAPTERS, IS_DEMO } from './demo';
import { getPortalSeams } from './portalSeams';
import { makeRoomSim, type SolverMove } from './roomSolver';
import { compileWorldToContinuousPlayfield } from './worldSchema';
import { createProtocolWorld } from './worlds/protocolWorld';
import { getLang, setLang } from './i18n';

const demo = createProtocolWorld(true);
const full = createProtocolWorld(false);
const LAST = 'pw_f7_examen';
const roomOf = (world: typeof demo, id: string) => world.rooms.find((r) => r.level.id === id)!;

test('the game is complete unless it is built as the demo', () => {
  assert.equal(IS_DEMO, false);
  assert.equal(createProtocolWorld().rooms.length, full.rooms.length);
  assert.ok(full.rooms.length > demo.rooms.length);
  assert.ok(!full.cutscenes.some((c) => c.id === 'st_demo_finale'));
});

test('the demo is the first four chapters, every room as in the full game but the last', () => {
  const chapters = groupChapters(demo);
  const all = groupChapters(full);
  assert.equal(chapters.length, DEMO_CHAPTERS);
  assert.deepEqual(chapters.map((c) => c.roomIds), all.slice(0, DEMO_CHAPTERS).map((c) => c.roomIds));
  assert.equal(demo.rooms.length, 72);
  for (const room of demo.rooms) {
    const same = roomOf(full, room.level.id);
    assert.deepEqual([room.worldCol, room.worldRow], [same.worldCol, same.worldRow], room.level.id);
    if (room.level.id !== LAST) assert.deepEqual(room.level.tiles, same.level.tiles, room.level.id);
  }
});

test('the demo ends in its last room: closed on the right, one exit, its own last scene', () => {
  const exits = demo.rooms.filter((r) => r.level.entities.some((e) => e.kind === 'exit'));
  assert.deepEqual(exits.map((r) => r.level.id), [LAST]);
  const { tiles, cols } = exits[0].level;
  assert.ok(tiles.every((row) => row[cols - 1] !== 0), 'no way out to chapter 5');
  const ids = new Set(demo.rooms.map((r) => r.level.id));
  for (const room of demo.rooms)
    for (const e of room.level.entities)
      if (e.kind === 'story_trigger') assert.ok(demo.cutscenes.some((c) => c.id === e.cutsceneId), e.cutsceneId);
  assert.equal(demo.cutscenes.at(-1)!.id, 'st_demo_finale');
  assert.ok(ids.has(demo.startRoomId));
});

test('three airlocks join the four chapters', () => {
  const { regions, level } = compileWorldToContinuousPlayfield(demo, null);
  const pairs = getPortalSeams({ continuousRegions: regions, tiles: level.tiles, tilesRevision: 0 });
  assert.equal(pairs.length, DEMO_CHAPTERS - 1);
});

test('the last room can be crossed, and its exit reached', () => {
  const room = roomOf(demo, LAST);
  // A path the solver found through the open room of the full game, then a walk to the demo's exit.
  const moves = (JSON.parse(fs.readFileSync(new URL('./worlds/demoExamSolution.json', import.meta.url), 'utf8')) as Record<string, SolverMove[]>)[LAST];
  const sim = makeRoomSim(room, { abilities: { dash: true, gravityFlip: true }, exitRow: 6 });
  const idle = { left: false, right: false, up: false, down: false, jumpHeld: false, dashHeld: false, magnetAttract: false, magnetRepel: false };
  for (const m of moves) {
    const hold = m.holdFrames ?? (m.jump === 'none' ? 0 : m.frames);
    for (let i = 0; i < m.frames && sim.outcome === 'none' && !sim.victoryAscension; i++) {
      const input = { ...idle, left: m.dx < 0, right: m.dx > 0, up: m.dy < 0, down: m.dy > 0, jumpHeld: i < hold };
      if (i === 0) {
        if (m.jump === 'press') sim.triggerJump(input);
        if (m.dash) sim.triggerDash({ ...input, dashHeld: true });
        if (m.flip) sim.triggerFlip();
      }
      sim.step(1 / 60, input);
    }
  }
  if (sim.player.gravDir === -1) sim.triggerFlip();
  for (let i = 0; i < 400 && sim.outcome === 'none'; i++) sim.step(1 / 60, { ...idle, right: true });
  assert.equal(sim.deaths, 0);
  assert.equal(sim.outcome, 'victory');
});

test('the end screen announces the real chapters of the full game, each with its picture', () => {
  const rest = groupChapters(full).slice(DEMO_CHAPTERS);
  assert.deepEqual(
    FULL_GAME_CHAPTERS.map((c) => [c.index, c.zone, c.rooms]),
    rest.map((c) => [c.index, c.zone, c.roomIds.length])
  );
  for (const c of FULL_GAME_CHAPTERS) assert.ok(fs.existsSync(new URL(`../../public/art/demo/ch${c.index}.jpg`, import.meta.url)), `picture of chapter ${c.index}`);
});

test('the demo speaks both languages', () => {
  const before = getLang();
  setLang('en');
  assert.match(roomOf(createProtocolWorld(true), LAST).level.name, /Exam/);
  setLang('fr');
  assert.match(roomOf(createProtocolWorld(true), LAST).level.name, /Examen/);
  setLang(before);
});
