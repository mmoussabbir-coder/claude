// The posters' music: the print shop is the rhythm section. The press falls on the beat, the paper cutter and the
// staples answer, the ink roller keeps the time; on top an upright bass, a muted brass section, a clavinet and a
// comb with a sheet of paper. Few big shapes, a lot of bare paper between them, everything leaning on the off-beat.

import type { Part, Piece } from './score';
import { vary, type LookMusic } from './vary';

// ── Chapter 5, La Fonderie: heavy and slow (E dorian) ─────────────────────────────────────────────

const RIFF_LOW = '1:.75 1:.25 .:.5 7,:.25 1:.25 .:.5 3:.5 4:.5 3:.25 .:.25 | 1:.75 1:.25 .:.5 5,:.25 7,:.25 .:1 5,:.5 6,:.25 7,:.25';
const CALL = '.:.5 5,:.5 1 2 3:1.5 .:.5 | 7,:1 .:.25 1:.75 .:2 | .:.5 5:.5 4 3 4:1 3:.5 1 | 7,:.5 1:1.5 .:2';
const CALL2 = '.:.5 5,:.5 1 2 3:1.5 .:.5 | 7,:1 .:.25 1:.75 .:2 | .:.5 5:.5 7 5 6:1.5 .:.5 | 5:.5 4 3 1 .:2';
const heavy: Part[] = [
  { i: 'press', d: '9.....6.8.......|9.....6.8..5....', div: 4, v: 0.86 },
  { i: 'clap', d: '....8.......8...', div: 4, v: 0.62 },
  { i: 'roller', d: '5.3.5.3.5.3.5.33', div: 4, v: 0.42, need: 0.35 },
];
const comp: Part = { i: 'clav', p: ". . a . x . . a . . x . . a . b", div: 4, lo: 59, v: 0.5, need: 0.4, hold: 0.8 };
const FOUNDRY: Piece = {
  title: 'La presse à bras', tonic: 64, mode: 'dorian', bpm: 87, meter: 4, swing: 0.17, pair: 0.5,
  sections: {
    alone: { chords: 'i7 | i7 | i7 | i7', dyn: [0.7, 0.95], parts: [{ i: 'press', d: '9.....6.8.......', div: 4, v: 0.86 }, { i: 'clank', d: '......4.......5.', div: 4, v: 0.4 }, { i: 'roller', d: '................|................|5.3.5.3.5.3.5.33|5.3.5.3.5.3.5.33', div: 4, v: 0.45 }] },
    bass: { chords: 'i7 | i7 | i7 | i7', parts: [{ i: 'bass', m: RIFF_LOW, up: -24, v: 0.85, hold: 0.9 }, ...heavy] },
    A: { chords: 'i7 | i7 | i7 | i7 | i7 | i7 | i7 | i7', parts: [{ i: 'horn', m: `${CALL} | ${CALL2}`, up: 0, v: 0.66, hold: 0.85 }, { i: 'bass', m: RIFF_LOW, up: -24, v: 0.85, hold: 0.9 }, comp, ...heavy, { i: 'clank', d: '................|..............6.', div: 4, v: 0.36 }] },
    A2: {
      chords: 'i7 | i7 | i7 | i7 | i7 | i7 | i7 | i7',
      parts: [{ i: 'brass', m: `${CALL} | ${CALL2}`, up: 0, v: 0.72, hold: 0.8 }, { i: 'comb', m: `${CALL} | ${CALL2}`, up: 12, v: 0.34, hold: 0.8, need: 0.4 }, { i: 'bass', m: RIFF_LOW, up: -24, v: 0.85, hold: 0.9 }, comp, ...heavy, { i: 'guil', d: '............6...|................', div: 4, v: 0.42 }, { i: 'clank', d: '..............5.', div: 4, v: 0.36 }],
    },
    B: {
      chords: 'IV9 | IV9 | i7 | i7 | IV9 | IV9 | bIII^:2,bVII:2 | V7#9',
      parts: [{ i: 'comb', m: "6:2 1':1.5 6:.5 | 5:3 .:1 | 3:1 4 5:2 | 7:1.5 5:.5 .:2 | 6:2 1':1.5 2':.5 | 3':1.5 1':.5 6:2 | 5:2 4 | 5:3 .:1", up: 0, v: 0.5, hold: 0.94 }, { i: 'bass', p: "R' . . R . . r . F . . r . R U .", div: 4, lo: 33, v: 0.82 }, { i: 'brass', p: "X' . . . . . x . . . . . . . X .", div: 4, lo: 57, v: 0.42, hold: 1.4 }, ...heavy],
    },
    cut: { chords: 'i7 | i7', parts: [{ i: 'press', d: '9...............|9..9..9.........', div: 4, v: 0.86 }, { i: 'clap', d: '....8.8.....8..8|............8888', div: 4, v: 0.6 }, { i: 'stamp', d: '................|......7.7.7.....', div: 4, v: 0.55 }] },
    half: {
      chords: 'bVI^ | bVI^ | v7 | v7 | bVI^ | bVII | i9 | i9',
      parts: [{ i: 'horn', m: '3:3 .:1 | 5:1 4:.5 3 1:2 | 2:3 .:1 | 4:1 3:.5 2 7,:2 | 3:2 5 | 4:3 2:1 | 1:4 | .:4', up: 0, v: 0.56 }, { i: 'bass', p: 'R - - . . . . . F - - . . . U .', div: 4, lo: 33, v: 0.76 }, { i: 'clav', p: '. . . . . . x . . . . . . . . .', div: 4, lo: 59, v: 0.42 }, { i: 'press', d: '9.......|9......5', div: 2, v: 0.8 }, { i: 'roller', d: '..5...5.', div: 2, v: 0.42 }, { i: 'staple', d: '....6...', div: 2, v: 0.42 }],
      dyn: [0.75, 0.95],
    },
  },
  form: ['alone', 'bass', 'A', 'B', 'A2', 'cut', 'half', 'bass', 'A2', 'B', 'A2', 'cut'],
  form2: ['bass', 'A2', 'half', 'B', 'A', 'cut', 'B', 'A2'],
};

