import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, room, STEP, STILL, type Input } from '../src/sim/world.ts';
import { Hare } from '../src/hare/hare.ts';

const run = (w: ReturnType<typeof createWorld>, i: Partial<Input>, s: number, each?: () => void) => { for (let k = 0; k < Math.round(s / STEP); k++) { w.step({ ...STILL, ...i }); each?.(); } };
const flat = (g: string, n = 40) => room('t', ['', ''], [...Array(16).fill('.'.repeat(n)), '..@' + '.'.repeat(n - 3), ...Array(4).fill(g.repeat(n))].join('\n'));

test('he stands still, runs, stops', () => { const w = createWorld(flat('#')); run(w, {}, 0.5); assert.equal(w.me.y, 17); assert.ok(w.me.ground); run(w, { x: 1 }, 1); assert.ok(Math.abs(w.me.vx - 9.2) < 0.01); run(w, {}, 0.3); assert.equal(w.me.vx, 0); });
test('a held jump goes about three tiles up, a short one much less', () => { const h = (s: number) => { const w = createWorld(flat('#')); let top = 99; w.step(STILL); run(w, { jump: true }, s, () => { top = Math.min(top, w.me.y); }); run(w, {}, 1, () => { top = Math.min(top, w.me.y); }); return 17 - top; }; assert.ok(h(0.5) > 2.8 && h(0.5) < 3.5, `${h(0.5)}`); assert.ok(h(0.04) < 1.6, `${h(0.04)}`); });
test('he dives into snow, swims under it, bursts out higher than any jump', () => {
  const w = createWorld(flat('s')); run(w, {}, 0.1); run(w, { dive: true, x: 1, y: 1 }, 0.15); assert.ok(w.me.swim); let top = 99; run(w, { dive: true, x: 1 }, 0.3); assert.ok(w.me.swim && w.me.vx > 12);
  run(w, { dive: true, x: 0.3, y: -1 }, 0.9, () => { top = Math.min(top, w.me.y); }); assert.ok(17 - top > 4.4, `${17 - top}`); assert.ok(w.events.some((e) => e.type === 'burst'));
});
test('hard ground refuses the dive; ice too', () => { for (const g of ['#', '%']) { const w = createWorld(flat(g)); run(w, { dive: true, y: 1 }, 0.4); assert.ok(!w.me.swim); assert.equal(w.me.y, 17); } });
test('letting go under the snow always brings him back up', () => { const w = createWorld(flat('s')); run(w, {}, 0.1); run(w, { dive: true, y: 1 }, 0.15); assert.ok(w.me.swim); run(w, {}, 1.6); assert.ok(!w.me.swim); assert.ok(w.me.y <= 17.01); });
test('one dive in the air, given back by the ground', () => { const w = createWorld(flat('#')); run(w, {}, 0.05); run(w, { jump: true }, 0.2); run(w, { dive: true, x: 1 }, 0.05); assert.ok(w.me.vx > 15 && !w.me.ready); run(w, {}, 0.05); run(w, { dive: true, x: -1 }, 0.03); assert.ok(w.me.vx > 0); run(w, {}, 1); assert.ok(w.me.ready); });
test('he never ends inside the ground, whatever the hand does', () => {
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; const R = room('t', ['', ''], `
........................................
........................................
.........ssss.........####..............
........sssss.........#..#......ss......
.........sss..............#....ssss.....
..@.............==........#....ssss.....
ssss####......%%%%....#ss##...sssss.....
sssss###ssssssss%%ssss#ss##sssssssss##s.
ssssssssssss##ssssssss#ssssssssss######.
########################################`);
  for (let g = 0; g < 60; g++) { const w = createWorld(R); let stuck = 0; for (let k = 0; k < 90; k++) { const i = { x: Math.floor(r() * 3) - 1, y: Math.floor(r() * 3) - 1, jump: r() < 0.5, dive: r() < 0.6 }; for (let q = 0; q < 12; q++) { w.step(i); const m = w.me; if (!m.alive || w.done) continue; const top = m.swim ? 0.6 : 1.2, c = [w.cell(Math.floor(m.x), Math.floor(m.y - 0.05)), w.cell(Math.floor(m.x), Math.floor(m.y - top))]; assert.ok(!c.includes('#') && !c.includes('%'), `game ${g} at ${m.x.toFixed(2)},${m.y.toFixed(2)} ${m.swim}`); stuck = !m.swim && c.includes('s') ? stuck + 1 : 0; assert.ok(stuck < 24, `in snow without swimming: ${g} at ${m.x.toFixed(2)},${m.y.toFixed(2)} v ${m.vx.toFixed(1)},${m.vy.toFixed(1)}`); } } }
});
test('brambles hurt, and he comes back at the last box', () => { const w = createWorld(room('t', ['', ''], `
.............
@...M....^...
#############`)); run(w, {}, 0.05); run(w, { x: 1 }, 1.2); assert.ok(w.events.some((e) => e.type === 'box') && w.events.some((e) => e.type === 'die')); run(w, {}, 0.9); assert.ok(w.me.alive); assert.equal(w.me.x, 4.5); });
test('same keys, same journey; a copy goes on exactly like its model', () => { const R = flat('s'), a = createWorld(R); const keys = (k: number): Input => ({ x: k % 50 < 35 ? 1 : -1, y: k % 40 < 20 ? 1 : -1, jump: k % 60 < 20, dive: k % 70 < 40 }); for (let k = 0; k < 300; k++) a.step(keys(k)); const b = a.copy(); for (let k = 300; k < 700; k++) { a.step(keys(k)); b.step(keys(k)); } assert.deepEqual(a.me, b.me); });
test('no crust keeps him under: dive pressed late breaks it, so does patience', () => { const g = ['.............', '.............', '#...ccccc...#', ...Array(5).fill('#...sssss...#'), '@############'].join('\n'); for (const x of [4.4, 6.5, 8.6]) for (const f of [(t: number) => ({ y: -1 as const, dive: t > 0.8 && t < 0.9 }), () => ({}), () => ({ y: -1 as const })]) { const w = createWorld(room('t', ['', ''], g), { x, y: 6 }); w.me.swim = true; w.me.ground = false; w.me.vy = -7; for (let t = 0; t < 2 && !w.gone.size; t += STEP) w.step({ ...STILL, ...f(t) }); assert.equal(w.gone.size, 1); } });
test('running, the foot on the ground never slides forward', () => { const h = new Hare(); let x = 0, was: number[] = []; for (let i = 0; i < 600; i++) { x += 9.2 / 120; Object.assign(h.b, { x, vx: 9.2, act: 'run', walked: x }); h.step(1 / 120); const p = (h as unknown as { p: Record<string, number> }).p, f = [p.f0x, p.f1x], y = [p.f0y, p.f1y]; if (i > 200) for (const k of [0, 1]) if (y[k] > -0.03) assert.ok(f[k] <= was[k] + 1e-6); was = f; } });
