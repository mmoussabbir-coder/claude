// The understudy, printed: a lampshade in one flat ink, a round of white paper under it for the light and for a face, a
// cut paper coat, two legs, her key, her rope, and the stores tag every spare part carries. The same lamp as in the paper
// theatre and in the ink drawings; here only the plates have changed.

import { runAmount } from '../../simulation/stride';
import type { GameSimulation, PlayerState } from '../../simulation';
import { wornCostume, type CostumeId } from '../../doublure/wardrobe';
import { Brush } from '../brush';
import { drawCostume, type Air } from '../costumes';
import { markOf, type PlayerMark } from '../players';
import { drawEyes, type Eyes } from '../theatre/puppet';
import { BLACK, BLUE, WHITE, clamp01, typeFont, type Ctx } from './ink';

const TAU = Math.PI * 2;

export interface Pose {
  /** Where the hole of the head is, -1 to 1 on both axes. */
  gx: number;
  gy: number;
  /** 1: open; 0: shut. */
  open: number;
  headX: number;
  headY: number;
  /** Hem of the coat: back and front ends. */
  hbx: number;
  hby: number;
  hfx: number;
  hfy: number;
  /** Feet. */
  f1x: number;
  f1y: number;
  f2x: number;
  f2y: number;
  /** Knees bend this much. */
  bend: number;
  lean: number;
  sx: number;
  sy: number;
  eyes?: Eyes['kind'];
  /** Hand, when one shows. */
  hand: { x: number; y: number } | null;
}

const clampOne = (v: number): number => Math.max(-1, Math.min(1, v));

export const STAND: Pose = { gx: 0.55, gy: 0.05, open: 1, headX: 1, headY: -17, hbx: -14, hby: 13, hfx: 11, hfy: 14, f1x: -5, f1y: 23, f2x: 5, f2y: 23, bend: 0, lean: 0, sx: 1, sy: 1, hand: null };

/** The round of light under the shade. */
const FACE_R = 8.6;
/** Its place under the middle of the head. */
const FACE_Y = 4.6;

