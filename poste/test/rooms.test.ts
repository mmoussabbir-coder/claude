import test from 'node:test';
import assert from 'node:assert/strict';
import { ROOMS, WORDS } from '../src/rooms/ch1.ts';
import { solve, replay } from '../src/sim/solve.ts';
import { createWorld } from '../src/sim/world.ts';

for (const R of ROOMS) {
  test(`${R.id} ${R.name[0]}: drawn straight, a box to start from, a way out`, () => {
    for (const l of R.map) assert.equal(l.length, R.cols); assert.ok(R.things.some((t) => t.kind === 'box'));
    for (const t of R.things) if (t.kind === 'box') assert.ok('#s%='.includes(R.map[t.y][Math.floor(t.x)]), `box in the air at ${t.x},${t.y}`);
    const s = solve(R); assert.ok(s.ok, `no way, reached ${s.far.toFixed(1)} of ${R.cols} after ${s.looked}`); console.log(`${R.id}: ${s.seconds.toFixed(1)} s, ${s.looked} tries`);
    const w = createWorld(R); for (const k of replay(s.keys)) w.step(k); assert.ok(w.done, 'the way found can be walked again');
  });
  for (const l of R.things.filter((t) => t.kind === 'letter')) test(`${R.id}: the letter can be taken`, () => { const s = solve(R, { reach: (w) => w.carrying.includes(l.id) || w.taken.has(l.id), to: l }); assert.ok(s.ok, `letter out of reach, ${s.looked}`); });
  if (R.things.filter((t) => t.kind === 'box').length > 1) for (const b of R.things.filter((t) => t.kind === 'box').slice(1)) test(`${R.id}: one can go on from the box at ${b.x}`, () => { assert.ok(solve(R, { from: { x: b.x, y: b.y } }).ok); });
}
test('every thought belongs to a room', () => { for (const w of WORDS) assert.ok(ROOMS.some((r) => r.id === w.room)); });
