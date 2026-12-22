// One name for every sound that can be computed, so that the worker (dspWorker.ts) and the page agree on it.

import type { Recipe } from './bank';
import { PLAYERS } from './band';
import { seeded } from './dsp';
import { LOOPS, MATTER } from './matter';

/** 'player:pizz', 'matter:clog', 'loop:encre.wind'. */
export type SoundId = `player:${string}` | `matter:${string}` | `loop:${string}`;

export function recipeOf(id: string): Recipe {
  const [family, name] = id.split(':');
  if (family === 'player') return PLAYERS[name];
  if (family === 'matter') return MATTER[name];
  const [look, loop] = name.split('.');
  return (LOOPS as Record<string, Record<string, Recipe>>)[look][loop];
}

/** The same name, pitch, length and take always give the same sound. */
export function computeSound(id: string, sampleRate: number, f: number, sec: number, take: number): Float32Array {
  const r = recipeOf(id);
  let seed = take * 7919 + Math.round(f * 10) + Math.round(sec * 100);
  for (let i = 0; i < id.length; i++) seed = (seed * 31 + id.charCodeAt(i)) >>> 0;
  return r.make(sampleRate * (r.rate ?? 1), f, sec, seeded(seed));
}
