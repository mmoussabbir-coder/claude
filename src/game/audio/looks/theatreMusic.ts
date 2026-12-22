// The theatre's music: a small mechanical orchestra in the pit. Music box, toy piano, plucked cellos and bass, a
// wheezing reed organ, a musical saw, knocks of wood. It counts in three, or limps; it is wound up, it runs down.
// The tune is tender and the machine under it is not: somebody else is pulling the strings.

import type { Part, Piece, Section } from './score';
import { vary, type LookMusic } from './vary';

// ── Chapter 1, La Chute: the waltz (D minor) ──────────────────────────────────────────────────────

const WALTZ_H = 'i | i | V7 | i | i | iv | V7 | i | iv | iv | I7 | iv | bVI | ii0 | V7 | i';
const WALTZ = '5,:1 1 2 | 3:3 | #7,:3 | 1:3 | 1:1 3 5 | 6:3 | 5:1 4 2 | 3:3 | 1:1 4 5 | 6:3 | #3:3 | 4:3 | 5:1 4 3 | 2:2 4:1 | 3:1 2 #7, | 1:3';
/** What the toy piano says while the tune holds its breath. */
const WALTZ_ANSWER = '.:3 | .:1 5 1\' | .:1 5 4 | .:1 3 5 | .:3 | .:1 1\' 4\' | .:3 | .:1 1\' 5 | .:3 | .:1 1\' 6 | .:1 5 1\' | .:1 1\' 6 | .:3 | .:3 | .:3 | .:1 5 1\'';
const HOPE_H = 'bIII | bIII | bVII7 | bVII7 | bVII7 | bVII7 | bIII | bIII | I7 | I7 | iv | iv | ii0 | ii0 | V7 | V7';
const HOPE = '5:2 3:1 | 3:1 4 5 | 6:2 4:1 | 4:3 | 4:2 2:1 | 2:1 3 4 | 5:2 4:1 | 3:3 | #3:1 5 1\' | 1\':2 7:1 | 6:3 | 4:3 | 4:1 2 6, | 2:2 4:1 | 5,:2 #7,:1 | 2:3';
const LIMP_H = 'i | i | bII^ | V7 | i:3,iv:2 | bVI^ | bII^ | V7';
const LIMP = '5,:1 1 2 3:2 | .:3 3:2 | 4:3 b2:2 | #7,:3 .:2 | 1:1 3 5 6:2 | 5:3 3:2 | 4:3 6:2 | 5:3 #7:2';

const oom: Part = { i: 'bass', p: 'R . . | F . .', lo: 38, v: 0.62 };
const pahpah: Part = { i: 'pizz', p: '. x x', lo: 57, v: 0.56, roll: 0.012 };
const pahpahLight: Part = { i: 'pizz', p: '. a c', lo: 57, v: 0.42 };
const feet: Part = { i: 'peg', d: '6..|...|5..|..3', v: 0.5, need: 0.4 };
const tick: Part = { i: 'block', d: '.33|.3.', v: 0.42, need: 0.5 };

const fall: Record<string, Section> = {
  wind: {
    chords: 'i | i | V7 | i',
    tempo: 0.8,
    dyn: [0.7, 0.9],
    parts: [
      { i: 'cog', d: '7..|...|...|...', v: 0.5 },
      { i: 'mbox', m: '5,:1 1 2 | 3:3 | #7,:3 | 1:3', up: 12, v: 0.8 },
    ],
  },
  A: { chords: WALTZ_H, parts: [{ i: 'mbox', m: WALTZ, up: 12, v: 0.82 }, oom, pahpahLight, tick], dyn: [0.8, 0.95] },
  A2: {
    chords: WALTZ_H,
    parts: [{ i: 'reed', m: WALTZ, up: 0, v: 0.62, hold: 0.94 }, { i: 'mbox', m: WALTZ, up: 12, v: 0.5 }, { i: 'toy', m: WALTZ_ANSWER, up: 12, v: 0.5, need: 0.4 }, oom, pahpah, feet, tick],
  },
  B: {
    chords: HOPE_H,
    parts: [{ i: 'saw', m: HOPE, up: 12, v: 0.62 }, { i: 'reed', p: 'x - -', lo: 53, v: 0.32 }, oom, { i: 'mbox', p: 'a c b | a c d', div: 1, lo: 74, v: 0.34, need: 0.35 }],
    dyn: [0.75, 1],
  },
  limp: {
    chords: LIMP_H,
    meter: 5,
    parts: [
      { i: 'toy', m: LIMP, up: 12, v: 0.66 },
      { i: 'bass', p: 'R . . F .', lo: 38, v: 0.72 },
      { i: 'reed', p: 'x - - - -', lo: 50, v: 0.32 },
      { i: 'peg', d: '8..5.', v: 0.62 },
      { i: 'block', d: '.3.23', v: 0.4, need: 0.45 },
      { i: 'cloth', d: '6....|...4.', v: 0.5, need: 0.4 },
    ],
  },
  stop: { chords: 'V7 | V7', parts: [{ i: 'peg', d: '...|.7.', v: 0.6 }, { i: 'creak', d: '5..|...', v: 0.4 }], tempo: 0.8 },
  alone: { chords: WALTZ_H, tempo: 0.86, parts: [{ i: 'mbox', m: WALTZ, up: 12, v: 0.72 }, { i: 'reed', p: 'R - - | - - -', lo: 38, v: 0.3 }], dyn: [0.75, 0.6], rit: 0.6 },
};

