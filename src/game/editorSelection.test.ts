import assert from 'node:assert/strict';
import test from 'node:test';
import { createHistory, keepPlaces, placesOf, pushHistory, redoHistory, rotateCellAt, undoHistory } from './editorLogic';
import { areaBetween, cellsBetween, clearArea, copyArea, mirrorArea, mirrorClip, moveArea, pasteClip, placeClip } from './editorSelection';
import { cloneLevel, createEmptyLevel } from './levelSchema';
import { mirroredRotation, orientationsOf } from './orientation';
import { packPortal, readPortal } from './portals';
import { tileReach, withReach } from './reach';
import { PALETTE_ITEMS, TileType, WireType, type EntityKind, type LevelData, type PlacedEntity } from './types';
import { getCellPortMask } from './wiring';

const room = (cols = 20, rows = 14): LevelData => {
  const l = createEmptyLevel('Essai', 0, cols, rows);
  l.entities = [];
  for (let r = 1; r < rows - 1; r++) for (let c = 1; c < cols - 1; c++) l.tiles[r][c] = TileType.AIR;
  return l;
};
const put = (l: LevelData, kind: EntityKind, col: number, row: number, more: Partial<PlacedEntity> = {}) => l.entities.push({ id: `${kind}_${col}_${row}`, kind, col, row, ...more });
const print = (l: LevelData) => JSON.stringify([l.tiles, l.wires, l.rotations, [...l.entities].sort((a, b) => a.id.localeCompare(b.id))]);

test('moving an area takes blocks, cables and objects along, and leaves the first room alone', () => {
  const l = room();
  l.tiles[5][5] = TileType.SPIKE;
  l.rotations![5][5] = 2;
  l.wires[5][6] = WireType.CONDUIT;
  put(l, 'crate', 6, 6);
  const before = print(l);
  const m = moveArea(l, areaBetween({ col: 6, row: 6 }, { col: 5, row: 5 }), 3, -2, false);
  assert.equal(print(l), before);
  assert.deepEqual(m.area, { c0: 8, r0: 3, c1: 9, r1: 4 });
  assert.equal(m.level.tiles[3][8], TileType.SPIKE);
  assert.equal(m.level.rotations![3][8], 2);
  assert.equal(m.level.wires[3][9], WireType.CONDUIT);
  assert.equal(m.level.tiles[5][5], TileType.AIR);
  assert.equal(m.level.wires[5][6], WireType.NONE);
  const crate = m.level.entities.find((e) => e.kind === 'crate')!;
  assert.deepEqual([crate.id, crate.col, crate.row], ['crate_6_6', 9, 4]);
  assert.equal(print(moveArea(m.level, m.area, -3, 2, false).level), before, 'and back again');
});

test('a move stops at the wall and loses nothing', () => {
  const l = room();
  put(l, 'spawn', 2, 2);
  l.tiles[2][3] = TileType.SOLID;
  const m = moveArea(l, { c0: 2, r0: 2, c1: 3, r1: 2 }, 500, -500, true);
  assert.deepEqual(m.area, { c0: 17, r0: 1, c1: 18, r1: 1 });
  assert.equal(m.skipped, 0);
  assert.equal(m.level.tiles[1][18], TileType.SOLID);
  assert.equal(m.level.entities.length, 1);
});

test('empty cells of the moved area do not dig into what is there', () => {
  const l = room();
  l.tiles[4][4] = TileType.ICE;
  l.tiles[4][8] = TileType.SOLID;
  const m = moveArea(l, { c0: 4, r0: 4, c1: 5, r1: 4 }, 3, 0, false);
  assert.equal(m.level.tiles[4][7], TileType.ICE);
  assert.equal(m.level.tiles[4][8], TileType.SOLID);
});

test('an object moves without the block it stands in', () => {
  const l = room();
  l.tiles[4][4] = TileType.ANTIGRAV;
  put(l, 'shard', 4, 4);
  const m = moveArea(l, { c0: 4, r0: 4, c1: 4, r1: 4 }, 2, 0, false, true);
  assert.equal(m.level.tiles[4][4], TileType.ANTIGRAV);
  assert.equal(m.level.tiles[4][6], TileType.AIR);
  assert.equal(m.level.entities[0].col, 6);
});

