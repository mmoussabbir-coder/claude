// What is true of every adversary.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROOMS } from '../src/rooms/index.ts';
import { createWorld, STEP, STILL } from '../src/sim/world.ts';
for (const R of ROOMS.filter((r) => r.boss)) {
  test(`${R.id} ${R.boss}: who does nothing falls, and nobody leaves before the end`, () => { const w = createWorld(R); let fell = 0; for (let k = 0; k < 25 / STEP; k++) { w.step(STILL); for (const e of w.events) if (e.type === 'die') fell++; w.events.length = 0; } assert.ok(fell > 0, 'he can wait there for ever'); const v = createWorld(R); for (let k = 0; k < 6 / STEP; k++) { v.step({ ...STILL, x: 1 }); if (v.boss?.won) break; } assert.ok(!v.done); });
  test(`${R.id} ${R.boss}: a copy of the world goes on exactly like the first`, () => { const w = createWorld(R); const keys = (k: number) => ({ x: Math.sin(k / 70), y: Math.cos(k / 45), jump: k % 90 < 20, dive: k % 130 > 50 }); for (let k = 0; k < 900; k++) w.step(keys(k)); const c = w.copy(); for (let k = 900; k < 2100; k++) { w.step(keys(k)); c.step(keys(k)); } assert.deepEqual([c.me.x, c.me.y, c.me.alive, c.boss], [w.me.x, w.me.y, w.me.alive, w.boss]); });
}
