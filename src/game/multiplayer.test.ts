// Several players on one screen (multiplayer/session.ts): each has a simulation of their own, and what
// they share goes from one to the others. The recorded solutions of Les Archives drive one player while
// another one stands by: the path still wins, and both see the same world all along.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createProtocolWorld } from './worlds/protocolWorld';
import { compileWorldToContinuousPlayfield } from './worldSchema';
import type { WorldData } from './types';
import { GameSimulation } from './simulation';
import { roomSpawnPoint } from './chapterStats';
import { IDLE_FRAME_INPUT, MultiplayerSession, type MultiMode, type PlayerFrameInput } from './multiplayer/session';
import type { SolverMove } from './roomSolver';

const solutions = JSON.parse(readFileSync(new URL('./worlds/archivesSolutions.json', import.meta.url), 'utf8')) as Record<string, SolverMove[]>;
const protocol = createProtocolWorld();

/** Seeded, so a test plays the same way every time (particles and the like draw random numbers). */
function withSeededRandom<T>(fn: () => T): T {
  const real = Math.random;
  let s = 12345;
  Math.random = () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
  try {
    return fn();
  } finally {
    Math.random = real;
  }
}

/** `n` players at the entrance of the first room, in a world holding only these rooms (as in the campaign). */
function makeSession(roomIds: string[], n: number, mode: MultiMode): MultiplayerSession {
  const rooms = roomIds.map((id) => {
    const r = protocol.rooms.find((room) => room.level.id === id)!;
    return { ...r, level: JSON.parse(JSON.stringify(r.level)) };
  });
  const world: WorldData = { id: 'mp', name: 'mp', startRoomId: roomIds[0], startAbilities: { ...rooms[0].level.abilities, dash: true, gravityFlip: true }, rooms, cutscenes: [] };
  const compiled = compileWorldToContinuousPlayfield(world, null);
  compiled.level.abilities = { ...compiled.level.abilities, dash: true, gravityFlip: true };
  compiled.level.entities = compiled.level.entities.filter((e) => e.kind !== 'story_trigger');
  const region = compiled.regions.find((r) => r.id === roomIds[0])!;
  const sp = roomSpawnPoint(rooms[0].level);
  const sims = Array.from({ length: n }, () => {
    const sim = new GameSimulation(compiled.level);
    sim.loadLevel(compiled.level, true, { worldMode: true, continuousWorld: compiled });
    sim.player.x = sim.player.prevX = sp.x + region.localCol0 * 64;
    sim.player.y = sim.player.prevY = sp.y + region.localRow0 * 64;
    sim.step(1 / 60, IDLE_FRAME_INPUT.held);
    return sim;
  });
  return new MultiplayerSession(mode, sims);
}

/** A recorded solution as one input per frame. */
function framesOf(moves: SolverMove[]): PlayerFrameInput[] {
  const out: PlayerFrameInput[] = [];
  for (const m of moves) {
    const hold = m.holdFrames ?? (m.jump === 'none' ? 0 : m.frames);
    for (let i = 0; i < m.frames; i++) {
      out.push({
        held: { ...IDLE_FRAME_INPUT.held, left: m.dx < 0, right: m.dx > 0, up: m.dy < 0, down: m.dy > 0, jumpHeld: i < hold },
        jump: i === 0 && m.jump === 'press',
        dash: i === 0 && m.dash,
        flip: i === 0 && m.flip,
        respawn: false,
      });
    }
  }
  return out;
}

/** Plays player 0 along a room's solution, the others idle, and checks after every frame that all agree. */
function playAlong(roomIds: string[], n: number, mode: MultiMode) {
  return withSeededRandom(() => {
    const session = makeSession(roomIds, n, mode);
    const [a, ...others] = session.players.map((p) => p.sim);
    let maxX = a.player.x;
    for (const inp of framesOf(solutions[roomIds[0]])) {
      session.step(1 / 60, [inp]);
      maxX = Math.max(maxX, a.player.x);
      for (const b of others) {
        assert.equal(b.switchBlockOn, a.switchBlockOn, 'the selectors agree');
        assert.deepEqual([...b.brokenCrackCells].sort(), [...a.brokenCrackCells].sort(), 'the cracked walls agree');
        assert.deepEqual(b.dashCrystals.map((d) => d.active), a.dashCrystals.map((d) => d.active), 'the crystals agree');
      }
    }
    return { session, a, others, maxX };
  });
}

