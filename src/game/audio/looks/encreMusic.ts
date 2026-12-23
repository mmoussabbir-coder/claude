// The notebook's music: a felt piano in a small room, one bowed string, somebody breathing, a pen that scratches in
// time. Mostly paper: silences are written. Grief for the ones struck out, and in the last chapter a window opens.

import type { Part, Piece } from './score';
import { vary, type LookMusic } from './vary';

// ── Chapter 9, Labo Cryo: the ones under the ice (F sharp minor) ──────────────────────────────────

const ICE: Piece = {
  title: 'Sous la glace', tonic: 66, mode: 'minor', bpm: 54, meter: 4, rubato: 0.8,
  sections: {
    first: {
      chords: 'i | v | bIII | bIII | bVII | i | i | i', dyn: [0.75, 0.85],
      parts: [{ i: 'piano', m: '5,:2 1 | 2:4 | 3:4 | .:4 | 7,:4 | 1:4 | .:4 | .:4', up: 0, v: 0.7 }, { i: 'piano', p: 'R - - - | R - - - | R - - - | . . F - | R - - - | R - - - | . . . . | . . . .', lo: 35, v: 0.5 }, { i: 'breath', d: '....|....|....|3...|....|....|....|4...', v: 0.4 }, { i: 'cello', m: '.:4 | .:4 | .:2 5,:2 | ~:4 | .:4 | .:2 1:2 | ~:4 | ~:3 .:1', up: -12, v: 0.3, swell: true }],
    },
    second: {
      chords: 'i | bVI | bIII | v | iv | v | bVI:2,bVII:2 | i', dyn: [0.8, 1],
      parts: [{ i: 'cello', m: '1:4 | 7,:2 6, | 5,:4 | ~:3 4,:1 | 4,:3 3,:1 | 2,:4 | 1:2 7, | 1:4', up: 0, v: 0.6, swell: true }, { i: 'piano', p: 'R - - - ', lo: 35, v: 0.5 }, { i: 'piano', p: '. a c - | . b a -', lo: 61, v: 0.4 }],
    },
    third: {
      chords: 'bIII | bVII | i | v | bVI | bIII | iv | V7s4:2,V7:2', dyn: [0.85, 1],
      parts: [{ i: 'piano', m: '5:2 3:1 5 | 4:3 2:1 | 3:2 1 | 2:4 | 1:1 3 5 6 | 5:4 | 4:2 3:1 1 | 1:2 #7,', up: 0, v: 0.66 }, { i: 'piano', p: 'R - F - r - . .', div: 2, lo: 35, v: 0.42 }, { i: 'cello', p: 'T - - -', lo: 49, v: 0.4, swell: true, need: 0.35 }],
      rit: 0.8,
    },
    held: { chords: 'i | i | i', parts: [{ i: 'clock', d: '3.2.|3.2.|3.2.', v: 0.36 }, { i: 'breath', d: '....|4...|....', v: 0.4 }, { i: 'drop', d: '....|....|..4.', v: 0.42 }] },
    page: { chords: 'i | i', parts: [{ i: 'page', d: '..5.|....', v: 0.36 }] },
  },
  form: ['first', 'second', 'held', 'third', 'page', 'first', 'third', 'second', 'held'],
  form2: ['third', 'held', 'second', 'first', 'page', 'third', 'second'],
};

// ── Chapter 10, La Cathédrale: a chorale (D dorian) ───────────────────────────────────────────────

