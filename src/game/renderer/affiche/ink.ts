// Le Tirage: the station prints its own posters, one per room, with its own spare parts pressed on coloured paper.
//
// This file holds the inks. Every chapter has a coloured stock (the paper), two inks of about the same
// lightness, the colour they make where they cross, and a key plate: the one ink that is solid ground.
// Two spot inks never change: blue is Nova and what gives her something, red and white teeth kill.

import type { GameSimulation } from '../../simulation';
import { TILE_SIZE } from '../../types';

export type Ctx = CanvasRenderingContext2D;

export interface Inks {
  /** The paper. */
  stock: string;
  /** First and second ink. They trade places when gravity is reversed. */
  a: string;
  b: string;
  /** Where the first two inks cross. */
  ab: string;
  /** Bare white, or the lightest thing on the sheet: light, ice. */
  w: string;
  /** Solid ground. */
  key: string;
  /** Pressed twice in the key ink: parts and letters inside the walls. */
  deep: string;
}

export const BLUE = '#1b35ff';
export const RED = '#ff3a1d';
export const WHITE = '#ffffff';
export const BLACK = '#15100f';

export const CHAPTERS: Record<string, Inks> = {
  // 1 The Fall
  c: { stock: '#bfe4d2', a: '#f6a7bd', b: '#92cfae', ab: '#c58496', w: '#f3fcf5', key: '#0d3a37', deep: '#17504a' },
  // 2 The Lab
  d: { stock: '#f6cf3a', a: '#e59fcb', b: '#b9c94a', ab: '#a8704f', w: '#fff3b8', key: '#2f1240', deep: '#46205c' },
  // 3 The Core
  e: { stock: '#f7a3b4', a: '#ffc62e', b: '#e97b98', ab: '#ea8d33', w: '#ffe6df', key: '#420a22', deep: '#5e1533' },
  // 4 Point Zero
  f: { stock: '#e9edee', a: '#cbd2d6', b: '#f3e93a', ab: '#c4c13a', w: '#ffffff', key: '#17161b', deep: '#2b2a31' },
  // 5 Foundry
  g: { stock: '#c9c3b6', a: '#f08a4b', b: '#a9a08a', ab: '#b0603a', w: '#efeadd', key: '#26201c', deep: '#3a322c' },
  // 6 Abyss
  h: { stock: '#2a1f3d', a: '#5f3f78', b: '#2f5a55', ab: '#7f7a8a', w: '#d3c4ea', key: '#c9a7e8', deep: '#b48bd9' },
  // 7 Power Plant
  i: { stock: '#d9e04a', a: '#f2a63c', b: '#a8bd57', ab: '#b9792f', w: '#f8f9c4', key: '#23301c', deep: '#34452a' },
  // 8 Archives
  j: { stock: '#e3d2b0', a: '#d99a86', b: '#b7bf97', ab: '#a87862', w: '#fbf3dd', key: '#3b1f1a', deep: '#533028' },
  // 9 Cryo
  k: { stock: '#d9dfe2', a: '#f3b6c4', b: '#aebfc4', ab: '#b98f9d', w: '#ffffff', key: '#3a4348', deep: '#4d585e' },
  // 10 Glass Cathedral
  l: { stock: '#e9a53c', a: '#d9705c', b: '#c9b05a', ab: '#a04f3b', w: '#ffe9b0', key: '#33101f', deep: '#4c1c30' },
  // 11 Observatory
  m: { stock: '#1a2a26', a: '#5a3b4c', b: '#3c5a3f', ab: '#7d7a50', w: '#f4e7c1', key: '#f0b7a4', deep: '#e29c86' },
  // 12 The Moorings
  n: { stock: '#cdbbea', a: '#ffe08a', b: '#efa3b8', ab: '#f2a66e', w: '#f6effc', key: '#2b1645', deep: '#41245f' },
};

/** The posters glued under those of the campaign: older, darker, printed by somebody else. They show when gravity is up. */
export const UNDER: Record<string, Inks> = {
  // Under the Core: a night green, with walls of bare cream.
  e: { stock: '#0f3f3c', a: '#1f6a5c', b: '#e8a33a', ab: '#c9762f', w: '#f8efd8', key: '#f3e2bd', deep: '#dcc490' },
};
export const underOf = (letter: string): Inks => UNDER[letter] ?? (letter === 'h' || letter === 'm' ? CHAPTERS.l : UNDER.e);

const ZONE_LETTER = ['c', 'd', 'h', 'e', 'f', 'g', 'i', 'j', 'l', 'k', 'n', 'm'];

/** The atmosphere each chapter of the story has in the maps. */
const HOME_ZONE: Record<string, number> = { c: 0, d: 1, e: 3, f: 4, g: 5, h: 2, i: 6, j: 7, k: 2, l: 8, m: 11, n: 10 };

/** Letter of the chapter a room of the story belongs to; empty for the rooms made in the editor. */
export const chapterOf = (roomId: string): string => /^pw_([a-n])\d/.exec(roomId)?.[1] ?? '';

/**
 * Whose inks a room is printed with: those of its chapter ("pw_c10_examen" is "c") while it keeps the atmosphere of
 * that chapter, else those of the atmosphere it was given.
 */
