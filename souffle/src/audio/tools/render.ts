// npx tsx souffle/src/audio/tools/render.ts <folder> <section,section,...> [layer,layer|stems|all] [seed] : writes WAV files to listen to and to measure.
import { mkdirSync } from 'node:fs';
import { section } from '../score/index.ts';
import { type Layer, LAYERS } from '../score/notation.ts';
import { bounce, mixdown } from './bounce.ts';
import { wav } from './wav.ts';
const [dir = '/tmp/claude-0/s/498781007313/scratchpad/souffle-audio', ids = 'pipe', what = 'all', seed = '1'] = process.argv.slice(2), sr = 48000;
mkdirSync(dir, { recursive: true });
const list = ids.split(',').map((id, i) => ({ section: section(id, Number(seed) + i * 101, 0), seed: Number(seed) + i * 101 })), t0 = performance.now();
const { stems, seconds } = bounce(list, sr), took = (performance.now() - t0) / 1000;
console.log(`${ids}: ${seconds.toFixed(1)} s of music in ${took.toFixed(2)} s (${(took / seconds * 100).toFixed(0)} % of one core)`);
const name = ids.length > 40 ? ids.split(',')[0] + '-etc' : ids.replace(/,/g, '+');
if (what === 'stems') for (const l of LAYERS) wav(`${dir}/${name}.${l}.wav`, sr, ...stems[l]);
else { const layers = what === 'all' ? LAYERS : what.split(',') as Layer[]; wav(`${dir}/${name}.wav`, sr, ...mixdown(stems, Object.fromEntries(layers.map(l => [l, 1])), 'hall', sr)); }
