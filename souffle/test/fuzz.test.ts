import test from 'node:test';
import assert from 'node:assert/strict';
import type { Input, ThingSpec } from '../src/core/types.ts';
import { createSim } from '../src/sim/index.ts';
import { dice, inside, room } from './kit.ts';

/** A room made of anything, anywhere. */
function wild(rand: () => number, chapter: number) {
  const w = 24 + Math.floor(rand() * 20), h = 14 + Math.floor(rand() * 10), kinds = '######===II%%%||--~~~~**::://\\\\';
  const fill = 0.08 + rand() * 0.25;
  const map = Array.from({ length: h }, (_, r) => Array.from({ length: w }, (_, c) => (r === 0 || r === h - 1 || c === 0 || c === w - 1 ? (rand() < 0.8 ? '#' : 'I') : rand() < fill ? kinds[Math.floor(rand() * kinds.length)] : '.')).join(''));
  const n = (a: number, b: number) => a + Math.floor(rand() * (b - a));
  const things: ThingSpec[] = [
    { kind: 'brazier', x: n(2, w - 2), y: n(2, h - 2) },
    { kind: 'lamp', x: n(3, w - 3), y: 1, len: 2 + rand() * 3 },
    { kind: 'draught', x: n(1, w - 6), y: 2, w: 3, h: h - 4, dir: rand() < 0.5 ? 'up' : 'right', period: 3 },
    { kind: 'conveyor', x: n(1, w - 8), y: h - 1, w: 6, speed: rand() * 12 - 6 },
    { kind: 'cart', x: n(2, w - 6), y: n(3, h - 4), w: 3, h: 0.5 + rand(), path: [[n(2, w - 6), n(3, h - 4)], [n(2, w - 6), n(3, h - 4)]], speed: 1 + rand() * 9, matter: rand() < 0.5 ? 'brick' : 'iron', loop: rand() < 0.5 },
    { kind: 'beam', x: 1, y: n(2, h - 2), dir: 'right' }, { kind: 'receiver', id: 'eye', x: n(2, w - 2), y: n(2, h - 2) },
    { kind: 'door', x: n(2, w - 2), y: n(2, h - 5), w: 1, h: 3, needs: 'eye', invert: rand() < 0.5 },
  ];
  return room(map, things, { chapter, start: { x: n(2, w - 2), y: n(2, h - 2) } });
}

for (let part = 0; part < 4; part++) test(`any hand in any room: never inside a wall, never lost (${part})`, () => {
  for (let seed = part * 1000 + 1; seed <= part * 1000 + 60; seed++) {
    const rand = dice(seed), spec = wild(rand, seed % 2 ? 1 : 5), s = createSim(spec);
    if (inside(s)) continue; // no free place at all near the start
    const i: Input = { x: 0, y: 0, jump: false, turn: false };
    let stuck = false;
    for (let k = 0; k < 120 * 25; k++) {
      if (rand() < 0.06) i.x = Math.floor(rand() * 3) - 1;
      if (rand() < 0.06) i.y = Math.floor(rand() * 3) - 1;
      if (rand() < 0.08) i.jump = !i.jump;
      if (rand() < 0.03) i.turn = !i.turn;
      const v0 = { x: s.me.x, y: s.me.y, alive: s.me.alive };
      s.step(i);
      const m = s.me, where = () => `seed ${seed}, step ${k}: ${JSON.stringify({ ...m, was: v0, mode: s.p.mode })}\n${spec.map.join('\n')}`;
      for (const v of [m.x, m.y, m.vx, m.vy, m.hh, m.pull, m.danger, m.warmth, m.settle, m.puff]) assert.ok(Number.isFinite(v), where());
      if (!m.alive) { stuck = false; continue; }
      if (inside(s)) { // allowed only when a rebirth put her in a place with no room at all, or a cart covers the brazier
        if (s.me.sinceDeath < 2 || stuck) { stuck = true; continue; }
        assert.fail(`inside a solid, ${where()}`);
      } else stuck = false;
      if (v0.alive) assert.ok(Math.hypot(m.x - v0.x, m.y - v0.y) < 0.75, `jumped in space, ${where()}`);
      assert.ok(m.x > -1.5 && m.x < s.cols + 1.5 && m.y > -40 && m.y < s.rows + 2, where());
      s.events.length = 0;
    }
  }
});
