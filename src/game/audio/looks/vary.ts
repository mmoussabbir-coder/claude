// A piece told again for another chapter: other key, other speed, other players, other order.

import type { MusicScene } from '../musicThemes';
import type { Part, Piece, Section } from './score';

export type LookScene = MusicScene | 'boss';
export type LookMusic = Readonly<Record<LookScene, Piece>>;

export interface Variation {
  title: string;
  tonic: number;
  bpm: number;
  form: readonly string[];
  form2?: readonly string[];
  /** Players replaced by others. */
  swap?: Readonly<Record<string, string>>;
  /** Semitones added to the melodies of a player (its name in the original). */
  shift?: Readonly<Record<string, number>>;
  /** Parts added to the sections that count like the piece (or only to `addTo`). */
  add?: readonly Part[];
  addTo?: readonly string[];
  rubato?: number;
  swing?: number;
}

export function vary(piece: Piece, v: Variation): Piece {
  const move = v.tonic - piece.tonic;
  const sections: Record<string, Section> = {};
  for (const [name, s] of Object.entries(piece.sections)) {
    const parts = s.parts.map((p): Part => ({
      ...p,
      i: v.swap?.[p.i] ?? p.i,
      ...(p.m && v.shift?.[p.i] ? { up: (p.up ?? 0) + v.shift[p.i] } : {}),
      // Accompaniments follow the key only as far as the instrument sounds well.
      ...(p.lo ? { lo: p.lo + Math.round(move / 2) } : {}),
    }));
    if (v.add && (v.addTo ? v.addTo.includes(name) : (s.meter ?? piece.meter) === piece.meter)) parts.push(...v.add);
    sections[name] = { ...s, parts };
  }
  return { ...piece, title: v.title, tonic: v.tonic, bpm: v.bpm, rubato: v.rubato ?? piece.rubato, swing: v.swing ?? piece.swing, form: v.form, form2: v.form2, sections };
}
