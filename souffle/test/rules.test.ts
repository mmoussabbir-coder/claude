import test from 'node:test';
import assert from 'node:assert/strict';
import { Cell, type ThingSpec } from '../src/core/types.ts';
import { createSim } from '../src/sim/index.ts';
import { dice, go, happened, inside, press, room, start, turn, until } from './kit.ts';

const W = (w: number, h: number, rows: Record<number, string> = {}): string[] => Array.from({ length: h }, (_, r) => {
  const line = rows[r] ?? '';
  const edge = r === 0 || r === h - 1;
  return (edge ? '#'.repeat(w) : '#' + '.'.repeat(w - 2) + '#').split('').map((c, i) => (line[i] && line[i] !== ' ' ? line[i] : c)).join('');
});
const near = (a: number, b: number, by: number, what = '') => assert.ok(Math.abs(a - b) <= by, `${what} ${a} is not ${b} ± ${by}`);

test('stands, runs and stops', () => {
  const s = start(W(40, 8), [], { start: { x: 2, y: 6 } });
  assert.ok(s.me.grounded); near(s.me.y + s.me.hh, 7, 1e-3); near(s.me.hh, 0.56, 1e-3);
  go(s, press(1), 1); near(s.me.vx, 7.4, 0.01);
  go(s, press(), 0.2); assert.equal(s.me.vx, 0);
});

test('jump: height, short tap, memory and the step after the edge', () => {
  const high = (hold: number) => { const s = start(W(20, 12), [], { start: { x: 5, y: 10 } }); const y = s.me.y; let top = y; go(s, press(0, 0, true), hold, (q) => { top = Math.min(top, q.me.y); }); go(s, press(), 1, (q) => { top = Math.min(top, q.me.y); }); return y - top; };
  assert.ok(high(0.5) > 3.05); assert.ok(high(0.02) < 1.7);
  // asked just before landing
  const s = start(W(20, 12), [], { start: { x: 5, y: 10 } });
  go(s, press(0, 0, true), 0.05); until(s, press(), (q) => q.me.vy > 0 && q.me.y + q.me.hh > 10.2);
  s.step(press(0, 0, true)); assert.ok(!s.me.grounded); s.events.length = 0;
  go(s, press(0, 0, true), 0.12); assert.equal(happened(s, 'jump'), 1);
  // asked just after the edge
  const e = start(W(30, 12, { 6: '########' }), [], { start: { x: 3, y: 5 } });
  assert.ok(until(e, press(1), (q) => !q.me.grounded)); go(e, press(1), 0.07); e.step(press(1, 0, true)); assert.ok(e.me.vy < -10);
});

test('a corner over her head is forgiven', () => {
  const s = start(W(20, 12, { 7: '#####' }), [], { start: { x: 6, y: 10 } });
  s.me.x = 5.2; const y = s.me.y; let top = y;
  go(s, press(0, 0, true), 0.6, (q) => { top = Math.min(top, q.me.y); }); assert.ok(y - top > 3, String(y - top));
});

test('hot holds brick and glass, not iron; creeps down; cold lets go', () => {
  for (const [k, holds] of [['#', true], ['=', true], ['I', false], ['|', true]] as const) {
    const s = start(W(12, 20, Object.fromEntries(Array.from({ length: 18 }, (_, r) => [r + 1, `....${k}`.replace(/\./g, ' ')]))), [], { start: { x: 6, y: 9 } });
    const s2 = createSim(s.room, { x: 6, y: 5 });
    go(s2, press(-1), 0.7);
    assert.equal(s2.me.cling !== null, holds, k);
    if (holds) { const y = s2.me.y; go(s2, press(), 1.2); assert.ok(s2.me.cling === 'left' && s2.me.y > y + 0.3 && s2.me.y < y + 2); turn(s2); assert.equal(s2.me.cling, null); }
  }
});

test('ceiling: with up held she takes it, stays, creeps, and stops at its lip', () => {
  const s = start(W(20, 8, { 3: '   ######' }), [], { start: { x: 6, y: 6 } });
  assert.ok(until(s, press(0, -1, true), (q) => q.me.cling === 'up'));
  go(s, press(), 1); assert.equal(s.me.cling, 'up'); near(s.me.y - s.me.hh, 4, 0.01);
  go(s, press(1), 3); assert.equal(s.me.cling, 'up'); assert.ok(s.me.x > 8.5);
  s.step(press(0, 0, true)); go(s, press(), 0.5); assert.ok(s.me.grounded);
});

