// Nova in the page: her trail, the ones struck out before her, how she is lost and drawn again.

import type { GameSimulation, PlayerState } from '../../simulation';
import type { GravityRenderer } from '../../renderer';
import { drawCompany, drawSpark, guestOf } from '../company';
import { fallenOf, markOf, markOfTrail, type PlayerMark } from '../players';
import { blot, INK, mix, RED, Rng, stroke, strokePath, WHITE, write, type Ctx, type Page } from './ink';
import { drawNova, NOVA_HEAD, poseOf, stepBody, type Pose } from './nova';
import { drawRopeTo, ring } from './objects';
import { sprite } from './sprites';
import type { View } from './index';

interface Struck {
  x: number;
  y: number;
  n: number;
  pose: Pose;
  room: string;
  /** World time of the fall. */
  t: number;
}
/** The drafts crossed out so far. Kept in memory only: a new visit starts on clean paper. */
let struck: Struck[] = [];
let lastDeaths = -1;
const last = new WeakMap<PlayerState, Pose>();

/** Where each was last on her feet, and how many times she had fallen then. */
const where = new WeakMap<PlayerState, { x: number; y: number; deaths: number }>();

const MAX_STRUCK = 14;

function remember(sim: GameSimulation): void {
  const cr = sim.celesteRespawn;
  if (sim.deaths < lastDeaths || lastDeaths < 0) {
    if (sim.deaths < lastDeaths) struck = [];
    lastDeaths = sim.deaths;
  }
  if (sim.deaths > lastDeaths && cr) {
    lastDeaths = sim.deaths;
    const who = fallenOf(sim.players, cr.deathX, cr.deathY);
    struck.push({ x: cr.deathX, y: cr.deathY, n: sim.deaths, pose: { ...(last.get(who) ?? poseOf(sim, who)), sx: 1, sy: 1, take: 0 }, room: sim.currentRegionId ?? '', t: sim.worldTime });
    if (struck.length > MAX_STRUCK) struck.shift();
  } else if (sim.deaths > lastDeaths && sim.players.length > 1) {
    // One of several falls alone: she is struck out where she was, and waits in her ring.
    lastDeaths = sim.deaths;
    for (const pl of sim.players) {
      const at = where.get(pl);
      const pose = last.get(pl);
      if (!at || !pose || pl.deaths <= at.deaths) continue;
      struck.push({ x: at.x, y: at.y, n: sim.deaths, pose: { ...pose, sx: 1, sy: 1, take: 0 }, room: sim.currentRegionId ?? '', t: sim.worldTime });
      if (struck.length > MAX_STRUCK) struck.shift();
    }
  }
  if (sim.players.length > 1) for (const pl of sim.players) {
    const at = where.get(pl);
    if (!pl.bubbleRespawn || !at) where.set(pl, { x: pl.x, y: pl.y, deaths: pl.deaths });
    else at.deaths = pl.deaths;
  }
}

function drawStruck(c: Ctx, p: Page, s: Struck, now: number): void {
  const age = now - s.t;
  if (age < 0.5) return;
  const k = Math.min(1, (age - 0.5) / 0.35);
  c.save();
  c.globalAlpha = k;
  sprite(c, `st${s.pose.mark?.ink ?? ''}${s.n}|${Math.round(s.x)}|${p.paper}`, s.x, s.y, 80, 70, 160, 140, (g, r) => {
    drawNova(g, 0, 0, { ...s.pose, line: mix(p.far, p.ink, 0.25) }, p.paper);
    // Struck out in one gesture, by the one who corrects.
    const red = mix(RED, p.paper, 0.1);
    stroke(g, [[-34, 24], [-6, 0], [32, -40]], 4.6, red, r, { taper: 0.1, wob: 1.6 });
    stroke(g, [[-28, -30], [4, -4], [30, 20]], 3.4, red, r, { taper: 0.1, wob: 1.6 });
    write(g, String(s.n), 36, 26, 26, mix(p.far, p.ink, 0.25), { rot: -0.1 });
  });
  c.restore();
}

