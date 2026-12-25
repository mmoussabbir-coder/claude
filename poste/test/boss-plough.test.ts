import test from 'node:test';
import assert from 'node:assert/strict';
import { ROOMS } from '../src/rooms/index.ts';
import { fight } from './bots/index.ts';
import { plough } from './bots/plough.ts';

const R = ROOMS.find((r) => r.id === '2-7')!;
test('can be won by someone who has understood, without falling', () => { for (const go of [1, 1.6, 2.2]) { const f = fight(R, (w) => plough(w, go)); assert.ok(f.won && f.falls === 0, JSON.stringify(f)); } });
