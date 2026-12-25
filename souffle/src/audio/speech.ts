// Voices without words. A line is read the way an actor reads it before learning it: how many syllables, where it stops, whether it asks. Then
// each one says it with the glass it is made of. No consonant, no word: only the tune of the sentence.
import { Biquad, add, bell, between, clamp, ease, fades, hash, mix, rng, scale, toLevel } from './dsp/core.ts';
import { rub, strike } from './dsp/glass.ts';
import { blow, breathe } from './dsp/breath.ts';
import { hit } from './dsp/iron.ts';
import { bubble } from './dsp/wet.ts';

export type Who = 'irene' | 'goutte' | 'bottle' | 'basse' | 'orphee' | 'lustre' | 'pinces' | 'reflet' | 'sable';
/** The same tones as in `story/lines.ts`. */
export type Tone = 'low' | 'plain' | 'shout' | 'dry' | 'winded' | 'caught';
export interface Syllable { /** Seconds from the start. */ at: number; dur: number; midi: number; vel: number; vowel: number; /** First of a word. */ word: boolean; /** Last of its group. */ last: boolean; /** Semitones it moves by the end. */ slide: number; group: number }
export interface Phrase { syllables: Syllable[]; /** Where a breath is taken. */ breaths: { at: number; dur: number }[]; seconds: number }

const VOWELS = 'aeiouyàâäéèêëîïôöùûüœæ';
/** Vowel of each syllable, as a mouth shape: 0 a, 1 é, 2 i, 3 o, 4 ou. */
export function syllables(word: string): number[] {
  const w = word.toLowerCase().normalize('NFC').replace(/œ/g, 'oe'), out: number[] = []; const groups = [...w.matchAll(new RegExp(`[${VOWELS}]+`, 'g'))];
  groups.forEach((g, i) => {
    const v = g[0], end = g.index! + v.length, tail = w.slice(end);
    // The silent e at the end of a French (or English) word.
    if (i > 0 && i === groups.length - 1 && v === 'e' && /^(s|nt)?$/.test(tail)) return;
    out.push(/ou|oo|u/.test(v) ? 4 : /au|eau|o|ô/.test(v) ? 3 : /i|y|î|ee/.test(v) && !/a/.test(v) ? 2 : /é|è|ê|e|ai|ei/.test(v) ? 1 : 0);
  });
  return out.length ? out : [1];
}

interface Manner { /** Seconds a syllable. */ pace: number; centre: number; span: number; pause: number }
const MANNERS: Record<Who, Manner> = {
  irene: { pace: 0.168, centre: 55, span: 1, pause: 0.34 }, goutte: { pace: 0.12, centre: 81, span: 1.3, pause: 0.22 }, bottle: { pace: 0.15, centre: 62, span: 1, pause: 0.28 },
  basse: { pace: 0.36, centre: 38, span: 0.7, pause: 0.7 }, orphee: { pace: 0.158, centre: 71, span: 1.15, pause: 0.36 }, lustre: { pace: 0.118, centre: 76, span: 1.2, pause: 0.2 },
  pinces: { pace: 0.21, centre: 45, span: 0.4, pause: 0.42 }, reflet: { pace: 0.2, centre: 79, span: 0.9, pause: 0.4 }, sable: { pace: 0.24, centre: 50, span: 0.5, pause: 0.5 },
};
const TONES: Record<Tone, { pace: number; up: number; loud: number; span: number }> = {
  low: { pace: 1.12, up: -1, loud: 0.75, span: 0.7 }, plain: { pace: 1, up: 0, loud: 0.9, span: 0.9 }, shout: { pace: 0.96, up: 6, loud: 1.2, span: 1.35 },
  dry: { pace: 0.9, up: 0, loud: 0.85, span: 0.75 }, winded: { pace: 1.18, up: -1, loud: 0.68, span: 0.65 }, caught: { pace: 1.25, up: 2, loud: 0.62, span: 0.8 },
};

