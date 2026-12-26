// The whole round, in order. The order inside a chapter is the order of its array; ids never change once given: saves know them.
import type { Room } from '../sim/world.ts';
import * as C1 from './ch1.ts';
import * as C2 from './ch2.ts';
import * as C3 from './ch3.ts';
import * as C4 from './ch4.ts';
import * as C5 from './ch5.ts';
import * as C6 from './ch6.ts';
import * as C7 from './ch7.ts';
import * as C8 from './ch8.ts';
/** One of his thoughts: where it comes, once, when he has stopped. */
export interface Word { room: string; x: number; to: number; fr: string; en: string }
const ALL = [C1, C2, C3, C4, C5, C6, C7, C8];
export const ROOMS: Room[] = ALL.flatMap((c) => c.ROOMS);
export const WORDS: Word[] = ALL.flatMap((c) => c.WORDS);
const NAMES: [string, string][] = [['Le dernier soir', 'The last evening'], ['La route', 'The road'], ['La forêt', 'The forest'], ['Le premier train', 'The first train'], ['Le dégel', 'The thaw'], ['Le lac', 'The lake'], ['La montagne', 'The mountain'], ['La dernière lampe', 'The last lamp']];
export const CHAPTERS: { name: [string, string]; first: string }[] = ALL.map((c, i) => ({ name: NAMES[i], first: c.ROOMS[0].id }));
export const chapterOf = (id: string): number => Number(id.split('-')[0]);
/** Place of a room inside its chapter, 0 to 1. */
export const along = (id: string): number => { const l = ALL[chapterOf(id) - 1]?.ROOMS ?? [], i = l.findIndex((r) => r.id === id); return l.length > 1 && i > 0 ? i / (l.length - 1) : 0; };
/** The last chapter that is really made. After it the game says that the rest is to come. */
export const READY = 4;
