import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { countShards, groupChapters } from '../chapterStats';
import { replayPath, type SolverMove } from '../roomSolver';
import { GameSimulation } from '../simulation';
import { campaignStyle, styleOfRoom } from '../style';
import { createCampaign } from './campaign';
import { abilitiesOf, encoreLevel, ENCORES } from './encores';
import { COSTUMES, fillTrunk, owned, trunk, wear, wornCostume } from './wardrobe';

const kept = new Map<string, string>();
Object.assign(globalThis, { localStorage: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) } });

const campaign = createCampaign(false);
const chapters = groupChapters(campaign);

test('one encore per chapter, in its look and its light, that shares no name with a room of the campaign', () => {
  assert.deepEqual(ENCORES.map((e) => e.chapter), chapters.map((c) => c.index));
  for (const e of ENCORES) {
    const ch = chapters[e.chapter - 1];
    assert.equal(e.zone, ch.zone, e.id);
    assert.equal(campaignStyle(e.id), campaignStyle(ch.firstRoomId), e.id);
    assert.equal(styleOfRoom(encoreLevel(e)), campaignStyle(ch.firstRoomId), e.id);
    assert.ok(!campaign.rooms.some((r) => r.level.id === e.id), e.id);
  }
});

test('every encore is crossed by the path recorded for it', () => {
  const paths = JSON.parse(fs.readFileSync(new URL('./encoreSolutions.json', import.meta.url), 'utf8')) as Record<string, SolverMove[]>;
  const failed = ENCORES.filter((e) => !paths[e.id] || !replayPath({ level: encoreLevel(e), worldCol: 0, worldRow: 0 }, { abilities: abilitiesOf(e.chapter) }, paths[e.id])).map((e) => e.id);
  assert.deepEqual(failed, []);
});

test('an encore is played on its own: no checkpoint, the powers of its chapter, a fall brings her back to the start', () => {
  const idle = { left: false, right: false, up: false, down: false, jumpHeld: false, dashHeld: false, magnetAttract: false, magnetRepel: false };
  for (const e of ENCORES) {
    const level = encoreLevel(e);
    assert.ok(!level.entities.some((x) => x.kind === 'checkpoint'), e.id);
    assert.equal(level.entities.filter((x) => x.kind === 'exit').length, 1, e.id);
    const sim = new GameSimulation(level);
    sim.loadLevel(level, true, {});
    const from = sim.player.x;
    assert.equal(sim.level.abilities.envers, true, e.id);
    sim.triggerFlip();
    for (let i = 0; i < 30; i++) sim.step(1 / 60, idle);
    assert.equal(sim.worldSide, 1, e.id);
    for (let i = 0; i < 900 && sim.deaths === 0; i++) sim.step(1 / 60, { ...idle, right: true });
    if (!sim.deaths) continue;
    for (let i = 0; i < 180; i++) sim.step(1 / 60, idle);
    assert.ok(Math.abs(sim.player.x - from) < 130 && sim.outcome === 'none', e.id);
  }
});

test('the tickets of the campaign are enough for every costume, and the costumes come one after the other', () => {
  const total = chapters.reduce((n, c) => n + countShards(campaign, {}, c.roomIds).total, 0);
  const prices = COSTUMES.filter((c) => !c.encores).map((c) => c.tickets);
  assert.deepEqual(prices, [...prices].sort((a, b) => a - b));
  assert.ok(prices.at(-1)! < total, `${total} tickets`);
  assert.deepEqual(owned(0, 0), []);
  assert.equal(owned(total, 0).length, COSTUMES.length - 1);
  assert.deepEqual(owned(0, ENCORES.length), ['vedette']);
});

test('the trunk only fills up: a new run takes nothing back, and each thing is announced once', () => {
  const first = fillTrunk([{ index: 1, got: 6, total: 6 }, { index: 2, got: 1, total: 9 }]);
  assert.deepEqual([first.costumes, first.encores], [['casque'], [1]]);
  const again = fillTrunk([{ index: 1, got: 6, total: 6 }, { index: 2, got: 2, total: 9 }]);
  assert.deepEqual([again.costumes, again.encores], [[], []]);
  fillTrunk([{ index: 1, got: 0, total: 6 }]);
  assert.deepEqual(trunk(), { tickets: 8, chapters: [1] });
  kept.set('gravity_protocol_trunk_v1', '{broken');
  assert.deepEqual(trunk(), { tickets: 0, chapters: [] });
});

test('what she puts on is kept', () => {
  assert.equal(wornCostume(), null);
  wear('suzanne');
  assert.equal(wornCostume(), 'suzanne');
  assert.equal(JSON.parse(kept.get('gravity_protocol_costume_v1')!).id, 'suzanne');
  wear(null);
  assert.equal(wornCostume(), null);
});