function onWall(things: ThingSpec[] = []) {
  const s = createSim(room(W(50, 40), things, { start: { x: 1, y: 20 } }));
  assert.ok(until(s, press(-1), (q) => q.me.cling === 'left')); go(s, press(), 0.05);
  return s;
}
test('the stretch resists, and the sling flies where she was pulled, stronger when pulled more', () => {
  const speeds: number[] = [];
  for (const t of [0.06, 0.12, 0.2, 0.45]) {
    const s = onWall(), x = s.me.x, y = s.me.y;
    go(s, press(1, -1), t); assert.ok(s.me.anchor !== null && s.me.pull > 0); near(Math.hypot(s.me.x - x, s.me.y - y) / 2.6, s.me.pull, 0.01);
    s.step(press()); assert.equal(s.me.anchor, null); assert.equal(happened(s, 'sling'), 1);
    near(Math.atan2(-s.me.vy, s.me.vx), Math.PI / 4, 0.03); speeds.push(Math.hypot(s.me.vx, s.me.vy));
  }
  for (let k = 1; k < 4; k++) assert.ok(speeds[k] > speeds[k - 1] + 0.5, String(speeds));
  near(speeds[3], 20.5, 0.4);
});
test('two keys let go one after the other keep the diagonal; pushing into the wall cancels', () => {
  const s = onWall(); go(s, press(1, -1), 0.4); go(s, press(0, -1), 0.04); s.step(press()); near(Math.atan2(-s.me.vy, s.me.vx), Math.PI / 4, 0.1);
  const c = onWall(), x = c.me.x; go(c, press(1), 0.3); go(c, press(-1), 0.4); assert.equal(c.me.cling, 'left'); assert.equal(c.me.anchor, null); near(c.me.x, x, 0.02); assert.equal(happened(c, 'sling'), 0);
});
test('turned cold while pulled, she flies cold and keeps the speed', () => {
  const s = onWall(); go(s, press(1, -1), 0.45); s.step(press(1, -1, false, true)); assert.equal(s.me.heat, 'cold'); assert.ok(Math.hypot(s.me.vx, s.me.vy) > 20);
  const v = s.me.vx; go(s, press(1), 0.5); assert.ok(s.me.vx > v - 0.5);
});
test('the sling bends a little towards a lamp', () => {
  const s = onWall([{ kind: 'lamp', x: 9.9, y: 10.5, len: 3 }]); go(s, press(1, -1), 0.45); s.step(press());
  const a = Math.atan2(-s.me.vy, s.me.vx); assert.ok(a > Math.PI / 4 + 0.03 && a < Math.PI / 4 + 0.21, String(a));
  assert.ok(until(s, press(), (q) => q.me.hangsOn >= 0, 1.5));
});
test('wall jump goes away from the wall and up', () => { const s = onWall(); s.step(press(0, 0, true)); assert.ok(s.me.vx > 7 && s.me.vy < -15); });
test('she catches the wall she just knocked against by turning hot', () => {
  const s = createSim(room(W(20, 20), [], { start: { x: 14, y: 6 } })); turn(s); s.me.vx = 14; assert.ok(until(s, press(), (q) => q.me.vx < 0)); go(s, press(), 0.05); turn(s); assert.equal(s.me.cling, 'right');
});

test('hot changes to cold and back without a hitch in speed', () => {
  const s = start(W(60, 8), [], { start: { x: 2, y: 6 } }); go(s, press(1), 0.5); const v = s.me.vx; s.step(press(1, 0, false, true)); assert.equal(s.me.heat, 'cold'); near(s.me.vx, v, 0.3); near(s.me.y + s.me.hh, 7, 1e-3);
});
test('a gap one tile high: cold slides in, hot does not, and turning hot inside only squashes her', () => {
  const map = W(30, 8, { 1: ' '.repeat(10) + '##########', 2: ' '.repeat(10) + '##########', 3: ' '.repeat(10) + '##########', 4: ' '.repeat(10) + '##########', 5: ' '.repeat(10) + '##########' });
  const hot = start(map, [], { start: { x: 3, y: 6 } }); go(hot, press(1), 2); assert.ok(hot.me.x < 10);
  const s = start(map, [], { start: { x: 3, y: 6 } }); go(s, press(1), 0.5); turn(s, press(1)); assert.ok(until(s, press(1), (q) => q.me.x > 14));
  turn(s); go(s, press(), 0.3); assert.ok(!inside(s)); assert.ok(s.me.squashed && s.me.hh < 0.5);
  assert.ok(until(s, press(1), (q) => q.me.x > 21, 4)); go(s, press(), 0.2); near(s.me.hh, 0.56, 1e-3);
});

