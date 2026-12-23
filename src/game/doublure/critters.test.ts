// The creatures of the theatre: what each one does, and that each has its answer.

import assert from 'node:assert/strict';
import test from 'node:test';
import { makeRoomSim } from '../roomSolver';
import { CUT_STUCK, MASK_WAKES, MITE_BACK, needleRun, needleSide } from '../simulation/critters';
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

test('the needle pricks where its thread is on her side, and passes behind her everywhere else', () => {
  const behind = stage('aiguille14,11', 17);
  const k = behind.critters[0];
  const [a, b] = needleRun(behind, k);
  assert.ok(k.hx - a > 64 * 8 && b - k.hx > 64 * 8, 'it has room to sew');
  assert.equal(needleSide(k, 14.5 * 64), 0);
  assert.equal(needleSide(k, 17.5 * 64), 1);
  let past = 0;
  for (let i = 0; i < 600; i++) {
    behind.step(1 / 60, IDLE);
    if (Math.abs(k.x - behind.player.x) < 20) past++;
  }
  assert.ok(past > 5, 'it did go through where she stands');
  assert.equal(behind.deaths, 0);

  const front = stage('aiguille14,11', 20);
  run(front, 8, IDLE, () => front.deaths > 0);
  assert.equal(front.deaths, 1);
  // Given the other side to begin with, it is the other way round.
  const back = stage('aiguille14,11b', 20);
  run(back, 8);
  assert.equal(back.deaths, 0);
});

test('the mask bites whoever stays in front of it; whoever turns the set in time is left alone', () => {
  const still = stage('masque14,10', 17);
  run(still, MASK_WAKES - 0.3);
  assert.equal(still.deaths, 0);
  run(still, 1.5, IDLE, () => still.deaths > 0);
  assert.equal(still.deaths, 1);

  const wise = stage('masque14,10', 17);
  for (let i = 0; i < 8; i++) {
    run(wise, 1);
    wise.triggerFlip();
  }
  assert.equal(wise.deaths, 0);
  assert.ok(wise.worldSide === 0 || wise.worldSide === 1);

  // It aims a moment before it goes: whoever runs is no longer there.
  const quick = stage('masque14,8', 9);
  run(quick, 3, { ...IDLE, right: true });
  assert.equal(quick.deaths, 0);
});

test('after a fall everybody is back in place', () => {
  const sim = stage('sac14,2 mite20,10 ciseaux26,11 pate22,11 aiguille8,5 masque20,3', 14);
  run(sim, 2, IDLE, () => sim.deaths > 0);
  run(sim, 1.5);
  // (The needle never stops sewing: it only starts again from its place.)
  for (const k of sim.critters) if (k.kind !== 'aiguille') assert.ok(Math.abs(k.x - k.hx) < 180 && Math.abs(k.y - k.hy) < 180, k.kind);
});
