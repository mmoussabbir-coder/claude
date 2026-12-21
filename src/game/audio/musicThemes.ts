import { ZONES, ZoneId } from '../types';

export type NamedMusicScene = 'title' | 'ending' | 'finale' | 'rest' | 'heart';
export type MusicScene = ZoneId | NamedMusicScene;

export interface ComposedMusicProfile {
  label: string;
  midiRoot: number;
  stepMs: number;
  bassOffsets: ReadonlyArray<number | null>;
  barBassRoots?: ReadonlyArray<number>;
  arpOffsets: ReadonlyArray<number | null>;
  leadOffsets: ReadonlyArray<number | null>;
  bassPhrases?: ReadonlyArray<ReadonlyArray<number | null>>;
  arpPhrases?: ReadonlyArray<ReadonlyArray<number | null>>;
  leadPhrases?: ReadonlyArray<ReadonlyArray<number | null>>;
  counterPhrases?: ReadonlyArray<ReadonlyArray<number | null>>;
  padChords: ReadonlyArray<ReadonlyArray<number>>;
  kickSteps: ReadonlyArray<number>;
  snareSteps: ReadonlyArray<number>;
  hatSteps: ReadonlyArray<number>;
  kickBars?: ReadonlyArray<number>;
  snareBars?: ReadonlyArray<number>;
  hatBars?: ReadonlyArray<number>;
  swellBars?: ReadonlyArray<number>;
  bassWave: OscillatorType;
  arpWave: OscillatorType;
  leadWave: OscillatorType;
  bassCutoff: number;
  echoMix: number;
  ambientCalm?: boolean;
  epic?: boolean;
}

