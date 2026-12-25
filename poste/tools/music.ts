// Plays the score into files: node tools, not part of the game. `tsx tools/music.ts <out dir>`
import { writeFileSync } from 'node:fs';
import { add, bell, Biquad, convolve, fades, rng, tame, toPeak, TAU } from '../src/sound/dsp/core.ts';
import { bow, pluck } from '../src/sound/dsp/string.ts';
import { impulse } from '../src/sound/dsp/room.ts';
import { tongue } from '../src/sound/bank.ts';
const sr = 44100, dir = process.argv[2], r = rng(12); type St = [Float32Array, Float32Array];
const pan = (o: St, a: Float32Array, t: number, g: number, p: number) => { const at = Math.round(t * sr), x = (p + 1) * Math.PI / 4; add(o[0], a, at, g * Math.cos(x) * 1.41); add(o[1], a, at, g * Math.sin(x) * 1.41); };
const [hl, hr] = impulse(sr, 'ballroom', 3);
function finish(name: string, dry: St, wet: number, peak: number): void { const n = dry[0].length, o = dry.map((d, i) => { const w = convolve(d, i ? hr : hl), q = new Float32Array(n), hp = Biquad.high(38, 0.7, sr); for (let k = 0; k < n; k++) q[k] = hp.next(d[k] + wet * w[k]); return q; }) as St; let m = 0; for (const c of o) for (const v of c) m = Math.max(m, Math.abs(v)); const g = peak / m, b = Buffer.alloc(44 + n * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40); for (let c = 0; c < 2; c++) { for (let k = 0; k < n; k++) o[c][k] *= g; tame(o[c], 0.97); fades(o[c], sr, 0.001, 0.8); } for (let k = 0; k < n; k++) for (let c = 0; c < 2; c++) b.writeInt16LE(Math.max(-1, Math.min(1, o[c][k])) * 32767, 44 + k * 4 + c * 2); writeFileSync(`${dir}/${name}.wav`, b); console.log(name, (n / sr).toFixed(1)); }
const stage = (s: number): St => [new Float32Array(Math.round(s * sr)), new Float32Array(Math.round(s * sr))];
const loose = (d = 0.012) => (r() - 0.5) * 2 * d;

/* The round, a slow waltz: 32 bars, D minor, 96 to the minute */
const CH: Record<string, [number, number[]]> = { Dm: [38, [62, 65, 69]], Gm: [43, [62, 67, 70]], C: [36, [60, 64, 67]], F: [41, [60, 65, 69]], A: [33, [61, 64, 69]], Bb: [34, [62, 65, 70]], Am: [45, [60, 64, 69]], CE: [40, [60, 67, 72]], FA: [45, [60, 65, 72]], DC: [36, [62, 65, 69]] };
const bars = 'Dm Dm Gm Gm C C F A Dm Bb Gm C F Bb A A F CE Dm Am Bb FA Gm A Dm C Bb F Gm A Dm Dm'.split(' ');
const TUNE: [number, number][][] = [[[69, 2], [67, 1]], [[65, 2], [64, 1]], [[67, 2], [65, 1]], [[62, 3]], [[64, 1], [67, 1], [72, 1]], [[70, 2], [67, 1]], [[69, 3]], [[67, 1], [64, 1], [61, 1]], [[62, 1], [65, 1], [69, 1]], [[74, 2], [72, 1]], [[70, 2], [67, 1]], [[72, 1.5], [70, 0.5], [67, 1]], [[69, 2], [65, 1]], [[62, 1], [65, 1], [70, 1]], [[69, 3]], [],
  [[72, 2], [69, 1]], [[67, 2], [64, 1]], [[69, 1], [74, 1], [77, 1]], [[76, 3]], [[74, 2], [70, 1]], [[72, 2], [69, 1]], [[70, 1], [69, 1], [67, 1]], [[69, 3]], [[74, 1.5], [76, 0.5], [77, 1]], [[76, 1], [72, 1], [67, 1]], [[74, 2], [70, 1]], [[69, 3]], [[67, 1], [70, 1], [74, 1]], [[73, 2], [69, 1]], [[74, 3]], []];
