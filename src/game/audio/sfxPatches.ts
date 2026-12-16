// Data-driven sound effects (ported from the Windows demo).
//
// A patch is a list of voices played together: each voice is an oscillator (or the shared noise buffer),
// an optional filter sweep and a short attack / exponential decay envelope. Keeping sounds as data makes
// them easy to tune and lets the world ambience reuse the same player for enemy calls.

import type { FootstepMaterial } from '../types';

export interface PatchVoice {
  /** Oscillator wave, or 'noise' for the shared white-noise buffer. */
  w: OscillatorType | 'noise';
  /** Start / end frequency in Hz (ignored for noise). */
  f0?: number;
  f1?: number;
  dur: number;
  /** Peak gain. */
  v: number;
  /** Delay from the patch start, seconds. */
  at?: number;
  /** Attack time, seconds (capped at 40 % of the duration). */
  a?: number;
  /** Oscillator detune in cents. */
  det?: number;
  /** Optional filter with a frequency sweep ff0 → ff1. */
  ft?: BiquadFilterType;
  ff0?: number;
  ff1?: number;
  q?: number;
}

export type SfxPatch = readonly PatchVoice[];

export interface PatchOptions {
  /** Random pitch spread, ± fraction (default 0.04). */
  vary?: number;
  pitch?: number;
  gain?: number;
  /** Stereo position −1 … 1. */
  pan?: number;
}

/** Plays a patch now on `out`. `noise` may be null: noise voices are then skipped. */
export function playPatch(ctx: AudioContext, out: AudioNode, noise: AudioBuffer | null, patch: SfxPatch, opts: PatchOptions = {}): void {
  const vary = opts.vary ?? 0.04;
  const pitch = (opts.pitch ?? 1) * (1 + (Math.random() * 2 - 1) * vary);
  const gain = (opts.gain ?? 1) * (1 + (Math.random() * 2 - 1) * 0.06);
  let dest: AudioNode = out;
  if (opts.pan && Math.abs(opts.pan) > 0.02) {
    const panner = ctx.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, opts.pan));
    panner.connect(out);
    dest = panner;
  }
  const now = ctx.currentTime;
  for (const voice of patch) {
    const t0 = now + (voice.at ?? 0);
    const dur = Math.max(0.01, voice.dur);
    const attack = Math.min(voice.a ?? 0.004, dur * 0.4);
    const env = ctx.createGain();
    env.gain.setValueAtTime(1e-4, t0);
    env.gain.linearRampToValueAtTime(voice.v * gain, t0 + attack);
    env.gain.exponentialRampToValueAtTime(1e-4, t0 + dur);

    let src: AudioNode;
    if (voice.w === 'noise') {
      if (!noise) continue;
      const buf = ctx.createBufferSource();
      buf.buffer = noise;
      buf.start(t0, Math.random() * 1.2, dur + 0.05);
      src = buf;
    } else {
      const osc = ctx.createOscillator();
      osc.type = voice.w;
      const fStart = (voice.f0 ?? 440) * pitch;
      const fEnd = (voice.f1 ?? voice.f0 ?? 440) * pitch;
      osc.frequency.setValueAtTime(Math.max(20, fStart), t0);
      if (fEnd !== fStart) osc.frequency.exponentialRampToValueAtTime(Math.max(20, fEnd), t0 + dur);
      if (voice.det) osc.detune.value = voice.det;
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
      src = osc;
    }

    if (voice.ft) {
      const filter = ctx.createBiquadFilter();
      filter.type = voice.ft;
      const ff0 = voice.ff0 ?? 1000;
      const ff1 = voice.ff1 ?? ff0;
      filter.frequency.setValueAtTime(ff0, t0);
      if (ff1 !== ff0) filter.frequency.exponentialRampToValueAtTime(Math.max(20, ff1), t0 + dur);
      filter.Q.value = voice.q ?? 0.8;
      src.connect(filter);
      filter.connect(env);
    } else {
      src.connect(env);
    }
    env.connect(dest);
  }
}

// ── Player and enemy one-shots ────────────────────────────────────────────────────────────────────

