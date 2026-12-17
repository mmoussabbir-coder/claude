// Conveyor belts: per-belt speed (studio setting) and the momentum kept when jumping off one.

import assert from 'node:assert/strict';
import test from 'node:test';
import { CONVEYOR_SPEEDS, conveyorSpeed, conveyorSpeedCode, withConveyorSpeed } from './conveyors';
import { applyBrushAt, rotateCellAt } from './editorLogic';
import { cloneLevel, createEmptyLevel, parseLevelJson, serializeLevelJson } from './levelSchema';
import { levelPortalNetwork, packPortal, portalTrip } from './portals';
import { GameSimulation, type InputState } from './simulation';
import { PALETTE_ITEMS, TileType, type LevelData } from './types';

const input = (right = false): InputState => ({ left: false, right, up: false, down: false, jumpHeld: false });

/** A floor with a right-moving belt from col 3 to 30, Nova standing on it at col 4. */
function beltRoom(speedCode: number): LevelData {
  const lvl = createEmptyLevel('Belt', 0, 70, 14);
  for (let c = 1; c < 69; c++) lvl.tiles[12][c] = TileType.SOLID;
  for (let c = 3; c < 30; c++) {
    lvl.tiles[11][c] = TileType.CONVEY_R;
    lvl.rotations![11][c] = withConveyorSpeed(0, speedCode);
  }
  lvl.entities = lvl.entities.filter((e) => e.kind !== 'spawn' && e.kind !== 'exit');
  lvl.entities.push({ id: 'sp', kind: 'spawn', col: 4, row: 10 });
  return lvl;
}

test('Belt speed is a per-belt setting, kept by the editor and saves; old belts stay normal', () => {
  assert.equal(conveyorSpeed(0), 1, 'a belt from before the setting runs at normal speed');
  for (const s of CONVEYOR_SPEEDS) assert.equal(conveyorSpeed(withConveyorSpeed(1, s.code)), s.mult);
  assert.equal(withConveyorSpeed(3, 4) & 3, 3, 'the rotation bits are untouched');

  const item = PALETTE_ITEMS.find((p) => p.id === 'tile_convey_r')!;
  let lvl = createEmptyLevel('Belt', 0, 20, 10);
  lvl = applyBrushAt(lvl, 5, 7, item, withConveyorSpeed(0, 4));
  assert.equal(conveyorSpeedCode(lvl.rotations![7][5]), 4, 'the brush stamps the speed');
  const flipped = rotateCellAt(lvl, 5, 7).level;
  assert.equal(flipped.tiles[7][5], TileType.CONVEY_L, 'the rotate tool flips the belt');
  assert.equal(conveyorSpeedCode(flipped.rotations![7][5]), 4, 'and keeps its speed');
  assert.equal(conveyorSpeedCode(cloneLevel(flipped).rotations![7][5]), 4);
  const parsed = parseLevelJson(serializeLevelJson(flipped));
  assert.ok(parsed.ok);
  if (parsed.ok) assert.equal(conveyorSpeedCode(parsed.level.rotations![7][5]), 4, 'JSON keeps it');
});

test('A faster or slower belt carries Nova and crates at that speed', () => {
  const carried = (code: number) => {
    const sim = new GameSimulation(beltRoom(code));
    for (let i = 0; i < 20; i++) sim.step(1 / 60, input());
    const x0 = sim.player.x;
    for (let i = 0; i < 60; i++) sim.step(1 / 60, input());
    return sim.player.x - x0;
  };
  const normal = carried(0);
  assert.ok(normal > 130 && normal < 175, `normal belt ≈ 155 px/s (${Math.round(normal)})`);
  assert.ok(Math.abs(carried(4) / normal - 2) < 0.12, 'Turbo is twice as fast');
  assert.ok(Math.abs(carried(1) / normal - 0.5) < 0.08, 'Lent is half as fast');

  const crateCarried = (code: number) => {
    const lvl = beltRoom(code);
    lvl.entities.push({ id: 'cr', kind: 'crate', col: 8, row: 10 });
    const sim = new GameSimulation(lvl);
    for (let i = 0; i < 20; i++) sim.step(1 / 60, input());
    const cx0 = sim.crates[0].x;
    for (let i = 0; i < 40; i++) sim.step(1 / 60, input());
    return sim.crates[0].x - cx0;
  };
  const ratio = crateCarried(3) / crateCarried(0);
  assert.ok(Math.abs(ratio - 1.5) < 0.12, `a Rapide belt carries a crate 1.5× as fast as a normal one (${ratio.toFixed(2)}×)`);
});

