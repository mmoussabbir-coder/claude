// Hortense: that she can be beaten by whoever understands her, that each of her four ways is really played, and what she costs someone who does not.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROOMS } from '../src/rooms/index.ts';
import { newBoss } from '../src/sim/boss/index.ts';
import { way } from '../src/sim/boss/owl.ts';
import { createWorld, STEP, STILL, type Input, type World } from '../src/sim/world.ts';
import { owl, poor } from './bots/owl.ts';

const R = ROOMS.find((r) => r.id === '3-7')!;
const BEGIN: [string, Partial<Input>, number][] = [['at once', {}, 0], ['wait a little', {}, 0.7], ['go right', { x: 1 }, 1], ['go right, jumping', { x: 1, jump: true }, 1.6], ['go left', { x: -1 }, 0.8], ['jump on the spot', { jump: true }, 1.1]];
function play(bot: (w: World) => Input, most: number, begin: Partial<Input> = {}, wait = 0, from = 0) {
  const w = createWorld(R); if (from) w.boss = newBoss('owl', { cols: R.cols, rows: R.rows, floor: R.floor, room: R }, from); const falls = [0, 0, 0, 0], ways = new Set<number>(), states = new Set<string>();
  while (w.time < most && !w.boss!.won) { w.step(w.time < wait ? { ...STILL, ...begin } : bot(w)); const b = w.boss!; if (!b.won) ways.add(way(b)); states.add(b.state); for (const e of w.events) if (e.type === 'die') falls[way(b)]++; w.events.length = 0; }
  return { won: w.boss!.won, seconds: w.time, falls, all: falls.reduce((a, b) => a + b), ways: [...ways].sort().join(''), states, w };
}
test('won without a fall, through her four ways, from several beginnings', () => {
  let clean = 0; for (const [name, i, wait] of BEGIN) { const f = play(owl, 150, i, wait); console.log(`  ${name}: ${f.seconds.toFixed(1)} s, falls ${f.falls.join(' ')}`); assert.ok(f.won, name); assert.equal(f.ways, '0123'); if (!f.all) { clean++; assert.ok(f.seconds > 50 && f.seconds < 120, `${name}: ${f.seconds}`); for (const s of ['stuck', 'dazed', 'volley', 'pant', 'beat', 'hang', 'eyes']) assert.ok(f.states.has(s), `${name}: never ${s}`); } }
  assert.ok(clean >= 3, `only ${clean} without a fall`);
});
test('taken up again after a fall at any blow, it can be finished', () => { for (let from = 1; from < 7; from++) { const f = play(owl, 120, {}, 0, from); assert.ok(f.won && f.all <= 1, `from ${from}: ${JSON.stringify([f.won, f.seconds, f.falls])}`); } });
test('who is late and hesitates falls a few times in each way, and gets there', () => {
  const sum = [0, 0, 0, 0]; let won = 0, time = 0; const N = 8; for (let n = 0; n < N; n++) { const f = play(poor(n * 3 + 1), 400); f.falls.forEach((v, i) => (sum[i] += v)); won += f.won ? 1 : 0; time += f.seconds; }
  console.log(`  poor player: ${won}/${N} won, ${(time / N).toFixed(0)} s on average, falls per fight by eye ${(sum[0] / N).toFixed(1)}, by ear ${(sum[1] / N).toFixed(1)}, by wing ${(sum[2] / N).toFixed(1)}, by night ${(sum[3] / N).toFixed(1)}`); assert.ok(won >= N - 2, `${won} of ${N}`); assert.ok(sum[0] && sum[2] && sum[3], sum.join(' '));
});
test('when it is over she lands beside him, the snow and the light are back', () => {
  const f = play(owl, 150), w = f.w; for (let k = 0; k < 4 / STEP; k++) w.step(STILL); const b = w.boss!; assert.ok(b.won && w.me.alive && Math.abs(b.x - w.me.x) > 1.8 && Math.abs(b.x - w.me.x) < 4.5, `${b.x} ${w.me.x}`); assert.ok(Math.abs(b.y - 7.7) < 0.1 && !b.m.dark); assert.equal(w.cell(13, 9), 's');
});