export const SFX = {
  jump: [
    { w: 'sine', f0: 250, f1: 610, dur: 0.13, v: 0.13 },
    { w: 'triangle', f0: 500, f1: 1180, dur: 0.08, at: 0.008, v: 0.045 },
    { w: 'noise', dur: 0.06, v: 0.018, ft: 'highpass', ff0: 3000, ff1: 6500 },
  ],
  airJump: [
    { w: 'sine', f0: 523, f1: 1046, dur: 0.14, v: 0.1 },
    { w: 'sine', f0: 784, f1: 1568, dur: 0.16, at: 0.05, v: 0.075 },
    { w: 'triangle', f0: 1568, f1: 1580, dur: 0.22, at: 0.09, v: 0.035 },
    { w: 'noise', dur: 0.12, v: 0.016, ft: 'bandpass', ff0: 2500, ff1: 7000, q: 1.4 },
  ],
  wallJump: [
    { w: 'sine', f0: 160, f1: 80, dur: 0.07, v: 0.1 },
    { w: 'triangle', f0: 320, f1: 760, dur: 0.11, at: 0.015, v: 0.09 },
    { w: 'noise', dur: 0.03, v: 0.02, ft: 'bandpass', ff0: 2200, q: 2 },
  ],
  dash: [
    { w: 'noise', dur: 0.2, v: 0.07, a: 0.01, ft: 'bandpass', ff0: 500, ff1: 3600, q: 1.3 },
    { w: 'sine', f0: 440, f1: 130, dur: 0.17, v: 0.09 },
    { w: 'triangle', f0: 880, f1: 1760, dur: 0.07, v: 0.028 },
  ],
  bounce: [
    { w: 'sine', f0: 170, f1: 680, dur: 0.2, v: 0.13 },
    { w: 'triangle', f0: 340, f1: 1360, dur: 0.16, at: 0.02, v: 0.06 },
    { w: 'sine', f0: 1360, f1: 1370, dur: 0.2, at: 0.1, v: 0.03 },
  ],
  hurt: [
    { w: 'triangle', f0: 520, f1: 175, dur: 0.24, v: 0.11 },
    { w: 'triangle', f0: 551, f1: 186, dur: 0.24, v: 0.09 },
    { w: 'sine', f0: 130, f1: 48, dur: 0.26, v: 0.15 },
  ],
  death: [
    { w: 'sine', f0: 140, f1: 38, dur: 0.42, v: 0.16 },
    { w: 'sine', f0: 1318, f1: 1300, dur: 0.18, v: 0.06 },
    { w: 'sine', f0: 1046, f1: 1030, dur: 0.2, at: 0.06, v: 0.06 },
    { w: 'sine', f0: 784, f1: 770, dur: 0.24, at: 0.12, v: 0.06 },
    { w: 'sine', f0: 523, f1: 510, dur: 0.36, at: 0.18, v: 0.06 },
    { w: 'noise', dur: 0.08, v: 0.03, ft: 'bandpass', ff0: 3000, ff1: 1200, q: 1.2 },
  ],
  reform: [
    { w: 'sine', f0: 523, dur: 0.12, v: 0.07 },
    { w: 'sine', f0: 659, dur: 0.12, at: 0.05, v: 0.07 },
    { w: 'sine', f0: 784, dur: 0.12, at: 0.1, v: 0.07 },
    { w: 'sine', f0: 1046, dur: 0.3, at: 0.15, v: 0.08 },
    { w: 'triangle', f0: 2093, dur: 0.25, at: 0.15, v: 0.025 },
  ],
  flipUp: [
    { w: 'sine', f0: 220, f1: 880, dur: 0.24, v: 0.11 },
    { w: 'sine', f0: 440, f1: 1760, dur: 0.2, at: 0.02, v: 0.045 },
    { w: 'noise', dur: 0.2, v: 0.022, ft: 'bandpass', ff0: 400, ff1: 2800, q: 1.5 },
  ],
  flipDown: [
    { w: 'sine', f0: 880, f1: 220, dur: 0.24, v: 0.11 },
    { w: 'sine', f0: 1760, f1: 440, dur: 0.2, at: 0.02, v: 0.045 },
    { w: 'noise', dur: 0.2, v: 0.022, ft: 'bandpass', ff0: 2800, ff1: 400, q: 1.5 },
  ],
  freeze: [
    { w: 'sine', f0: 1568, dur: 0.45, v: 0.06 },
    { w: 'sine', f0: 2093, dur: 0.5, at: 0.03, v: 0.05 },
    { w: 'sine', f0: 2637, dur: 0.55, at: 0.06, v: 0.04 },
    { w: 'triangle', f0: 3136, dur: 0.35, at: 0.1, v: 0.018 },
    { w: 'sine', f0: 392, f1: 523, dur: 0.2, v: 0.06 },
    { w: 'noise', dur: 0.22, v: 0.012, ft: 'highpass', ff0: 7000 },
  ],
  magnetAttract: [
    { w: 'sine', f0: 110, f1: 220, dur: 0.3, a: 0.04, v: 0.13 },
    { w: 'triangle', f0: 440, f1: 880, dur: 0.26, a: 0.04, v: 0.035, ft: 'lowpass', ff0: 1200 },
    { w: 'sine', f0: 660, f1: 1320, dur: 0.18, at: 0.06, v: 0.025 },
  ],
  magnetRepel: [
    { w: 'sine', f0: 220, f1: 70, dur: 0.3, v: 0.14 },
    { w: 'triangle', f0: 880, f1: 280, dur: 0.24, v: 0.04, ft: 'lowpass', ff0: 1600 },
    { w: 'noise', dur: 0.1, v: 0.025, ft: 'bandpass', ff0: 900, ff1: 400, q: 1 },
  ],
  slowTime: [
    { w: 'sine', f0: 880, f1: 110, dur: 0.6, v: 0.1 },
    { w: 'triangle', f0: 440, f1: 55, dur: 0.6, v: 0.06, ft: 'lowpass', ff0: 2000, ff1: 300 },
    { w: 'sine', f0: 1760, f1: 220, dur: 0.45, v: 0.025 },
  ],
  slowTimeEnd: [
    { w: 'sine', f0: 110, f1: 880, dur: 0.32, v: 0.1 },
    { w: 'triangle', f0: 55, f1: 440, dur: 0.32, v: 0.05 },
    { w: 'sine', f0: 1760, dur: 0.18, at: 0.28, v: 0.04 },
  ],
  hackConnect: [
    { w: 'triangle', f0: 1046, dur: 0.05, v: 0.06 },
    { w: 'triangle', f0: 1318, dur: 0.05, at: 0.045, v: 0.06 },
    { w: 'triangle', f0: 1568, dur: 0.05, at: 0.09, v: 0.06 },
    { w: 'triangle', f0: 2093, dur: 0.12, at: 0.135, v: 0.07 },
    { w: 'sine', f0: 300, f1: 1200, dur: 0.2, v: 0.05 },
  ],
  hackEject: [
    { w: 'triangle', f0: 2093, dur: 0.05, v: 0.06 },
    { w: 'triangle', f0: 1568, dur: 0.05, at: 0.045, v: 0.06 },
    { w: 'triangle', f0: 1046, dur: 0.1, at: 0.09, v: 0.06 },
    { w: 'sine', f0: 900, f1: 200, dur: 0.22, v: 0.05 },
  ],
  grappleSnap: [
    { w: 'triangle', f0: 600, f1: 1400, dur: 0.08, v: 0.1 },
    { w: 'sine', f0: 1400, f1: 1390, dur: 0.18, at: 0.04, v: 0.05 },
    { w: 'noise', dur: 0.025, v: 0.02, ft: 'highpass', ff0: 3500 },
  ],
  zipLaunch: [
    { w: 'noise', dur: 0.32, v: 0.045, a: 0.02, ft: 'bandpass', ff0: 700, ff1: 4200, q: 1.4 },
    { w: 'sine', f0: 300, f1: 900, dur: 0.3, v: 0.08 },
    { w: 'triangle', f0: 900, f1: 1800, dur: 0.2, at: 0.08, v: 0.03 },
  ],
  turretFire: [
    { w: 'triangle', f0: 1400, f1: 300, dur: 0.13, v: 0.09 },
    { w: 'sine', f0: 700, f1: 150, dur: 0.15, v: 0.08 },
    { w: 'noise', dur: 0.04, v: 0.018, ft: 'bandpass', ff0: 2600, q: 1.5 },
  ],
  droneShot: [
    { w: 'sine', f0: 1900, f1: 520, dur: 0.14, v: 0.08 },
    { w: 'triangle', f0: 950, f1: 260, dur: 0.12, v: 0.06 },
    { w: 'sine', f0: 2800, f1: 1300, dur: 0.06, v: 0.025 },
  ],
  jumperLeap: [
    { w: 'triangle', f0: 150, f1: 460, dur: 0.2, v: 0.11, ft: 'lowpass', ff0: 900 },
    { w: 'sine', f0: 75, f1: 150, dur: 0.16, v: 0.1 },
    { w: 'sine', f0: 460, f1: 470, dur: 0.12, at: 0.12, v: 0.03 },
  ],
  enemyClank: [
    { w: 'triangle', f0: 1200, f1: 900, dur: 0.12, v: 0.08 },
    { w: 'sine', f0: 1680, f1: 1420, dur: 0.16, v: 0.05 },
    { w: 'sine', f0: 2350, dur: 0.1, v: 0.025 },
    { w: 'noise', dur: 0.02, v: 0.02, ft: 'highpass', ff0: 4000 },
  ],
  enemyDestroy: [
    { w: 'sine', f0: 200, f1: 45, dur: 0.28, v: 0.15 },
    { w: 'triangle', f0: 420, f1: 90, dur: 0.18, v: 0.07, ft: 'lowpass', ff0: 1800, ff1: 400 },
    { w: 'noise', dur: 0.14, v: 0.045, ft: 'bandpass', ff0: 1600, ff1: 500, q: 1 },
    { w: 'noise', dur: 0.03, at: 0.09, v: 0.025, ft: 'bandpass', ff0: 3200, q: 3 },
    { w: 'noise', dur: 0.03, at: 0.16, v: 0.02, ft: 'bandpass', ff0: 2600, q: 3 },
    { w: 'sine', f0: 660, f1: 70, dur: 0.5, at: 0.05, v: 0.04 },
  ],
} satisfies Record<string, SfxPatch>;

