import test from 'node:test';
import assert from 'node:assert/strict';
import { createEmptyLevel } from './levelSchema';
import { computeRoomPreviewSignature } from './renderer';
import { frozenRoom, STUDIO_LOOKS } from './renderer/studio/board';
import { letterOf } from './renderer/affiche/ink';
import { regionsOf } from './renderer/affiche/sheets';
import { styleOfRoom, withStyle } from './style';
import { TileType, WireType } from './types';

test('the picture of a room is made again when its look changes', () => {
  const level = createEmptyLevel('x', 4, 20, 12);
  const seen = new Set((['neon', 'theatre', 'affiche', 'encre'] as const).map((s) => computeRoomPreviewSignature(withStyle(level, s))));
  assert.equal(seen.size, 4);
  assert.equal(styleOfRoom(withStyle(level, 'encre')), 'encre');
});

test('a room on the editor table is its own copy, with its current on and its cables hidden on demand', () => {
  const level = createEmptyLevel('x', 4, 20, 12);
  level.wires[5][5] = WireType.SOURCE;
  level.wires[5][6] = WireType.CONDUIT;
  const { sim } = frozenRoom(level);
  assert.ok(sim.powered[5 * level.cols + 6]);
  sim.tiles[3][3] = TileType.SOLID;
  assert.equal(level.tiles[3][3], TileType.AIR);
  const bare = frozenRoom(level, 1, false).sim;
  assert.ok(bare.wires.flat().every((w) => w === WireType.NONE));
  assert.equal(level.wires[5][5], WireType.SOURCE);
});

test('walls are walls in every look, and air is not', () => {
  for (const look of Object.values(STUDIO_LOOKS)) {
    assert.notEqual(look.wallCode(TileType.SOLID, 0), 0);
    assert.notEqual(look.wallCode(TileType.STICKY, 0), 0);
    assert.equal(look.wallCode(TileType.AIR, 0), 0);
  }
});

test('affiche: changing the ambiance of a room changes its inks and its poster, even alone', () => {
  assert.equal(letterOf('pw_g10_securite', 5), 'g');
  assert.notEqual(letterOf('pw_g10_securite', 3), letterOf('pw_g10_securite', 5));
  const level = { ...withStyle(createEmptyLevel('seule', 4, 20, 12), 'affiche'), precision: true };
  const { sim } = frozenRoom(level);
  sim.continuousRegions = [];
  assert.equal(regionsOf(sim).length, 1);
  assert.equal(regionsOf(sim)[0].cols, level.cols);
});