test('cold slides far; slopes turn height into speed, and speed into height', () => {
  const s = start(W(120, 6), [], { start: { x: 2, y: 4 } }, true); s.p.gs = 16; const x = s.me.x; go(s, press(), 3); assert.ok(s.me.x - x > 35);
  const down = start(W(50, 9, { 4: '#####\\', 5: '######\\', 6: '#######\\', 7: '########\\' }), [], { start: { x: 3, y: 3 } }, true);
  assert.ok(until(down, press(1), (q) => q.me.x > 12)); near(down.p.gs, 21, 1.2);
  const up = start(W(50, 14, { 12: ' '.repeat(20) + '/' + '#'.repeat(20), 11: ' '.repeat(21) + '/' + '#'.repeat(19), 10: ' '.repeat(22) + '/' }), [], { start: { x: 15, y: 12 } }, true);
  up.p.gs = 20; let flew = false; until(up, press(1), (q) => { if (!q.me.grounded && q.me.vy < -5) flew = true; return flew; }, 2); assert.ok(flew, 'she flies off the ramp');
});
test('hot walks up and down slopes without leaving the ground', () => {
  const s = start(W(30, 10, { 8: '       /##\\', 7: '        /\\' }), [], { start: { x: 3, y: 8 } });
  let air = 0; go(s, press(1), 3, (q) => { if (!q.me.grounded) air++; }); assert.ok(s.me.x > 15); assert.equal(air, 0);
});

test('panes: only cold and fast', () => {
  const rows = Object.fromEntries([3, 4, 5, 6].map((r) => [r, ' '.repeat(12) + '|'])), top = Object.fromEntries([1, 2].map((r) => [r, ' '.repeat(12) + '#']));
  const make = (cold: boolean, v: number) => { const s = start(W(30, 8, { ...rows, ...top }), [], { start: { x: 9, y: 6 } }, cold); s.p.gs = v; s.me.vx = v; go(s, press(1), 0.6); return s; };
  const slow = make(true, 7); assert.ok(slow.me.x < 12.5); assert.equal(slow.cellsVersion, 1);
  const hot = make(false, 20); assert.ok(hot.me.x < 12.5); assert.equal(happened(hot, 'paneBreak'), 0);
  const fast = make(true, 14); assert.ok(fast.me.x > 13); assert.equal(happened(fast, 'paneBreak'), 1); for (const r of [3, 4, 5, 6]) assert.equal(fast.at(12, r), Cell.Air);
  const jump = start(W(12, 12, { 6: ' ----------' }), [], { start: { x: 5, y: 5 } }, true); go(jump, press(0, 0, true), 0.3); go(jump, press(), 1); assert.ok(jump.me.y > 8);
});

test('grates: hot passes, cold stands, and cold inside is not caught', () => {
  const map = W(12, 12, { 6: ' %%%%%%%%%%' });
  const hot = start(map, [], { start: { x: 5, y: 4 } }); go(hot, press(), 2); assert.ok(hot.me.y > 8); assert.ok(happened(hot, 'ooze') === 1);
  const cold = createSim(room(map, [], { start: { x: 5, y: 4 } })); turn(cold); go(cold, press(), 1); assert.ok(cold.me.grounded); near(cold.me.y + cold.me.hh, 6, 1e-3);
  const mid = createSim(room(map, [], { start: { x: 5, y: 4 } })); until(mid, press(), (q) => q.me.y > 6.3); turn(mid); assert.ok(!inside(mid)); go(mid, press(), 0.8); assert.ok(mid.me.y > 8);
  // up through it
  const up = createSim(room(map, [], { start: { x: 5, y: 10 } })); go(up, press(), 0.2); let y = 99; go(up, press(0, -1, true), 0.9, (q) => { y = Math.min(y, q.me.y); }); assert.ok(y < 6.9, String(y));
});