test('Jumping off a belt keeps its speed for the whole jump: no sudden loss in the air', () => {
  for (const hold of [true, false]) {
    const sim = new GameSimulation(beltRoom(0));
    for (let i = 0; i < 40; i++) sim.step(1 / 60, input(hold));
    sim.triggerJump(input(hold));
    let prev = sim.player.vx;
    const start = prev;
    let worstAirDrop = 0;
    let frames = 0;
    for (let i = 0; i < 120; i++) {
      sim.step(1 / 60, { ...input(hold), jumpHeld: true });
      if (i > 4 && sim.player.grounded) break;
      worstAirDrop = Math.max(worstAirDrop, prev - sim.player.vx);
      prev = sim.player.vx;
      frames++;
    }
    assert.ok(frames > 30, 'a real jump');
    assert.ok(worstAirDrop < 8, `${hold ? 'holding right' : 'no input'}: no sudden drop in the air (worst ${worstAirDrop.toFixed(1)} px/s in a frame)`);
    assert.ok(prev > start * 0.6, `${hold ? 'holding right' : 'no input'}: most of the speed is still there at landing (${Math.round(prev)} of ${Math.round(start)})`);
  }

  // Landing faster than a run eases back to run speed instead of being cut in one frame.
  const sim = new GameSimulation(beltRoom(4));
  for (let i = 0; i < 40; i++) sim.step(1 / 60, input(true));
  sim.triggerJump(input(true));
  let landed = false;
  let prev = sim.player.vx;
  let worst = 0;
  for (let i = 0; i < 160; i++) {
    sim.step(1 / 60, input(true));
    if (i > 4 && sim.player.grounded) landed = true;
    if (landed) worst = Math.max(worst, prev - sim.player.vx);
    prev = sim.player.vx;
  }
  assert.ok(landed);
  assert.ok(worst < 40, `after landing, speed eases down (worst ${worst.toFixed(1)} px/s in a frame)`);
  assert.ok(Math.abs(sim.player.vx - 325) < 12, `and settles at run speed (${Math.round(sim.player.vx)})`);
});

test('Portal trips as the player is told: two-way, loop, one way, exit only', () => {
  let lvl = createEmptyLevel('Trips', 0, 40, 12);
  const portal = PALETTE_ITEMS.find((p) => p.id === 'tile_portal')!;
  const put = (col: number, channel: number, place: number, exitOnly = false) => {
    lvl = applyBrushAt(lvl, col, 9, portal, packPortal({ rot: 0, channel, exitOnly, place }));
  };
  put(3, 0, 1);
  put(8, 0, 2); // Cyan: a pair
  put(13, 1, 1);
  put(18, 1, 2);
  put(23, 1, 3); // Magenta: a loop of three
  put(28, 2, 1);
  put(33, 2, 2, true); // Ambre: into an exit-only portal
  const net = levelPortalNetwork(lvl);
  const trip = (col: number) => portalTrip(net, net.at(col, 9)!);
  assert.equal(trip(3), 'twoWay');
  assert.equal(trip(13), 'loop');
  assert.equal(trip(28), 'oneWay', 'it leads to an exit-only portal: no way back through it');
  assert.equal(trip(33), 'exitOnly');
});

/** A floor of Mag-Grip (or plain solid) from col 1 to 40, Nova standing on it at col 4. */
function gripRoom(sticky: boolean): GameSimulation {
  const lvl = createEmptyLevel('Grip', 0, 44, 14);
  for (let c = 1; c < 43; c++) lvl.tiles[12][c] = sticky ? TileType.STICKY : TileType.SOLID;
  for (let c = 1; c < 43; c++) lvl.tiles[13][c] = TileType.SOLID;
  lvl.entities = lvl.entities.filter((e) => e.kind !== 'spawn' && e.kind !== 'exit');
  lvl.entities.push({ id: 'sp', kind: 'spawn', col: 4, row: 11 });
  return new GameSimulation(lvl);
}

test('Mag-Grip glue: a slow walk, speed grabbed on landing, a shorter jump', () => {
  const sim = gripRoom(true);
  for (let i = 0; i < 60; i++) sim.step(1 / 60, input(true));
  assert.ok(Math.abs(sim.player.vx - 140) < 1, `walk held to 140 (${Math.round(sim.player.vx)})`);

  sim.player.y -= 64;
  sim.player.vx = 520;
  sim.player.grounded = false;
  for (let i = 0; i < 40 && !sim.player.grounded; i++) sim.step(1 / 60, input(true));
  assert.ok(sim.player.grounded && Math.abs(sim.player.vx) <= 141, `landing grabs her speed (${Math.round(sim.player.vx)})`);

  const apex = (sticky: boolean) => {
    const s = gripRoom(sticky);
    for (let i = 0; i < 20; i++) s.step(1 / 60, input());
    const y0 = s.player.y;
    s.player.jumpBuf = 0.1;
    let top = y0;
    for (let i = 0; i < 50; i++) {
      s.step(1 / 60, { ...input(), jumpHeld: true });
      top = Math.min(top, s.player.y);
    }
    return y0 - top;
  };
  const normal = apex(false);
  const glued = apex(true);
  assert.ok(glued < normal * 0.85 && glued > normal * 0.6, `shorter jump (${Math.round(glued)} vs ${Math.round(normal)} px)`);
});

test('Mag-Grip: no run-up in the air either, not even a hyperdash off its edge', () => {
  const topSpeed = (sticky: boolean, hyper: boolean) => {
    const sim = gripRoom(sticky);
    for (let i = 0; i < 30; i++) sim.step(1 / 60, input(true));
    if (hyper) sim.triggerDash({ ...input(true), dashHeld: true });
    sim.step(1 / 60, input(true));
    sim.player.jumpBuf = 0.1;
    let top = 0;
    for (let i = 0; i < 40; i++) {
      sim.step(1 / 60, { ...input(true), jumpHeld: true });
      if (!sim.player.grounded && sim.player.dashTimer <= 0) top = Math.max(top, Math.abs(sim.player.vx));
    }
    return top;
  };
  assert.ok(topSpeed(true, false) <= 141, `a jump off the glue stays at a sticky walk (${Math.round(topSpeed(true, false))})`);
  assert.ok(topSpeed(false, false) > 300, 'the same jump off plain floor picks up a run');
  assert.ok(topSpeed(true, true) <= 141, `a hyperdash off the glue is only a hop (${Math.round(topSpeed(true, true))})`);
  assert.ok(topSpeed(false, true) > 500, 'off plain floor the hyperdash keeps its speed');
});
