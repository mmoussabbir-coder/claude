// The players. A score says what; this says when exactly, how, and renders each note with its instrument. Nobody plays on the grid: each player
// leans a little ahead or behind, the group breathes with the phrase, and a slow attack starts early so that it arrives in time.
import { Wander, add, between, bell, clamp, hash, rng, scale } from './dsp/core.ts';
import { type Vessel, rub, strike } from './dsp/glass.ts';
import { type Tool, chain, hit } from './dsp/iron.ts';
import { bow, pluck } from './dsp/string.ts';
import { heart } from './dsp/fire.ts';
import { blow, breathe } from './dsp/breath.ts';
import type { Layer, Note, Part, Section } from './score/notation.ts';

export interface Played { /** Seconds from the start of the section: may be a little before 0. */ start: number; layer: Layer; pan: number; gain: number; render: (sr: number) => Float32Array }

export const lengthOf = (s: Section): number => s.bars.reduce((a, b) => a + b, 0) * 60 / s.tempo;
/** Units to seconds, with the breath of the phrase: a little forward in the middle, a little time taken at the end. Nothing moves at the borders. */
export function clockOf(s: Section): (at: number) => number {
  const u = 60 / s.tempo, total = s.bars.reduce((a, b) => a + b, 0), phrase = total / Math.max(1, Math.round(s.bars.length / 4)), depth = Math.min(0.045, phrase * u * 0.0055);
  return at => { const x = ((at % phrase) + phrase) % phrase / phrase; return at * u - (at <= 0 || at >= total ? 0 : depth * Math.sin(Math.PI * x)); };
}

/** Loudness of each player at velocity 0.5, brought to one scale by measurement. */
const TRIM: Record<string, number> = { rub: 0.2, bass: 0.34, cello: 0.3, pizz: 0.6, tremolo: 0.26, heart: 0.42, inhale: 0.8, exhale: 0.8, blow: 0.3, chain: 0.8, glass: 0.85, iron: 0.4 };