if (!process.argv[3] || process.argv[3] === 'waltz') {
  const beat = 60 / 96, low = stage(63), song = stage(63); let seed = 1;
  bars.forEach((b, i) => { const [root, ch] = CH[b], t = i * 3 * beat, hush = i > 29 ? 0.7 : 1; pan(low, pluck({ sr, midi: root, force: 0.7 * hush, ring: 1.25, dark: 0.45, seed: seed++ }), t + loose(), 0.95, -0.15);
    for (const k of [1, 2]) ch.forEach((m, j) => pan(low, pluck({ sr, midi: m, force: 0.36 * hush, ring: 0.8, dark: 0.12, seed: seed++ }), t + k * beat + j * 0.016 + loose(), (k === 1 ? 0.62 : 0.5) * (0.85 + 0.3 * r()), 0.15 + j * 0.16));
    if (i % 4 === 3 || i > 15) { const up = [ch[0], ch[1], ch[2], ch[1] + 12, ch[2], ch[1]]; up.forEach((m, j) => pan(low, tongue(sr, r, m + 12, 1.5), t + j * beat / 2 + loose(0.008), 0.055 + 0.02 * r(), 0.45 - j * 0.12)); }
    if (i > 7) pan(low, bow({ sr, midi: root + 12, dur: 3 * beat * 0.98, level: 0.34, attack: 0.5, vibrato: 0.2, dark: 0.8, seed: seed++, shape: (u) => 0.55 + 0.45 * Math.sin(u * 3.14) }), t, 0.20, -0.35);
    let at = 0; for (const [m, d] of TUNE[i]) { const first = at === 0; pan(song, bow({ sr, midi: m, dur: d * beat * (d >= 3 ? 0.95 : 1.02), level: 0.55, attack: first ? 0.16 : 0.09, vibrato: 0.55, dark: 0.35, box: 'song', seed: seed++, bend: (x) => (first ? -0.5 * Math.exp(-x / 0.05) : 0), shape: (u) => 0.62 + 0.38 * Math.sin(Math.min(1, u * 1.15) * 3.14) }), t + at * beat + loose(0.02), 0.5, -0.05); if (i > 15) pan(song, tongue(sr, r, m + 12, 1.6), t + at * beat + loose(0.012), 0.085, 0.4); at += d; }
  }); finish('waltz-low', low, 0.30, 0.8); finish('waltz-song', song, 0.42, 0.62);
}
/* What comes down: 24 bars, fast, everything plucked and struck */
if (!process.argv[3] || process.argv[3] === 'slide') {
  const beat = 60 / 184, o = stage(24 * 3 * beat + 2.5), CB = 'Dm Dm Bb Bb Gm Gm A A Dm Dm F F Gm Gm A A Bb Bb C C Dm Dm A A'.split(' '); let seed = 900;
  const drum = (f: number, s: number) => { const a = new Float32Array(Math.round(s * sr)); let p = 0; const b = Biquad.low(900, 0.7, sr); for (let i = 0; i < a.length; i++) { const u = i / sr; p += TAU * (f + f * 1.4 * Math.exp(-u * 45)) / sr; a[i] = Math.sin(p) * Math.exp(-u * 11) + b.next(bell(r)) * Math.exp(-u * 60) * 0.5; } return fades(a, sr, 0.0008, 0.03); };
  CB.forEach((b, i) => { const [root, ch] = CH[b], t = i * 3 * beat; [0, 0, 7, 0, 12, 7].forEach((k, j) => pan(o, pluck({ sr, midi: root + k + (root < 36 ? 12 : 0), force: j ? 0.55 : 0.95, ring: 0.45, dark: 0.3, seed: seed++ }), t + j * beat / 2 + loose(0.005), j ? 0.62 : 0.95, -0.2)); pan(o, drum(58, 0.4), t, 0.75, 0); if (i % 2) { pan(o, drum(96, 0.25), t + 2 * beat, 0.4, 0.25); pan(o, drum(110, 0.2), t + 2.5 * beat, 0.35, 0.35); }
    pan(o, bow({ sr, midi: root + 12, dur: 3 * beat, level: 0.5, attack: 0.05, vibrato: 0.1, dark: 0.55, seed: seed++, shape: (u) => 0.6 + 0.4 * (1 - u) }), t, 0.30, -0.4); if (i >= 8) ch.concat(ch[1]).slice(0, 3).forEach((m, j) => pan(o, bow({ sr, midi: m + (i >= 16 ? 12 : 0) + (j === 2 && i % 2 ? 1 : 0), dur: beat * 0.55, level: 0.6, attack: 0.03, vibrato: 0, dark: 0.3, box: 'song', seed: seed++ }), t + j * beat + loose(0.006), 0.34, 0.3)); }); finish('slide', o, 0.2, 0.85);
}
void toPeak;
