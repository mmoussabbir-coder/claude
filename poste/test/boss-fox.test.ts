import test from 'node:test';
import assert from 'node:assert/strict';
import { ROOMS } from '../src/rooms/index.ts';
import { newBoss } from '../src/sim/boss/index.ts';
import { createWorld, STILL, type Input } from '../src/sim/world.ts';
import { fox } from './bots/fox.ts';

const R = ROOMS.find((r) => r.id === '1-10')!;
function whole(first: [number, Input], hits = 0) { const w = createWorld(R); let falls = 0; if (hits) w.boss = newBoss('fox', { cols: R.cols, rows: R.rows, floor: R.floor, room: R }, hits); while (w.time < 180 && !w.boss!.won) { w.step(w.time < first[0] ? first[1] : fox(w)); for (const e of w.events) if (e.type === 'die') falls++; w.events.length = 0; } return { won: w.boss!.won, seconds: +w.time.toFixed(1), falls, hits: w.boss!.hits }; }
for (const [name, first] of [['at once', [0, STILL]], ['after waiting a little', [0.8, STILL]], ['going right', [1.2, { ...STILL, x: 1 }]]] as [string, [number, Input]][]) test(`1-10 ${name}: can be won by someone who has understood`, () => { const f = whole(first); console.log(name, JSON.stringify(f)); assert.ok(f.won, JSON.stringify(f)); });
for (const hits of [1, 2]) test(`1-10: goes on from phase ${hits + 1}`, () => { const f = whole([0, STILL], hits); console.log(hits, JSON.stringify(f)); assert.ok(f.won, JSON.stringify(f)); });
