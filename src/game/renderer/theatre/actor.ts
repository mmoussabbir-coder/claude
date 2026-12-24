// What the renderer remembers about the puppet between two frames: the posture she is moving through, her strings,
// how warm her bulb is, and the parts of the ones that fell. Nothing here is read by the game.

import type { GameSimulation, PlayerState } from '../../simulation';
import { TILE_SIZE } from '../../types';
import { clamp } from '../helpers';
import { canvas, getDensity, type Ctx } from './bake';
import { INK, mix, rgba } from './gels';
import { fallenOf, markOf, type PlayerMark } from '../players';
import { robeOf } from '../affiche/nova';
import { FLATSKIN, LIMP, REST, SKIN, blend, enamelled, paintPuppet, paintShade, postureOf, stringPoints, type Pose } from './puppet';
import { act, newActing, type Acting } from '../acting';
import { throwOf } from './light';
import { isCard, isGlass } from './walls';

interface Str { x: number; v: number }
interface Actor {
  pose: Pose;
  /** Where she was seen last: when she falls the game has already moved her. */
  x: number;
  y: number;
  t: number;
  sway: Str[];
  spin: number;
  acting: Acting;
}
interface Part {
  kind: 'shade' | 'body' | 'arm' | 'leg' | 'bulb';
  x: number;
  y: number;
  vx: number;
  vy: number;
  a: number;
  va: number;
  g: number;
  rest: boolean;
}
interface Heap {
  parts: Part[];
  t0: number;
  /** Cut strings, whipping back up. */
  cut: Array<[number, number]>;
  g: number;
  who: PlayerMark | null;
}
/** Where a follow spot falls. */
export interface Spot { x: number; y: number; r: number; on: number }

/** One flat silhouette, all parts merged: a shadow has no joints showing through. */
let ghostCv: [HTMLCanvasElement, Ctx] | null = null;
const GHOST = 200;
function silhouette(c: Ctx, pose: Pose, color: string, alpha: number, scale: number, who: PlayerMark | null = null): void {
  const k = Math.max(1, getDensity()) * scale;
  const px = Math.ceil(GHOST * k);
  if (!ghostCv || ghostCv[0].width !== px) ghostCv = canvas(px, px);
  const [cv, g] = ghostCv;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, px, px);
  g.setTransform(k, 0, 0, k, px / 2, px / 2);
  paintPuppet(g, pose, FLATSKIN(color, who), 0);
  c.globalAlpha *= alpha;
  c.drawImage(cv, -GHOST / 2, -GHOST / 2, GHOST, GHOST);
}

/** Her cut-out at rest, centred. */
export const standIn = (c: Ctx, color: string, size: number): void => {
  c.save();
  c.scale(size, size);
  silhouette(c, REST, color, 1, 1);
  c.restore();
};

/** The posture as it is played: her weight, what loose parts do after the rest has stopped, and what she thinks. */
function played(q: Pose, m: Acting, p: PlayerState): Pose {
  const d = m.dip;
  const quiet = p.state === 'run' || p.dashTimer > 0 ? 0 : 1;
  return {
    lean: q.lean + m.lean,
    bob: q.bob + d * 6.5,
    head: q.head + m.head + m.nod,
    lift: Math.max(-1.5, q.lift + m.pop),
    ab: [q.ab[0] + d * 0.9 + m.arms * 1.1 + (m.wind > 0 ? 0.75 : 0), q.ab[1] - m.arms * 0.5 - (m.wind > 0 ? 1.5 + Math.sin(m.wind * 22) * 0.35 : 0)],
    af: [q.af[0] - d * 0.9 - m.arms * 1.1 - m.wave * 2.5, q.af[1] - m.wave * Math.sin(m.clock * 13) * 0.5 - m.scratch * 2.2],
    // The knees take what the body gives.
    lb: [q.lb[0] - d * 0.75 * quiet, q.lb[1] + d * 1.5 * quiet],
    lf: [q.lf[0] - d * 0.95 * quiet - m.tap * 0.12, q.lf[1] + d * 1.5 * quiet - m.tap * 0.1],
  };
}

