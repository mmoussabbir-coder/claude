// Plays the scores of a drawn look: a little ahead of the clock, note by note, so that the music can answer the
// game at once (movement, slow time, pause, another chapter) and never depends on a timer being on time.

import type { SoundBank } from './bank';
import { PLAYERS, SEATS, type Player } from './band';
import { PIECE_LEVEL } from './levels';
import type { DrawnStyle } from './looks';
import type { SoundId } from './recipes';
import { compile, type NoteEvent, type Piece, type Score } from './score';

/** How far ahead notes are given to the audio clock (s); longer when the tab is hidden and timers are slowed down. */
const AHEAD = 0.18;
const AHEAD_HIDDEN = 1.6;
/** How far ahead the sounds of the score are asked for (s of music). */
const PREPARE = 9;
/** The music begins when the sounds of its first seconds are there. */
const OPENING = 4;
/** Lengths computed for held notes: the next one up is cut by the envelope. */
const LENGTHS = [0.4, 0.9, 1.8, 3.2, 5, 7.5, 11];

const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
const scores = new Map<string, Score>();
const scoreOf = (piece: Piece, second: boolean): Score => {
  const form = second && piece.form2 ? piece.form2 : piece.form;
  const key = `${piece.title}|${form.join()}`;
  let s = scores.get(key);
  if (!s) scores.set(key, (s = compile(piece, form)));
  return s;
};

interface Sound { id: SoundId; player: Player; f: number; sec: number; take: number; rate: number }

/** Which computed sound serves a note, and at what speed. */
function soundFor(e: Pick<NoteEvent, 'i' | 'midi' | 'dur'>, count: number): Sound {
  const player = PLAYERS[e.i];
  if (e.midi === null) return { id: `player:${e.i}`, player, f: 0, sec: 0, take: count % (player.takes ?? 1), rate: 1 };
  const step = player.step ?? 2;
  const at = Math.round(e.midi / step) * step;
  const sec = player.kind === 'held' ? LENGTHS.find((l) => l >= e.dur + (player.release ?? 0.1)) ?? LENGTHS[LENGTHS.length - 1] : 0;
  return { id: `player:${e.i}`, player, f: hz(at), sec, take: 0, rate: 2 ** ((e.midi - at) / 12) };
}

class Performance {
  readonly out: GainNode;
  private readonly wet: GainNode;
  private readonly seats = new Map<string, AudioNode>();
  private second = false;
  private score: Score;
  private next = 0;
  /** Audio time of the start of the score, at the present speed. */
  private zero = 0;
  private begun = false;
  private speed = 1;
  private takes = 0;
  private asked = 0;
  private readonly first: string[] = [];
  /** Audio time before which the first note must not sound. */
  notBefore = 0;

  /** Levels every piece with the others (levels.ts). */
  private readonly level: number;

  constructor(private readonly ctx: BaseAudioContext, private readonly bank: SoundBank, private readonly look: DrawnStyle, readonly piece: Piece, dry: AudioNode, room: AudioNode) {
    this.score = scoreOf(piece, false);
    this.level = 10 ** ((PIECE_LEVEL[look][piece.title] ?? 0) / 20);
    this.out = ctx.createGain();
    this.wet = ctx.createGain();
    this.out.connect(dry);
    this.wet.connect(room);
    this.prepare(0, OPENING, 0);
  }

  /** Asks for the sounds of the score up to `until` (s of music), in the order it needs them. */
  private prepare(from: number, until: number, rank: 0 | 2): void {
    const { events } = this.score;
    this.asked = Math.max(this.asked, from);
    for (; this.asked < events.length && events[this.asked].t < until; this.asked++) {
      const e = events[this.asked];
      const takes = e.midi === null ? PLAYERS[e.i].takes ?? 1 : 1;
      for (let k = 0; k < takes; k++) {
        const s = soundFor(e, k);
        const key = this.bank.want(rank, s.id, s.f, s.sec, s.take);
        if (rank === 0) this.first.push(key);
      }
    }
  }