// ── Chapter 6, L'Abîme: the night stock, printed in reverse (C phrygian, slow) ────────────────────

const deepBass = '1:1.5 .:.5 5,:.5 .:1 7,:.5 | 1:1 .:3 | 2:1.5 .:.5 2:.5 .:1 5,:.5 | 1:1 .:3';
const NIGHT: Piece = {
  title: 'Papier de nuit', tonic: 60, mode: 'phrygian', bpm: 68, meter: 4, swing: 0.2, pair: 0.5,
  sections: {
    dark: { chords: 'i9 | i9 | bII^ | i9', dyn: [0.7, 0.9], parts: [{ i: 'bass', m: deepBass, up: -24, v: 0.88 }, { i: 'press', d: '8.......', div: 2, v: 0.7 }, { i: 'roller', d: '....5...|........', div: 2, v: 0.5 }] },
    A: {
      chords: 'i7 | i7 | bII^ | bII^ | i7 | i7 | bVI^ | V7',
      parts: [{ i: 'horn', m: '5,:1 1:.5 2 3:2 | .:1 7,:1 1:2 | .:2 4:1 6 | 4:3 .:1 | .:1 5 7 5 | 4:1 3:3 | 1:2 3:1 5 | 4:1 #7,:3', up: 0, v: 0.52 }, { i: 'bass', p: 'R - - . F - . U', div: 2, lo: 33, v: 0.84 }, { i: 'clav', p: '. . x . . . x .', div: 2, lo: 58, v: 0.38, hold: 0.5 }, { i: 'press', d: '8.....4.', div: 2, v: 0.74 }, { i: 'staple', d: '....6...', div: 2, v: 0.4 }, { i: 'roller', d: '..4...4.', div: 2, v: 0.42, need: 0.35 }],
    },
    B: {
      chords: 'iv7 | iv7 | i7 | i7 | bII^ | bII^ | V7s4 | V7',
      parts: [{ i: 'brass', p: 'X - - - - - - .', div: 2, lo: 55, v: 0.36, swell: true }, { i: 'comb', m: "1':2 6:1 4 | 3':1 1':3 | 5:2 7:1 5 | 3:4 | 4:2 6 | 1':3 6:1 | 5:4 | 4:1 #7:3", up: 0, v: 0.4 }, { i: 'bass', p: 'R - . R F - r .', div: 2, lo: 33, v: 0.84 }, { i: 'press', d: '8..5..4.', div: 2, v: 0.74 }, { i: 'clap', d: '....5...', div: 2, v: 0.4 }],
      dyn: [0.8, 1],
    },
    hole: { chords: 'bII^ | bII^ | i7 | i7', dyn: [0.8, 0.7], parts: [{ i: 'horn', m: '4:4 | 6:2 4 | 3:4 | .:4', up: 0, v: 0.42 }, { i: 'bass', p: 'R - - - - - - .', div: 2, lo: 33, v: 0.7 }, { i: 'ream', d: '........|......5.', div: 2, v: 0.5 }] },
  },
  form: ['dark', 'A', 'B', 'hole', 'dark', 'A', 'hole', 'B', 'A'],
  form2: ['hole', 'B', 'A', 'dark', 'B', 'A'],
};