const GLASS: Piece = {
  title: 'Choral pour une rosace', tonic: 62, mode: 'dorian', bpm: 58, meter: 4, rubato: 0.45,
  sections: {
    bells: {
      chords: 'i | bVII | IV | i | bIII | bVII | IV | v', dyn: [0.8, 0.9],
      parts: [{ i: 'piano', p: 'X - - - | X - - - | X - - - | X - - .', lo: 62, v: 0.4, roll: 0.05 }, { i: 'piano', p: 'R - - -', lo: 31, v: 0.62 }, { i: 'piano', m: '1\':4 | 2\':4 | 1\':3 6:1 | 5:4 | 5:2 7 | 4:4 | 6:2 1\' | 7:4', up: 12, v: 0.42 }],
    },
    line: {
      chords: 'i | bVII | IV | i | bIII | bVII | v | i', dyn: [0.8, 1],
      parts: [{ i: 'cello', m: '5,:1 1:1 2 3 | 7,:4 | 1:3 6,:1 | 5,:4 | 3:2 5 | 4:3 2:1 | 2:2 7, | 1:4', up: 0, v: 0.62, swell: true }, { i: 'piano', p: 'X - - - ', lo: 57, v: 0.36, roll: 0.06 }, { i: 'piano', p: 'R - - -', lo: 31, v: 0.52 }],
    },
    both: {
      chords: 'bVI^ | bVII | i | i | bVI^ | bVII | IV | IV', dyn: [0.85, 1.05],
      parts: [{ i: 'cello', m: '3:2 5 | 4:3 2:1 | 1:4 | 5:2 4:1 3 | 3:2 1 | 2:3 4:1 | 6:4 | ~:4', up: 0, v: 0.6, swell: true }, { i: 'piano', p: 'a c d b d c d b', div: 2, lo: 62, v: 0.42 }, { i: 'piano', p: 'R - - - F - - -', div: 2, lo: 31, v: 0.52 }],
      rit: 0.75,
    },
    dust: { chords: 'IV | i', parts: [{ i: 'piano', m: '6:4 | 5:4', up: 12, v: 0.34 }, { i: 'breath', d: '....|3...', v: 0.38 }] },
  },
  form: ['bells', 'line', 'dust', 'both', 'bells', 'both', 'line', 'dust'],
  form2: ['line', 'both', 'dust', 'bells', 'line', 'both'],
};

// ── Chapter 11, L'Observatoire: orbits (A minor, five against three) ──────────────────────────────

const ORBIT_A = 'i | i | bVI | bVI | bIII | bIII | v | v';
const orbit: Part = { i: 'piano', p: 'a d b c b | a d c b c', lo: 57, v: 0.42 };
const ORRERY: Piece = {
  title: 'Le planétaire', tonic: 69, mode: 'minor', bpm: 112, meter: 5, rubato: 0.3,
  sections: {
    turn: { chords: 'i | i | i | i', parts: [orbit, { i: 'nib', d: '4..3.', v: 0.3, need: 0.35 }], dyn: [0.6, 0.85] },
    A: { chords: ORBIT_A, parts: [orbit, { i: 'piano', p: 'R - - - -', lo: 33, v: 0.52 }, { i: 'piano', m: '5,:2 1:3 | 2:2 3:3 | 7,:2 1:3 | .:5 | 5:2 3:3 | 2:2 3:3 | 4:2 2:3 | .:5', up: 0, v: 0.6 }, { i: 'nib', d: '4..3.|4..32', v: 0.3, need: 0.35 }] },
    canon: {
      chords: 'i | i | bVI | bVI | bIII | bIII | v | v', dyn: [0.85, 1],
      parts: [orbit, { i: 'piano', p: 'R - - F -', lo: 33, v: 0.5 }, { i: 'cello', m: '5,:2 1:3 | 2:2 3:3 | 7,:2 1:3 | ~:5 | 5:2 3:3 | 2:2 3:3 | 4:2 2:3 | ~:5', up: -12, v: 0.6, swell: true }, { i: 'piano', m: '.:5 | .:2 5:3 | 3:2 5:3 | 6:5 | .:5 | .:2 7:3 | 5:2 7:3 | 2\':5', up: 0, v: 0.42 }],
    },
    B: {
      chords: 'iv | iv | bVII | bVII | bIII | bVI^ | ii0 | V7', dyn: [0.85, 1.05],
      parts: [{ i: 'cello', m: '6,:3 1:2 | 4:5 | 2:3 4:2 | 7,:5 | 5,:2 7,:3 | 1:3 3:2 | 4:3 2:2 | #7,:5', up: 0, v: 0.6, swell: true }, { i: 'piano', p: 'a c b d c', lo: 60, v: 0.42 }, { i: 'piano', p: 'R - - - F', lo: 33, v: 0.52 }],
      rit: 0.75,
    },
    still: { chords: 'bVI^ | i', parts: [{ i: 'piano', p: 'x - - - -', lo: 57, v: 0.4, roll: 0.12 }, { i: 'piano', m: '5:5 | 3:5', up: 12, v: 0.36 }] },
  },
  form: ['turn', 'A', 'canon', 'still', 'B', 'turn', 'canon', 'B', 'still', 'A'],
  form2: ['A', 'B', 'canon', 'still', 'turn', 'canon', 'B'],
};