  private seat(name: string): AudioNode {
    let node = this.seats.get(name);
    if (!node) {
      const s = SEATS[this.look][name] ?? { gain: 0.3, pan: 0, wet: 0.2 };
      const gain = this.ctx.createGain();
      gain.gain.value = s.gain;
      const pan = this.ctx.createStereoPanner();
      pan.pan.value = s.pan;
      const send = this.ctx.createGain();
      send.gain.value = s.wet;
      gain.connect(pan);
      pan.connect(this.out);
      pan.connect(send);
      send.connect(this.wet);
      this.seats.set(name, (node = gain));
    }
    return node;
  }

  /** Fades to `level` in `sec` seconds. */
  fade(level: number, sec: number): void {
    const t = this.ctx.currentTime;
    for (const g of [this.out.gain, this.wet.gain]) {
      g.cancelScheduledValues(t);
      g.setValueAtTime(g.value, t);
      g.linearRampToValueAtTime(level, t + Math.max(0.01, sec));
    }
  }

  start(from: number, sec: number): void {
    for (const g of [this.out.gain, this.wet.gain]) {
      g.setValueAtTime(from, this.ctx.currentTime);
      if (from < 1) g.linearRampToValueAtTime(1, this.ctx.currentTime + sec);
    }
  }

  setSpeed(v: number): void {
    if (v === this.speed) return;
    if (this.begun) {
      const t = this.ctx.currentTime;
      this.zero = t - ((t - this.zero) * this.speed) / v;
    }
    this.speed = v;
  }

  /** The clock stood still (pause, tab asleep): go on from where the music was. */
  resume(position: number): void {
    this.zero = this.ctx.currentTime + 0.06 - position / this.speed;
    while (this.next > 0 && this.score.events[this.next - 1].t >= position) this.next--;
  }

  get position(): number {
    return !this.begun ? 0 : (this.ctx.currentTime - this.zero) * this.speed;
  }

  tick(intensity: number, hidden: boolean): void {
    const now = this.ctx.currentTime;
    if (!this.begun) {
      if (!this.first.every((k) => this.bank.has(k))) return;
      this.zero = Math.max(now + 0.08, this.notBefore);
      this.begun = true;
    }
    const events = () => this.score.events;
    const due = events()[this.next];
    // More than a third of a second late: the page slept. Move the score, never play a heap of notes.
    if (due && this.zero + due.t / this.speed < now - 0.35) this.zero = now + 0.05 - due.t / this.speed;
    this.prepare(this.next, (now - this.zero) * this.speed + PREPARE, 2);
    const horizon = now + (hidden ? AHEAD_HIDDEN : AHEAD);
    for (;;) {
      const e = events()[this.next];
      if (!e) {
        if (this.zero + this.score.length / this.speed > horizon) return;
        this.zero += this.score.length / this.speed;
        this.second = !this.second;
        this.score = scoreOf(this.piece, this.second);
        this.next = 0;
        this.asked = 0;
        continue;
      }
      const at = this.zero + e.t / this.speed;
      if (at > horizon) return;
      this.next++;
      if (e.need && intensity < e.need) continue;
      this.play(e, Math.max(now, at), (0.72 + 0.28 * intensity) * this.level);
    }
  }

