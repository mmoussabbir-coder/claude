// Studio-grade procedural enemy sound design engine ("Living Machines").
//
// Rather than bare beeps, every robot enemy speaks and fights through authentic
// studio synthesis techniques:
//   - Ring Modulation (cybernetic metallic voice & menace)
//   - Bitcrushing / quantization waveshaper (glitch, digital chatter, high-voltage)
//   - West-Coast Wavefolding & asymmetric overdrive (aggressive artillery, brass, boss)
//   - Dual-band Formant Vocal Tract (robots literally bark, chirp, groan, laugh & sigh)
//   - Karplus-Strong / tuned Feedback Comb Resonators (taut cables, singing steel blades)
//   - Micro-granular servo/telemetry chatter bursts (expressive R2/Wall-E style speech)
//   - Stereo Doppler motion sweeps (whirling glaives, mantas, warps, lunges)
//   - Hollywood sub-drop + transient snap impacts (colossal slams, crits & explosions)

export type EnemyCallMode = 'idle' | 'notice' | 'search' | 'lost' | 'death';

export interface EnemyPersonalityMeta {
  kind: string;
  archetype: string;
  temperament: 'heavy' | 'curious' | 'nervous' | 'timid' | 'regal' | 'manic' | 'cold';
  signatureTools: readonly string[];
}

export const ENEMY_PERSONALITIES: Record<string, EnemyPersonalityMeta> = {
  sentinel: { kind: 'sentinel', archetype: 'Brass Cyclops Warder', temperament: 'heavy', signatureTools: ['ringMod', 'subImpact', 'formant'] },
  drone: { kind: 'drone', archetype: 'Cheeky Telemetry Scout', temperament: 'curious', signatureTools: ['chatter', 'formant', 'doppler'] },
  turret: { kind: 'turret', archetype: 'Precision Rail Sniper', temperament: 'cold', signatureTools: ['bitcrush', 'wavefold', 'chatter'] },
  jumper: { kind: 'jumper', archetype: 'Hyper Spring Goblin', temperament: 'manic', signatureTools: ['combTwang', 'formant', 'doppler'] },
  shield: { kind: 'shield', archetype: 'Iron Cathedral Knight', temperament: 'heavy', signatureTools: ['combTwang', 'wavefold', 'subImpact'] },
  blinker: { kind: 'blinker', archetype: 'Glitch-Phase Trickster', temperament: 'manic', signatureTools: ['bitcrush', 'doppler', 'ringMod'] },
  shooter: { kind: 'shooter', archetype: 'Tri-Rail Heavy Artillery', temperament: 'cold', signatureTools: ['wavefold', 'ringMod', 'subImpact'] },
  parasite: { kind: 'parasite', archetype: 'Insectoid Static Gremlin', temperament: 'nervous', signatureTools: ['bitcrush', 'chatter', 'formant'] },
  alarm: { kind: 'alarm', archetype: 'Paranoid Siren Warden', temperament: 'manic', signatureTools: ['ringMod', 'wavefold', 'formant'] },
  magnet: { kind: 'magnet', archetype: 'Grumpy Sub-Reactor Crane', temperament: 'heavy', signatureTools: ['wavefold', 'subImpact', 'ringMod'] },
  manta: { kind: 'manta', archetype: 'Abyssal Whale-Glider', temperament: 'regal', signatureTools: ['formant', 'doppler', 'combTwang'] },
  cutter: { kind: 'cutter', archetype: 'Cold Samurai Executioner', temperament: 'cold', signatureTools: ['combTwang', 'wavefold', 'doppler'] },
  lens: { kind: 'lens', archetype: 'Celestial Prism Oracle', temperament: 'regal', signatureTools: ['ringMod', 'formant', 'combTwang'] },
  coil: { kind: 'coil', archetype: 'Manic Tesla Fiend', temperament: 'manic', signatureTools: ['bitcrush', 'wavefold', 'chatter'] },
  tether: { kind: 'tether', archetype: 'Puppeteer Wire Spider', temperament: 'cold', signatureTools: ['combTwang', 'ringMod', 'bitcrush'] },
  lattice: { kind: 'lattice', archetype: 'Origami Prism Construct', temperament: 'curious', signatureTools: ['bitcrush', 'chatter', 'combTwang'] },
  horizon: { kind: 'horizon', archetype: 'Singularity Choir Titan', temperament: 'regal', signatureTools: ['formant', 'subImpact', 'ringMod'] },
  pendulum: { kind: 'pendulum', archetype: 'Haunted Cathedral Clock', temperament: 'heavy', signatureTools: ['combTwang', 'subImpact', 'ringMod'] },
  glaive: { kind: 'glaive', archetype: 'Cocky Acrobat Assassin', temperament: 'manic', signatureTools: ['doppler', 'combTwang', 'wavefold'] },
  dredge: { kind: 'dredge', archetype: 'Abyssal Sonar Leviathan', temperament: 'heavy', signatureTools: ['subImpact', 'ringMod', 'formant'] },
  boss: { kind: 'boss', archetype: 'Orbital Sovereign Titan', temperament: 'heavy', signatureTools: ['wavefold', 'ringMod', 'formant', 'subImpact'] },
};

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

// ── Cached non-linear studio WaveShaper curves ────────────────────────────────────────────────────

const curveCache = new Map<string, Float32Array<ArrayBuffer>>();

