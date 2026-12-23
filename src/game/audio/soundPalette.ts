// Original acoustic & electro-mechanical synthesis palette for Gravity Protocol.
// Concept: "Brutalist Glass & Orbital Brass" — prepared felt piano, glass harmonica,
// steel kalimba, bowed orbital brass, hollow clockwork woodblocks, and singing coils,
// all placed inside a procedurally generated cavernous station reverb.

import type { MusicScene } from './musicThemes';

export type InstrumentVoice =
  | 'preparedPiano'
  | 'glassHarmonica'
  | 'kalimbaSteel'
  | 'bowedBrass'
  | 'clockworkPluck'
  | 'orbitalChoir'
  | 'singingBowl';

export type PercussionStyle =
  | 'minimal'
  | 'clockwork'
  | 'glacial'
  | 'industrial'
  | 'sacred'
  | 'orchestral'
  | 'cyber'
  | 'boss';

export interface SceneTimbreProfile {
  leadInstrument: InstrumentVoice;
  arpInstrument: InstrumentVoice;
  padInstrument: InstrumentVoice;
  percussion: PercussionStyle;
  /** Reverb wet level sent from melodic voices (0..0.9). */
  reverbSend: number;
  /** Soft tape saturation drive (0..0.45). */
  warmth: number;
  /** Slight swing ratio on odd 16th steps (0 = straight, 0.04..0.14 = lilt). */
  swing: number;
  /** Harmonic detune spread in cents for living ensemble feel. */
  ensembleDetune: number;
  /** Subtle lowpass ceiling on the whole music bus for atmospheric depth. */
  brightnessHz: number;
}

