// A diary of the times the game stopped. What makes a game stop on one computer cannot always be seen on another:
// each stop is written down with what the game was doing, and the player can read the list in the options and send it.

export interface Hitch {
  /** Clock time. */
  at: string;
  /** How long the picture stood still (ms), and how much of it was the game's own work. */
  ms: number;
  own: number;
  room: string;
  /** What was being done, when the game knows. */
  doing: string;
}

/** Shorter ones are not felt as a stop. */
const FELT = 140;
const MOST = 14;

const list: Hitch[] = [];
const works = new Set<string>();

/** The game is doing something that may take long: told to the diary if it does. */
export function doing(what: string): void {
  works.add(what);
}

const memory = (): number => (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? 0;
let before = 0;

/** One more image: `gap` ms after the one before, whose drawing took `own` ms. Outside play, `live` is false. */
export function noteFrame(gap: number, own: number, room: string, live: boolean): void {
  const now = memory();
  if (live && gap >= FELT && gap < 8000) {
    if (before - now > 15e6) works.add('memoire');
    list.unshift({ at: new Date().toTimeString().slice(0, 8), ms: Math.round(gap), own: Math.round(own), room, doing: [...works].join(', ') });
    if (list.length > MOST) list.length = MOST;
  }
  before = now;
  works.clear();
}

export const hitches = (): readonly Hitch[] => list;
export const hitchText = (): string => list.map((h) => `${h.at}  ${h.ms} ms (jeu ${h.own} ms)  ${h.room}  ${h.doing || '-'}`).join('\n');
