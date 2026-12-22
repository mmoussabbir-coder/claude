import test from 'node:test';
import assert from 'node:assert/strict';
import { EN, FR } from './i18nStrings';
import { setLang } from './i18n';
import { createProtocolWorld, protocolRoomLabel } from './worlds/protocolWorld';
import { chaptersOf } from './chapterStats';
import { validateLevel } from './levelSchema';
import { validateWorld } from './worldSchema';
import { DEFAULT_DISPLAY_SETTINGS, loadDisplaySettings, mergePlatformSaves } from './platform';
import { DEFAULT_USER_SETTINGS, loadUserSettings } from './settings';
import { loadRaceRecords, recordChapterRaceWin } from './raceRecords';
import { GhostRecorder, loadGhostRuns, saveBestGhostRun } from './ghosts';

function extractPlaceholders(s: string): string[] {
  const matches = s.match(/\{[a-zA-Z0-9_]+\}/g) ?? [];
  return Array.from(new Set(matches)).sort();
}

test('QA i18n parity: FR and EN define identical non-empty keys and placeholder variables', () => {
  const frKeys = Object.keys(FR).sort();
  const enKeys = Object.keys(EN).sort();

  const missingInEn = frKeys.filter((k) => !(k in EN));
  const extraInEn = enKeys.filter((k) => !(k in FR));
  assert.deepEqual(missingInEn, [], `Missing EN keys: ${missingInEn.join(', ')}`);
  assert.deepEqual(extraInEn, [], `Extra EN keys: ${extraInEn.join(', ')}`);

  for (const key of frKeys) {
    const frVal = (FR as Record<string, string>)[key];
    const enVal = (EN as Record<string, string>)[key];
    assert.ok(typeof frVal === 'string' && frVal.trim().length > 0, `Empty FR string for ${key}`);
    assert.ok(typeof enVal === 'string' && enVal.trim().length > 0, `Empty EN string for ${key}`);
    assert.deepEqual(
      extractPlaceholders(frVal),
      extractPlaceholders(enVal),
      `Placeholder mismatch on key "${key}": FR="${frVal}" vs EN="${enVal}"`
    );
  }
});

test('QA campaign integrity: all 204 campaign rooms validate with clean FR & EN labels across 12 chapters', () => {
  const world = createProtocolWorld();
  const chapters = chaptersOf(world);
  assert.equal(chapters.length, 12);
  assert.equal(world.rooms.length, 204);

  const worldIssues = validateWorld(world).filter((iss) => iss.severity === 'error');
  assert.deepEqual(worldIssues, [], `World validation errors: ${worldIssues.map((i) => i.message).join('; ')}`);

  for (const { level } of world.rooms) {
    const errors = validateLevel(level, { inWorld: true }).filter((iss) => iss.severity === 'error');
    assert.deepEqual(errors, [], `Room ${level.id} validation errors: ${errors.map((e) => e.message).join('; ')}`);

    const frLabel = protocolRoomLabel(level.id, 'fr');
    const enLabel = protocolRoomLabel(level.id, 'en');
    assert.ok(frLabel && frLabel.name.trim().length > 0, `Missing FR room label for ${level.id}`);
    assert.ok(enLabel && enLabel.name.trim().length > 0, `Missing EN room label for ${level.id}`);
  }
  setLang('fr');
});

test('QA persistence compatibility: gravity_protocol_* storage keys stay intact across save/settings flows', () => {
  const mem = new Map<string, string>();
  const g = globalThis as { localStorage?: Storage };
  const prevStorage = g.localStorage;
  g.localStorage = {
    get length() { return mem.size; },
    clear() { mem.clear(); },
    getItem(k: string) { return mem.get(k) ?? null; },
    key(i: number) { return Array.from(mem.keys())[i] ?? null; },
    removeItem(k: string) { mem.delete(k); },
    setItem(k: string, v: string) { mem.set(k, v); },
  };
  try {
    mem.set('gravity_protocol_room_edits_v1', '{"world_protocol_c1":{"rooms":{},"removed":[]}}');
    const userDefaults = loadUserSettings();
    assert.deepEqual(userDefaults, DEFAULT_USER_SETTINGS);
    const dispDefaults = loadDisplaySettings();
    assert.deepEqual(dispDefaults, DEFAULT_DISPLAY_SETTINGS);

    const rec = new GhostRecorder(1);
    rec.record(0, 100, 100, 1, 1, false);
    rec.record(1.0, 220, 100, 1, 1, false);
    assert.equal(saveBestGhostRun(1, 28.4, rec.samples), true);
    assert.equal(loadGhostRuns()[1].totalTime, 28.4);

    const raceRes = recordChapterRaceWin(1, 24.5, 0);
    assert.equal(raceRes.newBest, true);
    assert.equal(loadRaceRecords()[1].bestTime, 24.5);

    // Cloud hydration must never clobber existing gravity_protocol_room_edits_v1 edits
    mergePlatformSaves(
      {
        gravity_protocol_room_edits_v1: '',
      },
      g.localStorage
    );
    assert.equal(
      mem.get('gravity_protocol_room_edits_v1'),
      '{"world_protocol_c1":{"rooms":{},"removed":[]}}'
    );
  } finally {
    if (prevStorage) g.localStorage = prevStorage;
    else delete g.localStorage;
  }
});
