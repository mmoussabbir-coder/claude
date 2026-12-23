// The rules every enemy keeps, whatever its kind: it warns, it never cheats, a dash breaks it and gives the dash
// back, the cold really stops it, and a new try finds it where it was.

import test from 'node:test';
import assert from 'node:assert/strict';
import { createEmptyLevel } from './levelSchema';
import { GameSimulation, type EnemyEntity, type InputState } from './simulation';
import { zonesOf } from './simulation/enemyAI/zones';
import { TILE_SIZE as T, TileType, type EntityKind } from './types';

const IDLE: InputState = { left: false, right: false, up: false, down: false, jumpHeld: false };
const DT = 1 / 60;
const FLOOR = 11;

const KINDS = [
  'sentinel', 'drone', 'turret', 'jumper', 'shield', 'blinker', 'shooter', 'parasite', 'alarm', 'magnet', 'manta',
  'cutter', 'lens', 'coil', 'tether', 'lattice', 'horizon', 'pendulum', 'glaive', 'dredge', 'boss',
] as const satisfies readonly EntityKind[];
type Kind = (typeof KINDS)[number];

/** Those whose danger is always there to see, and always moves the same way. */
const CLOCKWORK: readonly Kind[] = ['tether', 'lattice', 'horizon', 'pendulum'];
const ON_GROUND: readonly Kind[] = ['sentinel', 'jumper', 'shield', 'shooter', 'cutter', 'glaive', 'dredge'];

/** A closed room, a pit on each side of the ground, one enemy in the middle, her at `col`. */
function arena(kind: Kind, col = 7): { sim: GameSimulation; e: EnemyEntity; hits: number[] } {
  const lvl = createEmptyLevel(`salle ${kind}`, 4, 30, 15);
  for (let r = 0; r < 15; r++) for (let c = 0; c < 30; c++) lvl.tiles[r][c] = r === 0 || c === 0 || r === 14 || c === 29 || (r >= FLOOR && c > 3 && c < 26) ? TileType.SOLID : TileType.AIR;
  lvl.precision = true;
  lvl.abilities = { ...lvl.abilities, dash: true, freeze: true };
  const row = ON_GROUND.includes(kind) ? FLOOR - 1 : kind === 'pendulum' ? 1 : 6;
  if (kind === 'manta') for (let c = 9; c < 21; c++) lvl.tiles[FLOOR][c] = TileType.WATER;
  lvl.entities = [
    { id: 'depart', kind: 'spawn', col, row: FLOOR - 1 },
    { id: 'sortie', kind: 'exit', col: 25, row: FLOOR - 1 },
    { id: 'lui', kind, col: 15, row: kind === 'manta' ? FLOOR : row, ...(kind === 'turret' ? { rotation: 0 as const } : {}) },
  ];
  const sim = new GameSimulation(lvl);
  const e = sim.enemies[0];
  const hits: number[] = [];
  sim.damagePlayer = () => {
    hits.push(sim.worldTime);
  };
  return { sim, e, hits };
}

const put = (sim: GameSimulation, x: number, y: number) => Object.assign(sim.player, { x, y, prevX: x, prevY: y, vx: 0, vy: 0 });
const pose = (e: EnemyEntity) => JSON.stringify([e.x, e.y, e.state, e.timer, e.coilSegs, e.tetherNodes, e.latticeShards.map((s) => [s.x, s.y]), e.pendTheta, e.glaiveBoomerangs.map((b) => [b.x, b.y])].map((v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v)));
/** She walks to and fro on the ground for `seconds`. */
function live(sim: GameSimulation, seconds: number, each: (t: number) => void = () => undefined): void {
  for (let i = 0; i < seconds / DT; i++) {
    const t = i * DT;
    put(sim, (13 + Math.sin(t * 0.613) * 7) * T, FLOOR * T - 20 - Math.max(0, Math.sin(t * 2.37)) * 250);
    sim.step(DT, IDLE);
    each(t);
  }
}