export type SfxName = keyof typeof SFX;

// ── Footsteps and landings by surface ─────────────────────────────────────────────────────────────

const SURFACES: Record<FootstepMaterial, { pitch: number; glass: boolean; soft: boolean }> = {
  metal: { pitch: 1, glass: false, soft: false },
  ice: { pitch: 1.25, glass: true, soft: false },
  water_ice: { pitch: 1.15, glass: true, soft: false },
  sticky: { pitch: 0.7, glass: false, soft: true },
  conveyor: { pitch: 1.1, glass: false, soft: false },
  bridge: { pitch: 1.3, glass: false, soft: false },
  crumble: { pitch: 0.8, glass: false, soft: true },
  hover: { pitch: 1.5, glass: false, soft: true },
  crate: { pitch: 0.85, glass: false, soft: false },
};

export function footstepPatch(surface: FootstepMaterial): { patch: SfxPatch; pitch: number } {
  const s = SURFACES[surface] ?? SURFACES.metal;
  const patch: PatchVoice[] = [
    { w: 'sine', f0: 180, f1: 90, dur: 0.05, v: s.soft ? 0.06 : 0.05 },
    { w: 'triangle', f0: 380, f1: 260, dur: 0.03, v: 0.018 },
  ];
  if (!s.soft) patch.push({ w: 'noise', dur: 0.018, v: 0.01, ft: 'bandpass', ff0: 2400, q: 2 });
  if (s.glass) patch.push({ w: 'sine', f0: 2637, dur: 0.06, v: 0.012 });
  return { patch, pitch: s.pitch };
}

