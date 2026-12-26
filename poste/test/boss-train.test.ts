// The ten past six: four brakes, four parts of the train.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROOMS } from '../src/rooms/index.ts';
import { newBoss } from '../src/sim/boss/index.ts';
import { createWorld, STILL, type Input, type World } from '../src/sim/world.ts';
import { clumsy, train } from './bots/train.ts';

const R = ROOMS.find((r) => r.id === '4-9')!, P = { cols: R.cols, rows: R.rows, floor: R.floor, room: R };
/** Plays until it stands, or `most` seconds. */
function ride(bot: (w: World) => Input, most: number, from = 0): { won: boolean; seconds: number; falls: number[]; at: number[]; w: World } {
  const w = createWorld(R), falls = [0, 0, 0, 0], at = [0]; if (from) w.boss = newBoss('train', P, from); while (w.time < most && !w.boss!.won) { w.step(bot(w)); for (const e of w.events) { if (e.type === 'die') falls[Math.min(3, w.boss!.hits)]++; if (e.type === 'hit') at.push(w.time); } w.events.length = 0; } return { won: w.boss!.won, seconds: w.time, falls, at, w };
}
const first = (s: number, i: Partial<Input>) => (w: World): Input => (w.time < s ? { ...STILL, ...i } : train(w));
for (const [name, bot] of [['at once', train], ['after a wait', first(0.8, {})], ['after some steps right', first(0.35, { x: 1 })], ['after some steps left', first(0.5, { x: -1 })], ['after a jump', first(0.6, { jump: true })]] as const)
  test(`4-9 train: won without a fall, ${name}`, () => { const q = ride(bot, 130); console.log(`  ${name}: ${q.seconds.toFixed(1)} s, falls ${q.falls}, brakes at ${q.at.slice(1).map((t) => t.toFixed(1))}`); assert.ok(q.won); assert.deepEqual(q.falls, [0, 0, 0, 0]); assert.equal(q.at.length, 5); assert.ok(q.seconds > 60 && q.seconds < 120, String(q.seconds)); });
for (const from of [1, 2, 3]) test(`4-9 train: begins again from phase ${from + 1}`, () => { const q = ride(train, 90, from); assert.ok(q.won); assert.equal(q.falls.reduce((a, b) => a + b), 0); });
test('4-9 train: a fall gives the blows back, not the knocks', () => { const w = createWorld(R); w.boss = newBoss('train', P, 2); for (let k = 0; k < 120 * 12; k++) { w.step({ ...STILL, x: 1, jump: k % 60 < 30 }); w.events.length = 0; } assert.equal(w.boss.hits, 2); assert.equal(w.boss.m.knock, 0); });
test('4-9 train: it stands before anyone gets off, and then one can', () => { const { w } = ride(train, 90, 3), t = w.time; while (!w.done && w.time < t + 12) w.step({ ...STILL, x: 1 }); assert.ok(w.done); assert.equal(w.boss!.m.v, 0); assert.ok(w.time - t > 4.5, String(w.time - t)); });
test('4-9 train: somebody clumsy gets through too', () => { const all: string[] = []; let won = 0; for (let s = 0; s < 5; s++) { const q = ride(clumsy(s * 0.37), 420); if (q.won) won++; all.push(`${q.won ? q.seconds.toFixed(0) + ' s' : 'not in 420 s'}, falls by phase ${q.falls}`); } console.log('  ' + all.join('\n  ')); assert.ok(won >= 3, all.join(' | ')); });
