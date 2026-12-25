// Plays sections one after the other without a browser: for the measurements.
import { impulse, type Hall } from '../dsp/room.ts';
import { convolve, hash } from '../dsp/core.ts';
import { type Layer, LAYERS, type Section } from '../score/notation.ts';
import { lengthOf, perform, place } from '../perform.ts';
export type Stems = Record<Layer, [Float32Array, Float32Array]>;
export function bounce(list: { section: Section; seed: number }[], sr: number, only?: Layer[]): { stems: Stems; seconds: number } {
  const seconds = list.reduce((a, x) => a + lengthOf(x.section), 0), n = Math.ceil((seconds + 5) * sr), stems = {} as Stems;
  for (const l of only ?? LAYERS) stems[l] = [new Float32Array(n), new Float32Array(n)];
  let t = 0.4;
  for (const { section, seed } of list) { for (const p of perform(section, seed ^ hash(section.id))) { const s = stems[p.layer]; if (s) place(s[0], s[1], p.render(sr), Math.round((t + p.start) * sr), p.pan, p.gain, sr); } t += lengthOf(section); }
  return { stems, seconds };
}
/** How much of each layer goes to the room. */
export const WET: Record<Layer, number> = { base: 0.22, cold: 0.62, warm: 0.5, song: 0.5, move: 0.3, peril: 0.25, high: 0.75 };
export function mixdown(stems: Stems, gains: Partial<Record<Layer, number>>, hall: Hall, sr: number, master = 1): [Float32Array, Float32Array] {
  const n = Object.values(stems)[0]![0].length, dry = [new Float32Array(n), new Float32Array(n)], wet = [new Float32Array(n), new Float32Array(n)], ir = impulse(sr, hall);
  for (const l of LAYERS) { const s = stems[l], g = (gains[l] ?? 0) * master; if (!s || !g) continue; for (let e = 0; e < 2; e++) for (let i = 0; i < n; i++) { const v = s[e]![i]! * g; dry[e]![i]! += v; wet[e]![i]! += v * WET[l]; } }
  return [0, 1].map(e => { const w = convolve(wet[e]!, ir[e]!), d = dry[e]!; for (let i = 0; i < n; i++) d[i]! += w[i]!; return d; }) as [Float32Array, Float32Array];
}
