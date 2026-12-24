import { hintForPad } from '../controls';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { abilitiesBefore, chaptersOf, groupChapters } from '../chapterStats';
import { DEMO_CHAPTERS, FULL_GAME_CHAPTERS } from '../demo';
import { replayPath, type SolverMove } from '../roomSolver';
import { GameSimulation } from '../simulation';
import { compileWorldToContinuousPlayfield } from '../worldSchema';
import { getPortalSeams } from '../portalSeams';
import { campaignStyle } from '../style';
import { SCENES } from '../renderer/scenes';
import { createCampaign, roomLabel } from './campaign';
import { CARDS, DEMO_LAST_SCENE, LAST_SCENES } from './cards';
import { CHAPTERS } from './chapters';
import { REMARKS } from './reactions';

const full = createCampaign(false);
const demo = createCampaign(true);
const chapters = groupChapters(full);
const things = full.rooms.flatMap((r) => r.level.entities.map((e) => ({ ...e, room: r.level.id })));

test('twelve performances, every room once', () => {
  assert.equal(chapters.length, 12);
  assert.deepEqual(CHAPTERS.map((c) => c.number), Array.from({ length: 12 }, (_, i) => 29 + i));
  assert.equal(new Set(full.rooms.map((r) => r.level.id)).size, full.rooms.length);
});

test('every room is crossed by the path recorded for it, in its place in the world, without ever turning gravity at will', () => {
  const paths = JSON.parse(fs.readFileSync(new URL('./solutions.json', import.meta.url), 'utf8')) as Record<string, SolverMove[]>;
  const top = Math.min(...full.rooms.map((r) => r.worldRow));
  const failed: string[] = [];
  full.rooms.slice(0, -1).forEach((room) => {
    const id = room.level.id;
    const chapter = chapters.findIndex((c) => c.roomIds.includes(id));
    const envers = chapter > 0 || chapters[0].roomIds.indexOf(id) >= 4;
    const o = { abilities: { dash: true, gravityFlip: false, freeze: chapter >= 8, envers }, worldCol0: room.worldCol, worldRow0: room.worldRow - top };
    if (!paths[id] || !replayPath(room, o, paths[id])) failed.push(id);
  });
  assert.deepEqual(failed, []);
});

test('the last room: the door, then the street on the right or the stage on the left', () => {
  const idle = { left: false, right: false, up: false, down: false, jumpHeld: false, dashHeld: false, magnetAttract: false, magnetRepel: false };
  for (const [way, end] of [['right', 'fin_eteint'], ['left', 'fin_reste']] as const) {
    const room = full.rooms.at(-1)!;
    const world = { ...full, startRoomId: room.level.id, rooms: [{ ...room, worldCol: 0, worldRow: 0 }] };
    const place = compileWorldToContinuousPlayfield(world, null);
    const sim = new GameSimulation(place.level);
    sim.loadLevel(place.level, true, { worldMode: true, continuousWorld: place });
    const seen: string[] = [];
    const walk = (dir: 'left' | 'right', until: string) => {
      for (let i = 0; i < 900 && !seen.includes(until); i++) {
        sim.step(1 / 60, { ...idle, [dir]: true });
        if (sim.pendingCutsceneTrigger) seen.push(sim.pendingCutsceneTrigger);
        sim.pendingCutsceneTrigger = null;
      }
    };
    walk('right', 'ld12_porte');
    walk(way, end);
    assert.deepEqual(seen, ['ld12_porte', end]);
  }
});

test('the story: scenes have one place, their own id, and are said in both languages', () => {
  const story = CHAPTERS.flatMap((c) => c.story);
  assert.equal(new Set(story.map((s) => s.id)).size, story.length);
  for (const s of story) {
    assert.ok(full.rooms.some((r) => r.level.id === s.roomId), `${s.id}: ${s.roomId}`);
    if (s.col >= 0) assert.ok(things.some((e) => e.kind === 'story_trigger' && e.cutsceneId === s.id), s.id);
    if (s.after) assert.ok(story.some((q) => q.id === s.after), s.id);
    for (const b of s.beats) {
      if ('text' in b && b.text) assert.ok(b.text[0].trim() && b.text[1].trim(), s.id);
      if ('picture' in b && typeof b.picture === 'string') assert.ok(b.picture === 'salle' || b.picture === 'carton' || b.picture in SCENES, `${s.id}: ${b.picture}`);
    }
  }
  for (const id of LAST_SCENES) assert.ok(story.some((s) => s.id === id), id);
  // Each chapter opens on the three knocks.
  for (const c of CHAPTERS) assert.equal(c.story.filter((s) => s.beats.some((b) => 'open' in b)).length, 1, c.title[1]);
});