  private play(e: NoteEvent, at: number, level: number): void {
    const s = soundFor(e, this.takes++);
    const { ctx } = this;
    const src = ctx.createBufferSource();
    src.buffer = this.bank.get(s.id, s.f, s.sec, s.take);
    src.playbackRate.value = s.rate;
    const env = ctx.createGain();
    const peak = e.vel ** 1.4 * level;
    const p = s.player;
    const dur = e.dur / this.speed;
    let end = at + src.buffer.duration / s.rate;
    if (p.kind === 'held') {
      const release = p.release ?? 0.1;
      const attack = Math.min(p.attack ?? 0.02, dur * 0.4);
      env.gain.setValueAtTime(0, at);
      if (e.swell && dur > 0.7) {
        env.gain.linearRampToValueAtTime(peak * 0.72, at + attack);
        env.gain.linearRampToValueAtTime(peak * 1.06, at + dur * 0.5);
        env.gain.linearRampToValueAtTime(peak * 0.62, at + dur);
      } else {
        env.gain.linearRampToValueAtTime(peak, at + attack);
        env.gain.setValueAtTime(peak, at + Math.max(attack, dur - 0.01));
      }
      env.gain.linearRampToValueAtTime(0, at + dur + release);
      end = Math.min(end, at + dur + release + 0.02);
    } else {
      env.gain.setValueAtTime(peak, at);
      if (p.release && at + dur + p.release * 2 < end) {
        env.gain.setTargetAtTime(0, at + dur, p.release / 3);
        end = at + dur + p.release * 2;
      }
    }
    let head: AudioNode = env;
    if (p.soft) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.Q.value = 0.5;
      f.frequency.value = p.soft[0] * (p.soft[1] / p.soft[0]) ** Math.min(1, e.vel * 1.25);
      f.connect(env);
      head = f;
    }
    src.connect(head);
    env.connect(this.seat(e.i));
    src.start(at);
    src.stop(end);
    src.onended = () => env.disconnect();
  }

  free(): void {
    this.out.disconnect();
    this.wet.disconnect();
  }
}

export class MusicPlayer {
  private now: Performance | null = null;
  private leaving: Array<{ who: Performance; at: number; plays: boolean }> = [];
  private paused = false;
  private held = 0;
  private notBefore = 0;
  private speed = 1;

  constructor(private readonly ctx: BaseAudioContext, private readonly bank: SoundBank, private readonly look: DrawnStyle, private readonly dry: AudioNode, private readonly room: AudioNode) {}

  get piece(): Piece | null {
    return this.now?.piece ?? null;
  }

  /** For the tests and the measures: how many scores are sounding. */
  get sounding(): number {
    return (this.now ? 1 : 0) + this.leaving.length;
  }

  play(piece: Piece, fadeOut = 0.9, fadeIn = 0, delay = 0): void {
    if (this.now?.piece === piece) return;
    this.leave(fadeOut);
    this.now = new Performance(this.ctx, this.bank, this.look, piece, this.dry, this.room);
    this.now.setSpeed(this.speed);
    // A change of chapter right after a change of look still waits for the end of the passage.
    this.notBefore = Math.max(this.notBefore, this.ctx.currentTime + delay);
    this.now.notBefore = this.notBefore;
    this.now.start(this.paused || fadeIn > 0 ? 0 : 1, this.paused ? 0.01 : fadeIn);
    if (this.paused) this.now.fade(0, 0.01);
    this.held = 0;
  }

  private leave(sec: number, plays = false): void {
    if (!this.now) return;
    this.now.fade(0, sec);
    this.leaving.push({ who: this.now, at: this.ctx.currentTime + sec + 0.1, plays });
    this.now = null;
  }

  /** The look changes: its music goes on under the fade. */
  stop(sec: number): void {
    this.leave(sec, true);
  }

  setSpeed(v: number): void {
    this.speed = v;
    this.now?.setSpeed(v);
  }

  pause(on: boolean): void {
    if (on === this.paused) return;
    this.paused = on;
    if (!this.now) return;
    if (on) {
      this.held = this.now.position;
      this.now.fade(0, 0.25);
    } else {
      this.now.fade(1, 0.3);
      if (this.held > 0) this.now.resume(this.held);
    }
  }

  tick(intensity: number, hidden: boolean): void {
    const t = this.ctx.currentTime;
    this.leaving = this.leaving.filter((l) => l.at > t || (l.who.free(), false));
    if (this.paused) return;
    for (const l of this.leaving) if (l.plays) l.who.tick(intensity, hidden);
    this.now?.tick(intensity, hidden);
  }
}