const FALL: Piece = {
  title: 'La valse des ficelles', tonic: 62, mode: 'minor', bpm: 100, meter: 3, rubato: 0.16, sections: fall,
  form: ['wind', 'A', 'A2', 'B', 'A2', 'limp', 'stop', 'alone', 'B', 'A2'],
  form2: ['limp', 'A', 'B', 'A2', 'stop', 'alone', 'limp', 'A2'],
};

// ── Chapter 2, Le Labo: the metronome (A dorian, 7/8: two, two, three) ────────────────────────────

const LAB_H = 'i | i:4,bVII:3 | i | i | IV | IV:4,v:3 | bIII:4,v:3 | i';
const LAB = '5,:2 1 2:3 | 3:4 7,:3 | 1:4 .:3 | .:4 5:1 4 3 | 4:2 6 1\':3 | 6:4 5:3 | 4:2 3 2:3 | 1:7';
const LAB_B_H = 'bVI | bVI | bVII | bVII | v7 | v7 | V7s4:4,V7:3 | V7';
const LAB_B = '3:4 1:3 | b6:7 | 2:4 4:3 | 7:7 | 5:4 7:3 | 2\':7 | 1\':4 #7:3 | 5:7';
const beat7: Part[] = [{ i: 'block', d: '7.4.5..|7.4.5.3', v: 0.52 }, { i: 'peg', d: '6......', v: 0.5, need: 0.35 }];
const wheel: Part = { i: 'pizz', p: "R' . r . F . r", lo: 45, v: 0.6 };
const lab: Record<string, Section> = {
  start: { chords: 'i | i | i | i', parts: [{ i: 'block', d: '7.4.5..', v: 0.5 }, { ...wheel, v: 0.4 }], dyn: [0.5, 0.9] },
  A: { chords: LAB_H, parts: [{ i: 'toy', m: LAB, up: 0, v: 0.72 }, wheel, ...beat7] },
  A2: {
    chords: LAB_H,
    parts: [{ i: 'mbox', m: LAB, up: 12, v: 0.72 }, { i: 'toy', m: LAB, up: 0, v: 0.4 }, wheel, { i: 'bass', p: 'R - - - F - -', lo: 38, v: 0.55 }, { i: 'pizz', p: '. . a . . b c', lo: 60, v: 0.42, need: 0.45 }, ...beat7, { i: 'spoon', d: '..3...4', v: 0.4, need: 0.5 }],
  },
  B: {
    chords: LAB_B_H,
    parts: [{ i: 'reed', m: LAB_B, up: 0, v: 0.6, hold: 0.96 }, { i: 'pizz', p: 'd . c . b . a', lo: 60, v: 0.5 }, { i: 'bass', p: 'R - - - R - -', lo: 38, v: 0.6 }, { i: 'cloth', d: '6...3..', v: 0.5, need: 0.4 }],
    dyn: [0.8, 1],
  },
  lament: {
    chords: 'i | i/7 | i/b7 | i/6 | i/b6 | i/5 | V7 | V7',
    parts: [
      { i: 'toy', m: '5:1 .:6 | .:2 5:1 .:4 | .:4 5:1 .:2 | 3:1 .:6 | .:2 3:1 .:4 | 1:2 .:5 | .:4 #7,:3 | 5,:4 .:3', up: 12, v: 0.6 },
      { i: 'bass', p: 'R - - - - - -', lo: 38, v: 0.62 },
      { i: 'block', d: '6......|..5....|....5..', v: 0.5 },
      { i: 'reed', p: '. . . . x - -', lo: 57, v: 0.26 },
    ],
  },
  canon: {
    chords: 'i | i | i | i | i | i | i | i',
    parts: [{ i: 'mbox', m: LAB, up: 12, v: 0.7 }, { i: 'toy', m: LAB, up: 0, v: 0.5, late: 7 }, { i: 'pizz', p: "R' . F . r . F", lo: 45, v: 0.5 }, ...beat7],
    dyn: [0.8, 0.95],
  },
};
const LAB_PIECE: Piece = {
  title: 'Le métronome', tonic: 69, mode: 'dorian', bpm: 212, meter: 7, sections: lab,
  form: ['start', 'A', 'A2', 'B', 'lament', 'canon', 'A2', 'B', 'A2'],
  form2: ['lament', 'A', 'canon', 'B', 'A2', 'lament', 'A2'],
};