// ── Chapter 12, Les Amarres: letting go (starts on E minor, opens in G) ───────────────────────────

const VERSE_H = 'vi | IV | I | V | vi | IV | ii7 | V7s4:2,V7:2';
const VERSE = '3:3 2:1 | 1:3 .:1 | 3:1 5:2 3:1 | 2:3 .:1 | 3:3 5:1 | 6:2 4 | 4:1 3 2:2 | 1:2 7,';
const OPEN_H = 'I | vi | V:2,vi:2 | IV | I | IV | ii7:2,V7:2 | I';
const OPEN = '5,:1 1 2:2 | 3:3 .:1 | 7,:2 1 | 4:2 3:1 1 | 5:2 3 | 6:3 5:1 | 4:2 2 | 1:4';
const rope: Part = { i: 'piano', p: 'R F r F b F r F', div: 2, lo: 43, v: 0.42 };
const ROPES: Piece = {
  title: 'Celle qui tient la corde', tonic: 67, mode: 'major', bpm: 70, meter: 4, rubato: 0.45,
  sections: {
    alone: { chords: VERSE_H, dyn: [0.7, 0.85], parts: [{ i: 'piano', m: VERSE, up: 0, v: 0.62 }, { i: 'piano', p: 'R - - - F - - -', div: 2, lo: 38, v: 0.44 }] },
    verse: { chords: VERSE_H, dyn: [0.8, 0.95], parts: [{ i: 'piano', m: VERSE, up: 0, v: 0.62 }, rope, { i: 'cello', p: 'T - - -', lo: 50, v: 0.36, swell: true }, { i: 'nib', d: '..3...3.', div: 2, v: 0.26, need: 0.4 }] },
    open: { chords: OPEN_H, dyn: [0.9, 1.05], parts: [{ i: 'cello', m: OPEN, up: 0, v: 0.66, swell: true }, rope, { i: 'piano', p: '. . c d . . d c', div: 2, lo: 67, v: 0.36 }] },
    open2: { chords: OPEN_H, dyn: [0.95, 1.1], parts: [{ i: 'cello', m: OPEN, up: 0, v: 0.62, swell: true }, { i: 'piano', m: OPEN, up: 12, v: 0.56 }, { i: 'piano', p: 'R F r F b F r F', div: 2, lo: 38, v: 0.46 }, { i: 'piano', p: '. a b c d c b a', div: 2, lo: 62, v: 0.36 }], rit: 0.8 },
    far: { chords: 'IV | iv | I | I', dyn: [0.8, 0.7], parts: [{ i: 'cello', m: '6:4 | b6:4 | 5:4 | ~:4', up: 0, v: 0.46, swell: true }, { i: 'piano', p: 'x - - - ', lo: 60, v: 0.38, roll: 0.09 }, { i: 'breath', d: '....|....|....|3...', v: 0.34 }] },
  },
  form: ['alone', 'verse', 'open', 'far', 'alone', 'open', 'open2', 'far'],
  form2: ['verse', 'open', 'alone', 'open2', 'far', 'verse', 'open2'],
};

// ── Title, ending, boss, quiet rooms ──────────────────────────────────────────────────────────────