/** Deterministic PRNG so reverb impulses and textures are reproducible across runs/tests. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Unique, non-generic instrument & acoustic space pairing for every scene and biome. */
export const SCENE_TIMBRES: Record<MusicScene, SceneTimbreProfile> = {
  title: {
    leadInstrument: 'preparedPiano',
    arpInstrument: 'glassHarmonica',
    padInstrument: 'orbitalChoir',
    percussion: 'minimal',
    reverbSend: 0.62,
    warmth: 0.22,
    swing: 0.03,
    ensembleDetune: 7,
    brightnessHz: 9500,
  },
  ending: {
    leadInstrument: 'orbitalChoir',
    arpInstrument: 'glassHarmonica',
    padInstrument: 'singingBowl',
    percussion: 'minimal',
    reverbSend: 0.72,
    warmth: 0.16,
    swing: 0.02,
    ensembleDetune: 9,
    brightnessHz: 11000,
  },
  finale: {
    leadInstrument: 'bowedBrass',
    arpInstrument: 'clockworkPluck',
    padInstrument: 'preparedPiano',
    percussion: 'industrial',
    reverbSend: 0.42,
    warmth: 0.3,
    swing: 0.04,
    ensembleDetune: 6,
    brightnessHz: 11500,
  },
  rest: {
    leadInstrument: 'kalimbaSteel',
    arpInstrument: 'preparedPiano',
    padInstrument: 'singingBowl',
    percussion: 'glacial',
    reverbSend: 0.68,
    warmth: 0.2,
    swing: 0.0,
    ensembleDetune: 5,
    brightnessHz: 6200,
  },
  heart: {
    leadInstrument: 'singingBowl',
    arpInstrument: 'glassHarmonica',
    padInstrument: 'orbitalChoir',
    percussion: 'sacred',
    reverbSend: 0.78,
    warmth: 0.18,
    swing: 0.0,
    ensembleDetune: 10,
    brightnessHz: 8500,
  },
  // Zone 0: THE FALL — hollow nocturnal steel & felt piano
  0: {
    leadInstrument: 'preparedPiano',
    arpInstrument: 'clockworkPluck',
    padInstrument: 'singingBowl',
    percussion: 'minimal',
    reverbSend: 0.64,
    warmth: 0.24,
    swing: 0.03,
    ensembleDetune: 6,
    brightnessHz: 7800,
  },
  // Zone 1: GRAVITY LAB — eccentric wooden/steel kalimba clockwork
  1: {
    leadInstrument: 'kalimbaSteel',
    arpInstrument: 'clockworkPluck',
    padInstrument: 'glassHarmonica',
    percussion: 'clockwork',
    reverbSend: 0.52,
    warmth: 0.2,
    swing: 0.09,
    ensembleDetune: 5,
    brightnessHz: 9800,
  },
  // Zone 2: FROZEN SECTOR — shimmering glass harmonica stillness
  2: {
    leadInstrument: 'glassHarmonica',
    arpInstrument: 'singingBowl',
    padInstrument: 'orbitalChoir',
    percussion: 'glacial',
    reverbSend: 0.78,
    warmth: 0.1,
    swing: 0.0,
    ensembleDetune: 11,
    brightnessHz: 11200,
  },
  // Zone 3: MAGNETIC CORE — warm bowed brass & industrial relay groove
  3: {
    leadInstrument: 'bowedBrass',
    arpInstrument: 'kalimbaSteel',
    padInstrument: 'singingBowl',
    percussion: 'industrial',
    reverbSend: 0.48,
    warmth: 0.34,
    swing: 0.05,
    ensembleDetune: 7,
    brightnessHz: 7400,
  },
  // Zone 4: ZERO POINT — weightless orbital glass & harp
  4: {
    leadInstrument: 'glassHarmonica',
    arpInstrument: 'kalimbaSteel',
    padInstrument: 'orbitalChoir',
    percussion: 'minimal',
    reverbSend: 0.68,
    warmth: 0.15,
    swing: 0.02,
    ensembleDetune: 8,
    brightnessHz: 10500,
  },
  // Zone 5: THE COLLAPSE — monumental bowed brass monolith
  5: {
    leadInstrument: 'bowedBrass',
    arpInstrument: 'singingBowl',
    padInstrument: 'orbitalChoir',
    percussion: 'sacred',
    reverbSend: 0.7,
    warmth: 0.32,
    swing: 0.0,
    ensembleDetune: 10,
    brightnessHz: 7000,
  },
  // Zone 6: LA CENTRALE — the Magnetic Core's industrial voices, until it gets a palette of its own
  6: {
    leadInstrument: 'bowedBrass',
    arpInstrument: 'kalimbaSteel',
    padInstrument: 'singingBowl',
    percussion: 'industrial',
    reverbSend: 0.48,
    warmth: 0.34,
    swing: 0.05,
    ensembleDetune: 7,
    brightnessHz: 7400,
  },
  // Zone 7: LES ARCHIVES — Zero Point's quiet glass and harp, until it gets a palette of its own
  7: {
    leadInstrument: 'glassHarmonica',
    arpInstrument: 'kalimbaSteel',
    padInstrument: 'orbitalChoir',
    percussion: 'minimal',
    reverbSend: 0.68,
    warmth: 0.15,
    swing: 0.02,
    ensembleDetune: 8,
    brightnessHz: 10500,
  },
  // Zone 8: SOLAR GLASSHOUSE — warm felt piano, golden choir & gentle low-register brass swells
  8: {
    leadInstrument: 'preparedPiano',
    arpInstrument: 'kalimbaSteel',
    padInstrument: 'orbitalChoir',
    percussion: 'orchestral',
    reverbSend: 0.72,
    warmth: 0.24,
    swing: 0.03,
    ensembleDetune: 9,
    brightnessHz: 4800,
  },
  // Zone 9: BIO-ABYSS — mysterious bioluminescent harp, singing bowls & deep choir
  9: {
    leadInstrument: 'orbitalChoir',
    arpInstrument: 'kalimbaSteel',
    padInstrument: 'singingBowl',
    percussion: 'sacred',
    reverbSend: 0.76,
    warmth: 0.22,
    swing: 0.05,
    ensembleDetune: 12,
    brightnessHz: 8400,
  },
  // Zone 10: NEON OVERPASS — nocturnal velvet synth-wave rain (warm piano, kalimba & dreamy choir)
  10: {
    leadInstrument: 'kalimbaSteel',
    arpInstrument: 'preparedPiano',
    padInstrument: 'orbitalChoir',
    percussion: 'minimal',
    reverbSend: 0.68,
    warmth: 0.26,
    swing: 0.04,
    ensembleDetune: 8,
    brightnessHz: 4400,
  },
  // Zone 11: ASTRAL RUINS — celestial eclipse hymn (orbital choir, singing bowls & felt piano)
  11: {
    leadInstrument: 'orbitalChoir',
    arpInstrument: 'singingBowl',
    padInstrument: 'preparedPiano',
    percussion: 'orchestral',
    reverbSend: 0.78,
    warmth: 0.2,
    swing: 0.02,
    ensembleDetune: 10,
    brightnessHz: 4600,
  },
};

export const BOSS_TIMBRE: SceneTimbreProfile = {
  leadInstrument: 'bowedBrass',
  arpInstrument: 'clockworkPluck',
  padInstrument: 'bowedBrass',
  percussion: 'boss',
  reverbSend: 0.38,
  warmth: 0.42,
  swing: 0.0,
  ensembleDetune: 9,
  brightnessHz: 12500,
};

