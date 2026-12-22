// Portal channels: one Portail item, eight channels, back-and-forth or loops, exit-only and world portals.

import assert from 'node:assert/strict';
import test from 'node:test';
import { applyBrushAt, rotateCellAt } from './editorLogic';
import { cloneLevel, createEmptyLevel, parseLevelJson, resizeLevel, serializeLevelJson, validateLevel } from './levelSchema';
import {
  buildPortalNetwork,
  collectPortals,
  levelPortalNetwork,
  movePortalInLoop,
  normalizeRotationValue,
  numberNewPortals,
  packPortal,
  PORTAL_CHANNELS,
  readPortal,
  withRotation,
} from './portals';
import { GameSimulation, type InputState } from './simulation';
import { PALETTE_ITEMS, TileType, type LevelData } from './types';
import { compileWorldToContinuousPlayfield, createStarterWorld } from './worldSchema';

const idle: InputState = { left: false, right: false, up: false, down: false, jumpHeld: false };

const portalItem = PALETTE_ITEMS.find((p) => p.id === 'tile_portal')!;

/** A flat test room with portals stamped like the studio does (placed one after another). */
function roomWith(portals: Array<{ col: number; row?: number; channel: number; exitOnly?: boolean; world?: boolean; rot?: number }>): LevelData {
  let lvl = createEmptyLevel('Portal Room', 0, 30, 12);
  for (let c = 1; c < 29; c++) lvl.tiles[10][c] = TileType.SOLID;
  for (const p of portals) {
    lvl = applyBrushAt(lvl, p.col, p.row ?? 9, portalItem, packPortal({ rot: p.rot ?? 0, channel: p.channel, exitOnly: p.exitOnly, world: p.world }));
    numberNewPortals(lvl);
  }
  return lvl;
}

/** Puts Nova in the portal at (col, 9), steps once, and returns the column she ends up in. */
function warpFrom(sim: GameSimulation, col: number): number {
  sim.player.portalCd = 0;
  sim.player.x = (col + 0.5) * 64;
  sim.player.y = 9.5 * 64;
  sim.player.vx = 0;
  sim.player.vy = 0;
  sim.step(1 / 60, idle);
  return Math.floor(sim.player.x / 64);
}

test('Portal settings are stored with the rotation and survive rotate, clone, resize and JSON', () => {
  const v = packPortal({ rot: 2, channel: 5, exitOnly: true, world: true, place: 3 });
  assert.deepEqual(readPortal(TileType.PORTAL_A, v), { rot: 2, channel: 5, exitOnly: true, world: true, place: 3, legacy: false });
  assert.equal(readPortal(TileType.PORTAL_A, withRotation(v, 1)).channel, 5, 'rotating keeps the channel');
  assert.equal(normalizeRotationValue(v), v);
  assert.equal(normalizeRotationValue(-3), 1, 'junk values still become a rotation');
  // Legacy tiles without settings: A = channel 1 (index 0), B = channel 2 (index 1).
  assert.equal(readPortal(TileType.PORTAL_A, 1).channel, 0);
  assert.equal(readPortal(TileType.PORTAL_B, 3).channel, 1);
  assert.equal(readPortal(TileType.PORTAL_B, 3).legacy, true);

  const lvl = roomWith([{ col: 5, channel: 4, exitOnly: true, rot: 1 }]);
  const rotated = rotateCellAt(lvl, 5, 9).level;
  assert.deepEqual(
    { ...readPortal(TileType.PORTAL_A, rotated.rotations![9][5]) },
    { rot: 2, channel: 4, exitOnly: true, world: false, place: 1, legacy: false },
    'the rotate tool turns the exit and keeps the settings'
  );
  assert.equal(readPortal(TileType.PORTAL_A, cloneLevel(rotated).rotations![9][5]).channel, 4, 'clone keeps them');
  const grown = resizeLevel(rotated, 34, 12, { x: 'left' });
  assert.equal(readPortal(TileType.PORTAL_A, grown.rotations![9][9]).channel, 4, 'resize moves them with the portal');
  const parsed = parseLevelJson(serializeLevelJson(rotated));
  assert.ok(parsed.ok);
  if (parsed.ok) assert.equal(readPortal(TileType.PORTAL_A, parsed.level.rotations![9][5]).exitOnly, true, 'JSON keeps them');
});