/** What she does with her body, from what the simulation says she is doing. */
export function poseOf(sim: GameSimulation, p: PlayerState, ghost: boolean): Pose {
  const t = sim.worldTime;
  const o: Pose = { ...STAND };
  // Along her own up and down: a positive vy here is always "toward her feet".
  const vy = p.vy * p.gravDir;
  if (!ghost) {
    o.sx = p.sx;
    o.sy = p.sy;
    o.lean = p.tiltAngle;
  }
  const blink = (t * 0.31 + p.playerIndex * 0.2) % 1;
  o.open = blink > 0.965 ? 0.12 : 1;
  if (p.state === 'dash') {
    o.eyes = 'slit';
    o.gx = 1;
    o.gy = p.dashDirY * p.gravDir * 0.7;
    o.open = 0.78;
    o.headX = 9;
    o.headY = -11;
    o.hbx = -22;
    o.hby = 5;
    o.hfx = 2;
    o.hfy = 13;
    o.f1x = -20;
    o.f1y = 14;
    o.f2x = -12;
    o.f2y = 19;
    return o;
  }
  if (p.wallSlideDir !== 0 && !p.grounded) {
    // Back of the coat rides up; she looks over her shoulder for the next wall.
    o.gx = -0.75;
    o.gy = 0.45;
    o.headX = -2;
    o.hbx = -13;
    o.hby = 6;
    o.f1x = 5;
    o.f1y = 21;
    o.f2x = 10;
    o.f2y = 13;
    o.bend = 0.6;
    o.hand = { x: 15, y: -8 };
    return o;
  }
  if (p.state === 'run') {
    const s = Math.sin(p.runCycle);
    const c = Math.cos(p.runCycle);
    // 0 walking, 1 running: the coat hangs straight at a walk and flies back at a run.
    const go = runAmount(p.vx);
    const to = (walk: number, run: number) => walk + (run - walk) * go;
    o.gx = to(0.7, 0.95);
    o.gy = 0.1;
    o.headX = to(1.6, 4);
    o.headY = to(-17, -16) + Math.abs(c) * to(1, 1.8);
    o.hbx = to(-13, -17) - Math.abs(s) * to(1, 2);
    o.hby = to(12.5, 9) + c * to(0.8, 2);
    o.hfx = to(10, 7) + s * to(1, 2);
    o.hfy = to(13.5, o.hfy);
    const step = to(8, 13);
    const knee = to(3.6, 8);
    o.f1x = s * step;
    o.f1y = 23 - Math.max(0, c) * knee;
    o.f2x = -s * step;
    o.f2y = 23 - Math.max(0, -c) * knee;
    o.bend = to(0.15, 0.5);
    if (p.skidding) {
      o.headX = -3;
      o.gx = 0.4;
      o.f1x = 12;
      o.f2x = 5;
      o.f1y = o.f2y = 23;
      o.hbx = -8;
      o.hfx = 14;
    }
    if (p.pushingCrate) o.hand = { x: 16, y: -2 };
    return o;
  }
  if (p.state === 'jump' || p.state === 'fall' || p.state === 'zerog') {
    // -1 rising fast, 1 falling fast: the coat closes on the way up and opens like a bell on the way down.
    const k = Math.max(-1, Math.min(1, vy / 620));
    const up = Math.max(0, -k);
    const down = Math.max(0, k);
    if (down > 0.85) o.eyes = 'wide';
    o.gx = 0.45;
    o.gy = -0.9 * up + 0.95 * down;
    o.headY = -17 - up * 2 - down * 1.5;
    o.hbx = -11 + up * 4 - down * 9;
    o.hfx = 8 - up * 3 + down * 8;
    o.hby = 13 + up * 3 - down * 6;
    o.hfy = 14 + up * 2 - down * 7;
    o.f1x = -5 - down * 4 + up * 1;
    o.f1y = 22 + up * 3 - down * 1;
    o.f2x = 4 + down * 5 + up * 4;
    o.f2y = 22 - up * 7 - down * 4;
    o.bend = 0.55 * up + 0.25 * down;
    if (p.state === 'zerog') {
      o.f1x += Math.sin(t * 2.1) * 3;
      o.f2x += Math.cos(t * 1.7) * 3;
      o.headX += Math.sin(t * 1.3) * 1.5;
    }
  } else {
    // Idle: she breathes, looks around, and after a while turns the hole to her own tag.
    const breath = Math.sin(t * 2.6);
    o.headY += breath * 0.9;
    o.hby += breath * 0.4;
    const look = (t * 0.17 + 0.2) % 1;
    if (look > 0.55 && look < 0.7) [o.gx, o.gy] = [-0.7, 0.55];
    else if (look > 0.78 && look < 0.9) [o.gx, o.gy] = [0.1, -0.8];
  }
  if (p.grappleActive) {
    const d = Math.hypot(p.grappleActive.x - p.x, p.grappleActive.y - p.y) || 1;
    const hx = ((p.grappleActive.x - p.x) / d) * p.facing;
    const hy = ((p.grappleActive.y - p.y) / d) * p.gravDir;
    o.hand = { x: hx * 24, y: hy * 26 - 2 };
    o.gx = hx * 0.8;
    o.gy = hy * 0.9;
  }
  return o;
}

/* ------------------------------------------------------------------- the shapes */

function legPath(p: Path2D, hipX: number, hipY: number, x: number, y: number, bend: number): void {
  const w = 2.7;
  // A leg is one bent strip; the foot is the same strip folded forward.
  const mx = (hipX + x) / 2 + bend * 7;
  const my = (hipY + y) / 2;
  const seg = (ax: number, ay: number, bx: number, by: number) => {
    const d = Math.hypot(bx - ax, by - ay) || 1;
    const nx = (-(by - ay) / d) * w;
    const ny = ((bx - ax) / d) * w;
    p.moveTo(ax - nx, ay - ny);
    p.lineTo(bx - nx, by - ny);
    p.lineTo(bx + nx, by + ny);
    p.lineTo(ax + nx, ay + ny);
    p.closePath();
  };
  seg(hipX, hipY, mx, my);
  seg(mx, my, x, y - 2);
  p.rect(x - 3, y - 4.6, 9.5, 4.6);
}