test('water: hot dies, cold sinks and walks, fast cold skips', () => {
  const water = Object.fromEntries([6, 7, 8].map((r) => [r, ' ' + ' '.repeat(5) + '~'.repeat(52)]));
  const map = W(60, 10, { ...water, 9: '' }).map((l, r) => (r >= 6 && r < 9 ? '######' + l.slice(6) : l));
  const hot = start(map, [], { start: { x: 3, y: 5 } }); until(hot, press(1), (q) => !q.me.alive); assert.equal(happened(hot, 'shock'), 1);
  const slow = start(map, [], { start: { x: 3, y: 5 } }, true); go(slow, press(1), 3); assert.ok(slow.me.alive && slow.me.inWater && slow.me.grounded); near(slow.me.vx, 4.4, 0.1);
  const fast = start(map, [], { start: { x: 3, y: 5 } }, true); fast.p.gs = 18; go(fast, press(1), 1.2); assert.ok(happened(fast, 'skip') >= 3); assert.ok(fast.me.x > 20 && fast.me.y < 6);
  turn(slow); go(slow, press(), 0.1); assert.ok(!slow.me.alive, 'hot under water');
  // the hand changes its mind in time
  const late = createSim(room(map, [], { start: { x: 20, y: 2 } })); until(late, press(), (q) => q.p.shockT > 0); turn(late); go(late, press(), 0.5); assert.ok(late.me.alive);
});

test('falls: hot splats, cold breaks from 7, warned; sand and slopes save her', () => {
  const drop = (h: number, cold: boolean, ground = '') => { const s = createSim(room(W(20, 24, { 22: ground }), [], { start: { x: 5.5, y: 23 - (ground ? 1 : 0) - h - 0.42 } })); if (cold) turn(s); let danger = 0; until(s, press(), (q) => { danger = Math.max(danger, q.me.danger); return q.me.grounded || !q.me.alive; }); return { s, danger }; };
  const hot = drop(20, false); assert.ok(hot.s.me.alive); assert.equal(happened(hot.s, 'splat'), 1);
  assert.ok(drop(6.4, true).s.me.alive); assert.ok(drop(6.4, true).danger < 0.5);
  const dead = drop(7.2, true); assert.ok(!dead.s.me.alive); assert.equal(happened(dead.s, 'shatter'), 1); assert.ok(dead.danger > 0.9);
  assert.equal(drop(3, true).danger, 0);
  assert.ok(drop(15, true, ' ::::::::::').s.me.alive);
  const slope = createSim(room(W(30, 24, { 22: ' \\', 21: '\\' }), [], { start: { x: 1.5, y: 8 } })); turn(slope); until(slope, press(), (q) => q.me.grounded); assert.ok(slope.me.alive && slope.p.gs > 10);
});

test('back in under 0.7 s, at the last brazier, in a mended room', () => {
  const s = start(W(30, 10, { 9: '####################~~~~~~~~~#', 6: ' '.repeat(10) + '-----' }), [{ kind: 'brazier', x: 8, y: 8 }, { kind: 'gather', x: 9, y: 8, color: 0x123456 }], { start: { x: 3, y: 8 } });
  go(s, press(1), 1); assert.equal(happened(s, 'brazier'), 1); assert.equal(happened(s, 'gather'), 1); assert.deepEqual(s.me.tints, [0x123456]);
  s.breakPane(11, 6, 12); assert.equal(s.at(11, 6), Cell.Air);
  assert.ok(until(s, press(1), (q) => !q.me.alive, 4)); const t = s.time; assert.ok(until(s, press(), (q) => q.me.alive)); assert.ok(s.time - t < 0.7);
  near(s.me.x, 8.5, 0.01); assert.equal(s.me.heat, 'hot'); assert.equal(s.at(11, 6), Cell.PaneH); assert.equal(happened(s, 'reborn'), 1); assert.equal(s.things[1].on, true);
});

