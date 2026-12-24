// Several players in the rooms where something lives: creatures, chases, confrontations.
import assert from 'node:assert/strict';
import test from 'node:test';
import { GameSimulation } from '../simulation';
import { isCritter } from '../simulation/critters';
import type { PlayerSlotConfig } from '../types';
import { compileWorldToContinuousPlayfield } from '../worldSchema';
import { createCampaign } from './campaign';

const IDLE = { left: false, right: false, up: false, down: false, jumpHeld: false, dashHeld: false, magnetAttract: false, magnetRepel: false };
const slots = (n: number): PlayerSlotConfig[] => Array.from({ length: n }, (_, i) => ({ index: i, colorHex: '#ffffff', inputKind: 'pad', padIndex: i }));
const world = createCampaign();

function open(id: string, n: number): GameSimulation {
  const room = world.rooms.find((r) => r.level.id === id)!;
  const place = compileWorldToContinuousPlayfield({ ...world, startRoomId: id, rooms: [{ ...room, worldCol: 0, worldRow: 0 }] }, null);
  const sim = new GameSimulation(place.level);
  sim.loadLevel(place.level, true, { worldMode: true, continuousWorld: place, multiplayer: { mode: 'coop', slots: slots(n), solidPlayers: false } });
  Object.assign(sim.level.abilities, { dash: true, envers: true });
  return sim;
}

test('three players run about in every room where something lives, and nothing breaks', () => {
  const ids = world.rooms.filter((r) => r.level.entities.some((e) => isCritter(e.kind) || e.kind === 'chase' || e.kind === 'duel')).map((r) => r.level.id);
  assert.ok(ids.length > 30, `${ids.length} rooms`);
  let falls = 0;
  for (const id of ids) {
    const sim = open(id, 3);
    let seed = 7;
    const rnd = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let inputs = [IDLE, IDLE, IDLE];
    for (let i = 0; i < 60 * 9; i++) {
      if (i % 14 === 0) inputs = inputs.map(() => ({ ...IDLE, right: rnd() < 0.7, left: rnd() < 0.2, jumpHeld: rnd() < 0.6 }));
      if (i % 11 === 0) sim.triggerJump(inputs[i % 3], i % 3);
      if (i % 47 === 0) sim.triggerDash(inputs[i % 3], i % 3);
      sim.stepMulti(1 / 60, inputs);
    }
    for (const o of [...sim.players, ...sim.critters, ...sim.chases, ...sim.duels]) assert.ok(Number.isFinite(o.x), id);
    falls += sim.deaths;
  }
  assert.ok(falls > 50, `${falls} falls`);
});

test('a confrontation goes on when one friend falls, and starts again when the last one falls', () => {
  const sim = open('pw_f57_falot', 2);
  const d = sim.duels[0];
  for (const p of sim.players) {
    p.x = p.prevX = d.left + 64 * 6;
    p.y = p.prevY = d.bottom - 64 * 3.4;
  }
  for (let i = 0; i < 60; i++) sim.stepMulti(1 / 60, [IDLE, IDLE]);
  assert.ok(d.on);
  d.hits = 1;
  sim.damagePlayer(true, sim.players[1]);
  sim.stepMulti(1 / 60, [IDLE, IDLE]);
  assert.equal(d.hits, 1);
  assert.ok(sim.players[1].bubbleRespawn);
  sim.damagePlayer(true, sim.players[0]);
  for (let i = 0; i < 60; i++) sim.stepMulti(1 / 60, [IDLE, IDLE]);
  assert.equal(d.hits, 0);
});