/* When several play, each is another part out of the same box, with her number cut in it where the hole would be. */

/** A closed outline whose radius turns with the angle. */
function turnedPart(r: (a: number) => number, sx = 1): Path2D {
  const p = new Path2D();
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * TAU - Math.PI / 2;
    const d = r(a + Math.PI / 2);
    if (i) p.lineTo(Math.cos(a) * d * sx, Math.sin(a) * d);
    else p.moveTo(Math.cos(a) * d * sx, Math.sin(a) * d);
  }
  p.closePath();
  return p;
}
const toothed = (n: number, r0: number, r1: number) => (a: number) => {
  const u = Math.cos(a * n) * 2.6;
  return r0 + (r1 - r0) * (0.5 + 0.5 * Math.max(-1, Math.min(1, u)));
};
const polygon = (n: number, r: number, turn: number, round: number) => (a: number) => {
  const w = TAU / n;
  const q = ((((a + turn) % w) + w) % w) - w / 2;
  return Math.min(r / Math.cos(q), r * round);
};
const box = (w: number, h: number, r: number): Path2D => {
  const p = new Path2D();
  p.roundRect(-w / 2, -h / 2, w, h, r);
  return p;
};
/** The heads by place: washer, gear, square plate, wing, flange with three ears, spool, nut, half round. */
const PARTS: ReadonlyArray<() => Path2D> = [
  () => turnedPart(() => 16.5),
  () => turnedPart(toothed(7, 14.2, 20)),
  () => box(31, 31, 2.5),
  () => {
    const p = new Path2D();
    p.arc(0, 0, 14.5, 0, TAU);
    p.roundRect(-26, -8, 52, 13, 4);
    return p;
  },
  () => turnedPart((a) => {
    // Three round ears: the farthest edge of four discs.
    let d = 14;
    for (const k of [0, 1, 2]) {
      const q = Math.cos(a - (k * TAU) / 3);
      const u = 81 - 169 * (1 - q * q);
      if (q > 0 && u > 0) d = Math.max(d, 13 * q + Math.sqrt(u));
    }
    return d;
  }),
  () => {
    const p = new Path2D();
    p.roundRect(-13, -14, 26, 28, 2);
    p.roundRect(-20, -20, 40, 10, 3);
    p.roundRect(-20, 10, 40, 10, 3);
    return p;
  },
  () => turnedPart(polygon(6, 16.6, 0, 1.1)),
  () => {
    const p = new Path2D();
    p.arc(0, 5, 20, Math.PI, TAU);
    p.roundRect(-20, 4, 40, 8.5, 1.5);
    return p;
  },
];
const partPaths: Path2D[] = [];
export const partOf = (slot: number): Path2D => (partPaths[slot % 8] ??= PARTS[slot % 8]());

/** A player's head at 0,0: the part in her ink, her number in reserve. `flat` leaves only the outline of the part. */
export function drawPart(c: Ctx, mark: PlayerMark, o: { mirror?: number; flip?: number; open?: number; dx?: number; dy?: number; trap?: boolean; flat?: string } = {}): void {
  const part = partOf(mark.slot);
  c.save();
  c.lineJoin = 'round';
  if (o.trap) {
    c.strokeStyle = WHITE;
    c.lineWidth = mark.pale ? 9 : 6.4;
    c.stroke(part);
  }
  if (mark.pale && !o.flat) {
    // Paler than most papers: cut out with a black edge, like the tag.
    c.strokeStyle = BLACK;
    c.lineWidth = 4.6;
    c.stroke(part);
  }
  c.fillStyle = o.flat ?? mark.ink;
  c.fill(part);
  if (!o.flat) {
    // The number looks where she looks, but it is always the right way round.
    c.translate(o.dx ?? 0, o.dy ?? 0);
    c.scale(o.mirror ?? 1, (o.flip ?? 1) * Math.max(0.16, o.open ?? 1));
    c.fillStyle = mark.on;
    c.font = typeFont(19, 0);
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.fillText(mark.n, 0, 6.9);
  }
  c.restore();
}

interface Shapes {
  legs: Path2D;
  coat: Path2D;
  arm: Path2D | null;
  head: Path2D;
  /** Where the light shows: left white. */
  face: Path2D;
  key: Path2D;
}