export function getSceneTimbre(scene: MusicScene, bossMode = false): SceneTimbreProfile {
  if (bossMode) return BOSS_TIMBRE;
  return SCENE_TIMBRES[scene] ?? SCENE_TIMBRES[0];
}

/** Lydian pearl scale (Hz) for collectible shards — ethereal wonder instead of plain major. */
export const SHARD_LYDIAN_SCALE_HZ = [
  1174.66, // D6
  1318.51, // E6
  1479.98, // F#6
  1661.22, // G#6 (signature Lydian #4!)
  1760.0,  // A6
  1975.53, // B6
  2217.46, // C#7
  2349.32, // D7
] as const;

export function shardNoteHz(comboIdx: number): number {
  const idx = Math.max(0, Math.min(SHARD_LYDIAN_SCALE_HZ.length - 1, comboIdx));
  return SHARD_LYDIAN_SCALE_HZ[idx];
}

/** Soft analog tape saturation curve (WaveShaperNode). */
export function makeWarmthCurve(drive = 0.28, samples = 256): Float32Array<ArrayBuffer> {
  const buf = new ArrayBuffer(samples * 4);
  const curve = new Float32Array(buf);
  const k = Math.max(0.05, drive) * 3.5;
  const norm = Math.tanh(k);
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / (samples - 1) - 1;
    curve[i] = Math.tanh(k * x) / norm;
  }
  return curve;
}

/**
 * Generates a realistic stereo algorithmic impulse response (early reflections +
 * exponentially decaying diffuse tail with progressive high-frequency air damping).
 */
export function createSpaceImpulse(
  ctx: AudioContext,
  durationSec = 2.6,
  decayPower = 2.8,
  seed = 707,
  brightDamp = 0.22
): AudioBuffer {
  const sr = ctx.sampleRate;
  const len = Math.max(128, Math.floor(sr * durationSec));
  const buf = ctx.createBuffer(2, len, sr);
  const rand = mulberry32(seed);
  // Subtle metallic/chamber early reflection taps (in seconds).
  const earlyTaps = [0.017, 0.031, 0.049, 0.071, 0.097, 0.129];

  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    let lp = 0;
    const chOffset = ch === 0 ? 0 : 0.0045;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const frac = i / len;
      // Progressive lowpass damping mimics stone/glass air absorption.
      const damp = Math.min(0.95, brightDamp + frac * 0.62);
      const white = rand() * 2 - 1;
      lp = lp * damp + white * (1 - damp);
      const env = Math.pow(1 - frac, decayPower) * Math.min(1, t * 28);
      data[i] = lp * env * 0.65;
    }
    // Add crisp diffused early reflections so spaces feel sculptural and real.
    for (let k = 0; k < earlyTaps.length; k++) {
      const idx = Math.floor((earlyTaps[k] + chOffset + (k % 2) * 0.003) * sr);
      if (idx > 0 && idx < len) {
        data[idx] += (k % 2 === 0 ? 1 : -1) * (0.28 / (k + 1));
      }
    }
  }
  return buf;
}