export function drawPeople(rd: GravityRenderer, c: Ctx, sim: GameSimulation, p: Page, v: View): void {
  remember(sim);
  const now = sim.worldTime;
  for (const s of struck) if (s.x > v.x - 90 && s.x < v.x + v.w + 90 && s.y > v.y - 90 && s.y < v.y + v.h + 90) drawStruck(c, p, s, now);
  if (rd.hidePlayer) return;

  // The best run, as a dotted memory.
  if (sim.players.length === 1 && sim.ghostPose) {
    const g = sim.ghostPose;
    drawNova(c, g.x, g.y, { facing: g.facing, flip: g.gravDir, tilt: 0, state: g.dashing ? 'dash' : 'idle', run: 0, vx: 0, vy: 0, sx: 1, sy: 1, dash: false, charge: false, time: 0, take: 0, line: p.far }, p.paper);
  }

  for (const s of struck) {
    const age = now - s.t;
    if (age > 0.95) continue;
    fallen(c, p, s, age, sim);
  }
  const cr = sim.celesteRespawn;
  if (cr) {
    const k = Math.max(0, Math.min(1, cr.timer / Math.max(0.01, cr.duration)));
    if (cr.phase === 'reform') redraw(c, sim, p, k);
    if (cr.phase === 'reform' && k > 0.5) drawCompany(rd, c, sim, v);
    return;
  }

  for (const [i, ai] of sim.afterimages.entries()) {
    // Trail: the previous strokes of the same drawing, thinner and thinner.
    if (i % 2) continue;
    c.save();
    c.globalAlpha = Math.min(1, ai.alpha * 1.3);
    const mark = markOfTrail(ai);
    drawNova(c, ai.x, ai.y, { ...poseOf(sim, sim.player), mark, facing: ai.facing, flip: ai.flip, tilt: ai.tilt, state: 'dash', sx: 1, sy: 1, take: i % 3, line: mark?.ink ?? p.far, lw: mark ? 1.35 : 1 }, p.paper);
    c.restore();
  }

  if (!sim.chainedPlayers && sim.players.length > 1) {
    // Close enough to help each other: a loose dotted line between them.
    const near = sim.livingPlayers();
    for (let i = 0; i < near.length; i++) for (let j = i + 1; j < near.length; j++) {
      const [a, b] = [near[i], near[j]];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d > 230 || d < 60) continue;
      c.save();
      c.globalAlpha = Math.min(1, (1 - d / 230) * 2) * 0.8;
      c.strokeStyle = p.ink;
      c.lineWidth = 2.6;
      c.lineCap = 'round';
      c.setLineDash([1, 9]);
      c.beginPath();
      c.moveTo(a.x, a.y);
      c.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 + 12, b.x, b.y);
      c.stroke();
      c.restore();
    }
  }

  if (sim.chainedPlayers && sim.players.length > 1) {
    // Tied together: the same rope, hanging while there is slack, straight when it holds.
    const tied = sim.livingPlayers();
    for (let i = 0; i < tied.length - 1; i++) {
      const [a, b] = [tied[i], tied[i + 1]];
      const sag = Math.max(0, 1 - Math.hypot(b.x - a.x, b.y - a.y) / 260) * 34;
      const [mx, my] = [(a.x + b.x) / 2, (a.y + b.y) / 2 + sag];
      drawRopeTo(c, a.x, a.y, mx, my, p.paper);
      drawRopeTo(c, mx, my, b.x, b.y, p.paper);
    }
  }

  const waiting = (pl: PlayerState): void => {
    const mark = markOf(pl);
    // Waiting to be fetched: held in a ring of white, and one of her own colour.
      c.globalAlpha = 0.55;
      ring(c, pl.x, pl.y, 44, 12, WHITE, 5);
      c.globalAlpha = 1;
      ring(c, pl.x, pl.y, 51, mark ? 9 : 4, p.ink, 6 + (Math.floor(now * 4) % 3));
      if (mark) ring(c, pl.x, pl.y, 51, 5, mark.ink, 6 + (Math.floor(now * 4) % 3));
  };
  for (const peer of rd.remotePeers) {
    const g = guestOf(sim, peer);
    if (peer.inBubble) waiting(g);
    if (g.dashTimer > 0) speed(c, g.x, g.y, g.dashDirX, g.dashDirY, Math.floor(now * 30));
    drawNova(c, g.x, g.y, { ...poseOf(sim, g), mark: markOf(g) }, p.paper, stepBody(g, now));
  }
  for (const pl of sim.players) {
    if (pl.bubbleRespawn) waiting(pl);
    const body = stepBody(pl, now);
    const mark: PlayerMark | null = markOf(pl);
    const pose: Pose = { ...poseOf(sim, pl), mark };
    if (pl.grappleActive) drawRopeTo(c, pl.x, pl.y, pl.grappleActive.x, pl.grappleActive.y, p.paper);
    if (pl.dashTimer > 0 && !pl.grappleActive) speed(c, pl.x, pl.y, pl.dashDirX, pl.dashDirY, Math.floor(now * 30));
    if (sim.victoryAscension) {
      const u = Math.min(1, sim.victoryAscension.timer / Math.max(0.01, sim.victoryAscension.dur));
      pose.sx *= 1 - u * 0.8;
      pose.sy *= 1 - u * 0.8;
    }
    if (pl.teslaSurf && mark) {
      drawSpark(c, 'encre', pl, mark, now);
      continue;
    }
    if (pl.teslaSurf) {
      // Carried by the current: she is only a line of ink.
      const s = pl.teslaSurf;
      stroke(c, [[pl.x - s.dirX * 60, pl.y - s.dirY * 60], [pl.x, pl.y]], 16, WHITE, new Rng(Math.floor(now * 20) % 4), { taper: 0.6, taperEnd: 0.05, wob: 4 });
      stroke(c, [[pl.x - s.dirX * 52, pl.y - s.dirY * 52], [pl.x, pl.y]], 8, INK, new Rng(Math.floor(now * 20) % 4), { taper: 0.6, taperEnd: 0.05, wob: 4 });
      continue;
    }
    drawNova(c, pl.x, pl.y, pose, p.paper, body);
    last.set(pl, pose);
  }
  drawCompany(rd, c, sim, v);
}