function shapesOf(o: Pose): Shapes {
  const legs = new Path2D();
  legPath(legs, -3, 8, o.f1x, o.f1y, o.bend);
  legPath(legs, 3, 8, o.f2x, o.f2y, o.bend);
  const coat = new Path2D();
  const nx = o.headX * 0.7;
  const ny = o.headY + 13;
  coat.moveTo(nx - 6, ny);
  coat.lineTo(nx + 6, ny);
  coat.quadraticCurveTo(nx + 7, (ny + o.hfy) / 2, o.hfx, o.hfy);
  coat.lineTo(o.hbx, o.hby);
  coat.quadraticCurveTo(nx - 8, (ny + o.hby) / 2, nx - 6, ny);
  coat.closePath();
  // The shade tips to where she looks.
  const head = new Path2D();
  const tip = new DOMMatrix().translate(o.headX, o.headY + FACE_Y - 1).rotate(o.gy * 13 - 4);
  const shade = new Path2D();
  shade.arc(0, FACE_Y - 1, FACE_R + 1.9, 0, TAU);
  shade.moveTo(-18, 0.8);
  shade.bezierCurveTo(-17, -11, -10, -15.4, -4.4, -16.2);
  shade.lineTo(-4.4, -21.6);
  shade.lineTo(4.4, -21.6);
  shade.lineTo(4.4, -16.2);
  shade.bezierCurveTo(10, -15.4, 17, -11, 18, 0.8);
  shade.closePath();
  head.addPath(shade, tip);
  const face = new Path2D();
  const low = new Path2D();
  // Under the rim only: the shade covers the top of it.
  low.arc(0, FACE_Y - 1, FACE_R, Math.PI + 0.36, -0.36, true);
  low.closePath();
  face.addPath(low, tip);
  const key = new Path2D();
  const kx = nx - 9;
  const ky = ny + 7;
  key.rect(kx - 1, ky - 1.3, 8, 2.6);
  for (const d of [-4.2, 4.2]) {
    key.moveTo(kx + 1.6, ky + d);
    key.ellipse(kx - 2, ky + d, 3.6, 4.4, 0, 0, TAU);
    key.moveTo(kx - 0.6, ky + d);
    key.ellipse(kx - 2, ky + d, 1.4, 2.1, 0, 0, TAU, true);
  }
  let arm: Path2D | null = null;
  if (o.hand) {
    arm = new Path2D();
    const ax = nx + 1;
    const ay = ny + 5;
    const d = Math.hypot(o.hand.x - ax, o.hand.y - ay) || 1;
    const px = (-(o.hand.y - ay) / d) * 2.6;
    const py = ((o.hand.x - ax) / d) * 2.6;
    arm.moveTo(ax + px, ay + py);
    arm.lineTo(o.hand.x + px, o.hand.y + py);
    arm.lineTo(o.hand.x - px, o.hand.y - py);
    arm.lineTo(ax - px, ay - py);
    arm.closePath();
  }
  return { legs, coat, arm, head, face, key };
}

function place(c: Ctx, o: Pose, x: number, y: number, facing: number, flip: number): void {
  c.translate(x, y);
  // Squash from the feet, so that they stay on the ground.
  c.scale(facing, flip);
  c.translate(0, 23);
  c.scale(o.sx, o.sy);
  c.translate(0, -23);
  if (o.lean) c.rotate(o.lean);
}

export interface NovaLook {
  /** One flat ink: a spoiled copy, an afterimage, a plate on its own. */
  flat?: string;
  /** Which plates are down (death and return). Default: all. */
  plates?: { blue: boolean; black: boolean };
  /** Sheet white around her. Default true, except when flat. */
  trap?: boolean;
  head?: string;
  coat?: string;
  /** Who she is, when several play. */
  mark?: PlayerMark | null;
  /** What she has on, and the air it moves in. */
  robe?: { id: CostumeId; air: Air } | null;
}

