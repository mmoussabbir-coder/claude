// The creatures of the printed looks. Each look draws every kind in its own hand (theatre/creatures.ts,
// affiche/creatures.ts, encre/creatures.ts); this file says what is shown when, once for all of them:
//  - what is about to happen is announced (the path of an attack, the place where it lands, the ground it covers);
//  - what kills is red, what lets her in has the colour of what helps.

import type { EnemyEntity, GameSimulation } from '../simulation';
import { bladeAt } from '../simulation/enemyAI/common';
import { SHOCK_RADIUS } from '../simulation/enemyAI/parasite';
import { bobOf } from '../simulation/enemyAI/zones';
import type { GameStyle } from '../style';
import { clamp } from './helpers';
import { enemyPowers, powersOf, type Spot } from './powers';
import { AFFICHE_CREATURES } from './affiche/creatures';
import { ENCRE_CREATURES } from './encre/creatures';
import { THEATRE_CREATURES } from './theatre/creatures';

export type Ctx = CanvasRenderingContext2D;
export type EnemyKind = EnemyEntity['kind'];

export interface Creatures {
  /** The path an attack will take. `k`: 0 it begins to warn, 1 it goes. `locked`: it no longer moves. */
  path(c: Ctx, pts: readonly Spot[], k: number, locked: boolean, time: number): void;
  /** Where something will land, or come out. `up` points away from the ground. */
  spot(c: Ctx, x: number, y: number, up: 1 | -1, k: number, time: number): void;
  /** A circle of ground: `k` 0..1 it fills up, over 1 it bursts. */
  circle(c: Ctx, x: number, y: number, r: number, k: number, time: number): void;
  /** A ray that burns, now. */
  beam(c: Ctx, pts: readonly Spot[], time: number): void;
  /** What it looks at: a cone of light, `half` wide on each side. */
  sight(c: Ctx, x: number, y: number, ang: number, half: number, len: number, k: number): void;
  /** Something it threw. */
  shot(c: Ctx, x: number, y: number, vx: number, vy: number, r: number): void;
  /** The creature itself, whatever it is doing. */
  body: Record<EnemyKind, (c: Ctx, e: EnemyEntity, time: number) => void>;
}

/** Asked at each call: the looks and this file import one another. */
const handOf = (look: GameStyle): Creatures => (look === 'theatre' ? THEATRE_CREATURES : look === 'affiche' ? AFFICHE_CREATURES : ENCRE_CREATURES);

/** All of them, then what is being done to them. `v`: the world in view. */
export function drawCreatures(look: Exclude<GameStyle, 'neon'>, c: Ctx, sim: GameSimulation, v: { x: number; y: number; w: number; h: number }): void {
  const d = handOf(look);
  for (const e of sim.enemies) {
    if (!e.alive && e.koTimer <= 0) continue;
    const far = reachOf(e);
    if (e.x < v.x - far || e.x > v.x + v.w + far || e.y < v.y - far || e.y > v.y + v.h + far) continue;
    drawCreature(d, c, e, sim.worldTime, e.alive ? 1 : clamp(e.koTimer / (e.kind === 'boss' ? 0.85 : 0.36), 0, 1));
  }
  const powers = powersOf(look);
  if (powers) enemyPowers(powers, c, sim);
}
/** A line of attack, a blade on its way or a long arm goes further than the creature. */
export const reachOf = (e: EnemyEntity): number => (e.kind !== 'pendulum' && (e.state === 'active' || e.state === 'swim') ? 160 : 820);

