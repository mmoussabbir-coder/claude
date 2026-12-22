// What the renderer remembers about the puppet between two frames: the posture she is moving through, her strings,
// how warm her bulb is, and the parts of the ones that fell. Nothing here is read by the game.

import type { GameSimulation, PlayerState } from '../../simulation';
import { TILE_SIZE } from '../../types';
import { clamp } from '../helpers';
import { canvas, getDensity, type Ctx } from './bake';
import { INK, mix, rgba } from './gels';
import { FLATSKIN, LIMP, REST, SKIN, blend, paintPuppet, paintShade, postureOf, stringPoints, type Pose } from './puppet';
import { throwOf } from './light';
import { isCard, isGlass } from './walls';

interface Str { x: number; v: number }
interface Actor {
  pose: Pose;
  t: number;
  sway: Str[];
  spin: number;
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
}

/** One flat silhouette, all parts merged: a shadow has no joints showing through. */
let ghostCv: [HTMLCanvasElement, Ctx] | null = null;
const GHOST = 200;
function silhouette(c: Ctx, pose: Pose, color: string, alpha: number, scale: number): void {
  const k = Math.max(1, getDensity()) * scale;
  const px = Math.ceil(GHOST * k);
  if (!ghostCv || ghostCv[0].width !== px) ghostCv = canvas(px, px);
  const [cv, g] = ghostCv;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, px, px);
  g.setTransform(k, 0, 0, k, px / 2, px / 2);
  paintPuppet(g, pose, FLATSKIN(color), 0);
  c.globalAlpha *= alpha;
  c.drawImage(cv, -GHOST / 2, -GHOST / 2, GHOST, GHOST);
}

export class Stagehand {
  up = 1;
  bulb = 1;
  house = 1;
  time = -1;
  /** The follow spot is held by somebody: it arrives a little after her. */
  spot = { x: 0, y: 0, r: 250, on: 1 };
  actors = new Map<number, Actor>();
  heaps: Heap[] = [];
  private dying = false;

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
      this.fall(sim, cr.deathX, cr.deathY, sim.player);
    }
    if (!cr) this.dying = false;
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
    for (const h of this.heaps) this.stepHeap(sim, h, dt);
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
      const skin = SKIN(0, false);
      const dead = (a: string) => mix(a, '#4c4a50', 0.42 * cool);
      const k = { ...skin, shade: dead(skin.shade), shadeLight: dead(skin.shadeLight), wood: dead(skin.wood), inside: '#4a4236', bulb: '#5d5a54' };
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
          paintShade(c, k, 0, -0.5);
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
      a = { pose: REST, t: sim.worldTime, sway: [{ x: 0, v: 0 }, { x: 0, v: 0 }, { x: 0, v: 0 }], spin: 0.5 };
      this.actors.set(p.playerIndex, a);
    }
    const dt = clamp(sim.worldTime - a.t, 0, 0.05);
    a.t = sim.worldTime;
    if (dt > 0) {
      const speed = p.dashTimer > 0 ? 34 : p.state === 'run' ? 26 : p.state === 'fall' ? 11 : 17;
      a.pose = blend(a.pose, postureOf(p, sim.worldTime), 1 - Math.exp(-speed * dt));
      a.spin += dt * (p.dashTimer > 0 ? 46 : 1.4);
      for (let i = 0; i < 3; i++) {
        const s = a.sway[i];
        const pull = clamp(-p.vx * 0.16, -90, 90);
        s.v += ((pull - s.x) * (70 - i * 12) - s.v * (9 - i)) * dt;
        s.x += s.v * dt;
      }
    }
    return a;
  }

  private strings(c: Ctx, pose: Pose, x: number, y: number, facing: number, flip: number, sway: Str[], slack: number, alpha: number): void {
    const len = 420;
    const pts = stringPoints(pose);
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
  drawNova(c: Ctx, sim: GameSimulation, p: PlayerState, x: number, y: number, facing: number, vFlip: number, tilt: number, ghost: string | null, alpha: number, still = false): void {
    const a = this.actor(sim, p);
    if (ghost) {
      c.save();
      c.translate(x, y);
      c.scale(facing, vFlip);
      c.rotate(tilt);
      silhouette(c, still ? LIMP : a.pose, ghost, alpha, 1);
      c.restore();
      return;
    }
    const slack = p.state === 'fall' ? 1 : 0;
    if (Math.abs(vFlip) > 0.35 && !p.orbit) this.strings(c, a.pose, x, y, facing, Math.sign(vFlip), a.sway, slack, p.dashTimer > 0 ? 0.35 : 0.8);
    c.save();
    c.globalAlpha = p.invuln > 0 && Math.floor(sim.worldTime * 18) % 2 === 0 && sim.level.precision !== true ? 0.45 : 1;
    c.translate(x, y);
    c.scale(facing * p.sx, vFlip * p.sy);
    c.rotate(tilt);
    const fil = p.dashTimer > 0 ? 0 : p.state === 'fall' ? -0.7 : p.hitFlash > 0 ? -1 : 0.7;
    const key = !p.airDashUsed || p.grounded;
    paintPuppet(c, a.pose, SKIN(this.glow, sim.level.abilities.dash && (key || p.dashTimer > 0)), this.glow, { spin: a.spin, filament: fil, mark: String(sim.deaths + 1) });
    c.restore();
  }

  /** A new one, let down on her strings. `u` goes from 0 (in the flies) to 1 (feet on the boards). */
  drawLowered(c: Ctx, sim: GameSimulation, x: number, y: number, facing: number, flip: number, u: number): void {
    const e = 1 - (1 - u) * (1 - u);
    const yy = y - (1 - e) * 210 * flip;
    const q = blend(LIMP, REST, clamp((u - 0.55) / 0.45, 0, 1));
    const sw = [{ x: 0, v: 0 }, { x: 0, v: 0 }, { x: 0, v: 0 }];
    this.strings(c, q, x, yy, facing, flip, sw, 0, 1);
    c.save();
    c.translate(x, yy);
    c.scale(facing, flip);
    c.rotate(Math.sin(sim.worldTime * 9) * 0.1 * (1 - e));
    paintPuppet(c, q, SKIN(this.glow, true), this.glow, { filament: -0.4, mark: String(sim.deaths + 1) });
    c.restore();
    const a = this.actor(sim, sim.player);
    a.pose = q;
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
    silhouette(c, a.pose, color, 0.62 * this.house, 1.25);
    c.restore();
  }
}