export const NAMED_MUSIC_PROFILES: Record<NamedMusicScene, ComposedMusicProfile> = {
  // Title Screen: Suspended D Dorian / Lydian orbital cathedral vista (8 evolving bars)
  title: {
    label: 'Orbital Awakening',
    midiRoot: 50, // D3
    stepMs: 182,
    ambientCalm: true,
    barBassRoots: [0, -5, -2, -7, 0, 3, -2, -5],
    bassOffsets: [0, null, null, null, 7, null, null, null, null, null, 12, null, 7, null, null, null],
    bassPhrases: [
      [0, null, null, null, null, null, 7, null, null, null, 12, null, null, null, null, null],
      [0, null, null, null, 7, null, null, null, null, null, 14, null, null, null, 7, null],
      [0, null, null, null, null, null, 7, null, 12, null, null, null, null, null, 5, null],
      [0, null, null, null, 7, null, null, null, 12, null, null, null, 7, null, null, null],
      [0, null, null, null, 7, null, null, null, null, null, 14, null, null, null, null, null],
      [0, null, null, null, null, null, 7, null, 12, null, null, null, 10, null, null, null],
      [0, null, null, null, 7, null, null, null, 11, null, null, null, null, null, 7, null],
      [0, null, null, null, null, null, 7, null, null, null, null, null, null, null, null, null],
    ],
    // Hypnotic 3-3-2 glass harmonica ostinato with suspended 9ths & open fifths
    arpOffsets: [14, null, null, 19, null, null, 24, null, 26, null, null, 19, null, null, 21, null],
    arpPhrases: [
      [14, null, null, 19, null, null, 24, null, 26, null, null, 19, null, null, 21, null],
      [12, null, null, 19, null, null, 26, null, null, null, 31, null, null, 24, null, null],
      [10, null, null, 17, null, null, 22, null, 24, null, null, 29, null, null, 22, null],
      [12, null, null, 19, null, null, 23, null, null, null, 26, null, 24, null, null, null],
      [14, null, null, 21, null, null, 26, null, 29, null, null, 24, null, null, 21, null],
      [15, null, null, 22, null, null, 27, null, null, null, 31, null, null, 26, null, null],
      [12, null, null, 17, null, null, 24, null, 29, null, null, 24, null, null, 19, null],
      [14, null, null, 19, null, null, 24, null, null, null, 26, null, null, null, null, null],
    ],
    leadOffsets: [26, null, null, null, null, null, 29, null, 31, null, null, null, 26, null, null, null],
    leadPhrases: [
      [26, null, null, null, null, null, 29, null, 31, null, null, null, 26, null, null, null],
      [null, null, 24, null, null, null, null, null, 31, null, null, null, 29, null, 26, null],
      [24, null, null, null, 29, null, null, null, 34, null, null, null, 31, null, null, null],
      [26, null, null, null, null, null, 24, null, 19, null, null, null, null, null, null, null],
      [31, null, null, null, 33, null, null, null, 36, null, null, null, 33, null, 31, null],
      [29, null, null, null, null, null, 27, null, 31, null, null, null, 29, null, null, null],
      [26, null, null, null, 29, null, null, null, 33, null, null, null, 29, null, 24, null],
      [26, null, null, null, null, null, null, null, 24, null, null, null, null, null, null, null],
    ],
    padChords: [
      [12, 19, 24, 26], // Dsus9
      [7, 14, 19, 24],  // Asus7
      [10, 17, 22, 26], // Cmaj7/Bb color
      [5, 12, 19, 21],  // G6sus
      [12, 15, 22, 26], // Dm11
      [15, 19, 22, 29], // Fmaj9
      [10, 14, 19, 24], // Csus9
      [7, 14, 19, 23],  // G open
    ],
    kickSteps: [0],
    snareSteps: [],
    hatSteps: [6, 12],
    bassWave: 'sine',
    arpWave: 'sine',
    leadWave: 'triangle',
    bassCutoff: 280,
    echoMix: 0.56,
  },

  // Ending & Credits: Luminous F Lydian wonder (#4 sparkle, soaring choir + glass)
  ending: {
    label: 'Sovereign Horizon',
    midiRoot: 41, // F2
    stepMs: 196,
    ambientCalm: true,
    barBassRoots: [0, 2, 7, 4, 0, 5, 2, 7],
    bassOffsets: [0, null, null, null, 7, null, null, null, 12, null, null, null, 7, null, null, null],
    bassPhrases: [
      [0, null, null, null, 7, null, null, null, 12, null, null, null, null, null, 7, null],
      [0, null, null, null, 7, null, null, null, null, null, 14, null, null, null, null, null],
      [0, null, null, null, 7, null, null, null, 12, null, null, null, 11, null, null, null],
      [0, null, null, null, null, null, 7, null, 12, null, null, null, null, null, null, null],
      [0, null, null, null, 7, null, null, null, 12, null, null, null, 16, null, null, null],
      [0, null, null, null, 7, null, null, null, null, null, 12, null, 7, null, null, null],
      [0, null, null, null, 7, null, null, null, 14, null, null, null, 12, null, null, null],
      [0, null, null, null, 7, null, null, null, null, null, 12, null, null, null, null, null],
    ],
    arpOffsets: [12, null, 19, null, 24, null, 30, null, 31, null, 28, null, 24, null, 19, null],
    arpPhrases: [
      [12, null, 19, null, 24, null, 30, null, 31, null, 28, null, 24, null, 19, null],
      [14, null, 21, null, 26, null, 31, null, 33, null, 31, null, 26, null, 21, null],
      [12, null, 19, null, 23, null, 28, null, 31, null, 28, null, 23, null, 19, null],
      [16, null, 21, null, 26, null, 31, null, 35, null, 31, null, 26, null, 21, null],
      [12, null, 19, null, 24, null, 30, null, 35, null, 31, null, 28, null, 24, null],
      [17, null, 21, null, 24, null, 28, null, 33, null, 28, null, 24, null, 21, null],
      [14, null, 21, null, 26, null, 30, null, 33, null, 30, null, 26, null, 21, null],
      [12, null, 19, null, 24, null, 28, null, 31, null, 28, null, 24, null, 19, null],
    ],
    leadOffsets: [24, null, null, null, 30, null, null, null, 31, null, null, null, 28, null, null, null],
    leadPhrases: [
      [24, null, null, null, 30, null, null, null, 31, null, null, null, 28, null, null, null],
      [33, null, null, null, 31, null, null, null, 26, null, null, null, 28, null, null, null],
      [31, null, null, null, 28, null, null, null, 23, null, null, null, 26, null, null, null],
      [35, null, null, null, 33, null, null, null, 31, null, null, null, 28, null, null, null],
      [36, null, null, null, 35, null, null, null, 30, null, null, null, 31, null, null, null],
      [33, null, null, null, 31, null, null, null, 28, null, null, null, 26, null, null, null],
      [30, null, null, null, 33, null, null, null, 31, null, null, null, 28, null, null, null],
      [28, null, null, null, null, null, 26, null, 24, null, null, null, null, null, null, null],
    ],
    padChords: [
      [12, 19, 24, 30], // Fmaj7#11 (signature Lydian!)
      [14, 21, 26, 31],
      [11, 19, 23, 28],
      [16, 21, 26, 33],
      [12, 19, 28, 30],
      [17, 21, 24, 31],
      [14, 21, 26, 30],
      [12, 19, 24, 28],
    ],
    kickSteps: [0],
    snareSteps: [],
    hatSteps: [8],
    bassWave: 'sine',
    arpWave: 'sine',
    leadWave: 'triangle',
    bassCutoff: 280,
    echoMix: 0.62,
  },

  // Chapter 7 Finale: Driving crystalline precision climb in D minor / Dorian (8 bars)
  finale: {
    label: 'Heart of the Protocol',
    midiRoot: 38, // D2
    stepMs: 146,
    ambientCalm: false,
    barBassRoots: [0, -2, -4, 3, 0, -2, 5, 7],
    bassOffsets: [0, null, 0, null, 7, null, 12, null, 0, null, 7, null, 12, null, 10, null],
    bassPhrases: [
      [0, null, 0, null, 7, null, 12, null, 0, null, 7, null, 12, null, 10, null],
      [0, null, 0, null, 7, null, 12, null, 0, null, 5, null, 7, null, 12, null],
      [0, null, 0, null, 7, null, 12, null, 0, null, 4, null, 7, null, 11, null],
      [0, null, 0, null, 7, null, 12, null, 7, null, 10, null, 12, null, 7, null],
      [0, null, 0, null, 7, null, 12, null, 15, null, 12, null, 7, null, 10, null],
      [0, null, 0, null, 7, null, 12, null, 0, null, 7, null, 14, null, 12, null],
      [0, null, 5, null, 7, null, 12, null, 0, null, 7, null, 12, null, 7, null],
      [0, null, 7, null, 12, null, 7, null, 0, null, 7, null, 10, null, 12, null],
    ],
    arpOffsets: [12, 19, 24, 27, 24, 19, 26, 24, 12, 19, 24, 31, 27, 24, 19, 26],
    arpPhrases: [
      [12, 19, 24, 27, 24, 19, 26, 24, 12, 19, 24, 31, 27, 24, 19, 26],
      [10, 17, 22, 26, 22, 17, 24, 22, 10, 17, 22, 29, 26, 22, 17, 24],
      [8, 15, 20, 24, 20, 15, 22, 20, 8, 15, 20, 27, 24, 20, 15, 22],
      [15, 19, 24, 27, 31, 27, 24, 19, 15, 22, 26, 31, 27, 24, 19, 26],
      [12, 19, 24, 27, 31, 27, 24, 19, 12, 19, 26, 31, 34, 31, 26, 24],
      [10, 17, 22, 26, 29, 26, 22, 17, 10, 17, 24, 29, 31, 29, 24, 22],
      [17, 20, 24, 29, 31, 29, 24, 20, 17, 24, 27, 32, 31, 27, 24, 20],
      [19, 23, 26, 31, 34, 31, 26, 23, 19, 26, 29, 34, 31, 29, 26, 23],
    ],
    leadOffsets: [24, null, null, 27, 31, null, 29, null, 27, null, 26, null, 24, null, null, null],
    leadPhrases: [
      [24, null, null, 27, 31, null, 29, null, 27, null, 26, null, 24, null, null, null],
      [26, null, null, 29, 34, null, 31, null, 29, null, 27, null, 26, null, null, null],
      [27, null, null, 31, 36, null, 34, null, 31, null, 27, null, 24, null, null, null],
      [26, null, null, 24, 22, null, 24, null, 26, null, 27, null, 31, null, null, null],
      [36, null, null, 34, 31, null, 27, null, 31, null, 34, null, 36, null, null, null],
      [34, null, null, 31, 29, null, 26, null, 29, null, 31, null, 34, null, null, null],
      [32, null, null, 31, 29, null, 27, null, 31, null, 36, null, 34, null, null, null],
      [31, null, null, 29, 26, null, 23, null, 26, null, 29, null, 31, null, null, null],
    ],
    padChords: [
      [12, 15, 19, 26],
      [10, 14, 17, 22],
      [8, 12, 15, 20],
      [15, 19, 22, 26],
      [12, 15, 19, 27],
      [10, 14, 17, 24],
      [17, 20, 24, 29],
      [19, 23, 26, 31],
    ],
    kickSteps: [0, 6, 8, 12],
    snareSteps: [4, 12],
    hatSteps: [2, 6, 10, 14],
    bassWave: 'triangle',
    arpWave: 'triangle',
    leadWave: 'sawtooth',
    bassCutoff: 480,
    echoMix: 0.34,
  },

  // Rest rooms: intimate Eb Major9 antique music box sanctuary (8 bars)
  rest: {
    label: 'Safe Airlock',
    midiRoot: 51, // Eb3
    stepMs: 228,
    ambientCalm: true,
    barBassRoots: [0, -3, 5, -5, 0, 4, -3, -5],
    bassOffsets: [0, null, null, null, null, null, null, null, 7, null, null, null, null, null, null, null],
    arpOffsets: [12, null, null, 19, null, null, 26, null, null, null, 24, null, null, 19, null, null],
    leadOffsets: [24, null, null, null, null, null, 26, null, null, null, 19, null, null, null, 23, null],
    padChords: [
      [12, 16, 19, 26],
      [9, 12, 16, 23],
      [12, 17, 21, 24],
      [7, 14, 19, 23],
      [12, 16, 19, 23],
      [16, 19, 23, 28],
      [9, 12, 16, 21],
      [7, 12, 14, 19],
    ],
    kickSteps: [],
    snareSteps: [],
    hatSteps: [],
    bassWave: 'sine',
    arpWave: 'sine',
    leadWave: 'sine',
    bassCutoff: 210,
    echoMix: 0.62,
  },

  // Heart Shrine: sacred F# Phrygian-Lydian resonance
  heart: {
    label: 'The Sovereign Core',
    midiRoot: 42, // F#2
    stepMs: 218,
    ambientCalm: true,
    barBassRoots: [0, 1, 7, -4, 0, 5, 1, 7],
    bassOffsets: [0, null, null, null, null, null, 7, null, null, null, 12, null, null, null, null, null],
    arpOffsets: [19, null, null, 24, null, null, 25, null, null, null, 31, null, null, null, 24, null],
    leadOffsets: [24, null, null, null, 31, null, null, null, 25, null, null, null, 24, null, null, null],
    padChords: [
      [12, 19, 24, 26],
      [13, 20, 25, 29],
      [7, 14, 19, 26],
      [8, 15, 20, 24],
      [12, 19, 24, 31],
      [17, 21, 24, 29],
      [13, 19, 25, 29],
      [7, 14, 19, 23],
    ],
    kickSteps: [0],
    snareSteps: [],
    hatSteps: [],
    bassWave: 'sine',
    arpWave: 'sine',
    leadWave: 'triangle',
    bassCutoff: 240,
    echoMix: 0.68,
  },
};

