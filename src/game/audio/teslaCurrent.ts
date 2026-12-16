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

/** Spark pitches (Hz): a major pentatonic, so random picks always sound in tune together. */
const SPARKS = [1760, 1975.5, 2217.5, 2637, 2960, 3520];

export function startTeslaCurrent(ctx: AudioContext, out: AudioNode, noise: AudioBuffer | null): TeslaCurrentVoice {
  const t = ctx.currentTime;
  const sources: AudioScheduledSourceNode[] = [];

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, t);
  master.gain.exponentialRampToValueAtTime(0.17, t + 0.06);
  master.connect(out);

  // Flow: soft band of noise, its centre drifting with a slow LFO.
  if (noise) {
    const n = ctx.createBufferSource();
    n.buffer = noise;
    n.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = 0.9;
    band.frequency.setValueAtTime(900, t);
    band.frequency.exponentialRampToValueAtTime(1500, t + 0.5);
    const drift = ctx.createOscillator();
    drift.frequency.value = 0.7;
    const driftDepth = ctx.createGain();
    driftDepth.gain.value = 260;
    drift.connect(driftDepth);
    driftDepth.connect(band.frequency);
    const g = ctx.createGain();
    g.gain.value = 0.32;
    n.connect(band);
    band.connect(g);
    g.connect(master);
    sources.push(n, drift);
  }

  // Hum: a fifth of sines through a gentle tremolo, gliding up as she gathers speed.
  const trem = ctx.createGain();
  trem.gain.value = 0.75;
  const tremLfo = ctx.createOscillator();
  tremLfo.type = 'sine';
  tremLfo.frequency.value = 6.5;
  const tremDepth = ctx.createGain();
  tremDepth.gain.value = 0.22;
  tremLfo.connect(tremDepth);
  tremDepth.connect(trem.gain);
  trem.connect(master);
  sources.push(tremLfo);
  const hum: Array<[number, number, number]> = [
    [220, -4, 0.3],
    [330, 5, 0.2],
    [660, 0, 0.05],
  ];
  for (const [hz, cents, vol] of hum) {
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.detune.value = cents;
    o.frequency.setValueAtTime(hz, t);
    o.frequency.exponentialRampToValueAtTime(hz * 1.12, t + 0.6);
    const g = ctx.createGain();
    g.gain.value = vol;
    o.connect(g);
    g.connect(trem);
    sources.push(o);
  }

  // Sparks: a few soft pings, scheduled a little ahead.
  const LOOKAHEAD = 0.25;
  let nextSpark = t + 0.08 + Math.random() * 0.1;
  const schedule = () => {
    const now = ctx.currentTime;
    if (nextSpark < now) nextSpark = now + 0.02;
    while (nextSpark < now + LOOKAHEAD) {
      const at = nextSpark;
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = SPARKS[Math.floor(Math.random() * SPARKS.length)];
      const g = ctx.createGain();
      const peak = 0.12 + Math.random() * 0.1;
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(peak, at + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.09);
      o.connect(g);
      g.connect(master);
      o.start(at);
      o.stop(at + 0.1);
      nextSpark += 0.11 + Math.random() * 0.16;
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
