import test from 'node:test';
import assert from 'node:assert/strict';
import { ROOMS } from '../src/rooms/index.ts';
import { createWorld, STILL, type Input, type World } from '../src/sim/world.ts';
import { actOf, phaseOf } from '../src/sim/boss/plough.ts';
import { newBoss } from '../src/sim/boss/index.ts';
import { plough, poor } from './bots/plough.ts';

const R = ROOMS.find((r) => r.id === '2-7')!;
/** One whole fight: `first` is what he does before he begins to think, `hits` where it begins. */
function whole(bot: (w: World) => Input, most: number, first: [number, Input] = [0, STILL], hits = 0) {
  const w = createWorld(R), falls = [0, 0, 0, 0, 0], met = new Set<number>(), acts = new Set<string>(); if (hits) w.boss = newBoss('plough', { cols: R.cols, rows: R.rows, floor: R.floor, room: R }, hits);
  while (w.time < most && !w.boss!.won) { met.add(phaseOf(w.boss!.hits)); acts.add(actOf(w.boss!)); w.step(w.time < first[0] ? first[1] : bot(w)); for (const e of w.events) if (e.type === 'die') falls[phaseOf(w.boss!.hits)]++; w.events.length = 0; }
  return { won: w.boss!.won, seconds: w.time, falls: falls.slice(1), fell: falls.reduce((a, b) => a + b), met: [...met], acts, w };
}
const BEGINNINGS: [string, [number, Input], number, number][] = [['at once', [0, STILL], 0.3, 0], ['after waiting a little', [0.8, STILL], 0.25, 1.5], ['going right', [1.6, { ...STILL, x: 1 }], 0.3, 0], ['going left', [1.2, { ...STILL, x: -1 }], 0.35, -1.5]];
for (const [name, first, early, side] of BEGINNINGS) test(`2-7 ${name}: won by someone who has understood, without falling`, () => {
  const f = whole((w) => plough(w, early, side), 150, first); console.log(`2-7 ${name}: ${f.seconds.toFixed(1)} s`); assert.ok(f.won && f.fell === 0, `won ${f.won}, falls ${f.falls}`); assert.deepEqual(f.met, [1, 2, 3, 4]); assert.ok(f.seconds > 60 && f.seconds < 120, `${f.seconds} s`);
  for (const a of ['back', 'spin', 'push', 'jam', 'horn', 'rear', 'blow', 'charge', 'stuck', 'top']) assert.ok(f.acts.has(a), `never seen: ${a}`);
});
for (const hits of [2, 4, 6]) test(`2-7: one goes on from phase ${phaseOf(hits)}`, () => { for (const [early, side] of [[0.3, 0], [0.25, 1.5], [0.35, -1.5]]) { const f = whole((w) => plough(w, early, side), 80, [0, STILL], hits); assert.ok(f.won && f.fell === 0, `${f.seconds} s, falls ${f.falls}`); }; });
test('2-7: who hesitates and sees late falls, but wins', () => { const sum = [0, 0, 0, 0]; for (const seed of [1, 2, 3, 4, 5, 6]) { const f = whole(poor(0.25, seed), 400, [0, STILL]); console.log(`2-7 poor player ${seed}: ${f.seconds.toFixed(0)} s, falls by phase ${f.falls.join(' ')}`); assert.ok(f.won, `not won by ${seed}`); f.falls.forEach((n, i) => (sum[i] += n)); assert.ok(f.fell >= 2 && f.fell <= 20, `${f.fell} falls`); } assert.ok(sum.every((n) => n > 0), `a phase where nobody falls: ${sum}`); });
test('2-7: at the end it stands on the road, where Gaspard can get down', () => { const f = whole((w) => plough(w), 150); for (let k = 0; k < 160; k++) f.w.step(STILL); const b = f.w.boss!; assert.ok(b.won && Math.abs(b.y - 11) < 0.1 && b.x >= 5 && b.x <= 21, `${b.x},${b.y}`); const x = b.x; for (let k = 0; k < 60; k++) f.w.step(STILL); assert.ok(Math.abs(b.x - x) < 0.02); });