const TITLE: Piece = {
  title: 'Première page', tonic: 64, mode: 'minor', bpm: 60, meter: 4, rubato: 0.7,
  sections: {
    write: { chords: 'i | i | bVI | bVI | iv | V7 | i | i', dyn: [0.75, 0.9], parts: [{ i: 'piano', m: '5,:1 1 2 3 | ~:4 | 7,:1 1:3 | .:4 | 4:2 6 | 5:3 4:1 | 3:4 | .:4', up: 0, v: 0.66 }, { i: 'piano', p: 'R - - - | . . F - ', lo: 33, v: 0.46 }, { i: 'nib', d: '........|...3.42.|........|..3.3.4.|........|........|........|...3.42.', div: 2, v: 0.3 }] },
    answer: { chords: 'bIII | bVII | iv | i | bVI | bIII | ii0 | V7', dyn: [0.85, 1], parts: [{ i: 'cello', m: '5,:4 | 7,:3 2:1 | 1:4 | 5,:4 | 6,:2 1 | 3:3 2:1 | 4:2 2 | #7,:4', up: 0, v: 0.56, swell: true }, { i: 'piano', p: 'R - F - b - F -', div: 2, lo: 40, v: 0.42 }, { i: 'piano', p: '. . . c . d . .', div: 2, lo: 67, v: 0.34 }], rit: 0.8 },
    page: { chords: 'i | i', parts: [{ i: 'page', d: '5...|....', v: 0.36 }, { i: 'breath', d: '....|3...', v: 0.36 }] },
  },
  form: ['write', 'answer', 'page', 'write', 'answer'],
};

const ENDING: Piece = {
  title: 'La dernière corde', tonic: 67, mode: 'major', bpm: 66, meter: 4, rubato: 0.5,
  sections: {
    ...ROPES.sections,
    home: { chords: 'I | V/7 | vi | IV | I/5 | IV | V7s4:2,V7:2 | I', dyn: [0.85, 1.05], parts: [{ i: 'piano', m: '5,:1 1 2 3 | 7,:4 | 1:3 .:1 | 1:1 4 6 1\' | 5:2 3 | 6:3 1\':1 | 5:2 4 | 3:4', up: 12, v: 0.56 }, { i: 'cello', m: '3:4 | 2:4 | 3:3 1:1 | 6,:4 | 5,:4 | 1:4 | 1:2 7, | 1:4', up: 0, v: 0.54, swell: true }, { i: 'piano', p: 'R F r F b F r F', div: 2, lo: 38, v: 0.44 }] },
    amen: { chords: 'IV | I | IV | I', dyn: [0.85, 0.6], rit: 0.6, parts: [{ i: 'piano', p: 'x - - -', lo: 62, v: 0.42, roll: 0.1 }, { i: 'piano', p: 'R - - -', lo: 31, v: 0.46 }, { i: 'cello', m: '6,:4 | 5,:4 | 1:4 | ~:4', up: 0, v: 0.42, swell: true }] },
  },
  form: ['alone', 'home', 'open', 'home', 'open2', 'amen'],
};

