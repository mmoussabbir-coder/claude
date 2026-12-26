// The post itself: which letters belong to whom, how many are found, how many have reached the person they were written to.
import type { Who } from '../cast/people.ts';
import { chapterOf, ROOMS } from '../rooms/index.ts';

/** All the letters of a chapter are for one person. */
export const TO: Who[] = ['berthe', 'firmin', 'hortense', 'gaspard', 'barnabe', 'ondine', 'aristide', 'margot'];
export interface Bag { taken: readonly string[]; given: readonly string[] }
export const lettersOf = (c: number): string[] => ROOMS.filter((r) => chapterOf(r.id) === c).flatMap((r) => r.things.filter((t) => t.kind === 'letter').map((t) => t.id));
export interface Count { all: number; found: number; given: number; /** Found, and still in his bag. */ here: string[]; /** Every one of them has arrived. */ whole: boolean }
export function count(b: Bag, c: number): Count { const l = lettersOf(c), f = l.filter((id) => b.taken.includes(id) || b.given.includes(id)), g = l.filter((id) => b.given.includes(id)); return { all: l.length, found: f.length, given: g.length, here: f.filter((id) => !b.given.includes(id)), whole: l.length > 0 && g.length === l.length }; }
/** How the meeting goes: nothing for them, a few, everything; or nothing new since the last time. */
export type Mail = 'none' | 'some' | 'all' | 'again';
export const mail = (b: Bag, c: number): Mail => { const n = count(b, c); return n.here.length ? (n.found === n.all ? 'all' : 'some') : n.given ? 'again' : 'none'; };
