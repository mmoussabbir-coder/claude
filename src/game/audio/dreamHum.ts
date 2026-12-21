// The sound of flying through a dream block: a held voice that speeds up the longer Nova stays in.
//
// Three layers, all rising together from the moment she enters:
// - a chord of two detuned triangles a fifth apart, gliding up an octave;
// - a pulse on that chord whose rate climbs from 6 to 28 beats a second (the "acceleration");
// - a breath of band-passed noise whose colour brightens.
// Leaving fades it out in a few hundredths of a second; the exit chime is a separate one-shot.

export interface DreamHumVoice {
  /** Fades the voice out (fast: a death, cut almost at once) and frees its nodes. */
  stop(fast?: boolean): void;
}

/** Seconds for the pulse and the pitch to reach full speed. */
const RAMP = 1.5;

export function startDreamHum(ctx: AudioContext, out: AudioNode, noise: AudioBuffer | null): DreamHumVoice {
  const t = ctx.currentTime;
  const sources: AudioScheduledSourceNode[] = [];

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, t);
  master.gain.exponentialRampToValueAtTime(0.11, t + 0.05);
  // Grows a little as it speeds up, so the climb is felt.
  master.gain.linearRampToValueAtTime(0.15, t + RAMP);
  master.connect(out);

  // Pulse: the chord goes through a gain swung by an LFO that accelerates.
  const pulse = ctx.createGain();
  pulse.gain.value = 0.55;
  const lfo = ctx.createOscillator();
  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(6, t);
  lfo.frequency.exponentialRampToValueAtTime(28, t + RAMP);
  const depth = ctx.createGain();
  depth.gain.setValueAtTime(0.32, t);
  depth.gain.linearRampToValueAtTime(0.45, t + RAMP);
  lfo.connect(depth);
  depth.connect(pulse.gain);
  sources.push(lfo);

  // Soft band so the chord stays round, opening as it climbs.
  const band = ctx.createBiquadFilter();
  band.type = 'lowpass';
  band.Q.value = 3;
  band.frequency.setValueAtTime(900, t);
  band.frequency.exponentialRampToValueAtTime(3600, t + RAMP);
  band.connect(pulse);
  pulse.connect(master);

  // Lush Lydian harmonic choir with gentle stereo spread gliding up an octave.
  const voices: Array<[number, OscillatorType, number, number, number]> = [
    [196, 'triangle', 0.44, -9, -0.45],
    [196, 'triangle', 0.42, 9, 0.45],
    [293.66, 'sine', 0.34, -4, -0.22],
    [369.99, 'sine', 0.16, 6, 0.32], // Lydian #4 celestial sparkle!
    [784, 'sine', 0.13, 5, 0.0],
  ];
  for (const [hz, type, vol, cents, panVal] of voices) {
    const o = ctx.createOscillator();
    o.type = type;
    o.detune.value = cents;
    o.frequency.setValueAtTime(hz, t);
    o.frequency.exponentialRampToValueAtTime(hz * 2, t + RAMP);
    const g = ctx.createGain();
    g.gain.value = vol;
    const panner = ctx.createStereoPanner();
    panner.pan.value = panVal;
    o.connect(g);
    g.connect(panner);
    panner.connect(band);
    sources.push(o);
  }

  // Breath of noise, brightening.
  if (noise) {
    const n = ctx.createBufferSource();
    n.buffer = noise;
    n.loop = true;
    const nf = ctx.createBiquadFilter();
    nf.type = 'bandpass';
    nf.Q.value = 1.2;
    nf.frequency.setValueAtTime(1100, t);
    nf.frequency.exponentialRampToValueAtTime(4200, t + RAMP);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.exponentialRampToValueAtTime(0.18, t + 0.12);
    n.connect(nf);
    nf.connect(ng);
    ng.connect(master);
    sources.push(n);
  }

  for (const s of sources) s.start(t);

  let stopped = false;
  return {
    stop(fast = false) {
      if (stopped) return;
      stopped = true;
      const now = ctx.currentTime;
      const tail = fast ? 0.025 : 0.07;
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
      window.setTimeout(() => master.disconnect(), (tail + 0.1) * 1000);
    },
  };
}