/** Plays one expressive note using one of our bespoke acoustic/orbital instruments. */
export function playInstrumentNote(
  ctx: AudioContext,
  out: AudioNode,
  noise: AudioBuffer | null,
  voice: InstrumentVoice,
  hz: number,
  dur: number,
  peak: number,
  at: number,
  detuneCents = 0,
  brightness = 1
): void {
  const safeHz = Math.max(28, Math.min(12000, hz));
  const safeDur = Math.max(0.04, dur);

  switch (voice) {
    case 'preparedPiano': {
      // Felt hammer click + warm fundamental + gentle harmonic octave + woody body resonance
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      o1.type = 'triangle';
      o2.type = 'sine';
      o1.frequency.setValueAtTime(safeHz, at);
      o2.frequency.setValueAtTime(safeHz * 2.001, at);
      o1.detune.value = detuneCents - 2;
      o2.detune.value = detuneCents + 2.5;
      const g2 = ctx.createGain();
      g2.gain.value = 0.16;
      flt.type = 'lowpass';
      flt.Q.value = 0.85;
      flt.frequency.setValueAtTime(Math.min(3200, safeHz * (3.6 * brightness)), at);
      flt.frequency.exponentialRampToValueAtTime(Math.max(180, safeHz * 1.35), at + safeDur);
      g.gain.setValueAtTime(0.0005, at);
      g.gain.linearRampToValueAtTime(peak, at + 0.01);
      g.gain.exponentialRampToValueAtTime(peak * 0.4, at + Math.min(0.22, safeDur * 0.32));
      g.gain.exponentialRampToValueAtTime(0.0005, at + safeDur);
      o1.connect(flt);
      o2.connect(g2);
      g2.connect(flt);
      flt.connect(g);
      g.connect(out);
      o1.start(at);
      o2.start(at);
      o1.stop(at + safeDur + 0.04);
      o2.stop(at + safeDur + 0.04);
      if (noise) {
        const h = ctx.createBufferSource();
        h.buffer = noise;
        const hf = ctx.createBiquadFilter();
        hf.type = 'bandpass';
        hf.frequency.value = Math.min(2200, 680 + safeHz * 1.1);
        hf.Q.value = 1.2;
        const hg = ctx.createGain();
        hg.gain.setValueAtTime(peak * 0.16, at);
        hg.gain.exponentialRampToValueAtTime(0.0005, at + 0.02);
        h.connect(hf);
        hf.connect(hg);
        hg.connect(out);
        h.start(at, Math.random() * 0.8, 0.03);
      }
      break;
    }

    case 'glassHarmonica': {
      // Silky bowed glass rim: pure sine + gentle octave FM shimmer, softly lowpassed (never shrill)
      const carrier = ctx.createOscillator();
      const mod = ctx.createOscillator();
      const modG = ctx.createGain();
      const lp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      carrier.type = 'sine';
      carrier.frequency.setValueAtTime(Math.min(1046.5, safeHz), at);
      carrier.detune.value = detuneCents;
      mod.type = 'sine';
      mod.frequency.setValueAtTime(Math.min(2093, safeHz * 2.0), at);
      modG.gain.setValueAtTime(safeHz * 0.04 * brightness, at);
      modG.gain.exponentialRampToValueAtTime(Math.max(0.5, safeHz * 0.008), at + safeDur);
      mod.connect(modG);
      modG.connect(carrier.frequency);
      lp.type = 'lowpass';
      lp.frequency.value = Math.min(2400, Math.max(700, safeHz * 3.0));
      lp.Q.value = 0.7;
      const attack = Math.min(0.18, safeDur * 0.28);
      g.gain.setValueAtTime(0.0005, at);
      g.gain.linearRampToValueAtTime(peak * 0.75, at + attack);
      g.gain.exponentialRampToValueAtTime(0.0005, at + safeDur);
      carrier.connect(lp);
      lp.connect(g);
      g.connect(out);
      carrier.start(at);
      mod.start(at);
      carrier.stop(at + safeDur + 0.05);
      mod.stop(at + safeDur + 0.05);
      break;
    }

    case 'kalimbaSteel': {
      // Steel thumb-piano tine: FM inharmonic strike (2.76x ratio) + warm resonant sine body
      const car = ctx.createOscillator();
      const mod = ctx.createOscillator();
      const modG = ctx.createGain();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      car.type = 'sine';
      car.frequency.setValueAtTime(safeHz, at);
      car.detune.value = detuneCents;
      mod.type = 'sine';
      mod.frequency.setValueAtTime(safeHz * 2.756, at); // Authentic vibrating bar partial!
      modG.gain.setValueAtTime(safeHz * 1.1 * brightness, at);
      modG.gain.exponentialRampToValueAtTime(0.5, at + Math.min(0.09, safeDur * 0.35));
      mod.connect(modG);
      modG.connect(car.frequency);
      flt.type = 'lowpass';
      flt.frequency.value = Math.min(8500, safeHz * 5.2);
      g.gain.setValueAtTime(0.0005, at);
      g.gain.linearRampToValueAtTime(peak * 1.05, at + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0005, at + safeDur * 0.92);
      car.connect(flt);
      flt.connect(g);
      g.connect(out);
      car.start(at);
      mod.start(at);
      car.stop(at + safeDur + 0.04);
      mod.stop(at + safeDur + 0.04);
      break;
    }

    case 'bowedBrass': {
      // Warm orbital horn/cello hybrid: silky triangle-led blend + gentle lowpass swell
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      o1.type = 'triangle';
      o2.type = 'sawtooth';
      o1.frequency.setValueAtTime(safeHz, at);
      o2.frequency.setValueAtTime(safeHz * 1.003, at);
      o1.detune.value = detuneCents - 4;
      o2.detune.value = detuneCents + 5;
      const g2 = ctx.createGain();
      g2.gain.value = 0.28;
      flt.type = 'lowpass';
      flt.Q.value = 0.95;
      const peakCutoff = Math.min(2100, safeHz * (2.6 + 1.4 * brightness));
      const attack = Math.min(0.26, safeDur * 0.34);
      flt.frequency.setValueAtTime(Math.max(120, safeHz * 1.05), at);
      flt.frequency.exponentialRampToValueAtTime(Math.max(140, peakCutoff), at + attack);
      flt.frequency.exponentialRampToValueAtTime(Math.max(120, safeHz * 1.25), at + safeDur);
      g.gain.setValueAtTime(0.0005, at);
      g.gain.linearRampToValueAtTime(peak * 0.68, at + attack);
      g.gain.exponentialRampToValueAtTime(0.0005, at + safeDur);
      o1.connect(flt);
      o2.connect(g2);
      g2.connect(flt);
      flt.connect(g);
      g.connect(out);
      o1.start(at);
      o2.start(at);
      o1.stop(at + safeDur + 0.05);
      o2.stop(at + safeDur + 0.05);
      break;
    }

    case 'clockworkPluck': {
      // Soft woody harpsichord/escapement pluck (triangle + gentle lowpass decay)
      const o1 = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      o1.type = 'triangle';
      o1.frequency.setValueAtTime(safeHz, at);
      o1.detune.value = detuneCents;
      flt.type = 'lowpass';
      flt.Q.value = 1.0;
      flt.frequency.setValueAtTime(Math.min(2400, safeHz * 3.0 * brightness), at);
      flt.frequency.exponentialRampToValueAtTime(Math.max(200, safeHz * 1.15), at + Math.min(0.18, safeDur));
      g.gain.setValueAtTime(0.0005, at);
      g.gain.linearRampToValueAtTime(peak * 1.05, at + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0005, at + safeDur * 0.78);
      o1.connect(flt);
      flt.connect(g);
      g.connect(out);
      o1.start(at);
      o1.stop(at + safeDur + 0.03);
      break;
    }

    case 'orbitalChoir': {
      // Formant-filtered vocal shimmer (dual peaking vowel bands around 'oo'/'ah')
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoG = ctx.createGain();
      const f1 = ctx.createBiquadFilter();
      const g = ctx.createGain();
      o1.type = 'triangle';
      o2.type = 'sawtooth';
      o1.frequency.setValueAtTime(safeHz, at);
      o2.frequency.setValueAtTime(safeHz, at);
      o1.detune.value = detuneCents - 4;
      o2.detune.value = detuneCents + 5;
      lfo.type = 'sine';
      lfo.frequency.value = 4.6;
      lfoG.gain.value = 5;
      lfo.connect(lfoG);
      lfoG.connect(o1.detune);
      lfoG.connect(o2.detune);
      f1.type = 'bandpass';
      f1.Q.value = 2.2;
      f1.frequency.setValueAtTime(Math.min(1800, 480 + safeHz * 0.7), at);
      f1.frequency.linearRampToValueAtTime(Math.min(2400, 720 + safeHz * 0.9), at + safeDur * 0.55);
      const o2G = ctx.createGain();
      o2G.gain.value = 0.28;
      const attack = Math.min(0.45, safeDur * 0.35);
      g.gain.setValueAtTime(0.0005, at);
      g.gain.linearRampToValueAtTime(peak * 1.15, at + attack);
      g.gain.exponentialRampToValueAtTime(0.0005, at + safeDur);
      o1.connect(f1);
      o2.connect(o2G);
      o2G.connect(f1);
      f1.connect(g);
      g.connect(out);
      o1.start(at);
      o2.start(at);
      lfo.start(at);
      o1.stop(at + safeDur + 0.06);
      o2.stop(at + safeDur + 0.06);
      lfo.stop(at + safeDur + 0.06);
      break;
    }

    case 'singingBowl': {
      // Resonant quartz/bronze singing bowl: beating pair + 2.71x singing overtone
      const freqs: Array<[number, number, number]> = [
        [1.0, 0.55, -2.5],
        [1.0035, 0.42, 3.2],
        [2.71, 0.16 * brightness, 0],
      ];
      const attack = Math.min(0.28, safeDur * 0.26);
      for (const [mult, vol, cents] of freqs) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(safeHz * mult, at);
        o.detune.value = detuneCents + cents;
        g.gain.setValueAtTime(0.0005, at);
        g.gain.linearRampToValueAtTime(peak * vol, at + attack);
        g.gain.exponentialRampToValueAtTime(0.0005, at + safeDur * (mult > 2 ? 0.72 : 1));
        o.connect(g);
        g.connect(out);
        o.start(at);
        o.stop(at + safeDur + 0.06);
      }
      break;
    }
  }
}
