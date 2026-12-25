import test from 'node:test';
import assert from 'node:assert/strict';
import { ROOMS } from '../src/rooms/index.ts';
import { fight } from './bots/index.ts';
import { owl } from './bots/owl.ts';

const R = ROOMS.find((r) => r.id === '3-7')!;
test('can be won by someone who has understood, without falling', () => { const f = fight(R, owl); assert.ok(f.won && f.falls === 0, JSON.stringify(f)); });
