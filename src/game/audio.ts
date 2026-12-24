import { CutsceneMood, CutsceneSpeakerId, FootstepMaterial, ZONES, ZoneId } from './types';
import { cueTracks, type MusicManifest } from './audio/musicCues';
import {
  getBossMusicProfile,
  NAMED_MUSIC_PROFILES,
  sceneFromMusicCue,
  type ComposedMusicProfile,
  type MusicScene,
} from './audio/musicThemes';
import { footstepPatch, landPatch, playPatch, SFX, type PatchOptions, type SfxName, type SfxPatch } from './audio/sfxPatches';
import { WorldAmbience, type AudioFrame } from './audio/worldAmbience';
import { SoundBank } from './audio/looks/bank';
import { MATTER } from './audio/looks/matter';
import type { EffectName } from './audio/looks/effects';
import type { DrawnStyle } from './audio/looks/looks';
import { MOMENT_NAMES, MOMENTS, SHARED_GAP, type Moment } from './audio/looks/moments';
import { PASSAGE_SOUNDS, SIGNATURES, TURN_SOUNDS } from './audio/looks/passages';
import { LookSound, type EffectOptions } from './audio/looks/sound';
import { TRIMS } from './audio/looks/trims';
import type { GameStyle } from './style';
import { startDreamHum, type DreamHumVoice } from './audio/dreamHum';
import { startTeslaCurrent, type TeslaCurrentVoice } from './audio/teslaCurrent';
import {
  createSpaceImpulse,
  getSceneTimbre,
  makeWarmthCurve,
  playInstrumentNote,
  shardNoteHz,
  type PercussionStyle,
} from './audio/soundPalette';
import {
  playChatterBurst,
  playCombTwang,
  playDopplerSweep,
  playFormantVoice,
  playRingModVoice,
  playSubImpact,
  playWavefoldVoice,
} from './audio/enemyStudio';

export type { MusicScene } from './audio/musicThemes';

export interface CutsceneVoiceProfile {
  baseHz: number;
  wave: OscillatorType;
  overtoneWave: OscillatorType;
  overtoneMult: number;
  overtoneVol: number;
  keyClickHz: number;
  keyClickVol: number;
  glide: number;
  durSec: number;
}

const SPEAKER_VOICE_PROFILES: Record<CutsceneSpeakerId, CutsceneVoiceProfile> = {
  nova: {
    baseHz: 465,
    wave: 'triangle',
    overtoneWave: 'sine',
    overtoneMult: 2.0,
    overtoneVol: 0.04,
    keyClickHz: 2600,
    keyClickVol: 0.045,
    glide: 1.07,
    durSec: 0.052,
  },
  ai: {
    baseHz: 630,
    wave: 'sine',
    overtoneWave: 'sine',
    overtoneMult: 1.5,
    overtoneVol: 0.05,
    keyClickHz: 3400,
    keyClickVol: 0.055,
    glide: 1.02,
    durSec: 0.048,
  },
  sentinel: {
    baseHz: 146,
    wave: 'sawtooth',
    overtoneWave: 'square',
    overtoneMult: 0.5,
    overtoneVol: 0.055,
    keyClickHz: 1350,
    keyClickVol: 0.05,
    glide: 0.91,
    durSec: 0.068,
  },
  system: {
    baseHz: 510,
    wave: 'triangle',
    overtoneWave: 'sine',
    overtoneMult: 1.5,
    overtoneVol: 0.025,
    keyClickHz: 3200,
    keyClickVol: 0.036,
    glide: 1.0,
    durSec: 0.036,
  },
  // Perigee: the parasite voice cutting into Helios' channel — low, hollow, unstable.
  perigee: {
    baseHz: 220,
    wave: 'sine',
    overtoneWave: 'sawtooth',
    overtoneMult: 1.01,
    overtoneVol: 0.03,
    keyClickHz: 900,
    keyClickVol: 0.035,
    glide: 0.94,
    durSec: 0.07,
  },
  anselme: { baseHz: 196, wave: 'triangle', overtoneWave: 'sine', overtoneMult: 2, overtoneVol: 0.05, keyClickHz: 1500, keyClickVol: 0.02, glide: 0.96, durSec: 0.062 },
  miette: { baseHz: 720, wave: 'sine', overtoneWave: 'sine', overtoneMult: 1.5, overtoneVol: 0.02, keyClickHz: 1500, keyClickVol: 0.02, glide: 1.03, durSec: 0.034 },
  pelagie: { baseHz: 392, wave: 'triangle', overtoneWave: 'sine', overtoneMult: 2, overtoneVol: 0.05, keyClickHz: 1500, keyClickVol: 0.02, glide: 1.05, durSec: 0.05 },
  falot: { baseHz: 131, wave: 'sawtooth', overtoneWave: 'triangle', overtoneMult: 2, overtoneVol: 0.03, keyClickHz: 1500, keyClickVol: 0.02, glide: 0.94, durSec: 0.06 },
  colleur: { baseHz: 98, wave: 'triangle', overtoneWave: 'sine', overtoneMult: 1.5, overtoneVol: 0.03, keyClickHz: 1500, keyClickVol: 0.02, glide: 0.9, durSec: 0.08 },
  suzanne: { baseHz: 330, wave: 'sine', overtoneWave: 'triangle', overtoneMult: 2, overtoneVol: 0.03, keyClickHz: 1500, keyClickVol: 0.02, glide: 0.99, durSec: 0.06 },
  // Echo: old recordings (unit logs, Dr Varan) — muffled and wavering.
  echo: {
    baseHz: 400,
    wave: 'triangle',
    overtoneWave: 'square',
    overtoneMult: 2,
    overtoneVol: 0.02,
    keyClickHz: 1800,
    keyClickVol: 0.04,
    glide: 0.97,
    durSec: 0.06,
  },
};

const MOOD_VOICE_MOD: Record<CutsceneMood, { pitchMult: number; volMult: number; glitchNoise: number }> = {
  calm: { pitchMult: 1.0, volMult: 1.0, glitchNoise: 0 },
  alert: { pitchMult: 1.15, volMult: 1.12, glitchNoise: 0.015 },
  corrupted: { pitchMult: 0.94, volMult: 1.08, glitchNoise: 0.045 },
};

const DIALOGUE_SCALE_SEMITONES = [0, 2, 3, 5, 7, 10, 12];

/** Returns effective voice & keystroke profile for a cutscene speaker and mood */
export function getCutsceneVoiceProfile(
  speaker: CutsceneSpeakerId,
  mood: CutsceneMood = 'calm'
): CutsceneVoiceProfile & { moodPitchMult: number; volMult: number; glitchNoise: number } {
  const base = SPEAKER_VOICE_PROFILES[speaker] ?? SPEAKER_VOICE_PROFILES.nova;
  const mod = MOOD_VOICE_MOD[mood] ?? MOOD_VOICE_MOD.calm;
  return {
    ...base,
    moodPitchMult: mod.pitchMult,
    volMult: mod.volMult,
    glitchNoise: mod.glitchNoise,
  };
}

/** Computes pitch ratio and cadence pause in ms for a single typed dialogue character */
export function computeDialogueCharAudio(
  char: string,
  charIndex: number,
  speaker: CutsceneSpeakerId,
  mood: CutsceneMood = 'calm'
): { silent: boolean; isSoftPunct: boolean; freqHz: number; pauseMs: number } {
  if (!char || /\s/.test(char)) {
    return { silent: true, isSoftPunct: false, freqHz: 0, pauseMs: 10 };
  }
  const prof = getCutsceneVoiceProfile(speaker, mood);
  const base = prof.baseHz * prof.moodPitchMult;

  if (char === ',' || char === ';' || char === ':' || char === '-' || char === '—') {
    return { silent: false, isSoftPunct: true, freqHz: base * 0.72, pauseMs: 70 };
  }
  if (char === '.' || char === '!' || char === '?') {
    const mult = char === '?' ? 1.34 : char === '!' ? 1.26 : 0.9;
    return { silent: false, isSoftPunct: false, freqHz: base * mult, pauseMs: 150 };
  }

  const code = char.charCodeAt(0);
  const semi = DIALOGUE_SCALE_SEMITONES[(code + charIndex * 3) % DIALOGUE_SCALE_SEMITONES.length];
  const isVowel = /[aeiouyàâäéèêëîïôöùûü]/i.test(char);
  const vowelLift = isVowel ? 1.06 : 1.0;
  const semiMult = Math.pow(2, semi / 12);
  const jitter =
    mood === 'corrupted'
      ? 0.88 + ((code * 19 + charIndex * 31) % 25) * 0.01
      : 0.97 + ((charIndex * 13) % 7) * 0.01;
  return {
    silent: false,
    isSoftPunct: false,
    freqHz: base * semiMult * vowelLift * jitter,
    pauseMs: 14,
  };
}

const AUDIO_SETTINGS_KEY = 'gravity_protocol_audio_v1';

export interface AudioSettings {
  /** Master volume, 0 … 1. */
  masterVolume?: number;
  musicVolume: number;
  /** 0 … 2: above 1 the effects are compressed louder. */
  sfxVolume: number;
  /** Dialogue voices, 0 … 1. */
  voiceVolume: number;
}

const DEFAULT_MASTER_VOLUME = 1.0;
const DEFAULT_VOICE_VOLUME = 0.5;

export const clampSfxVolume = (v: number) => Math.max(0, Math.min(2, v));

export function loadAudioSettings(): AudioSettings {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(AUDIO_SETTINGS_KEY);
      if (raw) {
        const p = JSON.parse(raw) as Partial<AudioSettings>;
        return {
          masterVolume: typeof p.masterVolume === 'number' ? Math.max(0, Math.min(1, p.masterVolume)) : DEFAULT_MASTER_VOLUME,
          musicVolume: typeof p.musicVolume === 'number' ? Math.max(0, Math.min(1, p.musicVolume)) : 0.78,
          sfxVolume: typeof p.sfxVolume === 'number' ? clampSfxVolume(p.sfxVolume) : 0.85,
          voiceVolume: typeof p.voiceVolume === 'number' ? Math.max(0, Math.min(1, p.voiceVolume)) : DEFAULT_VOICE_VOLUME,
        };
      }
    }
  } catch {
    // Ignore storage errors
  }
  return {
    masterVolume: DEFAULT_MASTER_VOLUME,
    musicVolume: 0.78,
    sfxVolume: 0.85,
    voiceVolume: DEFAULT_VOICE_VOLUME,
  };
}

export function saveAudioSettings(settings: AudioSettings): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(
        AUDIO_SETTINGS_KEY,
        JSON.stringify({
          masterVolume: Math.max(0, Math.min(1, settings.masterVolume ?? DEFAULT_MASTER_VOLUME)),
          musicVolume: Math.max(0, Math.min(1, settings.musicVolume)),
          sfxVolume: clampSfxVolume(settings.sfxVolume),
          voiceVolume: Math.max(0, Math.min(1, settings.voiceVolume)),
        })
      );
    }
  } catch {
    // Ignore storage quota errors
  }
}

export interface BiomeMusicProfile {
  label: string;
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
  bassWave: OscillatorType;
  arpWave: OscillatorType;
  leadWave: OscillatorType;
  bassCutoff: number;
  echoMix: number;
  ambientCalm?: boolean;
  epic?: boolean;
  /** Optional tempo override (ms per 16th step) so calm/grand OSTs breathe naturally. */
  stepMsOverride?: number;
  /** Optional bar indices where drums & brass swells are active (rests on other bars for true OST progression). */
  kickBars?: ReadonlyArray<number>;
  snareBars?: ReadonlyArray<number>;
  hatBars?: ReadonlyArray<number>;
  swellBars?: ReadonlyArray<number>;
}

