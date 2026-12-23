// The two moments when the story changes hands, in sound: one hit for each thing that breaks in the picture
// (renderer/passageTimes.ts), first with the old look's matter, then with the new one's. And the short signature
// the editor plays when a look is chosen: Nova's motif, by the players of that look.

import { FLATS, flatGoes, RIP, stringsSnap } from '../../renderer/passageTimes';
import type { Effect, Hit } from './effects';
import type { DrawnStyle } from './looks';

/** Where a flat stands, left to right, as a stereo position. */
const side = (i: number) => ((i + 0.5) / FLATS) * 1.5 - 0.75;
/** A flat drops 2100·t² of a 720-high picture: seconds before it is out of it. */
const DROP = Math.sqrt(720 / 2100);

const fall: Hit[] = [{ s: 'creak', v: 0.4, at: 0.12, r: 0.8 }, { s: 'creak', v: 0.35, at: 0.42, r: 1.1, pan: 0.4 }];
for (let i = 0; i < FLATS; i++) {
  const pan = side(i);
  const cut = stringsSnap(i);
  const go = flatGoes(i);
  // Two strings, then the canvas in the air, then the frame on the boards below.
  fall.push({ s: 'snapped', v: 0.5, at: cut, pan, r: 0.8 + ((i * 3) % FLATS) * 0.07 }, { s: 'snapped', v: 0.32, at: cut + 0.035, pan, r: 1.05 + ((i * 3) % FLATS) * 0.07 });
  fall.push({ s: 'cloth', v: 0.34, at: go, pan, r: 0.8, a: 0.05 });
  fall.push({ s: 'weight', v: 0.42, at: go + DROP, pan, r: 0.75 + (i % 3) * 0.12 }, { s: 'peg', v: 0.24, at: go + DROP + 0.05, pan, r: 0.7 });
}

export interface PassageSound {
  before: Effect;
  after: Effect;
  /** The old music goes away: from, for (s). The new one starts at `enter`. */
  fade: number;
  enter: number;
}

export const PASSAGE_SOUNDS: Readonly<Record<'fall' | 'tear', PassageSound>> = {
  fall: {
    before: fall,
    // The poster that was behind all along: the press comes down once.
    after: [{ s: 'press', v: 0.75, at: 2.1 }, { s: 'horn', v: 0.4, d: '1', on: 48, at: 2.1, dur: 0.4 }, { s: 'horn', v: 0.36, d: '5', on: 48, at: 2.1, dur: 0.4 }],
    fade: 1.5,
    enter: 2.1,
  },
  tear: {
    before: [
      { s: 'sheet', v: 0.3, at: 0, r: 1.2 },
      { s: 'tear', v: 1, at: RIP.from },
      { s: 'zip', v: 0.4, at: RIP.away, pan: -0.7, r: 0.6 },
      { s: 'zip', v: 0.4, at: RIP.away + 0.05, pan: 0.7, r: 0.55 },
      { s: 'sheet', v: 0.5, at: RIP.away + 0.12, r: 0.6, pan: -0.5 },
      { s: 'sheet', v: 0.45, at: RIP.away + 0.3, r: 0.55, pan: 0.5 },
    ],
    // Under it, white paper: a breath, one low note.
    after: [{ s: 'inhale', v: 0.4, at: 1.05, r: 0.8 }, { s: 'pianoLow', v: 0.6, d: '1', on: 36, at: 1.45 }],
    fade: 0.75,
    enter: 1.9,
  },
};

/** The boards of the set turning over one after the other, from her to the walls. */
const boards = (r: number): Hit[] => Array.from({ length: 11 }, (_, i) => ({ s: i % 3 ? 'peg' : 'boards', v: 0.3 - i * 0.016, at: 0.02 + i * 0.036, r: r * (0.85 + ((i * 5) % 7) * 0.09), pan: (i % 2 ? 1 : -1) * Math.min(0.8, i * 0.08) }));

/** The world turned over (renderer/faces.ts): [back to its face, to its other side]. */
export const TURN_SOUNDS: Readonly<Record<DrawnStyle, readonly [Effect, Effect]>> = {
  theatre: [[...boards(1.25), { s: 'curtain', v: 0.3, r: 1.5 }], [...boards(0.9), { s: 'curtain', v: 0.34, r: 1.2 }, { s: 'creak', v: 0.2, at: 0.2, r: 0.8 }]],
  affiche: [[{ s: 'rip', v: 0.7, r: 1.1 }, { s: 'sheet', v: 0.3, at: 0.3, pan: -0.4 }], [{ s: 'rip', v: 0.75, r: 0.9 }, { s: 'sheet', v: 0.32, at: 0.32, r: 0.8, pan: 0.4 }]],
  encre: [[{ s: 'blot', v: 0.5, r: 1.25 }, { s: 'inhale', v: 0.3 }], [{ s: 'blot', v: 0.6, r: 0.85 }, { s: 'drop', v: 0.25, hz: 420, at: 0.16, pan: 0.5 }, { s: 'drop', v: 0.2, hz: 610, at: 0.24, pan: -0.5 }]],
};

const motif = (s: string, on: number, beat: number, v: number, dur?: number): Hit[] =>
  (['5,', '1', '2', '3'] as const).map((d, i) => ({ s, v: v * (0.85 + i * 0.05), d, on, at: beat * i, ...(dur ? { dur: i === 3 ? dur * 2.4 : dur } : {}) }));

export const SIGNATURES: Readonly<Record<DrawnStyle, Effect>> = {
  theatre: [
    { s: 'cogs', v: 0.35 },
    ...motif('tine', 72, 0.26, 0.6).map((h) => ({ ...h, at: (h.at ?? 0) + 0.2 })),
    { s: 'gut', v: 0.6, d: '1', on: 48, at: 0.46 },
    { s: 'gut', v: 0.4, d: '5', on: 55, at: 0.72 },
    { s: 'toy', v: 0.4, d: '5', on: 67, at: 0.98 },
    { s: 'peg', v: 0.4, at: 1.5 },
  ],
  affiche: [
    { s: 'press', v: 0.8 },
    ...motif('horn', 60, 0.19, 0.6, 0.16).map((h) => ({ ...h, at: (h.at ?? 0) + 0.2 })),
    { s: 'bass', v: 0.7, d: '1', on: 36, at: 0.39 },
    { s: 'staple', v: 0.5, at: 0.58 },
    { s: 'press', v: 0.8, at: 0.77 },
    { s: 'bass', v: 0.7, d: '5,', on: 36, at: 0.77 },
    { s: 'slapped', v: 0.6, at: 1.25 },
  ],
  encre: [
    { s: 'stroke', v: 0.5 },
    ...motif('pianoHigh', 60, 0.34, 0.55).map((h) => ({ ...h, at: (h.at ?? 0) + 0.18 })),
    { s: 'bow', v: 0.34, d: '1', on: 48, at: 0.52, dur: 1.2, a: 0.2 },
    { s: 'exhale', v: 0.25, at: 1.4 },
  ],
};
