// The understudy in ink: a worker's dungarees and a lampshade. The brush went round the light, left in reserve on the page
// for a face, and ran off on one side: that is her flex, unplugged. It falls the way gravity goes and streams back when
// she runs. (With several players the others are people, each with a haircut.) A key in the back; a rope
// over one shoulder, coiled at the hip. The dungarees are painted in white gouache while she has a dash left and are only a contour
// once it is spent; the end of the loose stroke is dipped in white while she holds a gravity flip.

import { runAmount } from '../../simulation/stride';
import type { GameSimulation, PlayerState } from '../../simulation';
import type { CostumeId } from '../../doublure/wardrobe';
import { wornCostume } from '../../doublure/wardrobe';
import { Brush } from '../brush';
import { drawCostume, type Air } from '../costumes';
import { markOf, type PlayerMark } from '../players';
import { hairOf, tress } from './hair';
import { arcPts, curvePts, INK, noise1, PEN, PRINT, Rng, strokePath, WHITE, type Ctx, type Pt } from './ink';

/** Her head alone, for the counter, the map and the portraits. Box 43 x 36, eyes at (26.8, 24.6) and (33, 24.6). */
export const NOVA_HEAD =
  'M24.5 1.5h7v4.4C38.5 7 43 12.6 43.5 20.4H38.4a9.9 9.9 0 1 1-19.8 0H12.5C13 12.6 17.5 7 24.5 5.9ZM24.5 2.2C14 1 6 6 4.6 15 3.9 19 3 22 .5 25 5 23.6 8 20 9 15.5 10.4 9 16 5.4 24.5 5.6Z';

export interface Pose {
  facing: number;
  /** -1..1, passes through 0 while she turns over. */
  flip: number;
  tilt: number;
  state: string;
  run: number;
  vx: number;
  vy: number;
  sx: number;
  sy: number;
  dash: boolean;
  charge: boolean;
  time: number;
  /** Which of the three redrawings of the line. */
  take: number;
  /** 0..1: how much of her is drawn (the return). */
  drawn?: number;
  /** Silhouette only, in this colour (trail, ghosts). */
  flat?: string;
  /** Contour only. */
  line?: string;
  /** Weight of that contour (1 = the usual pen). */
  lw?: number;
  /** Diluted: the two colours of a Nova who is only part of the scenery. */
  ink?: string;
  white?: string;
  eyes?: 'open' | 'shut' | 'wide' | 'slit' | 'cross';
  wall?: number;
  hang?: { x: number; y: number };
  /** Who she is, when several play: her haircut, and the gouache of her dungarees and scarf. */
  mark?: PlayerMark | null;
  /** What she has on, and the air it moves in. */
  robe?: CostumeId | null;
  behind?: boolean;
}

/** What the renderer remembers about each Nova between frames: the bend of the loose stroke, the rope. */
interface Body {
  t: number;
  bend: number;
  lift: number;
  sway: number;
  rope: Array<{ x: number; y: number; ox: number; oy: number }>;
  lastFacing: number;
  landed: number;
  wasGround: boolean;
}
const SIZE = 1.12;
const bodies = new WeakMap<PlayerState, Body>();

