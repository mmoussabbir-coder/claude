// The sound of Nova as electricity, riding a Conducteur Tesla wire: a held voice from the moment she
// joins the wire to the moment she leaves it.
//
// Three layers:
// - a buzz: two detuned sawtooths a fifth apart, band-passed, chopped by a fast flutter (the hum of
//   current in a line);
// - a thin high whine with a quick vibrato;
// - crackle: short high-passed noise ticks at random moments, scheduled a little ahead.
// Leaving fades it out in a few hundredths of a second; the exit zap is a separate one-shot.

export interface TeslaCurrentVoice {
  /** Fades the voice out (fast: a death or a reload, cut almost at once) and frees its nodes. */
  stop(fast?: boolean): void;
}

export function startTeslaCurrent(ctx: AudioContext, out: AudioNode, noise: AudioBuffer | null): TeslaCurrentVoice {
  const t = ctx.currentTime;
  const sources: AudioScheduledSourceNode[] = [];

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, t);
  master.gain.exponentialRampToValueAtTime(0.1, t + 0.04);
  master.connect(out);

  // Buzz, chopped by a flutter so it sounds like current rather than a synth note.
  const flutter = ctx.createGain();
  flutter.gain.value = 0.62;
  const flutterLfo = ctx.createOscillator();
  flutterLfo.type = 'square';
  flutterLfo.frequency.value = 31;
  const flutterDepth = ctx.createGain();
  flutterDepth.gain.value = 0.3;
  flutterLfo.connect(flutterDepth);
  flutterDepth.connect(flutter.gain);
  sources.push(flutterLfo);

  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 1500;
  band.Q.value = 2.4;
  band.connect(flutter);
  flutter.connect(master);
  const buzz: Array<[number, number, number]> = [
    [110, -9, 0.42],
    [110, 11, 0.34],
    [164.8, 0, 0.26],
  ];
  for (const [hz, cents, vol] of buzz) {
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = hz;
    o.detune.value = cents;
    const g = ctx.createGain();
    g.gain.value = vol;
    o.connect(g);
    g.connect(band);
    sources.push(o);
  }

  // Whine, with a quick vibrato.
  const whine = ctx.createOscillator();
  whine.type = 'sine';
  whine.frequency.value = 2350;
  const vib = ctx.createOscillator();
  vib.frequency.value = 9;
  const vibDepth = ctx.createGain();
  vibDepth.gain.value = 38;
  vib.connect(vibDepth);
  vibDepth.connect(whine.frequency);
  const whineGain = ctx.createGain();
  whineGain.gain.value = 0.07;
  whine.connect(whineGain);
  whineGain.connect(master);
  sources.push(whine, vib);

  // Crackle: a noise loop behind a gate opened by short random ticks.
  let crackleTimer: number | null = null;
  if (noise) {
    const n = ctx.createBufferSource();
    n.buffer = noise;
    n.loop = true;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 3200;
    const gate = ctx.createGain();
    gate.gain.value = 0;
    n.connect(hp);
    hp.connect(gate);
    gate.connect(master);
    sources.push(n);
    const WINDOW = 0.07;
    let ahead = t;
    const schedule = () => {
      const now = ctx.currentTime;
      if (ahead < now) ahead = now;
      const until = now + WINDOW * 2;
      while (ahead < until) {
        const at = ahead + Math.random() * WINDOW;
        const peak = 0.25 + Math.random() * 0.45;
        const len = 0.006 + Math.random() * 0.018;
        gate.gain.setValueAtTime(0, at);
        gate.gain.linearRampToValueAtTime(peak, at + 0.002);
        gate.gain.exponentialRampToValueAtTime(0.0001, at + len);
        gate.gain.setValueAtTime(0, at + len + 0.001);
        ahead += WINDOW / (1 + Math.floor(Math.random() * 3));
      }
    };
    schedule();
    crackleTimer = window.setInterval(schedule, WINDOW * 1000);
  }

  for (const s of sources) s.start(t);

  let stopped = false;
  return {
    stop(fast = false) {
      if (stopped) return;
      stopped = true;
      if (crackleTimer !== null) window.clearInterval(crackleTimer);
      const now = ctx.currentTime;
      const tail = fast ? 0.02 : 0.06;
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