const BOSS: Piece = {
  title: 'Encre rouge', tonic: 62, mode: 'phrygian', bpm: 126, meter: 4, rubato: 0.05,
  sections: {
    A: {
      chords: 'i | i | bII | bII | i | i | iv | V7',
      parts: [{ i: 'hammer', p: "R' . R r . R R . | R' . R r . R . U", div: 2, lo: 31, v: 0.72 }, { i: 'cello', m: '5,:1 1 2 3 | 7,:1 1:3 | 2:1 4 6:2 | 4:4 | 5:1 4 3 2 | 1:4 | 6:2 4 | 5:1 4 2 #7,', up: 0, v: 0.66 }, { i: 'nib', d: '8.5.8.55', div: 2, v: 0.46 }, { i: 'skin', d: '9..6..5.', div: 2, v: 0.62 }],
    },
    B: {
      chords: 'bVI | bVI | bII | bII | bVI | bVII | V7 | V7', dyn: [0.8, 1.05],
      parts: [{ i: 'hammer', p: "a b c d a b c d", div: 2, lo: 57, v: 0.5 }, { i: 'hammer', p: "R' . . R' . . R' .", div: 2, lo: 31, v: 0.74 }, { i: 'cello', p: 'T - - -', lo: 55, v: 0.52, swell: true }, { i: 'nib', d: '55855585', div: 2, v: 0.42 }, { i: 'skin', d: '9..9..9.', div: 2, v: 0.62 }],
    },
    gasp: { chords: 'i | V7', parts: [{ i: 'hammer', p: "X' - - - | . . X' -", lo: 45, v: 0.6 }, { i: 'breath', d: '....|6...', v: 0.5 }, { i: 'skin', d: '9.......|....9...', div: 2, v: 0.66 }] },
  },
  form: ['A', 'B', 'gasp', 'A', 'B', 'A'],
  form2: ['B', 'A', 'gasp', 'B', 'A'],
};

const REST: Piece = {
  title: 'La cuisine derrière le mur', tonic: 65, mode: 'major', bpm: 56, meter: 4, rubato: 0.8,
  sections: {
    A: { chords: 'I | iii | IV | I | vi | ii | V7s4:2,V7:2 | I', dyn: [0.8, 0.8], parts: [{ i: 'piano', m: '5,:1 1 2 3 | 7,:4 | 1:4 | .:4 | 1:1 3:3 | 2:4 | 1:2 7, | 1:4', up: 0, v: 0.6 }, { i: 'piano', p: 'R - - - F - - -', div: 2, lo: 36, v: 0.4 }] },
    quiet: { chords: 'IV | I | I', parts: [{ i: 'piano', p: 'x - - - | x - - - | . . . .', lo: 60, v: 0.34, roll: 0.14 }, { i: 'clock', d: '3.2.', v: 0.34 }] },
  },
  form: ['A', 'quiet', 'A', 'quiet'],
};

const HEART: Piece = {
  title: 'La main qui corrige', tonic: 61, mode: 'minor', bpm: 50, meter: 4, rubato: 0.6,
  sections: {
    A: { chords: 'i | bVI | iv | V7 | i | bII^ | V7 | i', dyn: [0.8, 1], parts: [{ i: 'cello', m: '5,:1 1 2 3 | 7,:.5 1:3.5 | 4:3 6,:1 | #7,:4 | 5,:4 | 6,:2 4, | 5,:3 4,:1 | 3,:4', up: 0, v: 0.6, swell: true }, { i: 'piano', p: 'R - . . | . . R -', lo: 31, v: 0.56 }, { i: 'nib', d: '......5.|........', div: 2, v: 0.34 }] },
    B: { chords: 'bVI | bIII | iv | V7', parts: [{ i: 'piano', m: '1:2 3 | 5:4 | 4:2 1 | #7,:4', up: 12, v: 0.42 }, { i: 'cello', p: 'R - - -', lo: 42, v: 0.44, swell: true }] },
  },
  form: ['A', 'B', 'A'],
};