export function stepBody(p: PlayerState, time: number): Body {
  let b = bodies.get(p);
  if (!b || time < b.t - 0.01 || Math.hypot(b.rope[0].x - p.x, b.rope[0].y - p.y) > 220) {
    b = { t: time, bend: 0, lift: 0, sway: 0, rope: Array.from({ length: 7 }, (_, i) => ({ x: p.x - i * 2, y: p.y + i * 4 * p.gravDir, ox: p.x - i * 2, oy: p.y + i * 4 * p.gravDir })), lastFacing: p.facing, landed: 0, wasGround: p.grounded };
    bodies.set(p, b);
  }
  const dt = Math.min(0.05, Math.max(0, time - b.t));
  b.t = time;
  if (dt === 0) return b;
  const k = 1 - Math.exp(-dt * 13);
  b.bend += (Math.max(-1, Math.min(1, p.vx / 420)) - b.bend) * k;
  b.lift += (Math.max(-1, Math.min(1, (p.vy * p.gravDir) / 760)) - b.lift) * k;
  b.sway += (Math.max(-1, Math.min(1, p.vx / 380)) - b.sway) * (1 - Math.exp(-dt * 8));
  if (p.grounded && !b.wasGround) b.landed = 0.16;
  b.wasGround = p.grounded;
  b.landed = Math.max(0, b.landed - dt);
  // The end of the rope: a light chain that hangs the way gravity goes.
  const n = b.rope.length;
  b.rope[0].x = p.x - p.facing * 9;
  b.rope[0].y = p.y + 8 * Math.sign(p.visualFlip || p.gravDir);
  const steps = dt > 0.02 ? 2 : 1;
  for (let s = 0; s < steps; s++) {
    const h = dt / steps;
    for (let i = 1; i < n; i++) {
      const q = b.rope[i];
      const vx = (q.x - q.ox) * 0.9;
      const vy = (q.y - q.oy) * 0.9;
      q.ox = q.x;
      q.oy = q.y;
      q.x += vx;
      q.y += vy + 1500 * p.gravDir * h * h;
    }
    for (let it = 0; it < 4; it++)
      for (let i = 1; i < n; i++) {
        const u = b.rope[i - 1];
        const v = b.rope[i];
        const dx = v.x - u.x;
        const dy = v.y - u.y;
        const d = Math.hypot(dx, dy) || 1;
        const e = (d - 5.6) / d;
        if (i > 1) {
          u.x += dx * e * 0.5;
          u.y += dy * e * 0.5;
          v.x -= dx * e * 0.5;
          v.y -= dy * e * 0.5;
        } else {
          v.x -= dx * e;
          v.y -= dy * e;
        }
      }
    // She stands on it, she does not drag it through the floor.
    if (p.grounded) for (let i = 1; i < n; i++) {
      const foot = p.y + p.gravDir * 21;
      if ((b.rope[i].y - foot) * p.gravDir > 0) b.rope[i].y = foot;
    }
  }
  return b;
}

const unit = (x: number, y: number) => {
  const d = Math.hypot(x, y) || 1;
  return { x: x / d, y: y / d };
};

export function poseOf(sim: GameSimulation, p: PlayerState): Pose {
  return {
    facing: p.facing,
    flip: p.visualFlip,
    tilt: p.tiltAngle,
    state: p.grappleActive ? 'hold' : p.dashTimer > 0 ? 'dash' : p.wallSlideDir ? 'wall' : p.skidding ? 'skid' : p.pushingCrate ? 'push' : p.state,
    run: p.runCycle,
    vx: p.vx,
    vy: p.vy * p.gravDir,
    sx: p.sx,
    sy: p.sy,
    dash: !p.airDashUsed,
    charge: p.gravCharge > 0,
    robe: markOf(p) ? null : wornCostume(),
    behind: sim.worldSide === 1,
    time: sim.worldTime,
    take: Math.floor(sim.worldTime * 5) % 3,
    wall: p.wallSlideDir,
    hang: p.grappleActive ? unit((p.grappleActive.x - p.x) * p.facing, (p.grappleActive.y - p.y) * Math.sign(p.visualFlip || 1)) : undefined,
  };
}

const J = (pts: Pt[], take: number, amp: number, salt: number, freq = 1.7): Pt[] => pts.map(([x, y], i) => [x + noise1(i * freq, take * 31 + salt) * amp, y + noise1(i * freq, take * 31 + salt + 400) * amp] as Pt);

function fillPts(c: Ctx, pts: readonly Pt[], col: string): void {
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  c.fill();
}

/** The part of a polyline already drawn, for the return. */
function part(pts: readonly Pt[], k: number): Pt[] {
  if (k >= 1) return [...pts];
  const n = Math.max(1, Math.floor(pts.length * k));
  return pts.slice(0, n + 1);
}