// ── Chapter 3, Le Noyau: the furnace (F minor, a tango that drags its foot) ───────────────────────

const CORE_H = 'i | i | V7 | i | bVI | iv | V:2,bII:2 | i';
const CORE = '5,:1.5 1:.5 1:1 2 | 3:3 .:1 | #7,:3 .:1 | 1:4 | 6:1.5 5:.5 4:1 3 | 4:1.5 3:.5 2:1 1 | 2:2 b2 | 1:3 .:1';
const CORE_B_H = 'bVI | bVII | i | i | iv | bVII7 | bIII | V7';
const CORE_B = '3:2 1:1 6, | 2:2 4 | 5:3 3:1 | 5:4 | 6:2 5:1 4 | 4:2 2:1 7, | 3:2 5 | #7:2 5';
const drag: Part = { i: 'bass', p: "R' . . F R . F U", div: 2, lo: 36, v: 0.72 };
const dragUp: Part = { i: 'pizz', p: '. . x . . . x x', div: 2, lo: 56, v: 0.5 };
const forge: Part[] = [{ i: 'cloth', d: '8..5..5.', div: 2, v: 0.6 }, { i: 'tin', d: '..4...3.', div: 2, v: 0.36, need: 0.4 }];
const core: Record<string, Section> = {
  bellows: { chords: 'i | i', parts: [{ i: 'reed', p: 'x - - -', lo: 48, v: 0.4, swell: true }, { i: 'cloth', d: '8......4', div: 2, v: 0.6 }, { i: 'cog', d: '....4...', div: 2, v: 0.32 }] },
  A: { chords: CORE_H, parts: [{ i: 'reed', m: CORE, up: -12, v: 0.72, hold: 0.92 }, drag, dragUp, ...forge] },
  A2: { chords: CORE_H, parts: [{ i: 'toy', m: CORE, up: 12, v: 0.6 }, { i: 'reed', m: CORE, up: 0, v: 0.52, hold: 0.9 }, drag, dragUp, ...forge, { i: 'block', d: '..3.33.3', div: 2, v: 0.4, need: 0.5 }] },
  B: { chords: CORE_B_H, parts: [{ i: 'saw', m: CORE_B, up: 12, v: 0.55 }, { i: 'bass', p: 'R - - . F - - .', div: 2, lo: 36, v: 0.62 }, { i: 'reed', p: 'x - - -', lo: 53, v: 0.34 }, { i: 'cloth', d: '6...3...', div: 2, v: 0.5 }], dyn: [0.8, 1] },
  mouth: {
    chords: 'i | i | V7 | bVI | V7 | V7 | i | i',
    parts: [
      { i: 'reed', m: '5,:4 | 1:4 | 2:4 | 3:4 | #7,:4 | ~:4 | 1:4 | ~:4', up: -12, v: 0.8 },
      { i: 'bass', p: "R' . R U . R' . U", div: 2, lo: 29, v: 0.7 },
      { i: 'cloth', d: '9..69..6', div: 2, v: 0.7 },
      { i: 'tin', d: '4..5..4.|4..5.4.5', div: 2, v: 0.42 },
      { i: 'cog', d: '....3...|........', div: 2, v: 0.32 },
      { i: 'toy', p: 'e d c b e d c b', div: 2, lo: 72, v: 0.34, need: 0.5 },
    ],
    dyn: [0.75, 1],
  },
  ember: { chords: CORE_H, tempo: 0.88, parts: [{ i: 'mbox', m: CORE, up: 12, v: 0.66 }, { i: 'bass', p: 'R - - -', lo: 36, v: 0.5 }, { i: 'cloth', d: '4.......', div: 2, v: 0.4 }], dyn: [0.75, 0.7], rit: 0.7 },
};
const CORE_PIECE: Piece = {
  title: 'La bouche du four', tonic: 65, mode: 'minor', bpm: 88, meter: 4, rubato: 0.08, swing: 0.1, pair: 1, sections: core,
  form: ['bellows', 'A', 'A2', 'B', 'mouth', 'ember', 'A2', 'B', 'mouth', 'A2'],
  form2: ['bellows', 'B', 'A', 'mouth', 'ember', 'A2', 'mouth'],
};

