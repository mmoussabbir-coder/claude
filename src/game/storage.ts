import { LevelData, MetroidvaniaSaveState, WorldData } from './types';
import { parseLevelJson } from './levelSchema';
import { createGrandWorld, parseWorldJson, serializeWorldJson } from './worldSchema';
import { mirrorSaveToPlatform, removePlatformSave } from './platform';

const CUSTOM_LEVELS_KEY = 'gravity_protocol_custom_levels_v1';
const BEST_SCORES_KEY = 'gravity_protocol_best_scores_v1';
const CUSTOM_WORLDS_KEY = 'gravity_protocol_worlds_v2';
const MV_SAVE_KEY_PREFIX = 'gravity_protocol_mv_save_v2_';

export interface LevelRecord {
  bestScore: number;
  bestTime: number;
  maxShards: number;
  totalShards: number;
  cleared: boolean;
}

export function loadCustomLevels(): LevelData[] {
  try {
    const raw = localStorage.getItem(CUSTOM_LEVELS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const result: LevelData[] = [];
    for (const item of parsed) {
      const check = parseLevelJson(JSON.stringify(item));
      if (check.ok) {
        result.push({ ...check.level, id: item.id || check.level.id, updatedAt: item.updatedAt || Date.now() });
      }
    }
    return result;
  } catch {
    return [];
  }
}

export function saveCustomLevel(level: LevelData): LevelData[] {
  const existing = loadCustomLevels();
  const clean: LevelData = {
    ...level,
    id: level.id.startsWith('builtin_') ? `custom_${Date.now().toString(36)}` : level.id,
    isBuiltIn: false,
    updatedAt: Date.now(),
  };
  const idx = existing.findIndex((l) => l.id === clean.id);
  const next = idx >= 0
    ? existing.map((l, i) => (i === idx ? clean : l))
    : [clean, ...existing];
  try {
    const json = JSON.stringify(next);
    localStorage.setItem(CUSTOM_LEVELS_KEY, json);
    mirrorSaveToPlatform(CUSTOM_LEVELS_KEY, json);
  } catch {
    // Ignore storage quota errors gracefully
  }
  return next;
}

export function deleteCustomLevel(id: string): LevelData[] {
  const next = loadCustomLevels().filter((l) => l.id !== id);
  try {
    const json = JSON.stringify(next);
    localStorage.setItem(CUSTOM_LEVELS_KEY, json);
    mirrorSaveToPlatform(CUSTOM_LEVELS_KEY, json);
  } catch {
    // Ignore
  }
  return next;
}

export function loadBestScores(): Record<string, LevelRecord> {
  try {
    const raw = localStorage.getItem(BEST_SCORES_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, LevelRecord>;
  } catch {
    return {};
  }
}

export function recordLevelClear(
  levelId: string,
  score: number,
  timeSec: number,
  shards: number,
  totalShards: number
): Record<string, LevelRecord> {
  const all = loadBestScores();
  const prev = all[levelId];
  all[levelId] = {
    bestScore: prev ? Math.max(prev.bestScore, score) : score,
    bestTime: prev ? Math.min(prev.bestTime, timeSec) : timeSec,
    maxShards: prev ? Math.max(prev.maxShards, shards) : shards,
    totalShards,
    cleared: true,
  };
  try {
    const json = JSON.stringify(all);
    localStorage.setItem(BEST_SCORES_KEY, json);
    mirrorSaveToPlatform(BEST_SCORES_KEY, json);
  } catch {
    // Ignore
  }
  return all;
}

export function loadWorlds(): WorldData[] {
  try {
    const raw = localStorage.getItem(CUSTOM_WORLDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const result: WorldData[] = [];
    for (const item of parsed) {
      const check = parseWorldJson(JSON.stringify(item));
      if (check.ok) {
        // Migrate legacy R1 intro trigger / spawn sentinel placement if unmodified from old starter template
        const migratedRooms = check.world.rooms.map((r) => {
          if (r.level.id !== 'grand_r01_awakening') return r;
          const ents = r.level.entities.map((e) => {
            if (e.id === 'g01_st' && e.col === 13 && e.row === 11) return { ...e, col: 11 };
            if (e.id === 'g01_sen' && e.col === 18 && e.row === 11 && e.rotation === 1) {
              return { ...e, col: 19, rotation: 0 as const };
            }
            return e;
          });
          return { ...r, level: { ...r.level, entities: ents } };
        });
        result.push({
          ...check.world,
          rooms: migratedRooms,
          id: item.id || check.world.id,
          updatedAt: item.updatedAt || Date.now(),
        });
      }
    }
    return result;
  } catch {
    return [];
  }
}

export function saveWorld(world: WorldData): WorldData[] {
  const existing = loadWorlds();
  const cleanId =
    world.id.startsWith('world_starter_') ? `world_${Date.now().toString(36)}` : world.id;
  const serialized = parseWorldJson(serializeWorldJson({ ...world, id: cleanId, isBuiltIn: false }));
  const clean: WorldData = serialized.ok
    ? { ...serialized.world, id: cleanId, isBuiltIn: false, updatedAt: Date.now() }
    : { ...world, id: cleanId, isBuiltIn: false, updatedAt: Date.now() };
  const idx = existing.findIndex((w) => w.id === clean.id);
  const next = idx >= 0 ? existing.map((w, i) => (i === idx ? clean : w)) : [clean, ...existing];
  try {
    const json = JSON.stringify(next);
    localStorage.setItem(CUSTOM_WORLDS_KEY, json);
    mirrorSaveToPlatform(CUSTOM_WORLDS_KEY, json);
  } catch {
    // Ignore storage quota errors gracefully
  }
  return next;
}

export function deleteWorld(id: string): WorldData[] {
  const next = loadWorlds().filter((w) => w.id !== id);
  try {
    const json = JSON.stringify(next);
    localStorage.setItem(CUSTOM_WORLDS_KEY, json);
    mirrorSaveToPlatform(CUSTOM_WORLDS_KEY, json);
  } catch {
    // Ignore
  }
  return next;
}

export function getActiveWorldForPlay(worlds: WorldData[]): WorldData {
  return worlds[0] ?? createGrandWorld();
}

export const MAX_SAVE_SLOTS = 6;
const MV_SLOTS_KEY_PREFIX = 'gravity_protocol_mv_slots_v1_';
const MV_ACTIVE_SLOT_KEY_PREFIX = 'gravity_protocol_mv_active_slot_v1_';

export interface SaveSlotRecord {
  id: string;
  name: string;
  worldId: string;
  createdAt: number;
  updatedAt: number;
  save: MetroidvaniaSaveState;
}

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function defaultStorage(): StorageLike | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

function sanitizeSlotName(raw: string, fallback: string): string {
  const trimmed = raw.trim().replace(/\s+/g, ' ').slice(0, 32);
  return trimmed || fallback;
}

function generateSlotId(): string {
  return `slot_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function writeSlotsRaw(worldId: string, slots: SaveSlotRecord[], store: StorageLike | null): void {
  if (!store) return;
  try {
    const key = `${MV_SLOTS_KEY_PREFIX}${worldId}`;
    const json = JSON.stringify(slots);
    store.setItem(key, json);
    mirrorSaveToPlatform(key, json);
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function readLegacySaveRaw(worldId: string, store: StorageLike | null): MetroidvaniaSaveState | null {
  if (!store) return null;
  try {
    const raw = store.getItem(`${MV_SAVE_KEY_PREFIX}${worldId}`);
    if (!raw) return null;
    const obj = JSON.parse(raw) as MetroidvaniaSaveState;
    if (!obj || typeof obj !== 'object' || !obj.currentRoomId) return null;
    return obj;
  } catch {
    return null;
  }
}

function writeLegacyMirror(save: MetroidvaniaSaveState, store: StorageLike | null): void {
  if (!store) return;
  try {
    const key = `${MV_SAVE_KEY_PREFIX}${save.worldId}`;
    const json = JSON.stringify(save);
    store.setItem(key, json);
    mirrorSaveToPlatform(key, json);
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function removeLegacyMirror(worldId: string, store: StorageLike | null): void {
  if (!store) return;
  try {
    const key = `${MV_SAVE_KEY_PREFIX}${worldId}`;
    store.removeItem(key);
    removePlatformSave(key);
  } catch {
    // Ignore
  }
}

/**
 * Lists all named save slots for a world (sorted newest first).
 * Automatically migrates any legacy single-save entry into Slot 1 on first read.
 */
export function listSaveSlots(worldId: string, storage?: StorageLike): SaveSlotRecord[] {
  const store = storage ?? defaultStorage();
  if (!store) return [];
  try {
    const raw = store.getItem(`${MV_SLOTS_KEY_PREFIX}${worldId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const valid = parsed.filter(
          (item): item is SaveSlotRecord =>
            Boolean(
              item &&
                typeof item === 'object' &&
                typeof item.id === 'string' &&
                typeof item.name === 'string' &&
                item.save &&
                typeof item.save.currentRoomId === 'string'
            )
        );
        if (valid.length > 0) {
          return [...valid].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        }
      }
    }
  } catch {
    // Fall through to legacy check
  }

  // Migrate legacy single save without losing any progress
  const legacy = readLegacySaveRaw(worldId, store);
  if (legacy) {
    const now = Date.now();
    const migrated: SaveSlotRecord = {
      id: generateSlotId(),
      name: 'Save 1',
      worldId,
      createdAt: legacy.updatedAt || now,
      updatedAt: legacy.updatedAt || now,
      save: legacy,
    };
    writeSlotsRaw(worldId, [migrated], store);
    setActiveSaveSlotId(worldId, migrated.id, store);
    return [migrated];
  }
  return [];
}

export function getActiveSaveSlotId(worldId: string, storage?: StorageLike): string | null {
  const store = storage ?? defaultStorage();
  const slots = listSaveSlots(worldId, store ?? undefined);
  if (slots.length === 0) return null;
  try {
    const savedId = store?.getItem(`${MV_ACTIVE_SLOT_KEY_PREFIX}${worldId}`);
    if (savedId && slots.some((s) => s.id === savedId)) {
      return savedId;
    }
  } catch {
    // Ignore
  }
  return slots[0].id;
}

export function setActiveSaveSlotId(worldId: string, slotId: string, storage?: StorageLike): void {
  const store = storage ?? defaultStorage();
  if (!store) return;
  try {
    const key = `${MV_ACTIVE_SLOT_KEY_PREFIX}${worldId}`;
    store.setItem(key, slotId);
    mirrorSaveToPlatform(key, slotId);
  } catch {
    // Ignore
  }
}

export function getActiveSaveSlot(worldId: string, storage?: StorageLike): SaveSlotRecord | null {
  const store = storage ?? defaultStorage();
  const slots = listSaveSlots(worldId, store ?? undefined);
  if (slots.length === 0) return null;
  const activeId = getActiveSaveSlotId(worldId, store ?? undefined);
  return slots.find((s) => s.id === activeId) ?? slots[0] ?? null;
}

/**
 * Creates a brand-new named save slot and marks it active without deleting any previous saves.
 */
export function createSaveSlot(
  worldId: string,
  name: string,
  initialSave: MetroidvaniaSaveState,
  storage?: StorageLike
): SaveSlotRecord | null {
  const store = storage ?? defaultStorage();
  const existing = listSaveSlots(worldId, store ?? undefined);
  if (existing.length >= MAX_SAVE_SLOTS) return null;
  const now = Date.now();
  const slot: SaveSlotRecord = {
    id: generateSlotId(),
    name: sanitizeSlotName(name, `Save ${existing.length + 1}`),
    worldId,
    createdAt: now,
    updatedAt: initialSave.updatedAt || now,
    save: { ...initialSave, worldId, updatedAt: initialSave.updatedAt || now },
  };
  const next = [slot, ...existing];
  writeSlotsRaw(worldId, next, store);
  setActiveSaveSlotId(worldId, slot.id, store ?? undefined);
  writeLegacyMirror(slot.save, store);
  return slot;
}

export function renameSaveSlot(
  worldId: string,
  slotId: string,
  nextName: string,
  storage?: StorageLike
): SaveSlotRecord[] {
  const store = storage ?? defaultStorage();
  const existing = listSaveSlots(worldId, store ?? undefined);
  const next = existing.map((s) =>
    s.id === slotId ? { ...s, name: sanitizeSlotName(nextName, s.name) } : s
  );
  writeSlotsRaw(worldId, next, store);
  return next;
}

export function selectSaveSlot(
  worldId: string,
  slotId: string,
  storage?: StorageLike
): SaveSlotRecord | null {
  const store = storage ?? defaultStorage();
  const slots = listSaveSlots(worldId, store ?? undefined);
  const target = slots.find((s) => s.id === slotId) ?? null;
  if (!target) return null;
  setActiveSaveSlotId(worldId, target.id, store ?? undefined);
  writeLegacyMirror(target.save, store);
  return target;
}

export function deleteSaveSlot(
  worldId: string,
  slotId: string,
  storage?: StorageLike
): SaveSlotRecord[] {
  const store = storage ?? defaultStorage();
  const existing = listSaveSlots(worldId, store ?? undefined);
  const next = existing.filter((s) => s.id !== slotId);
  writeSlotsRaw(worldId, next, store);
  if (next.length > 0) {
    const activeId = store?.getItem(`${MV_ACTIVE_SLOT_KEY_PREFIX}${worldId}`);
    if (activeId === slotId) {
      setActiveSaveSlotId(worldId, next[0].id, store ?? undefined);
      writeLegacyMirror(next[0].save, store);
    }
  } else {
    try {
      const key = `${MV_ACTIVE_SLOT_KEY_PREFIX}${worldId}`;
      store?.removeItem(key);
      removePlatformSave(key);
    } catch {
      // Ignore
    }
    removeLegacyMirror(worldId, store);
  }
  return next;
}

export function loadMetroidvaniaSave(worldId: string, storage?: StorageLike): MetroidvaniaSaveState | null {
  return getActiveSaveSlot(worldId, storage)?.save ?? null;
}

export function saveMetroidvaniaSave(save: MetroidvaniaSaveState, storage?: StorageLike): void {
  const store = storage ?? defaultStorage();
  const slots = listSaveSlots(save.worldId, store ?? undefined);
  const now = save.updatedAt || Date.now();
  const normalizedSave: MetroidvaniaSaveState = { ...save, updatedAt: now };

  if (slots.length === 0) {
    const created: SaveSlotRecord = {
      id: generateSlotId(),
      name: 'Save 1',
      worldId: save.worldId,
      createdAt: now,
      updatedAt: now,
      save: normalizedSave,
    };
    writeSlotsRaw(save.worldId, [created], store);
    setActiveSaveSlotId(save.worldId, created.id, store ?? undefined);
    writeLegacyMirror(normalizedSave, store);
    return;
  }

  const activeId = getActiveSaveSlotId(save.worldId, store ?? undefined) ?? slots[0].id;
  const next = slots
    .map((s) => (s.id === activeId ? { ...s, updatedAt: now, save: normalizedSave } : s))
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  writeSlotsRaw(save.worldId, next, store);
  setActiveSaveSlotId(save.worldId, activeId, store ?? undefined);
  writeLegacyMirror(normalizedSave, store);
}

export function clearMetroidvaniaSave(worldId: string, storage?: StorageLike): void {
  const store = storage ?? defaultStorage();
  const activeId = getActiveSaveSlotId(worldId, store ?? undefined);
  if (activeId) {
    deleteSaveSlot(worldId, activeId, store ?? undefined);
  } else {
    removeLegacyMirror(worldId, store);
  }
}
