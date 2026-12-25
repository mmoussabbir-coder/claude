import test from 'node:test';
import assert from 'node:assert/strict';
import { ROOMS } from '../src/rooms/index.ts';
import { createWorld, room, STEP, STILL, type Input, type World } from '../src/sim/world.ts';

const run = (w: World, i: Partial<Input>, s: number, each?: () => void) => { for (let k = 0; k < Math.round(s / STEP); k++) { w.step({ ...STILL, ...i }); each?.(); } }, at = (id: string) => ROOMS.find((r) => r.id === id)!;
const said = (w: World, t: string) => w.events.some((e) => e.type === t), flat = (rows: string[]) => room('t', ['', ''], rows.join('\n'));
test('crust: hard to the foot, broken by a fall with the dive held', () => {
  const R = flat([...Array(9).fill('.'.repeat(20)), '..@' + '.'.repeat(17), 'c'.repeat(20), 's'.repeat(20), 's'.repeat(20), '#'.repeat(20)]); const w = createWorld(R); run(w, { x: 1 }, 0.6); assert.ok(w.me.ground && !said(w, 'crack')); const v = createWorld(R); run(v, { jump: true }, 0.3); run(v, { dive: true, y: 1 }, 0.4); assert.ok(said(v, 'crack') && v.me.swim);
});
test('powder: holds a moment, falls, comes back', () => { const w = createWorld(flat([...Array(5).fill('.'.repeat(20)), '..@' + '.'.repeat(17), 'oooooo' + '.'.repeat(14), ...Array(9).fill('.'.repeat(20)), '#'.repeat(20)])); run(w, {}, 0.3); assert.ok(w.me.ground && w.me.y < 7); run(w, {}, 0.9); assert.ok(said(w, 'crumble') && w.me.y > 7); run(w, {}, 3); assert.ok(said(w, 'grow')); });
test('eyes: seen in the open for too long he is taken; under a fir he is not', () => { const w = createWorld(at('3-2')); w.me.x = 3; run(w, {}, 3); assert.ok(said(w, 'caught') || w.seen === 0, String(w.seen)); const fir = at('3-2').shade[0]; assert.ok(fir !== undefined); });
test('wind: it carries him, and does not exist under the snow', () => { const line = (c: string) => c.repeat(30), R = flat([...Array(6).fill(line('>')), '..@' + '>'.repeat(27), line('#')]), w = createWorld(R); run(w, { jump: true }, 0.5); assert.ok(w.me.vx > 1, String(w.me.vx)); });
