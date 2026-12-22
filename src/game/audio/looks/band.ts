// The players: which sound each one makes, where it sits, how loud it is and how much of the room it wakes up.

import type { DrawnStyle } from './looks';
import type { Recipe } from './bank';
import * as d from './dsp';

export interface Player extends Recipe {
  /** Struck or plucked: rings by itself. Held: lasts as long as the note. None: percussion, no pitch. */
  kind: 'ring' | 'held' | 'hit';
  /** Semitones between two computed pitches; in between the sound is a little sped up or slowed down. */
  step?: number;
  /** Seconds to fall silent when the note is over (rings: when it is damped; none = let ring). */
  release?: number;
  attack?: number;
  /** A soft blow is duller: cutoff in Hz at level 0 and at level 1. */
  soft?: readonly [number, number];
  /** Percussion: different takes, so that no two blows are the same. */
  takes?: number;
}

export interface Seat {
  gain: number;
  pan: number;
  /** Share sent to the room. */
  wet: number;
}

const ring = (make: (sr: number, f: number, rnd: d.Rand) => Float32Array, more: Partial<Player> = {}): Player => ({ kind: 'ring', step: 2, make: (sr, f, _s, r) => make(sr, f, r), ...more });
const held = (make: (sr: number, f: number, sec: number, rnd: d.Rand) => Float32Array, more: Partial<Player> = {}): Player => ({ kind: 'held', step: 2, rate: 0.5, attack: 0.02, release: 0.14, make, ...more });
const hit = (make: (sr: number, rnd: d.Rand) => Float32Array, more: Partial<Player> = {}): Player => ({ kind: 'hit', takes: 3, make: (sr, _f, _s, r) => make(sr, r), ...more });

export const PLAYERS: Readonly<Record<string, Player>> = {
  // Theatre
  mbox: ring(d.musicBox),
  toy: ring(d.toyPiano, { soft: [1600, 7000] }),
  pizz: ring(d.pizz, { soft: [700, 4200], rate: 0.5 }),
  bass: ring(d.contrabass, { soft: [380, 2400], rate: 0.5, release: 0.09 }),
  bell: ring((sr, f, r) => d.bell(sr, f, r, 1.6)),
  reed: held(d.reedOrgan, { attack: 0.03, release: 0.16 }),
  saw: held(d.singingSaw, { attack: 0.08, release: 0.3 }),
  block: hit((sr, r) => d.wood(sr, 860, r, 0.06, 0.35)),
  peg: hit((sr, r) => d.wood(sr, 205, r, 0.11, 0.3)),
  spoon: hit((sr, r) => d.wood(sr, 1380, r, 0.035, 0.5)),
  cloth: hit((sr, r) => d.drum(sr, 62, r, 0.42, 0.5, 0.35), { rate: 0.5 }),
  tin: hit((sr, r) => d.tin(sr, 610, r, 0.24)),
  cog: hit((sr, r) => d.ratchet(sr, r, 0.95, 7, 11, 1250)),
  creak: hit((sr, r) => d.creak(sr, r, 0.9, 38, 62, 430)),
  // Posters
  slap: ring(d.slapBass, { soft: [900, 3600] }),
  clav: ring(d.clav, { soft: [900, 4200], release: 0.03 }),
  brass: held((sr, f, sec, r) => d.mutedBrass(sr, f, sec, r, 0.25, true), { rate: 1, attack: 0.004, release: 0.06, soft: [900, 5200] }),
  horn: held((sr, f, sec, r) => d.mutedBrass(sr, f, sec, r, 0.85), { attack: 0.012, release: 0.09, soft: [1200, 5200] }),
  comb: held(d.combPaper, { attack: 0.02, release: 0.08 }),
  press: hit((sr, r) => d.press(sr, r, 57)),
  clap: hit(d.clap),
  staple: hit((sr, r) => { const x = d.wood(sr, 1180, r, 0.03, 0.9); return d.finish(x, sr); }),
  roller: hit((sr, r) => d.whoosh(sr, r, 0.13, 2500, 3600, 1.1, 0.25, 0.5)),
  guil: hit((sr, r) => { const x = d.whoosh(sr, r, 0.26, 1500, 3400, 1.6, 0.62, 0.15); const t = d.thud(sr, r, 120, 0.1, 0.5, 900); const at = Math.floor(sr * 0.16); for (let i = 0; i < t.length && at + i < x.length; i++) x[at + i] = x[at + i] * 0.6 + t[i] * 0.8; return d.finish(x, sr); }),
  stamp: hit((sr, r) => d.thud(sr, r, 128, 0.17, 0.6, 1300)),
  clank: hit((sr, r) => d.tin(sr, 415, r, 0.3)),
  ream: hit((sr, r) => d.thud(sr, r, 84, 0.22, 1, 900)),
  snap: hit((sr, r) => d.wood(sr, 1720, r, 0.03, 0.8)),
  riffle: hit((sr, r) => d.paper(sr, r, { sec: 0.16, d0: 160, d1: 420, f0: 1700, f1: 2600, hiss: 0.25, top: 0.6 })),
  // Notebook
  piano: ring((sr, f, r) => d.feltPiano(sr, f, r, 0.3), { step: 1, rate: 0.5, soft: [520, 4200], release: 0.9 }),
  hammer: ring((sr, f, r) => d.feltPiano(sr, f, r, 1), { step: 2, soft: [900, 5200], release: 0.16 }),
  cello: held(d.bowed, { attack: 0.09, release: 0.34, step: 1 }),
  nib: hit((sr, r) => d.nib(sr, r, 0.17 + r() * 0.08), { takes: 5 }),
  page: hit((sr, r) => d.paper(sr, r, { sec: 0.75, d0: 90, d1: 260, f0: 900, f1: 1900, hiss: 0.5, top: 0.55, flap: 0.25 })),
  clock: hit((sr, r) => d.wood(sr, 1040, r, 0.03, 0.4)),
  drop: hit((sr, r) => d.drop(sr, 640 + r() * 160, r)),
  breath: hit((sr, r) => d.breath(sr, 1.7, r, 520, 760, 0.45), { rate: 0.5 }),
  skin: hit((sr, r) => d.drum(sr, 48, r, 0.5, 0.35, 0.18), { rate: 0.5 }),
};

