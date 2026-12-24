import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { groupChapters } from '../chapterStats';
import { replayPath, type SolverMove } from '../roomSolver';
import { TILE_SIZE } from '../types';
import { createCampaign, roomLabel } from './campaign';
import { CARDS } from './cards';
import { CHAPTERS } from './chapters';
import { FACTS, notesFor } from './notebook';
import { REMARKS } from './reactions';
import { RESIDENTS } from './residents';
import { GOALS, STORY } from './story';
import { COSTUMES } from './wardrobe';

const full = createCampaign(false);
const chapters = groupChapters(full);
const story = STORY.flat();
const tilesOf = (id: string) => full.rooms.find((r) => r.level.id === id)!.level.tiles;
/** A cell seen from one side of the set: 36 is there from the front only, 37 from behind only. */
const there = (id: string, col: number, row: number, side: number): boolean => {
  const t = tilesOf(id)[row]?.[col] ?? 0;
  return t !== 0 && t !== (side ? 36 : 37);
};

test('everybody stands in free air, on a floor, from both sides of the set, all along their walk', () => {
  for (const [id, people] of Object.entries(RESIDENTS)) {
    assert.ok(full.rooms.some((r) => r.level.id === id), id);
    for (const r of people) for (let col = r.at[0]; col <= (r.to ?? r.at[0]); col++) for (const side of [0, 1]) {
      const at = `${id} ${r.who} ${col},${r.at[1]} side ${side}`;
      assert.ok(!there(id, col, r.at[1], side), `inside a wall: ${at}`);
      if (r.who === 'horn') continue;
      assert.ok(!there(id, col, r.at[1] - 1, side), `head in a wall: ${at}`);
      assert.ok(there(id, col, r.at[1] + 1, side), `no floor: ${at}`);
    }
  }
});

test('whoever speaks is in the room', () => {
  const missing: string[] = [];
  for (const s of story) {
    if (s.aside) continue;
    const here = new Set((RESIDENTS[s.roomId] ?? []).map((r) => (r.who === 'horn' ? 'anselme' : r.who)));
    for (const b of s.beats) {
      if (!('say' in b) || b.say === 'nova' || b.say === 'suzanne' || b.say === s.prop || here.has(b.say as never)) continue;
      // Falot is there in person: he is the one she has to get past.
      if (s.roomId === 'pw_f57_falot' && b.say === 'falot') continue;
      missing.push(`${s.id}: ${b.say}`);
    }
  }
  assert.deepEqual([...new Set(missing)], []);
});

test('no scene can be missed: each plays on the way through its room, in the order they are told', () => {
  const paths = JSON.parse(fs.readFileSync(new URL('./solutions.json', import.meta.url), 'utf8')) as Record<string, SolverMove[]>;
  const top = Math.min(...full.rooms.map((r) => r.worldRow));
  const missed: string[] = [];
  full.rooms.slice(0, -1).forEach((room) => {
    const id = room.level.id;
    const wanted = story.filter((s) => s.roomId === id && s.col >= 0).map((s) => s.id);
    if (!wanted.length || !paths[id]) return;
    const chapter = chapters.findIndex((c) => c.roomIds.includes(id));
    const seen: string[] = [];
    replayPath(room, { abilities: { dash: true, gravityFlip: false, freeze: chapter >= 8, envers: true }, worldCol0: room.worldCol, worldRow0: room.worldRow - top }, paths[id], (sim) => {
      // The solver plays without the story: it is put back.
      if (!sim.storyTriggers.length) for (const e of room.level.entities) if (e.kind === 'story_trigger') sim.storyTriggers.push({ id: e.id, col: e.col, row: e.row, x: (e.col + 0.5) * TILE_SIZE, y: (e.row + 0.5) * TILE_SIZE, cutsceneId: e.cutsceneId, triggered: false, prop: e.prop, aside: e.aside, after: e.after });
      if (sim.pendingCutsceneTrigger && !sim.pendingCutsceneTrigger.startsWith('duel_')) seen.push(sim.pendingCutsceneTrigger);
      sim.pendingCutsceneTrigger = null;
    });
    if (seen.join() !== wanted.join()) missed.push(`${id}: ${wanted} / ${seen}`);
  });
  assert.deepEqual(missed, []);
});