// ── Chapter 4, Point Zéro: the painted sky (C major with a shadow, 6/8) ───────────────────────────

const SKY_H = 'I | iii | V7 | I | vi7 | IV | iv | I/5 | I | iii | IV | iv | I/5 | V7 | I | I';
const SKY = '5,:3 1 | 2:3 3 | 7,:6 | 1:6 | 5:3 3:2 1:1 | 6:4 4:2 | b6:4 4:2 | 5:6 | 5:3 1\' | 7:4 5:2 | 6:3 5:2 4:1 | b6:4 4:2 | 3:3 5 | 4:3 2 | 1:6 | .:6';
const SKY_B_H = 'vi | iii | IV | I | ii | vi | bVI | V7';
const SKY_B = '1\':3 7:2 6:1 | 5:6 | 6:3 5:2 4:1 | 3:6 | 4:3 6 | 1\':4 6:2 | 1\':3 b6 | 5:3 4:2 2:1';
const stars: Part = { i: 'mbox', p: 'a . c b . d | a . d c . b', lo: 67, v: 0.42 };
const sky: Record<string, Section> = {
  dark: {
    chords: 'I | I | iv | iv | I | I | bII^ | V7',
    parts: [{ i: 'mbox', m: '5,:3 1 | .:6 | 4:3 b6 | .:6 | 3:3 5 | .:6 | 4:3 b6 | 5:6', up: 12, v: 0.7 }, { i: 'bell', p: '. . . . . . | . . . c . .', lo: 74, v: 0.3 }, { i: 'reed', p: 'R - - - - - | - - - - - .', lo: 48, v: 0.22 }],
    dyn: [0.7, 0.85],
  },
  A: { chords: SKY_H, parts: [{ i: 'saw', m: SKY, up: 12, v: 0.62 }, stars, { i: 'bass', p: 'R - - - - -', lo: 36, v: 0.46 }], dyn: [0.75, 0.95] },
  A2: { chords: SKY_H, parts: [{ i: 'saw', m: SKY, up: 12, v: 0.56 }, { i: 'toy', m: SKY, up: 12, v: 0.34, need: 0.4 }, stars, { i: 'pizz', p: '. . x . . x', lo: 55, v: 0.34 }, { i: 'bass', p: 'R - - F - -', lo: 36, v: 0.52 }, { i: 'reed', p: 'x - - - - -', lo: 52, v: 0.24 }] },
  B: { chords: SKY_B_H, parts: [{ i: 'toy', m: SKY_B, up: 0, v: 0.6 }, { i: 'reed', p: 'x - - - - -', lo: 55, v: 0.32 }, { i: 'bass', p: 'R - - - - .', lo: 36, v: 0.5 }, { i: 'mbox', p: '. . d . . c', lo: 72, v: 0.32, need: 0.4 }], dyn: [0.85, 0.95], rit: 0.8 },
};
const SKY_PIECE: Piece = {
  title: 'Le ciel peint', tonic: 60, mode: 'major', bpm: 152, meter: 6, rubato: 0.35, sections: sky,
  form: ['dark', 'A', 'B', 'A2', 'dark', 'B', 'A2'],
  form2: ['B', 'A', 'dark', 'A2', 'B', 'A2'],
};

// ── Title, ending, boss, quiet rooms ──────────────────────────────────────────────────────────────

