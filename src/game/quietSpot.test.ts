import assert from 'node:assert/strict';
import test from 'node:test';
import { away, quietSpot, trouble, type Scene } from './quietSpot';

/** 20 × 11 squares of 64 px on a 1280 × 704 screen: walls are '#', dangers '^'. */
function scene(rows: string[], player: { x: number; y: number; vx?: number; vy?: number }, more: Partial<Scene> = {}): Scene {
  return {
    tiles: rows.map((r) => [...r].map((c) => (c === '#' ? 1 : c === '^' ? 11 : 0))),
    tileSize: 64, camX: 0, camY: 0, scale: 1, screenW: 1280, screenH: 704,
    players: [{ vx: 0, vy: 0, ...player }], busy: [], taken: [], ...more,
  };
}
const OPEN = Array.from({ length: 11 }, () => '.'.repeat(20));
const FLOOR = [...Array.from({ length: 8 }, () => '.'.repeat(20)), ...Array.from({ length: 3 }, () => '#'.repeat(20))];

test('words are laid on the walls when there are some', () => {
  const s = scene(FLOOR, { x: 200, y: 200 });
  const b = quietSpot(s, 400, 110);
  assert.ok(b.y >= 8 * 64, `on the floor, not at ${b.y}`);
});

test('they are never on her nor just ahead of her, wherever she is', () => {
  for (const room of [OPEN, FLOOR])
    for (let x = 40; x < 1280; x += 90)
      for (let y = 40; y < 700; y += 80)
        for (const vx of [-420, 0, 420]) {
          const s = scene(room, { x, y, vx });
          const b = quietSpot(s, 400, 110);
          assert.ok(away(b, x, y) > 100, `on her at ${x},${y}`);
          assert.ok(away(b, x + vx * 0.35, y) > 60, `ahead of her at ${x},${y}`);
        }
});

test('they stay where they are until they are in the way', () => {
  const far = quietSpot(scene(OPEN, { x: 1100, y: 600 }), 400, 110);
  assert.equal(quietSpot(scene(OPEN, { x: 1000, y: 580 }), 400, 110, far), far);
  const near = scene(OPEN, { x: far.x + 80, y: far.y + 60 });
  const moved = quietSpot(near, 400, 110, far);
  assert.notEqual(moved, far);
  assert.ok(trouble(near, moved) < trouble(near, far));
});

test('dangers, creatures and the corners of the interface are left in view', () => {
  const spikes = [...OPEN.slice(0, 9), '^'.repeat(20), '#'.repeat(20)];
  const b = quietSpot(scene(spikes, { x: 640, y: 120 }), 400, 110);
  assert.ok(b.y + b.h <= 9 * 64 + 1);
  const taken = [{ x: 0, y: 0, w: 400, h: 90 }, { x: 1000, y: 0, w: 280, h: 200 }];
  const c = quietSpot(scene(OPEN, { x: 640, y: 600 }, { taken, busy: [{ x: 640, y: 80, r: 60 }] }), 400, 110);
  for (const t of taken) assert.ok(c.x >= t.x + t.w || c.x + c.w <= t.x || c.y >= t.y + t.h, 'over the interface');
  assert.ok(away(c, 640, 80) >= 60);
});

test('the words stay near whoever is speaking, but never on them', () => {
  const tiles = Array.from({ length: 12 }, () => new Array<number>(20).fill(1));
  const base = { tiles, tileSize: 64, camX: 0, camY: 0, scale: 1, screenW: 1280, screenH: 720, players: [], busy: [], taken: [] };
  const left = quietSpot({ ...base, voice: { x: 120, y: 360 } }, 300, 100);
  const right = quietSpot({ ...base, voice: { x: 1160, y: 360 } }, 300, 100);
  assert.ok(left.x + 150 < 640 && right.x + 150 > 640);
  assert.ok(away(left, 120, 360) >= 60 && away(right, 1160, 360) >= 60);
});