// ── Chapter 7, La Centrale: current (G mixolydian, straight and quick) ────────────────────────────

const HOOK = '5,:.5 1 2 3:1 .:.5 7,:.5 1 | .:4 | 3:.5 5 6 5:1 .:.5 3:.5 1 | .:4 | 4:.5 6 1\':1 6:.5 4 .:1 | .:4 | 5:.5 4 b3 2 1:2 | .:4';
const line7 = "R' . r R . S . R . r . F . . S r";
const quick: Part[] = [
  { i: 'press', d: '9...7...9...7...', div: 4, v: 0.78 },
  { i: 'clap', d: '....8.......8..3', div: 4, v: 0.58 },
  { i: 'roller', d: '..5...5...5...55', div: 4, v: 0.42, need: 0.3 },
];
const wires: Part = { i: 'clav', p: 'a . c b . a . c . b a . c . b .', div: 4, lo: 62, v: 0.46, hold: 0.8 };
const POWER: Piece = {
  title: 'Haute tension', tonic: 67, mode: 'mixolydian', bpm: 112, meter: 4, swing: 0.06, pair: 0.5,
  sections: {
    hum: { chords: 'I7 | I7 | I7 | I7', dyn: [0.65, 0.95], parts: [wires, { i: 'press', d: '9...7...9...7...', div: 4, v: 0.78 }, { i: 'clank', d: '................|..........5.....', div: 4, v: 0.4 }] },
    A: { chords: 'I7 | I7 | I7 | I7 | IV7 | IV7 | I7 | I7', parts: [{ i: 'brass', m: HOOK, up: 0, v: 0.74, hold: 0.7 }, { i: 'bass', p: line7, div: 4, lo: 31, v: 0.82, hold: 0.8 }, wires, ...quick] },
    A2: { chords: 'I7 | I7 | I7 | I7 | IV7 | IV7 | I7 | I7', parts: [{ i: 'brass', m: HOOK, up: 0, v: 0.72, hold: 0.7 }, { i: 'comb', m: ".:4 | .:1 1':.5 7 5 3 .:1 | .:4 | .:1 5:.5 6 1':1 .:1 | .:4 | .:1 1':.5 6 4 b3 .:1 | .:4 | .:1 1':.5 7 5:1 .:1", up: 0, v: 0.42, need: 0.4 }, { i: 'bass', p: line7, div: 4, lo: 31, v: 0.82, hold: 0.8 }, wires, ...quick, { i: 'guil', d: '................|............6...', div: 4, v: 0.42 }] },
    B: {
      chords: 'bVII9 | IV9 | I7 | I7 | bVII9 | IV9 | V7s4 | V7',
      parts: [{ i: 'horn', m: "2:1.5 4:.5 1':2 | 1':1.5 6:.5 5:2 | 3:1 5 3 1 | 5:3 .:1 | 2:1.5 4:.5 1':2 | 1':1.5 2':.5 1':1 6 | 5:4 | 5:1 4 2 #7,", up: 0, v: 0.58 }, { i: 'brass', p: "X' . . X . . . . . . X . . . . .", div: 4, lo: 57, v: 0.42, hold: 1.2 }, { i: 'bass', p: "R' . . R . . r . R . . R . F U .", div: 4, lo: 31, v: 0.82 }, ...quick],
    },
    trip: { chords: 'I7 | I7', parts: [{ i: 'stamp', d: '8..8..8..8..8...|................', div: 4, v: 0.6 }, { i: 'clap', d: '................|8..8..8..8..8888', div: 4, v: 0.5 }, { i: 'press', d: '9...............|9...............', div: 4, v: 0.85 }] },
    low: { chords: 'I7 | I7 | bVII | bVII | IV7 | IV7 | I7 | I7', dyn: [0.7, 1], parts: [{ i: 'bass', p: line7, div: 4, lo: 31, v: 0.8, hold: 0.7 }, { i: 'roller', d: '5.5.5.5.', div: 2, v: 0.42 }, { i: 'staple', d: '..6...6.', div: 2, v: 0.38 }, { i: 'horn', m: '5,:4 | 1:2 2 | 4:4 | 2:4 | 1:4 | b3:3 4:1 | 3:4 | .:4', up: 0, v: 0.42 }] },
  },
  form: ['hum', 'A', 'A2', 'B', 'trip', 'low', 'A2', 'hum', 'B', 'A2', 'trip', 'A2'],
  form2: ['low', 'A2', 'B', 'A', 'trip', 'hum', 'A2', 'B', 'A2'],
};