test('Two portals of a channel go back and forth; channels do not mix', () => {
  const lvl = roomWith([
    { col: 4, channel: 2 },
    { col: 12, channel: 3 },
    { col: 20, channel: 2 },
    { col: 26, channel: 3 },
  ]);
  const sim = new GameSimulation(lvl);
  for (let i = 0; i < 3; i++) sim.step(1 / 60, idle);
  assert.ok(Math.abs(warpFrom(sim, 4) - 20) <= 1, 'Ambre 4 → Ambre 20');
  assert.ok(Math.abs(warpFrom(sim, 20) - 4) <= 1, 'and back');
  assert.ok(Math.abs(warpFrom(sim, 12) - 26) <= 1, 'Citron 12 → Citron 26, never to an Ambre portal');
});

test('Three or more portals of a channel form a loop in the order they were placed: 1 → 2 → 3 → 1', () => {
  // Placed out of reading order on purpose: the loop follows the order of placement.
  const lvl = roomWith([
    { col: 20, channel: 0 },
    { col: 4, channel: 0 },
    { col: 12, channel: 0 },
  ]);
  const net = levelPortalNetwork(lvl);
  assert.deepEqual(net.loopOf(net.at(20, 9)!).map((n) => n.col), [20, 4, 12]);
  const sim = new GameSimulation(lvl);
  for (let i = 0; i < 3; i++) sim.step(1 / 60, idle);
  assert.ok(Math.abs(warpFrom(sim, 20) - 4) <= 1, '1 → 2');
  assert.ok(Math.abs(warpFrom(sim, 4) - 12) <= 1, '2 → 3');
  assert.ok(Math.abs(warpFrom(sim, 12) - 20) <= 1, '3 → 1');

  // The studio's "earlier / later" buttons reorder the loop.
  assert.equal(movePortalInLoop(lvl, 12, 9, -1), true);
  const reordered = levelPortalNetwork(lvl);
  assert.deepEqual(reordered.loopOf(reordered.at(20, 9)!).map((n) => n.col), [20, 12, 4]);
});

test('An exit-only portal is arrived at but never entered: a one-way trip', () => {
  const lvl = roomWith([
    { col: 4, channel: 6 },
    { col: 20, channel: 6, exitOnly: true },
  ]);
  const sim = new GameSimulation(lvl);
  for (let i = 0; i < 3; i++) sim.step(1 / 60, idle);
  assert.ok(Math.abs(warpFrom(sim, 4) - 20) <= 1, 'in at 4, out beside 20');
  assert.equal(warpFrom(sim, 20), 20, 'stepping into the exit-only portal does nothing');
  const net = levelPortalNetwork(lvl);
  assert.equal(net.destinationOf(net.at(20, 9)!), null);
});

test('Old A / B portals keep working as before (lone A ↔ lone B, A↔A and B↔B pairs)', () => {
  const lone = createEmptyLevel('Legacy', 0, 30, 12);
  lone.tiles[9][4] = TileType.PORTAL_A;
  lone.tiles[9][20] = TileType.PORTAL_B;
  const net = levelPortalNetwork(lone);
  assert.equal(net.destinationOf(net.at(4, 9)!)?.col, 20, 'a lone A goes to the B');
  assert.equal(net.destinationOf(net.at(20, 9)!)?.col, 4, 'and the B back to the A');

  const pairs = createEmptyLevel('Legacy pairs', 0, 30, 12);
  pairs.tiles[9][3] = TileType.PORTAL_A;
  pairs.tiles[9][9] = TileType.PORTAL_A;
  pairs.tiles[9][15] = TileType.PORTAL_B;
  pairs.tiles[9][21] = TileType.PORTAL_B;
  const p = levelPortalNetwork(pairs);
  assert.equal(p.destinationOf(p.at(3, 9)!)?.col, 9);
  assert.equal(p.destinationOf(p.at(15, 9)!)?.col, 21);
  // A new Cyan portal is the same channel as an old A: they link (same colour, same symbol).
  pairs.rotations![9][9] = 0;
  pairs.tiles[9][9] = TileType.AIR;
  pairs.tiles[9][27] = TileType.PORTAL_A;
  pairs.rotations![9][27] = packPortal({ rot: 0, channel: 0, place: 1 });
  const mixed = levelPortalNetwork(pairs);
  assert.equal(mixed.destinationOf(mixed.at(3, 9)!)?.col, 27);
});

