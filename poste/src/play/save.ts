import type { Settings } from '../ui/panel.ts';
const KEY = 'poste-restante-1';
export interface Save { settings: Settings; room: string | null; at: { x: number; y: number } | null; taken: string[]; heard: string[]; falls: number; seconds: number; /** Chapters he may go back to. */ open: number; done: boolean }
const fresh = (): Save => ({ settings: { lang: 'fr', music: 0.8, effects: 0.9, shake: true, calm: false }, room: null, at: null, taken: [], heard: [], falls: 0, seconds: 0, open: 1, done: false });
export function loadSave(): Save { const s = fresh(); try { const o = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Save> | null; if (o && typeof o === 'object') return { ...s, ...o, settings: { ...s.settings, ...o.settings } }; } catch { /* private window */ } return s; }
export function keep(s: Save): void { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* nothing to do about it */ } }
export function newGame(s: Save): void { const { settings, open, done } = s; Object.assign(s, fresh(), { settings, open, done }); }