/** What it is about to do, under it. */
function tells(d: Omit<Creatures, 'body'>, c: Ctx, e: EnemyEntity, time: number): void {
  const k = clamp(e.chargeAmt, 0, 1);
  const warn = k > 0;
  switch (e.kind) {
    case 'sentinel':
      if (warn) d.path(c, [{ x: e.x + e.facing * 34, y: e.y + 4 }, { x: e.x + e.facing * (60 + 130 * k), y: e.y + 4 }], k, true, time);
      break;
    case 'drone':
      if (e.state === 'telegraph' && e.strikeTarget) d.path(c, [e, e.strikeTarget], k, e.aimLocked, time);
      else d.sight(c, e.x, e.y + 14, Math.PI / 2, 0.5, 250, 0);
      break;
    case 'turret':
      if (warn && e.state === 'telegraph') d.path(c, [ahead(e, e.aimAngle, 44), ahead(e, e.aimAngle, 90 + 230 * k)], k, false, time);
      break;
    case 'jumper':
      if (e.state === 'charge' && e.strikeTarget) {
        const to = e.strikeTarget;
        if (Math.abs(to.x - e.x) > 30) d.path(c, arch(e.x, e.y, to.x, e.y, 122), k, true, time);
        d.spot(c, to.x, to.y, 1, k, time);
      }
      break;
    case 'blinker':
      if (e.state === 'telegraph') {
        const to = e.anchors[e.nextAnchorIdx];
        if (to) d.circle(c, to.x, to.y, 27, k, time);
      }
      break;
    case 'shooter':
      if (e.shooterLaserStart && e.shooterLaserEnd) d.path(c, [e.shooterLaserStart, e.shooterLaserEnd], e.state === 'burst' ? 1 : k, e.aimLocked || e.state === 'burst', time);
      break;
    case 'parasite':
      if (warn) d.circle(c, e.x, e.y, SHOCK_RADIUS, k, time);
      else if (e.state === 'burst') d.circle(c, e.x, e.y, SHOCK_RADIUS, 2 - clamp(e.timer / 0.32, 0, 1), time);
      break;
    case 'alarm':
      d.sight(c, e.x, e.y, e.aimAngle, 0.5, 340, e.state === 'alarm' ? 1 : k);
      break;
    case 'magnet':
      if (warn) d.circle(c, e.x, e.y, 46, k, time);
      break;
    case 'manta':
      if (e.state === 'lock' && e.strikeTarget && e.breachTarget) {
        d.path(c, arch(e.breachTarget.startX, e.waterSurfaceY, e.strikeTarget.x, e.waterSurfaceY, e.waterSurfaceY - e.breachTarget.y), k, true, time);
        d.spot(c, e.strikeTarget.x, e.waterSurfaceY, 1, k, time);
      }
      break;
    case 'cutter':
      if (e.state === 'arm' && e.slashTarget) d.path(c, [{ x: e.x + e.facing * 30, y: e.y }, e.slashTarget], k, true, time);
      break;
    case 'lens':
      if (e.beamSegments.length) {
        const pts = [{ x: e.beamSegments[0].x1, y: e.beamSegments[0].y1 }, ...e.beamSegments.map((s) => ({ x: s.x2, y: s.y2 }))];
        if (e.state === 'fire') d.beam(c, pts, time);
        else d.path(c, pts, k, e.aimLocked, time);
      }
      break;
    case 'coil':
      if (e.state === 'coil' && e.strikeTarget) d.path(c, [e, e.strikeTarget], k, e.aimLocked, time);
      break;
    case 'glaive':
      if (e.state === 'windup' && e.strikeTarget) {
        const b = { startX: e.x, startY: e.y, apexX: e.strikeTarget.x, apexY: e.strikeTarget.y, curveSign: e.facing * e.surface };
        d.path(c, Array.from({ length: 31 }, (_, i) => bladeAt(b, i / 30)), k, true, time);
      }
      break;
    case 'dredge':
      if (e.state === 'telegraph' && e.strikeTarget) {
        d.path(c, [{ x: e.dredgeTelegraphX, y: e.floorY - e.surface * 10 }, e.strikeTarget], k, true, time);
        d.spot(c, e.dredgeTelegraphX, e.floorY, e.surface, k, time);
      }
      break;
    case 'boss': {
      const from = { x: e.x, y: e.y + 8 };
      const to = { x: from.x + Math.cos(e.beamAngle) * 820, y: from.y + Math.sin(e.beamAngle) * 820 };
      if (e.beamTelegraph) d.path(c, [from, to], k, true, time);
      if (e.beamActive) d.beam(c, [from, to], time);
      if (e.state === 'pylon_tele') for (const p of e.bossPylonTargets) d.path(c, [p, { x: p.x + Math.cos(p.aimAngle) * 480, y: p.y + Math.sin(p.aimAngle) * 480 }], k, p.locked, time);
      if (e.state === 'slam_rise' || e.state === 'slam') d.spot(c, e.x, e.floorY, 1, e.state === 'slam' ? 1 : k, time);
      break;
    }
  }
}