export function letterOf(roomId: string, zone: number): string {
  const chapter = chapterOf(roomId);
  return chapter && HOME_ZONE[chapter] === zone ? chapter : ZONE_LETTER[zone] ?? 'c';
}

export const inksOf = (letter: string): Inks => CHAPTERS[letter] ?? CHAPTERS.c;
export const chapterNumber = (letter: string): number => Math.max(1, 'cdefghijklmn'.indexOf(letter) + 1);

let now: Inks = CHAPTERS.c;
/** The inks of the room Nova is in: what the moving things of the frame are printed with. */
export const inks = (): Inks => now;
export function useInks(sim: GameSimulation, side: 0 | 1 = 0): Inks {
  now = (side ? underOf : inksOf)(letterOf(sim.currentRegionId || sim.level.id, sim.level.zone));
  return now;
}

/* ---------------------------------------------------------------- type */

/** How worn the type is: a little more every chapter, and a step more for the copies spoiled in this room. */
export function wearOf(letter: string, spoiled: number): number {
  const base = Math.floor((chapterNumber(letter) - 1) / 5);
  return Math.min(4, base + (spoiled >= 25 ? 4 : spoiled >= 12 ? 3 : spoiled >= 6 ? 2 : spoiled >= 3 ? 1 : 0));
}

export const typeFont = (px: number, wear = 0): string => `${px}px "Tirage ${wear}", "Arial Black", sans-serif`;
export const noticeFont = (px: number, bold = true): string => `${bold ? 700 : 400} ${px}px "B612", "Verdana", sans-serif`;

let fontsReady = false;
const waiting: Array<() => void> = [];
/** Runs `fn` once the workshop's type can be used (at once if it already can). */
export function whenType(fn: () => void): void {
  if (fontsReady) fn();
  else waiting.push(fn);
}
// Climate Crisis is one alphabet cast five times, each time more worn. B612 was drawn for aircraft screens:
// here it is the voice of the station's notices. Both are under the Open Font License (src/assets/fonts).
if (typeof document !== 'undefined' && typeof FontFace !== 'undefined') {
  const cast: Array<[string, URL, string]> = [
    ['Tirage 0', new URL('../../../assets/fonts/climate-crisis-wear0.woff2', import.meta.url), '400'],
    ['Tirage 1', new URL('../../../assets/fonts/climate-crisis-wear1.woff2', import.meta.url), '400'],
    ['Tirage 2', new URL('../../../assets/fonts/climate-crisis-wear2.woff2', import.meta.url), '400'],
    ['Tirage 3', new URL('../../../assets/fonts/climate-crisis-wear3.woff2', import.meta.url), '400'],
    ['Tirage 4', new URL('../../../assets/fonts/climate-crisis-wear4.woff2', import.meta.url), '400'],
    ['B612', new URL('../../../assets/fonts/b612-latin-400-normal.woff2', import.meta.url), '400'],
    ['B612', new URL('../../../assets/fonts/b612-latin-700-normal.woff2', import.meta.url), '700'],
  ];
  void Promise.all(
    cast.map(([family, url, weight]) => {
      const face = new FontFace(family, `url(${url.href})`, { weight });
      document.fonts.add(face);
      return face.load();
    }),
  )
    .catch(() => undefined)
    .then(() => {
      fontsReady = true;
      for (const fn of waiting.splice(0)) fn();
    });
}

/* --------------------------------------------------------------- tools */

export function canvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return [c, c.getContext('2d')!];
}

export function random(seed: number): () => number {
  let s = (Math.abs(seed | 0) % 2147483646) + 1;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

export function seedOf(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

export const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
export const easeOut = (v: number): number => 1 - (1 - v) * (1 - v) * (1 - v);
export const T = TILE_SIZE;

let salt: HTMLCanvasElement | null = null;
/** Bare specks where the paper did not take the ink: gathered in drifts, never an even grain. */
export function saltTile(): HTMLCanvasElement {
  if (salt) return salt;
  const S = 768;
  const [c, g] = canvas(S, S);
  const rnd = random(77);
  g.fillStyle = '#000';
  for (let d = 0; d < 7; d++) {
    const cx = rnd() * S;
    const cy = rnd() * S;
    const len = 60 + rnd() * 190;
    const ang = rnd() * 0.5 - 0.25;
    const n = 20 + rnd() * 40;
    for (let i = 0; i < n; i++) {
      const u = (rnd() + rnd() + rnd()) / 1.5 - 1;
      const v = (rnd() + rnd() + rnd()) / 1.5 - 1;
      const x = cx + Math.cos(ang) * u * len - Math.sin(ang) * v * len * 0.12;
      const y = cy + Math.sin(ang) * u * len + Math.cos(ang) * v * len * 0.12;
      const r = 0.6 + rnd() * rnd() * 1.9;
      for (const [ox, oy] of [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]]) {
        g.beginPath();
        g.ellipse(x + ox, y + oy, r * (1.4 + rnd() * 2.2), r, ang, 0, Math.PI * 2);
        g.fill();
      }
    }
  }
  salt = c;
  return c;
}