test('a copy has its own ids, no second start, and the next free player', () => {
  const l = room();
  put(l, 'spawn', 2, 2);
  put(l, 'spawn_slot', 3, 2, { playerSlot: 2 });
  put(l, 'crate', 4, 2);
  const p = pasteClip(l, copyArea(l, { c0: 2, r0: 2, c1: 4, r1: 2 }), 8, 8, { borders: false });
  assert.equal(p.skipped, 1);
  assert.equal(p.level.entities.filter((e) => e.kind === 'spawn').length, 1);
  assert.deepEqual(p.level.entities.filter((e) => e.kind === 'spawn_slot').map((e) => e.playerSlot), [2, 3]);
  assert.equal(new Set(p.level.entities.map((e) => e.id)).size, p.level.entities.length);
});

test('a copied portal joins the end of its loop, a moved one keeps its place', () => {
  const l = room();
  l.tiles[4][4] = TileType.PORTAL_A;
  l.rotations![4][4] = packPortal({ rot: 1, channel: 3, place: 2 });
  const area = { c0: 4, r0: 4, c1: 4, r1: 4 };
  const copy = pasteClip(l, copyArea(l, area), 8, 8, { borders: false }).level;
  assert.deepEqual([readPortal(TileType.PORTAL_A, copy.rotations![8][8]).place, readPortal(TileType.PORTAL_A, copy.rotations![8][8]).channel], [0, 3]);
  assert.equal(moveArea(l, area, 1, 0, false).level.rotations![4][5], l.rotations![4][4]);
});

test('a paste never touches the outer wall, or only between its corners in a world', () => {
  const l = room(12, 10);
  const spikes = { cols: 12, rows: 10, tiles: l.tiles.map((r) => r.map(() => TileType.SPIKE)), wires: l.wires.map((r) => r.map(() => 0)), rotations: l.rotations!.map((r) => r.map(() => 0)), entities: [] };
  const alone = pasteClip(l, spikes, 0, 0, { borders: false }).level;
  const world = pasteClip(l, spikes, 0, 0, { borders: true }).level;
  assert.equal(alone.tiles[0][5], TileType.SOLID);
  assert.equal(alone.tiles[1][1], TileType.SPIKE);
  assert.equal(world.tiles[0][5], TileType.SPIKE);
  assert.equal(world.tiles[0][0], TileType.SOLID);
  assert.deepEqual(placeClip(l, { cols: 3, rows: 3 }, 0, 9), { col: 1, row: 6 });
});

test('erasing an area empties it and nothing else', () => {
  const l = room();
  l.tiles[4][4] = l.tiles[4][6] = TileType.ICE;
  put(l, 'crate', 5, 4);
  const c = clearArea(l, { c0: 4, r0: 4, c1: 5, r1: 4 }, false);
  assert.deepEqual([c.tiles[4][4], c.tiles[4][6], c.entities.length], [TileType.AIR, TileType.ICE, 0]);
});

test('two mirrors give the room back, whatever is in it', () => {
  const l = room(60, 40);
  let i = 0;
  for (const item of PALETTE_ITEMS) {
    for (let rot = 0; rot < 4; rot++) {
      const col = 2 + (i % 50);
      const row = 2 + Math.floor(i / 50) * 2;
      i++;
      if (item.layer === 'tile') {
        l.tiles[row][col] = item.tileType!;
        l.rotations![row][col] = item.tileType === TileType.WIND ? withReach(TileType.WIND, rot, 7) : item.tileType === TileType.PORTAL_A ? packPortal({ rot, channel: 5, exitOnly: true, place: 4 }) : item.rotatable ? rot : 0;
      } else if (item.layer === 'wire') {
        l.wires[row][col] = item.wireType!;
        l.rotations![row][col] = item.rotatable ? rot : 0;
      } else put(l, item.entityKind!, col, row, { id: `e${i}`, rotation: item.rotatable ? (rot as 0) : 0, ...(item.entityKind === 'spawn_slot' ? { playerSlot: 2 + rot } : {}) });
    }
  }
  const area = { c0: 2, r0: 2, c1: 57, r1: 37 };
  for (const axis of ['h', 'v'] as const) {
    const once = mirrorArea(l, area, axis, false).level;
    assert.notEqual(print(once), print(l));
    assert.equal(print(mirrorArea(once, area, axis, false).level), print(l), axis);
  }
});