export function sceneFromMusicCue(cue: string | null | undefined, fallbackZone: ZoneId): MusicScene {
  if (cue === 'menu' || cue === 'title') return 'title';
  if (cue === 'ending') return 'ending';
  if (cue === 'finale') return 'finale';
  if (cue === 'rest') return 'rest';
  if (cue === 'heart') return 'heart';
  return fallbackZone;
}

export function getBossMusicProfile(bossOverdrive = false): ComposedMusicProfile {
  return {
    label: bossOverdrive ? 'Sentinel Prime — Overdrive' : 'Sentinel Prime — Sovereign Core',
    midiRoot: 40, // E2 Phrygian dominant monolith
    stepMs: bossOverdrive ? 112 : 126,
    barBassRoots: [0, 1, 6, 7], // Tritone + Phrygian b2 tension!
    bassOffsets: [0, 0, 12, 0, 1, 0, 12, 0, 7, 7, 12, 6, 5, 3, 1, 0],
    arpOffsets: [24, 25, 31, 36, 25, 28, 31, 37, 24, 30, 31, 36, 25, 31, 34, 37],
    leadOffsets: [36, null, 37, 36, 30, null, 36, 37, 40, null, 37, 36, 31, 30, 25, 24],
    padChords: [
      [12, 13, 19, 24],
      [13, 16, 20, 25],
      [18, 22, 25, 30],
      [14, 19, 22, 25],
    ],
    kickSteps: [0, 3, 6, 8, 11, 14],
    snareSteps: [4, 10, 12, 15],
    hatSteps: [1, 2, 5, 7, 9, 11, 13, 15],
    bassWave: 'sawtooth',
    arpWave: 'triangle',
    leadWave: 'sawtooth',
    bassCutoff: bossOverdrive ? 920 : 700,
    echoMix: 0.3,
    ambientCalm: false,
  };
}

export function zoneMidiRoot(zone: ZoneId): number {
  return ZONES[zone].midiRoot;
}
