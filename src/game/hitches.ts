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
  /** When it began and ended (ms, clock of the page), and what the page itself was busy with meanwhile (ms). */
  from: number;
  to: number;
  page: number;
  by: string;
}

/** Shorter ones are not felt as a stop. */
const FELT = 140;
const MOST = 14;

const list: Hitch[] = [];
const works = new Set<string>();

/** What the browser says of the long moments of the page: it says it a little after, so they are put side by side by time.
 *  A stop without any of them comes from outside the page: the graphics card, or another program. */
interface Busy { from: number; to: number; by: string }
const busy: Busy[] = [];

const within = (a: number, b: number, c: number, d: number): number => Math.max(0, Math.min(b, d) - Math.max(a, c));
/** The page was busy from `from` to `to`. */
export function noteBusy(from: number, to: number, by: string): void {
  busy.push({ from, to, by });
  if (busy.length > 60) busy.shift();
  for (const h of list) weigh(h);
}
function weigh(h: Hitch): void {
  const found = busy.map((b) => ({ ms: within(h.from, h.to, b.from, b.to), by: b.by })).filter((b) => b.ms > 5).sort((a, b) => b.ms - a.ms);
  if (!found.length) return;
  h.page = Math.round(Math.min(h.to - h.from, found.reduce((t, b) => t + b.ms, 0)));
  h.by = found[0].by;
}

interface Script { startTime: number; duration: number; invoker?: string; sourceFunctionName?: string }
if (typeof PerformanceObserver !== 'undefined' && PerformanceObserver.supportedEntryTypes?.includes('long-animation-frame')) {
  new PerformanceObserver((l) => {
    for (const e of l.getEntries() as unknown as Array<{ scripts?: Script[] }>)
      for (const s of e.scripts ?? []) noteBusy(s.startTime, s.startTime + s.duration, s.sourceFunctionName || s.invoker || '?');
  }).observe({ type: 'long-animation-frame' });
}

/** The game is doing something that may take long: told to the diary if it does. */
export function doing(what: string): void {
  works.add(what);
}

const memory = (): number => (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? 0;
let before = 0;

/** One more image: `gap` ms after the one before, whose drawing took `own` ms. Outside play, `live` is false. */
export function noteFrame(gap: number, own: number, room: string, live: boolean, at = performance.now()): void {
  const now = memory();
  if (live && gap >= FELT && gap < 8000) {
    if (before - now > 15e6) works.add('memoire');
    const h: Hitch = { at: new Date().toTimeString().slice(0, 8), ms: Math.round(gap), own: Math.round(own), room, doing: [...works].join(', '), from: at - gap, to: at, page: 0, by: '' };
    weigh(h);
    list.unshift(h);
    if (list.length > MOST) list.length = MOST;
  }
  before = now;
  works.clear();
}

export const hitches = (): readonly Hitch[] => list;
export const hitchText = (): string => list.map((h) => `${h.at}  ${h.ms} ms (jeu ${h.own} ms, page ${h.page} ms${h.by ? ` ${h.by}` : ''})  ${h.room}  ${h.doing || '-'}`).join('\n');