test('World portals link rooms: the same channel in another room of the world', () => {
  const world = createStarterWorld();
  const first = world.rooms[0];
  const last = world.rooms[world.rooms.length - 1];
  const floorCell = (lvl: LevelData, col: number): number => {
    for (let r = 1; r < lvl.rows - 1; r++) if (lvl.tiles[r][col] === TileType.AIR && lvl.tiles[r + 1][col] === TileType.SOLID) return r;
    throw new Error('no floor');
  };
  const r1 = floorCell(first.level, 6);
  const r3 = floorCell(last.level, 8);
  first.level.tiles[r1][6] = TileType.PORTAL_A;
  first.level.rotations![r1][6] = packPortal({ rot: 0, channel: 5, world: true, place: 1 });
  last.level.tiles[r3][8] = TileType.PORTAL_A;
  last.level.rotations![r3][8] = packPortal({ rot: 0, channel: 5, world: true, place: 1 });
  // Same channel but not world portals: room portals stay in their room.
  first.level.tiles[r1][12] = TileType.PORTAL_A;
  first.level.rotations![r1][12] = packPortal({ rot: 0, channel: 5, place: 1 });

  const compiled = compileWorldToContinuousPlayfield(world);
  const sim = new GameSimulation(compiled.level, undefined, {
    worldMode: true,
    continuousWorld: compiled,
    unlockedAbilities: { ...world.startAbilities },
    playedCutscenes: [],
  });
  const a = compiled.regions.find((r) => r.id === first.level.id)!;
  const b = compiled.regions.find((r) => r.id === last.level.id)!;
  for (let i = 0; i < 3; i++) sim.step(1 / 60, idle);
  sim.player.portalCd = 0;
  sim.player.x = (a.localCol0 + 6.5) * 64;
  sim.player.y = (a.localRow0 + r1 + 0.5) * 64;
  sim.player.vx = 0;
  sim.player.vy = 0;
  sim.step(1 / 60, idle);
  const col = Math.floor(sim.player.x / 64) - b.localCol0;
  const row = Math.floor(sim.player.y / 64) - b.localRow0;
  assert.ok(Math.abs(col - 8) <= 1 && Math.abs(row - r3) <= 1, `out beside the world portal of the last room (col ${col}, row ${row})`);

  // The lone room portal of that channel has no partner (it does not join the world loop).
  const net = sim.portalNetwork();
  assert.equal(net.destinationOf(net.at(a.localCol0 + 12, a.localRow0 + r1)!), null);
});

test('Studio: new portals are numbered in placement order, and the room is checked per channel', () => {
  const lvl = roomWith([{ col: 6, channel: 1 }]);
  const issues = validateLevel(lvl, { inWorld: true }).map((i) => i.message);
  assert.ok(issues.some((m) => m.includes(PORTAL_CHANNELS[1].name) && m.includes('est seul')), 'a lone Magenta portal is reported');
  const paired = roomWith([
    { col: 6, channel: 1 },
    { col: 18, channel: 1 },
  ]);
  assert.ok(!validateLevel(paired, { inWorld: true }).some((i) => i.message.includes('portail')), 'a pair is fine');
  const allExits = roomWith([
    { col: 6, channel: 2, exitOnly: true },
    { col: 18, channel: 2, exitOnly: true },
  ]);
  assert.ok(validateLevel(allExits, { inWorld: true }).some((i) => i.message.includes('tous des sorties')));
  const places = collectPortals(paired.tiles, paired.rotations, { id: null, index: 0, col0: 0, row0: 0, cols: 30, rows: 12 }).map((n) => n.settings.place);
  assert.deepEqual(places, [1, 2]);
  // A network over several rooms keeps each room's loops apart.
  const twoRooms = buildPortalNetwork([
    ...collectPortals(paired.tiles, paired.rotations, { id: 'a', index: 0, col0: 0, row0: 0, cols: 30, rows: 12 }),
    ...collectPortals(lvl.tiles, lvl.rotations, { id: 'b', index: 1, col0: 0, row0: 0, cols: 30, rows: 12, offCol: 40 }),
  ]);
  assert.equal(twoRooms.destinationOf(twoRooms.at(46, 9)!), null, 'room b’s lone portal does not join room a’s pair');
});