/** Draws her centred on her hitbox (x, y). `halo` is the paper left in reserve all round her. */
export function drawNova(c: Ctx, x: number, y: number, pose: Pose, paper: string, body?: Body): void {
  const { state, take, time } = pose;
  const K = pose.ink ?? INK;
  const WH = pose.white ?? WHITE;
  // On the negative of a page she is one too: her face is the night, and dark lines cut her clothes out of her.
  const night = K === INK && INK !== PEN;
  const FACE = night ? paper : WH;
  const CUT = night && pose.dash ? paper : K;
  const bend = body?.bend ?? 0;
  const lift = body?.lift ?? 0;
  const sway = body?.sway ?? 0;
  const f = pose.facing >= 0 ? 1 : -1;
  const land = body ? body.landed / 0.16 : 0;

  // The rope hangs in the world, not in her frame.
  if (body && !pose.flat && !pose.line && (pose.drawn ?? 1) >= 1) {
    const pts = curvePtsThrough(body.rope.map((q) => [q.x, q.y] as Pt));
    const rr = new Rng(take + 5);
    c.fillStyle = paper;
    c.beginPath();
    strokePath(c, pts, 7, rr, { taper: 0, wob: 0, vary: 0 });
    c.fill();
    c.fillStyle = K;
    c.beginPath();
    strokePath(c, pts, 3.1, rr, { taper: 0, wob: 0.3, vary: 0.2 });
    c.fill();
    const e = body.rope[body.rope.length - 1];
    c.beginPath();
    c.arc(e.x, e.y, 3, 0, 7);
    c.fill();
  }

  c.save();
  c.translate(x, y);
  const breath = state === 'idle' ? Math.sin(time * 3) * 0.8 : 0;
  c.scale(f * pose.sx * (1 + land * 0.1), pose.flip * pose.sy * (1 - land * 0.12));
  // A little larger than life, from the feet up.
  c.translate(0, 23);
  c.scale(SIZE, SIZE);
  c.translate(0, -23);
  // Squash from the feet, not from the middle.
  c.translate(0, land * 3);
  let lean = pose.tilt * f;
  // 0 walking, 1 running.
  const go = state === 'run' ? runAmount(pose.vx) : 1;
  const to = (walk: number, run: number) => walk + (run - walk) * go;
  if (state === 'run') lean += to(0.01, 0.13);
  if (state === 'dash') lean += 0.5;
  if (state === 'skid') lean -= 0.24;
  if (state === 'push') lean += 0.22;
  if (state === 'jump') lean += 0.05 * f * Math.sign(pose.vx || f);
  if (state === 'wall') lean -= 0.1;
  c.rotate(lean);

  const run = Math.sin(pose.run);
  const run2 = Math.cos(pose.run);
  const bob = state === 'run' ? -Math.abs(run2) * to(1.1, 2.2) : breath;

  // Legs: hip, knee, foot. Short, and well apart: two legs of a pair of trousers.
  let legs: Pt[][];
  const hipY = 9.5 + bob * 0.4;
  if (state === 'run') {
    const leg = (s: number, k: number): Pt[] => [[s * 2.5, hipY], [s * to(4.5, 8) + to(1.4, 3), 16.5 - Math.max(0, k) * to(1.2, 3)], [s * to(8.5, 14) - Math.max(0, k) * to(1, 4), 22.3 - Math.max(0, k) * to(3, 7)]];
    legs = [leg(run, run2), leg(-run, -run2)];
  } else if (state === 'jump') legs = [[[-4.5, hipY], [-9, 16], [-14, 22]], [[4.5, hipY], [12, 13], [10, 20]]];
  else if (state === 'fall' || (state === 'hold' && pose.hang)) legs = [[[-4.5, hipY], [-8, 16], [-8, 23]], [[4.5, hipY], [10, 14], [13, 20]]];
  else if (state === 'dash') legs = [[[-5, hipY], [-13, 11], [-21, 12]], [[-1, hipY + 1], [-9, 16], [-17, 20]]];
  else if (state === 'wall') legs = [[[-3, hipY], [4, 14], [13, 12]], [[3, hipY + 1], [7, 18], [13, 21]]];
  else if (state === 'skid') legs = [[[-4, hipY], [-1, 16], [4, 22.5]], [[4.5, hipY], [12, 14], [19, 21.5]]];
  else if (state === 'push') legs = [[[-4.5, hipY], [-9, 16], [-13, 22.5]], [[4.5, hipY], [8, 16], [5, 22.5]]];
  else legs = [[[-4.6, hipY], [-5.6, 16], [-6.6, 22.4]], [[4.8, hipY], [5.8, 16], [6.4, 22.4]]];

  // The dungarees: a bib and a seat; the trouser legs are drawn from the legs themselves.
  const drag = -Math.abs(sway) * 2 * Math.sign(sway * f || 1);
  const bib = J([[-5.4, -1 + bob], [7, -1 + bob], [7.6, 4.6 + bob], [9.6, 7 + bob], [9.4, 13.5 + bob * 0.4], [0.4, 14.6 + bob * 0.4], [-9 + drag, 13.5 + bob * 0.4], [-8.8 + drag * 0.5, 7 + bob], [-6.2, 4.6 + bob]], take, 0.4, 11);

  // Head: a round blot, a little wider than tall.
  const hx = 1.5 + bend * f * 1.5;
  const hy = -12 + bob * 1.15;
  const RX = 13.8;
  const RY = 12;
  const slot = pose.mark?.slot ?? 0;
  // The shade tips down when she falls and up when she rises.
  const tip = lift * 0.2 + (state === 'dash' ? -0.3 : 0) - bend * f * 0.05;
  const about = ([px, py]: Pt): Pt => [hx + px * Math.cos(tip) - py * Math.sin(tip), hy + px * Math.sin(tip) + py * Math.cos(tip)];
  const fx = hx + (slot ? 2.9 : 1.6);
  const fy = hy + (slot ? 2 : 3.8);
  const side = (s: number): Pt[] => curvePts(([[17.5 * s, 1.4], [15.8 * s, -6], [11.4 * s, -11.4], [4.4 * s, -13.8]] as Pt[]).map(about), 8);
  const head = slot
    ? J(arcPts(hx, hy, RX, RY, -Math.PI * 0.55, Math.PI * 1.45, 52), take, 0.6, 77, 0.22)
    : J([...side(-1), about([-4, -18.6]), about([4, -18.6]), ...side(1).reverse()], take, 0.45, 77, 0.22);
  const heads = slot ? [head] : [arcPts(fx, fy, 9.9, 9.6, 0, Math.PI * 2, 26), head];

  // The loose stroke: it leaves the crown, bows over the back of the head, and hangs there.
  const back = Math.max(0, Math.min(1, bend * f)) + (state === 'dash' ? 0.5 : 0);
  const fall = Math.max(0, lift);
  const rise = Math.max(0, -lift);
  const mixTo = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * Math.min(1, t), a[1] + (b[1] - a[1]) * Math.min(1, t)];
  const swing = Math.sin(time * 1.7) * (state === 'idle' ? 1.2 : 0);
  const REST: Pt[] = [[1, -5], [-1, -14], [-9, -20.5], [-18.5, -17], [-20.5, -7], [-26.5 + swing, 1.5]];
  // In a dash she leans: the stroke is laid lower on her head so that it still streams straight behind.
  const BACK: Pt[] = state === 'dash' ? [[1, -5], [-7, -10.5], [-17, -9], [-26, -3], [-34, 1], [-43, 0]] : [[1, -5], [-4, -13], [-14, -16], [-24, -11], [-32, -10.5], [-41, -14.5]];
  const FALL: Pt[] = [[1, -5], [-2, -14], [-11, -19.5], [-21, -16.5], [-29, -18], [-36, -25]];
  const RISE: Pt[] = [[1, -5], [-1, -13], [-8, -18], [-16, -13], [-17.5, -1], [-23.5, 9]];
  if (!slot) for (const q of [REST, BACK, FALL, RISE]) {
    // Out of the top of the shade.
    q[0] = [-2, -17];
    q[1] = [-7, state === 'dash' ? -17 : -21];
  }
  const spine = curvePts(REST.map((q, i) => mixTo(mixTo(mixTo(q, RISE[i], rise), FALL[i], fall), BACK[i], back)).map(([a, b]) => [hx + a, hy + b] as Pt), 30);
  const half = (u: number) => (slot ? 5.4 * Math.pow(1 - u, 0.8) * (0.72 + 0.9 * u) + 0.35 : 1.7);
  const cut = slot ? hairOf(slot, hx, hy, { back, fall, rise, swing, dash: state === 'dash' }) : null;
  const locks = (cut ? cut.behind : [tress(spine, half)]).map((q) => J(q, take, 0.5, 131, 0.2));
  // At the end of the flex, its plug.
  const end = spine[spine.length - 1];
  const hairs: Pt[][] = cut ? [] : plug(spine[spine.length - 4], end);

  // Arms: rolled sleeves of ink, thicker at the hand.
  const sh = 1 + bob;
  let arms: Pt[][];
  if (state === 'run') arms = [[[-7, sh], [-11.5 - run * to(1.8, 4), to(6.8, 6)], [to(-11, -8) - run * to(4.5, 11), to(12.5, 10)]], [[7, sh], [to(12, 10) + run * to(2, 5), to(6.4, 6)], [to(12, 11) + run * to(4.5, 10), to(12, 8)]]];
  else if (state === 'jump') arms = [[[-7, sh], [-15, 0], [-21, -7]], [[7, sh], [14, 4], [21, 2]]];
  else if (state === 'fall') arms = [[[-7, sh], [-16, -3], [-23, -11]], [[7, sh], [16, -3], [23, -10]]];
  else if (state === 'dash') arms = [[[-7, sh], [-15, 1], [-23, 0]], [[7, sh], [15, 0], [24, -2]]];
  else if (state === 'wall') arms = [[[-7, sh], [-11, 7], [-9, 13]], [[7, sh], [14, -4], [17, -12]]];
  else if (state === 'skid') arms = [[[-7, sh], [-15, 0], [-22, -6]], [[7, sh], [12, 7], [18, 9]]];
  else if (state === 'push') arms = [[[-6, sh], [8, 3], [18, 1]], [[7, sh], [13, 6], [19, 6]]];
  else if (state === 'hold') {
    // One arm goes to the rope, wherever it pulls from.
    const h = pose.hang;
    arms = [[[-7, sh], [-14, 6], [-16, 11]], h ? [[4, sh], [4 + h.x * 14, sh + h.y * 14], [2 + h.x * 29, sh + h.y * 29]] : [[7, sh], [17, -8], [19, -24]]];
  }
  // At rest she keeps one hand on the rope.
  else arms = [[[-7, sh], [-13, 7], [-13, 13]], [[7, sh], [13, 5.5], [13.5, 11.5]]];

  const drawn = pose.drawn ?? 1;
  const r = new Rng(take * 97 + 13);

  if (pose.flat) {
    c.fillStyle = pose.flat;
    c.beginPath();
    for (const l of [...legs, ...arms]) strokePath(c, l, 5, r, { taper: 0, wob: 0 });
    c.fill();
    for (const q of [bib, ...heads, ...locks]) fillPts(c, q, pose.flat);
    c.restore();
    return;
  }
  if (pose.line || drawn < 1) {
    // Sketch: strokes in the order a hand would put them down.
    const col = pose.line ?? K;
    const all: Array<[Pt[], number]> = [...(cut ? [...locks.map((q): [Pt[], number] => [[...q, q[0]], 2.6]), [head, 2.6] as [Pt[], number]] : [[[...locks[0], locks[0][0]], 2] as [Pt[], number], ...heads.map((q): [Pt[], number] => [[...q, q[0]], 2.6])]), [[...bib, bib[0]], 2.4], [trouser(legs[0]), 2.2], [trouser(legs[1]), 2.2], [arms[0], 3.2], [arms[1], 3.2]];
    const k = drawn * all.length * 1.02;
    c.fillStyle = col;
    c.beginPath();
    all.forEach(([pts, w], i) => {
      const u = Math.min(1, k - i);
      if (u > 0.04) strokePath(c, part(resampled(pts), u), w * (pose.lw ?? 1), r, { taper: 0.08, wob: 0.9 });
    });
    if (drawn >= 1) {
      for (const s of [-1, 1]) strokePath(c, [[fx + 1.7 + s * 3.5, fy - 2], [fx + 1.7 + s * 3.5, fy + 4.4]], 2.6, r, { taper: 0.1, wob: 0 });
      strokePath(c, [[7.4, -0.5 + bob], [1.5, 4.6 + bob], [-7, 7 + bob]], 1.8, r, { taper: 0 });
      strokePath(c, arcPts(-10, 9.4 + bob, 4, 5.4, 0, 6.3, 16), 1.8, r, { taper: 0 });
      for (const l of legs) strokePath(c, [[l[2][0] - 3, l[2][1]], [l[2][0] + 6, l[2][1]]], 3.4, r, { taper: 0.1 });
    }
    c.fill();
    c.restore();
    return;
  }

  // Paper left in reserve around her, so she never sinks into a black wall.
  c.strokeStyle = paper;
  c.lineWidth = 6.5;
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.beginPath();
  for (const pts of [bib, ...heads, ...locks]) {
    c.moveTo(pts[0][0], pts[0][1]);
    for (const q of pts) c.lineTo(q[0], q[1]);
    c.closePath();
  }
  for (const l of [...legs, ...arms]) {
    c.moveTo(l[0][0], l[0][1]);
    for (const q of l) c.lineTo(q[0], q[1]);
  }
  c.stroke();

  const air: Air = { t: time, wind: Math.max(-1, Math.min(1, bend * f)) + (state === 'dash' ? 0.6 : 0), fall: lift, behind: pose.behind };
  const robe = (under: boolean): void => {
    if (!pose.robe || pose.mark || pose.line) return;
    c.save();
    c.translate(hx, hy);
    drawCostume(c, 'encre', pose.robe, under, air, new Brush(c, 'encre', { ink: K, paper: WH }, 1));
    c.restore();
  };
  robe(true);
  const who = pose.mark;
  const cloth = !pose.dash ? paper : who ? who.ink : WH;
  // Seams and pocket show on any gouache; the hatching of a spent dash keeps her colour.
  const seam = who && pose.dash ? who.on : pose.dash ? CUT : K;
  const spent = who && !who.pale ? who.ink : K;
  const boot = (l: Pt[]) => {
    c.save();
    c.translate(l[2][0], l[2][1]);
    c.rotate(Math.max(-1.1, Math.min(1.1, Math.atan2(l[2][1] - l[1][1], l[2][0] - l[1][0]) - Math.PI / 2)));
    c.fillStyle = K;
    c.beginPath();
    c.ellipse(2, -0.6, 6.4, 3.5, 0, 0, 7);
    c.fill();
    c.restore();
  };
  const leg = (l: Pt[]) => {
    boot(l);
    const t = trouser(l);
    fillPts(c, t, cloth);
    c.fillStyle = CUT;
    c.beginPath();
    strokePath(c, t, 2.3, r, { taper: 0, wob: 0.2, vary: 0.3 });
    c.fill();
    c.fillStyle = spent;
    c.beginPath();
    if (!pose.dash) for (const u of [0.35, 0.65]) strokePath(c, [[t[2][0] + (l[2][0] - l[0][0]) * u * 0.6, t[2][1] + 7 * u], [t[2][0] + 5 + (l[2][0] - l[0][0]) * u * 0.6, t[2][1] + 7 * u - 3]], 1.3, r, { taper: 0.3 });
    c.fill();
  };
  const arm = (l: Pt[]) => {
    const q = curvePts(l, 7);
    c.fillStyle = K;
    c.beginPath();
    strokePath(c, q, 4.6, r, { taper: 0, wob: 0.2, vary: 0.12 });
    c.fill();
    c.beginPath();
    c.arc(q[q.length - 1][0], q[q.length - 1][1], 3.7, 0, 7);
    c.fill();
    // A bare hand at the end of the sleeve.
    c.fillStyle = WH;
    c.beginPath();
    c.arc(q[q.length - 1][0], q[q.length - 1][1], 2.1, 0, 7);
    c.fill();
  };
  // The shirt, then trousers and bib over it.
  fillPts(c, J([[-8.6, 0 + bob], [9.4, 0 + bob], [9, 8 + bob], [-8.6, 8 + bob]], take, 0.4, 5), K);
  if (!who) {
    // The key in her back.
    c.save();
    c.translate(-12, 3 + bob);
    c.scale(Math.max(0.3, Math.abs(Math.cos(time * 1.4 + pose.run * 0.3))), 1);
    for (const [w, col] of [[4.8, K], [1.6, paper]] as const) {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.beginPath();
      c.ellipse(-1.5, -4.6, 3.6, 4.2, 0, 0, 7);
      c.moveTo(2.1, 4.6);
      c.ellipse(-1.5, 4.6, 3.6, 4.2, 0, 0, 7);
      c.stroke();
    }
    c.restore();
  }
  arm(arms[0]);
  leg(legs[0]);
  leg(legs[1]);
  fillPts(c, bib, cloth);
  c.fillStyle = CUT;
  c.beginPath();
  // Seat and bib are one piece with the legs: only the sides and the top are inked.
  strokePath(c, [bib[6], bib[7], bib[8], bib[0]], 2.4, r, { taper: 0, wob: 0.2, vary: 0.3 });
  strokePath(c, [bib[1], bib[2], bib[3], bib[4]], 2.4, r, { taper: 0, wob: 0.2, vary: 0.3 });
  c.fill();
  c.fillStyle = seam;
  c.beginPath();
  strokePath(c, [[0.4, 9.6 + bob], [0.2, 15]], 1.7, r, { taper: 0.1, wob: 0.2 });
  // The big pocket on her thigh.
  strokePath(c, [[3.6, 9.2 + bob], [3.8, 13.2 + bob], [8.4, 12.8 + bob]], 1.6, r, { taper: 0, wob: 0.2 });
  c.fill();
  c.fillStyle = spent;
  c.beginPath();
  if (!pose.dash) for (let i = 0; i < 4; i++) strokePath(c, [[-5 + i * 4, 12.6 + bob], [-3 + i * 4, 8.6 + bob]], 1.3, r, { taper: 0.3 });
  c.fill();
  // The rope: slung over one shoulder, coiled at the hip.
  const strand = curvePts([[7.4, -0.5 + bob], [1.5, 4.6 + bob], [-7, 7 + bob]], 8);
  const loops = [0, 1].map((i) => arcPts(-9.6 - i * 2.2 + drag * 0.5, 9.4 + bob + i * 0.6, 3.6, 5.2, 0.6, 6.7, 18));
  for (const [w, col] of [[4.6, K], [1.5, paper]] as const) {
    c.fillStyle = col;
    for (const q of [strand, ...loops]) {
      c.beginPath();
      strokePath(c, q, w, r, { taper: 0, wob: 0.1, vary: 0.1 });
      c.fill();
    }
  }

  if (who) {
    // Her scarf: always in her colour, whatever the dash. One end flies behind.
    const end: Pt[] = curvePts([[-5, 0.5 + bob], [-13 - back * 5, 1 + bob - fall * 5 - back * 2], [-20 - back * 9 + swing, 6 + bob - fall * 16 - back * 7 + rise * 4]], 10);
    const band: Pt[] = curvePts([[-7.5, -1.4 + bob], [1, 2.2 + bob], [9.4, -1.4 + bob]], 10);
    for (const [q, w] of [[end, (u: number) => 2.4 + u * 1.8], [band, () => 2.7]] as const) {
      const strip = tress(q, w);
      fillPts(c, strip, who.ink);
      c.fillStyle = K;
      c.beginPath();
      strokePath(c, [...strip, strip[0]], 2.1, r, { taper: 0, wob: 0.2, vary: 0.2 });
      c.fill();
    }
  }
  for (const q of locks) fillPts(c, q, K);
  c.fillStyle = K;
  c.beginPath();
  for (const h of hairs) strokePath(c, curvePts(h, 8), 2.6, r, { taper: 0, taperEnd: 0.8, wob: 0.2 });
  c.fill();
  if (slot) fillPts(c, head, K);
  // The face: the paper the brush went round, and a fringe or a shade that came back over it.
  else fillPts(c, heads[0], K);
  fillPts(c, J(arcPts(fx, fy, slot ? 8.9 : 8.1, slot ? 7.6 : 7.8, 0, Math.PI * 2, 30), take, 0.35, 91, 0.3), FACE);
  if (!slot) fillPts(c, head, K);
  else fillPts(c, J([[hx - 8, hy - 1], [hx - 7, hy - 8], [hx + 4, hy - 9.5], [hx + 12.6, hy - 5], [hx + 13, hy - 0.8], [hx + 9.6, hy - 3.2], [hx + 5.4, hy - 4.4], [hx + 2.6, hy - 1.8], [hx - 0.6, hy - 3.6], [hx - 4, hy + 1.4]], take, 0.35, 95), K);
  if (pose.charge) {
    // A gravity flip held: the end of the brush has been dipped in white.
    for (const wet of cut ? cut.tips : [tress(spine, (u) => half(u) * 0.95, Math.floor(spine.length * 0.42))]) {
      fillPts(c, wet, WH);
      c.fillStyle = K;
      c.beginPath();
      strokePath(c, [...wet, wet[0]], 2.4, r, { taper: 0, wob: 0.2 });
      c.fill();
    }
  }
  // The light on the blot.
  c.fillStyle = WH;
  c.beginPath();
  if (slot) strokePath(c, arcPts(hx, hy, RX - 3.6, RY - 3.4, Math.PI * 0.86, Math.PI * 1.2, 5), 1.7, r, { taper: 0.4, wob: 0 });
  else strokePath(c, curvePts(([[-13.6, -2.6], [-12, -7], [-7.6, -10.6]] as Pt[]).map(about), 6), 2, r, { taper: 0.4, wob: 0 });
  c.fill();

  // Eyes: two drops of ink. They do all the acting.
  const blink = state === 'idle' && Math.sin(time * 0.9 + 1) > 0.985;
  const mood = pose.eyes ?? (state === 'dash' ? 'slit' : state === 'fall' && pose.vy > 420 ? 'wide' : blink ? 'shut' : 'open');
  const look = state === 'idle' ? Math.round(Math.sin(time * 0.43) * 1.3) * 0.7 : 1;
  const ex = (slot ? hx + 3.8 : fx + 1.4) + look;
  const ey = (slot ? hy + 3.6 : fy + 1.7) + (state === 'jump' ? -1.4 : state === 'fall' ? 1 : 0);
  c.fillStyle = K;
  c.strokeStyle = K;
  c.lineWidth = 2.1;
  for (const s of [-1, 1]) {
    const px = ex + s * (slot ? 3.7 : 3.2);
    c.beginPath();
    if (mood === 'shut') {
      c.moveTo(px - 2, ey + 0.6);
      c.lineTo(px + 2, ey + 0.6);
      c.stroke();
    } else if (mood === 'slit') {
      c.moveTo(px - 2.6, ey - 1.4 * s);
      c.lineTo(px + 2.6, ey);
      c.stroke();
    } else if (mood === 'cross') {
      c.moveTo(px - 2.4, ey - 2.4);
      c.lineTo(px + 2.4, ey + 2.4);
      c.moveTo(px + 2.4, ey - 2.4);
      c.lineTo(px - 2.4, ey + 2.4);
      c.stroke();
    } else {
      const k = mood === 'wide' ? 1.3 : 1;
      c.ellipse(px, ey, 1.9 * k, 3.3 * k, 0, 0, 7);
      c.fill();
    }
  }
  robe(false);
  arm(arms[1]);
  c.restore();
}