/** The first look has its own drawings (entities.ts), with their glow; what they did not announce is added here. */
export function neonTells(c: Ctx, e: EnemyEntity, time: number): void {
  if (!e.alive) return;
  const announced = NEON_LACKS.has(e.kind) || (e.kind === 'boss' && e.state.startsWith('slam'));
  if (announced && e.frozenLeft <= 0 && e.hackStunTimer <= 0) tells(NEON_TELLS, c, e, time);
  if (e.kind === 'lattice') {
    const open = e.latticePhase === 'strike';
    glow(c, open ? CYAN : MAGENTA, 3, () => c.arc(e.x, e.y, 13, 0, Math.PI * 2));
    c.fillStyle = open ? CYAN : '#3a1030';
    c.beginPath();
    c.arc(e.x, e.y, open ? 9 : 6, 0, Math.PI * 2);
    c.fill();
  }
  if (e.kind === 'horizon') glow(c, MAGENTA, 5, () => c.arc(e.x, e.y, 33, e.horizonGateAngle + e.horizonGateHalfSpan, e.horizonGateAngle - e.horizonGateHalfSpan + Math.PI * 2));
}
const MAGENTA = '#ff2e97';
const CYAN = '#38f9d7';
const NEON_LACKS: ReadonlySet<EnemyKind> = new Set<EnemyKind>(['sentinel', 'drone', 'jumper', 'parasite', 'magnet', 'manta', 'glaive']);
function glow(c: Ctx, col: string, w: number, path: () => void, dash: number[] = [], shift = 0): void {
  c.save();
  c.lineCap = c.lineJoin = 'round';
  c.setLineDash(dash);
  c.lineDashOffset = shift;
  c.strokeStyle = col;
  for (const [lw, a] of [[w * 3.2, 0.22], [w, 0.95]] as const) {
    c.lineWidth = lw;
    c.globalAlpha = a;
    c.beginPath();
    path();
    c.stroke();
  }
  c.restore();
}
const NEON_TELLS: Omit<Creatures, 'body'> = {
  path: (c, pts, k, locked, time) =>
    glow(c, MAGENTA, 1.4 + k * 1.6, () => pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))), locked ? [22, 9] : [8, 11], -time * (locked ? 190 : 60)),
  spot: (c, x, y, up, k) => {
    glow(c, MAGENTA, 3, () => (c.moveTo(x - 32, y - 2 * up), c.lineTo(x + 32, y - 2 * up)));
    glow(c, MAGENTA, 2.4, () => [0, 1].forEach((i) => k * 2 > i && (c.moveTo(x - 11, y - (30 + i * 13) * up), c.lineTo(x, y - (19 + i * 13) * up), c.lineTo(x + 11, y - (30 + i * 13) * up))));
  },
  circle: (c, x, y, r, k) => {
    c.save();
    c.globalAlpha = k > 1 ? (2 - k) * 0.6 : 0.2;
    c.fillStyle = MAGENTA;
    c.beginPath();
    c.arc(x, y, r * Math.min(1, k), 0, Math.PI * 2);
    c.fill();
    c.restore();
    if (k <= 1) glow(c, MAGENTA, 2, () => c.arc(x, y, r, 0, Math.PI * 2));
  },
  beam: () => undefined,
  sight: () => undefined,
  shot: () => undefined,
};

const ahead = (e: Spot, ang: number, d: number): Spot => ({ x: e.x + Math.cos(ang) * d, y: e.y + Math.sin(ang) * d });
const arch = (x0: number, y0: number, x1: number, y1: number, h: number): Spot[] =>
  Array.from({ length: 21 }, (_, i) => ({ x: x0 + ((x1 - x0) * i) / 20, y: y0 + ((y1 - y0) * i) / 20 - 4 * h * (i / 20) * (1 - i / 20) }));

/** One creature, its warnings first. `left`: 1 alive, down to 0 while it falls to pieces. */
function drawCreature(d: Creatures, c: Ctx, e: EnemyEntity, time: number, left = 1): void {
  if (e.alive && e.frozenLeft <= 0 && e.hackStunTimer <= 0) tells(d, c, e, time);
  c.save();
  if (!e.alive) {
    c.globalAlpha *= clamp(left * 1.4, 0, 1);
    const at = e.kind === 'pendulum' ? bobOf(e) : e;
    c.translate(at.x, at.y);
    c.rotate((1 - left) * 2.2 * (e.vx >= 0 ? 1 : -1));
    c.scale(1 - (1 - left) * 0.35, 1 - (1 - left) * 0.35);
    c.translate(-at.x, -at.y);
  } else if (e.blockFlash > 0) c.translate(Math.sin(time * 90) * e.blockFlash * 9, 0);
  // Held by the cold: not a hair moves.
  d.body[e.kind](c, e, e.frozenLeft > 0 ? 0 : time);
  if (e.kind === 'shooter') for (const b of e.shooterBolts) d.shot(c, b.x, b.y, b.vx, b.vy, 6);
  c.restore();
}