/** The costume of the one who plays alone. */
export const robeOf = (sim: GameSimulation, p: PlayerState): NovaLook['robe'] => {
  const id = markOf(p) ? null : wornCostume();
  const lim = (v: number): number => Math.max(-1, Math.min(1, v));
  return id ? { id, air: { t: sim.worldTime, wind: lim((p.vx * p.facing) / 420) + (p.dashTimer > 0 ? 0.6 : 0), fall: p.grounded ? 0 : lim((p.vy * p.gravDir) / 700), behind: sim.worldSide === 1 } } : null;
};

export function drawNova(c: Ctx, o: Pose, x: number, y: number, facing: number, flip: number, look: NovaLook = {}): void {
  const s = shapesOf(o);
  const mark = look.mark;
  const part = (extra: Parameters<typeof drawPart>[2]) => {
    c.save();
    c.translate(o.headX, o.headY);
    drawPart(c, mark!, { mirror: facing < 0 ? -1 : 1, flip: flip < 0 ? -1 : 1, open: o.open, dx: o.gx * 2.2, dy: o.gy * 1.8, ...extra });
    c.restore();
  };
  c.save();
  place(c, o, x, y, facing, flip);
  if (look.flat) {
    c.fillStyle = look.flat;
    c.fill(s.legs);
    c.fill(s.coat);
    if (s.arm) c.fill(s.arm);
    if (mark) part({ flat: look.flat });
    else {
      c.fill(s.head);
      c.fill(s.key);
    }
    c.restore();
    return;
  }
  const robe = (under: boolean): void => {
    if (!look.robe || mark) return;
    c.save();
    c.translate(o.headX, o.headY);
    if (o.lean || o.headX > 6) c.rotate(o.headX > 6 ? 0.3 : 0);
    drawCostume(c, 'affiche', look.robe.id, under, look.robe.air, new Brush(c, 'affiche', undefined, 1));
    c.restore();
  };
  robe(true);
  if (look.trap !== false) {
    c.lineJoin = 'round';
    c.strokeStyle = WHITE;
    c.lineWidth = 6.4;
    c.stroke(s.legs);
    c.stroke(s.coat);
    if (s.arm) c.stroke(s.arm);
    if (!mark) {
      c.stroke(s.head);
      c.stroke(s.key);
    }
  }
  const plates = look.plates ?? { blue: true, black: true };
  if (plates.black) {
    c.fillStyle = look.coat ?? BLACK;
    if (!mark) c.fill(s.key);
    c.fill(s.legs);
    if (s.arm) c.fill(s.arm);
    c.fill(s.coat);
    // N-0's rope, across her and coiled at the hip: the one thing that is the same in every style.
    const nx = o.headX * 0.7;
    const ny = o.headY + 13;
    const cx = nx + (o.hbx - nx) * 0.62 + 1;
    const cy = ny + (o.hby - ny) * 0.66;
    c.strokeStyle = WHITE;
    c.lineCap = 'round';
    c.lineWidth = 1.7;
    c.beginPath();
    c.moveTo(nx + 5, ny + 1.5);
    c.lineTo(cx + 2.6, cy - 2.4);
    c.moveTo(cx + 3.9, cy);
    c.ellipse(cx, cy, 3.9, 4.6, 0, 0, TAU);
    c.stroke();
  }
  if (plates.blue && mark) part({ trap: look.trap !== false });
  else if (plates.blue) {
    c.fillStyle = look.head ?? BLUE;
    c.fill(s.head);
    c.fillStyle = WHITE;
    c.fill(s.face);
    if (plates.black) drawEyes(c, o.headX + clampOne(o.gx) * 3, o.headY + FACE_Y * 2 - 1 + clampOne(o.gy) * 2, { x: 0, y: 0, open: o.open, kind: o.eyes ?? 'plain' }, BLACK, 1.12);
  }
  robe(false);
  c.restore();
}

/** Silhouette of a standing unit as one path, feet at 0,0, for the posters. */
export function standingUnit(o: Partial<Pose> = {}): Path2D {
  const s = shapesOf({ ...STAND, ...o });
  const all = new Path2D();
  const m = new DOMMatrix().translate(0, -23);
  all.addPath(s.legs, m);
  all.addPath(s.coat, m);
  if (s.arm) all.addPath(s.arm, m);
  return all;
}
export function unitHead(o: Partial<Pose> = {}): Path2D {
  const all = new Path2D();
  const s = shapesOf({ ...STAND, ...o });
  const m = new DOMMatrix().translate(0, -23);
  all.addPath(s.head, m);
  all.addPath(s.face, m);
  return all;
}