export function landPatch(surface: FootstepMaterial): { patch: SfxPatch; pitch: number } {
  const s = SURFACES[surface] ?? SURFACES.metal;
  const patch: PatchVoice[] = [
    { w: 'sine', f0: 150, f1: 52, dur: 0.15, v: 0.15 },
    { w: 'triangle', f0: 300, f1: 120, dur: 0.06, v: 0.05 },
    { w: 'noise', dur: 0.07, v: s.soft ? 0.02 : 0.026, ft: 'lowpass', ff0: 1100, ff1: 300 },
  ];
  if (s.glass) {
    patch.push({ w: 'sine', f0: 2093, dur: 0.12, at: 0.01, v: 0.025 });
    patch.push({ w: 'sine', f0: 2637, dur: 0.14, at: 0.03, v: 0.018 });
  }
  return { patch, pitch: s.pitch };
}

// ── Enemy voices: each robot type has a recognisable call heard when it is near ───────────────────

export interface EnemyCall {
  /** Designer note describing the sound. */
  label: string;
  /** Seconds between two calls: [min, max]. */
  every: readonly [number, number];
  /** Audible distance in world pixels. */
  range: number;
  call: SfxPatch;
}

const ENEMY_CALL_DEFS: Record<string, EnemyCall> = {
  sentinel: {
    label: 'Sentinelle — double pulsation magnétique grave',
    every: [3.5, 5.5],
    range: 620,
    call: [
      { w: 'sine', f0: 70, f1: 95, dur: 0.22, a: 0.04, v: 0.16 },
      { w: 'triangle', f0: 140, f1: 190, dur: 0.2, a: 0.04, v: 0.05, ft: 'lowpass', ff0: 500 },
      { w: 'sine', f0: 70, f1: 95, dur: 0.22, at: 0.28, a: 0.04, v: 0.14 },
      { w: 'triangle', f0: 140, f1: 190, dur: 0.2, at: 0.28, a: 0.04, v: 0.045, ft: 'lowpass', ff0: 500 },
    ],
  },
  drone: {
    label: 'Drone — gazouillis interrogatif',
    every: [2.8, 4.5],
    range: 650,
    call: [
      { w: 'sine', f0: 880, f1: 1400, dur: 0.09, v: 0.06 },
      { w: 'sine', f0: 1400, f1: 1050, dur: 0.12, at: 0.09, v: 0.055 },
      { w: 'sine', f0: 1050, f1: 1500, dur: 0.1, at: 0.22, v: 0.05 },
    ],
  },
  turret: {
    label: 'Tourelle — servo + double clic',
    every: [3, 4.5],
    range: 600,
    call: [
      { w: 'triangle', f0: 380, f1: 620, dur: 0.16, a: 0.02, v: 0.05, ft: 'lowpass', ff0: 1400 },
      { w: 'square', f0: 1800, dur: 0.012, at: 0.18, v: 0.03, ft: 'lowpass', ff0: 4000 },
      { w: 'square', f0: 1800, dur: 0.012, at: 0.25, v: 0.03, ft: 'lowpass', ff0: 4000 },
    ],
  },
  jumper: {
    label: 'Sauteur — ressort grave qui rebondit',
    every: [2.5, 4],
    range: 600,
    call: [
      { w: 'triangle', f0: 180, f1: 330, dur: 0.1, v: 0.08, ft: 'lowpass', ff0: 900 },
      { w: 'triangle', f0: 330, f1: 200, dur: 0.1, at: 0.1, v: 0.07, ft: 'lowpass', ff0: 900 },
      { w: 'triangle', f0: 200, f1: 300, dur: 0.08, at: 0.22, v: 0.05, ft: 'lowpass', ff0: 900 },
    ],
  },
  shield: {
    label: 'Bouclier — gong profond',
    every: [4.5, 6.5],
    range: 650,
    call: [
      { w: 'sine', f0: 98, dur: 0.9, a: 0.01, v: 0.12 },
      { w: 'sine', f0: 196.5, dur: 0.7, a: 0.01, v: 0.05 },
      { w: 'sine', f0: 296, dur: 0.5, a: 0.01, v: 0.03 },
      { w: 'sine', f0: 441, dur: 0.3, a: 0.005, v: 0.015 },
    ],
  },
  blinker: {
    label: 'Téléporteur — bip scintillant',
    every: [2.5, 4],
    range: 600,
    call: [
      { w: 'sine', f0: 1800, f1: 2400, dur: 0.14, v: 0.04 },
      { w: 'sine', f0: 1814, f1: 2420, dur: 0.14, v: 0.04 },
      { w: 'sine', f0: 2400, dur: 0.1, at: 0.15, v: 0.025 },
    ],
  },
  shooter: {
    label: 'Tireur — sifflement qui monte + clic',
    every: [3, 4.5],
    range: 650,
    call: [
      { w: 'sine', f0: 600, f1: 1700, dur: 0.24, a: 0.05, v: 0.05 },
      { w: 'triangle', f0: 1200, f1: 3400, dur: 0.2, a: 0.05, v: 0.015 },
      { w: 'square', f0: 2200, dur: 0.012, at: 0.26, v: 0.03, ft: 'lowpass', ff0: 5000 },
    ],
  },
  parasite: {
    label: 'Parasite — petit couinement double',
    every: [2, 3.5],
    range: 450,
    call: [
      { w: 'sine', f0: 2200, f1: 2700, dur: 0.05, v: 0.035 },
      { w: 'sine', f0: 2300, f1: 2850, dur: 0.05, at: 0.08, v: 0.03 },
    ],
  },
  alarm: {
    label: 'Alarme — sirène deux tons',
    every: [3, 4.5],
    range: 700,
    call: [
      { w: 'triangle', f0: 880, dur: 0.14, a: 0.01, v: 0.05 },
      { w: 'triangle', f0: 660, dur: 0.18, at: 0.15, a: 0.01, v: 0.05 },
    ],
  },
  magnet: {
    label: 'Aimant — vrombissement grave pulsé',
    every: [3.5, 5],
    range: 600,
    call: [
      { w: 'sine', f0: 55, dur: 0.14, a: 0.03, v: 0.14 },
      { w: 'sine', f0: 110, dur: 0.14, a: 0.03, v: 0.05 },
      { w: 'sine', f0: 55, dur: 0.14, at: 0.17, a: 0.03, v: 0.12 },
      { w: 'sine', f0: 110, dur: 0.14, at: 0.17, a: 0.03, v: 0.045 },
      { w: 'sine', f0: 55, dur: 0.18, at: 0.34, a: 0.03, v: 0.1 },
    ],
  },
  manta: {
    label: 'Manta — chant de baleine',
    every: [4, 6],
    range: 650,
    call: [
      { w: 'sine', f0: 300, f1: 460, dur: 0.35, a: 0.12, v: 0.06 },
      { w: 'sine', f0: 460, f1: 340, dur: 0.4, at: 0.33, a: 0.05, v: 0.05 },
      { w: 'triangle', f0: 600, f1: 920, dur: 0.35, a: 0.12, v: 0.012 },
    ],
  },
  cutter: {
    label: 'Coupeur — lame métallique « shing »',
    every: [3, 4.5],
    range: 600,
    call: [
      { w: 'triangle', f0: 3000, f1: 2500, dur: 0.2, v: 0.03 },
      { w: 'sine', f0: 4200, f1: 3900, dur: 0.25, v: 0.018 },
      { w: 'noise', dur: 0.08, v: 0.02, ft: 'highpass', ff0: 5000 },
    ],
  },
  lens: {
    label: 'Lentille — accord de verre',
    every: [3.5, 5],
    range: 600,
    call: [
      { w: 'sine', f0: 2637, dur: 0.4, v: 0.025 },
      { w: 'sine', f0: 3136, dur: 0.4, at: 0.03, v: 0.02 },
      { w: 'sine', f0: 3951, dur: 0.4, at: 0.06, v: 0.016 },
    ],
  },
  coil: {
    label: 'Bobine — trois zaps électriques',
    every: [3, 4.5],
    range: 600,
    call: [
      { w: 'square', f0: 220, f1: 880, dur: 0.04, v: 0.03, ft: 'lowpass', ff0: 2500 },
      { w: 'square', f0: 240, f1: 900, dur: 0.04, at: 0.07, v: 0.03, ft: 'lowpass', ff0: 2500 },
      { w: 'square', f0: 200, f1: 1000, dur: 0.06, at: 0.14, v: 0.035, ft: 'lowpass', ff0: 2500 },
    ],
  },
  tether: {
    label: 'Câble — corde pincée « twang »',
    every: [3.5, 5],
    range: 600,
    call: [
      { w: 'triangle', f0: 330, f1: 300, dur: 0.6, a: 0.003, v: 0.06, ft: 'lowpass', ff0: 2400, ff1: 500 },
      { w: 'triangle', f0: 333, f1: 302, dur: 0.6, a: 0.003, v: 0.04, ft: 'lowpass', ff0: 2400, ff1: 500 },
    ],
  },
  lattice: {
    label: 'Treillis — arpège cristallin',
    every: [3.5, 5],
    range: 600,
    call: [
      { w: 'triangle', f0: 523, dur: 0.08, v: 0.035 },
      { w: 'triangle', f0: 587, dur: 0.08, at: 0.06, v: 0.035 },
      { w: 'triangle', f0: 698, dur: 0.08, at: 0.12, v: 0.035 },
      { w: 'triangle', f0: 587, dur: 0.12, at: 0.18, v: 0.03 },
    ],
  },
  horizon: {
    label: 'Horizon — bourdon profond qui gonfle',
    every: [4.5, 6.5],
    range: 700,
    call: [
      { w: 'sine', f0: 146, dur: 0.9, a: 0.35, v: 0.07 },
      { w: 'sine', f0: 219, dur: 0.9, a: 0.35, v: 0.04 },
      { w: 'sine', f0: 292, dur: 0.7, a: 0.35, v: 0.02 },
    ],
  },
  pendulum: {
    label: "Pendule — tic-tac d'horloge",
    every: [2.5, 3.5],
    range: 650,
    call: [
      { w: 'triangle', f0: 1200, dur: 0.03, v: 0.05, ft: 'lowpass', ff0: 3000 },
      { w: 'triangle', f0: 900, dur: 0.03, at: 0.32, v: 0.05, ft: 'lowpass', ff0: 3000 },
    ],
  },
  glaive: {
    label: 'Glaive — lame qui tournoie',
    every: [3, 4.5],
    range: 600,
    call: [
      { w: 'noise', dur: 0.14, a: 0.05, v: 0.03, ft: 'bandpass', ff0: 700, ff1: 2000, q: 2 },
      { w: 'noise', dur: 0.14, at: 0.14, a: 0.05, v: 0.03, ft: 'bandpass', ff0: 2000, ff1: 700, q: 2 },
      { w: 'sine', f0: 240, f1: 300, dur: 0.28, a: 0.05, v: 0.04 },
    ],
  },
  dredge: {
    label: 'Drague — ping sonar + bulle grave',
    every: [4, 6],
    range: 700,
    call: [
      { w: 'sine', f0: 1046, dur: 0.6, a: 0.005, v: 0.04 },
      { w: 'sine', f0: 65, f1: 98, dur: 0.18, at: 0.05, v: 0.12 },
    ],
  },
};

