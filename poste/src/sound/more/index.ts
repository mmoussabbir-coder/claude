// Noises added by each chapter: a boss says `boss` with an id, the noise of that name is played. Names must be unique: begin them with the boss's.
import type { Noise } from '../bank.ts';
import { NOISES as fox } from './fox.ts';
import { NOISES as plough } from './plough.ts';
import { NOISES as owl } from './owl.ts';
import { NOISES as train } from './train.ts';
import { NOISES as bear } from './bear.ts';
import { NOISES as pike } from './pike.ts';
import { NOISES as slope } from './slope.ts';
import { NOISES as rousse } from './rousse.ts';
import { NOISES as life } from './life.ts';
export const MORE: Record<string, Noise> = { ...fox, ...plough, ...owl, ...train, ...bear, ...pike, ...slope, ...rousse, ...life };