export class Stagehand {
  up = 1;
  bulb = 1;
  house = 1;
  time = -1;
  /** The follow spot is held by somebody: it arrives a little after her. */
  spot: Spot = { x: 0, y: 0, r: 250, on: 1 };
  /** With several players everybody has one: the first is `spot`, these are the others'. */
  others: Spot[] = [];
  actors = new Map<number, Actor>();
  heaps: Heap[] = [];
  private dying = false;
  private counted = new Map<number, number>();

  /** Called once per frame before anything is drawn. */
  update(sim: GameSimulation): void {
    const t = sim.worldTime;
    if (this.time < 0 || t < this.time - 0.05 || t > this.time + 1.5) {
      this.time = t;
      this.up = sim.player.gravDir;
      if (t < 0.5) this.heaps.length = 0;
      this.spot.x = sim.player.x;
      this.spot.y = sim.player.y;
    }
    const dt = clamp(t - this.time, 0, 0.05);
    this.time = t;
    const goal = sim.player.gravDir;
    // the house light swings over in about a third of a second
    this.up += clamp(goal - this.up, -dt * 5.5, dt * 5.5);
    const cr = sim.celesteRespawn;
    if (cr && cr.phase === 'burst' && !this.dying) {
      this.dying = true;
      this.fall(sim, cr.deathX, cr.deathY, fallenOf(sim.players, cr.deathX, cr.deathY));
    }
    if (!cr) this.dying = false;
    // One of several falls alone: the show goes on, her parts stay on the boards.
    if (sim.players.length > 1) for (const p of sim.players) {
      const had = this.counted.get(p.playerIndex);
      if (had !== undefined && p.deaths > had && !cr) {
        const at = this.actors.get(p.playerIndex);
        this.fall(sim, at?.x ?? p.x, at?.y ?? p.y, p);
      }
      this.counted.set(p.playerIndex, p.deaths);
    }
    const out = cr?.phase === 'burst' && cr.timer >= -0.02;
    this.bulb = out ? 0 : cr ? 0.12 : Math.min(1, this.bulb + dt * (this.bulb < 0.55 ? 3 : 1.6));
    this.house += clamp((cr ? (cr.phase === 'burst' ? 0.12 : 0.5) : 1) - this.house, -dt * 9, dt * 3.2);
    // on the one who fell for a moment, then to where the next is let down
    const sp = this.spot;
    const [tx, ty] = cr ? (cr.phase === 'burst' ? [cr.deathX, cr.deathY + 14 * goal] : [cr.targetX, cr.targetY]) : [sim.player.x, sim.player.y];
    if (Math.abs(tx - sp.x) + Math.abs(ty - sp.y) > 1300) {
      sp.x = tx;
      sp.y = ty;
    }
    const e = 1 - Math.exp(-dt * 9);
    sp.x += (tx - sp.x) * e;
    sp.y += (ty - sp.y) * e;
    const R = cr ? (cr.phase === 'burst' ? 74 : 170) : 250;
    sp.r += (R - sp.r) * (1 - Math.exp(-dt * (R < sp.r ? 26 : 7)));
    this.others.length = cr ? 0 : sim.players.length - 1;
    for (let i = 0; i < this.others.length; i++) {
      const p = sim.players[i + 1];
      const o = (this.others[i] ??= { x: p.x, y: p.y, r: 200, on: 1 });
      if (Math.abs(p.x - o.x) + Math.abs(p.y - o.y) > 1300) Object.assign(o, { x: p.x, y: p.y });
      o.x += (p.x - o.x) * e;
      o.y += (p.y - o.y) * e;
    }
    for (const h of this.heaps) this.stepHeap(sim, h, dt);
  }

  /** The spots of the other players that are not already standing in somebody's light. */
  extraSpots(): Spot[] {
    const lit: Spot[] = [this.spot];
    for (const o of this.others) if (!lit.some((s) => Math.hypot(s.x - o.x, s.y - o.y) < 130)) lit.push(o);
    return lit.slice(1);
  }

  /** Bulb as seen: it flickers once when it comes back. */
  get glow(): number {
    const b = this.bulb;
    return b > 0.55 && b < 0.72 ? 0.35 : b;
  }

