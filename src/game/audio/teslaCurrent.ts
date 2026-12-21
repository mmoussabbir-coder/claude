// The sound of Nova as electricity, riding a Conducteur Tesla wire: a held voice from the moment she
// joins the wire to the moment she leaves it.
//
// Kept soft so a long ride never grates. Three layers:
// - flow: a breath of band-passed noise whose colour drifts slowly, the rush of the ride;
// - hum: a quiet fifth (two sines, slightly detuned) gliding up a little as she gathers speed, with
//   a slow, smooth pulse;
// - sparks: sparse, short crystal pings on a pentatonic set, at random moments.
// Leaving fades it out in a few hundredths of a second; the exit zap is a separate one-shot.

export interface TeslaCurrentVoice {
  /** Fades the voice out (fast: a death or a reload, cut almost at once) and frees its nodes. */
  stop(fast?: boolean): void;
}

/** Spark pitches (Hz): D Lydian crystal tones, bright & electric yet musical. */
const SPARKS = [1480, 1661.2, 1760, 1975.5, 2217.5, 2637, 2960, 3520];

export function startTeslaCurrent(ctx: AudioContext, out: AudioNode, noise: AudioBuffer | null): TeslaCurrentVoice {
  const t = ctx.currentTime;
  const sources: AudioScheduledSourceNode[] = [];

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, t);
  master.gain.exponentialRampToValueAtTime(0.18, t + 0.06);
  master.connect(out);

  // Flow: soft band of noise, its centre drifting with a slow LFO.
  if (noise) {
    const n = ctx.createBufferSource();
    n.buffer = noise;
    n.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = 1.25;
    band.frequency.setValueAtTime(920, t);
    band.frequency.exponentialRampToValueAtTime(1750, t + 0.45);
    const drift = ctx.createOscillator();
    drift.frequency.value = 1.1;
    const driftDepth = ctx.createGain();
    driftDepth.gain.value = 340;
    drift.connect(driftDepth);
    driftDepth.connect(band.frequency);
    const g = ctx.createGain();
    g.gain.value = 0.28;
    n.connect(band);
    band.connect(g);
    g.connect(master);
    sources.push(n, drift);
  }

  // Singing coil hum: resonant fifth with warm FM edge gliding upward as speed builds.
  const trem = ctx.createGain();
  trem.gain.value = 0.72;
  const tremLfo = ctx.createOscillator();
  tremLfo.type = 'sine';
  tremLfo.frequency.value = 7.4;
  const tremDepth = ctx.createGain();
  tremDepth.gain.value = 0.24;
  tremLfo.connect(tremDepth);
  tremDepth.connect(trem.gain);
  trem.connect(master);
  sources.push(tremLfo);
  const hum: Array<[number, OscillatorType, number, number]> = [
    [110, 'sine', -3, 0.2],
    [220, 'triangle', -5, 0.26],
    [330, 'sine', 6, 0.22],
    [660, 'sine', -2, 0.07],
  ];
  for (const [hz, type, cents, vol] of hum) {
    const o = ctx.createOscillator();
    o.type = type;
    o.detune.value = cents;
    o.frequency.setValueAtTime(hz, t);
    o.frequency.exponentialRampToValueAtTime(hz * 1.16, t + 0.65);
    const g = ctx.createGain();
    g.gain.value = vol;
    o.connect(g);
    g.connect(trem);
    sources.push(o);
  }

  // Stereo sparks: crystalline glass pings & occasional faint arc ticks around the player's ears.
  const LOOKAHEAD = 0.25;
  let nextSpark = t + 0.07 + Math.random() * 0.09;
  const schedule = () => {
    const now = ctx.currentTime;
    if (nextSpark < now) nextSpark = now + 0.02;
    while (nextSpark < now + LOOKAHEAD) {
      const at = nextSpark;
      const o = ctx.createOscillator();
      const mod = ctx.createOscillator();
      const modG = ctx.createGain();
      const hz = SPARKS[Math.floor(Math.random() * SPARKS.length)];
      o.type = 'sine';
      o.frequency.value = hz;
      mod.type = 'sine';
      mod.frequency.value = hz * 2.75;
      modG.gain.setValueAtTime(hz * 0.45, at);
      modG.gain.exponentialRampToValueAtTime(1, at + 0.045);
      mod.connect(modG);
      modG.connect(o.frequency);
      const g = ctx.createGain();
      const peak = 0.09 + Math.random() * 0.09;
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(peak, at + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.11);
      const pan = ctx.createStereoPanner();
      pan.pan.value = (Math.random() * 2 - 1) * 0.72;
      o.connect(g);
      g.connect(pan);
      pan.connect(master);
      o.start(at);
      mod.start(at);
      o.stop(at + 0.12);
      mod.stop(at + 0.12);
      nextSpark += 0.09 + Math.random() * 0.15;
    }
  };
  schedule();
  const sparkTimer = window.setInterval(schedule, 100);

  for (const s of sources) s.start(t);

  let stopped = false;
  return {
    stop(fast = false) {
      if (stopped) return;
      stopped = true;
      window.clearInterval(sparkTimer);
      const now = ctx.currentTime;
      const tail = fast ? 0.02 : 0.08;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
      master.gain.exponentialRampToValueAtTime(0.0001, now + tail);
      for (const s of sources) {
        try {
          s.stop(now + tail + 0.02);
        } catch {
          // Already stopped.
        }
      }
      window.setTimeout(() => master.disconnect(), (tail + 0.15) * 1000);
    },
  };
}