test('embers make her hot, sand is slow and melts under her from chapter 5', () => {
  const s = start(W(30, 8, { 6: ' '.repeat(10) + '***' }), [], { start: { x: 3, y: 6 } }, true); s.p.gs = 9; go(s, press(1), 1.5); assert.equal(s.me.heat, 'hot');
  const sand = (chapter: number) => { const q = start(W(40, 8, { 7: '::::::::::::::::::::::::::::::::::::::::' }), [], { start: { x: 3, y: 6 }, chapter }); go(q, press(1), 1); return q; };
  const soft = sand(1), glass = sand(5); assert.equal(soft.at(4, 7), Cell.Sand); assert.equal(glass.at(4, 7), Cell.Fused); near(soft.me.vx, 3.7, 0.1); assert.ok(glass.me.x > soft.me.x + 0.5);
});

test('light: hot lets it through, cold sends it where she looks, and the door answers', () => {
  const things: ThingSpec[] = [{ kind: 'beam', x: 1, y: 8, dir: 'right' }, { kind: 'receiver', id: 'eye', x: 10, y: 2 }, { kind: 'door', x: 15, y: 1, w: 1, h: 8, needs: 'eye' }];
  const s = start(W(24, 10), things, { start: { x: 10, y: 8 } });
  go(s, press(), 0.5); assert.equal(s.things[0].data.bent, false); assert.equal(s.things[1].on, false); near((s.things[0].data.segs as number[])[2], 15, 1e-6);
  turn(s); go(s, press(0, -1), 0.4); assert.equal(s.things[0].data.bent, true); assert.equal(s.things[1].on, true, 'the eye wakes'); assert.equal(happened(s, 'receiverOn'), 1);
  go(s, press(), 1); assert.equal(s.things[2].data.open, 1); assert.ok(s.things[1].on, 'it stays where she put it'); assert.equal(s.boxes[0].on, false);
  turn(s); go(s, press(), 1.5); assert.equal(s.things[2].data.open, 0);
  // glass lets it through, brick doesn't, a corner between two bricks doesn't either
  const ray = (wall: string) => { const q = start(W(24, 6, { 3: ' '.repeat(12) + wall }), [{ kind: 'beam', x: 1, y: 3, dir: 'right' }], { start: { x: 4, y: 1 } }); go(q, press(), 0.1); return (q.things[0].data.segs as number[])[2]; };
  assert.equal(ray('#'), 12); assert.equal(ray('='), 23); assert.equal(ray('|'), 23); assert.equal(ray('/'), 12.5);
});
test('light aims in diagonals without moving her', () => {
  const s = start(W(24, 14), [{ kind: 'beam', x: 1, y: 12, dir: 'right' }], { start: { x: 6, y: 12 } }, true); const x = s.me.x; go(s, press(1, -1), 0.5); near(s.me.x, x, 0.05); go(s, press(0, -1), 0.03); go(s, press(), 0.2);
  near(s.me.lookX, Math.SQRT1_2, 1e-6); near(s.me.lookY, -Math.SQRT1_2, 1e-6);
});

test('air lifts her hot, not cold', () => {
  const things: ThingSpec[] = [{ kind: 'draught', x: 4, y: 3, w: 4, h: 13, speed: 7 }];
  const hot = start(W(14, 18), things, { start: { x: 5, y: 16 } }); go(hot, press(), 4); assert.ok(hot.me.y < 4.5 && hot.me.puff > 0.9, String(hot.me.y)); const y = hot.me.y; let least = 99, most = 0; go(hot, press(), 2, (q) => { least = Math.min(least, q.me.y); most = Math.max(most, q.me.y); }); assert.ok(most - least < 1.2, `she bobs ${least} ${most} ${y}`);
  const cold = start(W(14, 18), things, { start: { x: 5, y: 16 } }, true); go(cold, press(), 2); assert.ok(cold.me.grounded);
});

test('the lamp swings with her, and gives back its speed', () => {
  const s = createSim(room(W(40, 20), [{ kind: 'lamp', x: 14, y: 1, len: 4 }], { start: { x: 10, y: 4 } })); s.me.vx = 12; s.me.vy = -3; s.me.flung = true;
  assert.ok(until(s, press(), (q) => q.me.hangsOn === 0, 1)); assert.ok(Math.abs(s.p.mode - 3) < 1e-9);
  assert.ok(until(s, press(1), (q) => q.things[0].a > 0.7, 4)); const v = Math.hypot(s.me.vx, s.me.vy); s.step(press(1, 0, true)); assert.equal(s.me.hangsOn, -1); assert.ok(s.me.vy < -9); assert.ok(s.me.vx > 0 && v > 0);
});

