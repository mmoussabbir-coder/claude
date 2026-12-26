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
  /** When it began and ended (ms, clock of the page). */
  from: number;
  to: number;
  /** How long the page was held up meanwhile, and the whole computer (ms). */
  page: number;
  pc: number;
  /** The longest work of the page. */
  by: string;
}

/** Shorter ones are not felt as a stop. */
const FELT = 140;
const MOST = 14;

const list: Hitch[] = [];
const works = new Set<string>();

/** What was held up, and when: the page (its script, or the browser tidying up behind it), or everything, seen from a
 *  worker that does nothing but count. A stop with neither of them comes from the graphics card, or from the screen. */
type Who = 'page' | 'pc';
interface Busy { who: Who; from: number; to: number; by: string }
const busy: Busy[] = [];

const shared = (a: number, b: number, c: number, d: number): number => Math.max(0, Math.min(b, d) - Math.max(a, c));
export function noteBusy(who: Who, from: number, to: number, by = ''): void {
  busy.push({ who, from, to, by });
  if (busy.length > 90) busy.shift();
  // It is known a little after the stop: they are put side by side by their time.
  for (const h of list) weigh(h);
}
function weigh(h: Hitch): void {
  const most = (who: Who): number => Math.round(Math.max(0, ...busy.filter((b) => b.who === who).map((b) => shared(h.from, h.to, b.from, b.to))));
  h.page = most('page');
  h.pc = most('pc');
  h.by = busy.filter((b) => b.by && shared(h.from, h.to, b.from, b.to) > 15).sort((a, b) => shared(h.from, h.to, b.from, b.to) - shared(h.from, h.to, a.from, a.to))[0]?.by ?? '';
}

/** A clock that ought to beat every so often (ms): when it is late by this much, whoever keeps it was held up. */
const BEAT = 25;
const LATE = 70;
interface Script { startTime: number; duration: number; invoker?: string; sourceFunctionName?: string }
/** Starts watching, once. */
let watching = false;
export function watchStops(): void {
  if (watching || typeof window === 'undefined' || typeof Worker === 'undefined') return;
  watching = true;
  let last = performance.now();
  window.setInterval(() => {
    const now = performance.now();
    if (now - last > LATE && !document.hidden) noteBusy('page', last, now);
    last = now;
  }, BEAT);
  try {
    const url = URL.createObjectURL(new Blob([`let l=performance.now();setInterval(()=>{const n=performance.now();if(n-l>${LATE})postMessage([performance.timeOrigin+l,performance.timeOrigin+n]);l=n},${BEAT})`], { type: 'text/javascript' }));
    new Worker(url).onmessage = ({ data: [from, to] }: MessageEvent<[number, number]>) => noteBusy('pc', from - performance.timeOrigin, to - performance.timeOrigin);
  } catch {
    // Not allowed here: the diary says a little less.
  }
  if (PerformanceObserver.supportedEntryTypes?.includes('long-animation-frame')) {
    new PerformanceObserver((l) => {
      for (const e of l.getEntries() as unknown as Array<{ scripts?: Script[] }>)
        for (const s of e.scripts ?? []) noteBusy('page', s.startTime, s.startTime + s.duration, s.sourceFunctionName || s.invoker || '?');
    }).observe({ type: 'long-animation-frame' });
  }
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
    const h: Hitch = { at: new Date().toTimeString().slice(0, 8), ms: Math.round(gap), own: Math.round(own), room, doing: [...works].join(', '), from: at - gap, to: at, page: 0, pc: 0, by: '' };
    weigh(h);
    list.unshift(h);
    if (list.length > MOST) list.length = MOST;
  }
  before = now;
  works.clear();
}

export const hitches = (): readonly Hitch[] => list;
export const hitchText = (): string => list.map((h) => `${h.at}  ${h.ms} ms (jeu ${h.own} ms, page ${h.page} ms${h.by ? ` ${h.by}` : ''}, pc ${h.pc} ms)  ${h.room}  ${h.doing || '-'}`).join('\n');
