// npx tsx souffle/src/audio/tools/bank.ts <folder> [part of a name] : writes the kept sounds, one after the other, and says how long they took to make.
import { mkdirSync } from 'node:fs';
import { RECIPES, cook, rateOf } from '../bank.ts';
import { wav } from './wav.ts';
const [dir = '/tmp/claude-0/s/498781007313/scratchpad/souffle-audio/bank', part = ''] = process.argv.slice(2), sr = 48000; mkdirSync(dir, { recursive: true });
let bytes = 0, ms = 0;
for (const [id, r] of Object.entries(RECIPES)) { if (!id.includes(part)) continue; const all: Float32Array[] = [], t = performance.now(); for (let k = 0; k < r.takes; k++) all.push(cook(id, k, sr)); const took = performance.now() - t; ms += took; if (took > 250) console.log(`${id}: ${took.toFixed(0)} ms`); const rate = rateOf(id, sr), gap = 0.05 * rate, out = new Float32Array(all.reduce((a, b) => a + b.length + gap, 0)); let p = 0; for (const a of all) { out.set(a, p); p += a.length + gap; bytes += a.length * 4; } wav(`${dir}/${id.replace(/[/:]/g, '_')}.wav`, rate, out); }
console.log(`${Object.keys(RECIPES).length} sounds, ${(bytes / 1e6).toFixed(1)} MB, ${(ms / 1000).toFixed(2)} s to make`);
