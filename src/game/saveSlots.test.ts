import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_SAVE_SLOTS,
  createSaveSlot,
  deleteSaveSlot,
  getActiveSaveSlot,
  listSaveSlots,
  loadMetroidvaniaSave,
  renameSaveSlot,
  saveMetroidvaniaSave,
  selectSaveSlot,
} from './storage';
import type { MetroidvaniaSaveState } from './types';

function makeMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
    dump: () => map,
  };
}

function makeSave(worldId: string, roomId: string, elapsedTime: number, deaths = 0): MetroidvaniaSaveState {
  return {
    worldId,
    currentRoomId: roomId,
    saveRoomId: roomId,
    saveSpawnX: 100,
    saveSpawnY: 200,
    visitedRoomIds: [roomId],
    unlockedAbilities: {
      gravityFlip: true,
      dash: true,
      freeze: false,
      slowTime: false,
      magnet: false,
      doubleJump: false,
    },
    hp: 3,
    maxHp: 3,
    keysHeld: 0,
    score: 0,
    elapsedTime,
    deaths,
    playedCutscenes: [],
    roomDeltas: {},
    updatedAt: Date.now(),
  };
}

test('creating a new named save preserves previous saves and switches active slot', () => {
  const store = makeMemoryStorage();
  const s1 = createSaveSlot('world_test', 'Main Run', makeSave('world_test', 'r01', 42, 3), store);
  assert.ok(s1);
  assert.equal(s1.name, 'Main Run');

  const s2 = createSaveSlot('world_test', 'Speedrun', makeSave('world_test', 'r05', 12, 0), store);
  assert.ok(s2);
  assert.equal(s2.name, 'Speedrun');

  const all = listSaveSlots('world_test', store);
  assert.equal(all.length, 2);
  assert.equal(getActiveSaveSlot('world_test', store)?.id, s2.id);
  assert.equal(loadMetroidvaniaSave('world_test', store)?.currentRoomId, 'r05');

  // Updating progress saves into active slot (s2) without touching s1
  saveMetroidvaniaSave(makeSave('world_test', 'r06', 99, 1), store);
  selectSaveSlot('world_test', s1.id, store);
  assert.equal(loadMetroidvaniaSave('world_test', store)?.currentRoomId, 'r01');
  assert.equal(loadMetroidvaniaSave('world_test', store)?.elapsedTime, 42);
  assert.equal(loadMetroidvaniaSave('world_test', store)?.deaths, 3);
});

test('legacy single save is migrated automatically into the first save without data loss', () => {
  const store = makeMemoryStorage();
  const legacy = makeSave('world_legacy', 'r09', 180, 7);
  store.setItem('gravity_protocol_mv_save_v2_world_legacy', JSON.stringify(legacy));

  const slots = listSaveSlots('world_legacy', store);
  assert.equal(slots.length, 1);
  assert.equal(slots[0].name, '1');
  assert.equal(slots[0].save.currentRoomId, 'r09');
  assert.equal(slots[0].save.elapsedTime, 180);
  assert.equal(slots[0].save.deaths, 7);

  // Creating a second slot keeps the migrated save untouched
  const s2 = createSaveSlot('world_legacy', 'Second Run', makeSave('world_legacy', 'r01', 0, 0), store);
  assert.ok(s2);
  assert.equal(listSaveSlots('world_legacy', store).length, 2);
});

test('renaming, deleting, and max slot cap work cleanly', () => {
  const store = makeMemoryStorage();
  const createdIds: string[] = [];
  for (let i = 1; i <= MAX_SAVE_SLOTS; i++) {
    const sl = createSaveSlot('world_cap', `Slot ${i}`, makeSave('world_cap', `r0${i}`, i * 10), store);
    assert.ok(sl);
    createdIds.push(sl.id);
  }
  assert.equal(createSaveSlot('world_cap', 'Overflow', makeSave('world_cap', 'r99', 0), store), null);

  renameSaveSlot('world_cap', createdIds[0], '  Hero Run  ', store);
  const afterRename = listSaveSlots('world_cap', store).find((s) => s.id === createdIds[0]);
  assert.equal(afterRename?.name, 'Hero Run');

  const activeBeforeDel = getActiveSaveSlot('world_cap', store)?.id;
  assert.ok(activeBeforeDel);
  const remaining = deleteSaveSlot('world_cap', activeBeforeDel, store);
  assert.equal(remaining.length, MAX_SAVE_SLOTS - 1);
  assert.ok(getActiveSaveSlot('world_cap', store) !== null);
});