// ── Chapter 8, Les Archives: five drawers (B flat minor, five in a bar) ───────────────────────────

const VAMP = 'i7:3,bVI^:2 | i7:3,v7:2 | i7:3,v7:2 | i7:3,v7:2 | i7:3,bVI^:2 | i7:3,v7:2 | i7:3,v7:2 | i7:3,v7:2';
const FIVE = "5,:1 1 2 3:1.5 .:.5 | 7,:2 1:1 .:2 | 3:1 4 5 7:1.5 .:.5 | 5:3 4:2 | 5,:1 1 2 3:1.5 .:.5 | 5:2 3:1 2:1.5 .:.5 | 1:1 3 1 7,:1.5 .:.5 | 1:3 .:2";
const fileDrums: Part[] = [{ i: 'riffle', d: '5.35.35.35', div: 2, v: 0.36, need: 0.3 }, { i: 'staple', d: '...5.', v: 0.4 }, { i: 'press', d: '7..5.', v: 0.56 }];
const ARCHIVES: Piece = {
  title: 'Cinq tiroirs', tonic: 58, mode: 'minor', bpm: 136, meter: 5, swing: 0.28, pair: 1,
  sections: {
    open: { chords: 'i7:3,v7:2 | i7:3,v7:2 | i7:3,v7:2 | i7:3,v7:2', parts: [{ i: 'bass', p: 'R . . R F', lo: 34, v: 0.76 }, { i: 'staple', d: '...6.', v: 0.42 }, { i: 'stamp', d: '.....|....5', v: 0.42 }], dyn: [0.75, 0.95] },
    A: { chords: VAMP, parts: [{ i: 'horn', m: FIVE, up: 12, v: 0.54, hold: 0.92 }, { i: 'bass', p: 'R . F R F | R . r R U', lo: 34, v: 0.78 }, { i: 'clav', p: 'X . . x . | . . x X .', lo: 58, v: 0.36, hold: 0.6 }, ...fileDrums] },
    A2: { chords: VAMP, parts: [{ i: 'brass', m: FIVE, up: 0, v: 0.5, hold: 0.85 }, { i: 'comb', m: FIVE, up: 12, v: 0.4, hold: 0.85 }, { i: 'bass', p: 'R T F R F | R T r R U', lo: 34, v: 0.78 }, { i: 'clav', p: 'X . . x . | . . x X .', lo: 58, v: 0.36, hold: 0.6 }, ...fileDrums, { i: 'stamp', d: '.....|.....|.....|...66', v: 0.46 }] },
    B: {
      chords: 'iv7 | bVII7 | bIII^ | bVI^ | ii0 | V7 | i7 | i7',
      parts: [{ i: 'comb', m: "6:2 4:1 1':2 | 6:3 4:2 | 5:2 3:1 7:2 | 5:3 3:2 | 4:2 2:1 1':2 | #7:3 5:2 | 1':3 5:2 | 3:3 .:2", up: 12, v: 0.42, hold: 0.95 }, { i: 'bass', p: 'R T F S U', lo: 34, v: 0.76 }, { i: 'brass', p: 'X - - . x', lo: 55, v: 0.34 }, ...fileDrums],
    },
    drawer: { chords: 'v7 | v7 | i7 | i7', parts: [{ i: 'stamp', d: '7....|.....|7....|..5.5', v: 0.52 }, { i: 'clav', p: '. . a b c | d . . . .', lo: 58, v: 0.4 }, { i: 'ream', d: '.....|....6|.....|.....', v: 0.5 }] },
  },
  form: ['open', 'A', 'B', 'A2', 'drawer', 'B', 'A', 'drawer', 'A2', 'B', 'A2'],
  form2: ['A', 'drawer', 'B', 'A2', 'open', 'A2', 'B'],
};