/** Per-type loudness balance applied on top of the raw calls (thin high calls up, deep ones down). */
const CALL_LOUDNESS: Record<string, number> = {
  pendulum: 2.2,
  lattice: 1.7,
  parasite: 1.5,
  turret: 1.5,
  coil: 1.5,
  cutter: 1.4,
  lens: 1.5,
  alarm: 1.3,
  glaive: 1.3,
  drone: 1.2,
  sentinel: 0.85,
  shield: 0.85,
  magnet: 0.85,
};

export const ENEMY_CALLS: Record<string, EnemyCall> = Object.fromEntries(
  Object.entries(ENEMY_CALL_DEFS).map(([kind, def]) => {
    const k = CALL_LOUDNESS[kind] ?? 1;
    return [kind, { ...def, call: def.call.map((v) => ({ ...v, v: v.v * k })) }];
  })
);

/** The same call, slowed and falling: played once when that robot is destroyed. */
export function enemyDeathCall(kind: string): SfxPatch | null {
  const def = ENEMY_CALLS[kind];
  if (!def) return null;
  return def.call.map((v) => {
    if (v.w === 'noise') return { ...v, dur: v.dur * 1.6, v: v.v * 0.8 };
    const f0 = v.f0 ?? 440;
    return { ...v, f0, f1: f0 * 0.32, dur: Math.max(0.25, v.dur * 2), v: v.v * 0.9, a: 0.004 };
  });
}
