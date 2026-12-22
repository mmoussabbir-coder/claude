// The writing of the music: melodies in scale degrees, harmony in roman numerals, accompaniments as patterns
// that follow the harmony. A piece is sections put in a form; compile() turns it into notes with times.
//
//  melody   '5,:1 1 2 | 3:2 . | #7,:3'   degree, octave marks (, down ' up), length in beats (kept until changed),
//                                        `.` rest, `|` bar line (checked), # and b relative to the mode
//  harmony  'i | V7 | i:2,iv:1'          one chord a bar, or lengths in beats; '/5' puts another degree in the bass
//  pattern  'R X X'                      one token a grid step: R root, F fifth, r root above, a-e chord notes going
//                                        up, X chord, x chord softly, U / D step into the next root, - hold, . rest
//  drums    '9..5..'                     one digit a grid step: how hard
//
// Kept apart from any sound so that the harmony can be checked by a test.

import { seeded } from './dsp';

export type ModeName = 'minor' | 'dorian' | 'major' | 'lydian' | 'mixolydian' | 'phrygian';

export const MODES: Record<ModeName, readonly number[]> = {
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  major: [0, 2, 4, 5, 7, 9, 11],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
};

export interface Part {
  /** Instrument name (the look's band). */
  i: string;
  /** One of these three. */
  m?: string;
  p?: string;
  d?: string;
  /** Grid steps in a beat, for patterns and drums (default 1). */
  div?: number;
  /** Lowest note a pattern may use. */
  lo?: number;
  /** Semitones added to a melody. */
  up?: number;
  /** Level 0…1 (default 0.7). */
  v?: number;
  /** Heard only when the player is on the move (music intensity above this). */
  need?: number;
  /** Share of its length a melody note is held (default 1). */
  hold?: number;
  /** Beats this part waits before each bar line (canon, answers). */
  late?: number;
  /** Notes of a chord are rolled by this many seconds. */
  roll?: number;
  /** This part swells and dies on each note. */
  swell?: boolean;
}

export interface Section {
  chords: string;
  parts: readonly Part[];
  /** Beats in a bar, when not the piece's. */
  meter?: number;
  /** Speed relative to the piece. */
  tempo?: number;
  /** Level at the start and at the end (default 1, 1). */
  dyn?: readonly [number, number];
  /** Slows down over the last bar, to this share of the speed. */
  rit?: number;
}

export interface Piece {
  title: string;
  /** Tonic as a MIDI note, near the middle of the keyboard. */
  tonic: number;
  mode: ModeName;
  bpm: number;
  meter: number;
  /** How late the off-beats fall, as a share of the pair (0 straight, 0.33 triplets), and the pair in beats. */
  swing?: number;
  pair?: number;
  /** How freely the time breathes (0 machine … 1 a person alone at the piano). */
  rubato?: number;
  sections: Readonly<Record<string, Section>>;
  /** Order of the sections; the second time round another order may be played. */
  form: readonly string[];
  form2?: readonly string[];
}

export interface Chord {
  name: string;
  /** Semitones above the tonic. */
  root: number;
  bass: number;
  /** Notes above the root, starting with 0. */
  notes: readonly number[];
}

export interface NoteEvent {
  /** Seconds from the start of the piece. */
  t: number;
  dur: number;
  i: string;
  /** null for drums. */
  midi: number | null;
  vel: number;
  need: number;
  swell: boolean;
  /** Where it was written, for the checks and the printed score. */
  at: { section: string; bar: number; beat: number; kind: 'melody' | 'pattern' | 'step' | 'drums' };
  chord: Chord;
}

export interface Score {
  piece: Piece;
  events: NoteEvent[];
  /** Seconds of one time through. */
  length: number;
  /** Start of each section, for the printed score and the samples. */
  marks: Array<{ name: string; t: number; bars: number }>;
}

// ── Reading ───────────────────────────────────────────────────────────────────────────────────────

