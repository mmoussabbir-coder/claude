// How the music is written down. A line is text: "A3:1 D4:2 E4:9 | _:6" (note, colon, length in units; `_` is a rest; `~` ties a note to the
// one before in a single bow; `!` leans on it, `,` holds it back; `+` stacks notes). `|` closes a bar and is checked.
import { type Rng, rng } from '../dsp/core.ts';
import type { Vessel } from '../dsp/glass.ts';
import type { Tool } from '../dsp/iron.ts';

export type Layer = 'base' | 'cold' | 'warm' | 'song' | 'move' | 'peril' | 'high';
export const LAYERS: readonly Layer[] = ['base', 'cold', 'warm', 'song', 'move', 'peril', 'high'];

export type Player =
  | 'rub' | 'bass' | 'cello' | 'pizz' | 'tremolo' | 'heart' | 'inhale' | 'exhale' | 'blow' | 'chain'
  | `glass:${Vessel}` | `iron:${Tool}`;

export interface Note { at: number; dur: number; midi: number; vel: number; /** Tied to the note before. */ tie: boolean }

export interface Part {
  layer: Layer;
  player: Player;
  notes: Note[];
  /** -1 left to 1 right: where this player sits. */
  pan: number;
  /** Level against the other players. */
  gain: number;
  /** Extra settings for the instrument (rise, vibrato, dark, hard, damp...). */
  set?: Record<string, number>;
  /** Written by a rule, not by hand: its notes may be moved to stay clear of the held ones (see `tidy`). */
  free?: boolean;
}

/** What may sound with the music at a moment. `pcs` runs from the steadiest note to the most coloured. */
export interface Chord { at: number; name: string; bass: number; pcs: number[] }

export interface Section {
  id: string;
  /** Units in each bar: [6,6,6,...] or [7,7,7,5]. */
  bars: number[];
  /** Units a minute. */
  tempo: number;
  chords: Chord[];
  parts: Part[];
}