  private fall(sim: GameSimulation, x: number, y: number, p: PlayerState): void {
    const g = p.gravDir;
    const mk = (kind: Part['kind'], dx: number, dy: number, vx: number, vy: number, a: number, va: number): Part => ({ kind, x: x + dx * p.facing, y: y + dy * g, vx: vx * p.facing, vy: vy * g, a, va, g, rest: false });
    this.heaps.push({
      who: markOf(p),
      t0: sim.worldTime,
      g,
      cut: [[x, y - 34 * g], [x - 12, y], [x + 12, y]],
      parts: [
        mk('leg', -3, 14, -50, -60, 0.2, -3),
        mk('leg', 4, 14, 60, -90, -0.3, 4),
        mk('arm', -8, 2, -110, -130, 1, -6),
        mk('body', 0, 2, -12, -110, 0, 2.2),
        mk('arm', 8, 2, 120, -150, -1, 7),
        mk('shade', 0, -18, 70, -230, 0.2, 4.4),
      ],
    });
    if (this.heaps.length > 14) this.heaps.shift();
  }

  private stepHeap(sim: GameSimulation, h: Heap, dt: number): void {
    if (sim.worldTime - h.t0 > 6) return;
    const solid = (x: number, y: number) => {
      const v = sim.tiles[Math.floor(y / TILE_SIZE)]?.[Math.floor(x / TILE_SIZE)];
      return isCard(v) || isGlass(v);
    };
    for (const q of h.parts) {
      if (q.rest) continue;
      q.vy += 1700 * q.g * dt;
      const r = q.kind === 'shade' ? 9 : 5;
      const nx = q.x + q.vx * dt;
      if (solid(nx + Math.sign(q.vx) * r, q.y)) q.vx *= -0.35;
      else q.x = nx;
      const ny = q.y + q.vy * dt;
      if (solid(q.x, ny + Math.sign(q.vy) * r)) {
        const falling = q.vy * q.g > 0;
        if (falling) {
          const cell = Math.floor((ny + q.g * r) / TILE_SIZE);
          q.y = (q.g > 0 ? cell * TILE_SIZE : (cell + 1) * TILE_SIZE) - q.g * r;
          q.vx *= 0.55;
          q.va *= 0.5;
          if (Math.abs(q.vy) < 130) {
            q.rest = true;
            q.a = q.kind === 'shade' ? (q.va >= 0 ? 1.95 : -1.95) : Math.PI / 2 + (q.a % 0.3);
          }
        }
        q.vy *= -0.3;
      } else q.y = ny;
      q.a += q.va * dt;
    }
  }

  /** The fallen ones stay where they fell, unlit. */
  drawHeaps(c: Ctx, sim: GameSimulation, camX: number, camY: number, viewW: number, viewH: number): void {
    for (const h of this.heaps) {
      const age = sim.worldTime - h.t0;
      const cool = clamp(age / 1.2, 0, 1);
      const skin = enamelled(SKIN(0, false), h.who);
      const dead = (a: string) => mix(a, '#4c4a50', 0.42 * cool);
      const k = { ...skin, who: h.who, shade: dead(skin.shade), shadeLight: dead(skin.shadeLight), wood: dead(skin.wood), inside: '#4a4236', bulb: '#5d5a54' };
      if (age < 0.4) {
        // cut strings: they fly back up into the dark
        const u = age / 0.4;
        c.strokeStyle = `rgba(245,236,214,${(0.9 * (1 - u)).toFixed(3)})`;
        c.lineWidth = 1.6;
        c.beginPath();
        for (let i = 0; i < 3; i++) {
          const [x, y] = h.cut[i];
          const y1 = y - h.g * (40 + u * 520 + i * 14);
          c.moveTo(x, y1 - h.g * 260);
          c.quadraticCurveTo(x + 6, y1 - h.g * 60, x + Math.sin(age * 40 + i * 2) * 26 * (1 - u), y1);
        }
        c.stroke();
      }
      for (const q of h.parts) {
        if (q.x < camX - 40 || q.x > camX + viewW + 40 || q.y < camY - 40 || q.y > camY + viewH + 40) continue;
        c.save();
        c.translate(q.x, q.y);
        if (q.g < 0) c.scale(1, -1);
        c.rotate(q.a);
        if (q.kind === 'shade') {
          c.translate(0, 9);
          paintShade(c, k, 0, { x: 0.2, y: 0.2, open: 1, kind: 'out' });
        } else {
          c.fillStyle = INK;
          const [w, l] = q.kind === 'body' ? [14, 17] : q.kind === 'leg' ? [6.6, 14] : [5.6, 17];
          c.beginPath();
          c.roundRect(-w / 2 - 1.4, -l / 2 - 1.4, w + 2.8, l + 2.8, 4);
          c.fill();
          c.fillStyle = q.kind === 'body' ? k.wood : mix(k.wood, k.woodDark, 0.35);
          c.beginPath();
          c.roundRect(-w / 2, -l / 2, w, l, 3);
          c.fill();
        }
        c.restore();
      }
    }
  }