/** Bitcrusher staircase quantizer curve (e.g. bits = 2.5..5 for gritty lo-fi robots). */
export function createBitcrushCurve(bits = 3.5, samples = 512): Float32Array<ArrayBuffer> {
  const key = `crush:${bits}:${samples}`;
  const cached = curveCache.get(key);
  if (cached) return cached;
  const buf = new ArrayBuffer(samples * 4);
  const curve = new Float32Array(buf);
  const steps = Math.max(2, Math.pow(2, bits));
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / (samples - 1) - 1;
    curve[i] = clamp(Math.round(x * steps) / steps, -1, 1);
  }
  curveCache.set(key, curve);
  return curve;
}

/** West-Coast Buchla wavefolder curve: folds peaks inward for snarling metallic brass. */
export function createWavefoldCurve(folds = 2.2, drive = 1.8, samples = 512): Float32Array<ArrayBuffer> {
  const key = `fold:${folds}:${drive}:${samples}`;
  const cached = curveCache.get(key);
  if (cached) return cached;
  const buf = new ArrayBuffer(samples * 4);
  const curve = new Float32Array(buf);
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / (samples - 1) - 1;
    curve[i] = Math.sin(x * Math.PI * folds * 0.5 * drive);
  }
  curveCache.set(key, curve);
  return curve;
}

/** Asymmetric warm tube overdrive (strictly zero-DC so feedback resonators never drift/pop). */
export function createHardClipCurve(drive = 3.2, samples = 512): Float32Array<ArrayBuffer> {
  const key = `clip:${drive}:${samples}`;
  const cached = curveCache.get(key);
  if (cached) return cached;
  const buf = new ArrayBuffer(samples * 4);
  const curve = new Float32Array(buf);
  const bias = 0.08;
  const dcZero = Math.tanh(bias);
  const maxPos = Math.tanh(drive + bias) - dcZero;
  const maxNeg = Math.abs(Math.tanh(-drive + bias) - dcZero);
  const norm = Math.max(0.001, maxPos, maxNeg);
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / (samples - 1) - 1;
    // Slight asymmetry injects warm even harmonics while strictly guaranteeing curve(0) === 0.
    curve[i] = clamp((Math.tanh(x * drive + bias) - dcZero) / norm, -1, 1);
  }
  curveCache.set(key, curve);
  return curve;
}

/** Vowel formant pairs [F1, F2] in Hz for robotic vocal-tract personality. */
const VOWELS: Record<string, readonly [number, number]> = {
  a: [730, 1280],
  e: [520, 1980],
  i: [310, 2450],
  o: [460, 880],
  u: [320, 720],
  growl: [280, 690],
  squawk: [980, 2650],
  sigh: [610, 1450],
};

function makePanNode(ctx: AudioContext, out: AudioNode, pan: number): StereoPannerNode {
  const p = ctx.createStereoPanner();
  p.pan.value = clamp(pan, -1, 1);
  p.connect(out);
  return p;
}

// ── Studio DSP Primitives ─────────────────────────────────────────────────────────────────────────

export interface RingModOpts {
  wave?: OscillatorType;
  f0: number;
  f1?: number;
  modHz0: number;
  modHz1?: number;
  dur: number;
  vol: number;
  delay?: number;
  attack?: number;
  pan?: number;
  fold?: number;
  filterHz?: number;
}

/** True amplitude Ring Modulator (carrier * modulator) — instant sci-fi robot authority, always warmly filtered. */
export function playRingModVoice(ctx: AudioContext, out: AudioNode, o: RingModOpts): void {
  const t = ctx.currentTime + (o.delay ?? 0);
  const dur = Math.max(0.03, o.dur);
  const att = Math.min(o.attack ?? 0.008, dur * 0.35);

  const carrier = ctx.createOscillator();
  const mod = ctx.createOscillator();
  const ring = ctx.createGain();
  const env = ctx.createGain();

  carrier.type = o.wave ?? 'triangle';
  carrier.frequency.setValueAtTime(clamp(o.f0, 24, 1400), t);
  if (o.f1 && o.f1 !== o.f0) carrier.frequency.exponentialRampToValueAtTime(clamp(o.f1, 24, 1400), t + dur);

  mod.type = 'sine';
  mod.frequency.setValueAtTime(clamp(o.modHz0, 8, 520), t);
  if (o.modHz1 && o.modHz1 !== o.modHz0) mod.frequency.exponentialRampToValueAtTime(clamp(o.modHz1, 8, 520), t + dur);

  ring.gain.value = 0;
  env.gain.setValueAtTime(1e-4, t);
  env.gain.linearRampToValueAtTime(clamp(o.vol, 0, 0.36), t + att);
  env.gain.exponentialRampToValueAtTime(1e-4, t + dur);

  carrier.connect(ring);
  mod.connect(ring.gain);

  let tail: AudioNode = ring;
  if (o.fold) {
    const shaper = ctx.createWaveShaper();
    shaper.curve = createWavefoldCurve(Math.min(1.6, o.fold), 1.2);
    tail.connect(shaper);
    tail = shaper;
  }
  // Always lowpass ring-mod sidebands so metallic texture never produces piercing aliasing.
  const flt = ctx.createBiquadFilter();
  flt.type = 'lowpass';
  flt.frequency.setValueAtTime(clamp(o.filterHz ?? 1650, 180, 2400), t);
  flt.Q.value = 0.85;
  tail.connect(flt);
  tail = flt;

  tail.connect(env);
  if (o.pan && Math.abs(o.pan) > 0.02) {
    env.connect(makePanNode(ctx, out, o.pan));
  } else {
    env.connect(out);
  }

  carrier.start(t);
  mod.start(t);
  carrier.stop(t + dur + 0.04);
  mod.stop(t + dur + 0.04);
}

export interface FormantOpts {
  wave?: OscillatorType;
  f0: number;
  f1?: number;
  vowel0: keyof typeof VOWELS;
  vowel1?: keyof typeof VOWELS;
  dur: number;
  vol: number;
  delay?: number;
  attack?: number;
  pan?: number;
  crushBits?: number;
  q?: number;
}