export function perform(s: Section, seed: number): Played[] {
  const clock = clockOf(s), out: Played[] = [];
  s.parts.forEach((part, p) => {
    const r = rng(seed + p * 7919 + hash(s.id)), set = part.set ?? {}, kind = part.player.split(':')[0]!, what = part.player.split(':')[1];
    const lean = bell(r) * (kind === 'iron' || kind === 'heart' ? 0.003 : 0.006), wander = new Wander(0.5, 1, r), trim = (TRIM[kind] ?? 0.3) * part.gain;
    const notes = [...part.notes].sort((a, b) => a.at - b.at);
    const late = (): number => lean + wander.next() * (kind === 'iron' || kind === 'pizz' ? 0.007 : 0.014) + bell(r) * 0.003;
    const put = (start: number, render: (sr: number) => Float32Array, pan = part.pan, gain = trim): void => { out.push({ start: Math.max(-0.38, start), layer: part.layer, pan: clamp(pan + bell(r) * 0.03, -0.95, 0.95), gain, render }); };
    for (let i = 0; i < notes.length; i++) {
      const n = notes[i]!, sd = Math.floor(r() * 1e9), t = clock(n.at) + late(), end = clock(n.at + n.dur), vel = clamp(n.vel * (1 + bell(r) * 0.06), 0.03, 1);
      if (kind === 'rub') {
        // A tie on the same note is one long rub; on another note the fingers overlap.
        let dur = end - clock(n.at), j = i + 1; const vels = [vel];
        while (j < notes.length && notes[j]!.tie && notes[j]!.midi === n.midi && Math.abs(notes[j]!.at - (notes[j - 1]!.at + notes[j - 1]!.dur)) < 0.01) { dur = clock(notes[j]!.at + notes[j]!.dur) - clock(n.at); vels.push(notes[j]!.vel); j++; }
        i = j - 1; const next = notes[j]; if (next?.tie) dur += 0.12;
        const rise = Math.min((set.rise ?? 0.2) * between(r, 0.85, 1.2) * (1.25 - 0.4 * vel), dur * 0.6), top = between(r, 0.35, 0.6), end01 = between(r, 0.55, 0.8);
        // Every held note swells and gives way: nothing stands still.
        const shape = dur < 0.9 ? (u: number) => 0.8 + 0.2 * Math.sin(Math.PI * u) : (u: number) => (u < top ? 0.62 + 0.38 * Math.sin(Math.PI / 2 * u / top) : 1 - (1 - end01) * ((u - top) / (1 - top)) ** 1.6);
        const high = clamp((72 - n.midi) / 24, -0.6, 0.5), g = trim * 10 ** (high * 0.22);
        put(t - rise * 0.5, sr => scale(rub({ sr, midi: n.midi, dur: Math.max(0.12, dur + rise * 0.3), level: 0.25 + 0.75 * vel, rise, shape, vibrato: set.vibrato, finger: set.finger, colour: (set.colour ?? 0.4) * (0.6 + 0.8 * vel), leave: set.leave, seed: sd }), 0.35 + 1.3 * vel ** 1.3), part.pan, g);
      } else if (kind === 'bass' || kind === 'cello' || kind === 'tremolo') {
        const group: Note[] = [n]; let j = i + 1; while (j < notes.length && notes[j]!.tie) group.push(notes[j++]!); i = j - 1;
        const t0 = clock(n.at), last = group[group.length - 1]!, dur = Math.max(0.15, clock(last.at + last.dur) - t0 - 0.02), at = group.map(g => (clock(g.at) - t0)), slide = kind === 'cello' ? between(r, 0.045, 0.075) : 0.06;
        const bend = (x: number): number => { let k = 0; while (k + 1 < at.length && x >= at[k + 1]! - slide * 0.6) k++; const here = group[k]!.midi - n.midi; if (!k) return here; const prev = group[k - 1]!.midi - n.midi, u = clamp((x - (at[k]! - slide * 0.6)) / slide, 0, 1); return prev + (here - prev) * u * u * (3 - 2 * u); };
        const shape = (u: number): number => { const x = u * dur; let k = 0; while (k + 1 < at.length && x >= at[k + 1]!) k++; const a = group[k]!.vel, b = group[Math.min(group.length - 1, k + 1)]!.vel, k1 = k + 1 < at.length ? at[k + 1]! : dur, f = (x - at[k]!) / Math.max(0.05, k1 - at[k]!); const v = (a + (b - a) * f) / Math.max(0.05, vel); return clamp(v, 0.3, 2.2) * (0.74 + 0.26 * Math.sin(Math.PI * clamp(u * 1.1, 0, 1))) * (kind === 'tremolo' ? 0.3 + 0.7 * Math.abs(Math.sin(x * 23.5 + Math.sin(x * 2.1))) : 1); };
        const attack = (set.attack ?? 0.12) * between(r, 0.85, 1.2);
        put(t - attack * 0.45, sr => scale(bow({ sr, midi: n.midi, dur, level: 0.3 + 0.7 * vel, attack, shape, bend: group.length > 1 ? bend : undefined, vibrato: set.vibrato ?? (kind === 'tremolo' ? 0 : 0.3), dark: clamp((set.dark ?? 0.5) + 0.25 * (0.5 - vel), 0, 1), box: kind === 'cello' ? 'song' : 'bass', seed: sd }), 0.35 + 1.3 * vel ** 1.2));
      } else if (kind === 'pizz') put(t, sr => pluck({ sr, midi: n.midi, force: 0.3 + 0.7 * vel, dark: set.dark ?? 0.55, ring: set.ring ?? 1, seed: sd }));
      else if (kind === 'glass') put(t, sr => strike({ sr, midi: n.midi, vessel: what as Vessel, force: 0.12 + 0.88 * vel, hard: clamp((set.hard ?? 0.35) + (vel - 0.4) * 0.25, 0, 1), damp: set.damp, ring: set.ring, max: 4.5, seed: sd }), part.pan + (((n.midi * 7) % 12) / 12 - 0.5) * 0.35);
      else if (kind === 'iron') put(t, sr => hit({ sr, tool: what as Tool, force: vel, tune: n.midi - 60 + (set.tune ?? 0), damp: set.damp, seed: sd }));
      else if (kind === 'heart') put(t, sr => heart(sr, vel, sd));
      else if (kind === 'blow') put(t - 0.05, sr => scale(blow({ sr, midi: n.midi, dur: end - clock(n.at), level: 0.6, rise: set.rise, air: set.air ?? 0.45, shape: u => 0.75 + 0.35 * Math.sin(Math.PI * u), seed: sd }), 0.3 + 1.4 * vel));
      else if (kind === 'chain') put(t, sr => chain(sr, end - clock(n.at), vel, sd));
      else put(t, sr => breathe({ sr, way: kind === 'inhale' ? 'in' : 'out', dur: end - clock(n.at), level: 0.3 + vel, lips: set.lips, seed: sd }));
    }
  });
  return out.sort((a, b) => a.start - b.start);
}

/** Puts a mono sound at its place between the ears: one side louder, and a hair earlier. */
export function place(l: Float32Array, r: Float32Array, a: Float32Array, at: number, pan: number, gain: number, sr: number): void {
  const x = (pan + 1) * Math.PI / 4, delay = Math.round(Math.abs(pan) * 0.00035 * sr);
  add(l, a, at + (pan > 0 ? delay : 0), gain * Math.cos(x) * Math.SQRT2); add(r, a, at + (pan < 0 ? delay : 0), gain * Math.sin(x) * Math.SQRT2);
}