/** Who sits where, in each look. Levels were set by measuring the rendered music (docs/styles/son.md). */
export const SEATS: Readonly<Record<DrawnStyle, Readonly<Record<string, Seat>>>> = {
  theatre: {
    mbox: { gain: 0.38, pan: 0.18, wet: 0.3 },
    toy: { gain: 0.38, pan: -0.3, wet: 0.24 },
    pizz: { gain: 0.4, pan: -0.16, wet: 0.24 },
    bass: { gain: 0.56, pan: 0.08, wet: 0.1 },
    bell: { gain: 0.26, pan: 0.36, wet: 0.45 },
    reed: { gain: 0.24, pan: 0.26, wet: 0.24 },
    saw: { gain: 0.22, pan: -0.08, wet: 0.42 },
    block: { gain: 0.24, pan: 0.4, wet: 0.2 },
    peg: { gain: 0.34, pan: -0.38, wet: 0.26 },
    spoon: { gain: 0.2, pan: 0.5, wet: 0.2 },
    cloth: { gain: 0.46, pan: 0, wet: 0.16 },
    tin: { gain: 0.2, pan: 0.34, wet: 0.2 },
    cog: { gain: 0.24, pan: -0.5, wet: 0.2 },
    creak: { gain: 0.2, pan: 0.5, wet: 0.4 },
  },
  affiche: {
    bass: { gain: 0.52, pan: 0, wet: 0.04 },
    slap: { gain: 0.52, pan: 0, wet: 0.04 },
    clav: { gain: 0.34, pan: -0.36, wet: 0.1 },
    brass: { gain: 0.36, pan: 0.22, wet: 0.16 },
    horn: { gain: 0.4, pan: -0.08, wet: 0.2 },
    comb: { gain: 0.32, pan: 0.12, wet: 0.14 },
    press: { gain: 0.46, pan: 0, wet: 0.08 },
    clap: { gain: 0.34, pan: 0.06, wet: 0.16 },
    staple: { gain: 0.3, pan: -0.26, wet: 0.12 },
    roller: { gain: 0.2, pan: 0.36, wet: 0.08 },
    guil: { gain: 0.32, pan: -0.44, wet: 0.14 },
    stamp: { gain: 0.36, pan: 0.28, wet: 0.12 },
    clank: { gain: 0.2, pan: 0.46, wet: 0.2 },
    ream: { gain: 0.42, pan: -0.2, wet: 0.16 },
    snap: { gain: 0.24, pan: 0.2, wet: 0.2 },
    riffle: { gain: 0.2, pan: 0.36, wet: 0.1 },
  },
  encre: {
    piano: { gain: 0.62, pan: -0.06, wet: 0.24 },
    hammer: { gain: 0.52, pan: -0.06, wet: 0.16 },
    cello: { gain: 0.34, pan: 0.16, wet: 0.3 },
    nib: { gain: 0.32, pan: 0.34, wet: 0.08 },
    page: { gain: 0.34, pan: -0.34, wet: 0.14 },
    clock: { gain: 0.26, pan: -0.55, wet: 0.3 },
    drop: { gain: 0.36, pan: 0.5, wet: 0.5 },
    breath: { gain: 0.42, pan: 0.04, wet: 0.2 },
    skin: { gain: 0.6, pan: 0, wet: 0.12 },
  },
};
