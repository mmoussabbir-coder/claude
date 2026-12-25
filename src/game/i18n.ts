// Language selection (French / English) and string lookup.
// The choice is stored in localStorage; without one, the browser language decides (French by default).

import { useSyncExternalStore } from 'react';
import { EN, FR, type I18nKey } from './i18nStrings';

export type Lang = 'fr' | 'en';
export type { I18nKey };

export const LANGUAGES: Array<{ id: Lang; label: string }> = [
  { id: 'fr', label: 'FR' },
  { id: 'en', label: 'EN' },
];

const STORAGE_KEY = 'gravity_protocol_lang_v1';
const DICTS: Record<Lang, Partial<Record<I18nKey, string>>> = { fr: FR, en: EN };

function detectLang(): Lang {
  try {
    const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
    if (saved === 'fr' || saved === 'en') return saved;
  } catch {
    /* storage unavailable */
  }
  const nav = (typeof navigator !== 'undefined' && navigator.language) || '';
  if (!nav) return 'fr';
  return nav.toLowerCase().startsWith('fr') ? 'fr' : 'en';
}

let current: Lang = detectLang();
const listeners = new Set<() => void>();

export function getLang(): Lang {
  return current;
}

export function setLang(lang: Lang): void {
  if (lang === current) return;
  current = lang;
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    /* storage unavailable */
  }
  // (A painters' worker has no page.)
  if (typeof window !== 'undefined') document.documentElement.lang = lang;
  listeners.forEach((fn) => fn());
}

export function subscribeLang(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** React hook: re-renders the component when the language changes. */
export function useLang(): Lang {
  return useSyncExternalStore(subscribeLang, getLang, getLang);
}

/** Translate a key; `{name}` placeholders are filled from `vars`. Unknown keys fall back to French, then to the key. */
export function t(key: I18nKey, vars?: Record<string, string | number>): string {
  const raw = DICTS[current][key] ?? FR[key] ?? key;
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (m, name: string) => (name in vars ? String(vars[name]) : m));
}

/** Picks the French or English entry of a [fr, en] pair (used by story data). */
export function pick(pair: readonly [string, string]): string {
  return current === 'en' ? pair[1] : pair[0];
}

/** Translated zone name, or '' when the zone has no translation (callers fall back to ZONES[z].name). */
export function zoneLabel(zone: number): string {
  const key = `zone.${zone}` as I18nKey;
  return key in FR ? t(key) : '';
}

/**
 * Name of the part of the world a room belongs to: its chapter, from a "CHAPTER — Room" name (two chapters
 * can share a zone, as L’Abîme and the Labo Cryo do), else the zone's name.
 */
export function sectorLabel(roomName: string, zone: number): string {
  const chapter = roomName.includes('—') ? roomName.split('—')[0].trim() : '';
  return chapter || zoneLabel(zone);
}

if (typeof window !== 'undefined') document.documentElement.lang = current;