/* --------------------------------------------------------------- the stores tag */

interface Knot { x: number; y: number; px: number; py: number }
const tags = new Map<number, { knots: Knot[]; t: number }>();
const LINKS = 5;
const LINK = 6.2;

/** String and tag, tied at her neck: it lags behind, and always hangs toward the floor she has now. */
export function drawTag(c: Ctx, sim: GameSimulation, p: PlayerState, o: Pose, number: number, ink = BLUE): void {
  const ax = p.x + (o.headX * 0.7 - 7) * p.facing;
  const ay = p.y + (o.headY + 11) * p.visualFlip;
  let g = tags.get(p.playerIndex);
  if (!g || Math.hypot(g.knots[0].x - ax, g.knots[0].y - ay) > 240 || sim.worldTime < g.t) {
    g = { knots: Array.from({ length: LINKS }, (_, i) => ({ x: ax, y: ay + i * LINK * p.gravDir, px: ax, py: ay + i * LINK * p.gravDir })), t: sim.worldTime };
    tags.set(p.playerIndex, g);
  }
  const steps = Math.min(4, Math.round((sim.worldTime - g.t) * 120));
  if (steps > 0) g.t = sim.worldTime;
  for (let s = 0; s < steps; s++) {
    for (const k of g.knots) {
      const vx = (k.x - k.px) * 0.93;
      const vy = (k.y - k.py) * 0.93;
      k.px = k.x;
      k.py = k.y;
      k.x += vx - p.facing * 0.03;
      k.y += vy + p.gravDir * 0.11;
    }
    for (let it = 0; it < 4; it++) {
      g.knots[0].x = ax;
      g.knots[0].y = ay;
      for (let i = 1; i < LINKS; i++) {
        const a = g.knots[i - 1];
        const b = g.knots[i];
        const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const f = (d - LINK) / d;
        const share = i === 1 ? 1 : 0.5;
        b.x -= (b.x - a.x) * f * share;
        b.y -= (b.y - a.y) * f * share;
        if (i > 1) {
          a.x += (b.x - a.x) * f * 0.5;
          a.y += (b.y - a.y) * f * 0.5;
        }
      }
    }
  }
  const k = g.knots;
  k[0].x = ax;
  k[0].y = ay;
  const end = k[LINKS - 1];
  const prev = k[LINKS - 2];
  c.save();
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(k[0].x, k[0].y);
  for (let i = 1; i < LINKS; i++) c.lineTo(k[i].x, k[i].y);
  c.strokeStyle = WHITE;
  c.lineWidth = 5;
  c.stroke();
  c.strokeStyle = BLACK;
  c.lineWidth = 1.8;
  c.stroke();
  c.translate(end.x, end.y);
  c.rotate(Math.atan2(end.y - prev.y, end.x - prev.x) - Math.PI / 2);
  drawTagLabel(c, 12, 16, number, ink);
  c.restore();
}

/** The label alone, hanging from its hole at 0,0. */
export function drawTagLabel(c: Ctx, w: number, h: number, number: number, ink = BLUE): void {
  c.fillStyle = WHITE;
  c.strokeStyle = BLACK;
  c.lineWidth = 1.7;
  c.beginPath();
  c.rect(-w / 2, -3, w, h);
  c.fill();
  c.stroke();
  c.fillStyle = ink;
  c.fillRect(-w / 2 + 0.8, -2.2, w - 1.6, h * 0.36);
  c.fillStyle = BLACK;
  const text = String(number);
  c.font = `${(w * 0.78) / Math.max(1, text.length * 0.62)}px "Tirage 0", sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  if (h > 24) c.fillText(text, 0, h * 0.6);
  else c.fillRect(-w / 2 + 2.6, h * 0.36, w - 5.2, 2);
}

/** 0 to 1 over `from`..`to` seconds. */
export const phase = (t: number, from: number, to: number): number => clamp01((t - from) / (to - from));