/** The last crossing: the theme of the whole game, at last in major and at a run. */
const CROSSING: Piece = {
  title: 'Tenez la corde', tonic: 67, mode: 'major', bpm: 138, meter: 4, rubato: 0.08,
  sections: {
    run: { chords: 'vi | vi | IV | V', dyn: [0.75, 1], parts: [{ i: 'hammer', p: "R' . R r . R R . | R' . R r . R . U", div: 2, lo: 31, v: 0.62 }, { i: 'hammer', p: 'a b c b d c b c', div: 2, lo: 62, v: 0.36 }, { i: 'nib', d: '7.4.7.44', div: 2, v: 0.38 }, { i: 'skin', d: '8..5..4.', div: 2, v: 0.5 }] },
    hope: {
      chords: 'I | V/7 | vi | IV | I/5 | IV | V7s4:2,V7:2 | I', dyn: [0.95, 1.1],
      parts: [{ i: 'cello', m: "5,:1 1 2 3 | 7,:1 1:3 | 1:1 2 3 5 | 6:3 5:.5 4 | 5:2 3 | 6:2 1':1 6 | 5:2 4 | 3:3 .:1", up: 0, v: 0.7 }, { i: 'piano', m: "5,:1 1 2 3 | 7,:1 1:3 | 1:1 2 3 5 | 6:3 5:.5 4 | 5:2 3 | 6:2 1':1 6 | 5:2 4 | 3:3 .:1", up: 12, v: 0.46 }, { i: 'hammer', p: "R' . F r . F r F", div: 2, lo: 36, v: 0.62 }, { i: 'hammer', p: '. a b c d c b a', div: 2, lo: 62, v: 0.34 }, { i: 'skin', d: '9..6..6.', div: 2, v: 0.56 }, { i: 'nib', d: '6.4.6.44', div: 2, v: 0.32 }],
    },
    doubt: {
      chords: 'ii7 | ii7 | iv | iv | I/5 | I/5 | V7 | V7', dyn: [0.8, 1.1],
      parts: [{ i: 'cello', m: "4:2 6 | 1':3 6:1 | b6:4 | 4:2 b6 | 5:4 | 3:2 5 | 2:2 4 | 7:4", up: 0, v: 0.64, swell: true }, { i: 'hammer', p: 'a b c d a b c d', div: 2, lo: 57, v: 0.42 }, { i: 'hammer', p: "R' . . R . . R .", div: 2, lo: 31, v: 0.64 }, { i: 'skin', d: '8..8..8.|8.8.8.88', div: 2, v: 0.54 }],
    },
  },
  form: ['run', 'hope', 'doubt', 'hope', 'run', 'doubt', 'hope'],
};

export const ENCRE_MUSIC: LookMusic = {
  title: TITLE,
  ending: ENDING,
  boss: BOSS,
  rest: REST,
  heart: HEART,
  finale: CROSSING,
  0: vary(ICE, { title: 'Deux falaises', tonic: 62, bpm: 60, form: ['first', 'third', 'page', 'second', 'held', 'third', 'first'] }),
  1: vary(ORRERY, { title: 'Le pendule', tonic: 64, bpm: 126, form: ['turn', 'canon', 'A', 'still', 'B', 'A', 'canon'], add: [{ i: 'clock', d: '4..3.', v: 0.34 }], addTo: ['turn', 'A', 'canon'] }),
  2: ICE,
  3: vary(BOSS, { title: 'La grande roue', tonic: 60, bpm: 92, form: ['A', 'gasp', 'B', 'A', 'gasp', 'A', 'B'], rubato: 0.2 }),
  4: vary(ROPES, { title: 'La planète aux anneaux', tonic: 65, bpm: 58, form: ['far', 'alone', 'open', 'far', 'verse', 'open'], rubato: 0.7 }),
  5: vary(GLASS, { title: 'La poche de fonte', tonic: 57, bpm: 66, form: ['line', 'both', 'bells', 'dust', 'both', 'line'], add: [{ i: 'skin', d: '5...|..3.', v: 0.42 }] }),
  6: vary(ORRERY, { title: 'Colonnes d’isolateurs', tonic: 67, bpm: 138, form: ['turn', 'A', 'B', 'turn', 'canon', 'still', 'B', 'canon'] }),
  7: vary(ROPES, { title: 'Les tiroirs', tonic: 60, bpm: 62, form: ['alone', 'verse', 'far', 'alone', 'open', 'verse', 'far'] }),
  8: GLASS,
  9: vary(GLASS, { title: 'Plus vieux que la station', tonic: 59, bpm: 50, form: ['bells', 'both', 'dust', 'line', 'dust', 'both', 'bells'], rubato: 0.7 }),
  10: ROPES,
  11: ORRERY,
};
