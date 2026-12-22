// The sound of one drawn look: its music, its effects, its held sounds, each in its own room.

import { createSpaceImpulse } from '../soundPalette';
import type { SoundBank } from './bank';
import { EFFECTS, type Effect, type EffectName, type Hit } from './effects';
import type { DrawnStyle } from './looks';
import { LOOPS, MATTER, type LoopName } from './matter';
import { AFFICHE_MUSIC } from './afficheMusic';
import { ENCRE_MUSIC } from './encreMusic';
import { THEATRE_MUSIC } from './theatreMusic';
import { MusicPlayer } from './player';
import { degreeToSemis } from './score';
import type { LookMusic, LookScene } from './vary';

export const LOOK_MUSIC: Readonly<Record<DrawnStyle, LookMusic>> = { theatre: THEATRE_MUSIC, affiche: AFFICHE_MUSIC, encre: ENCRE_MUSIC };

/** The room: seconds, decay, damping, low-pass (Hz), level. */
const ROOMS: Readonly<Record<DrawnStyle, readonly [number, number, number, number, number]>> = {
  // A small house with wooden seats.
  theatre: [1.5, 3, 0.3, 4200, 0.8],
  // A workshop full of paper: nearly dry.
  affiche: [0.7, 3.4, 0.22, 5200, 0.6],
  // A room at night, the window open.
  encre: [2.1, 3.2, 0.42, 3200, 0.8],
};

export interface EffectOptions {
  gain?: number;
  pan?: number;
  /** Speed and pitch of the whole effect. */
  pitch?: number;
  /** Degree of the piece being played, for the sounds that follow a combo ("3'"). */
  degree?: string;
  /** Goes to the voices' volume. */
  voice?: boolean;
  /** Seconds from now. */
  delay?: number;
}

interface Held { src: AudioBufferSourceNode; gain: GainNode; pan: StereoPannerNode }

const midiHz = (m: number) => 440 * 2 ** ((m - 69) / 12);

export class LookSound {
  readonly music: MusicPlayer;
  private readonly sfx: GainNode;
  private readonly voices: GainNode;
  private readonly musicOut: GainNode;
  private readonly wetSfx: GainNode;
  private readonly held = new Map<LoopName, Held>();
  private takes = 0;

  constructor(private readonly ctx: BaseAudioContext, private readonly bank: SoundBank, readonly style: DrawnStyle, out: { music: AudioNode; sfx: AudioNode; voice: AudioNode }, prepare = true) {
    const [sec, decay, damp, lp, level] = ROOMS[style];
    const impulse = createSpaceImpulse(ctx as AudioContext, sec, decay, 811, damp);
    const room = (to: AudioNode): GainNode => {
      const send = ctx.createGain();
      const conv = ctx.createConvolver();
      conv.buffer = impulse;
      const dark = ctx.createBiquadFilter();
      dark.type = 'lowpass';
      dark.frequency.value = lp;
      const back = ctx.createGain();
      back.gain.value = level;
      send.connect(conv);
      conv.connect(dark);
      dark.connect(back);
      back.connect(to);
      return send;
    };
    this.musicOut = ctx.createGain();
    this.musicOut.connect(out.music);
    this.music = new MusicPlayer(ctx, bank, style, this.musicOut, room(this.musicOut));
    this.sfx = ctx.createGain();
    this.sfx.connect(out.sfx);
    this.wetSfx = room(this.sfx);
    this.wetSfx.gain.value = 0.16;
    this.voices = ctx.createGain();
    this.voices.connect(out.voice);
    if (prepare) this.prepare();
  }

  /** The effects are computed as soon as the look is put on: none must wait for its sound. */
  private prepare(): void {
    const seen = new Set<string>();
    for (const e of Object.values(EFFECTS[this.style])) for (const h of e) seen.add(h.s);
    for (const s of seen) for (let k = 0; k < MATTER[s].takes; k++) this.bank.want(1, `matter:${s}`, 0, 0, k);
    for (const l of Object.keys(LOOPS[this.style])) this.bank.want(2, `loop:${this.style}.${l}`);
  }

  pieceOf(scene: LookScene) {
    return LOOK_MUSIC[this.style][scene];
  }

  /** The note of a degree in the piece being played, its tonic being the one nearest to `on`. */
  private note(degree: string, on: number): number {
    const piece = this.music.piece;
    const tonic = piece?.tonic ?? 60;
    const low = tonic + 12 * Math.round((on - tonic) / 12);
    return midiHz(low + degreeToSemis(degree, piece?.mode ?? 'major'));
  }

  /** The tonic of the piece, near `on`: what the world hums with. */
  root(on: number): number {
    return this.note('1', on);
  }

  effect(name: EffectName, o: EffectOptions = {}): void {
    this.play(EFFECTS[this.style][name], o);
  }