/** Her number, written on a dab of her gouache: the note the illustrator leaves beside each figure. */
export function drawDab(c: Ctx, mark: PlayerMark, x: number, y: number, size = 1, paper: string | null = null): void {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  const r = new Rng(mark.slot * 7 + 3);
  const rag: Pt[] = [[-12, -7.5], [-4, -9.6], [6, -8.6], [12.4, -9], [13.4, -2], [12, 5], [13, 8.4], [3, 9.2], [-7, 8.2], [-13.4, 9.2], [-12.4, 1]];
  if (paper) {
    c.strokeStyle = paper;
    c.lineWidth = 8;
    c.lineJoin = 'round';
    c.beginPath();
    rag.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
    c.closePath();
    c.stroke();
  }
  fillPts(c, rag, mark.ink);
  c.fillStyle = INK;
  c.beginPath();
  strokePath(c, [...rag, rag[0]], 2.1, r, { taper: 0, wob: 0.5, vary: 0.5 });
  c.fill();
  c.fillStyle = mark.on;
  c.strokeStyle = mark.on;
  c.lineWidth = 1.1;
  c.font = `21px ${PRINT}`;
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.fillText(mark.n, 0, 7);
  c.strokeText(mark.n, 0, 7);
  c.restore();
}

/** Her head alone, face on, in her haircut (counter, lobby, map). About 44 wide at size 1. */
export function drawHead(c: Ctx, mark: PlayerMark, x: number, y: number, size: number, paper: string): void {
  const pose: Pose = { facing: 1, flip: 1, tilt: 0, state: 'idle', run: 0, vx: 0, vy: 0, sx: 1, sy: 1, dash: true, charge: false, time: 0, take: 0, mark };
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  drawNova(c, 2, 12, pose, paper);
  c.restore();
}