const TITLE: Piece = {
  title: 'Avant le lever du rideau', tonic: 62, mode: 'minor', bpm: 78, meter: 3, rubato: 0.3,
  sections: {
    lamp: { chords: 'i | i | V7 | i', dyn: [0.65, 0.85], parts: [{ i: 'mbox', m: '5,:1 1 2 | 3:3 | #7,:3 | 1:3', up: 12, v: 0.8 }] },
    A: { chords: WALTZ_H, dyn: [0.75, 0.95], parts: [{ i: 'mbox', m: WALTZ, up: 12, v: 0.76 }, { i: 'reed', p: 'x - -', lo: 50, v: 0.3, swell: true }, { i: 'bass', p: 'R - -', lo: 38, v: 0.46 }] },
    pit: {
      chords: 'bVI | bVI | i/5 | i/5 | iv | ii0 | V7s4 | V7',
      dyn: [0.8, 0.9],
      parts: [{ i: 'saw', m: '3:2 1:1 | 6,:3 | 5,:1 1 3 | 5:3 | 6:2 4:1 | 1\':2 6:1 | 5:3 | 4:1 2 #7,', up: 12, v: 0.52 }, { i: 'pizz', p: 'a c b', lo: 57, v: 0.42 }, { i: 'bass', p: 'R - -', lo: 38, v: 0.46 }],
      rit: 0.75,
    },
    B: { chords: HOPE_H, parts: [{ i: 'toy', m: HOPE, up: 12, v: 0.5 }, { i: 'reed', p: 'x - -', lo: 53, v: 0.32 }, { i: 'bass', p: 'R - - | F - -', lo: 38, v: 0.48 }, { i: 'pizz', p: '. a c', lo: 60, v: 0.36 }], dyn: [0.75, 0.95] },
    hush: { chords: 'i | i', parts: [{ i: 'creak', d: '4..|...', v: 0.4 }, { i: 'peg', d: '...|..4', v: 0.5 }] },
  },
  form: ['lamp', 'A', 'pit', 'B', 'hush', 'A', 'pit'],
};