/** The plan of a line. `pcs` are the notes of the chord sounding now: sentences end on them. */
export function plan(who: Who, text: string, tone: Tone = 'plain', pcs: number[] = [2, 9, 4], seed = hash(text)): Phrase {
  const m = MANNERS[who], t = TONES[tone], r = rng(seed), out: Syllable[] = [], breaths: Phrase['breaths'] = [];
  const scale = new Set([...pcs, 2, 4, 5, 7, 9, 0].map(p => p % 12)), snap = (x: number, set: Set<number>): number => { for (let d = 0; d < 7; d++) for (const s of [Math.round(x) + d, Math.round(x) - d]) if (set.has(((s % 12) + 12) % 12)) return s; return Math.round(x); }, chord = new Set(pcs);
  // A bottle's size is its voice: each speaker of the choir has another one.
  const centre = m.centre + t.up + (who === 'bottle' ? hash(text.slice(0, 6)) % 11 - 5 : 0);
  let at = tone === 'winded' || tone === 'caught' ? 0.42 : 0.06; if (at > 0.1) breaths.push({ at: 0, dur: 0.4 });
  const groups = text.match(/[^.,;:!?…—]+[.,;:!?…—]*/g) ?? [text]; let g = 0;
  for (const raw of groups) {
    const words = raw.replace(/[.,;:!?…—«»"]/g, ' ').trim().split(/[\s-]+/).filter(Boolean); if (!words.length) continue;
    const mark = raw.trim().slice(-1), ask = mark === '?', cry = mark === '!', trail = mark === '…' || /\.\.\.$/.test(raw.trim()), go = mark === ',' || mark === ';' || mark === ':';
    const syl: { v: number; word: boolean }[] = []; for (const w of words) syllables(w).forEach((v, i) => syl.push({ v, word: i === 0 }));
    const n = syl.length, start = cry ? 6 : ask ? 1 : 3; let prev = 1e9;
    syl.forEach((s, i) => {
      const u = n === 1 ? 1 : i / (n - 1), last = i === n - 1;
      // Up towards the word that matters, then the fall; a question climbs at its end, a list stays open.
      const arch = Math.sin(Math.PI * Math.min(1, u * 0.95)) * 2.6, end = ask ? 6 : go ? 3 : trail ? -1 : cry ? 1 : -2;
      let p = centre + (start * (1 - u) + arch + end * u ** (ask ? 2.6 : 1.4) + bell(r) * 0.8) * m.span * t.span;
      p = snap(p, last ? chord : scale); if (p === prev && !last && r() < 0.6) p = snap(p + (r() < 0.5 ? 1.6 : -1.6), scale); prev = p;
      const dur = m.pace * t.pace * between(r, 0.86, 1.16) * (last ? (trail ? 2.6 : ask ? 1.9 : 2.1) : s.word ? 1.06 : 0.92);
      out.push({ at, dur, midi: p, vel: clamp(t.loud * (last ? 0.82 : s.word ? 0.92 : 0.74) * (cry ? 1.12 : trail ? 0.82 : 1) * between(r, 0.9, 1.1), 0.2, 1), vowel: s.v, word: s.word, last, slide: last ? (ask ? 2.2 : trail ? -0.8 : cry ? -1 : -0.6) : 0, group: g });
      at += dur;
    });
    const gap = m.pause * t.pace * (go ? 0.55 : trail ? 1.6 : 1) * between(r, 0.9, 1.15); if (gap > 0.4 && (tone === 'winded' || tone === 'caught' || who === 'basse')) breaths.push({ at: at + 0.06, dur: gap - 0.08 });
    at += gap; g++;
  }
  return { syllables: out, breaths, seconds: at + 0.2 };
}

/** First two resonances of a mouth, for the five shapes. */
const MOUTH = [[720, 1240], [430, 1950], [320, 2350], [460, 880], [330, 760]];
/** Irène: warm rubbed glass, low, close; and her own air passing through the same mouth. */
function irene(p: Phrase, sr: number, tone: Tone, seed: number): Float32Array {
  const r = rng(seed), out = new Float32Array(Math.ceil((p.seconds + 0.9) * sr)), n = Math.max(...p.syllables.map(s => s.group)) + 1, winded = tone === 'winded' || tone === 'caught' ? 1 : tone === 'low' ? 0.75 : 0.5;
  for (let g = 0; g < n; g++) {
    const list = p.syllables.filter(s => s.group === g); if (!list.length) continue;
    const t0 = list[0]!.at, end = list[list.length - 1]!, dur = end.at + end.dur - t0, at = (t: number): number => { let k = 0; while (k + 1 < list.length && t >= list[k + 1]!.at - t0) k++; return k; };
    const bend = (t: number): number => { const k = at(t), s = list[k]!, x = t - (s.at - t0), from = k ? list[k - 1]!.midi : s.midi - 1.2; return mix(from, s.midi, ease(x / 0.075)) + s.slide * ease((x / s.dur - 0.35) / 0.65) - list[0]!.midi; };
    const shape = (u: number): number => { const t = u * dur, k = at(t), s = list[k]!, x = (t - (s.at - t0)) / s.dur; const open = s.word ? 0.4 : 0.62; return s.vel * (open + (1 - open) * Math.sin(Math.PI * clamp(x * 1.15 + 0.12, 0, 1)) ** 0.7) * (s.last ? 1 - 0.55 * ease((x - 0.4) / 0.6) : 1); };
    const glass = rub({ sr, midi: list[0]!.midi, dur, level: 0.85, rise: 0.05, leave: 0.42, shape, bend, vibrato: 0.55, finger: 0.7, colour: 2.2, seed: seed + g * 13 });
    // The mouth changes shape from syllable to syllable, over the glass and over the air alike.
    const f1 = new Biquad(), f2 = new Biquad(), a1 = new Biquad(), a2 = new Biquad(), lid = Biquad.low(3600, 0.6, sr), floor = Biquad.high(260, 0.6, sr); let m1 = MOUTH[list[0]!.vowel]![0]!, m2 = MOUTH[list[0]!.vowel]![1]!, env = 0;
    for (let i = 0; i < glass.length; i++) {
      const t = i / sr;
      if ((i & 63) === 0) { const s = list[at(Math.min(t, dur))]!, m = MOUTH[s.vowel]!; m1 += (m[0]! * 1.08 - m1) * 0.03; m2 += (m[1]! * 1.08 - m2) * 0.03; f1.bell(m1, 1.6, 7, sr); f2.bell(m2, 2.4, 9, sr); a1.bandpass(m1, 3.4, sr); a2.bandpass(m2, 5, sr); }
      const want = t < dur ? shape(t / dur) : 0; env += (want - env) * 0.0016; const w = bell(r);
      glass[i] = f2.next(f1.next(glass[i]!)) * 0.62 + lid.next(floor.next(a1.next(w) * 0.8 + a2.next(w) * 0.75)) * env * (0.05 + 0.13 * winded);
    }
    add(out, glass, Math.round(t0 * sr));
  }
  for (const b of p.breaths) add(out, breathe({ sr, way: 'in', dur: Math.max(0.2, b.dur), level: 0.9 * winded, lips: 0.5, seed: seed + Math.round(b.at * 100) }), Math.round(b.at * sr), 0.75);
  return out;
}

export function say(who: Who, p: Phrase, sr: number, seed: number, tone: Tone = 'plain'): Float32Array {
  const r = rng(seed), out = who === 'irene' ? irene(p, sr, tone, seed) : new Float32Array(Math.ceil((p.seconds + 1.2) * sr)), put = (a: Float32Array, t: number, g = 1): void => add(out, a, Math.round(t * sr), g);
  if (who !== 'irene') for (const s of p.syllables) {
    const sd = Math.floor(r() * 1e9), g = 0.5 + 0.6 * s.vel;
    switch (who) {
      case 'bottle': case 'basse': put(blow({ sr, midi: s.midi, dur: s.dur * (s.last ? 1 : 0.94), level: 0.62 * g, rise: who === 'basse' ? 0.16 : 0.05, air: who === 'basse' ? 0.35 : 0.55, bend: t => s.slide * ease(t / s.dur) - 1.1 * Math.exp(-t / 0.03), shape: u => 1 - 0.35 * u, seed: sd }), s.at); break;
      case 'orphee': {
        // Proud: a turn before the notes that count, a long clear end.
        if (s.word && r() < 0.5) put(strike({ sr, midi: s.midi + 2, vessel: 'tube', force: 0.24, hard: 0.55, damp: 0.6, seed: sd }), s.at - 0.055, 0.7);
        put(rub({ sr, midi: s.midi, dur: s.dur * 1.02, level: 0.7 * g, rise: 0.045, leave: s.last ? 0.7 : 0.16, vibrato: s.last ? 1.3 : 0.3, bend: t => s.slide * ease(t / s.dur) - 0.7 * Math.exp(-t / 0.025), finger: 0.3, colour: 1.1, seed: sd + 1 }), s.at, 0.55);
        if (s.last) put(strike({ sr, midi: s.midi + 12, vessel: 'prism', force: 0.2, hard: 0.6, seed: sd + 2 }), s.at + 0.02, 0.5);
        break;
      }
      case 'lustre': { const n = s.last ? 5 : 2; for (let i = 0; i < n; i++) put(strike({ sr, midi: s.midi + (i % 2 ? (s.vowel > 2 ? 5 : 3) : 0), vessel: 'prism', force: 0.32 * g * (1 - i * 0.13), hard: 0.5, damp: s.last ? 0.1 : 0.45, max: 0.9, seed: sd + i }), s.at + i * 0.058 + r() * 0.008); put(blow({ sr, midi: s.midi - 12, dur: s.dur, level: 0.18 * g, rise: 0.04, air: 0.8, seed: sd }), s.at); break; }
      case 'pinces': put(hit({ sr, tool: s.last ? 'plate' : 'tongs', force: 0.5 * g, tune: s.midi - 45 - (s.last ? 5 : 0), damp: 0.3, seed: sd }), s.at, 0.8); break;
      case 'reflet': { const a = strike({ sr, midi: s.midi, vessel: 'bowl', force: 0.5 * g, hard: 0.3, max: s.dur * 1.5 + 0.12, seed: sd }).reverse(); put(fades(a, sr, 0.03, 0.006), s.at - 0.05, 0.9); break; }
      case 'sable': { const n = Math.round(s.dur * 1.2 * sr), a = new Float32Array(n), b = Biquad.band(700 + s.vowel * 170, 1.2, sr), c = Biquad.low(1700, 0.6, sr); for (let i = 0; i < n; i++) a[i] = c.next(b.next(r() < 0.16 ? bell(r) * 2 : 0)) * Math.sin(Math.PI * i / n) ** 0.8 * g; put(a, s.at, 0.6); put(rub({ sr, midi: s.midi, dur: s.dur, level: 0.3 * g, rise: 0.08, leave: 0.3, colour: 0.5, seed: sd }), s.at, 0.35); break; }
      case 'goutte': put(strike({ sr, midi: s.midi, vessel: 'drop', force: 0.4 * g, hard: 0.45, damp: s.last ? 0 : 0.3, max: 0.9, seed: sd }), s.at); if (s.vowel > 2) put(scale(bubble(sr, 260 + 40 * s.vowel, 0.25, 0.02), 0.2), s.at); break;
    }
  }
  return fades(toLevel(out, 0.12, sr, 0.35), sr, 0.004, 0.1);
}