test('Multiplayer: with a second player standing by, the Selector is still solved, and both see its toggles', () => {
  const { a, maxX } = playAlong(['pw_j1_selecteur'], 2, 'coop');
  assert.ok(a.deaths === 0, 'player 1 did not die');
  const region = a.continuousRegions.find((r) => r.id === 'pw_j1_selecteur')!;
  assert.ok(maxX > (region.localCol0 + region.cols - 1) * 64, 'player 1 reached the way out');
});

test('Multiplayer: a cracked wall broken by one is broken for all (the Load-Bearing Wall, 3 players)', () => {
  const { a, others } = playAlong(['pw_j2_mur_porteur'], 3, 'coop');
  assert.ok(a.brokenCrackCells.size > 0);
  for (const b of others) assert.equal(b.brokenCrackCells.size, a.brokenCrackCells.size);
});

test('Multiplayer: a crystal taken by one is gone for all (the Budget)', () => {
  const { a } = playAlong(['pw_j3_budget'], 2, 'race');
  assert.equal(a.deaths, 0);
});

test('Multiplayer co-op: one death restarts the room for everyone, counted against the one who died', () => {
  withSeededRandom(() => {
    const session = makeSession(['pw_j1_selecteur'], 3, 'coop');
    for (let i = 0; i < 10; i++) session.step(1 / 60, []);
    session.step(1 / 60, [undefined, { ...IDLE_FRAME_INPUT, respawn: true }]);
    assert.ok(session.players.every((p) => p.sim.celesteRespawn), 'everyone restarts');
    for (let i = 0; i < 90; i++) session.step(1 / 60, []);
    assert.ok(session.players.every((p) => !p.sim.celesteRespawn), 'everyone is back');
    assert.deepEqual(session.players.map((p) => p.deaths), [0, 1, 0]);
  });
});

test('Multiplayer race: a death sends back only the one who died', () => {
  withSeededRandom(() => {
    const session = makeSession(['pw_j1_selecteur'], 2, 'race');
    for (let i = 0; i < 10; i++) session.step(1 / 60, []);
    session.step(1 / 60, [undefined, { ...IDLE_FRAME_INPUT, respawn: true }]);
    assert.equal(session.players[0].sim.celesteRespawn, null);
    assert.ok(session.players[1].sim.celesteRespawn);
  });
});

test('Multiplayer race: the first one into the next room scores, and brings the other along', () => {
  const { session, a, others } = playAlong(['pw_j1_selecteur', 'pw_j2_mur_porteur'], 2, 'race');
  for (let i = 0; i < 20; i++) session.step(1 / 60, []);
  assert.equal(a.currentRegionId, 'pw_j2_mur_porteur');
  assert.equal(others[0].currentRegionId, 'pw_j2_mur_porteur', 'player 2 was brought into the room');
  assert.deepEqual(session.players.map((p) => p.points), [1, 0]);
  assert.equal(session.lastWin?.player, 0);
});

test('Multiplayer: a power module taken by one gives the power to all', () => {
  withSeededRandom(() => {
    const session = makeSession(['pw_j1_selecteur'], 2, 'coop');
    const [a, b] = session.players.map((p) => p.sim);
    // A module right where the first player stands (the room has none of its own).
    for (const sim of [a, b]) {
      sim.level.abilities.doubleJump = false;
      sim.abilityPickups.push({ id: 'test_module', abilityKey: 'doubleJump', x: a.player.x, y: a.player.y, collected: false, phase: 0 });
    }
    // The second one stands far away.
    b.player.x = b.player.prevX = a.player.x + 400;
    session.step(1 / 60, []);
    assert.equal(a.level.abilities.doubleJump, true);
    assert.equal(b.level.abilities.doubleJump, true, 'the other player got the power');
    assert.ok(b.abilityPickups.find((ap) => ap.id === 'test_module')!.collected);
  });
});