/** Dual-band parallel vocal-tract filter morphing between two vowel shapes. */
export function playFormantVoice(ctx: AudioContext, out: AudioNode, o: FormantOpts): void {
  const t = ctx.currentTime + (o.delay ?? 0);
  const dur = Math.max(0.04, o.dur);
  const att = Math.min(o.attack ?? 0.015, dur * 0.35);
  const v0 = VOWELS[o.vowel0] ?? VOWELS.o;
  const v1 = o.vowel1 ? (VOWELS[o.vowel1] ?? v0) : v0;

  const osc = ctx.createOscillator();
  osc.type = o.wave ?? 'sawtooth';
  osc.frequency.setValueAtTime(clamp(o.f0, 28, 1200), t);
  if (o.f1 && o.f1 !== o.f0) osc.frequency.exponentialRampToValueAtTime(clamp(o.f1, 28, 1200), t + dur);

  let src: AudioNode = osc;
  if (o.crushBits) {
    const crusher = ctx.createWaveShaper();
    crusher.curve = createBitcrushCurve(Math.max(5.0, o.crushBits));
    osc.connect(crusher);
    src = crusher;
  }

  const bp1 = ctx.createBiquadFilter();
  const bp2 = ctx.createBiquadFilter();
  bp1.type = 'bandpass';
  bp2.type = 'bandpass';
  const safeQ = clamp(o.q ?? 3.4, 1.0, 3.8);
  bp1.Q.value = safeQ;
  bp2.Q.value = safeQ * 1.1;
  bp1.frequency.setValueAtTime(Math.min(1800, v0[0]), t);
  bp2.frequency.setValueAtTime(Math.min(2200, v0[1]), t);
  if (v1 !== v0) {
    bp1.frequency.exponentialRampToValueAtTime(clamp(v1[0], 80, 1800), t + dur);
    bp2.frequency.exponentialRampToValueAtTime(clamp(v1[1], 120, 2200), t + dur);
  }

  const g2 = ctx.createGain();
  g2.gain.value = 0.6;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 2600;
  lp.Q.value = 0.7;

  const env = ctx.createGain();
  env.gain.setValueAtTime(1e-4, t);
  env.gain.linearRampToValueAtTime(clamp(o.vol, 0, 0.36), t + att);
  env.gain.exponentialRampToValueAtTime(1e-4, t + dur);

  src.connect(bp1);
  src.connect(bp2);
  bp1.connect(lp);
  bp2.connect(g2);
  g2.connect(lp);
  lp.connect(env);

  if (o.pan && Math.abs(o.pan) > 0.02) {
    env.connect(makePanNode(ctx, out, o.pan));
  } else {
    env.connect(out);
  }

  osc.start(t);
  osc.stop(t + dur + 0.04);
}

export interface CombTwangOpts {
  hz: number;
  dur: number;
  vol: number;
  feedback?: number;
  dampingHz?: number;
  delay?: number;
  pan?: number;
  bright?: number;
}

/** Tuned feedback delay resonator (Karplus-Strong style) for taut cables & singing steel blades. */
export function playCombTwang(ctx: AudioContext, out: AudioNode, noise: AudioBuffer | null, o: CombTwangOpts): void {
  const t = ctx.currentTime + (o.delay ?? 0);
  const safeHz = clamp(o.hz, 55, 1320);
  const delaySec = clamp(1 / safeHz, 0.00075, 0.02);
  const dur = Math.max(0.08, o.dur);

  const exciter = noise ? ctx.createBufferSource() : null;
  if (!exciter || !noise) return;
  exciter.buffer = noise;

  const exFlt = ctx.createBiquadFilter();
  exFlt.type = 'bandpass';
  exFlt.frequency.value = Math.min(2800, safeHz * Math.min(3.0, o.bright ?? 2.4));
  exFlt.Q.value = 1.0;

  const exEnv = ctx.createGain();
  exEnv.gain.setValueAtTime(0.65, t);
  exEnv.gain.exponentialRampToValueAtTime(1e-4, t + Math.min(0.018, delaySec * 2.1));

  const dly = ctx.createDelay(0.05);
  dly.delayTime.value = delaySec;
  const fb = ctx.createGain();
  // Strictly < 0.85 so the comb resonator decays smoothly without ever distorting or ringing harshly.
  fb.gain.value = clamp(o.feedback ?? 0.78, 0.35, 0.84);
  const damp = ctx.createBiquadFilter();
  damp.type = 'lowpass';
  damp.Q.value = -3;
  damp.frequency.value = clamp(o.dampingHz ?? safeHz * 3.0, 420, 2900);
  // DC-blocking highpass inside the feedback loop eliminates any sub-sonic drift/thump/click.
  const dcBlock = ctx.createBiquadFilter();
  dcBlock.type = 'highpass';
  dcBlock.frequency.value = 48;
  dcBlock.Q.value = 0.707;
  const safetySat = ctx.createWaveShaper();
  safetySat.curve = createHardClipCurve(1.0);

  const outEnv = ctx.createGain();
  const safeVol = clamp(o.vol, 0, 0.34);
  outEnv.gain.setValueAtTime(1e-4, t);
  outEnv.gain.linearRampToValueAtTime(safeVol, t + 0.004);
  outEnv.gain.setValueAtTime(safeVol, t + dur * 0.55);
  outEnv.gain.exponentialRampToValueAtTime(1e-4, t + dur);

  exciter.connect(exFlt);
  exFlt.connect(exEnv);
  exEnv.connect(dly);
  dly.connect(damp);
  damp.connect(dcBlock);
  dcBlock.connect(safetySat);
  safetySat.connect(fb);
  fb.connect(dly);
  safetySat.connect(outEnv);

  if (o.pan && Math.abs(o.pan) > 0.02) {
    outEnv.connect(makePanNode(ctx, out, o.pan));
  } else {
    outEnv.connect(out);
  }

  exciter.start(t, Math.random() * 0.8, 0.036);
}