  private actor(sim: GameSimulation, p: PlayerState): Actor {
    let a = this.actors.get(p.playerIndex);
    if (!a) {
      a = { pose: REST, x: p.x, y: p.y, t: sim.worldTime, sway: [{ x: 0, v: 0 }, { x: 0, v: 0 }, { x: 0, v: 0 }], spin: 0.5, acting: newActing(p) };
      this.actors.set(p.playerIndex, a);
    }
    const dt = clamp(sim.worldTime - a.t, 0, 0.05);
    a.t = sim.worldTime;
    if (!p.bubbleRespawn) Object.assign(a, { x: p.x, y: p.y });
    if (dt > 0) {
      const speed = p.dashTimer > 0 ? 34 : p.state === 'run' ? 26 : p.state === 'fall' ? 11 : 17;
      a.pose = blend(a.pose, postureOf(p, sim.worldTime), 1 - Math.exp(-speed * dt));
      act(a.acting, sim, p, dt);
      a.spin += dt * (p.dashTimer > 0 ? 46 : a.acting.wind > 0 ? 9 : 1.4);
      for (let i = 0; i < 3; i++) {
        const s = a.sway[i];
        const pull = clamp(-p.vx * 0.16, -90, 90);
        s.v += ((pull - s.x) * (70 - i * 12) - s.v * (9 - i)) * dt;
        s.x += s.v * dt;
      }
    }
    return a;
  }

  private strings(c: Ctx, pose: Pose, x: number, y: number, facing: number, flip: number, sway: Str[], slack: number, alpha: number, who: PlayerMark | null = null): void {
    const len = 420;
    const pts = stringPoints(pose, who);
    const g = c.createLinearGradient(0, y - 20 * flip, 0, y - (len + 20) * flip);
    g.addColorStop(0, rgba('#fff4dc', 0.85 * alpha));
    g.addColorStop(0.35, rgba('#fff4dc', 0.4 * alpha));
    g.addColorStop(1, rgba('#fff4dc', 0));
    c.strokeStyle = g;
    c.lineWidth = 1.5;
    c.beginPath();
    pts.forEach((p, i) => {
      const px = x + p[0] * facing;
      const py = y + p[1] * flip;
      const s = sway[i].x * 0.9;
      c.moveTo(px, py);
      c.bezierCurveTo(px + s * 0.2 + slack * (i - 1) * 16, py - 90 * flip, px + s * 0.8 - slack * 10, py - 220 * flip, x + s + (i - 1) * 16, y - (len + 20) * flip);
    });
    c.stroke();
  }

  /** Nova herself. `ghost` draws one flat silhouette (afterimages, ghosts, other players' tint). */
  drawNova(c: Ctx, sim: GameSimulation, p: PlayerState, x: number, y: number, facing: number, vFlip: number, tilt: number, ghost: string | null, alpha: number, still = false, who: PlayerMark | null = markOf(p)): void {
    const a = this.actor(sim, p);
    if (ghost) {
      c.save();
      c.translate(x, y);
      c.scale(facing, vFlip);
      c.rotate(tilt);
      silhouette(c, still ? LIMP : a.pose, ghost, alpha, 1, who);
      c.restore();
      return;
    }
    const slack = p.state === 'fall' ? 1 : 0;
    const m = a.acting;
    const q = still ? a.pose : played(a.pose, m, p);
    if (Math.abs(vFlip) > 0.35 && !p.orbit) this.strings(c, q, x, y, facing, Math.sign(vFlip), a.sway, slack, p.dashTimer > 0 ? 0.35 : 0.8, who);
    c.save();
    c.globalAlpha = p.invuln > 0 && Math.floor(sim.worldTime * 18) % 2 === 0 && sim.level.precision !== true ? 0.45 : 1;
    c.translate(x, y);
    c.scale((facing < 0 ? -1 : 1) * p.sx * m.page, vFlip * p.sy);
    c.rotate(tilt);
    const key = !p.airDashUsed || p.grounded;
    paintPuppet(c, q, enamelled(SKIN(this.glow, sim.level.abilities.dash && (key || p.dashTimer > 0)), who), this.glow, { spin: a.spin, eyes: m.eyes, robe: who ? null : robeOf(sim, p), mark: who?.n ?? String(sim.deaths + 1), straight: [facing < 0 ? -1 : 1, vFlip < 0 ? -1 : 1] });
    c.restore();
  }