const BASE_BIOME_PROFILES: Record<Exclude<ZoneId, 6 | 7>, Omit<BiomeMusicProfile, 'stepMs'>> = {
  // 0: THE FALL — Calm nocturnal A minor ambient piano/celesta drift (8 evolving bars, ~25s cycle)
  0: {
    label: 'Subterranean Echo',
    ambientCalm: true,
    barBassRoots: [0, -4, 5, 7, 0, -2, -4, 7],
    bassOffsets: [0, null, null, null, null, null, 7, null, null, null, null, null, 12, null, null, null],
    bassPhrases: [
      [0, null, null, null, null, null, 7, null, null, null, null, null, 12, null, null, null],
      [0, null, null, null, null, null, null, null, 7, null, null, null, null, null, 4, null],
      [0, null, null, null, null, null, 7, null, null, null, 12, null, null, null, null, null],
      [0, null, null, null, null, null, null, null, 7, null, null, null, 5, null, null, null],
      [0, null, null, null, 7, null, null, null, 12, null, null, null, null, null, 7, null],
      [0, null, null, null, null, null, 7, null, null, null, null, null, 12, null, null, null],
      [0, null, null, null, null, null, 4, null, null, null, 7, null, null, null, null, null],
      [0, null, null, null, null, null, null, null, 7, null, null, null, null, null, null, null],
    ],
    arpOffsets: [12, null, null, 19, null, null, 24, null, null, null, 27, null, null, null, 19, null],
    arpPhrases: [
      [12, null, null, 19, null, null, 24, null, null, null, 27, null, null, null, 19, null],
      [15, null, null, null, 20, null, null, null, 24, null, null, 27, null, null, null, null],
      [17, null, null, 20, null, null, null, null, 24, null, null, null, 31, null, null, null],
      [14, null, null, null, 19, null, null, null, 22, null, null, null, 26, null, null, null],
      [12, null, null, 19, null, null, 26, null, null, null, 24, null, null, 22, null, null],
      [10, null, null, null, 19, null, null, null, 24, null, null, null, 26, null, null, null],
      [15, null, null, 20, null, null, 24, null, null, null, 31, null, null, null, 24, null],
      [14, null, null, null, 19, null, null, null, 24, null, null, null, 19, null, null, null],
    ],
    leadOffsets: [24, null, null, null, null, null, 27, null, null, null, 26, null, null, null, null, null],
    leadPhrases: [
      [24, null, null, null, null, null, 27, null, null, null, 26, null, null, null, null, null],
      [null, null, 24, null, null, null, null, null, 20, null, null, null, 22, null, null, null],
      [24, null, null, null, 29, null, null, null, 27, null, null, null, 26, null, null, null],
      [22, null, null, null, null, null, 19, null, null, null, null, null, null, null, null, null],
      [null, null, 27, null, null, null, 31, null, null, null, 29, null, null, null, 27, null],
      [26, null, null, null, null, null, 24, null, null, null, 22, null, null, null, null, null],
      [24, null, null, null, 27, null, null, null, 31, null, null, null, 29, null, null, null],
      [26, null, null, null, null, null, 24, null, null, null, null, null, null, null, null, null],
    ],
    padChords: [
      [12, 15, 19, 26],
      [8, 12, 15, 19],
      [5, 8, 12, 19],
      [7, 10, 14, 19],
      [12, 15, 19, 22],
      [10, 14, 19, 22],
      [8, 12, 15, 22],
      [7, 12, 14, 19],
    ],
    kickSteps: [0],
    snareSteps: [],
    hatSteps: [8],
    bassWave: 'sine',
    arpWave: 'sine',
    leadWave: 'triangle',
    bassCutoff: 260,
    echoMix: 0.44,
  },

  // 1: GRAVITY LAB — Slow weightless B Dorian ambient lab drift (8 evolving bars)
  1: {
    label: 'Inversion Lab',
    ambientCalm: true,
    barBassRoots: [0, 5, -2, 7, 0, 3, 5, -2],
    bassOffsets: [0, null, null, null, null, null, null, null, 7, null, null, null, null, null, 12, null],
    bassPhrases: [
      [0, null, null, null, null, null, null, null, 7, null, null, null, null, null, 12, null],
      [0, null, null, null, null, null, 7, null, null, null, null, null, 12, null, null, null],
      [0, null, null, null, null, null, null, null, 7, null, null, null, 4, null, null, null],
      [0, null, null, null, 7, null, null, null, null, null, 12, null, null, null, null, null],
      [0, null, null, null, null, null, 7, null, null, null, null, null, 12, null, 7, null],
      [0, null, null, null, null, null, null, null, 7, null, null, null, null, null, null, null],
      [0, null, null, null, 7, null, null, null, 12, null, null, null, null, null, 7, null],
      [0, null, null, null, null, null, null, null, 7, null, null, null, null, null, null, null],
    ],
    arpOffsets: [19, null, null, null, 24, null, null, null, 27, null, null, null, 26, null, null, null],
    arpPhrases: [
      [19, null, null, null, 24, null, null, null, 27, null, null, null, 26, null, null, null],
      [21, null, null, null, 24, null, null, 29, null, null, null, null, 24, null, null, null],
      [17, null, null, null, 22, null, null, null, 26, null, null, null, 29, null, null, null],
      [19, null, null, null, 22, null, null, null, 26, null, null, null, null, null, null, null],
      [19, null, null, 24, null, null, 27, null, null, null, 31, null, null, null, 26, null],
      [22, null, null, null, 27, null, null, null, 31, null, null, null, 26, null, null, null],
      [21, null, null, null, 24, null, null, null, 29, null, null, 27, null, null, null, null],
      [19, null, null, null, 22, null, null, null, 26, null, null, null, 24, null, null, null],
    ],
    leadOffsets: [null, null, 27, null, null, null, null, null, 31, null, null, null, 29, null, null, null],
    leadPhrases: [
      [null, null, 27, null, null, null, null, null, 31, null, null, null, 29, null, null, null],
      [24, null, null, null, null, null, 26, null, null, null, 27, null, null, null, null, null],
      [null, null, 29, null, null, null, 26, null, null, null, 24, null, null, null, null, null],
      [26, null, null, null, null, null, null, null, 22, null, null, null, 24, null, null, null],
      [27, null, null, null, null, null, 31, null, null, null, 34, null, null, null, 31, null],
      [29, null, null, null, 27, null, null, null, 26, null, null, null, null, null, null, null],
      [null, null, 24, null, null, null, 29, null, null, null, 27, null, null, null, 26, null],
      [24, null, null, null, null, null, null, null, 22, null, null, null, null, null, null, null],
    ],
    padChords: [
      [12, 15, 19, 22],
      [12, 17, 21, 24],
      [10, 14, 17, 22],
      [7, 10, 14, 19],
      [12, 15, 19, 26],
      [15, 19, 22, 26],
      [17, 21, 24, 27],
      [10, 14, 19, 22],
    ],
    kickSteps: [0, 10],
    snareSteps: [],
    hatSteps: [4, 12],
    bassWave: 'triangle',
    arpWave: 'sine',
    leadWave: 'sine',
    bassCutoff: 290,
    echoMix: 0.42,
  },

  // 2: FROZEN SECTOR — Ethereal Gmaj7 crystal glass meditation (8 evolving bars)
  2: {
    label: 'Cryo Nocturne',
    ambientCalm: true,
    barBassRoots: [0, -3, 5, 7, 0, 9, 5, 2],
    bassOffsets: [0, null, null, null, null, null, null, null, null, null, 7, null, null, null, null, null],
    bassPhrases: [
      [0, null, null, null, null, null, null, null, null, null, 7, null, null, null, null, null],
      [0, null, null, null, null, null, null, null, 7, null, null, null, null, null, 12, null],
      [0, null, null, null, null, null, 7, null, null, null, null, null, null, null, null, null],
      [0, null, null, null, null, null, null, null, 7, null, null, null, null, null, null, null],
      [0, null, null, null, null, null, 7, null, null, null, 12, null, null, null, null, null],
      [0, null, null, null, null, null, null, null, 7, null, null, null, null, null, null, null],
      [0, null, null, null, null, null, 4, null, null, null, 7, null, null, null, null, null],
      [0, null, null, null, null, null, null, null, null, null, 7, null, null, null, null, null],
    ],
    arpOffsets: [24, null, null, null, 31, null, null, null, 35, null, null, null, 38, null, null, null],
    arpPhrases: [
      [24, null, null, null, 31, null, null, null, 35, null, null, null, 38, null, null, null],
      [23, null, null, null, 28, null, null, null, 35, null, null, null, 31, null, null, null],
      [24, null, null, 28, null, null, null, null, 33, null, null, null, 35, null, null, null],
      [26, null, null, null, 31, null, null, null, 33, null, null, null, 38, null, null, null],
      [24, null, null, null, 31, null, null, 36, null, null, null, null, 35, null, null, null],
      [23, null, null, null, 28, null, null, null, 36, null, null, null, 31, null, null, null],
      [24, null, null, null, 29, null, null, null, 33, null, null, null, 36, null, null, null],
      [26, null, null, null, 31, null, null, null, 35, null, null, null, null, null, null, null],
    ],
    leadOffsets: [36, null, null, null, null, null, 35, null, null, null, null, null, 31, null, null, null],
    leadPhrases: [
      [36, null, null, null, null, null, 35, null, null, null, null, null, 31, null, null, null],
      [null, null, 35, null, null, null, null, null, 31, null, null, null, 28, null, null, null],
      [29, null, null, null, null, null, 31, null, null, null, 35, null, null, null, null, null],
      [33, null, null, null, null, null, 31, null, null, null, null, null, null, null, null, null],
      [null, null, 35, null, null, null, 38, null, null, null, 36, null, null, null, 35, null],
      [31, null, null, null, null, null, 28, null, null, null, null, null, 31, null, null, null],
      [33, null, null, null, 36, null, null, null, 35, null, null, null, 31, null, null, null],
      [33, null, null, null, null, null, 31, null, null, null, null, null, null, null, null, null],
    ],
    padChords: [
      [12, 16, 19, 23],
      [9, 12, 16, 23],
      [12, 17, 21, 23],
      [14, 19, 21, 26],
      [12, 16, 19, 26],
      [9, 14, 16, 23],
      [12, 16, 17, 24],
      [14, 17, 21, 24],
    ],
    kickSteps: [0],
    snareSteps: [],
    hatSteps: [],
    bassWave: 'sine',
    arpWave: 'sine',
    leadWave: 'sine',
    bassCutoff: 240,
    echoMix: 0.48,
  },

  // 3: MAGNETIC CORE — Deep warm F minor resonant pulse (calm low glow, 8 evolving bars)
  3: {
    label: 'Thermal Induction',
    ambientCalm: true,
    barBassRoots: [0, -4, 3, -2, 0, 5, -4, 7],
    bassOffsets: [0, null, null, null, 0, null, null, null, 7, null, null, null, null, null, 5, null],
    bassPhrases: [
      [0, null, null, null, 0, null, null, null, 7, null, null, null, null, null, 5, null],
      [0, null, null, null, null, null, 7, null, null, null, 12, null, null, null, null, null],
      [0, null, null, null, null, null, null, null, 7, null, null, null, 3, null, null, null],
      [0, null, null, null, 7, null, null, null, null, null, 12, null, null, null, 7, null],
      [0, null, null, null, 0, null, null, null, 7, null, null, null, 12, null, null, null],
      [0, null, null, null, null, null, 7, null, null, null, null, null, 5, null, null, null],
      [0, null, null, null, 4, null, null, null, 7, null, null, null, null, null, null, null],
      [0, null, null, null, null, null, null, null, 7, null, null, null, null, null, null, null],
    ],
    arpOffsets: [12, null, null, null, 19, null, null, null, 24, null, null, null, 22, null, null, null],
    arpPhrases: [
      [12, null, null, null, 19, null, null, null, 24, null, null, null, 22, null, null, null],
      [15, null, null, null, 20, null, null, null, 27, null, null, null, 24, null, null, null],
      [15, null, null, 19, null, null, 26, null, null, null, 22, null, null, null, null, null],
      [14, null, null, null, 19, null, null, null, 22, null, null, null, 26, null, null, null],
      [12, null, null, null, 19, null, null, 26, null, null, null, null, 24, null, null, null],
      [17, null, null, null, 20, null, null, null, 24, null, null, null, 27, null, null, null],
      [15, null, null, null, 20, null, null, null, 22, null, null, null, 27, null, null, null],
      [14, null, null, null, 19, null, null, null, 24, null, null, null, 19, null, null, null],
    ],
    leadOffsets: [24, null, null, null, null, null, 26, null, null, null, 27, null, null, null, 24, null],
    leadPhrases: [
      [24, null, null, null, null, null, 26, null, null, null, 27, null, null, null, 24, null],
      [null, null, 27, null, null, null, null, null, 26, null, null, null, 24, null, null, null],
      [22, null, null, null, 24, null, null, null, 27, null, null, null, 26, null, null, null],
      [22, null, null, null, null, null, 19, null, null, null, null, null, null, null, null, null],
      [24, null, null, null, 27, null, null, null, 31, null, null, null, 29, null, null, null],
      [27, null, null, null, null, null, 26, null, null, null, 24, null, null, null, null, null],
      [null, null, 22, null, null, null, 24, null, null, null, 27, null, null, null, 26, null],
      [24, null, null, null, null, null, 19, null, null, null, null, null, null, null, null, null],
    ],
    padChords: [
      [12, 15, 19, 22],
      [8, 12, 15, 19],
      [15, 19, 22, 26],
      [10, 14, 19, 22],
      [12, 15, 19, 26],
      [17, 20, 24, 27],
      [8, 12, 15, 22],
      [7, 12, 14, 19],
    ],
    kickSteps: [0, 8],
    snareSteps: [],
    hatSteps: [4, 12],
    bassWave: 'triangle',
    arpWave: 'sine',
    leadWave: 'triangle',
    bassCutoff: 310,
    echoMix: 0.38,
  },

  // 4: ZERO POINT — Serene Orbital Dock drift in Cmaj7 (8 evolving bars)
  4: {
    label: 'Orbital Horizon',
    ambientCalm: true,
    barBassRoots: [0, 7, -3, 5, 0, 4, 5, 7],
    bassOffsets: [0, null, null, null, null, null, 7, null, null, null, 12, null, null, null, 7, null],
    bassPhrases: [
      [0, null, null, null, null, null, 7, null, null, null, 12, null, null, null, 7, null],
      [0, null, null, null, null, null, null, null, 7, null, null, null, 12, null, null, null],
      [0, null, null, null, 7, null, null, null, 12, null, null, null, null, null, null, null],
      [0, null, null, null, null, null, 7, null, null, null, null, null, 12, null, null, null],
      [0, null, null, null, null, null, 7, null, 12, null, null, null, null, null, 7, null],
      [0, null, null, null, null, null, null, null, 7, null, null, null, null, null, null, null],
      [0, null, null, null, 7, null, null, null, null, null, 12, null, null, null, null, null],
      [0, null, null, null, null, null, 7, null, null, null, null, null, null, null, null, null],
    ],
    arpOffsets: [24, null, null, 28, null, null, 31, null, null, null, 35, null, null, null, 31, null],
    arpPhrases: [
      [24, null, null, 28, null, null, 31, null, null, null, 35, null, null, null, 31, null],
      [26, null, null, null, 31, null, null, null, 35, null, null, null, 38, null, null, null],
      [24, null, null, null, 28, null, null, 33, null, null, null, null, 36, null, null, null],
      [24, null, null, null, 29, null, null, null, 33, null, null, null, 36, null, null, null],
      [24, null, null, 28, null, null, 31, null, null, null, 38, null, null, null, 35, null],
      [28, null, null, null, 31, null, null, null, 35, null, null, null, 40, null, null, null],
      [29, null, null, null, 33, null, null, null, 36, null, null, null, 40, null, null, null],
      [26, null, null, null, 31, null, null, null, 35, null, null, null, 31, null, null, null],
    ],
    leadOffsets: [36, null, null, null, null, null, 35, null, null, null, null, null, 31, null, null, null],
    leadPhrases: [
      [36, null, null, null, null, null, 35, null, null, null, null, null, 31, null, null, null],
      [null, null, 31, null, null, null, 33, null, null, null, 35, null, null, null, null, null],
      [36, null, null, null, null, null, 33, null, null, null, null, null, 28, null, null, null],
      [29, null, null, null, 33, null, null, null, 31, null, null, null, null, null, null, null],
      [null, null, 36, null, null, null, 38, null, null, null, 40, null, null, null, 38, null],
      [36, null, null, null, null, null, 35, null, null, null, 31, null, null, null, null, null],
      [33, null, null, null, 36, null, null, null, 35, null, null, null, 31, null, null, null],
      [35, null, null, null, null, null, 36, null, null, null, null, null, null, null, null, null],
    ],
    padChords: [
      [12, 16, 19, 23],
      [14, 19, 23, 26],
      [12, 16, 21, 24],
      [12, 17, 21, 24],
      [12, 16, 19, 26],
      [16, 19, 23, 28],
      [17, 21, 24, 28],
      [14, 17, 19, 23],
    ],
    kickSteps: [0, 8],
    snareSteps: [],
    hatSteps: [4, 12],
    bassWave: 'triangle',
    arpWave: 'sine',
    leadWave: 'sine',
    bassCutoff: 300,
    echoMix: 0.44,
  },

  // 5: THE COLLAPSE — Solemn E minor deep space requiem (8 evolving bars)
  5: {
    label: 'The Collapse Spire',
    ambientCalm: true,
    barBassRoots: [0, -4, 5, 7, 0, -2, 3, 7],
    bassOffsets: [0, null, null, null, null, null, 7, null, null, null, null, null, 5, null, null, null],
    bassPhrases: [
      [0, null, null, null, null, null, 7, null, null, null, null, null, 5, null, null, null],
      [0, null, null, null, null, null, null, null, 7, null, null, null, null, null, 4, null],
      [0, null, null, null, 7, null, null, null, null, null, 12, null, null, null, null, null],
      [0, null, null, null, null, null, 7, null, null, null, null, null, 5, null, null, null],
      [0, null, null, null, null, null, 7, null, 12, null, null, null, null, null, 7, null],
      [0, null, null, null, null, null, null, null, 7, null, null, null, null, null, null, null],
      [0, null, null, null, 7, null, null, null, null, null, 12, null, null, null, 7, null],
      [0, null, null, null, null, null, null, null, 7, null, null, null, null, null, null, null],
    ],
    arpOffsets: [19, null, null, null, 24, null, null, null, 27, null, null, null, 26, null, null, null],
    arpPhrases: [
      [19, null, null, null, 24, null, null, null, 27, null, null, null, 26, null, null, null],
      [15, null, null, null, 20, null, null, null, 24, null, null, null, 27, null, null, null],
      [17, null, null, null, 20, null, null, null, 24, null, null, null, 29, null, null, null],
      [14, null, null, null, 19, null, null, null, 22, null, null, null, 26, null, null, null],
      [19, null, null, 24, null, null, 27, null, null, null, 31, null, null, null, 26, null],
      [17, null, null, null, 22, null, null, null, 26, null, null, null, 29, null, null, null],
      [15, null, null, null, 22, null, null, null, 26, null, null, null, 31, null, null, null],
      [14, null, null, null, 19, null, null, null, 24, null, null, null, 19, null, null, null],
    ],
    leadOffsets: [24, null, null, null, null, null, 27, null, null, null, 26, null, null, null, 24, null],
    leadPhrases: [
      [24, null, null, null, null, null, 27, null, null, null, 26, null, null, null, 24, null],
      [null, null, 20, null, null, null, 24, null, null, null, 27, null, null, null, null, null],
      [29, null, null, null, null, null, 27, null, null, null, 26, null, null, null, 24, null],
      [22, null, null, null, null, null, 19, null, null, null, null, null, null, null, null, null],
      [null, null, 27, null, null, null, 31, null, null, null, 32, null, null, null, 31, null],
      [29, null, null, null, null, null, 27, null, null, null, 26, null, null, null, null, null],
      [24, null, null, null, 27, null, null, null, 31, null, null, null, 27, null, null, null],
      [26, null, null, null, null, null, 24, null, null, null, null, null, null, null, null, null],
    ],
    padChords: [
      [12, 15, 19, 22],
      [8, 12, 15, 19],
      [5, 8, 12, 19],
      [7, 10, 14, 19],
      [12, 15, 19, 26],
      [10, 14, 19, 22],
      [15, 19, 22, 26],
      [7, 12, 14, 19],
    ],
    kickSteps: [0, 8],
    snareSteps: [],
    hatSteps: [4, 12],
    bassWave: 'triangle',
    arpWave: 'sine',
    leadWave: 'triangle',
    bassCutoff: 320,
    echoMix: 0.42,
  },

  // 8: SOLAR GLASSHOUSE — 16-bar sacred cinematic D Dorian/minor OST (~49s full arc, zero piercing highs)
  // Intro (0-3): Dm9 → Bbmaj7 → C6 → A7sus4 (hushed choir & piano awakening, no drums)
  // Theme A (4-7): Dm → Gm9 → Fmaj7 → C6 (lyrical melody sings, gentle pulse enters)
  // Bridge (8-11): Bbmaj7 → C → Am7 → Dm9 (hopeful lift & counter-melody dialogue)
  // Climax & Resolve (12-15): Gm9 → A7sus4 → Bbmaj7 → Dm9 (grand warmth, tender release)
  // midiRoot = 50 (D3): melody stays between +12 (D4=293Hz) and +26 (E5=659Hz).
  8: {
    label: 'Solar Requiem',
    epic: true,
    stepMsOverride: 192,
    barBassRoots: [0, -4, -2, 7, 0, 5, 3, -2, -4, -2, 7, 0, 5, 7, -4, 0],
    bassOffsets: [0, null, null, null, 7, null, null, null, 0, null, null, null, 5, null, null, null],
    bassPhrases: [
      // Intro (gentle breathing roots)
      [0, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [0, null, null, null, null, null, null, null, 7, null, null, null, null, null, null, null],
      [0, null, null, null, null, null, 7, null, null, null, null, null, null, null, null, null],
      [0, null, null, null, null, null, 7, null, 12, null, null, null, null, null, 7, null],
      // Theme A (warm steady support)
      [0, null, null, null, 7, null, null, null, 0, null, null, null, 12, null, 7, null],
      [0, null, null, null, 7, null, null, null, 10, null, null, null, 7, null, 5, null],
      [0, null, null, null, 7, null, null, null, 12, null, null, null, 7, null, 4, null],
      [0, null, null, null, 7, null, null, null, 5, null, null, null, 7, null, 10, null],
      // Bridge (flowing ascending motion)
      [0, null, null, 7, null, null, 12, null, 7, null, null, null, 5, null, null, null],
      [0, null, null, 4, null, null, 7, null, 12, null, null, null, 7, null, null, null],
      [0, null, null, 7, null, null, 12, null, 10, null, null, null, 7, null, 3, null],
      [0, null, null, null, 7, null, null, null, 12, null, null, null, 7, null, 5, null],
      // Climax & gentle resolve
      [0, null, 7, null, 12, null, null, null, 12, null, 7, null, 5, null, 3, null],
      [0, null, 7, null, 12, null, 7, null, 7, null, 12, null, 7, null, 5, null],
      [0, null, null, null, 7, null, null, null, 12, null, null, null, 7, null, null, null],
      [0, null, null, null, null, null, 7, null, 0, null, null, null, null, null, null, null],
    ],
    arpOffsets: [12, null, null, 19, null, null, 15, null, 12, null, null, 19, null, null, 14, null],
    arpPhrases: [
      // Intro (delicate cathedral harp)
      [12, null, null, null, 19, null, null, null, 15, null, null, null, 14, null, null, null],
      [8, null, null, null, 15, null, null, null, 12, null, null, null, 19, null, null, null],
      [10, null, null, null, 14, null, null, null, 19, null, null, null, 14, null, null, null],
      [12, null, null, 19, null, null, 17, null, 14, null, null, 12, null, null, 10, null],
      // Theme A (flowing 8th pulse)
      [12, null, 15, null, 19, null, 22, null, 19, null, 15, null, 14, null, 12, null],
      [10, null, 14, null, 17, null, 21, null, 17, null, 14, null, 12, null, 10, null],
      [8, null, 12, null, 15, null, 19, null, 15, null, 12, null, 10, null, 12, null],
      [10, null, 14, null, 19, null, 22, null, 19, null, 17, null, 14, null, null, null],
      // Bridge (lifted breathing arps)
      [8, null, null, 12, 15, null, null, 19, 15, null, null, 12, 10, null, null, null],
      [10, null, null, 14, 17, null, null, 22, 19, null, null, 17, 14, null, null, null],
      [7, null, null, 12, 15, null, null, 19, 17, null, null, 15, 14, null, null, null],
      [12, null, 15, null, 19, null, 24, null, 22, null, 19, null, 17, null, 14, null],
      // Climax & tender close
      [12, null, 17, null, 19, null, 22, null, 24, null, 22, null, 19, null, 17, null],
      [14, null, 17, null, 19, null, 24, null, 22, null, 19, null, 17, null, 14, null],
      [8, null, null, null, 12, null, null, null, 15, null, null, null, 12, null, null, null],
      [12, null, null, null, 19, null, null, null, 12, null, null, null, null, null, null, null],
    ],
    leadOffsets: [19, null, null, null, null, null, 22, null, 21, null, null, null, 19, null, null, null],
    leadPhrases: [
      // Intro: quiet solitary piano motif
      [null, null, null, null, null, null, null, null, 19, null, null, null, 17, null, null, null],
      [15, null, null, null, null, null, 17, null, 19, null, null, null, null, null, null, null],
      [null, null, 14, null, null, null, 17, null, 19, null, null, null, 22, null, null, null],
      [21, null, null, null, 19, null, null, null, 17, null, null, null, 14, null, null, null],
      // Theme A: noble memorable D Dorian melody
      [19, null, null, 22, 24, null, null, null, 22, null, null, 19, 17, null, null, null],
      [17, null, null, 19, 22, null, null, null, 24, null, null, 22, 21, null, null, null],
      [19, null, null, 17, 15, null, null, 17, 19, null, null, null, 22, null, null, null],
      [21, null, null, null, 19, null, 17, null, 14, null, null, null, null, null, null, null],
      // Bridge: warm rising hope
      [22, null, null, null, 24, null, null, 26, 24, null, null, null, 22, null, 19, null],
      [24, null, null, null, 26, null, null, 24, 22, null, null, null, 19, null, null, null],
      [22, null, null, 24, 26, null, null, null, 24, null, 22, null, 21, null, null, null],
      [19, null, null, null, 22, null, null, null, 24, null, null, 22, 19, null, null, null],
      // Climax & poignant return
      [26, null, null, null, 24, null, null, 22, 24, null, null, null, 26, null, 24, null],
      [24, null, null, 22, 21, null, null, null, 19, null, null, 17, 19, null, null, null],
      [22, null, null, null, 19, null, null, null, 17, null, null, null, 15, null, null, null],
      [14, null, null, null, 12, null, null, null, null, null, null, null, null, null, null, null],
    ],
    counterPhrases: [
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, 12, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, 14, null, null, null, null, null, null, null],
      [12, null, null, null, null, null, null, null, 10, null, null, null, null, null, null, null],
      [12, null, null, null, null, null, null, null, 14, null, null, null, null, null, null, null],
      [10, null, null, null, null, null, null, null, 12, null, null, null, null, null, null, null],
      [12, null, null, null, null, null, null, null, 10, null, null, null, null, null, null, null],
      [14, null, null, null, 12, null, null, null, 10, null, null, null, null, null, null, null],
      [15, null, null, null, null, null, 14, null, 12, null, null, null, null, null, null, null],
      [14, null, null, null, null, null, 17, null, 15, null, null, null, null, null, null, null],
      [12, null, null, null, 15, null, null, null, 14, null, null, null, 12, null, null, null],
      [14, null, null, null, 15, null, null, null, 17, null, null, null, 14, null, null, null],
      [17, null, null, null, 15, null, null, null, 14, null, null, null, 17, null, null, null],
      [15, null, null, null, 14, null, null, null, 12, null, null, null, 14, null, null, null],
      [12, null, null, null, null, null, null, null, 10, null, null, null, null, null, null, null],
      [12, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
    ],
    padChords: [
      [0, 7, 12, 15],  // Dm (warm low)
      [-4, 3, 8, 12],  // Bbmaj7
      [-2, 5, 10, 14], // C6
      [-5, 2, 7, 10],  // A7sus4
      [0, 7, 12, 14],  // Dm9
      [5, 8, 12, 17],  // Gm9
      [3, 7, 10, 15],  // Fmaj7
      [-2, 5, 10, 14], // C
      [-4, 3, 8, 12],  // Bbmaj7
      [-2, 5, 10, 14], // C
      [-5, 0, 7, 12],  // Am7
      [0, 7, 12, 15],  // Dm9
      [5, 8, 12, 17],  // Gm9
      [-5, 2, 7, 14],  // A7sus4
      [-4, 3, 8, 12],  // Bbmaj7
      [0, 7, 12, 14],  // Dm9 resolve
    ],
    kickSteps: [0, 8],
    snareSteps: [12],
    hatSteps: [4, 12],
    kickBars: [4, 5, 6, 7, 8, 10, 12, 13],
    snareBars: [5, 7, 12, 13],
    hatBars: [4, 5, 6, 7, 12, 13],
    swellBars: [4, 6, 8, 12, 13],
    bassWave: 'sine',
    arpWave: 'sine',
    leadWave: 'triangle',
    bassCutoff: 340,
    echoMix: 0.44,
  },

  // 9: BIO-ABYSS — Mysterious yet epic F# Dorian oceanic symphony (8 evolving bars)
  // Progression: F#m9 → Dmaj7 → E6 → F#m → Bm9 → Dmaj7 → C#7sus4 → F#m
  9: {
    label: 'Trench Ascent',
    epic: true,
    barBassRoots: [0, -4, -2, 0, 5, -4, 7, 0],
    bassOffsets: [0, null, null, 7, null, null, 12, null, 0, null, null, 7, null, null, 5, null],
    bassPhrases: [
      [0, null, null, 7, null, null, 12, null, 0, null, null, 7, null, null, 5, null],
      [0, null, null, 4, null, null, 7, null, 12, null, null, 7, null, null, 4, null],
      [0, null, null, 7, null, null, 11, null, 12, null, null, 7, null, null, null, null],
      [0, null, null, 7, null, null, 12, null, 7, null, null, 5, null, null, 3, null],
      [0, null, 0, null, 7, null, 12, null, 10, null, null, 7, null, null, 5, null],
      [0, null, null, 7, null, null, 12, null, 14, null, null, 12, null, null, 7, null],
      [0, null, 7, null, 12, null, 7, null, 12, null, 7, null, 5, null, 2, null],
      [0, null, null, 7, null, null, 12, null, null, null, 7, null, null, null, null, null],
    ],
    arpOffsets: [12, 19, null, 24, 27, null, 26, null, 19, 24, null, 27, 31, null, 26, null],
    arpPhrases: [
      [12, 19, null, 24, 27, null, 26, null, 19, 24, null, 27, 31, null, 26, null],
      [15, 20, null, 24, 27, null, 31, null, 24, 27, null, 31, 34, null, 27, null],
      [14, 19, null, 22, 26, null, 29, null, 22, 26, null, 29, 31, null, 26, null],
      [12, 19, null, 24, 26, null, 27, null, 24, 26, null, 27, 29, null, 24, null],
      [17, 20, null, 24, 29, null, 31, null, 24, 29, null, 31, 34, null, 29, null],
      [15, 20, null, 24, 28, null, 31, null, 24, 28, null, 31, 36, null, 31, null],
      [14, 19, null, 24, 26, null, 31, null, 26, 24, null, 22, 19, null, 17, null],
      [12, 19, null, 24, 27, null, 31, null, 26, 24, null, 19, null, null, null, null],
    ],
    leadOffsets: [24, null, null, null, 27, null, null, 26, 24, null, null, null, 31, null, null, null],
    leadPhrases: [
      [24, null, null, null, 27, null, null, 26, 24, null, null, null, 31, null, null, null],
      [null, null, 27, null, null, null, 31, null, 34, null, null, null, 31, null, 27, null],
      [26, null, null, null, 29, null, null, 31, 33, null, null, null, 29, null, 26, null],
      [27, null, null, null, 26, null, null, 24, 22, null, null, null, 24, null, null, null],
      [29, null, null, null, 31, null, null, 34, 36, null, null, null, 34, null, 31, null],
      [32, null, null, null, 31, null, null, 27, 31, null, null, null, 34, null, null, null],
      [31, null, null, 29, 27, null, null, 26, 29, null, null, null, 26, null, 24, null],
      [24, null, null, null, null, null, 27, null, 24, null, null, null, null, null, null, null],
    ],
    counterPhrases: [
      [19, null, null, null, null, null, null, null, 15, null, null, null, null, null, null, null],
      [20, null, null, null, null, null, 24, null, 27, null, null, null, null, null, null, null],
      [22, null, null, null, 26, null, null, null, 22, null, null, null, null, null, null, null],
      [19, null, null, null, 22, null, null, null, 24, null, null, null, null, null, null, null],
      [24, null, null, null, 27, null, null, null, 29, null, null, null, null, null, null, null],
      [27, null, null, null, 24, null, null, null, 22, null, null, null, null, null, null, null],
      [26, null, null, null, 24, null, null, null, 22, null, null, null, 19, null, null, null],
      [19, null, null, null, 15, null, null, null, 12, null, null, null, null, null, null, null],
    ],
    padChords: [
      [12, 15, 19, 26], // F#m9
      [8, 12, 15, 22],  // Dmaj7
      [10, 14, 19, 22], // E6
      [12, 15, 19, 24], // F#m
      [17, 20, 24, 29], // Bm9
      [8, 12, 15, 24],  // Dmaj7 wide
      [14, 19, 22, 26], // C#7sus4
      [12, 15, 19, 26], // F#m
    ],
    kickSteps: [0, 10],
    snareSteps: [6],
    hatSteps: [3, 7, 11, 15],
    bassWave: 'sine',
    arpWave: 'sine',
    leadWave: 'triangle',
    bassCutoff: 360,
    echoMix: 0.46,
  },

  // 10: NEON OVERPASS — 16-bar nocturnal rain-washed C Dorian OST (Tycho / Vangelis mood, zero sawtooth buzz)
  // Intro (0-3): Cm9 → Abmaj7 → Bb6 → G7sus4 (warm misty synth rain, no drums)
  // Groove A (4-7): Cm9 → Eb6 → Fm9 → Bb6 (hypnotic warm bass pulse & kalimba melody)
  // Bridge (8-11): Abmaj7 → Bb → Gm7 → Cm9 (reflective night-sky suspension, drums drop back)
  // Climax & Drift (12-15): Fm9 → Abmaj7 → Bb6 → Cm9 (lush velvet climax easing back into rain)
  // midiRoot = 48 (C3): melody stays between +12 (C4=262Hz) and +27 (Eb5=622Hz).
  10: {
    label: 'Midnight Viaduct',
    epic: true,
    stepMsOverride: 184,
    barBassRoots: [0, -4, -2, -5, 0, 3, 5, -2, -4, -2, 7, 0, 5, -4, -2, 0],
    bassOffsets: [0, null, null, null, 7, null, null, null, 0, null, null, null, 10, null, null, null],
    bassPhrases: [
      // Intro (breathing rain sub)
      [0, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [0, null, null, null, null, null, null, null, 7, null, null, null, null, null, null, null],
      [0, null, null, null, null, null, 7, null, null, null, null, null, null, null, null, null],
      [0, null, null, null, 7, null, null, null, 12, null, null, null, 7, null, null, null],
      // Groove A (velvet steady pulse — never manic!)
      [0, null, null, 0, null, null, 7, null, 0, null, null, 10, null, null, 7, null],
      [0, null, null, 0, null, null, 7, null, 12, null, null, 7, null, null, 5, null],
      [0, null, null, 0, null, null, 7, null, 10, null, null, 7, null, null, 3, null],
      [0, null, null, 7, null, null, 12, null, 7, null, null, 5, null, null, 7, null],
      // Bridge (open sky float)
      [0, null, null, null, 7, null, null, null, 12, null, null, null, 7, null, null, null],
      [0, null, null, null, 7, null, null, null, 10, null, null, null, 7, null, null, null],
      [0, null, null, null, 7, null, null, null, 12, null, null, null, 3, null, null, null],
      [0, null, null, 7, null, null, 12, null, 10, null, null, 7, null, null, 5, null],
      // Climax & calm night drift
      [0, null, null, 0, 7, null, null, 12, 0, null, null, 7, 10, null, null, 7],
      [0, null, null, 7, 12, null, null, 7, 0, null, null, 5, 7, null, null, 12],
      [0, null, null, null, 7, null, null, null, 12, null, null, null, null, null, null, null],
      [0, null, null, null, null, null, 7, null, null, null, null, null, null, null, null, null],
    ],
    arpOffsets: [12, null, 15, null, 19, null, 22, null, 19, null, 15, null, 14, null, 12, null],
    arpPhrases: [
      // Intro (sparse raindrops on piano)
      [12, null, null, null, 19, null, null, null, null, null, 15, null, null, null, null, null],
      [8, null, null, null, 15, null, null, null, null, null, 19, null, null, null, null, null],
      [10, null, null, null, 17, null, null, null, 14, null, null, null, 19, null, null, null],
      [12, null, null, 14, 15, null, null, 19, 17, null, null, 15, 14, null, null, null],
      // Groove A (gentle shimmering 8ths with rests)
      [12, null, 15, null, 19, null, 22, null, null, null, 19, null, 15, null, 14, null],
      [15, null, 19, null, 22, null, 26, null, null, null, 22, null, 19, null, 15, null],
      [12, null, 17, null, 20, null, 24, null, null, null, 20, null, 17, null, 15, null],
      [10, null, 14, null, 17, null, 22, null, null, null, 19, null, 17, null, 14, null],
      // Bridge (suspended reflective echoes)
      [12, null, null, 15, null, null, 20, null, 19, null, null, null, 15, null, null, null],
      [14, null, null, 17, null, null, 22, null, 19, null, null, null, 17, null, null, null],
      [10, null, null, 15, null, null, 19, null, 17, null, null, null, 14, null, null, null],
      [12, null, 15, null, 19, null, 22, null, 24, null, 22, null, 19, null, 15, null],
      // Climax & calm fade
      [17, null, 20, null, 24, null, 26, null, 24, null, 20, null, 17, null, 15, null],
      [15, null, 19, null, 22, null, 26, null, 22, null, 19, null, 15, null, 12, null],
      [10, null, null, null, 14, null, null, null, 19, null, null, null, 14, null, null, null],
      [12, null, null, null, 19, null, null, null, null, null, 12, null, null, null, null, null],
    ],
    leadOffsets: [19, null, null, 22, 24, null, null, null, 22, null, null, 19, 17, null, null, null],
    leadPhrases: [
      // Intro: dreamy night call
      [null, null, null, null, 19, null, null, null, 17, null, null, null, 15, null, null, null],
      [null, null, 15, null, 19, null, null, null, 22, null, null, null, null, null, null, null],
      [17, null, null, null, 19, null, null, null, 22, null, null, null, 19, null, null, null],
      [15, null, null, null, 14, null, null, null, 12, null, null, null, null, null, null, null],
      // Groove A: soulful midnight drive melody
      [19, null, null, 22, 24, null, null, null, 22, null, null, 19, 17, null, null, null],
      [19, null, null, 24, 26, null, null, null, 24, null, null, 22, 19, null, null, null],
      [20, null, null, 24, 22, null, null, 20, 19, null, null, null, 17, null, null, null],
      [17, null, null, 19, 22, null, null, 19, 15, null, null, null, null, null, null, null],
      // Bridge: floating synth-wave nostalgia
      [24, null, null, null, 22, null, null, 20, 19, null, null, null, 22, null, null, null],
      [22, null, null, null, 24, null, null, 26, 24, null, null, null, 22, null, null, null],
      [22, null, null, 20, 19, null, null, null, 17, null, null, null, 19, null, null, null],
      [20, null, null, null, 22, null, null, null, 24, null, null, 22, 19, null, null, null],
      // Climax & dissolve back to rain
      [26, null, null, 24, 22, null, null, null, 24, null, null, 26, 27, null, null, null],
      [24, null, null, 22, 19, null, null, null, 22, null, null, 19, 17, null, null, null],
      [19, null, null, null, 15, null, null, null, 17, null, null, null, 14, null, null, null],
      [12, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
    ],
    counterPhrases: [
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, 12, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, 14, null, null, null, null, null, null, null],
      [null, null, null, null, 12, null, null, null, 10, null, null, null, null, null, null, null],
      [12, null, null, null, null, null, null, null, 15, null, null, null, null, null, null, null],
      [15, null, null, null, null, null, null, null, 14, null, null, null, null, null, null, null],
      [17, null, null, null, null, null, null, null, 15, null, null, null, null, null, null, null],
      [14, null, null, null, null, null, null, null, 12, null, null, null, null, null, null, null],
      [15, null, null, null, null, null, 12, null, 15, null, null, null, null, null, null, null],
      [14, null, null, null, null, null, 17, null, 14, null, null, null, null, null, null, null],
      [12, null, null, null, 15, null, null, null, 14, null, null, null, null, null, null, null],
      [15, null, null, null, 14, null, null, null, 12, null, null, null, null, null, null, null],
      [17, null, null, null, 15, null, null, null, 14, null, null, null, 17, null, null, null],
      [15, null, null, null, 12, null, null, null, 14, null, null, null, 12, null, null, null],
      [12, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
    ],
    padChords: [
      [0, 7, 12, 15],  // Cm
      [-4, 3, 8, 12],  // Abmaj7
      [-2, 5, 10, 14], // Bb6
      [-5, 2, 7, 10],  // G7sus4
      [0, 7, 12, 14],  // Cm9
      [3, 7, 10, 15],  // Eb6
      [5, 8, 12, 17],  // Fm9
      [-2, 5, 10, 14], // Bb6
      [-4, 3, 8, 12],  // Abmaj7
      [-2, 5, 10, 14], // Bb
      [-5, 0, 7, 10],  // Gm7
      [0, 7, 12, 15],  // Cm9
      [5, 8, 12, 17],  // Fm9
      [-4, 3, 8, 12],  // Abmaj7
      [-2, 5, 10, 14], // Bb6
      [0, 7, 12, 14],  // Cm9
    ],
    kickSteps: [0, 10],
    snareSteps: [8],
    hatSteps: [4, 12],
    kickBars: [4, 5, 6, 7, 12, 13],
    snareBars: [5, 7, 12, 13],
    hatBars: [4, 5, 6, 7, 11, 12, 13],
    swellBars: [4, 8, 12, 13],
    bassWave: 'sine',
    arpWave: 'sine',
    leadWave: 'triangle',
    bassCutoff: 340,
    echoMix: 0.46,
  },

  // 11: ASTRAL RUINS — 16-bar celestial cosmic E minor/Lydian OST (~50s arc, awe-inspiring & soothing)
  // Intro (0-3): Em9 → Cmaj7 → D6 → Bsus4 (floating choir & singing bowls in deep space)
  // Theme A (4-7): Em9 → Gmaj7 → Am9 → D6 (vast orbital melody blooms)
  // Bridge (8-11): Cmaj7 → D → Bm7 → Em (poignant cosmic modulation & dialogue)
  // Climax & Eclipse (12-15): Am9 → Cmaj7 → Bsus4 → Em9 (breathtaking summit & quiet stars)
  // midiRoot = 52 (E3): melody stays between +12 (E4=330Hz) and +24 (E5=659Hz).
  11: {
    label: 'Eclipse Sovereign',
    epic: true,
    stepMsOverride: 196,
    barBassRoots: [0, -4, -2, -5, 0, 3, 5, -2, -4, -2, -5, 0, 5, -4, -5, 0],
    bassOffsets: [0, null, null, null, 7, null, null, null, 0, null, null, null, null, null, null, null],
    bassPhrases: [
      // Intro (deep stillness)
      [0, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [0, null, null, null, null, null, null, null, 7, null, null, null, null, null, null, null],
      [0, null, null, null, null, null, 7, null, null, null, null, null, null, null, null, null],
      [0, null, null, null, 7, null, null, null, 12, null, null, null, null, null, null, null],
      // Theme A
      [0, null, null, null, 7, null, null, null, 12, null, null, null, 7, null, null, null],
      [0, null, null, null, 7, null, null, null, 11, null, null, null, 7, null, null, null],
      [0, null, null, null, 7, null, null, null, 12, null, null, null, 5, null, null, null],
      [0, null, null, null, 7, null, null, null, 5, null, null, null, 7, null, null, null],
      // Bridge
      [0, null, null, null, 4, null, null, null, 7, null, null, null, 12, null, null, null],
      [0, null, null, null, 7, null, null, null, 10, null, null, null, 7, null, null, null],
      [0, null, null, null, 7, null, null, null, 12, null, null, null, 3, null, null, null],
      [0, null, null, null, 7, null, null, null, 12, null, null, null, 7, null, 5, null],
      // Climax & starlight settle
      [0, null, 7, null, 12, null, null, null, 10, null, null, 7, 5, null, null, null],
      [0, null, 7, null, 12, null, null, null, 7, null, null, 4, 7, null, null, null],
      [0, null, null, null, 7, null, null, null, 12, null, null, null, null, null, null, null],
      [0, null, null, null, null, null, null, null, 0, null, null, null, null, null, null, null],
    ],
    arpOffsets: [12, null, null, 19, null, null, 16, null, 12, null, null, 19, null, null, 14, null],
    arpPhrases: [
      // Intro (crystalline singing bowls breathing in space)
      [12, null, null, null, null, null, 19, null, null, null, null, null, 16, null, null, null],
      [8, null, null, null, null, null, 16, null, null, null, null, null, 12, null, null, null],
      [10, null, null, null, null, null, 17, null, null, null, null, null, 14, null, null, null],
      [11, null, null, null, 14, null, null, null, 19, null, null, null, 14, null, null, null],
      // Theme A (sweeping orbital waves)
      [12, null, null, 15, 19, null, null, 23, 19, null, null, 15, 14, null, null, null],
      [11, null, null, 15, 19, null, null, 23, 19, null, null, 15, 11, null, null, null],
      [12, null, null, 17, 20, null, null, 24, 20, null, null, 17, 12, null, null, null],
      [10, null, null, 14, 19, null, null, 22, 17, null, null, 14, 12, null, null, null],
      // Bridge
      [8, null, 12, null, 16, null, 20, null, 16, null, 12, null, 11, null, null, null],
      [10, null, 14, null, 17, null, 22, null, 19, null, 17, null, 14, null, null, null],
      [7, null, 11, null, 14, null, 19, null, 16, null, 14, null, 11, null, null, null],
      [12, null, 15, null, 19, null, 23, null, 19, null, 17, null, 15, null, 14, null],
      // Climax & quiet resolve
      [12, null, 17, null, 20, null, 24, null, 20, null, 17, null, 14, null, null, null],
      [8, null, 12, null, 16, null, 20, null, 23, null, 20, null, 16, null, null, null],
      [11, null, null, null, 14, null, null, null, 19, null, null, null, 11, null, null, null],
      [12, null, null, null, null, null, null, null, 19, null, null, null, null, null, null, null],
    ],
    leadOffsets: [16, null, null, null, 19, null, null, null, 21, null, null, null, 19, null, null, null],
    leadPhrases: [
      // Intro: distant choir whisper
      [null, null, null, null, null, null, null, null, 12, null, null, null, 16, null, null, null],
      [16, null, null, null, 19, null, null, null, null, null, null, null, 16, null, null, null],
      [14, null, null, null, 17, null, null, null, 19, null, null, null, null, null, null, null],
      [18, null, null, null, 16, null, null, null, 14, null, null, null, null, null, null, null],
      // Theme A: expansive cosmic hymn
      [19, null, null, null, 23, null, null, null, 24, null, null, 23, 19, null, null, null],
      [19, null, null, null, 21, null, null, null, 23, null, null, 19, 16, null, null, null],
      [20, null, null, null, 22, null, null, 24, 22, null, null, null, 20, null, null, null],
      [19, null, null, null, 17, null, null, null, 14, null, null, null, null, null, null, null],
      // Bridge: luminous Lydian awe
      [20, null, null, null, 23, null, null, 24, 23, null, null, null, 20, null, null, null],
      [22, null, null, null, 24, null, null, 22, 19, null, null, null, 17, null, null, null],
      [19, null, null, 21, 23, null, null, null, 21, null, null, 19, 18, null, null, null],
      [19, null, null, null, 23, null, null, null, 24, null, null, 23, 19, null, null, null],
      // Climax & starlight farewell
      [24, null, null, null, 22, null, null, 20, 22, null, null, null, 24, null, null, null],
      [23, null, null, null, 20, null, null, 19, 20, null, null, null, 23, null, null, null],
      [19, null, null, null, 18, null, null, null, 16, null, null, null, 14, null, null, null],
      [12, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
    ],
    counterPhrases: [
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, 12, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, 14, null, null, null, null, null, null, null],
      [null, null, null, null, 11, null, null, null, 14, null, null, null, null, null, null, null],
      [12, null, null, null, null, null, null, null, 15, null, null, null, null, null, null, null],
      [11, null, null, null, null, null, null, null, 15, null, null, null, null, null, null, null],
      [12, null, null, null, null, null, null, null, 17, null, null, null, null, null, null, null],
      [14, null, null, null, null, null, null, null, 12, null, null, null, null, null, null, null],
      [12, null, null, null, 16, null, null, null, 15, null, null, null, null, null, null, null],
      [14, null, null, null, 17, null, null, null, 14, null, null, null, null, null, null, null],
      [11, null, null, null, 14, null, null, null, 12, null, null, null, null, null, null, null],
      [12, null, null, null, 15, null, null, null, 16, null, null, null, null, null, null, null],
      [17, null, null, null, 15, null, null, null, 14, null, null, null, null, null, null, null],
      [16, null, null, null, 12, null, null, null, 15, null, null, null, null, null, null, null],
      [11, null, null, null, null, null, null, null, 14, null, null, null, null, null, null, null],
      [12, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
    ],
    padChords: [
      [0, 7, 12, 15],  // Em
      [-4, 3, 8, 12],  // Cmaj7
      [-2, 5, 10, 14], // D6
      [-5, 2, 7, 11],  // Bsus4
      [0, 7, 12, 14],  // Em9
      [3, 7, 11, 14],  // Gmaj7
      [5, 8, 12, 17],  // Am9
      [-2, 5, 10, 14], // D6
      [-4, 3, 8, 12],  // Cmaj7
      [-2, 5, 10, 14], // D
      [-5, 0, 7, 11],  // Bm7
      [0, 7, 12, 15],  // Em
      [5, 8, 12, 17],  // Am9
      [-4, 3, 8, 12],  // Cmaj7
      [-5, 2, 7, 11],  // Bsus4
      [0, 7, 12, 14],  // Em9 resolve
    ],
    kickSteps: [0, 8],
    snareSteps: [12],
    hatSteps: [4, 12],
    kickBars: [4, 5, 6, 7, 12, 13],
    snareBars: [5, 7, 12, 13],
    hatBars: [4, 6, 12, 13],
    swellBars: [4, 6, 8, 12, 13],
    bassWave: 'sine',
    arpWave: 'sine',
    leadWave: 'triangle',
    bassCutoff: 320,
    echoMix: 0.48,
  },
};

/** Zone 6 (La Centrale) plays the Magnetic Core's grid under its own name until it gets a theme of its own. */
const BIOME_PROFILES: Record<ZoneId, Omit<BiomeMusicProfile, 'stepMs'>> = {
  ...BASE_BIOME_PROFILES,
  6: { ...BASE_BIOME_PROFILES[3], label: 'Power Grid' },
  7: { ...BASE_BIOME_PROFILES[4], label: 'Archive Vault' },
};

export function getBiomeMusicProfile(
  zone: ZoneId,
  bossMode = false,
  bossOverdrive = false
): BiomeMusicProfile {
  const theme = ZONES[zone];
  const baseStepMs = Math.min(200, Math.round(theme.bpmMs * 0.72));
  if (bossMode) {
    return {
      label: bossOverdrive ? 'Sentinel Prime — Overdrive' : 'Sentinel Prime — Sovereign Core',
      stepMs: bossOverdrive ? 114 : 128,
      barBassRoots: [0, 1, 3, 7],
      bassOffsets: [0, 0, 12, 0, 0, 0, 12, 0, 7, 7, 12, 7, 5, 3, 1, 0],
      arpOffsets: [24, 27, 31, 36, 25, 29, 32, 37, 27, 31, 34, 39, 26, 31, 34, 38],
      leadOffsets: [36, null, 37, 36, 31, null, 36, 37, 39, null, 37, 36, 34, 31, 27, 26],
      padChords: [
        [12, 15, 19],
        [13, 17, 20],
        [15, 19, 22],
        [14, 19, 22],
      ],
      kickSteps: [0, 3, 6, 8, 11, 14],
      snareSteps: [4, 12, 15],
      hatSteps: [1, 2, 5, 7, 9, 10, 13],
      bassWave: 'sawtooth',
      arpWave: 'triangle',
      leadWave: 'sawtooth',
      bassCutoff: bossOverdrive ? 820 : 660,
      echoMix: 0.25,
      ambientCalm: false,
    };
  }
  const p = BIOME_PROFILES[zone] ?? BIOME_PROFILES[0];
  return {
    ...p,
    stepMs: p.stepMsOverride ?? baseStepMs,
  };
}

export function getSceneMusicProfile(
  scene: MusicScene,
  bossMode = false,
  bossOverdrive = false
): ComposedMusicProfile {
  if (bossMode) return getBossMusicProfile(bossOverdrive);
  if (typeof scene === 'string') {
    return NAMED_MUSIC_PROFILES[scene] ?? NAMED_MUSIC_PROFILES.title;
  }
  const theme = ZONES[scene] ?? ZONES[0];
  const prof = getBiomeMusicProfile(scene, false, false);
  return {
    ...prof,
    midiRoot: theme.midiRoot,
  };
}

/** Order of the looks in TRIMS. */
const LOOK_ORDER: readonly DrawnStyle[] = ['theatre', 'affiche', 'encre'];
/** Levels of the held sounds of the drawn looks. */
const LOOK_LOOPS = { dream: 0.2, current: 0.25, thruster: 0.088, wind: 0.0095 };
/** The passages of the story are as loud as the airlock's doors. */
const PASSAGE_LEVEL = 0.32;
/** Who speaks, and with which voice of the look. */
const LOOK_VOICES: Record<CutsceneSpeakerId, EffectName> = { nova: 'voiceNova', ai: 'voiceAi', sentinel: 'voiceSentinel', system: 'voiceSystem', perigee: 'voicePerigee', echo: 'voiceEcho', anselme: 'voiceAi', miette: 'voiceNova', pelagie: 'voicePerigee', falot: 'voiceSentinel', colleur: 'voiceEcho', suzanne: 'voiceNova' };

export class GravityAudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private musicDryBus: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private musicBrightness: BiquadFilterNode | null = null;
  private musicWarmth: WaveShaperNode | null = null;
  private musicEchoSend: GainNode | null = null;
  private musicReverbSend: GainNode | null = null;
  private musicDelay: DelayNode | null = null;
  private musicDuck: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private sfxReverbSend: GainNode | null = null;
  private voiceBus: GainNode | null = null;
  private sfxComp: DynamicsCompressorNode | null = null;
  private sfxOut: GainNode | null = null;
  private sfxLimiter: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private thrusterGain: GainNode | null = null;
  private thrusterFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windHumGain: GainNode | null = null;
  private windLevel = { near: 0, inStream: false };
  private dreamHum: DreamHumVoice | null = null;
  private teslaCurrent: TeslaCurrentVoice | null = null;
  private timer: number | null = null;
  private step = 0;
  private zone: ZoneId = 4;
  private musicScene: MusicScene = 'title';
  private bossMode = false;
  private bossOverdrive = false;
  private slowTimeActive = false;
  private behind = false;
  public muted = false;
  public masterVolume: number = loadAudioSettings().masterVolume ?? 1.0;
  public musicVolume: number = loadAudioSettings().musicVolume;
  public sfxVolume: number = loadAudioSettings().sfxVolume;
  public voiceVolume: number = loadAudioSettings().voiceVolume;
  private musicPaused = false;
  private ready = false;
  private lastTypeTickAt = 0;
  // Recorded music (music/music.json); undefined manifest = not loaded yet, null = none.
  private fileBus: GainNode | null = null;
  private musicManifest: MusicManifest | null | undefined = undefined;
  private manifestLoading: Promise<void> | null = null;
  private fileCue: string | null = null;
  private wantedCue: string | null = null;
  private fileVoices: { base: AudioBufferSourceNode; baseGain: GainNode; layer?: AudioBufferSourceNode; layerGain?: GainNode } | null = null;
  private bufferCache = new Map<string, Promise<AudioBuffer | null>>();
  private musicIntensity = 1;
  private fileMusicActive = false;
  private world: WorldAmbience | null = null;
  private sfxDedupMs = new Map<string, number>();
  private playerCountHint = 1;
  // The look being worn and, for the drawn ones, its sound (audio/looks/); `neon` is everything else in this file.
  private style: GameStyle = 'neon';
  private look: LookSound | null = null;
  /** The looks on their way out: freed at that time (audio clock). */
  private oldLooks: Array<{ look: LookSound; until: number }> = [];
  private preview: LookSound | null = null;
  private bank: SoundBank | null = null;
  private lookTimer: number | null = null;
  private lookSfxBus: GainNode | null = null;

  constructor() {
    // In a drawn look, each sound method plays that look's effect instead (audio/looks/moments.ts).
    const self = this as unknown as Record<string, (...args: unknown[]) => void>;
    for (const name of MOMENT_NAMES) {
      const first = self[name].bind(this);
      const answer = MOMENTS[name] as (...args: unknown[]) => Moment | Moment[] | null;
      self[name] = (...args) => {
        if (!this.look) return first(...args);
        const gap = SHARED_GAP[name];
        if (gap && !this.canPlayDedup(name === 'flip' ? `flip:${args[0]}` : name, gap)) return;
        if (name === 'teslaEnter' || name === 'teslaExit') this.setTeslaCurrent(name === 'teslaEnter');
        for (const m of [answer(...args) ?? []].flat()) this.playMoment(name, m.e, { ...m, gain: (m.gain ?? 1) * (gap ? this.mpGainTrim() : 1) });
      };
    }
  }

  /** Plays an effect of the look being worn, brought to the level its moment has in the first sound of the game. */
  private playMoment(name: string, effect: EffectName, o: EffectOptions = {}): void {
    if (!this.look || !this.ctx || this.muted) return;
    const trim = TRIMS[name]?.[LOOK_ORDER.indexOf(this.look.style)] ?? 0;
    try {
      this.look.effect(effect, { ...o, gain: (o.gain ?? 1) * 10 ** (trim / 20) });
    } catch {
      // Ignore node creation failures (context closing).
    }
  }

  private expected: LookSound | null = null;
  /** The game will soon put on this look: its room and its sounds are made ready meanwhile, so that nothing stops then. */
  public expectStyle(style: GameStyle): void {
    if (style === 'neon' || style === this.style || this.expected?.style === style || !this.ready || !this.ctx) return;
    this.expected = this.makeLook(style);
    for (const story of Object.values(PASSAGE_SOUNDS)) for (const h of [...story.before, ...story.after]) for (let k = 0; k < MATTER[h.s].takes; k++) this.bank?.want(1, `matter:${h.s}`, 0, 0, k);
  }

  private makeLook(style: DrawnStyle, prepare = true): LookSound | null {
    if (!this.ctx || !this.musicBus || !this.lookSfxBus || !this.voiceBus) return null;
    this.bank ??= new SoundBank(this.ctx);
    return new LookSound(this.ctx, this.bank, style, { music: this.musicBus, sfx: this.lookSfxBus, voice: this.voiceBus }, prepare);
  }

  /**
   * The game puts on a look: from now on its music and its effects are that look's. Called at every frame with the
   * look on screen, so anything that changes it (chapter, title, play test, editor) is followed. `passage`: the
   * change is shown as one of the two passages of the story, which have their own sound.
   */
  public setStyle(style: GameStyle, passage: 'fall' | 'tear' | null = null): void {
    if (style === this.style) return;
    const from = this.style;
    this.style = style;
    if (!this.ready || !this.ctx) return;
    const now = this.ctx.currentTime;
    const story = passage ? PASSAGE_SOUNDS[passage] : null;
    const fade = story?.fade ?? 0.8;
    const dream = this.dreamHum !== null || this.look?.holds('dream');
    this.stopHeld();
    if (this.look) {
      if (story && !this.muted) this.look.play(story.before, { gain: PASSAGE_LEVEL });
      this.look.music.stop(fade);
      this.oldLooks.push({ look: this.look, until: now + (story ? 4 : 1.6) });
      this.look = null;
    }
    const drawn = style !== 'neon';
    // The first sound of the game keeps its own way through the music buses: only opened and closed here.
    for (const bus of [this.musicDryBus, this.musicEchoSend]) {
      bus?.gain.cancelScheduledValues(now);
      bus?.gain.setTargetAtTime(drawn ? 0 : 1, now, fade / 4);
    }
    if (drawn) this.look = this.expected?.style === style ? this.expected : this.makeLook(style);
    this.expected = null;
    if (this.fileBus) this.fileBus.gain.setTargetAtTime(this.fileMusicGain(), now, fade / 4);
    this.startSequencer(from === 'neon' || !story ? fade * 0.6 : 0, story?.enter ?? 0);
    if (story && !this.muted) this.look?.play(story.after, { gain: PASSAGE_LEVEL });
    if (dream) this.setDreamHum(true);
  }

  /** The look being worn. */
  public get currentStyle(): GameStyle {
    return this.style;
  }

  /** A second or two of a look, for the one who chooses it in the editor (where the music is silent). */
  public previewStyle(style: GameStyle): void {
    this.init();
    if (!this.ctx || !this.sfxBus || this.muted) return;
    this.preview?.hush(0.06);
    this.preview = null;
    if (style === 'neon') {
      // Nova's motif on the first instruments of the game.
      const now = this.ctx.currentTime + 0.03;
      [62, 67, 69, 71].forEach((m, i) => playInstrumentNote(this.ctx!, this.sfxBus!, this.noiseBuffer, 'glassHarmonica', this.midiHz(m + 5), i === 3 ? 0.9 : 0.24, 0.16, now + i * 0.17));
      playInstrumentNote(this.ctx, this.sfxBus, this.noiseBuffer, 'orbitalChoir', this.midiHz(55), 1.3, 0.12, now + 0.17);
      return;
    }
    this.preview = this.makeLook(style, false);
    if (this.preview) this.oldLooks.push({ look: this.preview, until: this.ctx.currentTime + 4 });
    const trim = TRIMS.signature?.[LOOK_ORDER.indexOf(style)] ?? 0;
    this.preview?.play(SIGNATURES[style], { gain: 10 ** (trim / 20) });
    this.runLooks();
  }

  /** The held voices start again in the sound of the new look when the game next asks for them. */
  private stopHeld(): void {
    this.setDreamHum(false, true);
    this.setTeslaCurrent(false, true);
    this.setThrusterHum(false);
    this.setWindAmbience(0, false);
    this.look?.silenceLoops();
  }

  /** The clock of the drawn looks: a few times a second it gives the coming notes to the audio thread. */
  private runLooks(): void {
    if (this.lookTimer !== null || typeof window === 'undefined') return;
    this.lookTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const hidden = typeof document !== 'undefined' && document.hidden;
      const silent = this.muted || this.musicPaused || this.musicVolume <= 0.005;
      const intensity = this.bossMode ? 1 : this.musicIntensity;
      this.oldLooks = this.oldLooks.filter(({ look, until }) => {
        look.music.tick(intensity, hidden);
        if (until > now) return true;
        look.free();
        if (this.preview === look) this.preview = null;
        return false;
      });
      if (this.look) {
        this.look.music.pause(silent);
        this.look.music.setSpeed((this.slowTimeActive ? 0.8 : 1) * (this.bossMode && this.bossOverdrive ? 1.12 : 1));
        this.look.music.tick(intensity, hidden);
      }
      this.bank?.work(4);
      if (!this.look && !this.oldLooks.length && this.lookTimer !== null) {
        window.clearInterval(this.lookTimer);
        this.lookTimer = null;
      }
    }, 45);
  }

  public setPlayerCountHint(count: number): void {
    this.playerCountHint = Math.max(1, Math.min(4, Math.round(count)));
  }

  private mpGainTrim(): number {
    return this.playerCountHint <= 1 ? 1 : Math.max(0.66, 1 - (this.playerCountHint - 1) * 0.11);
  }

  private canPlayDedup(key: string, minGapMs = 28): boolean {
    if (this.playerCountHint <= 1) return true;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const prev = this.sfxDedupMs.get(key) ?? -1e9;
    if (now - prev < minGapMs) return false;
    this.sfxDedupMs.set(key, now);
    return true;
  }

  private midiHz(m: number): number {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  public init(): void {
    if (typeof window === 'undefined') return;
    if (this.ready) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      // Music and voices share this glue compressor; sound effects have their own chain (below).
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -13;
      comp.ratio.value = 5.5;
      comp.attack.value = 0.004;
      comp.release.value = 0.16;

      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.78 * this.masterVolume;

      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.25 * this.musicVolume;

      this.musicDryBus = this.ctx.createGain();
      this.musicDryBus.gain.value = 1;

      this.musicFilter = this.ctx.createBiquadFilter();
      this.musicFilter.type = 'lowpass';
      this.musicFilter.frequency.value = this.musicCeiling();
      this.musicFilter.Q.value = 0.85;

      // Soft music sub-limiter keeps layered chords & melodies smooth and always mixed cleanly under SFX.
      const musicLimiter = this.ctx.createDynamicsCompressor();
      musicLimiter.threshold.value = -12;
      musicLimiter.knee.value = 8;
      musicLimiter.ratio.value = 4.5;
      musicLimiter.attack.value = 0.006;
      musicLimiter.release.value = 0.16;

      // Analog tape warmth + subtle brightness ceiling + cavernous orbital hall reverb.
      this.musicWarmth = this.ctx.createWaveShaper();
      this.musicWarmth.curve = makeWarmthCurve(0.22);
      this.musicWarmth.oversample = '2x';

      this.musicBrightness = this.ctx.createBiquadFilter();
      this.musicBrightness.type = 'lowpass';
      this.musicBrightness.frequency.value = 9500;
      this.musicBrightness.Q.value = 0.55;

      this.musicDuck = this.ctx.createGain();
      this.musicDuck.gain.value = 1;

      const musicReverb = this.ctx.createConvolver();
      musicReverb.buffer = createSpaceImpulse(this.ctx, 2.8, 2.7, 707, 0.24);
      const musicReverbLPF = this.ctx.createBiquadFilter();
      musicReverbLPF.type = 'lowpass';
      musicReverbLPF.frequency.value = 3400;
      this.musicReverbSend = this.ctx.createGain();
      this.musicReverbSend.gain.value = 0.58;

      // Chamber feedback delay only for melodic voices (arp, lead, pads); bass and kick stay dry and punchy.
      const musicDelay = this.ctx.createDelay(0.8);
      musicDelay.delayTime.value = 0.39;
      this.musicDelay = musicDelay;
      const musicEchoLPF = this.ctx.createBiquadFilter();
      musicEchoLPF.type = 'lowpass';
      musicEchoLPF.frequency.value = 1650;
      const musicEchoFb = this.ctx.createGain();
      musicEchoFb.gain.value = 0.32;
      const musicEchoOut = this.ctx.createGain();
      musicEchoOut.gain.value = 0.24;

      this.musicEchoSend = this.ctx.createGain();
      this.musicEchoSend.gain.value = 1;

      this.musicDryBus.connect(this.musicBus);
      this.musicEchoSend.connect(this.musicDuck);
      this.musicDuck.connect(this.musicBus);
      this.musicEchoSend.connect(musicDelay);
      musicDelay.connect(musicEchoLPF);
      musicEchoLPF.connect(musicEchoFb);
      musicEchoFb.connect(musicDelay);
      musicEchoLPF.connect(musicEchoOut);
      musicEchoOut.connect(this.musicBus);

      this.musicEchoSend.connect(this.musicReverbSend);
      this.musicReverbSend.connect(musicReverb);
      musicReverb.connect(musicReverbLPF);
      musicReverbLPF.connect(this.musicDuck);

      this.musicBus.connect(this.musicWarmth);
      this.musicWarmth.connect(this.musicBrightness);
      this.musicBrightness.connect(this.musicFilter);
      this.musicFilter.connect(musicLimiter);
      musicLimiter.connect(comp);

      // Recorded tracks (music/music.json) bypass the sequencer buses but share the slow-time filter.
      this.fileBus = this.ctx.createGain();
      this.fileBus.gain.value = this.fileMusicGain();
      this.fileBus.connect(this.musicFilter);

      // Sound effects: bus → compressor → make-up gain → limiter. Above 100 % the volume pushes the
      // compressor and the make-up gain instead of clipping (see applySfxBoost).
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 0.62 * Math.min(1, this.sfxVolume);
      this.sfxComp = this.ctx.createDynamicsCompressor();
      this.sfxComp.knee.value = 8;
      this.sfxComp.attack.value = 0.004;
      this.sfxComp.release.value = 0.16;
      this.sfxOut = this.ctx.createGain();
      this.sfxLimiter = this.ctx.createDynamicsCompressor();
      this.sfxLimiter.knee.value = 2;
      this.sfxLimiter.ratio.value = 20;
      this.sfxLimiter.attack.value = 0.001;
      this.sfxLimiter.release.value = 0.2;
      this.sfxComp.connect(this.sfxOut);
      this.sfxOut.connect(this.sfxLimiter);
      this.sfxLimiter.connect(this.master);
      this.applySfxBoost(true);
      // The drawn looks bring their own room: they skip the metal corridor below.
      this.lookSfxBus = this.ctx.createGain();
      this.lookSfxBus.gain.value = this.sfxBus.gain.value;
      this.lookSfxBus.connect(this.sfxComp);

      // Tight metallic corridor reverb + short slap reflection on SFX for crisp real-world depth.
      const sfxReverb = this.ctx.createConvolver();
      sfxReverb.buffer = createSpaceImpulse(this.ctx, 0.9, 3.2, 1309, 0.34);
      this.sfxReverbSend = this.ctx.createGain();
      this.sfxReverbSend.gain.value = 0.18;
      const sfxDelay = this.ctx.createDelay(0.3);
      sfxDelay.delayTime.value = 0.125;
      const sfxEchoLPF = this.ctx.createBiquadFilter();
      sfxEchoLPF.type = 'lowpass';
      sfxEchoLPF.frequency.value = 2600;
      const sfxEchoGain = this.ctx.createGain();
      sfxEchoGain.gain.value = 0.1;

      this.sfxBus.connect(this.sfxComp);
      this.sfxBus.connect(this.sfxReverbSend);
      this.sfxReverbSend.connect(sfxReverb);
      sfxReverb.connect(this.sfxComp);
      // Dialogue voices have their own volume and go through the music glue compressor.
      this.voiceBus = this.ctx.createGain();
      this.voiceBus.gain.value = 0.62 * this.voiceVolume;
      this.voiceBus.connect(comp);
      this.sfxBus.connect(sfxDelay);
      sfxDelay.connect(sfxEchoLPF);
      sfxEchoLPF.connect(sfxEchoGain);
      sfxEchoGain.connect(this.sfxComp);
      comp.connect(this.master);

      // Final brickwall so nothing ever clips at the output.
      const brickwall = this.ctx.createDynamicsCompressor();
      brickwall.threshold.value = -1;
      brickwall.knee.value = 0;
      brickwall.ratio.value = 20;
      brickwall.attack.value = 0.001;
      brickwall.release.value = 0.25;
      this.master.connect(brickwall);
      brickwall.connect(this.ctx.destination);

      // Shared 1.6 s white-noise buffer reused by every noise sound, the drums, the thruster and the wind.
      const noiseLen = Math.floor(this.ctx.sampleRate * 1.6);
      const nBuf = this.ctx.createBuffer(1, noiseLen, this.ctx.sampleRate);
      const data = nBuf.getChannelData(0);
      for (let i = 0; i < noiseLen; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuffer = nBuf;

      // Zero-G thruster: continuous band-passed noise.
      const thrusterSrc = this.ctx.createBufferSource();
      thrusterSrc.buffer = nBuf;
      thrusterSrc.loop = true;
      this.thrusterFilter = this.ctx.createBiquadFilter();
      this.thrusterFilter.type = 'bandpass';
      this.thrusterFilter.frequency.value = 460;
      this.thrusterFilter.Q.value = 1.6;
      this.thrusterGain = this.ctx.createGain();
      this.thrusterGain.gain.value = 0;
      thrusterSrc.connect(this.thrusterFilter);
      this.thrusterFilter.connect(this.thrusterGain);
      this.thrusterGain.connect(this.sfxBus);
      thrusterSrc.start();

      // Wind streams: band-passed noise (offset so it never lines up with the thruster) …
      const windSrc = this.ctx.createBufferSource();
      windSrc.buffer = nBuf;
      windSrc.loop = true;
      this.windFilter = this.ctx.createBiquadFilter();
      this.windFilter.type = 'bandpass';
      this.windFilter.frequency.value = 650;
      this.windFilter.Q.value = 0.8;
      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0;
      windSrc.connect(this.windFilter);
      this.windFilter.connect(this.windGain);
      this.windGain.connect(this.sfxBus);
      windSrc.start(0, 0.7);

      // … plus the turbine hum: a low sawtooth with a 6.5 Hz flutter.
      const hum = this.ctx.createOscillator();
      hum.type = 'sawtooth';
      hum.frequency.value = 64;
      const humLow = this.ctx.createBiquadFilter();
      humLow.type = 'lowpass';
      humLow.frequency.value = 190;
      const flutter = this.ctx.createGain();
      flutter.gain.value = 0.55;
      const flutterLfo = this.ctx.createOscillator();
      flutterLfo.frequency.value = 6.5;
      const flutterDepth = this.ctx.createGain();
      flutterDepth.gain.value = 0.42;
      flutterLfo.connect(flutterDepth);
      flutterDepth.connect(flutter.gain);
      this.windHumGain = this.ctx.createGain();
      this.windHumGain.gain.value = 0;
      hum.connect(humLow);
      humLow.connect(flutter);
      flutter.connect(this.windHumGain);
      this.windHumGain.connect(this.sfxBus);
      hum.start();
      flutterLfo.start();

      this.ready = true;
      if (this.style !== 'neon') {
        this.musicDryBus.gain.value = 0;
        this.musicEchoSend.gain.value = 0;
        this.look = this.makeLook(this.style);
      }
      this.startSequencer();
      if (this.wantedCue) void this.applyMusicCue();
    } catch {
      // Headless or blocked audio context: stay silent.
    }
  }

  public setZone(zone: ZoneId): void {
    const zoneChanged = this.zone !== zone;
    this.zone = zone;
    if (typeof this.musicScene === 'number' && zoneChanged) {
      this.musicScene = zone;
      if (this.ready && !this.bossMode) this.startSequencer();
    }
  }

  public setMusicScene(scene: MusicScene): void {
    if (this.musicScene === scene) return;
    this.musicScene = scene;
    if (this.ready && !this.bossMode) this.startSequencer();
  }

  public setMasterVolume(v: number): void {
    this.masterVolume = Math.max(0, Math.min(1, v));
    this.persistVolumes();
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.78 * this.masterVolume, this.ctx.currentTime, 0.03);
    }
  }

  public setMusicVolume(v: number): void {
    this.musicVolume = Math.max(0, Math.min(1, v));
    this.persistVolumes();
    if (this.musicBus && this.ctx) {
      this.musicBus.gain.setTargetAtTime(0.25 * this.musicVolume, this.ctx.currentTime, 0.03);
    }
    if (this.fileBus && this.ctx) {
      this.fileBus.gain.setTargetAtTime(this.fileMusicGain(), this.ctx.currentTime, 0.03);
    }
  }

  /** Effects volume, 0 … 2 (above 1 the effects are compressed louder rather than clipped). */
  public setSfxVolume(v: number): void {
    this.sfxVolume = clampSfxVolume(v);
    this.persistVolumes();
    if (this.sfxBus && this.ctx) {
      this.sfxBus.gain.setTargetAtTime(0.62 * Math.min(1, this.sfxVolume), this.ctx.currentTime, 0.03);
      this.lookSfxBus?.gain.setTargetAtTime(0.62 * Math.min(1, this.sfxVolume), this.ctx.currentTime, 0.03);
      this.applySfxBoost(false);
    }
  }

  /** Highest frequency the music keeps: slow time drowns it, and from behind the set it comes through the boards. */
  private musicCeiling(): number {
    return this.slowTimeActive ? 680 : this.behind ? 1150 : 18000;
  }

  /** The picture shows its other face (renderer/faces.ts): the sound of the turning, and the music heard from there. */
  public setOtherFace(behind: boolean, silent = false): void {
    if (behind === this.behind) return;
    this.behind = behind;
    if (!this.ctx) return;
    this.musicFilter?.frequency.setTargetAtTime(this.musicCeiling(), this.ctx.currentTime, 0.09);
    if (!silent && !this.muted) this.look?.play(TURN_SOUNDS[this.look.style][behind ? 1 : 0]);
  }

  /** Somebody knocks: a fist on an old door, heard from inside. With a cane at the end. */
  public knock(cane = false): void {
    this.tone(cane ? 210 : 118, cane ? 120 : 52, cane ? 0.09 : 0.2, 'sine', cane ? 0.3 : 0.42, 0, false);
    this.tone(cane ? 640 : 320, cane ? 300 : 90, 0.045, 'triangle', cane ? 0.2 : 0.16, 0, false);
    this.noise(cane ? 0.035 : 0.06, 0.2, cane ? 1900 : 420);
  }

  /** The set will not turn: something is in the way. */
  public turnRefused(): void {
    this.tone(150, 90, 0.09);
  }

  public setGameplayState(slowTimeActive: boolean, bossActive: boolean, bossOverdrive = false): void {
    if (this.slowTimeActive !== slowTimeActive) {
      this.slowTimeActive = slowTimeActive;
      if (this.musicFilter && this.ctx) {
        this.musicFilter.frequency.setTargetAtTime(
          this.musicCeiling(),
          this.ctx.currentTime,
          slowTimeActive ? 0.08 : 0.16
        );
      }
    }
    if (this.bossMode !== bossActive || (bossActive && this.bossOverdrive !== bossOverdrive)) {
      this.bossMode = bossActive;
      this.bossOverdrive = bossOverdrive;
      if (this.ready) this.startSequencer();
    }
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    if (m) {
      this.setDreamHum(false, true);
      this.setTeslaCurrent(false, true);
    }
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(m ? 0 : 0.78 * this.masterVolume, this.ctx.currentTime, 0.04);
    }
  }

  public setMusicPaused(paused: boolean): void {
    this.musicPaused = paused;
    if (paused) {
      this.setThrusterHum(false);
      this.setDreamHum(false);
      this.setTeslaCurrent(false);
      this.setWindAmbience(0, false);
    }
    if (this.fileBus && this.ctx) {
      this.fileBus.gain.setTargetAtTime(this.fileMusicGain(), this.ctx.currentTime, 0.12);
    }
  }

  /**
   * Flying through a dream block: on at the entry, off at the exit (fast on a death). The voice
   * speeds up the longer Nova stays inside (see audio/dreamHum.ts).
   */
  public setDreamHum(active: boolean, fast = false): void {
    if (!active) {
      this.dreamHum?.stop(fast);
      this.dreamHum = null;
      this.look?.loop('dream', 0, { tau: fast ? 0.01 : 0.03 });
      return;
    }
    if (this.dreamHum || !this.ctx || !this.sfxBus || this.muted || this.musicPaused) return;
    if (this.look) {
      if (this.look.holds('dream')) return;
      // Faster and faster, as in the first sound of the game.
      this.look.loop('dream', LOOK_LOOPS.dream, { from: 0.8, rate: 1.8, glide: 0.8, tau: 0.03 });
      return;
    }
    try {
      this.dreamHum = startDreamHum(this.ctx, this.sfxBus, this.noiseBuffer);
    } catch {
      this.dreamHum = null;
    }
  }

  /**
   * Nova as electricity on a Conducteur Tesla wire: on at the entry, off at the exit (fast on a death
   * or a reload). See audio/teslaCurrent.ts.
   */
  public setTeslaCurrent(active: boolean, fast = false): void {
    if (!active) {
      this.teslaCurrent?.stop(fast);
      this.teslaCurrent = null;
      this.look?.loop('current', 0, { tau: fast ? 0.01 : 0.04 });
      return;
    }
    if (this.teslaCurrent || !this.ctx || !this.sfxBus || this.muted || this.musicPaused) return;
    if (this.look) {
      this.look.loop('current', LOOK_LOOPS.current, { tau: 0.03 });
      return;
    }
    try {
      this.teslaCurrent = startTeslaCurrent(this.ctx, this.sfxBus, this.noiseBuffer);
    } catch {
      this.teslaCurrent = null;
    }
  }

  public setThrusterHum(active: boolean): void {
    if (!this.ctx || !this.thrusterGain || !this.thrusterFilter) return;
    const now = this.ctx.currentTime;
    const on = active && !this.muted && !this.musicPaused;
    if (this.look) {
      if (on !== this.look.holds('thruster')) this.look.loop('thruster', on ? LOOK_LOOPS.thruster : 0, { tau: 0.05 });
      return;
    }
    this.thrusterGain.gain.setTargetAtTime(on ? 0.14 : 0, now, 0.05);
    this.thrusterFilter.frequency.setTargetAtTime(on ? 540 : 320, now, 0.06);
  }

  /** `fadeIn`, `delay`: for a change of look (s). */
  private startSequencer(fadeIn = 0, delay = 0): void {
    if (this.timer !== null) window.clearInterval(this.timer);
    this.step = 0;
    if (this.look && this.ctx) {
      this.timer = null;
      const t = this.ctx.currentTime;
      this.musicBrightness?.frequency.setTargetAtTime(14000, t, 0.25);
      if (this.musicWarmth) this.musicWarmth.curve = makeWarmthCurve(0.06);
      this.look.music.play(this.look.pieceOf(this.bossMode ? 'boss' : this.musicScene), this.bossMode ? 0.35 : 0.9, fadeIn, delay);
      this.runLooks();
      return;
    }
    const prof = getSceneMusicProfile(this.musicScene, this.bossMode, this.bossOverdrive);
    const timbre = getSceneTimbre(this.musicScene, this.bossMode);
    const root = prof.midiRoot;
    const calm = Boolean(prof.ambientCalm && !this.bossMode);

    if (this.ctx) {
      const t = this.ctx.currentTime;
      this.musicDelay?.delayTime.setTargetAtTime(
        calm ? (prof.stepMs * 3) / 1000 : (prof.stepMs * 2) / 1000,
        t,
        0.08
      );
      this.musicReverbSend?.gain.setTargetAtTime(timbre.reverbSend, t, 0.25);
      this.musicBrightness?.frequency.setTargetAtTime(timbre.brightnessHz, t, 0.25);
      if (this.musicWarmth) {
        this.musicWarmth.curve = makeWarmthCurve(timbre.warmth);
      }
    }

    this.timer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || this.muted || this.musicPaused || this.musicVolume <= 0.005) {
        return;
      }
      // A recorded track replaces the sequencer (the boss theme always stays synthesized).
      if (this.fileMusicActive && !this.bossMode) return;

      const stepIdx = this.step % 16;
      const barIdx = Math.floor(this.step / 16) % prof.padChords.length;
      const swingOffset = stepIdx % 2 === 1 ? (prof.stepMs / 1000) * timbre.swing : 0;
      const now = this.ctx.currentTime + swingOffset;
      const barRootShift = prof.barBassRoots?.[barIdx] ?? 0;
      const dryDest = this.musicDryBus ?? this.musicBus!;
      const wetDest = this.musicEchoSend ?? this.musicBus!;
      const intensity = this.bossMode ? 1 : 0.45 + 0.55 * this.musicIntensity;
      // Subtle living breathing across the 8-bar phrase.
      const phraseBreath = 0.88 + 0.12 * Math.sin((barIdx / prof.padChords.length) * Math.PI * 2);

      const bassBar = prof.bassPhrases?.[barIdx % prof.bassPhrases.length] ?? prof.bassOffsets;
      const arpBar = prof.arpPhrases?.[barIdx % prof.arpPhrases.length] ?? prof.arpOffsets;
      const leadBar = prof.leadPhrases?.[barIdx % prof.leadPhrases.length] ?? prof.leadOffsets;
      const counterBar = prof.counterPhrases?.[barIdx % prof.counterPhrases.length] ?? null;
      const isEpic = Boolean(prof.epic && !this.bossMode);

      // 1. Magnetic sub bass (fundamental sine + warm harmonic body + subtle ducking on kick).
      const bassOff = bassBar[stepIdx];
      if (bassOff !== null && bassOff !== undefined) {
        const hz = this.midiHz(root + barRootShift + bassOff);
        const bassDur = calm ? 1.15 : isEpic ? 0.36 : 0.24;
        const bOsc = this.ctx.createOscillator();
        const bSub = this.ctx.createOscillator();
        const bFlt = this.ctx.createBiquadFilter();
        const bG = this.ctx.createGain();
        const bSubG = this.ctx.createGain();
        bOsc.type = prof.bassWave;
        bSub.type = 'sine';
        bOsc.frequency.setValueAtTime(hz, now);
        bSub.frequency.setValueAtTime(hz * 0.5, now);
        bSubG.gain.value = isEpic ? 0.42 : 0.35;
        bFlt.type = 'lowpass';
        bFlt.Q.value = this.bossMode ? 2.8 : isEpic ? 1.35 : 1.1;
        bFlt.frequency.setValueAtTime(prof.bassCutoff * (0.85 + 0.3 * intensity), now);
        bFlt.frequency.exponentialRampToValueAtTime(Math.max(95, prof.bassCutoff * (calm ? 0.5 : 0.32)), now + bassDur);
        bG.gain.setValueAtTime(0.0008, now);
        bG.gain.linearRampToValueAtTime((calm ? 0.14 : isEpic ? 0.175 : 0.19) * phraseBreath, now + (calm ? 0.06 : 0.012));
        bG.gain.exponentialRampToValueAtTime(0.0008, now + bassDur);
        bOsc.connect(bFlt);
        bSub.connect(bSubG);
        bSubG.connect(bFlt);
        bFlt.connect(bG);
        bG.connect(dryDest);
        bOsc.start(now);
        bSub.start(now);
        bOsc.stop(now + bassDur + 0.04);
        bSub.stop(now + bassDur + 0.04);
      }

      // 2. Signature arpeggio instrument (glass harmonica / clockwork pluck / steel kalimba / singing bowl).
      const arpOff = arpBar[stepIdx];
      if (arpOff !== null && arpOff !== undefined) {
        const aPan = this.ctx.createStereoPanner();
        // Flowing spatial pan arc instead of rigid alternating ping-pong.
        aPan.pan.value = Math.sin(this.step * 0.72) * 0.4;
        aPan.connect(wetDest);
        const velJitter = 0.86 + ((this.step * 17) % 11) * 0.025;
        playInstrumentNote(
          this.ctx,
          aPan,
          this.noiseBuffer,
          timbre.arpInstrument,
          this.midiHz(root + arpOff),
          calm ? 0.92 : isEpic ? 0.42 : 0.28,
          (calm ? 0.056 : isEpic ? 0.05 : 0.068) * intensity * velJitter * phraseBreath,
          now,
          ((this.step % 3) - 1) * (timbre.ensembleDetune * 0.4),
          0.75 + 0.35 * intensity
        );
      }

      // 3. Signature lyrical lead instrument + occasional ethereal 5th/octave shimmer.
      const leadOff = leadBar[stepIdx];
      if (leadOff !== null && leadOff !== undefined) {
        const lPan = this.ctx.createStereoPanner();
        lPan.pan.value = -0.14;
        lPan.connect(wetDest);
        const leadDur = calm ? 1.55 : isEpic ? 1.05 : 0.48;
        playInstrumentNote(
          this.ctx,
          lPan,
          this.noiseBuffer,
          timbre.leadInstrument,
          this.midiHz(root + leadOff),
          leadDur,
          (this.bossMode ? 0.088 : isEpic ? 0.072 : 0.068) * phraseBreath,
          now,
          (Math.random() - 0.5) * timbre.ensembleDetune * 0.5,
          0.85 + 0.25 * intensity
        );

        if (this.musicIntensity > 0.52 || isEpic || this.musicScene === 'ending' || this.musicScene === 'title' || this.musicScene === 'heart') {
          const rawShimmerMidi = root + leadOff + (barIdx % 4 === 2 ? 7 : 12);
          // Strictly keep shimmer in warm non-piercing register (<= E5 / MIDI 76).
          const shimmerMidi = rawShimmerMidi > 76 ? rawShimmerMidi - 12 : rawShimmerMidi;
          if (shimmerMidi >= root + 12 && shimmerMidi <= 76 && (!prof.swellBars || prof.swellBars.includes(barIdx))) {
            const sPan = this.ctx.createStereoPanner();
            sPan.pan.value = 0.24;
            sPan.connect(wetDest);
            playInstrumentNote(
              this.ctx,
              sPan,
              null,
              'glassHarmonica',
              this.midiHz(shimmerMidi),
              leadDur * 1.1,
              (isEpic ? 0.016 : 0.014) * intensity,
              now + 0.012,
              timbre.ensembleDetune * 0.3,
              0.7
            );
          }
        }
      }

      // 3b. Epic weaving counter-melody (warm orbital choir voice panned right for stereo grandeur).
      if (counterBar && this.musicIntensity > 0.32) {
        const counterOff = counterBar[stepIdx];
        if (counterOff !== null && counterOff !== undefined) {
          const cPan = this.ctx.createStereoPanner();
          cPan.pan.value = 0.32;
          cPan.connect(wetDest);
          const buildLift = barIdx >= 10 && barIdx <= 13 ? 1.18 : 0.9;
          playInstrumentNote(
            this.ctx,
            cPan,
            null,
            'orbitalChoir',
            this.midiHz(root + counterOff),
            1.65,
            0.03 * intensity * buildLift * phraseBreath,
            now + 0.018,
            timbre.ensembleDetune * 0.42,
            0.7
          );
        }
      }

      // 4. Biome-specific organic/industrial percussion with section-based bar entry/exit.
      const kickAllowed = !prof.kickBars || prof.kickBars.includes(barIdx);
      const snareAllowed = !prof.snareBars || prof.snareBars.includes(barIdx);
      const hatAllowed = !prof.hatBars || prof.hatBars.includes(barIdx);
      if (kickAllowed && prof.kickSteps.includes(stepIdx)) {
        this.kick(now, timbre.percussion);
        if (this.musicDuck && !calm) {
          this.musicDuck.gain.cancelScheduledValues(now);
          this.musicDuck.gain.setValueAtTime(isEpic ? 0.85 : 0.78, now);
          this.musicDuck.gain.exponentialRampToValueAtTime(1.0, now + 0.24);
        }
      }
      if (snareAllowed && prof.snareSteps.includes(stepIdx)) this.snare(now, timbre.percussion);
      if (hatAllowed && prof.hatSteps.includes(stepIdx) && (this.bossMode || this.musicIntensity > 0.42)) {
        this.hat(now, timbre.percussion);
      }

      // 5. Lush evolving stereo chord bed played through the scene's pad instrument.
      if (stepIdx === 0) {
        const chord = prof.padChords[barIdx];
        const dur = calm ? 3.9 : isEpic ? 3.15 : 2.1;
        chord.forEach((off, idx) => {
          const pPan = this.ctx!.createStereoPanner();
          const spread = chord.length <= 1 ? 0 : (idx / (chord.length - 1)) * 2 - 1;
          pPan.pan.value = spread * 0.5;
          pPan.connect(wetDest);
          playInstrumentNote(
            this.ctx!,
            pPan,
            null,
            timbre.padInstrument,
            this.midiHz(root + off),
            dur,
            this.bossMode ? 0.024 : isEpic ? 0.029 : 0.032,
            now + idx * (calm ? 0.032 : 0.018),
            (idx % 2 === 0 ? 1 : -1) * timbre.ensembleDetune,
            0.72
          );
        });

        // 5b. Cinematic low brass octave swell on climax/section bars only (true dynamic arc).
        const swellAllowed = prof.swellBars ? prof.swellBars.includes(barIdx) : barIdx % 2 === 0;
        if (isEpic && swellAllowed) {
          const swellRoot = root + barRootShift;
          playInstrumentNote(
            this.ctx!,
            wetDest,
            null,
            'bowedBrass',
            this.midiHz(swellRoot),
            dur * 0.92,
            0.032 * intensity * (barIdx === 12 || barIdx === 13 ? 1.18 : 0.9),
            now,
            -4,
            0.5
          );
        }
      }

      this.step++;
    }, prof.stepMs);
  }

  private kick(now: number, style: PercussionStyle = 'minimal'): void {
    const dest = this.musicDryBus ?? this.musicBus;
    if (!this.ctx || !dest) return;
    try {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      const isHeavy = style === 'boss' || style === 'industrial';
      const isTimpani = style === 'orchestral';
      const isCyber = style === 'cyber';
      osc.type = isHeavy || isCyber ? 'triangle' : 'sine';
      const f0 =
        style === 'boss' ? 128 :
        style === 'industrial' ? 105 :
        isCyber ? 118 :
        isTimpani ? 96 :
        style === 'clockwork' ? 92 : 68;
      const f1 = style === 'boss' ? 36 : isTimpani ? 46 : isCyber ? 40 : 32;
      const dur = style === 'sacred' || style === 'glacial' ? 0.42 : isTimpani ? 0.36 : isCyber ? 0.2 : isHeavy ? 0.17 : 0.24;
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(f1, now + dur * 0.85);
      const peak =
        style === 'boss' ? 0.26 :
        style === 'industrial' ? 0.19 :
        isCyber ? 0.2 :
        isTimpani ? 0.165 : 0.095;
      g.gain.setValueAtTime(peak, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      osc.connect(g);
      g.connect(dest);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch {
      // Ignore
    }
  }

  private snare(now: number, style: PercussionStyle = 'minimal'): void {
    const dest = this.musicDryBus ?? this.musicBus;
    if (!this.ctx || !dest || !this.noiseBuffer) return;
    try {
      const isOrch = style === 'orchestral';
      const isCyber = style === 'cyber';
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.value = style === 'boss' ? 1650 : isOrch ? 1350 : isCyber ? 2450 : 2100;
      flt.Q.value = style === 'boss' ? 1.8 : isOrch ? 1.0 : 1.3;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(style === 'boss' ? 0.08 : isCyber ? 0.062 : isOrch ? 0.045 : 0.048, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + (isOrch ? 0.16 : 0.11));
      src.connect(flt);
      flt.connect(g);
      g.connect(dest);
      src.start(now, Math.random() * 0.4, isOrch ? 0.17 : 0.12);

      // Metallic rim overtone (warm woodblock body on orchestral, tight clap snap on cyber)
      const rim = this.ctx.createOscillator();
      const rimG = this.ctx.createGain();
      rim.type = 'triangle';
      rim.frequency.setValueAtTime(style === 'boss' ? 420 : isOrch ? 260 : isCyber ? 520 : 340, now);
      rim.frequency.exponentialRampToValueAtTime(isOrch ? 110 : 140, now + 0.065);
      rimG.gain.setValueAtTime(style === 'boss' ? 0.075 : isCyber ? 0.048 : 0.04, now);
      rimG.gain.exponentialRampToValueAtTime(0.0008, now + 0.07);
      rim.connect(rimG);
      rimG.connect(dest);
      rim.start(now);
      rim.stop(now + 0.08);
    } catch {
      // Ignore
    }
  }

  private hat(now: number, style: PercussionStyle = 'minimal'): void {
    const dest = this.musicDryBus ?? this.musicBus;
    if (!this.ctx || !dest || !this.noiseBuffer) return;
    try {
      if (style === 'clockwork') {
        // Wooden/brass escapement tick instead of generic hi-hat!
        const tick = this.ctx.createOscillator();
        const tg = this.ctx.createGain();
        tick.type = 'triangle';
        tick.frequency.setValueAtTime(2150 + (this.step % 2) * 380, now);
        tick.frequency.exponentialRampToValueAtTime(980, now + 0.024);
        tg.gain.setValueAtTime(0.022, now);
        tg.gain.exponentialRampToValueAtTime(0.0008, now + 0.028);
        tick.connect(tg);
        tg.connect(dest);
        tick.start(now);
        tick.stop(now + 0.032);
        return;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const flt = this.ctx.createBiquadFilter();
      flt.type = style === 'boss' ? 'highpass' : 'bandpass';
      flt.frequency.value = style === 'boss' ? 5600 : style === 'cyber' ? 2800 : style === 'orchestral' ? 3100 : style === 'glacial' ? 3600 : 2800;
      flt.Q.value = style === 'glacial' ? 2.0 : 1.0;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(style === 'boss' ? 0.022 : style === 'cyber' ? 0.009 : style === 'orchestral' ? 0.011 : 0.01, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + (style === 'boss' ? 0.032 : style === 'orchestral' ? 0.095 : 0.065));
      src.connect(flt);
      flt.connect(g);
      g.connect(dest);
      src.start(now, Math.random() * 0.5, style === 'boss' ? 0.038 : style === 'orchestral' ? 0.1 : 0.075);
    } catch {
      // Ignore
    }
  }

  /** Metallic/crystalline FM bell helper for original blocks, items, and enemies. */
  private fmTone(
    f0: number,
    f1: number,
    dur: number,
    fmRatio: number,
    fmDepth: number,
    vol: number,
    delay = 0,
    pan = 0
  ): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    try {
      const t = this.ctx.currentTime + delay;
      const car = this.ctx.createOscillator();
      const mod = this.ctx.createOscillator();
      const modG = this.ctx.createGain();
      const g = this.ctx.createGain();
      car.type = 'sine';
      mod.type = 'sine';
      car.frequency.setValueAtTime(Math.max(24, f0), t);
      if (f1 !== f0) car.frequency.exponentialRampToValueAtTime(Math.max(24, f1), t + dur);
      mod.frequency.setValueAtTime(Math.max(24, f0 * fmRatio), t);
      if (f1 !== f0) mod.frequency.exponentialRampToValueAtTime(Math.max(24, f1 * fmRatio), t + dur);
      modG.gain.setValueAtTime(Math.max(1, f0 * fmDepth), t);
      modG.gain.exponentialRampToValueAtTime(0.5, t + dur * 0.8);
      g.gain.setValueAtTime(0.0006, t);
      g.gain.linearRampToValueAtTime(vol, t + Math.min(0.005, dur * 0.2));
      g.gain.exponentialRampToValueAtTime(0.0006, t + dur);
      mod.connect(modG);
      modG.connect(car.frequency);
      car.connect(g);
      if (Math.abs(pan) > 0.02) {
        const p = this.ctx.createStereoPanner();
        p.pan.value = Math.max(-1, Math.min(1, pan));
        g.connect(p);
        p.connect(this.sfxBus);
      } else {
        g.connect(this.sfxBus);
      }
      car.start(t);
      mod.start(t);
      car.stop(t + dur + 0.03);
      mod.stop(t + dur + 0.03);
    } catch {
      // Ignore
    }
  }

  private tone(
    f0: number,
    f1: number,
    dur: number,
    type: OscillatorType = 'triangle',
    vol = 0.14,
    delay = 0,
    jitter = true
  ): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    try {
      const p = jitter ? 0.94 + Math.random() * 0.12 : 1;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f0 * p, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, f1 * p), now + dur);
      g.gain.setValueAtTime(0.0008, now);
      g.gain.linearRampToValueAtTime(vol, now + Math.min(0.006, dur * 0.2));
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(g);
      g.connect(this.sfxBus);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch {
      // Ignore
    }
  }

  private noise(dur = 0.15, vol = 0.14, freq = 1000): void {
    if (!this.ctx || !this.sfxBus || !this.noiseBuffer || this.muted) return;
    try {
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(flt);
      flt.connect(g);
      g.connect(this.sfxBus);
      src.start(now, Math.random() * Math.max(0.05, 1.4 - dur), dur + 0.01);
    } catch {
      // Ignore
    }
  }

  public jump(): void {
    if (!this.canPlayDedup('jump', 28)) return;
    this.play(SFX.jump, { gain: this.mpGainTrim() });
  }

  public footstep(material: FootstepMaterial = 'metal'): void {
    if (!this.canPlayDedup(`foot:${material}`, 34)) return;
    const { patch, pitch } = footstepPatch(material);
    this.play(patch, { pitch, vary: 0.08, gain: this.mpGainTrim() });
  }

  public land(material: FootstepMaterial = 'metal'): void {
    if (!this.canPlayDedup('land', 30)) return;
    const { patch, pitch } = landPatch(material);
    this.play(patch, { pitch, gain: this.mpGainTrim() });
  }

  public bounce(): void {
    if (!this.canPlayDedup('bounce', 26)) return;
    this.play(SFX.bounce, { vary: 0.02, gain: this.mpGainTrim() });
  }
  public flip(up: boolean): void {
    if (!this.canPlayDedup(`flip:${up ? 1 : 0}`, 28)) return;
    this.play(up ? SFX.flipUp : SFX.flipDown, { vary: 0.02, gain: this.mpGainTrim() });
  }
  public dash(): void {
    if (!this.canPlayDedup('dash', 28)) return;
    this.play(SFX.dash, { gain: this.mpGainTrim() });
  }
  public freeze(): void {
    this.play(SFX.freeze, { vary: 0.01 });
  }
  /** `pan`: stereo position of the turret, −1 … 1. */
  public turretFire(pan = 0): void {
    this.play(SFX.turretFire, { pan, gain: 1.15 });
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playWavefoldVoice(bus.ctx, bus.out, { f0: 980, f1: 145, folds: 2.6, drive: 2.1, dur: 0.14, vol: 0.11, pan, filterHz0: 4200, filterHz1: 580 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public blinkerPing(): void {
    // Mischievous glitch-phantom double-chirp stutter (bitcrushed)
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playChatterBurst(bus.ctx, bus.out, { freqs: [1480, 740, 2180, 1080], stepSec: 0.036, durEach: 0.038, vol: 0.11, crushBits: 2.5, spreadPan: 0.35 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public blinkerWarp(): void {
    // Spacetime tear: Doppler scatter + bitcrushed glitch snap
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playDopplerSweep(bus.ctx, bus.out, { noise: this.noiseBuffer, f0: 420, f1: 4200, pan0: -0.6, pan1: 0.6, dur: 0.22, vol: 0.13, q: 2.8 });
      playChatterBurst(bus.ctx, bus.out, { freqs: [620, 2400, 880, 3100, 420], stepSec: 0.032, durEach: 0.044, vol: 0.11, crushBits: 2.2 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public destroy(): void {
    this.play(SFX.enemyDestroy, { vary: 0.03, gain: 1.2 });
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playSubImpact(bus.ctx, bus.out, { noise: this.noiseBuffer, subF0: 165, subF1: 28, dur: 0.42, vol: 0.18, drive: 2.8, clickHz: 2800 });
    } catch {
      // Ignore closed AudioContext.
    }
  }

  private enemyBus(): { ctx: AudioContext; out: AudioNode } | null {
    if (!this.ctx || !this.sfxBus || this.muted) return null;
    return { ctx: this.ctx, out: this.sfxBus };
  }
  public powerUp(): void {
    // Original D Lydian ascending steel-bell & glass harmonica bloom
    const notes = [587.33, 739.99, 830.61, 1174.66];
    notes.forEach((f, i) => {
      const delay = i * 0.082;
      const dur = i === notes.length - 1 ? 0.62 : 0.24;
      this.fmTone(f, f * 1.004, dur, 2.756, 0.34, 0.125, delay, (i - 1.5) * 0.2);
      this.tone(f * 2, f * 2.005, dur * 0.85, 'sine', 0.045, delay + 0.014, false);
    });
  }
  public plateDock(): void {
    // Forged steel mechanical latch + warm resonant steel tongue drum confirmation
    this.tone(185, 78, 0.075, 'triangle', 0.13, 0, false);
    this.noise(0.022, 0.07, 2900);
    this.fmTone(587.33, 587.33, 0.22, 2.76, 0.28, 0.11, 0.024, -0.1);
    this.fmTone(880, 880, 0.3, 2.0, 0.18, 0.095, 0.082, 0.12);
  }
  public keyPickup(): void {
    // Vintage brass tuning-fork cascade (D Lydian crystal chime)
    this.fmTone(739.99, 739.99, 0.2, 2.756, 0.38, 0.11, 0, -0.22);
    this.fmTone(830.61, 830.61, 0.22, 2.756, 0.32, 0.1, 0.055, 0.18);
    this.fmTone(1174.66, 1174.66, 0.28, 3.0, 0.24, 0.11, 0.11, -0.08);
    this.fmTone(1479.98, 1488.0, 0.44, 2.756, 0.18, 0.095, 0.165, 0.12);
  }
  public keyFly(): void {
    // Shimmering key flight arc with Doppler glass shimmer
    this.fmTone(880, 1661.22, 0.26, 2.76, 0.26, 0.09, 0, 0.25);
    this.tone(1318.5, 2217.46, 0.22, 'sine', 0.055, 0.045, false);
  }
  public keyLockTurn(): void {
    // Heavy vintage brass deadbolt double-clack + harmonic tumbler ring
    this.noise(0.032, 0.1, 3400);
    this.fmTone(1180, 860, 0.06, 2.756, 0.65, 0.11, 0.015);
    this.tone(240, 110, 0.095, 'triangle', 0.13, 0.155, false);
    this.fmTone(1479.98, 1975.53, 0.2, 2.756, 0.28, 0.09, 0.175);
  }
  public doorOpen(): void {
    // Heavy hydraulic vault unlatch + sub-steel thud + resonant cathedral open-fifth bloom
    this.tone(125, 38, 0.44, 'triangle', 0.18, 0, false);
    this.tone(165, 330, 0.52, 'sine', 0.08, 0.06, false);
    this.sweptNoise(0.58, 0.095, 420, 1280, 'bandpass', 1.4);
    [293.66, 440.0, 587.33, 830.61].forEach((f, i) => {
      const d = 0.08 + i * 0.085;
      this.fmTone(f, f * 1.003, i === 3 ? 0.58 : 0.28, 2.756, 0.2, 0.085, d, (i - 1.5) * 0.22);
    });
  }
  public powerSwitch(isOn: boolean): void {
    // Crisp electromechanical lever snap + tuned relay coil ring
    this.noise(0.028, 0.135, isOn ? 2750 : 1480);
    this.fmTone(isOn ? 280 : 420, isOn ? 587.33 : 196, 0.075, 2.4, 0.48, 0.14, 0);
    this.fmTone(isOn ? 880 : 293.66, isOn ? 1174.66 : 220, 0.16, 2.756, 0.22, 0.095, 0.028);
    if (isOn) this.fmTone(1479.98, 1661.22, 0.16, 3.0, 0.18, 0.055, 0.06);
  }
  public gateOpen(opening = true): void {
    if (opening) {
      this.fmTone(293.66, 587.33, 0.2, 2.756, 0.25, 0.088, 0, -0.18);
      this.fmTone(587.33, 880, 0.26, 2.0, 0.18, 0.072, 0.055, 0.18);
      this.sweptNoise(0.14, 0.048, 900, 2600, 'bandpass', 1.6);
    } else {
      this.fmTone(440, 185, 0.18, 2.4, 0.35, 0.08, 0);
      this.sweptNoise(0.11, 0.042, 1600, 520, 'bandpass', 1.5);
    }
  }
  public bridgeDeploy(): void {
    [587.33, 830.61, 1174.66].forEach((f, i) =>
      this.fmTone(f, f * 1.004, 0.24, 2.756, 0.22, 0.068, i * 0.046, (i - 1) * 0.25)
    );
  }
  public bulletBlock(): void {
    // Forged alloy shield ricochet ping
    this.fmTone(980, 410, 0.11, 2.756, 0.85, 0.1);
    this.fmTone(1820, 1240, 0.08, 1.618, 0.5, 0.06, 0.012);
    this.noise(0.032, 0.048, 3200);
  }
  public shard(mega = false, comboIdx = 0): void {
    if (mega) {
      // Celestial D Lydian singing bowl bloom
      [587.33, 880.0, 1174.66, 1661.22].forEach((f, i) => {
        this.fmTone(f, f * 1.004, i === 3 ? 0.65 : 0.32, 2.756, 0.24, 0.11, i * 0.056, (i - 1.5) * 0.28);
      });
      return;
    }
    const base = shardNoteHz(comboIdx);
    // Glass harmonica pearl in D Lydian (#4 sparkle) + harmonic tail
    this.fmTone(base, base * 1.002, 0.22, 3.0, 0.2, 0.105, 0, -0.14);
    this.fmTone(base * 1.5, base * 1.503, 0.28, 2.756, 0.16, 0.075, 0.044, 0.16);
    this.tone(base * 2, base * 2.008, 0.22, 'sine', 0.032, 0.08, false);
  }
  public checkpoint(): void {
    // Tibetan bronze singing bowl + subtle orbital telemetry handshake
    this.fmTone(293.66, 293.66, 0.72, 2.71, 0.26, 0.095, 0, -0.15);
    this.fmTone(587.33, 587.33, 0.58, 2.71, 0.2, 0.075, 0.055, 0.15);
    this.fmTone(830.61, 830.61, 0.48, 3.0, 0.15, 0.055, 0.11, -0.08);
    this.fmTone(1174.66, 1178.0, 0.62, 2.756, 0.14, 0.06, 0.16, 0.08);
  }
  public celesteDeath(): void {
    this.play(SFX.death, { vary: 0 });
  }
  public celesteReform(): void {
    this.play(SFX.reform, { vary: 0 });
  }
  public fastTravelWarp(): void {
    // Phase-shifted glass harmonica vortex cascade
    [440, 587.33, 830.61, 1174.66, 1661.22].forEach((f, i) =>
      this.fmTone(f, f * 1.04, 0.34, 2.756, 0.22, 0.088, i * 0.046, (i - 2) * 0.2)
    );
    this.sweptNoise(0.32, 0.065, 620, 3800, 'bandpass', 2.0);
  }
  public portalWarp(isCyan: boolean): void {
    const base = isCyan ? 523.25 : 415.3;
    this.fmTone(base, isCyan ? base * 2.0 : base * 0.5, 0.26, 2.756, 0.38, 0.115, 0, isCyan ? -0.25 : 0.25);
    this.fmTone(base * 1.5, isCyan ? base * 0.8 : base * 1.9, 0.26, 2.0, 0.25, 0.082, 0.036, isCyan ? 0.25 : -0.25);
    this.tone(base * 2.5, base * (isCyan ? 3.1 : 1.6), 0.22, 'sine', 0.05, 0.072, false);
    this.sweptNoise(0.18, 0.068, isCyan ? 900 : 2800, isCyan ? 3600 : 720, 'bandpass', 2.2);
  }
  public switchBlock(isOn: boolean): void {
    // Tuned wooden-steel flip block resonance
    const f0 = isOn ? 587.33 : 659.25;
    const f1 = isOn ? 1174.66 : 392.0;
    this.fmTone(f0, f1, 0.14, 2.756, 0.35, 0.125, 0);
    this.fmTone(f1, f1 * 1.08, 0.2, 2.0, 0.18, 0.082, 0.042);
  }
  public hurt(): void {
    this.play(SFX.hurt, { vary: 0.02 });
  }
  public victory(): void {
    [440, 587.33, 739.99, 830.61, 1174.66].forEach((f, i) =>
      this.fmTone(f, f * 1.005, i === 4 ? 0.85 : 0.42, 2.756, 0.24, 0.115, i * 0.095, (i - 2) * 0.22)
    );
  }
  public editorPlace(): void {
    this.fmTone(460, 587.33, 0.065, 2.76, 0.28, 0.068, 0);
  }
  public editorErase(): void {
    this.fmTone(290, 165, 0.065, 2.0, 0.2, 0.062, 0);
  }
  public uiHover(): void {
    if (!this.canPlayDedup('uiHover', 220)) return;
    this.fmTone(420, 480, 0.032, 3.0, 0.14, 0.011, 0);
  }
  public uiClick(primary = false): void {
    if (!this.canPlayDedup('uiClick', 65)) return;
    if (primary) {
      this.fmTone(520, 780, 0.08, 2.756, 0.22, 0.045, 0);
      this.fmTone(880, 1174.66, 0.09, 3.0, 0.16, 0.026, 0.018);
    } else {
      this.fmTone(440, 590, 0.052, 2.756, 0.18, 0.03, 0);
    }
  }
  public tubeRotate(): void {
    this.fmTone(340, 520, 0.09, 2.4, 0.32, 0.105, 0);
    this.fmTone(680, 960, 0.11, 2.756, 0.18, 0.072, 0.03);
  }
  public slowTime(): void {
    this.play(SFX.slowTime, { vary: 0 });
  }
  public magnetPulse(attract: boolean): void {
    this.play(attract ? SFX.magnetAttract : SFX.magnetRepel, { gain: 0.7 });
  }
  public airJump(): void {
    if (!this.canPlayDedup('airJump', 28)) return;
    this.play(SFX.airJump, { vary: 0.02, gain: this.mpGainTrim() });
  }
  public bubblePop(): void {
    if (!this.canPlayDedup('bubblePop', 30)) return;
    this.softTone(420, 980, 0.09, 'sine', 0.12 * this.mpGainTrim(), 0, 0.003);
    this.softTone(980, 1480, 0.075, 'triangle', 0.08 * this.mpGainTrim(), 0.022, 0.002);
    this.noise(0.035, 0.045 * this.mpGainTrim(), 3200);
  }
  public alarmPing(): void {
    // Paranoid Siren Warden: sharp ring-mod sonar telegraph
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playRingModVoice(bus.ctx, bus.out, { f0: 1174.66, modHz0: 260, dur: 0.34, vol: 0.13, fold: 2.0, filterHz: 3800 });
      playChatterBurst(bus.ctx, bus.out, { freqs: [2200, 1760], stepSec: 0.045, durEach: 0.028, vol: 0.085, wave: 'square', crushBits: 3 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public alarmWave(): void {
    // Massive megaphone brass klaxon shockwave
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playWavefoldVoice(bus.ctx, bus.out, { f0: 740, f1: 260, folds: 3.0, drive: 2.2, dur: 0.42, vol: 0.16, filterHz0: 3600, filterHz1: 720 });
      playRingModVoice(bus.ctx, bus.out, { f0: 587.33, f1: 310, modHz0: 145, dur: 0.38, vol: 0.12, delay: 0.03 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public magnetPull(): void {
    // Grumpy Sub-Reactor: sucking magnetic vortex
    this.play(SFX.magnetAttract, { gain: 1.15 });
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playWavefoldVoice(bus.ctx, bus.out, { f0: 62, f1: 145, folds: 2.4, dur: 0.34, vol: 0.14, filterHz0: 680 });
      playRingModVoice(bus.ctx, bus.out, { f0: 110, f1: 220, modHz0: 32, dur: 0.32, vol: 0.09, filterHz: 900 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public magnetRepulse(): void {
    // Seismic electromagnetic shotgun blast
    this.play(SFX.magnetRepel, { gain: 1.2 });
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playSubImpact(bus.ctx, bus.out, { noise: this.noiseBuffer, subF0: 210, subF1: 34, dur: 0.36, vol: 0.2, drive: 3.0 });
      playWavefoldVoice(bus.ctx, bus.out, { f0: 420, f1: 88, folds: 2.8, dur: 0.28, vol: 0.12 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public mantaBreach(): void {
    // Abyssal Whale-Glider: majestic Doppler formant song erupting through spray
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playFormantVoice(bus.ctx, bus.out, { f0: 196, f1: 520, vowel0: 'u', vowel1: 'a', dur: 0.42, vol: 0.18, attack: 0.06 });
      playDopplerSweep(bus.ctx, bus.out, { noise: this.noiseBuffer, f0: 480, f1: 3200, pan0: -0.45, pan1: 0.45, dur: 0.38, vol: 0.15, q: 1.5 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public bossBeam(): void {
    // Orbital Sovereign Titan: roaring wavefolded iron plasma beam + sub surge
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playWavefoldVoice(bus.ctx, bus.out, { f0: 110, f1: 330, folds: 3.6, drive: 2.4, dur: 0.56, vol: 0.2, filterHz0: 4400 });
      playRingModVoice(bus.ctx, bus.out, { f0: 145, f1: 420, modHz0: 68, modHz1: 180, dur: 0.54, vol: 0.16, fold: 2.2 });
      playFormantVoice(bus.ctx, bus.out, { f0: 98, f1: 210, vowel0: 'growl', vowel1: 'a', dur: 0.5, vol: 0.17 });
      playDopplerSweep(bus.ctx, bus.out, { noise: this.noiseBuffer, f0: 620, f1: 3400, pan0: -0.35, pan1: 0.35, dur: 0.5, vol: 0.14, q: 1.8 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public bossSlam(): void {
    // Earth-shaking apocalyptic titan anvil slam
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playSubImpact(bus.ctx, bus.out, { noise: this.noiseBuffer, subF0: 195, subF1: 26, dur: 0.52, vol: 0.28, drive: 3.6, clickHz: 1800 });
      playCombTwang(bus.ctx, bus.out, this.noiseBuffer, { hz: 98, dur: 0.62, vol: 0.16, feedback: 0.94, bright: 3.5 });
      playWavefoldVoice(bus.ctx, bus.out, { f0: 180, f1: 46, folds: 3.0, dur: 0.34, vol: 0.16 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public bossHit(): void {
    // Visceral titan armor crack + triumphant metallic stagger
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playSubImpact(bus.ctx, bus.out, { noise: this.noiseBuffer, subF0: 240, subF1: 48, dur: 0.34, vol: 0.22, drive: 3.0 });
      playFormantVoice(bus.ctx, bus.out, { f0: 145, f1: 72, vowel0: 'a', vowel1: 'growl', dur: 0.36, vol: 0.18, crushBits: 3.5 });
      playCombTwang(bus.ctx, bus.out, this.noiseBuffer, { hz: 880, dur: 0.38, vol: 0.12, feedback: 0.92, bright: 4.5 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public tubeGrab(): void {
    this.fmTone(280, 560, 0.13, 2.0, 0.25, 0.115, 0);
    this.fmTone(560, 740, 0.11, 2.756, 0.18, 0.08, 0.04);
  }
  public tubeSnap(): void {
    this.fmTone(480, 220, 0.095, 2.4, 0.35, 0.125, 0);
    this.fmTone(660, 1046.5, 0.15, 2.756, 0.2, 0.095, 0.03);
  }
  public cutterArm(): void {
    // Cold Samurai Executioner: forged steel draw "SHIIING!"
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playCombTwang(bus.ctx, bus.out, this.noiseBuffer, { hz: 1046.5, dur: 0.38, vol: 0.14, feedback: 0.95, bright: 6.0 });
      playWavefoldVoice(bus.ctx, bus.out, { f0: 360, f1: 1380, folds: 2.2, dur: 0.26, vol: 0.09 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public cutterSlash(): void {
    // Lethal guillotine wavefold cut + Doppler air tear
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playDopplerSweep(bus.ctx, bus.out, { noise: this.noiseBuffer, f0: 5200, f1: 980, pan0: -0.5, pan1: 0.5, dur: 0.22, vol: 0.17, q: 2.6, toneHz: 1480 });
      playCombTwang(bus.ctx, bus.out, this.noiseBuffer, { hz: 740, dur: 0.34, vol: 0.15, feedback: 0.93, bright: 5.0 });
      playSubImpact(bus.ctx, bus.out, { noise: null, subF0: 190, subF1: 42, dur: 0.2, vol: 0.15, drive: 2.6 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public lensAlign(): void {
    // Celestial Prism Oracle: crystalline ring-mod focus lock
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playRingModVoice(bus.ctx, bus.out, { f0: 1174.66, f1: 1661.22, modHz0: 587.33, dur: 0.28, vol: 0.095, filterHz: 6200 });
      playCombTwang(bus.ctx, bus.out, this.noiseBuffer, { hz: 1661.22, dur: 0.34, vol: 0.09, feedback: 0.94, delay: 0.05 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public lensFire(): void {
    // Focused solar-prism laser crack
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playWavefoldVoice(bus.ctx, bus.out, { f0: 1680, f1: 380, folds: 3.0, dur: 0.34, vol: 0.14, filterHz0: 5400, filterHz1: 900 });
      playDopplerSweep(bus.ctx, bus.out, { noise: this.noiseBuffer, f0: 4800, f1: 1200, pan0: 0.3, pan1: -0.3, dur: 0.28, vol: 0.14, q: 2.4 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public coilTension(): void {
    // Manic Tesla Fiend: buzzing Jacob's-ladder charge scream
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playChatterBurst(bus.ctx, bus.out, { freqs: [220, 440, 310, 620, 480, 980], stepSec: 0.044, durEach: 0.052, vol: 0.11, wave: 'sawtooth', crushBits: 2.2 });
      playWavefoldVoice(bus.ctx, bus.out, { f0: 185, f1: 660, folds: 3.4, dur: 0.3, vol: 0.11 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public coilStrike(): void {
    // High-voltage thunderbolt smash!
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playSubImpact(bus.ctx, bus.out, { noise: this.noiseBuffer, subF0: 210, subF1: 34, dur: 0.34, vol: 0.21, drive: 3.4, clickHz: 4200 });
      playChatterBurst(bus.ctx, bus.out, { freqs: [1980, 380, 2460, 290, 1480], stepSec: 0.028, durEach: 0.04, vol: 0.11, crushBits: 2.0 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public coilAnchor(): void {
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playSubImpact(bus.ctx, bus.out, { noise: this.noiseBuffer, subF0: 185, subF1: 42, dur: 0.26, vol: 0.19, drive: 2.6 });
      playCombTwang(bus.ctx, bus.out, this.noiseBuffer, { hz: 540, dur: 0.28, vol: 0.12, feedback: 0.91 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public armoredParry(): void {
    // Iron Knight anvil ricochet ring (warmed & bounded)
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playCombTwang(bus.ctx, bus.out, this.noiseBuffer, { hz: 784, dur: 0.36, vol: 0.15, feedback: 0.83, bright: 2.6, pan: -0.2 });
      playRingModVoice(bus.ctx, bus.out, { f0: 587, f1: 880, modHz0: 220, dur: 0.22, vol: 0.11, fold: 1.4, filterHz: 1850, pan: 0.2 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public tetherScissor(): void {
    // Puppeteer Wire Spider: menacing metallic shears cocking
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playCombTwang(bus.ctx, bus.out, this.noiseBuffer, { hz: 523, dur: 0.24, vol: 0.12, feedback: 0.82, bright: 2.6 });
      playRingModVoice(bus.ctx, bus.out, { f0: 440, f1: 740, modHz0: 165, dur: 0.24, vol: 0.09, fold: 1.4, filterHz: 1650 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public tetherSlice(): void {
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playDopplerSweep(bus.ctx, bus.out, { noise: this.noiseBuffer, f0: 2400, f1: 720, pan0: -0.4, pan1: 0.4, dur: 0.2, vol: 0.14, q: 1.8, toneHz: 740 });
      playCombTwang(bus.ctx, bus.out, this.noiseBuffer, { hz: 392, dur: 0.36, vol: 0.13, feedback: 0.82 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public tetherCut(): void {
    // Violent snapped steel suspension cable!
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playCombTwang(bus.ctx, bus.out, this.noiseBuffer, { hz: 220, dur: 0.56, vol: 0.16, feedback: 0.83, bright: 2.6 });
      playWavefoldVoice(bus.ctx, bus.out, { f0: 780, f1: 210, folds: 1.6, dur: 0.24, vol: 0.12, filterHz0: 1650 });
      playSubImpact(bus.ctx, bus.out, { noise: this.noiseBuffer, subF0: 180, subF1: 42, dur: 0.24, vol: 0.14 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public latticeRelayJump(): void {
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playChatterBurst(bus.ctx, bus.out, { freqs: [659, 880, 1175], stepSec: 0.036, durEach: 0.06, vol: 0.1, crushBits: 5.5, spreadPan: 0.25 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public latticeShift(): void {
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playRingModVoice(bus.ctx, bus.out, { f0: 330, f1: 659.25, modHz0: 165, dur: 0.22, vol: 0.1, filterHz: 1750 });
      playCombTwang(bus.ctx, bus.out, this.noiseBuffer, { hz: 493.88, dur: 0.24, vol: 0.1, feedback: 0.82 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public latticeShatter(): void {
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playChatterBurst(bus.ctx, bus.out, { freqs: [1175, 880, 1318, 659, 988], stepSec: 0.032, durEach: 0.09, vol: 0.11, crushBits: 5.5, spreadPan: 0.4 });
      playSubImpact(bus.ctx, bus.out, { noise: this.noiseBuffer, subF0: 195, subF1: 42, dur: 0.3, vol: 0.16 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public horizonSlingshot(): void {
    // Singularity Choir Titan: roaring gravity whip launch!
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playFormantVoice(bus.ctx, bus.out, { f0: 146.83, f1: 587.33, vowel0: 'o', vowel1: 'a', dur: 0.36, vol: 0.17 });
      playDopplerSweep(bus.ctx, bus.out, { noise: this.noiseBuffer, f0: 320, f1: 2800, pan0: -0.5, pan1: 0.5, dur: 0.34, vol: 0.15, q: 2.0 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public horizonTide(): void {
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playFormantVoice(bus.ctx, bus.out, { f0: 220, f1: 73.42, vowel0: 'a', vowel1: 'u', dur: 0.46, vol: 0.18 });
      playRingModVoice(bus.ctx, bus.out, { f0: 146.83, f1: 73.42, modHz0: 42, dur: 0.42, vol: 0.13, filterHz: 1100 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public horizonInvert(): void {
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playRingModVoice(bus.ctx, bus.out, { f0: 146.83, f1: 740, modHz0: 68, modHz1: 240, dur: 0.32, vol: 0.14, fold: 2.0 });
      playFormantVoice(bus.ctx, bus.out, { f0: 370, f1: 98, vowel0: 'i', vowel1: 'u', dur: 0.28, vol: 0.14, delay: 0.08 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public horizonCrit(): void {
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playSubImpact(bus.ctx, bus.out, { noise: this.noiseBuffer, subF0: 240, subF1: 30, dur: 0.46, vol: 0.24, drive: 3.2 });
      playFormantVoice(bus.ctx, bus.out, { f0: 440, f1: 880, vowel0: 'a', vowel1: 'o', dur: 0.38, vol: 0.16, delay: 0.02 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  // Unit V-18 Pendulum SFX — colossal haunted cathedral clock & guillotine
  public pendulumZenith(): void {
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playCombTwang(bus.ctx, bus.out, this.noiseBuffer, { hz: 293.66, dur: 0.44, vol: 0.12, feedback: 0.92 });
      playDopplerSweep(bus.ctx, bus.out, { noise: this.noiseBuffer, f0: 780, f1: 2200, pan0: -0.3, pan1: 0.3, dur: 0.36, vol: 0.09, q: 2.0 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public pendulumWhip(): void {
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playDopplerSweep(bus.ctx, bus.out, { noise: this.noiseBuffer, f0: 3400, f1: 620, pan0: -0.65, pan1: 0.65, dur: 0.3, vol: 0.22, q: 1.9, toneHz: 520 });
      playWavefoldVoice(bus.ctx, bus.out, { f0: 480, f1: 96, folds: 2.5, dur: 0.24, vol: 0.14 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public pendulumNadir(): void {
    // Deep bronze cathedral gong at bottom of swing!
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playSubImpact(bus.ctx, bus.out, { noise: this.noiseBuffer, subF0: 145, subF1: 26, dur: 0.48, vol: 0.26, drive: 3.0 });
      playCombTwang(bus.ctx, bus.out, this.noiseBuffer, { hz: 146.83, dur: 0.68, vol: 0.18, feedback: 0.95, bright: 3.0 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public pendulumClutch(): void {
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playCombTwang(bus.ctx, bus.out, this.noiseBuffer, { hz: 660, dur: 0.18, vol: 0.14, feedback: 0.82, bright: 2.6 });
      playChatterBurst(bus.ctx, bus.out, { freqs: [920, 660, 480], stepSec: 0.04, durEach: 0.032, vol: 0.1, wave: 'triangle', crushBits: 5.5 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public pendulumPerturb(): void {
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playCombTwang(bus.ctx, bus.out, this.noiseBuffer, { hz: 392, dur: 0.26, vol: 0.13, feedback: 0.82 });
      playRingModVoice(bus.ctx, bus.out, { f0: 420, f1: 210, modHz0: 110, dur: 0.2, vol: 0.1, filterHz: 1450 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public pendulumCrit(): void {
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playSubImpact(bus.ctx, bus.out, { noise: this.noiseBuffer, subF0: 165, subF1: 24, dur: 0.46, vol: 0.22, drive: 2.0 });
      playCombTwang(bus.ctx, bus.out, this.noiseBuffer, { hz: 880, dur: 0.42, vol: 0.14, feedback: 0.83, bright: 2.6 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  // Unit R-29 Glaive SFX — cocky acrobatic razor-blade assassin
  public glaiveThrow(heavy = false): void {
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playDopplerSweep(bus.ctx, bus.out, { noise: this.noiseBuffer, f0: heavy ? 2200 : 1850, f1: 620, pan0: -0.55, pan1: 0.55, dur: heavy ? 0.34 : 0.24, vol: 0.17, q: 1.8, toneHz: heavy ? 420 : 580 });
      playCombTwang(bus.ctx, bus.out, this.noiseBuffer, { hz: heavy ? 523.25 : 659.25, dur: 0.3, vol: 0.13, feedback: 0.82, bright: 2.5 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public glaiveApex(): void {
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playCombTwang(bus.ctx, bus.out, this.noiseBuffer, { hz: 784, dur: 0.26, vol: 0.12, feedback: 0.82, bright: 2.4 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public glaiveCatch(): void {
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playCombTwang(bus.ctx, bus.out, this.noiseBuffer, { hz: 493.88, dur: 0.18, vol: 0.14, feedback: 0.82 });
      playWavefoldVoice(bus.ctx, bus.out, { f0: 880, f1: 440, folds: 1.5, dur: 0.1, vol: 0.09, filterHz0: 1650 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public glaiveDeflect(): void {
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      [493.88, 659.25, 880].forEach((hz, i) => {
        playCombTwang(bus.ctx, bus.out, this.noiseBuffer, { hz, dur: 0.32, vol: 0.12, feedback: 0.83, delay: i * 0.018, pan: (i - 1) * 0.3 });
      });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public glaiveDart(): void {
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playDopplerSweep(bus.ctx, bus.out, { noise: this.noiseBuffer, f0: 2400, f1: 720, pan0: -0.45, pan1: 0.45, dur: 0.14, vol: 0.14, q: 1.9, toneHz: 740 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public glaiveCrit(): void {
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playSubImpact(bus.ctx, bus.out, { noise: this.noiseBuffer, subF0: 145, subF1: 24, dur: 0.44, vol: 0.22, drive: 2.0 });
      playCombTwang(bus.ctx, bus.out, this.noiseBuffer, { hz: 659.25, dur: 0.42, vol: 0.14, feedback: 0.83, bright: 2.5 });
      playCombTwang(bus.ctx, bus.out, this.noiseBuffer, { hz: 880, dur: 0.36, vol: 0.12, feedback: 0.83, delay: 0.03 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  // Unit D-30 Dredge SFX — abyssal submarine leviathan sonar & crushing hull breach
  public dredgeSonar(): void {
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playCombTwang(bus.ctx, bus.out, this.noiseBuffer, { hz: 587.33, dur: 0.72, vol: 0.14, feedback: 0.83, bright: 1.9 });
      playRingModVoice(bus.ctx, bus.out, { f0: 587.33, modHz0: 24, dur: 0.62, vol: 0.08, filterHz: 1450 });
      playFormantVoice(bus.ctx, bus.out, { f0: 68, f1: 118, vowel0: 'u', vowel1: 'growl', dur: 0.38, vol: 0.15 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public dredgeBreach(heavy = false): void {
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playSubImpact(bus.ctx, bus.out, { noise: this.noiseBuffer, subF0: heavy ? 145 : 112, subF1: 28, dur: 0.42, vol: heavy ? 0.22 : 0.18, drive: 2.0 });
      playDopplerSweep(bus.ctx, bus.out, { noise: this.noiseBuffer, f0: 420, f1: 1900, pan0: -0.4, pan1: 0.4, dur: 0.36, vol: 0.15, q: 1.4 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public dredgeDive(): void {
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playFormantVoice(bus.ctx, bus.out, { f0: 195, f1: 42, vowel0: 'o', vowel1: 'u', dur: 0.34, vol: 0.16 });
      playDopplerSweep(bus.ctx, bus.out, { noise: this.noiseBuffer, f0: 1200, f1: 220, pan0: 0.25, pan1: -0.25, dur: 0.28, vol: 0.12, q: 1.5 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public dredgeMineBlast(isCyan = false): void {
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playSubImpact(bus.ctx, bus.out, { noise: this.noiseBuffer, subF0: isCyan ? 155 : 120, subF1: 24, dur: 0.44, vol: 0.22, drive: 2.0 });
      if (isCyan) {
        playCombTwang(bus.ctx, bus.out, this.noiseBuffer, { hz: 523.25, dur: 0.34, vol: 0.13, feedback: 0.83, pan: -0.2 });
        playCombTwang(bus.ctx, bus.out, this.noiseBuffer, { hz: 784, dur: 0.36, vol: 0.11, feedback: 0.83, delay: 0.03, pan: 0.2 });
      } else {
        playWavefoldVoice(bus.ctx, bus.out, { f0: 165, f1: 48, folds: 1.6, dur: 0.3, vol: 0.13, filterHz0: 1200 });
      }
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public dredgeCrit(): void {
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playSubImpact(bus.ctx, bus.out, { noise: this.noiseBuffer, subF0: 140, subF1: 22, dur: 0.48, vol: 0.22, drive: 2.0 });
      playCombTwang(bus.ctx, bus.out, this.noiseBuffer, { hz: 493.88, dur: 0.38, vol: 0.14, feedback: 0.83, pan: -0.2 });
      playCombTwang(bus.ctx, bus.out, this.noiseBuffer, { hz: 784, dur: 0.4, vol: 0.12, feedback: 0.83, delay: 0.03, pan: 0.2 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  // Unit R-08 The Shooter (Tri-Rail Heavy Artillery) — cold locking turbine & low punchy rails
  public shooterLock(): void {
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playRingModVoice(bus.ctx, bus.out, { f0: 260, f1: 620, modHz0: 95, modHz1: 185, dur: 0.38, vol: 0.12, fold: 1.4, filterHz: 1550 });
      playChatterBurst(bus.ctx, bus.out, { freqs: [1046, 784, 1240], stepSec: 0.044, durEach: 0.032, vol: 0.1, crushBits: 5.5, delay: 0.24 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public shooterShot(railIdx: number): void {
    const pitchMult = railIdx === 0 ? 1.12 : railIdx === 1 ? 1.0 : 0.88;
    const pan = railIdx === 0 ? -0.32 : railIdx === 2 ? 0.32 : 0;
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playSubImpact(bus.ctx, bus.out, { noise: this.noiseBuffer, subF0: 175 * pitchMult, subF1: 32, dur: 0.22, vol: 0.2, drive: 2.0, clickHz: 1600 * pitchMult, pan });
      playWavefoldVoice(bus.ctx, bus.out, { f0: 520 * pitchMult, f1: 110 * pitchMult, folds: 1.6, drive: 1.4, dur: 0.18, vol: 0.13, filterHz0: 1850, filterHz1: 520, pan });
      playCombTwang(bus.ctx, bus.out, this.noiseBuffer, { hz: 880 * pitchMult, dur: 0.12, vol: 0.08, feedback: 0.8, delay: 0.02, pan });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public shooterCool(): void {
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playDopplerSweep(bus.ctx, bus.out, { noise: this.noiseBuffer, f0: 2400, f1: 680, pan0: -0.25, pan1: 0.25, dur: 0.56, vol: 0.12, q: 1.4 });
      playRingModVoice(bus.ctx, bus.out, { f0: 360, f1: 165, modHz0: 95, modHz1: 38, dur: 0.38, vol: 0.08, filterHz: 1200 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public shooterHit(isCrit = false): void {
    const m = isCrit ? 1.15 : 1.0;
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playSubImpact(bus.ctx, bus.out, { noise: this.noiseBuffer, subF0: 160, subF1: 30, dur: 0.28, vol: 0.19 * m, drive: 2.0 });
      playCombTwang(bus.ctx, bus.out, this.noiseBuffer, { hz: 740, dur: 0.28, vol: 0.12 * m, feedback: 0.82, bright: 2.5 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public hackConnect(): void {
    this.play(SFX.hackConnect, { vary: 0, gain: 1.25 });
  }
  public hackEject(): void {
    this.play(SFX.hackEject, { vary: 0, gain: 1.2 });
  }
  public hackAction(): void {
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playChatterBurst(bus.ctx, bus.out, { freqs: [520, 780, 1040], stepSec: 0.036, durEach: 0.048, vol: 0.1, crushBits: 5.5 });
    } catch {
      // Ignore closed AudioContext.
    }
  }
  public hackAlert(): void {
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playWavefoldVoice(bus.ctx, bus.out, { f0: 587.33, f1: 440, folds: 1.5, dur: 0.12, vol: 0.12, filterHz0: 1600 });
      playWavefoldVoice(bus.ctx, bus.out, { f0: 659.25, f1: 392, folds: 1.5, dur: 0.14, vol: 0.12, delay: 0.12, filterHz0: 1600 });
    } catch {
      // Ignore closed AudioContext.
    }
  }

  private softTone(
    f0: number,
    f1: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    delay = 0,
    attack = 0.004,
    out?: AudioNode | null
  ): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    try {
      const t = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(28, f0), t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, f1), t + dur);
      g.gain.setValueAtTime(0.0008, t);
      g.gain.linearRampToValueAtTime(vol, t + Math.min(attack, dur * 0.35));
      g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      osc.connect(g);
      g.connect(out ?? this.sfxBus);
      osc.start(t);
      osc.stop(t + dur + 0.015);
    } catch {
      // Ignore node creation failures.
    }
  }

  /** Filtered noise whose filter frequency glides from f0 to f1 (whooshes, rumbles). */
  private sweptNoise(dur: number, vol: number, f0: number, f1: number, type: BiquadFilterType, q: number): void {
    if (!this.ctx || !this.sfxBus || !this.noiseBuffer || this.muted) return;
    try {
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const flt = this.ctx.createBiquadFilter();
      flt.type = type;
      flt.Q.value = q;
      flt.frequency.setValueAtTime(f0, now);
      flt.frequency.exponentialRampToValueAtTime(f1, now + dur);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0008, now);
      g.gain.linearRampToValueAtTime(vol, now + dur * 0.3);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(flt);
      flt.connect(g);
      g.connect(this.sfxBus);
      src.start(now, Math.random() * Math.max(0.05, 1.5 - dur), dur + 0.02);
    } catch {
      // Ignore
    }
  }

  /** Short band-passed noise burst starting `delay` seconds from now. */
  private noiseAt(delay: number, dur: number, vol: number, freq: number): void {
    if (!this.ctx || !this.sfxBus || !this.noiseBuffer || this.muted) return;
    try {
      const start = this.ctx.currentTime + delay;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0008, start);
      g.gain.linearRampToValueAtTime(vol, start + 0.003);
      g.gain.exponentialRampToValueAtTime(0.001, start + dur);
      src.connect(flt);
      flt.connect(g);
      g.connect(this.sfxBus);
      src.start(start, Math.random() * 1.2, dur + 0.02);
    } catch {
      // Ignore
    }
  }

  /** What runs after her drags itself along; `near`: 0 far behind, 1 on her heels. */
  public chaseDrag(near = 0): void {
    this.sweptNoise(0.6, 0.03 + 0.05 * near, 170, 260, 'lowpass', 0.7);
  }

  /** A crumble bridge starts shaking under Nova's feet — hairline glass/stone stress fractures. */
  public crumbleShake(): void {
    for (let i = 0; i < 5; i++) this.noiseAt(i * 0.07, 0.032, 0.072 - i * 0.006, 2600 + (i % 2) * 760);
    this.fmTone(185, 138, 0.34, 2.31, 0.42, 0.03, 0);
  }

  public crumbleFall(): void {
    this.sweptNoise(0.38, 0.15, 760, 210, 'lowpass', 0.8);
    this.noiseAt(0, 0.08, 0.085, 1850);
    this.fmTone(142, 42, 0.32, 2.0, 0.38, 0.11, 0);
  }

  public crumbleReform(): void {
    this.fmTone(293.66, 587.33, 0.18, 2.756, 0.16, 0.045, 0);
  }

  public zeroGEnter(): void {
    this.fmTone(293.66, 587.33, 0.3, 2.0, 0.16, 0.078, 0, -0.15);
    this.fmTone(440, 880, 0.28, 3.0, 0.14, 0.042, 0.035, 0.15);
    this.sweptNoise(0.28, 0.048, 1900, 560, 'bandpass', 1.5);
  }

  public zeroGExit(): void {
    this.fmTone(587.33, 220, 0.22, 2.0, 0.22, 0.078, 0);
    this.fmTone(880, 440, 0.08, 2.756, 0.26, 0.045, 0.015);
  }

  /** Cryo is about to wear off; `urgent` for the last two ticks — ice crystal ticks. */
  public freezeWarnTick(urgent = false): void {
    this.fmTone(urgent ? 1760 : 1396.91, urgent ? 1174.66 : 987.77, 0.085, 2.756, 0.28, urgent ? 0.11 : 0.082, 0);
    this.fmTone(2349.32, 1661.22, 0.07, 3.0, 0.2, urgent ? 0.07 : 0.048, urgent ? 0.055 : 0.02);
    if (urgent) this.noise(0.045, 0.052, 4400);
  }

  public freezeEnd(): void {
    this.fmTone(1318.51, 392, 0.24, 2.756, 0.36, 0.115, 0);
    this.fmTone(880, 293.66, 0.26, 2.0, 0.24, 0.09, 0.03);
    this.noise(0.14, 0.078, 3600);
  }

  /** Slow Time is about to wear off; `urgent` for the last two ticks — escapement ticks. */
  public slowTimeWarnTick(urgent = false): void {
    this.fmTone(urgent ? 1174.66 : 880, urgent ? 783.99 : 659.25, 0.075, 2.756, 0.26, urgent ? 0.11 : 0.082, 0);
    this.fmTone(urgent ? 1661.22 : 1318.51, urgent ? 1046.5 : 880, 0.065, 3.0, 0.18, urgent ? 0.07 : 0.045, urgent ? 0.05 : 0.015);
  }

  public slowTimeEnd(): void {
    this.play(SFX.slowTimeEnd, { vary: 0 });
  }

  /** Violet crystal: a gravity charge is borrowed — inverted glass harmonic bloom. */
  public gravityCrystal(): void {
    this.fmTone(880, 440, 0.18, 2.756, 0.24, 0.088, 0, -0.18);
    this.fmTone(329.63, 1046.5, 0.26, 3.0, 0.18, 0.075, 0.075, 0.18);
    this.softTone(110, 220, 0.32, 'sine', 0.082, 0.02, 0.01);
    this.sweptNoise(0.32, 0.042, 420, 2600, 'bandpass', 1.6);
  }

  /** Nova passes through a chapter airlock — resonant cathedral chord bloom. */
  public portalPass(): void {
    if (!this.ctx || this.muted) return;
    this.sweptNoise(0.58, 0.11, 240, 2900, 'bandpass', 1.2);
    this.fmTone(146.83, 587.33, 0.52, 2.0, 0.22, 0.09, 0, -0.22);
    this.fmTone(440, 1174.66, 0.44, 2.756, 0.18, 0.045, 0.08, 0.22);
    this.fmTone(880, 1661.22, 0.36, 3.0, 0.16, 0.032, 0.2, 0);
  }

  /**
   * One blip of dialogue "speech", on the voice bus. Each speaker has its own timbre:
   * Helios (ai) a soft sine choir, Perigee a broken radio, the system a terminal beep,
   * Echo an old muffled recording, Nova a bright chirp.
   */
  public dialogueTypeTick(speaker: CutsceneSpeakerId, mood: CutsceneMood = 'calm', char = 'a', charIndex = 0): void {
    if (!this.ctx || !this.sfxBus || this.muted || !/[A-Za-zÀ-ÿ0-9]/.test(char)) return;
    const now = this.ctx.currentTime;
    const minGap =
      speaker === 'system' ? 0.055 : speaker === 'perigee' ? 0.05 + Math.random() * 0.07 : speaker === 'echo' ? 0.095 : speaker === 'ai' ? 0.088 : 0.075;
    if (now - this.lastTypeTickAt < minGap) return;
    this.lastTypeTickAt = now;

    const out = this.voiceBus ?? this.sfxBus;
    const code = char.toLowerCase().charCodeAt(0);
    const isVowel = /[aeiouyàâäéèêëîïôöùûü]/i.test(char);
    const contour = [0, 2, -1, 3, 1, -2, 0, 4][(code + charIndex) % 8];
    const moodPitch = mood === 'alert' ? 1.12 : mood === 'corrupted' ? 0.94 : 1;
    const semis = (n: number) => 2 ** (n / 12);

    if (this.look) {
      const voice = LOOK_VOICES[speaker] ?? 'voiceNova';
      // The parasite voice never finds its note.
      const wander = speaker === 'perigee' ? [0, 5, -4, 7, -6, 2, 9, -3][Math.floor(Math.random() * 8)] : contour * (speaker === 'ai' || speaker === 'echo' ? 0.5 : 1);
      this.playMoment(voice, voice, { voice: true, pitch: moodPitch * semis(wander) * (isVowel ? 1.03 : 1), gain: speaker === 'system' && charIndex % 6 === 0 ? 1.2 : 1 });
      return;
    }

    switch (speaker) {
      case 'ai': {
        const f = 300 * moodPitch * semis(contour * 0.5) * (isVowel ? 1.03 : 1);
        this.voiceTone(f, f * 0.985, 0.11, 'sine', 0.05, 0, 0.014, out, 'lowpass', 1600);
        this.voiceTone(f * 1.5, f * 1.49, 0.1, 'sine', 0.022, 0.006, 0.016, out, 'lowpass', 2000);
        this.voiceNoise(0, 0.07, 0.012, 2200, 0.9, out);
        break;
      }
      case 'perigee': {
        if (Math.random() < 0.18) {
          this.voiceNoise(0, 0.05, 0.03, 3600, 1.2, out);
          break;
        }
        const jump = [0, 5, -4, 7, -6, 2, 9, -3][Math.floor(Math.random() * 8)];
        const f = 210 * moodPitch * semis(jump);
        this.voiceTone(f, f * (Math.random() < 0.5 ? 1.18 : 0.84), 0.06, 'square', 0.03, 0, 0.003, out, 'bandpass', 1300, 3);
        this.voiceTone(f * 2.01, f * 1.7, 0.045, 'sawtooth', 0.012, 0.012, 0.002, out, 'bandpass', 2400, 4);
        this.voiceNoise(0, 0.025, 0.028, 3000 + Math.random() * 2000, 2, out);
        break;
      }
      case 'system': {
        const f = charIndex % 6 === 0 ? 660 : 880;
        this.voiceTone(f, f, 0.032, 'square', 0.022, 0, 0.002, out, 'lowpass', 3000);
        break;
      }
      case 'echo': {
        const wow = 1 + 0.05 * Math.sin(charIndex * 0.9);
        if (Math.random() < 0.15) {
          this.voiceNoise(0, 0.08, 0.02, 1400, 0.7, out);
          break;
        }
        const f = 240 * wow * semis(contour * 0.4) * moodPitch;
        this.voiceTone(f, f * 0.96, 0.1, 'triangle', 0.045, 0, 0.012, out, 'lowpass', 900);
        this.voiceNoise(0, 0.1, 0.014, 4200, 0.6, out);
        break;
      }
      default: {
        const f = 980 * moodPitch * semis(contour) * (isVowel ? 1.06 : 1);
        this.voiceTone(f, f * 1.35, 0.05, 'sine', 0.04, 0, 0.004, out);
        if (isVowel) this.voiceTone(f * 1.5, f * 1.9, 0.03, 'triangle', 0.012, 0.02, 0.003, out);
      }
    }
  }

  public cutsceneLineComplete(): void {
    this.softTone(660, 880, 0.04, 'sine', 0.035, 0, 0.003, this.voiceBus);
  }

  public cutsceneAdvance(mood: CutsceneMood = 'calm'): void {
    const f = mood === 'alert' ? 587.33 : mood === 'corrupted' ? 415.3 : 523.25;
    this.softTone(f, f * 1.25, 0.075, 'triangle', 0.1, 0, 0.004);
    this.softTone(f * 1.5, f * 1.52, 0.09, 'sine', 0.075, 0.032, 0.004);
    this.noise(0.022, 0.04, 3400);
  }

  public cutsceneStart(): void {
    this.softTone(196, 293.66, 0.24, 'sine', 0.1, 0, 0.025);
    this.softTone(392, 587.33, 0.28, 'triangle', 0.08, 0.06, 0.02);
  }

  public cutsceneEnd(skipped = false): void {
    if (skipped) {
      this.softTone(620, 310, 0.11, 'triangle', 0.09, 0, 0.004);
      this.noise(0.04, 0.045, 2200);
    } else {
      this.softTone(523.25, 783.99, 0.16, 'sine', 0.09, 0, 0.008);
      this.softTone(783.99, 1046.5, 0.22, 'triangle', 0.08, 0.065, 0.01);
    }
  }

  public cutsceneTitleCard(): void {
    this.softTone(92, 42, 0.42, 'sine', 0.19, 0, 0.012);
    this.softTone(261.63, 261.63, 0.44, 'triangle', 0.085, 0.03, 0.04);
    this.softTone(392.0, 392.0, 0.46, 'sine', 0.075, 0.06, 0.04);
    this.softTone(587.33, 587.33, 0.5, 'sine', 0.06, 0.1, 0.04);
  }

  public cutsceneCameraMove(zoom = 1): void {
    const f0 = zoom >= 1.1 ? 190 : 320;
    const f1 = zoom >= 1.1 ? 340 : 170;
    this.softTone(f0, f1, 0.28, 'sine', 0.055, 0, 0.03);
    this.noise(0.18, 0.032, zoom >= 1.1 ? 920 : 640);
  }

  /** Applause: a house clapping, hand by hand; `n` people, from a handful to a full house. */
  public applause(n = 60, sec = 2.2): void {
    const claps = Math.min(150, Math.round(n * sec * 1.4));
    for (let i = 0; i < claps; i++) {
      const u = Math.random();
      const at = u * sec;
      const swell = Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.12)) ** 0.7;
      window.setTimeout(() => this.noise(0.018 + Math.random() * 0.03, 0.02 + 0.035 * swell, 1100 + Math.random() * 1900), at * 1000);
    }
  }

  /** One sound of a film (renderer/scenes/cues.ts), in the look being worn. */
  public film(name: EffectName | 'applause', gain = 1, pitch = 1): void {
    if (name === 'applause') return this.applause();
    // As loud as the same sound is in play.
    const moment = MOMENT_NAMES.find((n) => {
      const m = (MOMENTS[n] as () => Moment | Moment[] | null)();
      return (Array.isArray(m) ? m[0] : m)?.e === name;
    });
    this.playMoment(moment ?? '', name, { gain, pitch });
  }

  public cutsceneFx(effect: 'shake' | 'shockwave' | 'flash' | 'slowmo' | 'applause' | 'knock' | 'door'): void {
    if (effect === 'applause') return this.applause();
    if (effect === 'knock') return this.knock();
    if (effect === 'door') return this.doorOpen();
    if (effect === 'slowmo') {
      this.slowTime();
      return;
    }
    if (effect === 'shake') {
      this.softTone(98, 32, 0.34, 'sawtooth', 0.15, 0, 0.008);
      this.noise(0.3, 0.13, 380);
      return;
    }
    if (effect === 'shockwave') {
      this.softTone(240, 52, 0.28, 'triangle', 0.18, 0, 0.006);
      this.softTone(720, 1480, 0.22, 'sine', 0.09, 0.02, 0.01);
      this.noise(0.2, 0.11, 1800);
      return;
    }
    // 'flash'
    this.softTone(980, 1960, 0.18, 'sine', 0.11, 0, 0.005);
    this.noise(0.14, 0.09, 3600);
  }

  public cutsceneActorCue(action: 'walk' | 'run' | 'dash' | 'flip_gravity' | 'pose' = 'walk'): void {
    if (action === 'dash') {
      this.dash();
      return;
    }
    if (action === 'flip_gravity') {
      this.flip(true);
      return;
    }
    if (action === 'pose') {
      this.softTone(440, 880, 0.16, 'triangle', 0.085, 0, 0.008);
      this.softTone(880, 1320, 0.18, 'sine', 0.065, 0.05, 0.01);
      return;
    }
    const count = action === 'run' ? 4 : 3;
    const gap = action === 'run' ? 0.12 : 0.18;
    for (let i = 0; i < count; i++) {
      this.softTone(145, 58, 0.05, 'triangle', 0.075, i * gap, 0.002);
    }
  }

  public crystalRefill(): void {
    this.fmTone(659.25, 1318.5, 0.16, 2.756, 0.28, 0.1, 0, -0.14);
    this.fmTone(987.77, 1661.22, 0.2, 3.0, 0.2, 0.085, 0.035, 0.14);
  }

  public dreamPhase(exit = false): void {
    if (exit) {
      this.fmTone(329.63, 987.77, 0.2, 2.756, 0.24, 0.11, 0, -0.16);
      this.fmTone(659.25, 1479.98, 0.18, 3.0, 0.18, 0.078, 0.03, 0.16);
    } else {
      this.fmTone(523.25, 220, 0.18, 2.0, 0.22, 0.098, 0);
      this.sweptNoise(0.14, 0.052, 2400, 900, 'bandpass', 1.6);
    }
  }

  public wallJump(): void {
    if (!this.canPlayDedup('wallJump', 28)) return;
    this.play(SFX.wallJump, { gain: this.mpGainTrim() });
  }

  public wavedash(): void {
    this.fmTone(293.66, 880, 0.18, 2.0, 0.42, 0.105, 0);
    this.fmTone(587.33, 1396.91, 0.18, 2.756, 0.25, 0.085, 0.025);
    this.sweptNoise(0.14, 0.065, 900, 3200, 'bandpass', 1.6);
  }

  public pogoClang(): void {
    this.fmTone(940, 1680, 0.1, 2.756, 0.72, 0.11, 0);
    this.fmTone(470, 820, 0.12, 1.618, 0.35, 0.082, 0.015);
    this.noise(0.04, 0.055, 3600);
  }

  public slamImpact(): void {
    this.tone(165, 38, 0.26, 'sine', 0.21, 0, false);
    this.fmTone(290, 72, 0.2, 2.756, 0.68, 0.12, 0.008);
    this.noise(0.17, 0.13, 680);
  }

  public zipLaunch(): void {
    this.play(SFX.zipLaunch);
  }

  public grappleSnap(): void {
    this.play(SFX.grappleSnap, { gain: 1.3 });
  }

  /** The rope lets go: a short whip of air. */
  public grappleRelease(): void {
    this.fmTone(392, 784, 0.14, 2.0, 0.24, 0.075, 0);
    this.sweptNoise(0.13, 0.06, 700, 3000, 'bandpass', 1.6);
  }

  public turboBumper(): void {
    this.fmTone(360, 1318.5, 0.18, 2.756, 0.42, 0.12, 0);
    this.fmTone(720, 1975.5, 0.18, 3.0, 0.24, 0.085, 0.02);
  }

  /**
   * Beat blocks swapping: tuned hollow steel tongue drum / woodblock (open fourth alternation)
   * over a short resonant relay knock. Silent when far (`near` 0…1).
   */
  public beatTick(isA: boolean, near = 1): void {
    const k = Math.max(0, Math.min(1, near));
    if (k < 0.02) return;
    const f = isA ? 587.33 : 440;
    this.fmTone(f, f * 0.96, 0.11, 2.756, 0.26, 0.1 * k, 0);
    this.softTone(f * 0.5, f * 0.44, 0.1, 'sine', 0.082 * k, 0, 0.002);
  }

  public glassShatter(): void {
    // Sparkling multi-shard orbital glass cascade
    [2217.46, 2793.83, 1864.66, 3322.44].forEach((hz, i) => {
      this.fmTone(hz, hz * 0.72, 0.16, 2.756, 0.42, 0.052, i * 0.018, (i - 1.5) * 0.3);
    });
    this.noise(0.11, 0.072, 4900);
  }

  /** Joining a wire: a singing Tesla arc sweep, then the current's voice holds until teslaExit. */
  public teslaEnter(): void {
    this.setTeslaCurrent(true);
    this.fmTone(293.66, 1479.98, 0.16, 2.756, 0.4, 0.095, 0);
    this.fmTone(587.33, 2217.46, 0.14, 3.0, 0.25, 0.075, 0.022);
    this.sweptNoise(0.1, 0.068, 1800, 5200, 'bandpass', 2.4);
  }

  public teslaExit(): void {
    this.setTeslaCurrent(false);
    this.fmTone(880, 1760, 0.18, 2.756, 0.32, 0.105, 0);
    this.fmTone(440, 1174.66, 0.22, 2.0, 0.2, 0.085, 0.025);
    this.noise(0.11, 0.07, 3400);
  }

  public cryoPistonExtend(): void {
    // Pressurized CO2 frost hiss + heavy bolted steel snap + crystal ping
    this.tone(175, 620, 0.16, 'triangle', 0.115, 0, false);
    this.fmTone(1479.98, 2217.46, 0.18, 2.756, 0.22, 0.065, 0.025);
    this.sweptNoise(0.14, 0.068, 2200, 5600, 'bandpass', 1.8);
  }

  public laserGrindTick(): void {
    this.fmTone(1480, 1820, 0.048, 2.756, 0.38, 0.038, 0);
    this.noise(0.032, 0.028, 5200);
  }

  public kineticRecord(): void {
    // Antique cassette / tape-lock double chime
    this.fmTone(392, 783.99, 0.12, 2.0, 0.22, 0.09, 0);
    this.fmTone(587.33, 1174.66, 0.15, 2.756, 0.18, 0.072, 0.032);
  }

  public kineticReplay(): void {
    this.fmTone(440, 1318.5, 0.18, 2.756, 0.42, 0.095, 0);
    this.fmTone(880, 1760, 0.2, 2.0, 0.24, 0.085, 0.022);
  }

  /** A star catches Nova: a glass bell (lower and rougher for a dying star). */
  public starCatch(dying: boolean): void {
    const f = dying ? 440 : 659.25;
    this.fmTone(f, f * 1.5, 0.22, 3.0, 0.24, 0.085, 0);
    this.fmTone(f * 2, f * 2, 0.3, 2.0, 0.12, 0.05, 0.03);
  }

  /** Half a turn round a star: a tick that rises as the star tires (0–1). */
  public starTurn(tired: number): void {
    const f = 880 * (1 + 0.5 * Math.max(0, Math.min(1, tired)));
    this.fmTone(f, f, 0.05, 2.0, 0.08, 0.035, 0);
  }

  /** Letting go of a star. */
  public starRelease(): void {
    this.fmTone(587.33, 1174.66, 0.18, 2.0, 0.26, 0.09, 0);
    this.sweptNoise(0.12, 0.05, 900, 3400, 'bandpass', 1.8);
  }

  public chronoAnchorPlace(): void {
    // Deep pocket-watch escapement chime settling in space
    this.fmTone(523.25, 392, 0.22, 2.756, 0.26, 0.098, 0);
    this.fmTone(783.99, 587.33, 0.26, 3.0, 0.18, 0.072, 0.032);
  }

  public chronoAnchorSnap(): void {
    // Time-rubber elastic rewind + crystalline anchor ring
    this.fmTone(240, 1280, 0.2, 2.756, 0.35, 0.115, 0);
    this.fmTone(1280, 587.33, 0.22, 2.0, 0.22, 0.088, 0.038);
    this.sweptNoise(0.11, 0.062, 3600, 1100, 'bandpass', 2.2);
  }

  public setVoiceVolume(v: number): void {
    this.voiceVolume = Math.max(0, Math.min(1, v));
    this.persistVolumes();
    if (this.voiceBus && this.ctx) {
      this.voiceBus.gain.setTargetAtTime(0.62 * this.voiceVolume, this.ctx.currentTime, 0.03);
    }
  }

  /** Plays a data patch (see sfxPatches.ts) on the effects bus. */
  private play(patch: SfxPatch, opts?: PatchOptions): void {
    if (!this.ctx || !this.sfxBus || this.muted) return;
    try {
      playPatch(this.ctx, this.sfxBus, this.noiseBuffer, patch, opts);
    } catch {
      // Ignore node creation failures (context closing).
    }
  }

  public playNamed(name: SfxName): void {
    this.play(SFX[name]);
  }

  public droneShot(pan = 0): void {
    this.play(SFX.droneShot, { pan, gain: 1.15 });
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playChatterBurst(bus.ctx, bus.out, { freqs: [1480, 920], stepSec: 0.032, durEach: 0.042, vol: 0.085, pan, crushBits: 3.5 });
    } catch {
      // Ignore closed AudioContext.
    }
  }

  public jumperLeap(pan = 0): void {
    this.play(SFX.jumperLeap, { pan, gain: 1.18 });
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playCombTwang(bus.ctx, bus.out, this.noiseBuffer, { hz: 196, dur: 0.3, vol: 0.13, feedback: 0.91, pan });
      playFormantVoice(bus.ctx, bus.out, { f0: 240, f1: 580, vowel0: 'a', vowel1: 'i', dur: 0.16, vol: 0.11, pan });
    } catch {
      // Ignore closed AudioContext.
    }
  }

  public enemyClank(pan = 0): void {
    this.play(SFX.enemyClank, { pan, gain: 1.2 });
    const bus = this.enemyBus();
    if (!bus) return;
    try {
      playCombTwang(bus.ctx, bus.out, this.noiseBuffer, { hz: 1120, dur: 0.28, vol: 0.13, feedback: 0.94, bright: 5.0, pan });
    } catch {
      // Ignore closed AudioContext.
    }
  }

  /** Airlock doors closing behind the player (chapter change) — vaulted steel latch & sub seal. */
  public sasClose(): void {
    this.sweptNoise(0.32, 0.08, 1200, 340, 'bandpass', 1.4);
    this.fmTone(220, 68, 0.34, 2.31, 0.55, 0.14, 0);
    this.tone(62, 42, 0.44, 'sine', 0.21, 0.24, false);
    this.fmTone(440, 220, 0.12, 2.756, 0.4, 0.08, 0.24);
  }

  /** Airlock doors opening on the new chapter — pressure hiss & D-Lydian brass chord. */
  public sasOpen(): void {
    this.sweptNoise(0.48, 0.068, 3600, 1200, 'bandpass', 1.5);
    this.fmTone(92, 185, 0.42, 2.0, 0.28, 0.1, 0);
    [293.66, 440, 659.25, 830.61].forEach((f, i) =>
      this.fmTone(f, f * 1.003, 0.38, 2.756, 0.14, 0.062, 0.12 + i * 0.075, (i - 1.5) * 0.22)
    );
  }

  /** The "█" glyph in a dialogue: a burst of static. */
  public glitchCrackle(): void {
    if (!this.ctx || this.muted) return;
    const out = this.voiceBus ?? this.sfxBus;
    this.voiceNoise(0, 0.03, 0.045, 3400, 1.5, out);
    this.voiceNoise(0.05, 0.02, 0.035, 5200, 2, out);
    this.voiceNoise(0.09, 0.04, 0.04, 2400, 1.2, out);
    this.voiceTone(1800, 900, 0.05, 'square', 0.012, 0.02, 0.002, out, 'bandpass', 2400, 4);
  }

  /** Nova has no words: when she "speaks", a little two-note hum. */
  public novaHum(): void {
    if (!this.ctx || this.muted) return;
    const out = this.voiceBus ?? this.sfxBus;
    this.voiceTone(760, 620, 0.12, 'sine', 0.035, 0, 0.01, out);
    this.voiceTone(640, 900, 0.14, 'sine', 0.03, 0.15, 0.01, out);
  }

  private voiceTone(
    f0: number,
    f1: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    delay: number,
    attack: number,
    out: AudioNode | null,
    filterType?: BiquadFilterType,
    filterHz = 2000,
    filterQ = 0.7
  ): void {
    if (!this.ctx || !out) return;
    try {
      const t = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(28, f0), t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, f1), t + dur);
      g.gain.setValueAtTime(0.0008, t);
      g.gain.linearRampToValueAtTime(vol, t + Math.min(attack, dur * 0.4));
      g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      if (filterType) {
        const f = this.ctx.createBiquadFilter();
        f.type = filterType;
        f.frequency.value = filterHz;
        f.Q.value = filterQ;
        osc.connect(f);
        f.connect(g);
      } else {
        osc.connect(g);
      }
      g.connect(out);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch {
      // Ignore node creation failures.
    }
  }

  private voiceNoise(delay: number, dur: number, vol: number, freq: number, q: number, out: AudioNode | null): void {
    if (!this.ctx || !out || !this.noiseBuffer) return;
    try {
      const t = this.ctx.currentTime + delay;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = freq;
      f.Q.value = q;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0008, t);
      g.gain.linearRampToValueAtTime(vol, t + Math.min(0.01, dur * 0.3));
      g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      src.connect(f);
      f.connect(g);
      g.connect(out);
      src.start(t, Math.random() * 1.2, dur + 0.02);
    } catch {
      // Ignore node creation failures.
    }
  }

  /**
   * Wind streams: `near` 0…1 is how close the nearest stream is (a soft rumble and turbine hum),
   * `inStream` whether the player is inside one (a brighter rush).
   */
  public setWindAmbience(near: number, inStream: boolean): void {
    if (!this.ctx || !this.windGain || !this.windFilter || !this.windHumGain) return;
    const level = this.muted || this.musicPaused ? 0 : Math.max(0, Math.min(1, near));
    const inside = inStream && level > 0;
    if (Math.abs(level - this.windLevel.near) < 0.01 && inside === this.windLevel.inStream) return;
    this.windLevel = { near: level, inStream: inside };
    const t = this.ctx.currentTime;
    if (this.look) {
      this.look.loop('wind', (level + (inside ? 0.6 * level : 0)) * LOOK_LOOPS.wind, { tau: 0.3, rate: 0.75 + 0.35 * level + (inside ? 0.25 : 0) });
      return;
    }
    // `near` already falls off with distance (audio/windFalloff.ts). The top level is kept moderate,
    // and entering the stream only adds a little rush, faded in, never a jump.
    this.windGain.gain.setTargetAtTime((level * 0.018 + (inside ? 0.011 * level : 0)) / 3, t, 0.3);
    this.windFilter.frequency.setTargetAtTime(480 + 420 * level + (inside ? 260 : 0), t, 0.35);
    this.windHumGain.gain.setTargetAtTime((Math.pow(level, 1.5) * 0.02) / 3, t, 0.3);
  }

  /** Entering a wind stream. */
  public windGust(): void {
    this.sweptNoise(0.34, 0.065 / 3, 380, 1700, 'bandpass', 1.1);
  }

  /**
   * Called every frame while playing (and with `active` false in menus): drives the world ambience.
   * `frame` comes from the renderer (it knows where the camera is, for stereo positions).
   */
  public updateWorld(dt: number, zone: ZoneId, frame: AudioFrame | null, active: boolean): void {
    if (!this.ready || !this.ctx || !this.sfxBus || !this.musicBus || !this.noiseBuffer || this.ctx.state !== 'running') return;
    if (active) this.setZone(zone);
    if (!this.world) {
      try {
        this.world = new WorldAmbience({
          ctx: this.ctx,
          sfx: this.sfxBus,
          music: this.musicBus,
          noise: this.noiseBuffer,
          look: () => this.look,
          moment: (name, o) => this.playMoment(name, name, o),
        });
      } catch {
        return;
      }
    }
    const audible = active && !this.muted && !this.musicPaused;
    // The boss theme carries its own tension: no heartbeat on top of it.
    const f = frame && this.bossMode ? { ...frame, tension: 0 } : frame;
    this.world.update(Math.min(0.1, dt), zone, f, audible);
  }

  /** Leaving play (pause, menu, game over): fade the ambience and the wind out. */
  public silenceWorld(): void {
    if (this.world && this.ctx?.state === 'running') this.world.update(0, this.zone, null, false);
    this.setWindAmbience(0, false);
  }

  /** Chooses the music cue (see musicCues.ts); also updates the synthesized scene theme cleanly. */
  public setMusicCue(cue: string | null): void {
    const targetScene = sceneFromMusicCue(cue, this.zone);
    if (targetScene !== this.musicScene) {
      this.setMusicScene(targetScene);
    }
    if (cue === this.wantedCue) return;
    this.wantedCue = cue;
    if (this.ready && this.ctx) void this.applyMusicCue();
  }

  /** 0…1: volume of the chapter theme's intensity layer (full while the player is moving). */
  public setMusicIntensity(v: number): void {
    const level = Math.max(0, Math.min(1, v));
    if (Math.abs(level - this.musicIntensity) < 0.02) return;
    this.musicIntensity = level;
    const layer = this.fileVoices?.layerGain;
    if (layer && this.ctx) layer.gain.setTargetAtTime(level, this.ctx.currentTime, 0.8);
  }

  private fileMusicGain(): number {
    // Recordings were made for the first look.
    return this.musicPaused || this.style !== 'neon' ? 0 : 0.9 * this.musicVolume;
  }

  /** fetch, with an XHR fallback for file:// pages (the desktop build). */
  private async loadArrayBuffer(url: string): Promise<ArrayBuffer | null> {
    try {
      const res = await fetch(url);
      if (res.ok) return await res.arrayBuffer();
    } catch {
      // Fall through to XHR.
    }
    return new Promise((resolve) => {
      try {
        const xhr = new XMLHttpRequest();
        xhr.open('GET', url);
        xhr.responseType = 'arraybuffer';
        xhr.onload = () => resolve(xhr.status === 0 || xhr.status === 200 ? (xhr.response as ArrayBuffer) : null);
        xhr.onerror = () => resolve(null);
        xhr.send();
      } catch {
        resolve(null);
      }
    });
  }

  private loadManifest(): Promise<void> {
    this.manifestLoading ??= (async () => {
      const buf = await this.loadArrayBuffer('music/music.json');
      try {
        const parsed = buf ? (JSON.parse(new TextDecoder().decode(buf)) as MusicManifest) : null;
        this.musicManifest = parsed && parsed.tracks ? parsed : null;
      } catch {
        this.musicManifest = null;
      }
    })();
    return this.manifestLoading;
  }

  private loadTrack(name: string): Promise<AudioBuffer | null> {
    const track = this.musicManifest?.tracks[name];
    if (!track || !this.ctx) return Promise.resolve(null);
    let pending = this.bufferCache.get(name);
    if (!pending) {
      const ctx = this.ctx;
      pending = this.loadArrayBuffer(`music/${track.file}`).then((buf) => (buf ? ctx.decodeAudioData(buf).catch(() => null) : null));
      this.bufferCache.set(name, pending);
    }
    return pending;
  }

  private startVoice(name: string, buffer: AudioBuffer, at: number, level: number): { src: AudioBufferSourceNode; gain: GainNode } {
    const ctx = this.ctx!;
    const track = this.musicManifest!.tracks[name];
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.loopStart = Math.max(0, track.loopStart ?? 0);
    src.loopEnd = track.loopEnd && track.loopEnd > src.loopStart ? track.loopEnd : buffer.duration;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(level * (track.gain ?? 1), at, 0.45);
    src.connect(gain);
    gain.connect(this.fileBus!);
    src.start(at);
    return { src, gain };
  }

  private fadeOutVoices(at: number): void {
    const v = this.fileVoices;
    if (!v) return;
    for (const [src, gain] of [
      [v.base, v.baseGain],
      [v.layer, v.layerGain],
    ] as const) {
      if (!src || !gain) continue;
      gain.gain.cancelScheduledValues(at);
      gain.gain.setTargetAtTime(0, at, 0.35);
      try {
        src.stop(at + 2);
      } catch {
        // Already stopped.
      }
    }
    this.fileVoices = null;
  }

  private async applyMusicCue(): Promise<void> {
    if (this.musicManifest === undefined) await this.loadManifest();
    const cue = this.wantedCue;
    if (!this.ctx || !this.fileBus) return;
    const tracks = cue ? cueTracks(cue) : null;
    if (!(tracks && this.musicManifest?.tracks[tracks.base])) {
      // No recording for this cue: back to the synthesized zone theme.
      this.fadeOutVoices(this.ctx.currentTime);
      this.fileCue = null;
      if (this.fileMusicActive) {
        this.fileMusicActive = false;
        if (!this.bossMode) this.startSequencer();
      }
      return;
    }
    if (cue === this.fileCue) return;
    const [base, layer] = await Promise.all([
      this.loadTrack(tracks.base),
      tracks.layer && this.musicManifest?.tracks[tracks.layer] ? this.loadTrack(tracks.layer) : Promise.resolve(null),
    ]);
    if (this.wantedCue !== cue || !base) return;
    const at = this.ctx.currentTime + 0.05;
    this.fadeOutVoices(at);
    const baseVoice = this.startVoice(tracks.base, base, at, 1);
    const layerVoice = layer && tracks.layer ? this.startVoice(tracks.layer, layer, at, this.musicIntensity) : null;
    this.fileVoices = { base: baseVoice.src, baseGain: baseVoice.gain, layer: layerVoice?.src, layerGain: layerVoice?.gain };
    this.fileCue = cue;
    this.fileMusicActive = true;
    // Keep the cache small: the two current tracks plus a few recent ones.
    const keep = new Set([tracks.base, tracks.layer]);
    for (const name of [...this.bufferCache.keys()]) {
      if (!keep.has(name) && this.bufferCache.size > 4) this.bufferCache.delete(name);
    }
  }

  /** Above 100 % effects volume: heavier compression and make-up gain, with a limiter to stay clean. */
  private applySfxBoost(immediate: boolean): void {
    if (!this.ctx || !this.sfxComp || !this.sfxOut || !this.sfxLimiter) return;
    const boost = Math.max(0, this.sfxVolume - 1);
    const set = (param: AudioParam, value: number) => {
      if (immediate) param.value = value;
      else param.setTargetAtTime(value, this.ctx!.currentTime, 0.05);
    };
    set(this.sfxComp.threshold, -13 - 11 * boost);
    set(this.sfxComp.ratio, 5.5 + 1.5 * boost);
    set(this.sfxOut.gain, 1 + 2 * boost);
    set(this.sfxLimiter.threshold, -3 * boost);
  }

  private persistVolumes(): void {
    saveAudioSettings({
      masterVolume: this.masterVolume,
      musicVolume: this.musicVolume,
      sfxVolume: this.sfxVolume,
      voiceVolume: this.voiceVolume,
    });
  }
}

export const audioEngine = new GravityAudioEngine();

// Development only: a hot update of this file would make a second engine while the running game keeps
// the first one, never started, and every sound would go silent until a reload. Reload the page.
if (import.meta.hot) import.meta.hot.accept(() => window.location.reload());
