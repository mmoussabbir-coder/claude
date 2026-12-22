import assert from 'node:assert/strict';
import test from 'node:test';
import { closeNewHoles, groupRooms, hasChapters, joinRoomName, placeBeside, repairPassages, ROOM_SHAPES, SIDES, splitRoomName } from '../components/atlas/atlasModel';
import { roomsOverlap } from './worldSchema';
import { createProtocolWorld } from './worlds/protocolWorld';

const changed = (a: ReturnType<typeof createProtocolWorld>, b: typeof a) =>
  b.rooms.filter((r, i) => JSON.stringify(r.level.tiles) !== JSON.stringify(a.rooms[i].level.tiles)).map((r) => r.level.id);

test('moving or removing a campaign room closes only the openings around it, never an airlock', () => {
  const world = createProtocolWorld();
  const [first, second] = world.rooms;
  const moved = { ...world, rooms: world.rooms.map((r) => (r === first ? { ...r, worldRow: r.worldRow + 60 } : r)) };
  const res = closeNewHoles(world, moved);
  assert.ok(res.closed > 0);
  assert.deepEqual(changed(moved, res.world), [first.level.id, second.level.id]);
  const removed = { ...world, rooms: world.rooms.slice(1) };
  assert.deepEqual(changed(removed, closeNewHoles(world, removed).world), [second.level.id]);
});

test('repairing passages leaves airlocks open, and one room’s repair leaves the others alone', () => {
  const world = createProtocolWorld();
  const ends = world.rooms.flatMap((r, i) => (world.rooms[i + 1] && r.level.zone !== world.rooms[i + 1].level.zone ? [r, world.rooms[i + 1]] : []));
  assert.equal(ends.length, 22);
  const all = changed(world, repairPassages(world).world);
  assert.deepEqual(ends.filter((r) => all.includes(r.level.id)), []);
  assert.deepEqual(changed(world, repairPassages(world, ends[0].level.id).world), []);
});

test('a new room touches its side and covers nothing', () => {
  const src = createProtocolWorld().rooms[0];
  for (const side of SIDES) {
    for (const shape of ROOM_SHAPES) {
      const at = placeBeside(src, side, shape);
      const room = { ...at, level: { ...src.level, id: 'new', cols: shape.cols, rows: shape.rows } };
      assert.ok(!roomsOverlap(src, room), `${side} ${shape.cols}`);
      const touches =
        room.worldCol === src.worldCol + src.level.cols || room.worldCol + shape.cols === src.worldCol ||
        room.worldRow === src.worldRow + src.level.rows || room.worldRow + shape.rows === src.worldRow;
      assert.ok(touches, `${side} ${shape.cols}`);
    }
  }
});

test('names and chapters', () => {
  assert.deepEqual(splitRoomName('LA CHUTE — Éveil'), { chapter: 'LA CHUTE', short: 'Éveil' });
  assert.equal(joinRoomName('', 'Éveil'), 'Éveil');
  assert.equal(joinRoomName('LA CHUTE', 'Éveil'), 'LA CHUTE — Éveil');
  const groups = groupRooms(createProtocolWorld());
  assert.equal(groups.length, 12);
  assert.ok(hasChapters(groups));
});