  /** Waiting to be fetched: sat limp in a hoop of her colour, hung from the flies. */
  drawWaiting(c: Ctx, sim: GameSimulation, p: PlayerState, who: PlayerMark | null): void {
    const a = this.actor(sim, p);
    const sway = Math.sin(sim.worldTime * 1.8 + p.playerIndex) * 0.07;
    const R = 42;
    c.save();
    c.translate(p.x, p.y - 420);
    c.rotate(sway * 0.3);
    c.translate(0, 420);
    const g = c.createLinearGradient(0, -R, 0, -R - 380);
    g.addColorStop(0, rgba('#fff4dc', 0.85));
    g.addColorStop(1, rgba('#fff4dc', 0));
    c.strokeStyle = g;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(0, -R);
    c.lineTo(0, -R - 380);
    c.stroke();
    for (const [w, col] of [[9, INK], [5.6, who?.ink ?? '#c79a4b'], [1.4, rgba('#ffffff', 0.55)]] as const) {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.beginPath();
      if (w < 2) c.arc(-0.8, -1.2, R, Math.PI * 0.95, Math.PI * 1.45);
      else c.arc(0, 0, R, 0, 7);
      c.stroke();
    }
    c.rotate(sway);
    c.translate(0, 6);
    c.scale(p.facing * 0.86, 0.86);
    a.pose = LIMP;
    paintPuppet(c, LIMP, enamelled(SKIN(0.3, false), who), 0.3, { eyes: { x: 0.2, y: 0.6, open: 0.1, kind: 'plain' }, straight: [p.facing < 0 ? -1 : 1, 1] });
    c.restore();
  }

  /** A new one, let down on her strings. `u` goes from 0 (in the flies) to 1 (feet on the boards). */
  drawLowered(c: Ctx, sim: GameSimulation, x: number, y: number, facing: number, flip: number, u: number, p: PlayerState = sim.player): void {
    const who = markOf(p);
    const e = 1 - (1 - u) * (1 - u);
    const yy = y - (1 - e) * 210 * flip;
    const q = blend(LIMP, REST, clamp((u - 0.55) / 0.45, 0, 1));
    const sw = [{ x: 0, v: 0 }, { x: 0, v: 0 }, { x: 0, v: 0 }];
    this.strings(c, q, x, yy, facing, flip, sw, 0, 1, who);
    c.save();
    c.translate(x, yy);
    c.scale(facing, flip);
    c.rotate(Math.sin(sim.worldTime * 9) * 0.1 * (1 - e));
    paintPuppet(c, q, enamelled(SKIN(this.glow, true), who), this.glow, { eyes: { x: 0.3, y: 0.4, open: clamp(u * 3 - 1.6, 0.1, 1), kind: 'plain' }, robe: who ? null : robeOf(sim, p), mark: who?.n ?? String(sim.deaths + 1), straight: [facing < 0 ? -1 : 1, flip < 0 ? -1 : 1] });
    c.restore();
    this.actor(sim, p).pose = q;
  }

  /** Her shadow, thrown by the house light on the flats behind her. */
  drawCast(c: Ctx, sim: GameSimulation, p: PlayerState, color: string): void {
    const a = this.actors.get(p.playerIndex);
    if (!a) return;
    c.save();
    const [dx, dy] = throwOf(this.up);
    c.translate(p.x + dx, p.y + dy);
    c.scale(p.facing * 1.25, p.visualFlip * 1.25);
    c.rotate(p.tiltAngle);
    silhouette(c, a.pose, color, 0.62 * this.house, 1.25, markOf(p));
    c.restore();
  }
}