for (const kind of KINDS) {
  test(`${kind} : reste dans la salle, ne laisse rien au hasard`, () => {
    const runs = [arena(kind), arena(kind)].map(({ sim, e }) => {
      const out: string[] = [];
      live(sim, 40, () => {
        assert.ok(e.x > T * 0.9 && e.x < 29.1 * T && e.y > T * 0.5 && e.y < 14 * T, `${kind} est sorti : ${e.x / T}, ${e.y / T}`);
        const inGround = sim.isTileSolid(Math.floor(e.x / T), Math.floor(e.y / T), false);
        if (kind !== 'dredge' && kind !== 'manta') assert.ok(!inGround, `${kind} est dans un mur : ${e.x / T}, ${e.y / T} (${e.state})`);
        out.push(pose(e));
      });
      assert.ok(e.alive);
      return out;
    });
    assert.deepEqual(runs[0], runs[1], 'deux essais pareils donnent la même chose');
    assert.ok(new Set(runs[0]).size > 20 || kind === 'parasite' || kind === 'turret', `${kind} ne fait rien`);
  });

  test(`${kind} : prévient avant de faire mal`, () => {
    const { sim, e, hits } = arena(kind);
    let rising = -1;
    let last = 0;
    const lengths: number[] = [];
    live(sim, 60, (t) => {
      if (e.chargeAmt > 0 && rising < 0) rising = t;
      if (e.chargeAmt === 0 && rising >= 0) {
        // Out of sight in the middle of a warning, it gives up: that is no attack.
        if (last > 0.85) lengths.push(t - rising);
        rising = -1;
      }
      last = e.chargeAmt;
    });
    if (!CLOCKWORK.includes(kind) && kind !== 'shield') {
      assert.ok(lengths.length >= 4, `${kind} n'attaque presque jamais (${lengths.length} fois en 60 s)`);
      // The angry guardian is the only one allowed to be a little faster.
      assert.ok(Math.min(...lengths) >= 0.43, `${kind} ne prévient que ${Math.min(...lengths).toFixed(2)} s`);
    }
    // Then she stands still in front of it: whoever does not move gets hit.
    for (let i = 0; i < 600; i++) {
      put(sim, 12.5 * T, FLOOR * T - 20);
      sim.step(DT, IDLE);
    }
    if (kind !== 'alarm') assert.ok(hits.length > 0, `${kind} n'est un danger pour personne`);
  });

  test(`${kind} : un dash le détruit et rend le dash`, () => {
    const { sim, e } = arena(kind);
    const p = sim.player;
    for (let i = 0; i < 60 * 80 && e.alive; i++) {
      // Dashes at whatever shows as breakable, from the side that lets her in.
      const from = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => ({ x: e.x + Math.cos((k * Math.PI) / 4) * 20, y: e.y + Math.sin((k * Math.PI) / 4) * 20 }));
      const way = from.map((f) => zonesOf(e, f).find((z) => z.dash === 'kill')).find(Boolean);
      const side = from.find((f) => zonesOf(e, f).some((z) => z.dash === 'kill'));
      sim.hitstop = 0;
      if (way && side && i % 30 === 29) {
        put(sim, way.x + (side.x - e.x) * 0.5, way.y + (side.y - e.y) * 0.5);
        Object.assign(p, { dashTimer: 0.1, dashDirX: 1, dashDirY: 0, airDashUsed: true, dashCd: 0.5, invuln: 0 });
      } else put(sim, e.x + 230, FLOOR * T - 20);
      sim.step(DT, IDLE);
      if (kind === 'glaive' && e.alive && e.glaiveBoomerangs[0]) {
        put(sim, e.glaiveBoomerangs[0].x, e.glaiveBoomerangs[0].y);
        p.dashTimer = 0.1;
      }
    }
    assert.equal(e.alive, false, `${kind} ne meurt jamais`);
    assert.equal(p.airDashUsed, false, 'le dash revient');
    assert.ok(p.dashCd <= 0);
  });

  if (kind !== 'boss')
    test(`${kind} : le gel l'arrête, et un dash le casse`, () => {
      const { sim, e, hits } = arena(kind);
      live(sim, 2);
      e.invulnTimer = 0;
      const at = zonesOf(e, e)[0];
      put(sim, at.x + 70, at.y);
      sim.player.freezeCd = 0;
      sim.triggerFreeze();
      sim.step(DT, IDLE);
      const still = pose(e);
      hits.length = 0;
      for (let i = 0; i < 60; i++) {
        const z = zonesOf(e, sim.player)[i % zonesOf(e, sim.player).length];
        put(sim, z.x, z.y);
        sim.player.dashTimer = 0;
        sim.step(DT, IDLE);
      }
      assert.equal(pose(e), still, `${kind} bouge encore`);
      assert.equal(hits.length, 0, `${kind} gelé fait encore mal`);
      const z = zonesOf(e, sim.player)[0];
      sim.hitstop = 0;
      put(sim, z.x + 8, kind === 'dredge' ? FLOOR * T - 20 : z.y);
      Object.assign(sim.player, { dashTimer: 0.1, dashDirX: -1, dashDirY: 0 });
      sim.step(DT, IDLE);
      assert.equal(e.alive, false, `${kind} gelé ne casse pas`);
    });

  test(`${kind} : un nouvel essai le remet à sa place`, () => {
    const { sim, e } = arena(kind);
    const start = pose(e);
    live(sim, 5);
    if (kind !== 'boss' && kind !== 'parasite') e.alive = false;
    sim.resetEnemies();
    assert.equal(pose(e), start);
    assert.equal(e.alive, true);
  });
}

test('le bouclier pare de face, casse de dos', () => {
  for (const [side, dies] of [[1, false], [-1, true]] as const) {
    const { sim, e } = arena('shield');
    e.facing = 1;
    put(sim, e.x + side * 24, e.y);
    Object.assign(sim.player, { dashTimer: 0.1, dashDirX: -side, dashDirY: 0 });
    sim.step(DT, IDLE);
    assert.equal(!e.alive, dies);
  }
});

test('le sauteur ne se jette jamais dans le vide', () => {
  const { sim, e } = arena('jumper');
  for (let i = 0; i < 60 * 20; i++) {
    put(sim, Math.max(2 * T, e.x - 200), FLOOR * T - 20);
    sim.step(DT, IDLE);
    assert.ok(e.y < FLOOR * T, `tombé en ${e.x / T}`);
  }
  assert.ok(e.x < 5.5 * T, 'il est venu aussi près que le sol le permet');
});