// ── Title, ending, boss, quiet rooms ──────────────────────────────────────────────────────────────

const TITLE: Piece = {
  title: 'Placards', tonic: 60, mode: 'dorian', bpm: 99, meter: 4, swing: 0.15, pair: 0.5,
  sections: {
    shout: {
      chords: 'i7 | i7 | IV7 | V7#9', dyn: [0.95, 1],
      parts: [{ i: 'brass', m: '5,:.5 1 2 3:1.5 7,:.5 1:.5 | .:4 | 6:.5 6 1\' 6:1.5 5:.5 4 | 5:1 .:3', up: 0, v: 0.78, hold: 0.8 }, { i: 'press', d: '9..............9|9.......9.......|9..............9|9...9...........', div: 4, v: 0.84 }, { i: 'clap', d: '................|....8..8....8...|................|........8.8.8888', div: 4, v: 0.56 }],
    },
    A: {
      chords: 'i7 | i7 | IV9 | IV9 | i7 | i7 | bIII^:2,bVII:2 | V7#9',
      parts: [{ i: 'horn', m: '.:.5 5,:.5 1 2 3:1.5 .:.5 | 7,:.5 1:1.5 .:2 | .:.5 6:.5 1\' 6 5:1.5 .:.5 | 4:.5 6:1.5 .:2 | .:.5 5:.5 7 5 4:1.5 .:.5 | 3:.5 1:1.5 .:2 | 5:1 3 4 2 | 5:3 .:1', up: 0, v: 0.56, hold: 0.85 }, { i: 'bass', p: "R' . . r . R . . F . R . . S U .", div: 4, lo: 33, v: 0.82 }, { i: 'clav', p: '. . x . . . a x . . x . . a b .', div: 4, lo: 58, v: 0.42, hold: 0.7 }, { i: 'press', d: '9.....5.9..5....', div: 4, v: 0.8 }, { i: 'clap', d: '....8.......8...', div: 4, v: 0.54 }, { i: 'roller', d: '5.3.5.3.5.3.5.33', div: 4, v: 0.4 }],
    },
    B: {
      chords: 'bVI^ | bVI^ | bVII | bVII | iv7 | iv7 | V7s4 | V7#9', dyn: [0.8, 1],
      parts: [{ i: 'comb', m: "3:2 5:1.5 3:.5 | 1:3 .:1 | 4:2 2:1.5 4:.5 | 7:3 .:1 | b6:2 1':1.5 b6:.5 | 4:3 .:1 | 5:2 4 | 5:3 .:1", up: 0, v: 0.48 }, { i: 'brass', p: "X' . . . . . x . . . . . . . x .", div: 4, lo: 56, v: 0.4, hold: 1.4 }, { i: 'bass', p: "R' . . R . . r . F . . R . . U .", div: 4, lo: 33, v: 0.8 }, { i: 'press', d: '9.....5.9.......', div: 4, v: 0.78 }, { i: 'staple', d: '....7.......7...', div: 4, v: 0.46 }, { i: 'roller', d: '..5...5...5...5.', div: 4, v: 0.4 }],
    },
    bare: { chords: 'i7 | i7 | i7 | i7', dyn: [0.8, 0.9], parts: [{ i: 'bass', p: "R' . . r . R . . F . R . . S . .", div: 4, lo: 33, v: 0.82 }, { i: 'snap', d: '....6.......6...', div: 4, v: 0.5 }, { i: 'roller', d: '..5...5...5...5.', div: 4, v: 0.38 }] },
  },
  form: ['shout', 'bare', 'A', 'B', 'A', 'shout', 'bare', 'B', 'A'],
};

