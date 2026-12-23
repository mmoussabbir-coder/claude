// The creatures of the theatre: what each one does, and that each has its answer.

import assert from 'node:assert/strict';
import test from 'node:test';
import { makeRoomSim } from '../roomSolver';
import { CUT_STUCK, MITE_BACK } from '../simulation/critters';
import { compileAsciiRoom } from '../worlds/asciiRooms';
import { beasts, draw } from './draw';

const IDLE = { left: false, right: false, up: false, down: false, jumpHeld: false, dashHeld: false, magnetAttract: false, magnetRepel: false };
type Sim = ReturnType<typeof makeRoomSim>;

/** An empty stage of 30 × 14, floor at row 11, she stands at column `at`. */
function stage(what: string, at: number): Sim {
  const room = compileAsciiRoom({ id: 'pw_c99_essai', name: 'x', x: 0, y: 0, map: draw('30x14 .0,1,29,11'), extra: beasts(what) }, 0);
  const sim = makeRoomSim(room, { abilities: { dash: true, gravityFlip: false, envers: true } });
  sim.player.x = sim.player.prevX = (at + 0.5) * 64;
  sim.player.y = sim.player.prevY = 11.6 * 64;
  for (let i = 0; i < 10; i++) sim.step(1 / 60, IDLE);
  return sim;
}
const run = (sim: Sim, sec: number, input = IDLE, until?: () => boolean): number => {
  for (let i = 0; i < sec * 60; i++) {
    if (until?.()) return i / 60;
    sim.step(1 / 60, input);
  }
  return sec;
};

test('the moth comes to her light and kills; a dash burns it and gives the dash back; it returns', () => {
  const caught = stage('mite14,10', 10);
  run(caught, 4, IDLE, () => caught.deaths > 0);
  assert.equal(caught.deaths, 1);

  const sim = stage('mite14,11', 10);
  const right = { ...IDLE, right: true, dashHeld: true };
  run(sim, 2, IDLE, () => Math.abs(sim.critters[0].x - sim.player.x) < 130);
  sim.triggerDash(right);
  run(sim, 0.3, right);
  assert.equal(sim.deaths, 0);
  assert.equal(sim.critters[0].state, 'gone');
  assert.ok(!sim.player.airDashUsed && sim.player.dashCd <= 0);
  run(sim, MITE_BACK, { ...IDLE, right: true });
  assert.notEqual(sim.critters[0].state, 'gone');
});

test('nobody is seen from the other side of the set', () => {
  for (const kind of ['mite', 'sac', 'ciseaux', 'pate']) {
    const sim = stage(`${kind}14,11b`, 14);
    run(sim, 2);
    assert.equal(sim.deaths, 0, kind);
    assert.equal(sim.critters[0].state, 'home', kind);
  }
});

test('the sandbag falls on whoever stays underneath, not on whoever runs past, and climbs back', () => {
  const still = stage('sac14,2', 14);
  run(still, 2, IDLE, () => still.deaths > 0);
  assert.equal(still.deaths, 1);

  const sim = stage('sac14,2', 8);
  run(sim, 2.5, { ...IDLE, right: true });
  assert.equal(sim.deaths, 0);
  const bag = sim.critters[0];
  assert.notEqual(bag.state, 'home', 'it did fall');
  run(sim, 7);
  assert.equal(bag.state, 'home');
});

test('the scissors run straight, stick in the wall, and throw her up from there', () => {
  const sim = stage('ciseaux4,11', 9);
  const cut = sim.critters[0];
  run(sim, 1, IDLE, () => cut.state === 'act');
  assert.equal(cut.state, 'act');
  run(sim, 1, IDLE, () => cut.x > sim.player.x - 230);
  sim.triggerJump({ ...IDLE, jumpHeld: true });
  run(sim, 2.5, { ...IDLE, jumpHeld: true }, () => cut.state === 'rest');
  assert.equal(sim.deaths, 0, 'jumped over');
  assert.equal(cut.state, 'rest');
  // Fallen on from above while they are stuck.
  sim.player.x = sim.player.prevX = cut.x;
  sim.player.y = sim.player.prevY = cut.y - 150;
  sim.player.vy = 0;
  run(sim, CUT_STUCK - 0.6, IDLE, () => sim.player.vy < -500);
  assert.ok(sim.player.vy < -500);
  assert.equal(sim.deaths, 0);
});

test('the blot jumps when she jumps, and goes underneath nothing else', () => {
  const sim = stage('pate18,11', 12);
  const blot = sim.critters[0];
  const y = blot.y;
  run(sim, 0.5);
  assert.ok(Math.abs(blot.y - y) < 2, 'stays down while she stands');
  sim.triggerJump({ ...IDLE, jumpHeld: true });
  run(sim, 0.35, { ...IDLE, jumpHeld: true });
  assert.ok(blot.y < y - 100);
  run(sim, 2);
  assert.ok(Math.abs(blot.y - y) < 2);
});

test('after a fall everybody is back in place', () => {
  const sim = stage('sac14,2 mite20,10 ciseaux26,11 pate22,11', 14);
  run(sim, 2, IDLE, () => sim.deaths > 0);
  run(sim, 1.5);
  for (const k of sim.critters) assert.ok(Math.abs(k.x - k.hx) < 180 && Math.abs(k.y - k.hy) < 180, k.kind);
});