const BOW_H = 'I | I | V7 | I | I | IV | V7 | I | IV | IV | I | IV | vi | ii7 | V7 | I';
const BOW = WALTZ.replace(/#/g, '');
const ENDING: Piece = {
  title: 'Le salut', tonic: 62, mode: 'major', bpm: 92, meter: 3, rubato: 0.25,
  sections: {
    lamp: { chords: 'I | I | V7 | I', tempo: 0.8, dyn: [0.7, 0.9], parts: [{ i: 'mbox', m: '5,:1 1 2 | 3:3 | 7,:3 | 1:3', up: 12, v: 0.8 }] },
    A: { chords: BOW_H, parts: [{ i: 'saw', m: BOW, up: 12, v: 0.56 }, { i: 'mbox', p: 'a c d | b d c', lo: 69, v: 0.36 }, oom, pahpahLight], dyn: [0.8, 0.95] },
    A2: { chords: BOW_H, parts: [{ i: 'saw', m: BOW, up: 12, v: 0.54 }, { i: 'reed', m: BOW, up: 0, v: 0.5 }, { i: 'mbox', p: 'a c d | b d c', lo: 69, v: 0.4 }, { i: 'toy', m: '.:3 | .:1 5 1\' | .:1 5 4 | .:1 3 5 | .:3 | .:1 1\' 4\' | .:3 | .:1 1\' 5 | .:3 | .:1 1\' 6 | .:1 5 1\' | .:1 1\' 6 | .:3 | .:3 | .:3 | .:1 5 1\'', up: 12, v: 0.42 }, oom, pahpah, { i: 'peg', d: '5..|...', v: 0.42 }, { i: 'bell', p: 'c - - | . . . | . . . | . . .', lo: 74, v: 0.32 }] },
    B: { chords: 'vi | vi | iii | iii | IV | IV | I/3 | I/3 | ii | ii | IV | iv | I/5 | I/5 | V7s4 | V7', parts: [{ i: 'reed', m: '1:2 3:1 | 6:3 | 5:2 7,:1 | 3:3 | 4:1 6 1\' | 6:3 | 5:2 1\':1 | 5:3 | 4:2 2:1 | 6:3 | 6:2 4:1 | b6:3 | 5:2 3:1 | 1:1 3 5 | 5:3 | 4:1 2 7,', up: 0, v: 0.56 }, { i: 'pizz', p: 'a c d', lo: 57, v: 0.42 }, { i: 'bass', p: 'R - -', lo: 38, v: 0.5 }, { i: 'mbox', p: '. . d', lo: 74, v: 0.3 }], dyn: [0.8, 1], rit: 0.75 },
  },
  form: ['lamp', 'A', 'B', 'A2', 'lamp', 'B', 'A2'],
};

const BOSS: Piece = {
  title: 'Le galop des ficelles', tonic: 62, mode: 'minor', bpm: 156, meter: 4,
  sections: {
    A: {
      chords: 'i | i | bII | bII | i | i | bII:2,V7:2 | i',
      parts: [
        { i: 'reed', m: '5,:1 1 2 3 | #7,:1.5 1:.5 1:1 .:1 | b2:1 4 6 4 | b2:3 .:1 | 5:1 4 3 2 | 3:1 1 5, . | b2:1 4 5 #7 | 1\':2 .:2', up: 0, v: 0.72, hold: 0.8 },
        { i: 'toy', m: '5,:1 1 2 3 | #7,:1.5 1:.5 1:1 .:1 | b2:1 4 6 4 | b2:3 .:1 | 5:1 4 3 2 | 3:1 1 5, . | b2:1 4 5 #7 | 1\':2 .:2', up: 12, v: 0.52 },
        { i: 'bass', p: "R' . R R . R F U", div: 2, lo: 38, v: 0.74 },
        { i: 'pizz', p: '. x . x . x . x', div: 2, lo: 57, v: 0.55 },
        { i: 'cloth', d: '9...6.4.', div: 2, v: 0.72 },
        { i: 'block', d: '53535353', div: 2, v: 0.44 },
        { i: 'tin', d: '..5...5.', div: 2, v: 0.46 },
      ],
    },
    B: {
      chords: 'bVI | bVI | bVII | bVII | #io7 | #io7 | V7 | V7',
      parts: [
        { i: 'toy', p: 'a b c d c b a b', div: 2, lo: 72, v: 0.5 },
        { i: 'reed', p: "X - - . X - . .", div: 2, lo: 57, v: 0.5 },
        { i: 'bass', p: "R' R R R' . R R .", div: 2, lo: 36, v: 0.74 },
        { i: 'cloth', d: '9..79..7', div: 2, v: 0.7 },
        { i: 'cog', d: '....4...|........', div: 2, v: 0.4 },
        { i: 'peg', d: '7.4.7.44', div: 2, v: 0.5 },
      ],
      dyn: [0.8, 1.05],
    },
    limp: { chords: LIMP_H, meter: 5, parts: [{ i: 'reed', m: LIMP, up: 0, v: 0.6, hold: 0.85 }, { i: 'bass', p: "R' . F R .", lo: 38, v: 0.74 }, { i: 'pizz', p: 'a c b d c', lo: 62, v: 0.5 }, { i: 'cloth', d: '9..7.', v: 0.7 }, { i: 'tin', d: '..5.5', v: 0.45 }, { i: 'block', d: '35353', v: 0.42 }] },
  },
  form: ['A', 'A', 'B', 'limp', 'A', 'B'],
  form2: ['limp', 'A', 'B', 'A', 'limp', 'B'],
};

/** Quiet rooms: a music box that nobody winds. It slows, stops; the key is turned; it goes again. */
const REST: Piece = {
  title: 'La boîte qui ralentit', tonic: 63, mode: 'major', bpm: 84, meter: 3, rubato: 0.2,
  sections: Object.fromEntries(
    ([['one', 1], ['two', 0.86], ['three', 0.68]] as const).map(([name, tempo], k) => [
      name,
      { chords: 'I | iii | V7 | vi | ii7 | V7 | I | I', tempo, rit: k === 2 ? 0.45 : 1, dyn: [1 - k * 0.12, 0.92 - k * 0.14] as const,
        parts: [{ i: 'mbox', m: '5,:1 1 2 | 3:3 | 7,:3 | 1:3 | 2:1 4 6 | 5:2 4:1 | 3:3 | .:3', up: 12, v: 0.74 }, { i: 'mbox', p: 'a . c', lo: 63, v: 0.34 }] },
    ])
  ),
  form: ['one', 'two', 'three', 'key', 'one', 'two', 'three', 'key'],
};
(REST.sections as Record<string, Section>).key = { chords: 'I | I', parts: [{ i: 'cog', d: '7..|6..', v: 0.42 }] };

/** The Heart's room: its breath in the reeds, its pencil on the wood. */
const HEART: Piece = {
  title: 'Celui qui tient les fils', tonic: 60, mode: 'minor', bpm: 60, meter: 4, rubato: 0.3,
  sections: {
    A: {
      chords: 'i | V7 | i | bII^ | i | iv | V7 | i',
      parts: [{ i: 'reed', p: 'x - - -', lo: 48, v: 0.5, swell: true }, { i: 'mbox', m: '5,:1 1 2 3 | #7,:4 | 1:4 | 4:2 b2 | 3:2 5 | 4:3 6:1 | #7,:2 2 | 1:4', up: 12, v: 0.62 }, { i: 'cloth', d: '5...|....', v: 0.45 }],
    },
    B: { chords: 'i | i | bVI | bVI | iv | iv | V7 | V7', parts: [{ i: 'saw', m: '5:4 | 3:3 2:1 | 1:4 | 3:4 | 6:3 5:1 | 4:4 | 2:4 | #7,:4', up: 12, v: 0.42 }, { i: 'reed', p: 'x - - -', lo: 48, v: 0.4 }, { i: 'peg', d: '....|..3.', v: 0.45 }] },
  },
  form: ['A', 'B', 'A'],
};

export const THEATRE_MUSIC: LookMusic = {
  title: TITLE,
  ending: ENDING,
  boss: BOSS,
  rest: REST,
  heart: HEART,
  finale: vary(FALL, { title: 'La grande valse', tonic: 59, bpm: 138, form: ['limp', 'A2', 'B', 'A2', 'limp', 'A2', 'stop', 'B', 'A2'], add: [{ i: 'cloth', d: '7..', v: 0.5 }], addTo: ['A2', 'B'] }),
  0: FALL,
  1: LAB_PIECE,
  2: vary(SKY_PIECE, { title: 'Les vagues de tôle', tonic: 57, bpm: 132, swap: { saw: 'reed', toy: 'bell' }, form: ['B', 'A', 'dark', 'B', 'A2', 'dark'], shift: { reed: -12 }, add: [{ i: 'cloth', d: '4.....', v: 0.4 }] }),
  3: CORE_PIECE,
  4: SKY_PIECE,
  5: vary(CORE_PIECE, { title: 'Les vagues rouges', tonic: 64, bpm: 96, swap: { saw: 'mbox' }, form: ['bellows', 'mouth', 'A', 'B', 'A2', 'mouth', 'ember', 'A2'] }),
  6: vary(LAB_PIECE, { title: 'Le jeu d\'orgue', tonic: 67, bpm: 232, swap: { toy: 'pizz' }, form: ['start', 'canon', 'B', 'A2', 'lament', 'A2', 'B', 'canon'], add: [{ i: 'spoon', d: '..4.3..', v: 0.4, need: 0.4 }] }),
  7: vary(FALL, { title: 'La valse poussiéreuse', tonic: 57, bpm: 84, swap: { mbox: 'toy', saw: 'reed' }, shift: { saw: -12 }, form: ['wind', 'alone', 'B', 'A', 'limp', 'A2', 'stop', 'B'] }),
  8: vary(SKY_PIECE, { title: 'Le vitrail de gélatine', tonic: 62, bpm: 138, swap: { mbox: 'bell' }, form: ['A', 'B', 'A2', 'dark', 'A2'] }),
  9: vary(CORE_PIECE, { title: 'Le puits de nuit', tonic: 58, bpm: 76, form: ['ember', 'B', 'A', 'bellows', 'B', 'mouth', 'ember'], shift: { reed: 0 } }),
  10: vary(LAB_PIECE, { title: 'Le cintre', tonic: 65, bpm: 188, form: ['start', 'B', 'A', 'lament', 'A2', 'canon', 'B'] }),
  11: vary(SKY_PIECE, { title: 'Les étoiles de fer-blanc', tonic: 65, bpm: 168, swap: { saw: 'toy', toy: 'mbox' }, form: ['A2', 'B', 'dark', 'A', 'B', 'A2'], shift: { saw: -12 } }),
};