/** Speed lines of a dash: four strokes left behind, heavy at her back. */
function speed(c: Ctx, x: number, y: number, dx: number, dy: number, seed: number): void {
  const r = new Rng(seed);
  const d = Math.hypot(dx, dy) || 1;
  const ux = dx / d;
  const uy = dy / d;
  c.fillStyle = INK;
  c.beginPath();
  for (let i = 0; i < 5; i++) {
    const o = (i - 2) * 10 + r.range(-3, 3);
    const a = r.range(26, 44);
    const b = a + r.range(50, 130);
    strokePath(c, [[x - ux * a - uy * o, y - uy * a + ux * o], [x - ux * b - uy * o, y - uy * b + ux * o]], r.range(2.4, 5), r, { taper: 0.02, taperEnd: 0.9, wob: 0.5 });
  }
  c.fill();
}

/** She falls: struck out in red, then the ink runs. It dries into the crossed-out draft. */
function fallen(c: Ctx, p: Page, s: Struck, age: number, sim: GameSimulation): void {
  const k = Math.min(1, age / 0.26);
  if (age < 0.07) {
    drawNova(c, s.x, s.y, { ...s.pose, eyes: 'cross' }, p.paper);
  } else {
    // Spreads fast, then the paper drinks it.
    const spread = 1 - (1 - Math.min(1, (age - 0.07) / 0.2)) ** 3;
    const dry = Math.max(0, (age - 0.42) / 0.4);
    if (dry < 1) blot(c, s.x, s.y, 58 * (1 - dry * dry), spread, INK, s.n * 17 + 3, 15);
    if (dry < 0.2) {
      c.fillStyle = WHITE;
      c.strokeStyle = WHITE;
      c.lineWidth = 3;
      c.beginPath();
      for (const q of [-1, 1]) {
        const ex = s.x + q * 8;
        const ey = s.y - 6;
        c.moveTo(ex - 4, ey - 4);
        c.lineTo(ex + 4, ey + 4);
        c.moveTo(ex + 4, ey - 4);
        c.lineTo(ex - 4, ey + 4);
      }
      c.stroke();
    }
  }
  // The slash of the red pen, thrown across her.
  const L = 118;
  const u = Math.min(1, age / 0.09);
  const fade = Math.max(0, 1 - Math.max(0, age - 0.5) / 0.5);
  if (fade > 0) stroke(c, [[s.x - L * 0.8, s.y + L * 0.62], [s.x - L * 0.8 + L * 1.6 * u, s.y + L * 0.62 - L * 1.24 * u]], 13 * fade, RED, new Rng(s.n), { taper: 0.08, taperEnd: 0.4, wob: 2.4, vary: 0.4 });
  void k;
  void sim;
}

/** The return: a blot falls where she must stand, and she is drawn again, one stroke after the other. */
function redraw(c: Ctx, sim: GameSimulation, p: Page, k: number): void {
  const cr = sim.celesteRespawn!;
  for (const pl of sim.players) {
    const g = cr.targetGravDir;
    const pose: Pose = { ...poseOf(sim, pl), mark: markOf(pl), state: 'idle', flip: g, tilt: 0, sx: 1, sy: 1, vx: 0, vy: 0, dash: true, take: Math.floor(k * 9) % 3 };
    if (k < 0.24) {
      const u = k / 0.24;
      const y = pl.y - g * 190 * (1 - u * u);
      c.save();
      c.translate(pl.x, y);
      // The blot that will be her head, its stroke still flying behind.
      c.scale(pl.facing * 0.9, g * 0.9);
      c.translate(-28, -40);
      c.fillStyle = INK;
      c.fill(new Path2D(NOVA_HEAD));
      c.restore();
    } else if (k < 0.86) drawNova(c, pl.x, pl.y, { ...pose, drawn: (k - 0.24) / 0.6 }, p.paper);
    else drawNova(c, pl.x, pl.y, pose, p.paper);
  }
}
