import { mirrorSaveToPlatform } from './platform';
import type { RaceChapterRecord } from './types';

export const RACE_RECORDS_STORAGE_KEY = 'gravity_protocol_race_records_v1';

export function loadRaceRecords(): Record<number, RaceChapterRecord> {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(RACE_RECORDS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, RaceChapterRecord>;
    const out: Record<number, RaceChapterRecord> = {};
    for (const [k, v] of Object.entries(parsed)) {
      const idx = Number(k);
      if (Number.isInteger(idx) && v && typeof v.bestTime === 'number' && typeof v.winnerSlot === 'number') {
        out[idx] = v;
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function recordChapterRaceWin(
  chapterIndex: number,
  clearTime: number,
  winnerSlot: number
): { records: Record<number, RaceChapterRecord>; newBest: boolean } {
  const records = loadRaceRecords();
  const prev = records[chapterIndex];
  const newBest = !prev || clearTime < prev.bestTime;
  if (newBest) {
    records[chapterIndex] = {
      chapterIndex,
      bestTime: clearTime,
      winnerSlot,
      updatedAt: Date.now(),
    };
    try {
      if (typeof localStorage !== 'undefined') {
        const json = JSON.stringify(records);
        localStorage.setItem(RACE_RECORDS_STORAGE_KEY, json);
        mirrorSaveToPlatform(RACE_RECORDS_STORAGE_KEY, json);
      }
    } catch {
      // Ignore storage quota or SecurityError
    }
  }
  return { records, newBest };
}
