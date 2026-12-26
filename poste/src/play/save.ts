import { chapterOf, CHAPTERS } from '../rooms/index.ts';
import type { Settings } from '../ui/panel.ts';
const KEY = 'poste-restante-1';
export interface Save { settings: Settings; room: string | null; at: { x: number; y: number } | null; taken: string[]; heard: string[]; falls: number; seconds: number; /** Chapters he may go back to. */ open: number; done: boolean; /** Letters that have reached whom they were written to. */ given: string[]; /** Rooms where he has set foot. */ seen: string[]; /** How the game was when this was written. 1: it ended at the station. */ v: number }
export const fresh = (): Save => ({ settings: { lang: 'fr', music: 0.8, effects: 0.9, shake: true, calm: false }, room: null, at: null, taken: [], heard: [], falls: 0, seconds: 0, open: 1, done: false, given: [], seen: [], v: 2 });
/** The rooms there were before the great round, in order. */
const BEFORE = [6, 7, 7, 6].flatMap((n, c) => Array.from({ length: n }, (_, i) => `${c + 1}-${i + 1}`));
/** Nothing that was written is lost. Who had reached the station goes back to its platform: the story goes on from there. */
export function read(o: unknown): Save {
  const s = fresh(); if (!o || typeof o !== 'object') return s; const a = o as Partial<Save>, list = (v: unknown): string[] => (Array.isArray(v) ? v.filter((q): q is string => typeof q === 'string') : []);
  const r: Save = { ...s, ...a, settings: { ...s.settings, ...a.settings }, taken: list(a.taken), heard: list(a.heard), given: list(a.given), seen: list(a.seen), v: 2 };
  if ((a.v ?? 1) < 2) {
    const over = r.done || r.heard.includes('scene-4-6'), here = r.room ? BEFORE.indexOf(r.room) : -1; r.seen = BEFORE.filter((id, i) => over || i <= here || chapterOf(id) < r.open); r.done = false;
    if (over) { r.open = Math.max(r.open, 4); r.heard = r.heard.filter((h) => h !== 'scene-4-6'); if (!r.room || r.room === '4-6') { r.room = '4-6'; r.at = null; } }
  }
  r.open = Math.max(1, Math.min(CHAPTERS.length, r.open)); return r;
}
export function loadSave(): Save { try { return read(JSON.parse(localStorage.getItem(KEY) ?? 'null')); } catch { return fresh(); /* private window */ } }
export function keep(s: Save): void { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* nothing to do about it */ } }
/** From the beginning: the letters go back into the snow. The chapters stay open. */
export function newGame(s: Save): void { const { settings, open, done } = s; Object.assign(s, fresh(), { settings, open, done }); }