export interface ChatterOpts {
  freqs: readonly number[];
  stepSec: number;
  durEach: number;
  vol: number;
  wave?: OscillatorType;
  delay?: number;
  pan?: number;
  spreadPan?: number;
  crushBits?: number;
}

/** Rapid expressive robotic telemetry/servo syllables (warmly filtered so chatter never aliases/screeches). */
export function playChatterBurst(ctx: AudioContext, out: AudioNode, o: ChatterOpts): void {
  const baseT = ctx.currentTime + (o.delay ?? 0);
  // Warm post-filter tames any harmonic grit or quantization edges from bitcrush/square waves.
  const busLP = ctx.createBiquadFilter();
  busLP.type = 'lowpass';
  busLP.frequency.value = 2250;
  busLP.Q.value = 0.7;
  busLP.connect(out);

  const crusher = o.crushBits ? ctx.createWaveShaper() : null;
  if (crusher) {
    crusher.curve = createBitcrushCurve(Math.max(5.0, o.crushBits!));
    crusher.connect(busLP);
  }
  const destBus = crusher ?? busLP;

  o.freqs.forEach((hz, i) => {
    const t = baseT + i * o.stepSec;
    const d = Math.max(0.02, o.durEach);
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    const safeHz = clamp(hz, 60, 1650);
    const nextHz = clamp(o.freqs[i + 1] ?? safeHz * 1.1, 60, 1650);
    // Avoid raw harsh sawtooth/square inside chatter — triangle keeps punch & personality cleanly.
    osc.type = o.wave === 'sine' ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(safeHz, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(60, safeHz * 0.65 + nextHz * 0.35), t + d);

    env.gain.setValueAtTime(1e-4, t);
    env.gain.linearRampToValueAtTime(clamp(o.vol, 0, 0.28), t + 0.005);
    env.gain.exponentialRampToValueAtTime(1e-4, t + d);

    const pVal = (o.pan ?? 0) + (o.spreadPan ? ((i % 2 === 0 ? -1 : 1) * o.spreadPan) : 0);
    osc.connect(env);
    if (Math.abs(pVal) > 0.02) {
      env.connect(makePanNode(ctx, destBus, pVal));
    } else {
      env.connect(destBus);
    }
    osc.start(t);
    osc.stop(t + d + 0.025);
  });
}

export interface DopplerOpts {
  noise: AudioBuffer | null;
  f0: number;
  f1: number;
  pan0: number;
  pan1: number;
  dur: number;
  vol: number;
  delay?: number;
  q?: number;
  toneHz?: number;
}

/** Stereo-sweeping Doppler motion whoosh + optional harmonic whistle. */
export function playDopplerSweep(ctx: AudioContext, out: AudioNode, o: DopplerOpts): void {
  const t = ctx.currentTime + (o.delay ?? 0);
  const dur = Math.max(0.06, o.dur);
  const panner = ctx.createStereoPanner();
  panner.pan.setValueAtTime(clamp(o.pan0, -1, 1), t);
  panner.pan.linearRampToValueAtTime(clamp(o.pan1, -1, 1), t + dur);
  panner.connect(out);

  if (o.noise) {
    const src = ctx.createBufferSource();
    src.buffer = o.noise;
    const flt = ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(clamp(o.f0, 80, 2800), t);
    flt.frequency.exponentialRampToValueAtTime(clamp(o.f1, 80, 2800), t + dur);
    flt.Q.value = clamp(o.q ?? 1.8, 0.7, 2.4);
    const g = ctx.createGain();
    g.gain.setValueAtTime(1e-4, t);
    g.gain.linearRampToValueAtTime(clamp(o.vol, 0, 0.28), t + dur * 0.42);
    g.gain.exponentialRampToValueAtTime(1e-4, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(panner);
    src.start(t, Math.random() * 0.8, dur + 0.05);
  }

  if (o.toneHz) {
    const safeTone = clamp(o.toneHz, 50, 1100);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(safeTone * 1.15, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, safeTone * 0.72), t + dur);
    g.gain.setValueAtTime(1e-4, t);
    g.gain.linearRampToValueAtTime(clamp(o.vol * 0.48, 0, 0.2), t + dur * 0.4);
    g.gain.exponentialRampToValueAtTime(1e-4, t + dur);
    osc.connect(g);
    g.connect(panner);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }
}

export interface SubImpactOpts {
  noise: AudioBuffer | null;
  subF0?: number;
  subF1?: number;
  dur?: number;
  vol: number;
  drive?: number;
  clickHz?: number;
  delay?: number;
  pan?: number;
}

