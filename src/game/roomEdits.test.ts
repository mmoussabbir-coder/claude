// Stored studio edits of the campaign: they must keep fitting the game's plan when the game changes.

import assert from 'node:assert/strict';
import test from 'node:test';
import { applyRoomEdits, codeBaseOf, staleRoomEditsOf, storeRoomEdits } from './roomEdits';
import { TileType, type WorldRoom } from './types';
import { createProtocolWorld, loadCampaignWorld } from './worlds/protocolWorld';
import { createCampaign, loadCampaign } from './doublure/campaign';
import { compileWorldToContinuousPlayfield } from './worldSchema';

const KEY = 'gravity_protocol_room_edits_v1';

function withStorage(run: (mem: Map<string, string>) => void): void {
  const mem = new Map<string, string>();
  const g = globalThis as { localStorage?: unknown };
  const previous = g.localStorage;
  g.localStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
  };
  try {
    run(mem);
  } finally {
    g.localStorage = previous;
  }
}

const overlap = (a: WorldRoom, b: WorldRoom) =>
  a.worldCol < b.worldCol + b.level.cols &&
  a.worldCol + a.level.cols > b.worldCol &&
  a.worldRow < b.worldRow + b.level.rows &&
  a.worldRow + a.level.rows > b.worldRow;

test('A stale saved copy that overlaps the next room is set aside: the wall between them stays', () => {
  withStorage((mem) => {
    const game = createProtocolWorld();
    // An old copy of Awakening, 3 columns wider (as an earlier version of the game stored it): it runs
    // into The Well and replaces its wall with air.
    const wake = JSON.parse(JSON.stringify(game.rooms[0])) as WorldRoom;
    wake.level.cols += 3;
    wake.level.tiles = wake.level.tiles.map((row) => [...row.slice(0, -1), TileType.AIR, TileType.AIR, TileType.AIR, row[row.length - 1]]);
    wake.level.wires = wake.level.wires.map((row) => [...row, 0, 0, 0]);
    wake.level.rotations = wake.level.rotations?.map((row) => [...row, 0, 0, 0]);
    mem.set(KEY, JSON.stringify({ [game.id]: { rooms: { [wake.level.id]: wake }, removed: [] } }));

    const world = loadCampaignWorld();
    const a = world.rooms.find((r) => r.level.id === 'pw_c1_eveil')!;
    const b = world.rooms.find((r) => r.level.id === 'pw_c2_puits')!;
    assert.equal(a.level.cols, 28, 'the game version of Awakening is used');
    assert.equal(overlap(a, b), false);
    assert.deepEqual(staleRoomEditsOf(world.id), ['pw_c1_eveil'], 'and the studio is told which copy was set aside');
    // In play, the shaft keeps its left wall (Awakening col 27 + The Well col 0, rows 1–10).
    const comp = compileWorldToContinuousPlayfield(world, null);
    const ra = comp.regions.find((r) => r.id === 'pw_c1_eveil')!;
    for (let row = 1; row <= 10; row++) {
      assert.equal(comp.level.tiles[ra.localRow0 + row][ra.localCol0 + 27], TileType.SOLID, `wall at row ${row}`);
    }

    // The studio's next save drops the stale copy for good.
    assert.equal(storeRoomEdits(createProtocolWorld(), world), 0);
  });
});

test('A saved room follows the game when the game moves it; a real edit next to others is kept', () => {
  withStorage((mem) => {
    const game = createProtocolWorld();
    // Your edit of The Well, made when the game had it 4 columns further left (an older layout).
    const well = JSON.parse(JSON.stringify(game.rooms[1])) as WorldRoom;
    well.level.tiles[5][2] = TileType.CRACK;
    well.worldCol -= 4;
    mem.set(
      KEY,
      JSON.stringify({ [game.id]: { rooms: { [well.level.id]: well }, removed: [], basePos: { [well.level.id]: [game.rooms[1].worldCol - 4, game.rooms[1].worldRow] } } })
    );
    const world = applyRoomEdits(createProtocolWorld());
    const b = world.rooms.find((r) => r.level.id === 'pw_c2_puits')!;
    assert.equal(b.worldCol, game.rooms[1].worldCol, 'moved with the game');
    assert.equal(b.level.tiles[5][2], TileType.CRACK, 'your change is kept');
    assert.deepEqual(staleRoomEditsOf(world.id), []);

    // Storing remembers where the game had the room, for the next time it moves.
    const edited = loadCampaignWorld();
    edited.codeBase = codeBaseOf(createProtocolWorld());
    edited.rooms[2].level.tiles[3][3] = TileType.CRACK;
    storeRoomEdits(createProtocolWorld(), edited);
    const stored = JSON.parse(mem.get(KEY)!)[game.id];
    assert.deepEqual(stored.basePos[edited.rooms[2].level.id], [game.rooms[2].worldCol, game.rooms[2].worldRow]);
  });
});

test('A room redrawn in the former campaign comes back in La Doublure, with its new story; not if its ways in changed', () => {
  withStorage((mem) => {
    const before = createProtocolWorld();
    const pick = (id: string) => JSON.parse(JSON.stringify(before.rooms.find((r) => r.level.id === id)!)) as WorldRoom;
    const mine = pick('pw_f8_slalom');
    const [c, r] = [4, 1];
    mine.level.tiles[r][c] = TileType.ICE;
    const shut = pick('pw_h1_lisiere');
    for (const row of shut.level.tiles) row[0] = TileType.SOLID;
    mem.set(KEY, JSON.stringify({ [before.id]: { rooms: { [mine.level.id]: mine, [shut.level.id]: shut }, removed: [] } }));

    const game = createCampaign();
    const world = loadCampaign();
    const at = (w: typeof world, id: string) => w.rooms.find((q) => q.level.id === id)!;
    const room = at(world, 'pw_f8_slalom');
    assert.equal(room.level.tiles[r][c], TileType.ICE);
    assert.equal(room.level.name, at(game, 'pw_f8_slalom').level.name);
    assert.deepEqual([room.worldCol, room.worldRow], [at(game, 'pw_f8_slalom').worldCol, at(game, 'pw_f8_slalom').worldRow]);
    const told = (w: typeof world) => at(w, 'pw_f8_slalom').level.entities.filter((e) => e.kind === 'story_trigger').map((e) => e.id);
    assert.deepEqual(told(world), told(game));
    assert.deepEqual(at(world, 'pw_h1_lisiere').level.tiles, at(game, 'pw_h1_lisiere').level.tiles);
  });
});