const ENDING: Piece = {
  title: 'Dernier tirage', tonic: 60, mode: 'major', bpm: 186, meter: 12,
  sections: {
    A: {
      chords: 'I | IV | I | V7 | vi7 | IV | I/5:6,V7:6 | I',
      parts: [{ i: 'horn', m: "5,:3 1 2 3 | 6:9 .:3 | 5:6 3:3 1 | 2:9 .:3 | 5,:3 1 2 3 | 4:3 6:3 1':6" + ' | 5:3 3 4 2 | 1:9 .:3', up: 0, v: 0.56 }, { i: 'brass', p: 'x - - - - - - - - - - .', lo: 55, v: 0.32 }, { i: 'bass', p: "R' - . . . R F - . . . U", lo: 33, v: 0.8 }, { i: 'press', d: '9.....7.....', v: 0.72 }, { i: 'clap', d: '...7.....7..', v: 0.5 }, { i: 'roller', d: '5.45.45.45.4', v: 0.38 }],
    },
    B: {
      chords: 'IV | iv6 | I/3 | vi7 | ii7 | V7s4:6,V7:6 | I | I', dyn: [0.8, 1],
      parts: [{ i: 'comb', m: "6:6 1' | b6:6 1' | 5:9 3:3 | 6:6 5:3 3 | 4:6 6 | 5:6 4:3 2 | 5,:3 1 2 3 | 7,:3 1:9", up: 0, v: 0.46 }, { i: 'clav', p: 'a . b c . d a . b c . b', lo: 60, v: 0.34, hold: 0.8 }, { i: 'bass', p: "R' - . . . R F - . r . U", lo: 33, v: 0.8 }, { i: 'press', d: '9.....7.....', v: 0.72 }, { i: 'staple', d: '...6.....6..', v: 0.42 }],
    },
    out: { chords: 'I | IV | I | I', dyn: [0.9, 0.7], parts: [{ i: 'brass', p: 'X - - - - - - - - . . .', lo: 57, v: 0.42 }, { i: 'bass', p: 'R - - - - - F - - - - .', lo: 33, v: 0.7 }, { i: 'press', d: '8...........', v: 0.66 }] },
  },
  form: ['out', 'A', 'B', 'A', 'B', 'A', 'out'],
};