/** Cinematic Hollywood impact: transient snap + distorted sub drop + debris tail. */
export function playSubImpact(ctx: AudioContext, out: AudioNode, o: SubImpactOpts): void {
  const t = ctx.currentTime + (o.delay ?? 0);
  const dur = Math.max(0.12, o.dur ?? 0.38);
  const dest = o.pan && Math.abs(o.pan) > 0.02 ? makePanNode(ctx, out, o.pan) : out;

  const sub = ctx.createOscillator();
  const shaper = ctx.createWaveShaper();
  shaper.curve = createHardClipCurve(Math.min(2.2, o.drive ?? 1.8));
  const env = ctx.createGain();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(clamp(o.subF0 ?? 155, 36, 280), t);
  sub.frequency.exponentialRampToValueAtTime(clamp(o.subF1 ?? 32, 24, 180), t + dur);
  env.gain.setValueAtTime(1e-4, t);
  env.gain.linearRampToValueAtTime(clamp(o.vol, 0, 0.34), t + 0.005);
  env.gain.exponentialRampToValueAtTime(1e-4, t + dur);
  sub.connect(shaper);
  shaper.connect(env);
  env.connect(dest);
  sub.start(t);
  sub.stop(t + dur + 0.04);

  if (o.noise) {
    const click = ctx.createBufferSource();
    click.buffer = o.noise;
    const flt = ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(clamp(o.clickHz ?? 1600, 320, 2000), t);
    flt.frequency.exponentialRampToValueAtTime(320, t + Math.min(0.24, dur * 0.7));
    flt.Q.value = 1.0;
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(clamp(o.vol * 0.6, 0, 0.2), t);
    cg.gain.exponentialRampToValueAtTime(1e-4, t + Math.min(0.26, dur * 0.72));
    click.connect(flt);
    flt.connect(cg);
    cg.connect(dest);
    click.start(t, Math.random() * 0.8, Math.min(0.3, dur + 0.05));
  }
}

export interface WavefoldVoiceOpts {
  wave?: OscillatorType;
  f0: number;
  f1?: number;
  folds?: number;
  drive?: number;
  dur: number;
  vol: number;
  delay?: number;
  attack?: number;
  filterHz0?: number;
  filterHz1?: number;
  pan?: number;
}

/** Warm Buchla wavefolded synth voice — punchy brass/blade growl without aliasing screech. */
export function playWavefoldVoice(ctx: AudioContext, out: AudioNode, o: WavefoldVoiceOpts): void {
  const t = ctx.currentTime + (o.delay ?? 0);
  const dur = Math.max(0.03, o.dur);
  const att = Math.min(o.attack ?? 0.007, dur * 0.35);

  const osc = ctx.createOscillator();
  const folder = ctx.createWaveShaper();
  folder.curve = createWavefoldCurve(Math.min(1.75, o.folds ?? 1.5), Math.min(1.45, o.drive ?? 1.3));
  const flt = ctx.createBiquadFilter();
  flt.type = 'lowpass';
  flt.Q.value = 1.0;
  const startCutoff = clamp(o.filterHz0 ?? 1750, 220, 2300);
  flt.frequency.setValueAtTime(startCutoff, t);
  if (o.filterHz1) flt.frequency.exponentialRampToValueAtTime(clamp(o.filterHz1, 140, 2300), t + dur);

  const env = ctx.createGain();
  env.gain.setValueAtTime(1e-4, t);
  env.gain.linearRampToValueAtTime(clamp(o.vol, 0, 0.32), t + att);
  env.gain.exponentialRampToValueAtTime(1e-4, t + dur);

  osc.type = o.wave === 'sine' ? 'sine' : 'triangle';
  osc.frequency.setValueAtTime(clamp(o.f0, 24, 1100), t);
  if (o.f1 && o.f1 !== o.f0) osc.frequency.exponentialRampToValueAtTime(clamp(o.f1, 24, 1100), t + dur);

  osc.connect(folder);
  folder.connect(flt);
  flt.connect(env);
  env.connect(o.pan && Math.abs(o.pan) > 0.02 ? makePanNode(ctx, out, o.pan) : out);
  osc.start(t);
  osc.stop(t + dur + 0.04);
}

// ── Signature Enemy Performances (idle / notice / search / lost / death) ──────────────────────────

/**
 * Plays a full, bold, character-driven studio performance for any robot kind!
 * Replaces timid single-oscillator chirps with unmistakable vocal/mechanical identity.
 */
