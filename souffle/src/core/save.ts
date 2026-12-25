// What is kept between two evenings. Everything may be missing or refused: the game then simply starts from the beginning.
import type { Settings } from './types.ts';

const KEY = 'dernier-souffle-1';
export interface Save {
  settings: Settings;
  /** Where she is; null before the first game. */
  room: string | null; at: { x: number; y: number } | null; heat: 'hot' | 'cold';
  /** Things taken, by room. */
  taken: Record<string, string[]>;
  tints: number[];
  /** Lines and scenes already heard and seen. */
  heard: string[]; seen: string[];
  deaths: number; seconds: number;
}
const fresh = (): Save => ({ settings: { lang: 'fr', music: 0.8, effects: 0.9, shake: true, calm: false }, room: null, at: null, heat: 'hot', taken: {}, tints: [], heard: [], seen: [], deaths: 0, seconds: 0 });

export function loadSave(): Save {
  const s = fresh();
  try {
    const old = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Save> | null;
    if (old && typeof old === 'object') return { ...s, ...old, settings: { ...s.settings, ...old.settings } };
  } catch { /* private window, or a damaged save */ }
  return s;
}
export function keep(s: Save): void { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* nothing to do about it */ } }
export function newGame(s: Save): void { const settings = s.settings; Object.assign(s, fresh(), { settings }); }