const ROMAN: Record<string, number> = { I: 0, II: 2, III: 4, IV: 5, V: 7, VI: 9, VII: 11 };
const QUALITY: Record<string, readonly number[]> = {
  '': [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10], m7: [0, 3, 7, 10], '^': [0, 4, 7, 11], m9: [0, 3, 7, 10, 14], '9': [0, 4, 7, 10, 14], '^9': [0, 4, 7, 11, 14],
  o: [0, 3, 6], o7: [0, 3, 6, 9], '0': [0, 3, 6, 10], '6': [0, 4, 7, 9], m6: [0, 3, 7, 9], s4: [0, 5, 7], s2: [0, 2, 7], '7s4': [0, 5, 7, 10], '7#9': [0, 4, 7, 10, 15], a9: [0, 4, 7, 14], ma9: [0, 3, 7, 14], '5': [0, 7],
};
const MAJOR = MODES.major;

export function readChord(text: string): Chord {
  const m = /^([b#]?)(VII|VI|V|IV|III|II|I|vii|vi|v|iv|iii|ii|i)([^/]*)(?:\/([b#]?)([1-7]))?$/.exec(text);
  if (!m) throw new Error(`chord? ${text}`);
  const minor = m[2] === m[2].toLowerCase();
  const root = ROMAN[m[2].toUpperCase()] + (m[1] === 'b' ? -1 : m[1] === '#' ? 1 : 0);
  let q = m[3];
  if (minor && !/^(o|o7|0|s4|s2|7s4|5)$/.test(q)) q = q === '^' ? 'm' : `m${q}`;
  const notes = QUALITY[q] ?? QUALITY[q.replace(/^m(a?)/, 'm$1')];
  if (!notes) throw new Error(`quality? ${text}`);
  const bass = m[5] ? MAJOR[Number(m[5]) - 1] + (m[4] === 'b' ? -1 : m[4] === '#' ? 1 : 0) : root;
  return { name: text, root: ((root % 12) + 12) % 12, bass: ((bass % 12) + 12) % 12, notes };
}

interface Span { at: number; dur: number; chord: Chord }

export function readHarmony(text: string, meter: number): Span[] {
  const out: Span[] = [];
  text.split('|').forEach((bar, b) => {
    const list = bar.trim().split(',').map((c) => c.trim());
    let at = b * meter;
    for (const c of list) {
      const [name, len] = c.split(':');
      const dur = len ? Number(len) : meter / list.length;
      out.push({ at, dur, chord: readChord(name) });
      at += dur;
    }
    if (Math.abs(at - (b + 1) * meter) > 1e-6) throw new Error(`harmony bar ${b + 1}: ${bar}`);
  });
  return out;
}

export function degreeToSemis(token: string, mode: ModeName): number {
  const m = /^([#b]?)([1-7])([,']*)$/.exec(token);
  if (!m) throw new Error(`degree? ${token}`);
  let s = MODES[mode][Number(m[2]) - 1] + (m[1] === '#' ? 1 : m[1] === 'b' ? -1 : 0);
  for (const c of m[3]) s += c === ',' ? -12 : 12;
  return s;
}

interface MelodyNote { at: number; dur: number; semis: number }

export function readMelody(text: string, mode: ModeName, meter: number): { notes: MelodyNote[]; bars: number } {
  const notes: MelodyNote[] = [];
  let len = 1;
  let at = 0;
  const bars = text.split('|');
  bars.forEach((bar, b) => {
    for (const token of bar.trim().split(/\s+/).filter(Boolean)) {
      const [what, l] = token.split(':');
      if (l) len = Number(l);
      if (what === '~') {
        const last = notes[notes.length - 1];
        if (last) last.dur += len;
      } else if (what !== '.') notes.push({ at, dur: len, semis: degreeToSemis(what, mode) });
      at += len;
    }
    if (Math.abs(at - (b + 1) * meter) > 1e-6) throw new Error(`melody bar ${b + 1} ends at ${at - b * meter}/${meter}: ${bar}`);
  });
  return { notes, bars: bars.length };
}

/** The chord laid in the octave above `lo`, so that each voice moves as little as possible. */
export function voice(chord: Chord, tonic: number, lo: number): number[] {
  const out = chord.notes.map((n) => {
    let m = tonic + chord.root + n;
    while (m >= lo + 12) m -= 12;
    while (m < lo) m += 12;
    return m;
  });
  return [...new Set(out)].sort((a, b) => a - b);
}

const lowest = (pc: number, lo: number) => {
  let m = pc;
  while (m < lo) m += 12;
  while (m >= lo + 12) m -= 12;
  return m;
};

// ── Compiling ─────────────────────────────────────────────────────────────────────────────────────

export function compile(piece: Piece, form: readonly string[] = piece.form): Score {
  const events: NoteEvent[] = [];
  const marks: Score['marks'] = [];
  const rnd = seeded(piece.title.length * 977 + piece.tonic * 31 + piece.bpm);
  const pair = piece.pair ?? 0.5;
  const swing = piece.swing ?? 0;
  const free = piece.rubato ?? 0;
  let t0 = 0;
  form.forEach((name, turn) => {
    const s = piece.sections[name];
    if (!s) throw new Error(`${piece.title}: no section ${name}`);
    const meter = s.meter ?? piece.meter;
    const harmony = readHarmony(s.chords, meter);
    const bars = s.chords.split('|').length;
    const beats = bars * meter;
    marks.push({ name, t: t0, bars });

    // Time: a table every quarter of a beat, so that phrases may breathe and endings slow down.
    const base = 60 / (piece.bpm * (s.tempo ?? 1));
    const steps = Math.ceil(beats * 4);
    const clock = new Float64Array(steps + 2);
    const phrase = meter * 4;
    for (let k = 0; k <= steps; k++) {
      const b = k / 4;
      const u = (b % phrase) / phrase;
      // Forward in the middle of the phrase, held back at its end.
      let slow = 1 + free * (0.13 * Math.cos(Math.PI * 2 * u) + 0.1 * Math.max(0, u - 0.82) * 5);
      if (s.rit) {
        const r = Math.max(0, (b - (beats - meter)) / meter);
        slow *= 1 + (1 / s.rit - 1) * Math.min(1, r) ** 1.5;
      }
      clock[k + 1] = clock[k] + (base / 4) * slow;
    }
    const timeOf = (beat: number) => {
      let b = beat;
      if (swing) {
        const u = (b / pair) % 1;
        const i = Math.floor(b / pair + 1e-9);
        const w = Math.max(0, u);
        b = (i + (Math.abs(w - 1) < 1e-9 ? 0 : w < 0.5 ? w * (1 + swing) : 0.5 * (1 + swing) + (w - 0.5) * (1 - swing))) * pair;
      }
      const k = Math.min(steps, Math.max(0, b * 4));
      const i = Math.floor(k);
      return t0 + clock[i] + (clock[i + 1] - clock[i]) * (k - i);
    };
    const chordAt = (beat: number) => {
      let c = harmony[0];
      for (const h of harmony) if (h.at <= beat + 1e-6) c = h;
      return c;
    };
    const [d0, d1] = s.dyn ?? [1, 1];
    const push = (part: Part, beat: number, dur: number, midi: number | null, vel: number, kind: NoteEvent['at']['kind'], roll = 0, chord?: Chord) => {
      if (beat < 0 || beat >= beats) return;
      const human = 0.004 + free * 0.01;
      const start = timeOf(beat);
      const t = Math.max(t0, start + roll + (rnd() * 2 - 1) * human);
      events.push({
        t,
        dur: Math.max(0.05, timeOf(Math.min(beats, beat + dur)) - start),
        i: part.i,
        midi,
        vel: Math.max(0.02, Math.min(1, (part.v ?? 0.7) * vel * (d0 + (d1 - d0) * (beat / beats)) * (0.93 + rnd() * 0.14))),
        need: part.need ?? 0,
        swell: Boolean(part.swell),
        at: { section: name, bar: Math.floor(beat / meter) + 1, beat: (beat % meter) + 1, kind },
        chord: chord ?? chordAt(beat).chord,
      });
    };

    for (const part of s.parts) {
      const late = part.late ?? 0;
      if (part.m) {
        const { notes, bars: long } = readMelody(part.m, piece.mode, meter);
        if (bars % long !== 0) throw new Error(`${piece.title}/${name}: melody of ${long} bars in ${bars}`);
        for (let k = 0; k < bars / long; k++)
          for (const n of notes) {
            const beat = k * long * meter + n.at + late;
            const pos = beat % meter;
            const accent = pos < 0.01 ? 1 : pos % 1 < 0.01 ? 0.88 : 0.8;
            push(part, beat, n.dur * (part.hold ?? 1), piece.tonic + n.semis + (part.up ?? 0), accent, 'melody');
          }
      } else if (part.p) {
        const div = part.div ?? 1;
        const lo = part.lo ?? 48;
        const list = part.p.split('|').map((x) => x.trim().split(/\s+/));
        list.forEach((x, k) => {
          if (Math.abs(x.length / div - meter) > 1e-6) throw new Error(`${piece.title}/${name}: pattern bar ${k + 1} has ${x.length} steps`);
        });
        for (let b = 0; b < bars; b++) {
          const row = list[b % list.length];
          row.forEach((token, k) => {
            const c = token[0];
            if (c === '.' || c === '-') return;
            let long = 1;
            while (k + long < row.length && row[k + long] === '-') long++;
            const beat = b * meter + k / div + late;
            const span = chordAt(beat);
            const chord = span.chord;
            const dur = (long / div) * (part.hold ?? 1);
            const vel = token.endsWith("'") ? 1 : token.endsWith(',') ? 0.5 : 0.8;
            const root = lowest(piece.tonic + chord.bass, lo);
            const v = voice(chord, piece.tonic, lo);
            if (c === 'X' || c === 'x') v.forEach((m, q) => push(part, beat, dur, m, vel * (c === 'x' ? 0.6 : 1), 'pattern', q * (part.roll ?? 0.004)));
            else if (c === 'R') push(part, beat, dur, root, vel, 'pattern');
            else if (c === 'r') push(part, beat, dur, root + 12, vel, 'pattern');
            else if (c === 'F' || c === 'T' || c === 'S') {
              const n = c === 'F' ? chord.notes.find((x) => x >= 6 && x <= 8) ?? chord.notes[1] : c === 'T' ? chord.notes[1] : chord.notes[3] ?? 12;
              let m = piece.tonic + chord.root + n;
              while (m >= root + 12) m -= 12;
              while (m < root) m += 12;
              push(part, beat, dur, m, vel, 'pattern');
            } else if (c === 'U' || c === 'D') {
              const next = chordAt(Math.min(beats - 0.01, span.at + span.dur)).chord;
              push(part, beat, dur, lowest(piece.tonic + next.bass, lo) + (c === 'U' ? -1 : 1), vel, 'step', 0, next);
            } else {
              const q = 'abcde'.indexOf(c);
              if (q < 0) throw new Error(`${piece.title}/${name}: pattern token ${token}`);
              push(part, beat, dur, v[q % v.length] + 12 * Math.floor(q / v.length), vel, 'pattern');
            }
          });
        }
      } else if (part.d) {
        const div = part.div ?? 1;
        const rows = part.d.split('|').map((x) => x.replace(/\s+/g, ''));
        for (const r of rows) if (Math.abs(r.length / div - meter) > 1e-6) throw new Error(`${piece.title}/${name}: drums ${r}`);
        for (let b = 0; b < bars; b++)
          [...rows[b % rows.length]].forEach((c, k) => {
            if (c !== '.') push(part, b * meter + k / div + late, 1 / div, null, Number(c) / 9, 'drums');
          });
      }
    }
    void turn;
    t0 += clock[steps];
  });
  events.sort((a, b) => a.t - b.t);
  return { piece, events, length: t0, marks };
}

// ── Nova's motif ──────────────────────────────────────────────────────────────────────────────────

/** Nova's motif, in every piece of every look: up from the fifth to the tonic, one step, another; then the fall
 *  to the note below home, and home. 5 1 2 3, 7 1. */
export const NOVA_MOTIF = '5, 1 2 3 7, 1';

/** True when the motif is sung somewhere in the piece (repeated notes count once; 2, 3 and 7 may be major or minor). */
export function hasMotif(piece: Piece): boolean {
  for (const s of Object.values(piece.sections))
    for (const part of s.parts) {
      if (!part.m) continue;
      const line = readMelody(part.m, piece.mode, s.meter ?? piece.meter).notes.map((n) => n.semis).filter((n, i, all) => i === 0 || all[i - 1] !== n);
      for (let i = 0; i + 5 < line.length; i++) {
        const home = line[i + 1];
        const [a, , b, c, d, e] = line.slice(i, i + 6).map((n) => n - home);
        if (a === -5 && (b === 1 || b === 2) && (c === 3 || c === 4) && (d === -1 || d === -2) && e === 0 && ((home % 12) + 12) % 12 === 0) return true;
      }
    }
  return false;
}

const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
export const noteName = (m: number) => `${NAMES[((m % 12) + 12) % 12]}${Math.floor(m / 12) - 1}`;