test('carts carry her, belts carry her hot, and nothing crushes her', () => {
  const s = start(W(30, 12), [{ kind: 'cart', x: 4, y: 8, w: 3, h: 0.5, path: [[20, 8]], speed: 5, wait: 0.2 }], { start: { x: 5, y: 7 } }); go(s, press(), 3); assert.ok(s.me.x > 14 && s.me.grounded, String(s.me.x));
  const b = start(W(30, 12), [{ kind: 'conveyor', x: 3, y: 11, w: 20, speed: 4 }], { start: { x: 5, y: 10 } }); let x = b.me.x; go(b, press(), 1); near(b.me.x - x, 4, 0.1);
  const c = start(W(30, 12), [{ kind: 'conveyor', x: 3, y: 11, w: 20, speed: 4 }], { start: { x: 5, y: 10 } }, true); x = c.me.x; go(c, press(), 1); assert.ok(c.me.x - x < 1);
  const p = start(W(30, 12), [{ kind: 'cart', x: 4, y: 3, w: 3, h: 1, path: [[4, 10]], speed: 6 }], { start: { x: 5, y: 10 } }); go(p, press(), 4, (q) => assert.ok(!inside(q))); assert.ok(p.me.alive);
  const up = start(W(30, 14), [{ kind: 'cart', x: 4, y: 10, w: 3, h: 0.5, path: [[4, 4]], speed: 8, matter: 'brick' }], { start: { x: 5, y: 9 } }); assert.ok(until(up, press(), (q) => q.p.liftY < -6)); up.step(press(0, 0, true)); assert.ok(up.me.vy < -22, 'the jump takes the cart’s speed');
});

test('exits open the next room and keep what she had', () => {
  const map = W(20, 8).map((l, r) => (r === 5 || r === 6 ? l.slice(0, -1) + '.' : l));
  const s = start(map, [], { start: { x: 14, y: 6 }, exits: [{ side: 'right', from: 5, to: 6, room: 'next', at: { x: 1, y: 6 } }] }); assert.ok(until(s, press(1), (q) => q.leaving !== null, 2)); assert.equal(s.leaving!.room, 'next'); assert.equal(happened(s, 'exit'), 1);
  const n = createSim(room(W(20, 8)), s.leaving!.at, { from: s }); near(n.me.vx, 7.4, 0.1); near(n.me.y + n.me.hh, 7, 0.01);
});

test('nothing at full speed goes through a wall, a pane or a corner', () => {
  const rand = dice(7);
  for (let k = 0; k < 1500; k++) {
    const map = W(16, 16, { 5: ' '.repeat(5) + '|', 6: ' '.repeat(5) + '|' + ' '.repeat(4) + '#', 7: '   ---' + ' '.repeat(3) + '#', 11: '    /\\  %%' }), s = createSim(room(map, [], { start: { x: 8, y: 9 } }));
    const hot = rand() < 0.5; if (!hot) turn(s);
    const a = rand() * 7, v = 27; s.me.vx = Math.cos(a) * v; s.me.vy = Math.sin(a) * v;
    for (let n = 0; n < 90; n++) { const x = s.me.x, y = s.me.y; s.step(press(Math.sign(s.me.vx))); if (!s.me.alive) break; assert.ok(!inside(s), `inside at ${k}`); assert.ok(s.me.x > 1 && s.me.x < 15 && s.me.y > 1 && s.me.y < 15); if (hot) assert.ok(!(x < 5.5 && s.me.x > 5.5 && y > 5 && y < 7), 'through the pane'); }
  }
});

test('the same hand makes the same night', () => {
  const play = () => { const r = dice(3), s = start(W(40, 14, { 6: '     ====   %%%   ---  |  ###', 12: '              /##\\   ~~~~~' }), [{ kind: 'lamp', x: 20, y: 1, len: 3 }, { kind: 'cart', x: 8, y: 9, path: [[20, 9]] }], { start: { x: 2, y: 5 } }); const i = press(); let sum = ''; for (let k = 0; k < 6000; k++) { if (r() < 0.07) { i.x = Math.floor(r() * 3) - 1; i.y = Math.floor(r() * 3) - 1; i.jump = r() < 0.5; i.turn = r() < 0.2; } s.step(i); if (k % 100 === 0) sum += `${s.me.x},${s.me.y},${s.things[1].x};`; } return sum; };
  assert.equal(play(), play());
});