test('in a mirror, tubes open on the other side, belts push the other way, arrows and reaches follow', () => {
  const flipSides = (m: number, a: number, b: number) => (m & ~(a | b)) | (m & a ? b : 0) | (m & b ? a : 0);
  // The four sides, as the wiring reads them from a straight tube and an elbow.
  const mask = (w: WireType, rot: number) => getCellPortMask([[0]], [[w]], [[rot]], 0, 0);
  const [UR, RD, DL] = [0, 1, 2].map((r) => mask(WireType.TUBE_ELBOW, r));
  const [U, R, D, L] = [UR & ~RD, UR & RD, RD & DL, DL & ~RD];
  for (const wireType of [WireType.TUBE_STRAIGHT, WireType.TUBE_ELBOW, WireType.TUBE_TEE])
    for (let rot = 0; rot < 4; rot++) {
      assert.equal(mask(wireType, mirroredRotation({ layer: 'wire', wireType }, rot, 'h')), flipSides(mask(wireType, rot), L, R));
      assert.equal(mask(wireType, mirroredRotation({ layer: 'wire', wireType }, rot, 'v')), flipSides(mask(wireType, rot), U, D));
    }
  const clip = { cols: 2, rows: 1, tiles: [[TileType.CONVEY_L, TileType.WIND]], wires: [[0, 0]], rotations: [[3 << 2, withReach(TileType.WIND, 1, 9)]], entities: [] };
  const h = mirrorClip(clip, 'h');
  assert.deepEqual(h.tiles, [[TileType.WIND, TileType.CONVEY_R]]);
  assert.deepEqual([h.rotations[0][0] & 3, tileReach(TileType.WIND, h.rotations[0][0]), h.rotations[0][1]], [3, 9, 3 << 2]);
  assert.deepEqual(mirrorClip(clip, 'v').tiles, clip.tiles);
  const label = (kind: EntityKind, rot: number) => orientationsOf({ layer: 'entity', entityKind: kind })!.find((o) => o.value === rot)!.label;
  for (const kind of ['zip_track', 'plat_arc'] as const)
    for (let rot = 0; rot < 4; rot++) {
      const thing = { layer: 'entity' as const, entityKind: kind };
      assert.equal(label(kind, mirroredRotation(thing, rot, 'h')), ({ '→': '←', '←': '→' } as Record<string, string>)[label(kind, rot)] ?? label(kind, rot));
      assert.equal(label(kind, mirroredRotation(thing, rot, 'v')), ({ '↑': '↓', '↓': '↑' } as Record<string, string>)[label(kind, rot)] ?? label(kind, rot));
    }
});

test('everything the palette says can be turned has named ways, and [T] goes through them', () => {
  // A belt turns into the other belt.
  const belts = ['tile_convey_l', 'tile_convey_r'];
  for (const item of PALETTE_ITEMS) assert.equal(Boolean(orientationsOf(item)), Boolean(item.rotatable) && !belts.includes(item.id), item.id);
  const l = room();
  put(l, 'grapple_node', 5, 5, { rotation: 0 });
  const once = rotateCellAt(l, 5, 5);
  assert.equal(once.label, 'Bleu : te balance');
  assert.equal(rotateCellAt(once.level, 5, 5).level.entities[0].rotation, 0);
});

test('a quick stroke leaves no hole', () => {
  assert.deepEqual(cellsBetween({ col: 1, row: 1 }, { col: 4, row: 2 }), [{ col: 2, row: 1 }, { col: 3, row: 2 }, { col: 4, row: 2 }]);
  assert.deepEqual(cellsBetween({ col: 1, row: 1 }, { col: 1, row: 1 }), []);
});

test('the places of the other rooms follow the history', () => {
  const small = room();
  const h0 = createHistory(small);
  const [before, after] = [new Map([['a', { worldCol: 0, worldRow: 0 }]]), new Map([['a', { worldCol: 9, worldRow: 0 }]])];
  keepPlaces(h0.present, before);
  const wide = cloneLevel(room(29, 14));
  keepPlaces(wide, after);
  const back = undoHistory(pushHistory(h0, wide));
  assert.equal(placesOf(back.present), before);
  assert.equal(placesOf(redoHistory(back).present), after);
});

test('two objects on one cell move and turn together, none is lost', () => {
  const l = room();
  put(l, 'spawn', 4, 5);
  l.entities.push({ id: 'scene', kind: 'story_trigger', col: 4, row: 5 });
  const moved = moveArea(l, { c0: 4, r0: 5, c1: 4, r1: 5 }, 2, -1, false, true).level;
  assert.deepEqual(moved.entities.filter((e) => e.col === 6 && e.row === 4).map((e) => e.kind).sort(), ['spawn', 'story_trigger']);
  const flipped = mirrorArea(l, { c0: 3, r0: 4, c1: 8, r1: 6 }, 'h', false).level;
  assert.equal(flipped.entities.filter((e) => e.col === 7 && e.row === 5).length, 2);
});