export function playEnemyCallStudio(
  ctx: AudioContext,
  out: AudioNode,
  noise: AudioBuffer | null,
  kind: string,
  mode: EnemyCallMode,
  pan = 0,
  near = 0.85
): boolean {
  const k = clamp(near, 0.15, 1.0);
  const g = 0.55 + 0.85 * k;
  const dest = makePanNode(ctx, out, pan);

  if (mode === 'death') {
    playSubImpact(ctx, dest, { noise, subF0: 150, subF1: 28, dur: 0.42, vol: 0.18 * g, drive: 2.8, clickHz: 2600 });
    playCombTwang(ctx, dest, noise, { hz: kind === 'sentinel' || kind === 'dredge' ? 98 : 260, dur: 0.48, vol: 0.09 * g, feedback: 0.9 });
  }

  switch (kind) {
    case 'sentinel': {
      // Heavy Brass Cyclops Warder: menacing ring-mod double foghorn + gravelly growl
      if (mode === 'notice') {
        playRingModVoice(ctx, dest, { f0: 88, f1: 118, modHz0: 42, modHz1: 68, dur: 0.28, vol: 0.19 * g, fold: 2.0, filterHz: 950 });
        playFormantVoice(ctx, dest, { f0: 95, f1: 122, vowel0: 'growl', vowel1: 'o', dur: 0.34, vol: 0.18 * g, delay: 0.05 });
        playSubImpact(ctx, dest, { noise, subF0: 120, subF1: 38, dur: 0.24, vol: 0.14 * g, delay: 0.02 });
      } else if (mode === 'death') {
        playFormantVoice(ctx, dest, { f0: 120, f1: 36, vowel0: 'o', vowel1: 'u', dur: 0.65, vol: 0.22 * g, crushBits: 3.5 });
        playRingModVoice(ctx, dest, { f0: 110, f1: 32, modHz0: 54, modHz1: 12, dur: 0.72, vol: 0.14 * g, filterHz: 680 });
      } else if (mode === 'search') {
        playFormantVoice(ctx, dest, { f0: 98, f1: 82, vowel0: 'o', vowel1: 'e', dur: 0.28, vol: 0.14 * g });
        playRingModVoice(ctx, dest, { f0: 82, f1: 108, modHz0: 36, dur: 0.24, vol: 0.1 * g, delay: 0.24, filterHz: 820 });
      } else if (mode === 'lost') {
        playFormantVoice(ctx, dest, { f0: 105, f1: 62, vowel0: 'sigh', vowel1: 'u', dur: 0.48, vol: 0.12 * g });
      } else {
        playRingModVoice(ctx, dest, { f0: 72, f1: 94, modHz0: 34, dur: 0.24, vol: 0.15 * g, filterHz: 640 });
        playRingModVoice(ctx, dest, { f0: 72, f1: 88, modHz0: 34, dur: 0.22, vol: 0.12 * g, delay: 0.28, filterHz: 620 });
      }
      return true;
    }

    case 'drone': {
      // Cheeky Telemetry Scout: expressive R2/Wall-E bouncing formant chatter!
      if (mode === 'notice') {
        playChatterBurst(ctx, dest, { freqs: [660, 988, 840, 1240], stepSec: 0.055, durEach: 0.068, vol: 0.16 * g, spreadPan: 0.24 });
        playFormantVoice(ctx, dest, { f0: 440, f1: 780, vowel0: 'e', vowel1: 'o', dur: 0.18, vol: 0.18 * g, delay: 0.04 });
      } else if (mode === 'death') {
        playChatterBurst(ctx, dest, { freqs: [1120, 860, 620, 380, 190], stepSec: 0.07, durEach: 0.09, vol: 0.16 * g, crushBits: 5.5 });
      } else if (mode === 'search') {
        playChatterBurst(ctx, dest, { freqs: [780, 620, 920], stepSec: 0.09, durEach: 0.095, vol: 0.14 * g, spreadPan: 0.2 });
      } else if (mode === 'lost') {
        playFormantVoice(ctx, dest, { f0: 560, f1: 310, vowel0: 'o', vowel1: 'u', dur: 0.34, vol: 0.15 * g });
      } else {
        playChatterBurst(ctx, dest, { freqs: [640, 880, 740, 1020], stepSec: 0.075, durEach: 0.07, vol: 0.13 * g, spreadPan: 0.18 });
      }
      return true;
    }

    case 'turret': {
      // Precision Rail Sniper: tight servo ratchet + warm tactical radio double-click
      if (mode === 'notice') {
        playWavefoldVoice(ctx, dest, { f0: 240, f1: 520, folds: 1.5, dur: 0.16, vol: 0.16 * g, filterHz0: 1750 });
        playChatterBurst(ctx, dest, { freqs: [980, 740, 1180], stepSec: 0.045, durEach: 0.036, vol: 0.14 * g, crushBits: 5.5, delay: 0.12 });
      } else if (mode === 'death') {
        playChatterBurst(ctx, dest, { freqs: [1080, 640, 360, 180], stepSec: 0.06, durEach: 0.07, vol: 0.15 * g, crushBits: 5.0 });
      } else {
        playWavefoldVoice(ctx, dest, { f0: 280, f1: 440, folds: 1.4, dur: 0.15, vol: 0.12 * g, filterHz0: 1500 });
        playChatterBurst(ctx, dest, { freqs: [880, 880], stepSec: 0.068, durEach: 0.03, vol: 0.11 * g, crushBits: 5.5, delay: 0.16 });
      }
      return true;
    }

    case 'jumper': {
      // Hyperactive Spring Goblin: elastic comb twang + cheeky laughing formant boings
      if (mode === 'notice') {
        playCombTwang(ctx, dest, noise, { hz: 196, dur: 0.34, vol: 0.24 * g, feedback: 0.82 });
        playFormantVoice(ctx, dest, { f0: 260, f1: 540, vowel0: 'a', vowel1: 'e', dur: 0.16, vol: 0.22 * g });
        playFormantVoice(ctx, dest, { f0: 320, f1: 620, vowel0: 'e', vowel1: 'o', dur: 0.15, vol: 0.2 * g, delay: 0.14 });
      } else if (mode === 'death') {
        playCombTwang(ctx, dest, noise, { hz: 110, dur: 0.55, vol: 0.22 * g, feedback: 0.82 });
        playFormantVoice(ctx, dest, { f0: 460, f1: 120, vowel0: 'o', vowel1: 'u', dur: 0.48, vol: 0.22 * g });
      } else {
        playCombTwang(ctx, dest, noise, { hz: 165, dur: 0.28, vol: 0.2 * g, feedback: 0.82 });
        playFormantVoice(ctx, dest, { f0: 210, f1: 360, vowel0: 'o', vowel1: 'a', dur: 0.14, vol: 0.18 * g, delay: 0.04 });
      }
      return true;
    }

    case 'shield': {
      // Iron Cathedral Knight: booming bronze plate gong + noble metallic overtone
      if (mode === 'notice') {
        playCombTwang(ctx, dest, noise, { hz: 130.81, dur: 0.68, vol: 0.2 * g, feedback: 0.84, bright: 2.6 });
        playWavefoldVoice(ctx, dest, { f0: 98, f1: 123, folds: 1.5, dur: 0.36, vol: 0.13 * g, filterHz0: 950 });
      } else if (mode === 'death') {
        playCombTwang(ctx, dest, noise, { hz: 82.4, dur: 0.9, vol: 0.2 * g, feedback: 0.84, bright: 2.0 });
      } else {
        playCombTwang(ctx, dest, noise, { hz: 98, dur: 0.8, vol: 0.15 * g, feedback: 0.84, bright: 2.2 });
        playRingModVoice(ctx, dest, { f0: 196, modHz0: 98.5, dur: 0.55, vol: 0.09 * g, filterHz: 850 });
      }
      return true;
    }

    case 'blinker': {
      // Mischievous Glitch-Phase Trickster: agile warm phase stutter + stereo whoosh
      if (mode === 'notice') {
        playChatterBurst(ctx, dest, { freqs: [880, 440, 1175, 587, 1318], stepSec: 0.038, durEach: 0.046, vol: 0.12 * g, crushBits: 5.2, spreadPan: 0.35 });
        playDopplerSweep(ctx, dest, { noise, f0: 2100, f1: 380, pan0: -0.5, pan1: 0.5, dur: 0.24, vol: 0.11 * g });
      } else if (mode === 'death') {
        playChatterBurst(ctx, dest, { freqs: [1240, 360, 880, 220, 110], stepSec: 0.055, durEach: 0.075, vol: 0.14 * g, crushBits: 5.0 });
      } else {
        playChatterBurst(ctx, dest, { freqs: [920, 1240, 660, 1100], stepSec: 0.055, durEach: 0.045, vol: 0.1 * g, crushBits: 5.5, spreadPan: 0.3 });
      }
      return true;
    }

    case 'shooter': {
      // Tri-Rail Heavy Artillery (Unit R-08): cold locking turbine + low menacing lock ticks
      if (mode === 'notice') {
        playRingModVoice(ctx, dest, { f0: 220, f1: 587, modHz0: 95, modHz1: 185, dur: 0.32, vol: 0.18 * g, fold: 1.4, filterHz: 1550 });
        playChatterBurst(ctx, dest, { freqs: [1046, 784, 1240], stepSec: 0.044, durEach: 0.036, vol: 0.13 * g, delay: 0.24 });
      } else {
        playRingModVoice(ctx, dest, { f0: 293, f1: 620, modHz0: 110, dur: 0.26, vol: 0.14 * g, filterHz: 1450 });
      }
      return true;
    }

    case 'parasite': {
      // Insectoid Static Gremlin: nimble mid-register chitter & squeak (no ear drill!)
      const freqs = mode === 'notice' ? [880, 1240, 1020, 1380, 1140] : mode === 'death' ? [1180, 820, 520, 260] : [820, 1080, 940];
      playChatterBurst(ctx, dest, { freqs, stepSec: 0.04, durEach: 0.044, vol: 0.13 * g, crushBits: 5.5, spreadPan: 0.28 });
      playFormantVoice(ctx, dest, { f0: 520, f1: 780, vowel0: 'e', vowel1: 'o', dur: 0.13, vol: 0.12 * g, delay: 0.04, crushBits: 6.0 });
      return true;
    }

    case 'alarm': {
      // Paranoid Siren Warden: punchy warm brass klaxon (zero harsh aliasing!)
      if (mode === 'notice') {
        playWavefoldVoice(ctx, dest, { f0: 587, f1: 440, folds: 1.5, dur: 0.16, vol: 0.15 * g, filterHz0: 1650 });
        playWavefoldVoice(ctx, dest, { f0: 440, f1: 660, folds: 1.5, dur: 0.19, vol: 0.15 * g, delay: 0.15, filterHz0: 1650 });
        playRingModVoice(ctx, dest, { f0: 523, modHz0: 130, dur: 0.28, vol: 0.1 * g, delay: 0.02, filterHz: 1400 });
      } else {
        playWavefoldVoice(ctx, dest, { f0: 523, f1: 392, folds: 1.4, dur: 0.18, vol: 0.12 * g, filterHz0: 1450 });
        playWavefoldVoice(ctx, dest, { f0: 392, f1: 523, folds: 1.4, dur: 0.18, vol: 0.11 * g, delay: 0.19, filterHz0: 1450 });
      }
      return true;
    }

    case 'magnet': {
      // Grumpy Sub-Reactor Crane: 55Hz wavefolded transformer rumble + pulsing hum
      playWavefoldVoice(ctx, dest, { f0: 55, f1: mode === 'notice' ? 82 : 55, folds: 1.6, dur: 0.24, vol: 0.2 * g, filterHz0: 440 });
      playWavefoldVoice(ctx, dest, { f0: 55, f1: 48, folds: 1.6, dur: 0.24, vol: 0.17 * g, delay: 0.22, filterHz0: 400 });
      playRingModVoice(ctx, dest, { f0: 110, modHz0: 28, dur: 0.44, vol: 0.11 * g, filterHz: 540 });
      return true;
    }

    case 'manta': {
      // Abyssal Whale-Glider: haunting Doppler formant whale-song swooping across stereo!
      const p0 = pan - 0.35;
      const p1 = pan + 0.35;
      playFormantVoice(ctx, dest, { f0: mode === 'notice' ? 280 : 240, f1: mode === 'death' ? 95 : 440, vowel0: 'o', vowel1: 'a', dur: 0.48, vol: 0.28 * g, attack: 0.1 });
      playFormantVoice(ctx, dest, { f0: 440, f1: mode === 'death' ? 70 : 300, vowel0: 'a', vowel1: 'u', dur: 0.52, vol: 0.24 * g, delay: 0.38, attack: 0.08 });
      playDopplerSweep(ctx, out, { noise, f0: 480, f1: 1350, pan0: p0, pan1: p1, dur: 0.65, vol: 0.15 * g, q: 1.4 });
      return true;
    }

    case 'cutter': {
      // Cold Samurai Executioner: forged steel singing comb draw
      playCombTwang(ctx, dest, noise, { hz: 440, dur: 0.42, vol: 0.2 * g, feedback: 0.82, bright: 1.4 });
      playDopplerSweep(ctx, dest, { noise, f0: 1450, f1: 520, pan0: -0.3, pan1: 0.3, dur: 0.24, vol: 0.14 * g, q: 1.5 });
      return true;
    }

    case 'lens': {
      // Celestial Prism Oracle: warm crystal chime triad (silky, zero screech)
      [523.25, 659.25, 783.99].forEach((hz, i) => {
        playRingModVoice(ctx, dest, { f0: hz, modHz0: hz * 0.5, dur: 0.48, vol: 0.11 * g, delay: i * 0.045, attack: 0.05, filterHz: 1850 });
      });
      return true;
    }

    case 'coil': {
      // Manic Tesla Fiend: energetic mid-register electrical arcs (smoothly filtered)
      playChatterBurst(ctx, dest, { freqs: [220, 620, 260, 740, 210, 880], stepSec: 0.044, durEach: 0.05, vol: 0.14 * g, crushBits: 5.2, spreadPan: 0.32 });
      playWavefoldVoice(ctx, dest, { f0: 165, f1: 680, folds: 1.7, dur: 0.22, vol: 0.11 * g, delay: 0.04, filterHz0: 1650 });
      return true;
    }

    case 'tether': {
      // Puppeteer Wire Spider: taut metallic cable twang + ominous snap
      playCombTwang(ctx, dest, noise, { hz: 246.94, dur: 0.55, vol: 0.22 * g, feedback: 0.83, bright: 2.6 });
      playCombTwang(ctx, dest, noise, { hz: 329.63, dur: 0.42, vol: 0.17 * g, feedback: 0.82, delay: 0.12 });
      return true;
    }

    case 'lattice': {
      // Origami Prism Construct: crystalline chime arpeggio
      playChatterBurst(ctx, dest, { freqs: [523.25, 659.25, 783.99, 1046.5, 659.25], stepSec: 0.055, durEach: 0.085, vol: 0.14 * g, crushBits: 5.5, spreadPan: 0.26 });
      playCombTwang(ctx, dest, noise, { hz: 523.25, dur: 0.36, vol: 0.15 * g, feedback: 0.82 });
      return true;
    }

    case 'horizon': {
      // Singularity Choir Titan: colossal throat-singing sub swell + ring-mod gravity warp
      playFormantVoice(ctx, dest, { f0: mode === 'death' ? 146 : 73.42, f1: mode === 'death' ? 42 : 110, vowel0: 'o', vowel1: 'u', dur: 0.92, vol: 0.26 * g, attack: 0.26 });
      playRingModVoice(ctx, dest, { f0: 146.83, modHz0: 73.42, dur: 0.88, vol: 0.16 * g, attack: 0.28, filterHz: 920 });
      return true;
    }

    case 'pendulum': {
      // Haunted Cathedral Clock (Unit V-18): heavy antique brass TICK — TOCK + bronze bell ghost
      playCombTwang(ctx, dest, noise, { hz: 660, dur: 0.14, vol: 0.16 * g, feedback: 0.8, bright: 2.5 });
      playCombTwang(ctx, dest, noise, { hz: 523.25, dur: 0.16, vol: 0.16 * g, feedback: 0.8, delay: 0.32, bright: 2.2 });
      if (mode === 'notice') {
        playSubImpact(ctx, dest, { noise, subF0: 132, subF1: 30, dur: 0.42, vol: 0.17 * g, delay: 0.04 });
      }
      return true;
    }

    case 'glaive': {
      // Cocky Acrobat Assassin (Unit R-29): stereo Doppler spinning blade whoosh!
      playDopplerSweep(ctx, out, { noise, f0: 620, f1: 2100, pan0: pan - 0.45, pan1: pan + 0.45, dur: 0.16, vol: 0.22 * g, toneHz: 392 });
      playDopplerSweep(ctx, out, { noise, f0: 2100, f1: 620, pan0: pan + 0.45, pan1: pan - 0.45, dur: 0.16, vol: 0.18 * g, delay: 0.15, toneHz: 330 });
      playCombTwang(ctx, dest, noise, { hz: 523.25, dur: 0.24, vol: 0.18 * g, feedback: 0.82 });
      return true;
    }

    case 'dredge': {
      // Abyssal Sonar Leviathan (Unit D-30): echoing submarine PING + deep crushing hull groan!
      playCombTwang(ctx, dest, noise, { hz: 587.33, dur: 0.68, vol: 0.24 * g, feedback: 0.83, bright: 1.9 });
      playRingModVoice(ctx, dest, { f0: 587.33, modHz0: 24, dur: 0.56, vol: 0.12 * g, filterHz: 1450 });
      playFormantVoice(ctx, dest, { f0: 68, f1: 96, vowel0: 'u', vowel1: 'growl', dur: 0.42, vol: 0.28 * g, delay: 0.06 });
      return true;
    }

    case 'boss': {
      // Orbital Sovereign Titan: roaring low-end iron monster voice!
      playSubImpact(ctx, dest, { noise, subF0: 155, subF1: 28, dur: 0.55, vol: 0.24 * g, drive: 2.1 });
      playWavefoldVoice(ctx, dest, { f0: 82, f1: 110, folds: 1.75, drive: 1.45, dur: 0.65, vol: 0.17 * g, filterHz0: 1100 });
      playFormantVoice(ctx, dest, { f0: 78, f1: 116, vowel0: 'growl', vowel1: 'a', dur: 0.6, vol: 0.18 * g, delay: 0.04 });
      return true;
    }

    default:
      return false;
  }
}