const LETTERS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function pc(name: string): number { const v = LETTERS[name[0]!]; if (v === undefined) throw new Error(`Note? ${name}`); let n = v; for (const c of name.slice(1)) n += c === '#' ? 1 : c === 'b' ? -1 : 0; return (n + 12) % 12; }
export function pitch(name: string): number {
  const m = /^([A-G])([#b]*)(\d)$/.exec(name); if (!m) throw new Error(`Note? ${name}`);
  let n = LETTERS[m[1]!]!; for (const c of m[2]!) n += c === '#' ? 1 : -1;
  return n + 12 * (Number(m[3]) + 1);
}

/** Text to notes. `dyn` is the loudness over the line, as points spread evenly from its start to its end. */
export function line(text: string, dyn: number | number[] = 0.5, bars?: number[], up = 0): Note[] {
  const out: Note[] = []; let at = 0, bar = 0, edge = 0;
  const tokens = text.trim().split(/\s+/);
  for (const t of tokens) {
    if (t === '|') { if (bars) { edge += bars[bar % bars.length]!; if (Math.abs(at - edge) > 1e-6) throw new Error(`Bar ${bar + 1} of "${text}" ends at ${at}, not ${edge}`); } bar++; continue; }
    const m = /^(~?)([^:]+):([\d.]+)([!,]*)$/.exec(t); if (!m) throw new Error(`"${t}"?`);
    const dur = Number(m[3]);
    if (m[2] !== '_') for (const n of m[2]!.split('+')) out.push({ at, dur, midi: (n === 'x' ? 60 : pitch(n)) + up, vel: (m[4]!.match(/!/g)?.length ?? 0) * 0.22 - (m[4]!.match(/,/g)?.length ?? 0) * 0.2, tie: m[1] === '~' });
    at += dur;
  }
  const d = typeof dyn === 'number' ? [dyn] : dyn, total = at || 1;
  for (const n of out) { const x = n.at / total * (d.length - 1), i = Math.min(d.length - 1, Math.floor(x)), a = d[i]!, b = d[Math.min(d.length - 1, i + 1)]!; n.vel = Math.max(0.05, Math.min(1, (a + (b - a) * (x - i)) * (1 + n.vel * 1.6))); }
  return out;
}
/** "Dsus2=D:D A E" lasting so many units each: the bass after `=`, then the notes that belong. */
export function chords(list: [string, number][]): Chord[] {
  const out: Chord[] = []; let at = 0;
  for (const [text, dur] of list) { const m = /^([^=]+)=([A-G][#b]*):(.+)$/.exec(text); if (!m) throw new Error(`Chord? ${text}`); out.push({ at, name: m[1]!, bass: pc(m[2]!), pcs: m[3]!.trim().split(/\s+/).map(pc) }); at += dur; }
  return out;
}
export const chordAt = (list: Chord[], at: number): Chord => { let c = list[0]!; for (const x of list) if (x.at <= at + 1e-6) c = x; return c; };

/** The choices a player makes differently each time. */
export class Vary {
  readonly r: Rng;
  /** `turn`: how many times the piece came round already. */
  constructor(readonly seed: number, readonly turn = 0) { this.r = rng(seed); }
  pick<T>(list: readonly T[]): T { return list[Math.floor(this.r() * list.length) % list.length]!; }
  chance(p: number): boolean { return this.r() < p; }
  between(a: number, b: number): number { return a + (b - a) * this.r(); }
}

/** The notes of a chord that lie in a range, low to high. */
export function inRange(c: Chord, lo: number, hi: number): number[] { const out: number[] = []; for (let m = lo; m <= hi; m++) if (c.pcs.includes(((m % 12) + 12) % 12)) out.push(m); return out; }

/** The turning pipe: a figure of steps through the chord, bar after bar. Numbers are steps in the chord's notes above `lo`; -1 is a rest. */
export function turning(s: { bars: number[]; chords: Chord[] }, figure: number[] | ((bar: number) => number[]), lo: number, hi: number, dyn: number | number[], step = 1): Note[] {
  const out: Note[] = []; let at = 0; const total = s.bars.reduce((a, b) => a + b, 0), d = typeof dyn === 'number' ? [dyn, dyn] : dyn;
  s.bars.forEach((len, b) => {
    const f = typeof figure === 'function' ? figure(b) : figure;
    for (let i = 0; i * step < len; i++) {
      const k = f[i % f.length]!; if (k < 0) continue;
      const t = at + i * step, set = inRange(chordAt(s.chords, t), lo, hi); if (!set.length) continue;
      const x = t / total * (d.length - 1), j = Math.min(d.length - 2, Math.floor(x)), v = d[j]! + (d[j + 1]! - d[j]!) * (x - j);
      out.push({ at: t, dur: step, midi: set[Math.min(set.length - 1, k)]!, vel: v * (i === 0 ? 1.15 : i * step % 3 === 0 ? 1 : 0.8), tie: false });
    }
    at += len;
  });
  return out;
}
/** The free players listen: where they would strike a semitone beside a note that somebody holds, they take the next note of the chord, or rest. */
export function tidy(s: Section): Section {
  const held = s.parts.filter(p => !p.free && /^(rub|cello|bass)/.test(p.player)).flatMap(p => p.notes);
  for (const p of s.parts) {
    if (!p.free) continue;
    p.notes = p.notes.filter(n => {
      const near = held.filter(h => h.at < n.at + 1.2 && h.at + h.dur > n.at + 0.1), rubs = (m: number): boolean => near.some(h => { const d = (((m - h.midi) % 12) + 12) % 12; return d === 1 || d === 11; });
      if (!rubs(n.midi)) return true;
      const c = chordAt(s.chords, n.at);
      for (const d of [2, -2, 3, -3, 1, -1, 4, -4, 5, -5]) if (c.pcs.includes((((n.midi + d) % 12) + 12) % 12) && !rubs(n.midi + d)) { n.midi += d; return true; }
      return false;
    });
  }
  return s;
}
/** Blows without a pitch: "x.x..o" one sign a unit: X hard, x plain, o soft, . nothing. */
export function beats(text: string, vel: number, start = 0): Note[] {
  const out: Note[] = []; let at = start;
  for (const c of text) { if (c === ' ' || c === '|') continue; if (c !== '.') out.push({ at, dur: 1, midi: 60, vel: vel * (c === 'X' ? 1.3 : c === 'o' ? 0.55 : 1), tie: false }); at++; }
  return out;
}