const BOSS: Piece = {
  title: 'Mauvais tirage', tonic: 64, mode: 'phrygian', bpm: 128, meter: 4, swing: 0.08, pair: 0.5,
  sections: {
    A: {
      chords: 'i | i | bII | i | i | i | bV | V7',
      parts: [{ i: 'brass', m: '5,:.5 1 2 3:1 .:.5 7,:.5 1 | .:2 1:.5 1 .:1 | 2:.5 4 6 4:1 .:1.5 | 1:.5 .:3.5 | 5,:.5 1 2 3:1 .:.5 7,:.5 1 | .:2 5:.5 4 3 1 | b5:1.5 b5:.5 .:2 | 5:.5 4 2 #7,:1 .:1.5', up: 0, v: 0.76, hold: 0.7 }, { i: 'slap', p: "R' . R . r . R R . R . r . R U .", div: 4, lo: 28, v: 0.84 }, { i: 'press', d: '9..9..9...9.....|9..9..9...9..99.', div: 4, v: 0.86 }, { i: 'clap', d: '....9.......9...', div: 4, v: 0.62 }, { i: 'roller', d: '5555555555555555', div: 4, v: 0.36 }, { i: 'clank', d: '..............7.', div: 4, v: 0.42 }],
    },
    B: {
      chords: 'bII | bII | i | i | bII | bII | bV | V7', dyn: [0.85, 1.05],
      parts: [{ i: 'clav', p: 'a b c d b c a b c d b a c b a b', div: 4, lo: 62, v: 0.5 }, { i: 'brass', p: "X' . . . . . . . . . X' . . . . .", div: 4, lo: 56, v: 0.5, hold: 2 }, { i: 'slap', p: "R' . . R . . R . R . . R . . R .", div: 4, lo: 28, v: 0.84 }, { i: 'press', d: '9.....9.9.....9.', div: 4, v: 0.86 }, { i: 'guil', d: '....8.......8...', div: 4, v: 0.52 }, { i: 'stamp', d: '................|..........8.8.88', div: 4, v: 0.6 }],
    },
    cut: { chords: 'i | V7', parts: [{ i: 'press', d: '9..9..9..9..9...|9.......9.9.9.9.', div: 4, v: 0.9 }, { i: 'brass', p: "X' . . X' . . X' . . . . . . . . . | . . . . . . . . X' . . . . . . .", div: 4, lo: 56, v: 0.54 }] },
  },
  form: ['A', 'B', 'A', 'cut', 'B', 'A'],
  form2: ['B', 'A', 'cut', 'A', 'B', 'cut'],
};

const REST: Piece = {
  title: 'Séchage', tonic: 63, mode: 'major', bpm: 74, meter: 4, swing: 0.24, pair: 0.5,
  sections: {
    A: { chords: 'I^9 | vi9 | ii9 | V7s4:2,V7:2 | I^9 | vi9 | ii9:2,V7:2 | I6', parts: [{ i: 'horn', m: '.:1 5,:.5 1 2 3:1.5 | 7,:1 1:3 | .:1 4:.5 6 5 4:1.5 | 5:2 4 | .:1 5:.5 6 7 5:1.5 | 3:1 1:3 | 4:1 2 7,:2 | 1:4', up: 0, v: 0.42 }, { i: 'bass', p: 'R - . . F - . U', div: 2, lo: 34, v: 0.72 }, { i: 'clav', p: '. . . x . . . .', div: 2, lo: 57, v: 0.3 }, { i: 'riffle', d: '..4...4.', div: 2, v: 0.34 }, { i: 'snap', d: '....4...', div: 2, v: 0.4 }] },
    B: { chords: 'IV^ | iii7 | ii7 | I^', parts: [{ i: 'brass', p: 'x - - - - - - .', div: 2, lo: 56, v: 0.34, swell: true }, { i: 'bass', p: 'R - - . . . U .', div: 2, lo: 34, v: 0.7 }, { i: 'roller', d: '....4...', div: 2, v: 0.36 }] },
  },
  form: ['A', 'B', 'A', 'B'],
};

