import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_DISPLAY_SETTINGS,
  loadDisplaySettings,
  mergePlatformSaves,
  unlockAchievement,
} from './platform';

function makeMemoryStorage(initial: Record<string, string> = {}) {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    dump: () => Object.fromEntries(map.entries()),
  };
}

test('mergePlatformSaves hydrates missing gravity_protocol_* keys and preserves newer local edits', () => {
  const storage = makeMemoryStorage({
    gravity_protocol_room_edits_v1: '{"rooms":{"r1":{}},"updatedAt":2000}',
    gravity_protocol_mv_save_v2_world_protocol_c1: '{"currentRoomId":"pw_c1_eveil","updatedAt":500}',
  });

  const remote = {
    gravity_protocol_room_edits_v1: '{"rooms":{},"updatedAt":1000}', // older -> must NOT overwrite local edits
    gravity_protocol_mv_save_v2_world_protocol_c1: '{"currentRoomId":"pw_c2_lab","updatedAt":1500}', // newer -> updates
    gravity_protocol_chapter_records_v1: '{"1":{"bestTime":42,"bestDeaths":1,"clears":1}}', // missing -> hydrated
    unrelated_key: 'ignored',
  };

  const applied = mergePlatformSaves(remote, storage);
  assert.equal(applied, 2);
  const dump = storage.dump();
  assert.ok(dump.gravity_protocol_room_edits_v1.includes('"r1"'));
  assert.ok(dump.gravity_protocol_mv_save_v2_world_protocol_c1.includes('pw_c2_lab'));
  assert.ok(dump.gravity_protocol_chapter_records_v1.includes('42'));
  assert.equal(dump.unrelated_key, undefined);
});

test('unlockAchievement is idempotent and persists timestamped unlocks', () => {
  const storage = makeMemoryStorage();
  const first = unlockAchievement('ACH_FIRST_FLIP', storage);
  const second = unlockAchievement('ACH_FIRST_FLIP', storage);
  assert.equal(first, true);
  assert.equal(second, false);

  const saved = JSON.parse(storage.getItem('gravity_protocol_achievements_v1') || '{}');
  assert.equal(typeof saved.ACH_FIRST_FLIP, 'number');
});

test('loadDisplaySettings falls back cleanly to defaults without localStorage', () => {
  const prefs = loadDisplaySettings();
  assert.deepEqual(prefs, DEFAULT_DISPLAY_SETTINGS);
});