/** The plug at the end of her flex: a body and two pins, along the last of the wire. */
function plug(a: Pt, b: Pt): Pt[][] {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const [ux, uy] = [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
  const at = (u: number, v: number): Pt => [b[0] + ux * u - uy * v, b[1] + uy * u + ux * v];
  return [[at(-1, 0), at(1.5, 0), at(4, 0)], [at(0, -2), at(2, -2.2), at(4.4, -2)], [at(0, 2), at(2, 2.2), at(4.4, 2)], [at(4, -2), at(6, -2), at(8.4, -2)], [at(4, 2), at(6, 2), at(8.4, 2)]];
}

/** One leg of the dungarees, from the hip to a wide cuff above the boot. */
function trouser(l: readonly Pt[]): Pt[] {
  const q = curvePts([...l], 6).slice(0, 6);
  const edge = (o: number): Pt[] =>
    q.map((v, i) => {
      const n = q[Math.min(q.length - 1, i + 1)];
      const m = q[Math.max(0, i - 1)];
      const d = Math.hypot(n[0] - m[0], n[1] - m[1]) || 1;
      const w = (4.3 + i * 0.14) * o;
      return [v[0] - ((n[1] - m[1]) / d) * w, v[1] + ((n[0] - m[0]) / d) * w] as Pt;
    });
  return [...edge(1), ...edge(-1).reverse()];
}

function resampled(pts: readonly Pt[]): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 4; k++) out.push([pts[i][0] + ((pts[i + 1][0] - pts[i][0]) * k) / 4, pts[i][1] + ((pts[i + 1][1] - pts[i][1]) * k) / 4]);
  out.push(pts[pts.length - 1]);
  return out;
}

function curvePtsThrough(p: readonly Pt[]): Pt[] {
  const out: Pt[] = [p[0]];
  for (let i = 1; i < p.length - 1; i++) {
    const m: Pt = [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2];
    out.push(...curvePts([out[out.length - 1], p[i], m], 3).slice(1));
  }
  out.push(p[p.length - 1]);
  return out;
}