const HEART: Piece = {
  title: 'La plaque mère', tonic: 61, mode: 'minor', bpm: 62, meter: 4, swing: 0.1, pair: 0.5,
  sections: {
    A: { chords: 'i | bVI | iv | V7 | i | bII^ | V7s4 | V7', parts: [{ i: 'brass', p: 'X - - -', lo: 52, v: 0.44, swell: true }, { i: 'horn', m: '5,:1 1 2 3 | 7,:.5 1:3.5 | 4:2 6 | 5:3 4:1 | 3:2 5 | 4:3 6:1 | 5:4 | #7,:3 .:1', up: 0, v: 0.46 }, { i: 'press', d: '9.......|......6.', div: 2, v: 0.8 }, { i: 'bass', p: 'R - - -', lo: 33, v: 0.74 }] },
    B: { chords: 'bVI | bVII | i | i', parts: [{ i: 'comb', m: "3:2 1':2 | 7:3 5:1 | 5:4 | .:4", up: 0, v: 0.38 }, { i: 'bass', p: 'R - F -', lo: 33, v: 0.72 }, { i: 'press', d: '9.......', div: 2, v: 0.8 }, { i: 'roller', d: '....5...', div: 2, v: 0.4 }] },
  },
  form: ['A', 'B', 'A'],
};

export const AFFICHE_MUSIC: LookMusic = {
  title: TITLE,
  ending: ENDING,
  boss: BOSS,
  rest: REST,
  heart: HEART,
  // The campaign's cue for chapter 7 rooms.
  finale: POWER,
  0: vary(NIGHT, { title: 'Rondelles', tonic: 62, bpm: 84, swap: { horn: 'comb', comb: 'horn' }, form: ['dark', 'B', 'A', 'hole', 'A', 'B', 'dark', 'A'] }),
  1: vary(ARCHIVES, { title: 'Le pendule en papier', tonic: 59, bpm: 148, form: ['open', 'B', 'A2', 'drawer', 'A', 'B', 'A2'], swap: { comb: 'clav' } }),
  2: NIGHT,
  3: vary(FOUNDRY, { title: 'Engrenages', tonic: 65, bpm: 94, form: ['alone', 'A', 'bass', 'B', 'half', 'A2', 'cut', 'B', 'A2'] }),
  4: vary(TITLE, { title: 'Ventilateurs', tonic: 62, bpm: 108, form: ['bare', 'B', 'A', 'bare', 'shout', 'A', 'B', 'A'] }),
  5: FOUNDRY,
  6: vary(POWER, { title: 'Haute tension, deuxième encre', tonic: 65, bpm: 116, form: ['low', 'A', 'B', 'A2', 'trip', 'hum', 'A2', 'B', 'A2'] }),
  7: ARCHIVES,
  8: vary(ENDING, { title: 'La rosace en trois encres', tonic: 62, bpm: 168, form: ['out', 'B', 'A', 'B', 'A', 'out'] }),
  9: vary(NIGHT, { title: 'Encre sous-marine', tonic: 57, bpm: 62, form: ['hole', 'dark', 'A', 'B', 'dark', 'hole', 'B', 'A'] }),
  10: vary(FOUNDRY, { title: 'Manilles', tonic: 62, bpm: 100, form: ['bass', 'A2', 'B', 'cut', 'A', 'half', 'B', 'A2'], swap: { comb: 'horn' } }),
  11: vary(ARCHIVES, { title: 'Roulements en orbite', tonic: 61, bpm: 124, form: ['drawer', 'A', 'B', 'open', 'A2', 'B', 'A'], swap: { horn: 'comb', comb: 'horn' } }),
};
