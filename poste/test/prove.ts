// Proof that a room can be done: the way is looked for with the hand's own inputs, then walked again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROOMS } from '../src/rooms/index.ts';
import { solve, replay } from '../src/sim/solve.ts';
import { createWorld } from '../src/sim/world.ts';

const MOST = 1_800_000;
export function prove(...ids: string[]): void {
  for (const id of ids) {
    const R = ROOMS.find((r) => r.id === id)!, boxes = R.things.filter((t) => t.kind === 'box');
    test(`${id} ${R.name[0]}: drawn straight, boxes on the ground`, () => { for (const l of R.map) assert.equal(l.length, R.cols); assert.ok(R.boss || id === '4-6' || boxes.length); for (const t of boxes) assert.ok('#s%='.includes(R.map[t.y][Math.floor(t.x)]), `box in the air at ${t.x},${t.y}`); });
    if (R.boss) continue;
    test(`${id}: a way out`, () => { const s = solve(R, { most: MOST }); assert.ok(s.ok, `no way, reached ${s.far.toFixed(1)} of ${R.cols} after ${s.looked}`); console.log(`${id}: ${s.seconds.toFixed(1)} s, ${s.looked} tries`); const w = createWorld(R); for (const k of replay(s.keys)) w.step(k); assert.ok(w.done, 'the way found can be walked again'); });
    for (const l of R.things.filter((t) => t.kind === 'letter')) test(`${id}: the letter can be taken`, () => { const s = solve(R, { reach: (w) => w.carrying.includes(l.id) || w.taken.has(l.id), to: l, most: MOST }); assert.ok(s.ok, `letter out of reach, ${s.looked}`); });
    for (const b of boxes.slice(1)) test(`${id}: one can go on from the box at ${b.x}`, () => { const s = solve(R, { from: { x: b.x, y: b.y }, most: MOST }); assert.ok(s.ok, `reached ${s.far.toFixed(1)}, ${s.looked}`); });
  }
}