test('a confrontation has its last word', () => {
  const duels = things.filter((e) => e.kind === 'duel');
  assert.deepEqual(duels.map((e) => e.duel).sort(), ['chat', 'colleur', 'falot', 'lapin', 'machine', 'rature', 'treuil']);
  for (const e of duels) assert.ok(full.cutscenes.some((c) => c.id === `duel_${e.duel}`), String(e.duel));
});

test('a card from S. in each performance, a card for each', () => {
  assert.equal(CARDS.length, 12);
  for (const c of chapters) assert.equal(things.filter((e) => e.kind === 'mega_shard' && c.roomIds.includes(e.room)).length, 1, c.title);
});

test('rooms have a name and remarks have their words in French and in English', () => {
  for (const r of full.rooms) for (const lang of ['fr', 'en'] as const) assert.ok(roomLabel(r.level.id, lang)?.name, r.level.id);
  assert.equal(new Set(REMARKS.map((r) => r.id)).size, REMARKS.length);
  for (const r of REMARKS) for (const s of r.say) assert.ok(s.text[0] && s.text[1], r.id);
});

test('one look for each act', () => {
  const looks = chapters.map((c) => [...new Set(c.roomIds.map((id) => campaignStyle(id)))].join());
  assert.deepEqual(looks, [...Array(4).fill('theatre'), ...Array(4).fill('affiche'), ...Array(4).fill('encre')]);
});

test('the demo is the first act, and ends on its own last scene', () => {
  assert.equal(groupChapters(demo).length, DEMO_CHAPTERS);
  const n = demo.rooms.length;
  assert.deepEqual(demo.rooms.map((r) => r.level.tiles), full.rooms.slice(0, n).map((r) => r.level.tiles));
  assert.ok(demo.cutscenes.some((c) => c.id === DEMO_LAST_SCENE));
  assert.ok(demo.rooms.at(-1)!.level.entities.some((e) => e.kind === 'story_trigger' && e.cutsceneId === DEMO_LAST_SCENE));
  for (const world of [demo, full]) {
    const { regions, level } = compileWorldToContinuousPlayfield(world, null);
    assert.equal(getPortalSeams({ continuousRegions: regions, tiles: level.tiles, tilesRevision: 0 }).length, groupChapters(world).length - 1);
  }
});

test('the end of the demo announces the real chapters of the full game, each with its picture', () => {
  assert.deepEqual(FULL_GAME_CHAPTERS.map((c) => [c.index, c.zone, c.rooms]), chapters.slice(DEMO_CHAPTERS).map((c) => [c.index, c.zone, c.roomIds.length]));
  for (const c of FULL_GAME_CHAPTERS) {
    assert.equal(c.title[1].toUpperCase(), CHAPTERS[c.index - 1].title[1]);
    assert.ok(fs.existsSync(new URL(`../../../public/art/demo/ch${c.index}.jpg`, import.meta.url)), `picture of chapter ${c.index}`);
  }
});

test('starting from a chapter gives what the ones before it give', () => {
  const at = (n: number) => abilitiesBefore(full, chaptersOf(full).find((c) => c.index === n)!.firstRoomId);
  assert.deepEqual(at(1), {});
  assert.equal(at(2).envers, true);
  assert.equal(at(9).freeze, undefined);
  assert.equal(at(10).freeze, true);
});

test('on a controller the hints name its buttons, and nothing else changes in them', () => {
  assert.equal(hintForPad('F : passer derrière le décor, et revenir.', 'xbox', 'precision'), 'B : passer derrière le décor, et revenir.');
  assert.equal(hintForPad('C : lance le… lance-le.', 'playstation', 'precision'), '△ : lance le… lance-le.');
  assert.equal(hintForPad('Une fois sèche, réappuie sur E en montant.', 'xbox', 'precision'), 'Une fois sèche, réappuie sur LB en montant.');
  assert.equal(hintForPad('C’est à côté. Fais Encore.', 'xbox', 'precision'), 'C’est à côté. Fais Encore.');
});