  play(hits: Effect, o: EffectOptions = {}): void {
    let out: AudioNode = o.voice ? this.voices : this.sfx;
    const { ctx } = this;
    if (o.pan) {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, o.pan));
      p.connect(out);
      if (!o.voice) p.connect(this.wetSfx);
      out = p;
    } else if (!o.voice) {
      const both = ctx.createGain();
      both.connect(out);
      both.connect(this.wetSfx);
      out = both;
    } else {
      const g = ctx.createGain();
      g.connect(out);
      out = g;
    }
    const now = ctx.currentTime + (o.delay ?? 0);
    let end = now;
    let last: AudioBufferSourceNode | null = null;
    for (const h of hits) {
      const [src, until] = this.hit(h, now, out, o);
      if (until > end) {
        end = until;
        last = src;
      }
    }
    if (last) last.onended = () => out.disconnect();
  }

  private hit(h: Hit, now: number, out: AudioNode, o: EffectOptions): [AudioBufferSourceNode, number] {
    const { ctx } = this;
    const m = MATTER[h.s];
    const src = ctx.createBufferSource();
    src.buffer = this.bank.get(`matter:${h.s}`, 0, 0, this.takes++ % m.takes);
    const hz = h.hz ?? (h.d ? this.note(h.d, h.on ?? 67) : o.degree && m.base ? this.note(o.degree, h.on ?? 79) : 0);
    // What has no pitch is never twice the same.
    const rate = (hz && m.base ? hz / m.base : (h.r ?? 1) * (0.965 + Math.random() * 0.07)) * (o.pitch ?? 1);
    const at = now + (h.at ?? 0);
    const natural = src.buffer.duration / rate;
    const dur = h.dur ?? natural;
    src.playbackRate.setValueAtTime(rate, at);
    if (h.to) src.playbackRate.exponentialRampToValueAtTime(rate * h.to, at + Math.min(dur, natural));
    const env = ctx.createGain();
    const peak = h.v * (o.gain ?? 1);
    if (h.a) {
      env.gain.setValueAtTime(0, at);
      env.gain.linearRampToValueAtTime(peak, at + h.a);
    } else env.gain.setValueAtTime(peak, at);
    let end = at + (h.to ? natural * Math.max(1, 2 / (1 + h.to)) : natural);
    if (h.dur) {
      const tail = Math.max(0.03, h.dur * 0.35);
      env.gain.setValueAtTime(peak, at + Math.max(h.a ?? 0, h.dur - tail));
      env.gain.linearRampToValueAtTime(0, at + h.dur + 0.01);
      end = Math.min(end, at + h.dur + 0.02);
    }
    let tail: AudioNode = env;
    if (h.lp) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = h.lp;
      env.connect(f);
      tail = f;
    }
    if (h.pan) {
      const p = ctx.createStereoPanner();
      p.pan.value = h.pan;
      tail.connect(p);
      tail = p;
    }
    tail.connect(out);
    src.connect(env);
    src.start(at);
    src.stop(end);
    return [src, end];
  }

  /** A held sound, at the level the game gives it; at 0 it fades and is freed. */
  loop(name: LoopName, level: number, o: { pan?: number; rate?: number; from?: number; tau?: number; glide?: number } = {}): void {
    const t = this.ctx.currentTime;
    const tau = o.tau ?? 0.1;
    let v = this.held.get(name);
    if (level <= 0) {
      if (!v) return;
      this.held.delete(name);
      const { src, gain, pan } = v;
      gain.gain.setTargetAtTime(0, t, tau);
      src.stop(t + tau * 7);
      src.onended = () => pan.disconnect();
      return;
    }
    if (!v) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.bank.get(`loop:${this.style}.${name}`);
      src.loop = true;
      src.playbackRate.value = o.from ?? o.rate ?? 1;
      const gain = this.ctx.createGain();
      gain.gain.value = 0;
      const pan = this.ctx.createStereoPanner();
      pan.pan.value = o.pan ?? 0;
      src.connect(gain);
      gain.connect(pan);
      pan.connect(this.sfx);
      src.start(t, Math.random() * src.buffer.duration * 0.9);
      this.held.set(name, (v = { src, gain, pan }));
    }
    v.gain.gain.setTargetAtTime(level, t, tau);
    if (o.pan !== undefined) v.pan.pan.setTargetAtTime(o.pan, t, 0.1);
    if (o.rate) v.src.playbackRate.setTargetAtTime(o.rate, t, o.glide ?? 0.3);
  }

  holds(name: LoopName): boolean {
    return this.held.has(name);
  }

  silenceLoops(): void {
    for (const name of [...this.held.keys()]) this.loop(name, 0);
  }

  /** Cuts everything in `sec` seconds; the caller drops this object afterwards. */
  hush(sec: number): void {
    const t = this.ctx.currentTime;
    this.silenceLoops();
    for (const g of [this.sfx.gain, this.voices.gain]) {
      g.setValueAtTime(g.value, t);
      g.linearRampToValueAtTime(0, t + sec);
    }
  }

  free(): void {
    this.silenceLoops();
    for (const n of [this.musicOut, this.sfx, this.voices]) n.disconnect();
  }
}
