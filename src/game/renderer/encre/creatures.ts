// The beasts N-0 has drawn in the margins, and that have learnt to walk. Bodies are a wash and a hatching under a
// contour, or one black mass; the living line gives them breath. Red gouache is what kills, white is where to strike.

import type { EnemyEntity } from '../../simulation';
import { getShooterRailMuzzle } from '../../enemyRendererWave2';
import { bobOf, isOpen } from '../../simulation/enemyAI/zones';
import type { Creatures } from '../creatures';
import type { Spot } from '../powers';
import { arcPts, blot, curvePts, hatch, mix, RED, RED_DEEP, Rng, shape, stroke, strokePath, WHITE, type Ctx, type Pt } from './ink';
import { ENCRE_POWERS, pageNow } from './powers';
import { sprite, take } from './sprites';

const TAU = Math.PI * 2;
type Paint = (q: Ctx, r: Rng) => void;

/** A picture 2*half wide, kept in its three takes. */
function pic(c: Ctx, id: string, x: number, y: number, half: number, time: number, salt: number, paint: Paint): void {
  sprite(c, `cr|${pageNow().paper}|${id}|${take(time, salt)}`, x, y, half, half, half * 2, half * 2, paint);
}
function at(c: Ctx, x: number, y: number, f: () => void, turn = 0, sx = 1, sy = 1): void {
  c.save();
  c.translate(x, y);
  if (turn) c.rotate(turn);
  // Never quite the same scale both ways: the pictures would take it for a zoom of the page and be drawn again.
  if (sx !== 1 || sy !== 1) c.scale(sx, Math.abs(sx - sy) < 0.004 ? sy * 1.008 : sy);
  f();
  c.restore();
}
/** A closed curve through a few points. */
function soft(p: readonly Pt[], n = 6): Pt[] {
  const out: Pt[] = [];
  const m = p.length;
  for (let i = 0; i < m; i++) {
    const [a, b, d, e] = [p[(i + m - 1) % m], p[i], p[(i + 1) % m], p[(i + 2) % m]];
    for (let j = 0; j < n; j++) {
      const t = j / n;
      const f = (k: 0 | 1) => 0.5 * (2 * b[k] + (d[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * t * t + (3 * b[k] - a[k] - 3 * d[k] + e[k]) * t * t * t);
      out.push([f(0), f(1)]);
    }
  }
  return out;
}
const disc = (x: number, y: number, r: number, ry = r): Pt[] => arcPts(x, y, r, ry, 0, TAU, 22);

/** A contour that keeps the corners of what it goes round. */
function edge(q: Ctx, r: Rng, pts: readonly Pt[], w: number, col = pageNow().ink): void {
  stroke(q, [...pts, pts[0], pts[1]], w, col, r, { taper: 0.02, wob: 0.6, vary: 0.35, step: 2.5 });
}
/** Wash, hatching on the side away from the light, contour. */
function skin(q: Ctx, r: Rng, pts: readonly Pt[], dark = 0.55, w = 4): void {
  const p = pageNow();
  const xs = pts.map((v) => v[0]);
  const ys = pts.map((v) => v[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  shape(q, pts, mix(p.paper, WHITE, 0.3), 0, null, r);
  q.save();
  q.beginPath();
  pts.forEach((v, i) => (i ? q.lineTo(v[0], v[1]) : q.moveTo(v[0], v[1])));
  q.clip();
  hatch(q, x0, y0, x1, y1, -0.9, 4.6, 4, p.ink, r, (x, y) => {
    const u = ((x1 - x) / (x1 - x0)) * 0.45 + ((y - y0) / (y1 - y0)) * 0.75;
    return (u - 0.95 + dark) * 1.5;
  }, { step: 4, wob: 0.8, lift: 0 });
  q.restore();
  edge(q, r, pts, w);
}
const mass = (q: Ctx, r: Rng, pts: readonly Pt[]): void => shape(q, pts, pageNow().ink, 2, pageNow().ink, r, 1);
/** Red gouache with the pen round it. */
const gore = (q: Ctx, r: Rng, pts: readonly Pt[], w = 2.6): void => (shape(q, pts, RED, 0, null, r), edge(q, r, pts, w));
const gift = (q: Ctx, r: Rng, pts: readonly Pt[], w = 3.4): void => (shape(q, pts, WHITE, 0, null, r), edge(q, r, pts, w));
const pen = (q: Ctx, r: Rng, pts: readonly Pt[], w: number, col = pageNow().ink): void => stroke(q, pts, w, col, r, { taper: 0.12, wob: 0.6 });

/** An eye that lives: white of the paper, a pupil that looks, a heavy lid when it is angry. */
function eye(c: Ctx, x: number, y: number, r: number, dx: number, dy: number, hot = 0): void {
  const p = pageNow();
  c.fillStyle = p.ink;
  c.beginPath();
  c.arc(x, y, r + 1.8, 0, TAU);
  c.fill();
  c.fillStyle = mix(p.paper, WHITE, 0.6);
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
  c.fillStyle = hot > 0.05 ? RED : p.ink;
  c.beginPath();
  c.arc(x + dx * r * 0.45, y + dy * r * 0.45, r * (0.5 + hot * 0.08), 0, TAU);
  c.fill();
}
/** A leg, a stalk, a rod: strokes made live because they never stand the same way twice. */
function limbs(c: Ctx, time: number, salt: number, list: ReadonlyArray<readonly [readonly Pt[], number]>, col = pageNow().ink): void {
  const r = new Rng(take(time, salt) * 7 + salt);
  c.fillStyle = col;
  c.beginPath();
  for (const [pts, w] of list) strokePath(c, pts, w, r, { taper: 0.06, taperEnd: 0.2, wob: 0.7 });
  c.fill();
}
const xy = (s: Spot): Pt => [s.x, s.y];
/** Spikes round a circle, each one stroke of the brush. */
function thorns(q: Ctx, r: Rng, n: number, r0: number, r1: number, w: number): void {
  for (const [col, more] of [[pageNow().ink, 4], [RED, 0]] as const) {
    q.fillStyle = col;
    q.beginPath();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const l = r1 + (i % 3) * 1.5 + more * 0.6;
      strokePath(q, [[Math.cos(a) * r0, Math.sin(a) * r0], [Math.cos(a) * l, Math.sin(a) * l]], w + more, r, { taper: 0, taperEnd: 0.9, wob: 0, vary: 0.1 });
    }
    q.fill();
  }
}

export const ENCRE_CREATURES: Creatures = {
  // Red strokes laid one after the other towards the place; joined up, it goes.
  path(c, pts, k, locked, time) {
    const r = new Rng(take(time, 1) + 4);
    let total = 0;
    const marks: number[] = [0];
    for (let i = 1; i < pts.length; i++) marks.push((total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y)));
    const where = (d: number): Pt => {
      let i = 1;
      while (i < pts.length - 1 && marks[i] < d) i++;
      const u = Math.min(1, (d - marks[i - 1]) / (marks[i] - marks[i - 1] || 1));
      return [pts[i - 1].x + (pts[i].x - pts[i - 1].x) * u, pts[i - 1].y + (pts[i].y - pts[i - 1].y) * u];
    };
    const step = 34;
    const len = locked ? 30 : 11 + k * 11;
    for (const [col, w] of [[pageNow().paper, 10], [RED, 4 + (locked ? 2 : 0)]] as const) {
      c.fillStyle = col;
      c.beginPath();
      for (let d = locked ? 0 : (time * 60) % step; d < total; d += step) strokePath(c, [where(d), where(Math.min(total, d + len / 2)), where(Math.min(total, d + len))], w, r, { taper: 0.2, wob: 0.8 });
      c.fill();
    }
  },
  // A cross and rays, scratched where it comes down.
  spot(c, x, y, up, k, time) {
    at(c, x, y, () => {
      const r = new Rng(take(time, 2) + 9);
      const n = 2 + Math.round(k * 5);
      for (const [col, more] of [[pageNow().paper, 6], [RED, 0]] as const) {
        c.fillStyle = col;
        c.beginPath();
        strokePath(c, [[-34, -3], [34, -3]], 6 + more, r, { wob: 1 });
        for (let i = 0; i < n; i++) {
          const a = -Math.PI * (0.1 + (0.8 * (i + 0.5)) / n);
          strokePath(c, [[Math.cos(a) * 15, Math.sin(a) * 15 - 4], [Math.cos(a) * (26 + k * 18), Math.sin(a) * (26 + k * 18) - 4]], 4.5 + more, r, { wob: 0.5 });
        }
        c.fill();
      }
    }, 0, 1, up);
  },
  circle(c, x, y, r, k, time) {
    c.save();
    const g = new Rng(take(time, 3) + 2);
    if (k > 1) {
      c.globalAlpha *= 2 - k;
      blot(c, x, y, r * 0.86, k - 1, RED, 77, 17);
    } else {
      // Scribbled from the middle outwards.
      c.beginPath();
      c.arc(x, y, Math.max(1, r * k), 0, TAU);
      c.save();
      c.clip();
      hatch(c, x - r, y - r, x + r, y + r, -0.8, 11, 4, RED, g, () => 0.8, { step: 14, wob: 1.5, lift: 0 });
      c.restore();
      stroke(c, arcPts(x, y, r, r, -0.3, TAU - 0.2, 40), 4.4, RED, g, { taper: 0.08, wob: 1.4, step: 7 });
    }
    c.restore();
  },
  beam(c, pts, time) {
    const r = new Rng(Math.floor(time * 18));
    const line = pts.map(xy);
    for (const [col, w] of [[RED_DEEP, 27], [RED, 20], [WHITE, 4]] as const) stroke(c, line, w, col, r, { taper: 0.01, wob: 2.4, vary: 0.35 });
  },
  sight(c, x, y, ang, half, len, k) {
    c.save();
    c.fillStyle = k > 0 ? RED : WHITE;
    c.globalAlpha *= k > 0 ? 0.35 : 0.3;
    c.beginPath();
    c.moveTo(x, y);
    c.arc(x, y, len, ang - half, ang + half);
    c.fill();
    c.globalAlpha /= k > 0 ? 0.35 : 0.3;
    const r = new Rng(5);
    for (const s of [-1, 1]) stroke(c, [[x + Math.cos(ang + s * half) * 26, y + Math.sin(ang + s * half) * 26], [x + Math.cos(ang + s * half) * len, y + Math.sin(ang + s * half) * len]], 2.6, k > 0 ? RED : pageNow().ink, r, { taperEnd: 0.6 });
    c.restore();
  },
  shot: (c, x, y, vx, vy, r) => ENCRE_POWERS.shot(c, x, y, vx, vy, r),
  body: {
    // A boar in three strokes of the brush.
    sentinel(c, e, t) {
      const k = e.chargeAmt;
      const run = e.state === 'charge';
      const tired = e.state === 'tired';
      at(c, e.x - e.facing * k * 7 + Math.sin(t * 60) * k * 1.5, e.y + 18, () => {
        const w = e.x * 0.14;
        const leg = (x: number, a: number): readonly [Pt[], number] => [[[x, -12], [x + Math.sin(w + a) * 4, -6], [x + Math.sin(w + a) * 8, 0]], 7];
        limbs(c, t, 1, [leg(-17, 0), leg(-10, 2), leg(8, 3.4), leg(14, 5)]);
        pic(c, 'boar', 0, 0, 58, t, 1, (q, r) => {
          mass(q, r, soft([[-27, -14], [-22, -29], [-6, -38], [10, -34], [22, -24], [33, -12], [30, -6], [14, -6], [-14, -5]]));
          for (let i = 0; i < 9; i++) pen(q, r, [[-20 + i * 3.6, -29 - i * 0.8], [-27 + i * 3.4, -40 - (i % 3) * 3]], 3.4);
          pen(q, r, [[-26, -18], [-36, -24], [-35, -32]], 3);
          gore(q, r, curvePts([[20, -9], [36, -4], [39, -24]]).concat(curvePts([[39, -24], [30, -14], [23, -17]])));
        });
        eye(c, 14, -23, 4.4, 0.8, 0.3, tired ? 0 : run ? 1 : k);
        if (tired) for (const i of [0, 1, 2]) limbs(c, t, i, [[[[30 + i * 6, -28 - i * 7], [35 + i * 6, -33 - i * 7]], 2.6]]);
      }, run ? 0.08 * e.facing : -0.13 * k * e.facing, e.facing);
    },
    // A mosquito.
    drone(c, e, t) {
      const hot = e.state === 'telegraph' ? e.chargeAmt : 0;
      at(c, e.x, e.y - e.recoil * 5, () => {
        const f = Math.sin(t * 24);
        for (const s of [-1, 1])
          at(c, s * 3, -8, () => pic(c, 'wing', 0, 0, 46, t, 1, (q, r) => {
            shape(q, soft([[0, 0], [16, -15], [36, -14], [35, -4], [16, 3]]), mix(pageNow().paper, WHITE, 0.55), 2.8, pageNow().ink, r);
            for (const y of [-11, -7, -3]) pen(q, r, [[4, -1], [29, y]], 1.4);
          }), s * f * 0.3, s);
        limbs(c, t, 2, [-1, 1].flatMap((s) => [0, 1].map((i): readonly [Pt[], number] => [[[s * 4, 2], [s * (17 + i * 5), 2 - i * 4], [s * (20 + i * 6), 17 + i * 3]], 2.4])));
        pic(c, 'mosq', 0, 0, 44, t, 2, (q, r) => {
          skin(q, r, soft([[-7, -4], [0, -9], [7, -4], [6, 9], [0, 15], [-6, 9]]), 0.6, 3.4);
          mass(q, r, disc(0, -12, 9));
          gore(q, r, [[-3.4, 12], [3.4, 12], [0, 30]], 2);
        });
        for (const s of [-1, 1]) eye(c, s * 5.5, -13, 4, s * 0.2, 0.8, hot);
      }, Math.sin(t * 1.7) * 0.1);
    },
    // An eye on a bracket. The barrel is red because the shot is.
    turret(c, e) {
      const p = pageNow();
      const load = e.state === 'telegraph' ? e.chargeAmt : 0;
      at(c, e.x, e.y, () => {
        c.translate(-e.recoil * 8, 0);
        sprite(c, `cr|tbar|${p.paper}`, 0, 0, 4, 14, 56, 28, (q, r) => {
          shape(q, [[0, -8], [34, -6], [34, 6], [0, 8]], p.ink, 0, null, r);
          shape(q, [[33, -10], [48, 0], [33, 10]], RED, 0, null, r);
        });
      }, e.aimAngle);
      at(c, e.x, e.y, () => sprite(c, `cr|tbody|${p.paper}`, 0, 0, 32, 28, 64, 52, (q, r) => {
        shape(q, [[-28, -24], [28, -24], [20, -11], [-20, -11]], p.ink, 0, null, r);
        shape(q, disc(0, 0, 19), p.ink, 0, null, r);
      }), [0, -Math.PI / 2, Math.PI, Math.PI / 2][e.rotation & 3]);
      eye(c, e.x, e.y, 10, Math.cos(e.aimAngle), Math.sin(e.aimAngle), load);
    },
    // A toad, all legs and teeth.
    jumper(c, e, t) {
      const air = e.state === 'air';
      const k = e.chargeAmt;
      at(c, e.x, e.y + 22, () => {
        limbs(c, t, 3, [-1, 1].flatMap((s): Array<readonly [Pt[], number]> => air
          ? [[[[s * 12, -14], [s * 20, 0], [s * 12, 13], [s * 20, 20]], 6]]
          : [[[[s * 12, -12], [s * 27, -21 + k * 5], [s * 20, -2], [s * 32, -1]], 6]]));
        pic(c, 'toad', 0, -18, 44, t, 3, (q, r) => {
          skin(q, r, soft([[-22, 4], [-17, -11], [0, -17], [17, -11], [22, 4], [12, 14], [-12, 14]]), 0.55);
          mass(q, r, soft([[-18, 0], [0, 4], [18, 0], [10, 11], [-10, 11]]));
          for (let i = 0; i < 5; i++) gore(q, r, [[-15 + i * 6.4, 0.5], [-9 + i * 6.4, 1.5], [-12 + i * 6.4, 9]], 1.2);
          for (const [x, y] of [[-6, -10], [1, -7], [8, -9]]) mass(q, r, disc(x, y, 1.8));
        });
        for (const s of [-1, 1]) eye(c, s * 11, -34, 6, e.facing * 0.7, air && e.vy < 0 ? -0.8 : 0.4, k);
      }, Math.sin(t * 40) * k * 0.04, e.scaleX, e.scaleY);
    },
    // A beetle: all armour in front, a soft white behind.
    shield(c, e, t) {
      at(c, e.x, e.y + 27, () => {
        const w = e.x * 0.17;
        limbs(c, t, 4, [-14, -3, 9].map((x, i): readonly [Pt[], number] => [[[x, -13], [x + Math.sin(w + i * 2) * 5 - 2, -7], [x + Math.sin(w + i * 2) * 9, 0]], 5]));
        pic(c, 'grub', 0, -26, 48, t, 4, (q, r) => {
          gift(q, r, soft([[-2, -16], [-18, -15], [-25, -1], [-19, 12], [0, 14]]));
          for (const x of [-18, -12, -6]) pen(q, r, arcPts(x + 9, -1, 11, 14, 2.3, 4), 2);
          mass(q, r, soft([[-6, -18], [8, -24], [18, -12], [18, 8], [8, 15], [-5, 14]]));
        });
        at(c, e.blockFlash > 0 ? -5 : 0, -26, () => pic(c, 'horn', 0, 0, 48, t, 5, (q, r) => {
          gore(q, r, soft([[14, -31], [27, -18], [32, 0], [27, 15], [16, 25], [19, 6], [18, -12]]), 3.4);
          pen(q, r, curvePts([[20, -20], [27, -2], [21, 16]]), 2.2, RED_DEEP);
        }));
        eye(c, 7, -35, 4.6, 0.8, 0.1, e.chargeAmt);
      }, 0, e.facing * Math.max(0.12, 1 - e.chargeAmt * 0.9), 1);
    },
    // A blot that dries here and spreads there.
    blinker(c, e, t) {
      const k = e.state === 'telegraph' ? e.chargeAmt : 0;
      const come = e.vulnTimer > 0 ? Math.min(1, (0.7 - e.vulnTimer) / 0.2) : 1;
      const s = Math.max(0.05, (1 - k * k * 0.85) * come);
      at(c, e.x, e.y, () => {
        pic(c, 'blot', 0, 0, 64, t, 5, (q, r) => {
          thorns(q, r, 9, 14, 27, 7);
          blot(q, 0, 0, 20, 0.55, pageNow().ink, 40 + r.int(0, 2), 11);
        });
        for (const x of [-7, 7]) eye(c, x, -3, 5.4, Math.sin(t * 1.2) * 0.6, 0.2, k);
        limbs(c, t, 5, [[[[-7, 9], [-2, 12], [3, 9], [8, 11]], 2.6]], mix(pageNow().paper, WHITE, 0.6));
      }, k * 0.6, s, s);
    },
    // An inkwell and its three pens.
    shooter(c, e, t) {
      const cool = e.shooterCoolingTimer > 0;
      const hot = e.state === 'burst' ? 1 : e.chargeAmt;
      for (const i of [0, 1, 2] as const) {
        const m = getShooterRailMuzzle(e.x, e.floorY, e.shooterHoverY, e.facing, e.shooterAimPitch, e.shooterBodyPitch, e.shooterRailSpread, e.shooterRailRecoil, i);
        at(c, m.x, m.y, () => pic(c, cool ? 'penc' : 'pen', 0, 0, 44, t, i, (q, r) => {
          pen(q, r, [[-38, 0], [-8, 0]], 5.4);
          (cool ? gift : gore)(q, r, [[-13, -4.6], [-4, -4], [3, 0], [-4, 4], [-13, 4.6]], 2);
        }), m.ang);
      }
      at(c, e.x, e.floorY, () => {
        const w = e.x * 0.15;
        limbs(c, t, 6, [-16, -6, 6, 14].map((x, i): readonly [Pt[], number] => [[[x * 0.9, -9], [x + Math.sin(w + i * 2) * 5, 0]], 5]));
        pic(c, 'well', 0, -24, 44, t, 6, (q, r) => {
          skin(q, r, soft([[-24, 6], [-20, -7], [-9, -12], [9, -12], [20, -7], [24, 6], [19, 17], [-19, 17]]), 0.62);
          mass(q, r, [[-11, -20], [11, -20], [10, -11], [-10, -11]]);
        });
        eye(c, 3, -20, 8, 0.8, Math.sin(e.shooterAimPitch), hot);
      }, 0, e.facing);
    },
    // An urchin that swells.
    parasite(c, e, t) {
      const k = e.state === 'burst' ? 1 : e.chargeAmt;
      at(c, e.x, e.y, () => {
        const s = 1 + k * 0.2 + Math.sin(t * 4) * 0.03;
        c.scale(s, s * 1.008);
        pic(c, 'urchin', 0, 0, 48, t, 7, (q, r) => {
          thorns(q, r, 15, 12, 28, 5.4);
          mass(q, r, disc(0, 0, 16));
        });
        eye(c, 0, 0, 7 + k * 4, 0, 0, k);
      }, Math.sin(t * 1.3) * 0.2);
    },
    // An owl on nothing. It has seen you.
    alarm(c, e, t) {
      const on = e.state === 'alarm';
      at(c, e.x, e.y, () => {
        const f = on ? Math.sin(t * 30) * 0.6 : Math.sin(t * 3) * 0.12;
        for (const s of [-1, 1])
          at(c, s * 14, 0, () => pic(c, 'feather', 0, 0, 36, t, 8, (q, r) => {
            mass(q, r, soft([[0, -9], [14, -8], [19, 6], [13, 20], [8, 8], [3, 14]]));
          }), s * -f, s);
        pic(c, 'owl', 0, 0, 44, t, 8, (q, r) => {
          skin(q, r, soft([[-18, -12], [-16, -27], [-8, -20], [8, -20], [16, -27], [18, -12], [17, 10], [0, 23], [-17, 10]]), 0.5);
          for (let i = 0; i < 3; i++) for (let j = 0; j < 3 - (i % 2); j++) pen(q, r, arcPts(-8 + j * 8 + (i % 2) * 4, 7 + i * 4, 3.6, 3.6, 0.2, 2.9), 1.8);
        });
        eye(c, 0, -5, 11.5, Math.cos(e.aimAngle), Math.sin(e.aimAngle), on ? 1 : e.chargeAmt);
        if (on) {
          const r = new Rng(Math.floor(t * 14));
          for (let i = 0; i < 9; i++) {
            const a = -Math.PI * (i / 8);
            stroke(c, [[Math.cos(a) * 34, Math.sin(a) * 34 - 4], [Math.cos(a) * 47, Math.sin(a) * 47 - 4]], 5, RED, r);
          }
        }
        at(c, 0, 10, () => pic(c, on ? 'beak1' : 'beak0', 0, 0, 16, t, 9, (q, r) => gore(q, r, on ? [[-7, -3], [7, -3], [0, 12]] : [[-4, -2], [4, -2], [0, 7]], 2)));
      });
    },
    // The magnet is a mouth.
    magnet(c, e, t) {
      const k = e.state === 'attract' ? 0.35 + e.chargeAmt * 0.65 : 0;
      at(c, e.x + Math.sin(t * 50) * k * 2, e.y, () => {
        pic(c, 'magnet', 0, 0, 46, t, 9, (q, r) => {
          const u: Pt[] = [[-25, 12], ...arcPts(0, -2, 25, 25, Math.PI, TAU, 14), [25, 12], [11, 12], ...arcPts(0, -2, 11, 11, 0, -Math.PI, 8), [-11, 12]];
          skin(q, r, u, 0.62);
          for (const s of [-1, 1]) gore(q, r, [[s * 25, 11], [s * 11, 11], [s * 11.5, 19], [s * 18, 25], [s * 25, 19]], 3);
        });
        for (const s of [-1, 1]) eye(c, s * 11, -15, 5, -s * 0.5, 0.8, k);
        if (k > 0) {
          const r = new Rng(Math.floor(t * 16));
          stroke(c, Array.from({ length: 7 }, (_, i): Pt => [-11 + i * 3.7, 17 + (i % 2 ? -1 : 1) * r.range(2, 7)]), 3, RED, r, { wob: 0, step: 3 });
        }
      }, Math.sin(t * 1.7) * 0.08);
    },
    // A pike.
    manta(c, e, t) {
      const jump = e.state === 'breach';
      const cool = e.state === 'cooling';
      at(c, e.x, e.y, () => {
        if (cool) c.scale(1, -1.01);
        const w = Math.sin(t * (jump ? 22 : 8));
        at(c, -20, 0, () => pic(c, 'tail', 0, 0, 34, t, 10, (q, r) => mass(q, r, [[3, -4], [-20, -15], [-13, 0], [-20, 15], [3, 4]])), w * 0.35);
        pic(c, 'pike', 0, 0, 48, t, 10, (q, r) => {
          gore(q, r, soft([[-9, -9], [1, -28], [9, -20], [13, -9]]), 3);
          for (const x of [-2, 3, 8]) pen(q, r, [[x, -10], [x + 1, -20]], 1.6, RED_DEEP);
          skin(q, r, soft([[35, -1], [18, -13], [-4, -15], [-23, -5], [-23, 5], [-4, 13], [17, 11], [30, 5]]), 0.6);
          for (let i = 0; i < 6; i++) pen(q, r, arcPts(-15 + (i % 3) * 8, i > 2 ? 4 : -4, 4, 4, -1.3, 1.3), 1.7);
          for (let i = 0; i < 3; i++) gore(q, r, [[17 + i * 5, 3], [22 + i * 5, 2.4], [20 + i * 5, 9]], 1.2);
          pen(q, r, [[35, 0], [15, 4]], 2.4);
        });
        eye(c, 18, -5, 4.8, 0.6, -0.4, cool ? 0 : jump ? 1 : e.chargeAmt);
      }, (jump ? Math.atan2(e.vy, Math.abs(e.vx) + 60) : 0) * e.facing, e.facing);
    },
    // A crab that is mostly a saw.
    cutter(c, e, t) {
      const open = e.state === 'overheat';
      at(c, e.x, e.y, () => {
        at(c, 0, 0, () => pic(c, 'saw', 0, 0, 44, 0, 0, (q, r) => {
          const pts: Pt[] = [];
          for (let i = 0; i < 11; i++) {
            const a = (i / 11) * TAU;
            pts.push([Math.cos(a) * 18, Math.sin(a) * 18], [Math.cos(a + 0.12) * 28, Math.sin(a + 0.12) * 28]);
          }
          gore(q, r, pts, 3);
          for (let i = 0; i < 3; i++) pen(q, r, arcPts(0, 0, 13 + i * 1.6, 13 + i * 1.6, i * 2, i * 2 + 1.7), 2, RED_DEEP);
        }), e.bladeAngle);
        limbs(c, t, 11, [-1, 1].flatMap((s) => [0, 1].map((i): readonly [Pt[], number] => [[[s * 14, 16], [s * (25 + i * 5), 8 + i * 5], [s * (24 + i * 9), 25]], 4])));
        at(c, 0, open ? 3 : 0, () => {
          pic(c, open ? 'crabo' : 'crab', 0, 12, 34, t, 11, (q, r) => (open ? gift : mass)(q, r, soft([[-20, 10], [-17, -5], [0, -11], [17, -5], [20, 10], [0, 13]])));
          for (const s of [-1, 1]) eye(c, s * 8, 12, 4.4, e.facing * 0.7, 0, open ? 0 : e.state === 'slash' ? 1 : e.chargeAmt);
        });
      }, 0, 1, e.surface);
    },
    // The sun of an old map, which burns.
    lens(c, e, t) {
      const k = e.state === 'fire' ? 1 : e.chargeAmt;
      const open = e.state === 'overheat';
      for (const m of e.mirrors)
        at(c, m.x, m.y, () => pic(c, 'mirror', 0, 0, 24, t, 12, (q, r) => {
          gift(q, r, [[-15, -4], [15, -4], [15, 4], [-15, 4]]);
          for (const x of [-9, -5, 4]) pen(q, r, [[x, 2], [x + 4, -2]], 1.5);
        }), m.locked ? 0 : m.rot);
      at(c, e.x, e.y, () => {
        at(c, 0, 0, () => pic(c, 'sunrays', 0, 0, 52, t, 12, (q, r) => thorns(q, r, 12, 18, 33, 8)), t * 0.25);
        pic(c, 'sun', 0, 0, 34, t, 12, (q, r) => skin(q, r, disc(0, 0, 21), 0.5));
        const a = e.state === 'active' ? t * 0.9 : e.strikeAngle;
        if (open) pic(c, 'sunopen', 0, 0, 24, t, 13, (q, r) => gift(q, r, disc(0, 0, 13)));
        else eye(c, 0, 0, 13, Math.cos(a), Math.sin(a), k);
      });
    },
    // A centipede.
    coil(c, e, t) {
      const s = e.coilSegs;
      if (!s[0]) return;
      const legs: Array<readonly [Pt[], number]> = [];
      for (let i = 1; i < s.length; i++) {
        const [ca, sa] = [Math.cos(s[i].ang), Math.sin(s[i].ang)];
        const w = Math.sin(t * 14 - i * 1.3) * 6;
        for (const v of [-1, 1]) legs.push([[[s[i].x, s[i].y], [s[i].x - sa * v * 15 + ca * 2, s[i].y + ca * v * 15 + sa * 2], [s[i].x - sa * v * 22 + ca * (w - 4), s[i].y + ca * v * 22 + sa * (w - 4)]], 3.2]);
      }
      legs.push([s.map(xy), 13]);
      limbs(c, t, 13, legs);
      for (let i = s.length - 1; i > 0; i--)
        at(c, s[i].x, s[i].y, () => pic(c, 'ring' + i, 0, 0, 22, t, i, (q, r) => skin(q, r, disc(0, 0, 13 - i, 12.5 - i), 0.55, 3)), s[i].ang);
      at(c, s[0].x, s[0].y, () => {
        pic(c, 'jaw', 0, 0, 46, t, 14, (q, r) => {
          for (const v of [-1, 1]) gore(q, r, curvePts([[9, v * 11], [28, v * 17], [35, v * 1]]).concat(curvePts([[35, v * 1], [22, v * 6], [11, v * 2]])), 2.4);
          mass(q, r, disc(0, 0, 15, 14));
        });
        for (const v of [-1, 1]) eye(c, 4, v * 6.5, 4, 0.8, 0, e.state === 'strike' ? 1 : e.chargeAmt);
      }, e.state === 'active' ? s[0].ang : e.strikeAngle);
    },
    // Two spiders pulling the same thread.
    tether(c, e, t) {
      const [a, b] = e.tetherNodes;
      if (!a || !b) return;
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const nx = -(b.y - a.y) / len;
      const ny = (b.x - a.x) / len;
      const sag = 2 + (1 - e.tetherTension) * 8;
      const r = new Rng(Math.floor(t * 12));
      for (const f of [1, -1]) {
        const pts = Array.from({ length: 13 }, (_, i): Pt => {
          const u = i / 12;
          const o = Math.sin(u * Math.PI * 4 + t * 9 * f) * sag * f * Math.sin(u * Math.PI);
          return [a.x + (b.x - a.x) * u + nx * o, a.y + (b.y - a.y) * u + ny * o];
        });
        stroke(c, pts, f > 0 ? 7 : 3.4, f > 0 ? RED : RED_DEEP, r, { taper: 0.02, wob: 0.8 });
      }
      for (const [i, p] of [a, b].entries()) {
        limbs(c, t, 15 + i, Array.from({ length: 6 }, (_, j): readonly [Pt[], number] => {
          const q = (j / 6) * TAU + Math.sin(t * 5 + j) * 0.12 + 0.5;
          return [[[p.x, p.y], [p.x + Math.cos(q) * 18, p.y + Math.sin(q) * 18 - 5], [p.x + Math.cos(q) * 25, p.y + Math.sin(q) * 25 + 3]], 3];
        }));
        pic(c, 'knot', p.x, p.y, 26, t, 15 + i, (q, g) => mass(q, g, disc(0, 0, 14)));
        eye(c, p.x, p.y, 7.5, (i ? -1 : 1) * ((b.x - a.x) / len), (i ? -1 : 1) * ((b.y - a.y) / len), e.chargeAmt);
      }
    },
    // A heart in its thorns.
    lattice(c, e, t) {
      const open = isOpen(e);
      const s = 1 + Math.max(0, Math.sin(t * 7)) * 0.08;
      if (!open && e.latticeShards.length === 4) {
        const r = new Rng(take(t, 16));
        const q = [...e.latticeShards, e.latticeShards[0]].map(xy);
        for (let i = 0; i < 4; i++) stroke(c, [q[i], q[i + 1]], 3.4, RED, r, { wob: 1 });
      }
      at(c, e.x, e.y, () => {
        pic(c, open ? 'hearto' : 'heart', 0, 0, 34, t, 16, (q, r) => {
          const pts = soft([[0, 18], [-15, 4], [-17, -9], [-8, -16], [0, -9], [8, -16], [17, -9], [15, 4]]);
          if (open) gift(q, r, pts);
          else skin(q, r, pts, 0.65);
          pen(q, r, [[-4, -13], [-6, -22]], 5);
          pen(q, r, [[4, -13], [9, -21]], 4);
        });
        eye(c, 0, -1, 5.4, 0, 0, e.chargeAmt);
      }, 0, s, s);
      for (const q of e.latticeShards) if (q.alive) at(c, q.x, q.y, () => pic(c, 'thorn', 0, 0, 30, t, 17, (g, r) => gore(g, r, curvePts([[-14, -7], [6, -9], [22, 1]]).concat(curvePts([[22, 1], [4, 6], [-14, 7]])))), q.ang + (open ? 0 : Math.PI / 2));
    },
    // A whirlpool of ink.
    horizon(c, e, t) {
      const p = pageNow();
      const r = new Rng(take(t, 18) + 30);
      for (let i = 0; i < 7; i++) {
        const a0 = (i / 7) * TAU + t * 0.7;
        const pts = Array.from({ length: 12 }, (_, j): Pt => {
          const u = j / 11;
          const d = e.horizonFieldR * (1 - u) + 36 * u;
          return [e.x + Math.cos(a0 + u * 1.9) * d, e.y + Math.sin(a0 + u * 1.9) * d];
        });
        stroke(c, pts, 4, p.ink, r, { taper: 0.6, taperEnd: 0.05, wob: 0.8 });
      }
      stroke(c, arcPts(e.x, e.y, e.horizonFieldR, e.horizonFieldR, t * 0.2, t * 0.2 + TAU - 0.1, 60), 3, p.ink, r, { taper: 0.04, wob: 2, step: 8 });
      const g = e.horizonGateAngle;
      const h = e.horizonGateHalfSpan;
      const ring = arcPts(e.x, e.y, 34, 34, g + h, g - h + TAU, 40);
      stroke(c, ring, 13, p.ink, new Rng(4), { taper: 0, wob: 1, step: 5 });
      stroke(c, ring, 8, RED, new Rng(4), { taper: 0, wob: 1, step: 5 });
      pic(c, 'hole', e.x, e.y, 40, t, 18, (q, k) => {
        blot(q, 0, 0, 24, 0.5, p.ink, 12, 15);
        mass(q, k, disc(0, 0, 20));
      });
      eye(c, e.x, e.y, 9, Math.cos(g), Math.sin(g));
      for (const s of [-1, 1]) at(c, e.x + Math.cos(g + s * h) * 34, e.y + Math.sin(g + s * h) * 34, () => pic(c, 'post', 0, 0, 18, t, 19, (q, k) => gift(q, k, disc(0, 0, 6.5), 3)));
    },
    // An axe at the end of a string.
    pendulum(c, e, t) {
      const b = bobOf(e);
      for (const v of e.pendSweepVeil) {
        c.save();
        c.globalAlpha *= 0.4 * (v.life / v.maxLife);
        stroke(c, [[v.ox, v.oy], [v.ix, v.iy]], 6, RED, new Rng(3));
        c.restore();
      }
      limbs(c, t, 20, [[[[e.x, e.pendPivotY], [b.x, b.y]], 6]]);
      at(c, b.x, b.y, () => {
        pic(c, 'axe', 0, 0, 44, t, 20, (q, r) => {
          gore(q, r, [...curvePts([[-31, -9], [0, 48], [31, -9]], 14), ...curvePts([[31, -9], [16, 1], [8, -8]], 6), ...curvePts([[-8, -8], [-16, 1], [-31, -9]], 6)], 3.4);
          for (const x of [-12, 0, 12]) pen(q, r, [[x * 0.6, 3], [x, 12]], 1.8, RED_DEEP);
          mass(q, r, disc(0, -8, 11));
        });
        eye(c, 0, -8, 6.4, Math.sign(e.pendOmega) * 0.8, 0.3);
      }, -e.pendTheta);
      pic(c, 'hook', e.x, e.pendPivotY, 34, t, 21, (q, r) => {
        mass(q, r, [[-19, -8], [19, -8], [13, 1], [-13, 1]]);
        gift(q, r, disc(0, 9, 11.5));
        mass(q, r, disc(0, 9, 4));
      });
    },
    // A mantis and its sickle.
    glaive(c, e, t) {
      const k = e.state === 'windup' ? e.chargeAmt : 0;
      const armed = e.glaiveBoomerangs.length === 0;
      const sickle = (cc: Ctx, ours: boolean) => pic(cc, ours ? 'sickw' : 'sick', 0, 0, 34, 0, 0, (q, r) => (ours ? gift : gore)(q, r, curvePts([[-16, 19], [-26, -26], [20, -13]], 12).concat(curvePts([[20, -13], [-12, -13], [-7, 19]], 12)), 3));
      at(c, e.x, e.y + e.surface * 20, () => {
        limbs(c, t, 22, [[[[-3, -17], [-17, -20], [-13, 0]], 4], [[[1, -17], [-5, -11], [-2, 0]], 4], [[[4, -18], [15, -18], [13, 0]], 4]]);
        pic(c, 'mantis', 0, -26, 40, t, 22, (q, r) => {
          skin(q, r, soft([[-24, 10], [-19, 1], [-3, -3], [7, -12], [11, -3], [4, 8], [-9, 14]]), 0.6, 3.6);
          mass(q, r, soft([[-3, -11], [3, -23], [16, -23], [20, -17], [10, -9]]));
          pen(q, r, curvePts([[8, -22], [6, -33], [-3, -35]]), 2.4);
          pen(q, r, curvePts([[12, -22], [14, -34], [8, -38]]), 2.4);
        });
        eye(c, 9, -43, 4.8, 0.8, e.glaiveLookY, k);
        const lift = armed ? 0.35 - k * 2.6 : 0.5;
        const hand: Pt = [4 + Math.cos(lift) * 23, -31 + Math.sin(lift) * 23];
        limbs(c, t, 23, [[[[4, -30], [4 + Math.cos(lift + 0.7) * 15, -31 + Math.sin(lift + 0.7) * 15], hand], 5]]);
        if (armed) at(c, hand[0], hand[1], () => sickle(c, false), lift + k + Math.sin(t * 40) * k * 0.08);
      }, e.glaiveLean * e.facing * e.surface, e.facing, e.surface);
      for (const b of e.glaiveBoomerangs) at(c, b.x, b.y, () => sickle(c, b.isCyan), b.spin);
    },
    // A fin in the ground.
    dredge(c, e, t) {
      const s = e.surface;
      if (e.state !== 'breach') {
        const wait = e.state === 'telegraph';
        at(c, e.x + (wait ? Math.sin(t * 50) * 2 : 0), e.floorY, () => {
          pic(c, 'fin', 0, 0, 38, t, 24, (q, r) => {
            gore(q, r, curvePts([[-19, 1], [-6, -10], [-3, -30]]).concat(curvePts([[-3, -30], [16, -22], [16, 1]])), 3.4);
            for (const x of [-3, 3, 8]) pen(q, r, [[x, -5], [x - 1, -17]], 1.8, RED_DEEP);
          });
          const r = new Rng(take(t, 24));
          for (let i = 0; i < 5; i++) stroke(c, [[-22 - i * 9, -2], [-28 - i * 9, -9 + i]], 3, pageNow().ink, r);
        }, 0, wait ? 1 : e.facing, s * (wait ? 1 - e.chargeAmt * 0.6 : 1));
        return;
      }
      at(c, e.x, e.y, () => {
        at(c, -20, 0, () => pic(c, 'tail', 0, 0, 34, t, 10, (q, r) => mass(q, r, [[3, -4], [-20, -15], [-13, 0], [-20, 15], [3, 4]])), Math.sin(t * 20) * 0.35);
        pic(c, 'shark', 0, 0, 48, t, 25, (q, r) => {
          gore(q, r, soft([[-8, -12], [-12, -31], [-2, -26], [9, -13]]), 3);
          skin(q, r, soft([[32, -6], [16, -17], [-8, -17], [-25, -5], [-25, 5], [-8, 16], [14, 16], [23, 11], [10, 2]]), 0.62);
          mass(q, r, soft([[31, -3], [16, -1], [9, 3], [16, 9], [23, 10]]));
          for (const [x, y, v] of [[14, -1, 1], [20, -2, 1], [26, -3, 1], [14, 8, -1], [20, 10, -1]]) gore(q, r, [[x - 3, y], [x + 3, y], [x, y + v * 6]], 1);
          for (const x of [-10, -5, 0]) pen(q, r, arcPts(x - 5, 1, 7, 9, -0.7, 0.7), 2.2);
        });
        eye(c, 12, -9, 4.8, 0.7, 0, 1);
      }, e.vy * s < 0 ? (-s * Math.PI) / 2 : (s * Math.PI) / 2, 1, e.facing);
    },
    // The one who spilt the ink.
    boss(c, e, t) {
      const open = isOpen(e);
      const gap = Math.max(0, e.shellOpen);
      const hot = Math.max(e.overdrive ? 1 : 0, e.chargeAmt);
      const r = new Rng(take(t, 26) + 60);
      for (const p of e.bossPylonTargets)
        at(c, p.x, p.y, () => {
          pic(c, 'pylon', 0, 0, 36, t, 26, (q, g) => {
            mass(q, g, disc(-2, 0, 15));
            gore(q, g, [[9, -10], [28, 0], [9, 10]], 3);
          });
          eye(c, -2, 0, 7, 0.9, 0, p.locked ? 1 : 0);
        }, p.aimAngle);
      if (e.bossPylonTargets.length === 0)
        for (const s of [-1, 1]) {
          const x = e.x + s * (68 + e.pylonSpread * 10);
          const y = e.y - 22 + Math.sin(t * 2 + s) * 4;
          stroke(c, curvePts([[e.x + s * 30, e.y - 4], [e.x + s * 54, e.y + 6], [x, y]]), 10, pageNow().ink, r, { wob: 1.2 });
          at(c, x, y, () => pic(c, 'claw', 0, 0, 38, t, 27, (q, g) => {
            mass(q, g, disc(0, 0, 12));
            for (const u of [-9, 0, 9]) gore(q, g, [[u - 4, 7], [u + 4, 7], [u * 1.5, 29 - Math.abs(u) * 0.4]], 2.4);
          }), 0, s);
        }
      at(c, e.x, e.y, () => {
        // Hair of ink that drips.
        for (let i = 0; i < 9; i++) {
          const x = -40 + i * 10;
          stroke(c, [[x, 20], [x + Math.sin(t * 3 + i) * 5, 42], [x + Math.sin(t * 3 + i + 1) * 8, 55 + (i % 3) * 7]], 9, pageNow().ink, r, { taper: 0, taperEnd: 0.9 });
        }
        const beat = 1 + Math.max(0, Math.sin(t * 8)) * 0.08;
        if (gap > 2) at(c, 0, 0, () => pic(c, open ? 'bhearto' : 'bheart', 0, 0, 42, t, 28, (q, g) => (open ? gift : skin)(q, g, soft([[0, 27], [-23, 5], [-24, -14], [-11, -22], [0, -12], [11, -22], [24, -14], [23, 5]]))), 0, beat, beat);
        for (const s of [-1, 1])
          at(c, s * gap * 1.5, 0, () => pic(c, 'half', 0, 0, 62, t, 29, (q, g) => {
            skin(q, g, soft([[0, -45], [24, -42], [43, -20], [46, 6], [33, 32], [12, 42], [0, 38], [2, 0]], 5), 0.78, 5);
            for (const [y, l] of [[6, 26], [14, 22], [22, 15]]) pen(q, g, curvePts([[l + 14, y - 5], [l, y], [4, y + 2]]), 2.4);
          }), s * gap * 0.012, s);
        for (const s of [-1, 1]) eye(c, s * (20 + gap * 1.5), -13, 12, Math.sin(t) * 0.6, 0.5, hot);
        eye(c, 33 + gap * 1.5, 8, 5, Math.sin(t) * 0.6, 0.5, hot);
        eye(c, -34 - gap * 1.5, 10, 4, Math.sin(t) * 0.6, 0.5, hot);
        at(c, 0, -gap * 0.5, () => pic(c, 'crown', 0, -46, 58, t, 30, (q, g) => gore(q, g, [[-38, 14], [-46, -17], [-24, -2], [-14, -27], [0, -6], [14, -27], [24, -2], [46, -17], [38, 14], [0, 4]], 4)));
        if (gap < 6) for (const [col, w] of [[pageNow().ink, 9], [RED, 4.4]] as const) stroke(c, Array.from({ length: 9 }, (_, i): Pt => [-22 + i * 5.5, 23 + (i % 2) * 9]), w, col, new Rng(5), { taper: 0.05, wob: 0, step: 2 });
      }, Math.sin(t * 1.4) * 0.03);
      // Its lives, counted as prisoners count days.
      for (let i = 0; i < e.maxHp; i++) {
        const x = e.x + (i - (e.maxHp - 1) / 2) * 12;
        stroke(c, [[x + 2, e.y - 112], [x - 2, e.y - 94]], i < e.hp ? 6 : 2, i < e.hp ? RED : pageNow().far, new Rng(i + 3));
      }
    },
  },
};
