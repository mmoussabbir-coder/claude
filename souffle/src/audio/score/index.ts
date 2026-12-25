// Every piece, and the way from one section to the next.
import { type Layer, type Section, Vary } from './notation.ts';
import { HALL, HALL_ORDERS } from './hall.ts';
import { END, HUSH, OPENING, TITLE } from './scenes.ts';
import { PINCES } from './pinces.ts';
import { hash } from '../dsp/core.ts';

export type PieceName = 'title' | 'opening' | 'opening-gone' | 'opening-wake' | 'hall' | 'hush' | 'pinces-1' | 'pinces-2' | 'pinces-3' | 'pinces-gap' | 'pinces-won' | 'end' | 'after';
export interface Piece {
  /** Lists of sections: the first list, then the next... then again from `again`. */
  orders: string[][];
  again: number;
  /** Goes on by itself to this piece when its lists are done. */
  then?: PieceName;
  /** 'play': the layers follow the game. 'all': a scene, everything is heard. */
  mix: 'play' | 'all';
  /** Decibels, from measurement. */
  trim: number;
}
const BOOK: Record<string, (v: Vary) => Section> = { ...TITLE, ...OPENING, ...HALL, ...HUSH, ...PINCES, ...END };
export const PIECES: Record<PieceName, Piece> = {
  title: { orders: [['title-1', 'title-2', 'title-3'], ['title-2', 'title-1', 'title-3']], again: 0, mix: 'all', trim: 0 },
  opening: { orders: [['blow']], again: 0, mix: 'all', trim: 0 },
  'opening-gone': { orders: [['gone']], again: 0, then: 'opening-wake', mix: 'all', trim: 0 },
  'opening-wake': { orders: [['wake']], again: 0, then: 'hall', mix: 'all', trim: 0 },
  hall: { orders: HALL_ORDERS, again: 0, mix: 'play', trim: 0 },
  hush: { orders: [['hush']], again: 0, mix: 'play', trim: 0 },
  'pinces-1': { orders: [['pinces-1']], again: 0, mix: 'play', trim: 0 },
  'pinces-2': { orders: [['pinces-2']], again: 0, mix: 'play', trim: 0 },
  'pinces-3': { orders: [['pinces-3']], again: 0, mix: 'play', trim: 0 },
  'pinces-gap': { orders: [['pinces-gap']], again: 0, mix: 'all', trim: 0 },
  'pinces-won': { orders: [['pinces-won']], again: 0, then: 'after', mix: 'all', trim: 0 },
  end: { orders: [['release', 'door']], again: 0, then: 'after', mix: 'all', trim: 0 },
  after: { orders: [['still', 'title-3']], again: 0, mix: 'all', trim: 0 },
};
export const sectionNames = Object.keys(BOOK);
/** Written fresh each time: the same seed gives the same choices. */
export function section(id: string, seed: number, turn = 0): Section { const m = BOOK[id]; if (!m) throw new Error(`Section? ${id}`); return m(new Vary(seed ^ hash(id), turn)); }
/** The n-th section of a piece, or null when the piece is over. */
export function sectionAt(name: PieceName, n: number): { id: string; turn: number } | null {
  const p = PIECES[name]; let k = 0;
  for (const o of p.orders) { if (n < k + o.length) return { id: o[n - k]!, turn: p.orders.indexOf(o) }; k += o.length; }
  if (p.then) return null;
  const loop = p.orders.slice(p.again), L = loop.reduce((a, o) => a + o.length, 0); let m = (n - k) % L; const round = Math.floor((n - k) / L) + 1;
  for (const o of loop) { if (m < o.length) return { id: o[m]!, turn: round * p.orders.length + p.orders.indexOf(o) }; m -= o.length; }
  return null;
}
/** Level of each layer in the hall when nothing in particular happens; the game moves them from there. */
export const REST: Record<Layer, number> = { base: 1, cold: 1, warm: 1, song: 1, move: 1, peril: 1, high: 1 };