test('nobody has to read while playing: the few words said meanwhile are cries', () => {
  for (const s of story.filter((q) => q.aside)) for (const b of s.beats) if ('say' in b) for (const q of b.text) assert.ok(q.split(/\s+/).length <= 6, `${s.id}: ${q}`);
  // And a sentence of a scene is read at one glance.
  for (const s of story) for (const b of s.beats) if ('say' in b) for (const q of b.text) assert.ok(q.length <= 175, `${s.id} (${q.length}): ${q}`);
});

test('the time that has passed is not given away before it is found out', () => {
  const at = story.findIndex((s) => s.id === 'ld8_carte');
  const years = /quarante ans|trente-six ans|trente ans|forty years|thirty-six years|thirty years/i;
  for (const s of story.slice(0, at)) for (const b of s.beats) if ('say' in b) assert.ok(!years.test(b.text.join()), `${s.id}: ${b.text[0]}`);
  for (const r of REMARKS) for (const s of r.say) assert.ok(!years.test(s.text.join()), r.id);
  for (const c of chapters.slice(0, 8)) for (const id of c.roomIds) for (const l of ['fr', 'en'] as const) assert.ok(!years.test(roomLabel(id, l)!.hint), id);
});

test('an article of the fireman says one thing', () => {
  const says = new Map<string, Set<string>>();
  const read = (text: string, where: string): void => {
    for (const [, n] of text.matchAll(/article (\d+)/gi)) says.set(n, (says.get(n) ?? new Set()).add(where));
  };
  // Those that come back on purpose: 7, the lamp; 31, the rabbit; 40, the word one does not say.
  for (const s of story) for (const b of s.beats) if ('say' in b) read(b.text[0], s.id);
  for (const r of REMARKS) for (const s of r.say) read(s.text[0], r.id);
  for (const c of COSTUMES) read(c.label[0], c.id);
  for (const [n, where] of says) if (!['7', '31', '40'].includes(n)) assert.equal(where.size, 1, `article ${n}: ${[...where]}`);
});

test('nothing religious in what is said or written', () => {
  const words = /\b(église|eglise|church|croix|(?:a|the) cross|prière|prier|pray|prayer|dieu|god|ange|anges|angel|angels|saint|sainte|messe|nonne|nun|sœur clotilde|moine|monk|paradis|heaven|enfer|hell|diable|devil|béni|bless(?:ed)?|chapelet|rosary|chapelle|chapel|miracle|baptiste?|noël|christmas|pâques|easter)\b/i;
  const all: string[] = [...GOALS.flat(), ...CARDS.flat(), ...FACTS.flatMap((f) => [...f.text]), ...COSTUMES.flatMap((c) => [...c.name, ...c.label]), ...REMARKS.flatMap((r) => r.say.flatMap((s) => [...s.text]))];
  for (const s of story) for (const b of [...s.beats, { text: s.title }]) if ('text' in b && b.text) all.push(...b.text);
  for (const r of full.rooms) for (const l of ['fr', 'en'] as const) all.push(roomLabel(r.level.id, l)!.name, roomLabel(r.level.id, l)!.hint);
  assert.deepEqual(all.filter((t) => words.test(t)), []);
});

test('the notebook knows nothing before it has been told, and forgets nothing after', () => {
  for (const f of FACTS) assert.ok(story.some((s) => s.id === f.after), f.after);
  assert.deepEqual([notesFor(new Set(), 1).facts, notesFor(new Set(), 1).chapters], [[], []]);
  const all = notesFor(new Set(story.map((s) => s.id)), 12);
  assert.equal(all.facts.length, FACTS.length);
  assert.equal(all.chapters.length, 12);
  assert.equal(GOALS.length, CHAPTERS.length);
});
