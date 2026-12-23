// The villains of the play: shadow puppets, cut out of black card, their eyes pierced so that the lamp shows through.
// Brass pins hold their joints, threads hold those that fly. What kills is lacquered red, like the spikes; where a
// dash gets through, there is brass.

import type { EnemyEntity } from '../../simulation';
import { getShooterRailMuzzle } from '../../enemyRendererWave2';
import { bobOf, isOpen } from '../../simulation/enemyAI/zones';
import type { Creatures, Ctx } from '../creatures';
import type { Spot } from '../powers';
import { BRASS, BRASS_LIGHT, BULB, INK, RED, RED_DARK, RED_LIGHT, YELLOW_LIGHT, rgba } from './gels';
import { thread } from './props';

const TAU = Math.PI * 2;
const CARD = '#2c2230';
const FOLD = '#4b3a4d';
const EDGE = '#f0dfb8';

const cutOut = new Map<string, Path2D>();
/** A shape of the workshop, cut once. */
const P = (d: string): Path2D => {
  let p = cutOut.get(d);
  if (!p) cutOut.set(d, (p = new Path2D(d)));
  return p;
};
const ring = (x: number, y: number, r: number): Path2D => P(`M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`);

/** Black card, its cut edge catching the light. */
function card(c: Ctx, p: Path2D, fill = CARD, edge = EDGE): void {
  c.lineJoin = 'round';
  c.strokeStyle = INK;
  c.lineWidth = 6.5;
  c.stroke(p);
  c.strokeStyle = edge;
  c.lineWidth = 3;
  c.stroke(p);
  c.fillStyle = fill;
  c.fill(p);
}
/** Red lacquer: it kills. */
function lacquer(c: Ctx, p: Path2D): void {
  c.lineJoin = 'round';
  c.strokeStyle = INK;
  c.lineWidth = 5;
  c.stroke(p);
  c.fillStyle = RED;
  c.fill(p);
  c.save();
  c.clip(p);
  c.translate(1.6, 2);
  c.strokeStyle = RED_LIGHT;
  c.lineWidth = 3;
  c.stroke(p);
  c.restore();
}
/** Brass: here. */
function brass(c: Ctx, p: Path2D): void {
  c.lineJoin = 'round';
  c.strokeStyle = INK;
  c.lineWidth = 5;
  c.stroke(p);
  c.fillStyle = BRASS;
  c.fill(p);
  c.save();
  c.clip(p);
  c.translate(1.4, 1.8);
  c.strokeStyle = BRASS_LIGHT;
  c.lineWidth = 2.6;
  c.stroke(p);
  c.restore();
}
/** A hole with the lamp behind. */
function hole(c: Ctx, p: Path2D, col = YELLOW_LIGHT): void {
  c.fillStyle = col;
  c.fill(p);
}
function pin(c: Ctx, x: number, y: number, r = 3): void {
  c.fillStyle = INK;
  c.beginPath();
  c.arc(x, y, r + 1.4, 0, TAU);
  c.fill();
  c.fillStyle = BRASS;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
  c.fillStyle = BRASS_LIGHT;
  c.beginPath();
  c.arc(x - r * 0.3, y - r * 0.35, r * 0.4, 0, TAU);
  c.fill();
}
/** A round eye pierced in the card. It narrows as `k` goes up, and looks along (dx, dy). */
function eye(c: Ctx, x: number, y: number, r: number, dx = 0, dy = 0, k = 0): void {
  c.save();
  c.beginPath();
  c.ellipse(x, y, r, Math.max(1, r * (1 - k * 0.55)), 0, 0, TAU);
  c.fillStyle = k > 0.6 ? RED_LIGHT : YELLOW_LIGHT;
  c.fill();
  c.clip();
  c.fillStyle = INK;
  c.beginPath();
  c.arc(x + dx * r * 0.45, y + dy * r * 0.45, r * 0.46, 0, TAU);
  c.fill();
  c.restore();
}
function at(c: Ctx, x: number, y: number, f: () => void, turn = 0, sx = 1, sy = 1): void {
  c.save();
  c.translate(x, y);
  if (turn) c.rotate(turn);
  if (sx !== 1 || sy !== 1) c.scale(sx, sy);
  f();
  c.restore();
}
function rod(c: Ctx, a: Spot, b: Spot, w = 5, col = FOLD): void {
  c.lineCap = 'round';
  for (const [ink, lw] of [[INK, w + 4], [col, w]] as const) {
    c.strokeStyle = ink;
    c.lineWidth = lw;
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.lineTo(b.x, b.y);
    c.stroke();
  }
}
/** A spoked wheel of card, that turns with the road. */
function wheel(c: Ctx, x: number, y: number, r: number, turn: number): void {
  card(c, ring(x, y, r), FOLD);
  c.strokeStyle = EDGE;
  c.lineWidth = 1.5;
  c.beginPath();
  for (let i = 0; i < 3; i++) {
    const a = turn + (i * Math.PI) / 3;
    c.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r);
    c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  c.stroke();
  pin(c, x, y, 2.2);
}
/** What holds it up. Struck down, its strings are cut. */
const string = (c: Ctx, e: EnemyEntity, x: number, y: number, dx = 0, alpha = 0.6): void => void (e.alive && thread(c, x, y, dx, alpha));
const looks = (e: EnemyEntity): [number, number] => [Math.cos(e.aimAngle), Math.sin(e.aimAngle)];

const BLADE = 'M-17 -9C-6 -17 10 -11 19 2C9 -3 1 -2 -4 4C-8 9 -9 15 -8 20C-18 13 -23 0 -17 -9Z';
function blade(c: Ctx, x: number, y: number, spin: number, ours: boolean): void {
  at(c, x, y, () => (ours ? brass(c, P(BLADE)) : lacquer(c, P(BLADE))), spin);
}

export const THEATRE_CREATURES: Creatures = {
  // A red thread, stitched. Once the aim is set, it is drawn tight.
  path(c, pts, k, locked, time) {
    c.save();
    c.lineCap = 'butt';
    c.lineJoin = 'round';
    for (const [col, w] of [[INK, 7], [locked ? RED_LIGHT : RED, 3.4]] as const) {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.globalAlpha = locked ? 1 : 0.45 + k * 0.4;
      c.setLineDash(locked ? [22, 7] : [10, 12]);
      c.lineDashOffset = -time * (locked ? 170 : 50);
      c.beginPath();
      pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
      c.stroke();
    }
    c.restore();
  },
  // A trap in the boards: two red leaves that open.
  spot(c, x, y, up, k) {
    at(c, x, y, () => {
      for (const s of [-1, 1]) at(c, s * 27, 0, () => lacquer(c, P('M0 0L-25 0L-25 -6L0 -6Z')), 0.55 * k * s, s, 1);
      c.globalAlpha *= 0.35 + k * 0.4;
      c.fillStyle = RED;
      c.fill(P('M-22 -8L22 -8L13 -46L-13 -46Z'));
    }, 0, 1, up);
  },
  circle(c, x, y, r, k, time) {
    c.save();
    const burst = k > 1;
    c.globalAlpha = burst ? 2 - k : 1;
    c.fillStyle = rgba(RED, burst ? 0.55 : 0.1 + k * 0.16);
    c.beginPath();
    c.arc(x, y, burst ? r : r * Math.max(0.05, k), 0, TAU);
    c.fill();
    c.setLineDash([12, 9]);
    c.lineDashOffset = time * 20;
    for (const [col, w] of [[INK, 6], [RED_LIGHT, 2.8]] as const) {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.stroke();
    }
    c.restore();
  },
  beam(c, pts, time) {
    c.save();
    c.lineJoin = 'round';
    c.lineCap = 'round';
    const w = 1 + Math.sin(time * 40) * 0.12;
    for (const [col, lw] of [[rgba(RED, 0.35), 34], [RED_DARK, 22], [RED, 17], [BULB, 6]] as const) {
      c.strokeStyle = col;
      c.lineWidth = lw * w;
      c.beginPath();
      pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
      c.stroke();
    }
    c.restore();
  },
  sight(c, x, y, ang, half, len, k) {
    c.save();
    c.beginPath();
    c.moveTo(x, y);
    c.arc(x, y, len, ang - half, ang + half);
    c.closePath();
    const g = c.createRadialGradient(x, y, 8, x, y, len);
    const col = k > 0 ? RED_LIGHT : YELLOW_LIGHT;
    g.addColorStop(0, rgba(col, 0.42));
    g.addColorStop(0.7, rgba(col, 0.2));
    g.addColorStop(1, rgba(col, 0));
    c.fillStyle = g;
    c.fill();
    c.restore();
  },
  shot(c, x, y, vx, vy, r) {
    at(c, x, y, () => lacquer(c, P(`M${r * 1.9} 0L${-r} ${-r}L${-r * 0.4} 0L${-r} ${r}Z`)), Math.atan2(vy, vx));
  },
  body: {
    // A bull on wheels.
    sentinel(c, e, t) {
      const k = e.chargeAmt;
      const run = e.state === 'charge';
      const tired = e.state === 'tired';
      const shake = k > 0 ? Math.sin(t * 60) * k * 1.6 : 0;
      at(c, e.x + shake - e.facing * k * 7, e.y + 18, () => {
        c.translate(0, -18);
        rod(c, { x: -22, y: -2 }, { x: -33, y: 4 + Math.sin(t * 7) * 5 }, 2.5);
        card(c, P('M-25 8C-28 -8 -16 -15 -4 -13C2 -20 10 -24 19 -19C28 -14 29 0 21 7C15 10 10 8 6 8L-17 10Z'));
        c.fillStyle = FOLD;
        c.fill(P('M-20 4C-21 -6 -12 -11 -3 -9C-7 -2 -8 3 -6 8L-16 8Z'));
        lacquer(c, P('M12 -19C14 -31 27 -36 38 -29C30 -27 25 -21 24 -13Z'));
        eye(c, 18, -6, 4.6, 0.8, 0.2, tired ? 0.1 : run ? 1 : k);
        if (tired) hole(c, P('M12 -11L25 -8L25 -5L12 -8Z'), CARD);
        hole(c, P('M22 1L27 0L26 3Z'), EDGE);
        for (const x of [-15, 10]) wheel(c, x, 12, 6.5, e.x * e.facing * 0.15);
      }, run ? 0.1 * e.facing : -0.12 * k * e.facing + (tired ? Math.sin(t * 5) * 0.03 : 0), e.facing, 1);
    },
    // A moth that carries the lamp.
    drone(c, e, t) {
      string(c, e, e.x, e.y - 14, Math.sin(t) * 6, 0.5);
      const hot = e.state === 'telegraph' ? e.chargeAmt : 0;
      at(c, e.x, e.y - e.recoil * 5, () => {
        const flap = 0.62 + Math.sin(t * 17) * 0.38;
        for (const s of [-1, 1]) {
          at(c, s * 4, -5, () => {
            card(c, P('M0 0C6 -20 30 -25 37 -11C37 1 18 9 0 5Z'), FOLD);
            hole(c, P('M17 -11a5 4 0 1 0 10 0a5 4 0 1 0 -10 0Z'));
          }, 0, s, flap);
        }
        card(c, P('M-8 -14C-4 -21 4 -21 8 -14L10 5C6 12 -6 12 -10 5Z'));
        for (const s of [-1, 1]) rod(c, { x: s * 3, y: -17 }, { x: s * 9, y: -27 }, 1.8, EDGE);
        eye(c, -3.8, -9, 3.2, 0, 0.8, hot);
        eye(c, 4.2, -9, 3.2, 0, 0.8, hot);
        lacquer(c, P('M-7 10L7 10L0 27Z'));
        at(c, 0, 3, () => hole(c, ring(0, 0, 5.4), hot > 0 ? RED_LIGHT : BULB));
      }, Math.sin(t * 1.6) * 0.08);
    },
    // A cannon with an eye in its breech.
    turret(c, e) {
      const load = e.state === 'telegraph' ? e.chargeAmt : 0;
      const mount = [Math.PI, Math.PI / 2, 0, -Math.PI / 2][e.rotation & 3];
      at(c, e.x, e.y, () => card(c, P('M-27 23L27 23L18 7L-18 7Z'), FOLD), mount);
      at(c, e.x, e.y, () => {
        c.translate(-e.recoil * 8, 0);
        card(c, P('M-6 -11L26 -8L26 8L-6 11Z'));
        lacquer(c, P(`M25 -11L${35 + load * 5} -13L${35 + load * 5} 13L25 11Z`));
        hole(c, P('M4 -4L18 -3L18 3L4 4Z'), load > 0 ? RED_LIGHT : FOLD);
      }, e.aimAngle);
      card(c, ringAt(e.x, e.y, 15));
      eye(c, e.x, e.y, 7.5, ...looks(e), load);
    },
    // A jack-in-the-box toad.
    jumper(c, e, t) {
      const k = e.chargeAmt;
      const air = e.state === 'air';
      at(c, e.x, e.y + 22, () => {
        for (const s of [-1, 1]) {
          const knee = { x: s * 23, y: air ? -5 : -14 + k * 5 };
          rod(c, { x: s * 12, y: -15 }, knee, 5.5);
          rod(c, knee, { x: s * (air ? 13 : 17), y: air ? 13 : -2 }, 5.5);
          pin(c, knee.x, knee.y, 2.6);
        }
        card(c, P('M-21 -14C-23 -28 -11 -35 0 -35C11 -35 23 -28 21 -14C15 -5 -15 -5 -21 -14Z'));
        for (const s of [-1, 1]) {
          card(c, ring(s * 10, -35, 7.5));
          eye(c, s * 10, -35, 5.2, e.facing * 0.7, air && e.vy < 0 ? -0.8 : 0.4, k);
        }
        lacquer(c, P('M-15 -19L-10 -11L-5 -19L0 -10L5 -19L10 -11L15 -19L15 -23L-15 -23Z'));
      }, Math.sin(t * 40) * k * 0.04, e.scaleX, e.scaleY);
    },
    // A knight. Someone has to wind him up, and the key is in his back.
    shield(c, e, t) {
      const turn = Math.max(0.12, 1 - e.chargeAmt * 0.9);
      const push = e.blockFlash > 0 ? -5 : 0;
      at(c, e.x, e.y + 27, () => {
        c.translate(0, -27);
        const step = Math.sin(e.x * 0.16) * 6;
        rod(c, { x: -4, y: 14 }, { x: -5 - step, y: 25 }, 6);
        rod(c, { x: 4, y: 14 }, { x: 4 + step, y: 25 }, 6);
        at(c, -19, 1, () => brass(c, P('M0 -3L-6 -3L-6 -11C-15 -13 -18 -3 -9 0C-18 3 -15 13 -6 11L-6 3L0 3Z')), 0, 1, Math.cos(t * 3));
        card(c, P('M-15 18L-13 -9L9 -9L11 18Z'));
        card(c, P('M-11 -9C-12 -29 10 -29 10 -9Z'), FOLD);
        hole(c, P('M-2 -18L10 -17L10 -14L-2 -13Z'));
        lacquer(c, P('M-6 -26C-14 -40 -24 -36 -22 -26C-18 -30 -12 -28 -6 -26Z'));
        c.translate(push, 0);
        rod(c, { x: 5, y: 1 }, { x: 18, y: 1 }, 5);
        lacquer(c, P('M17 -31C28 -24 31 -12 31 0C31 12 28 24 17 31C20 12 20 -12 17 -31Z'));
        for (const y of [-14, 0, 14]) hole(c, ring(25, y, 2), BULB);
      }, 0, e.facing * turn, 1);
    },
    // A conjurer: a mask on a cape. He steps into the red circle, that is all.
    blinker(c, e, t) {
      const k = e.state === 'telegraph' ? e.chargeAmt : 0;
      const in_ = Math.min(1, e.vulnTimer > 0.55 ? (0.7 - e.vulnTimer) / 0.15 : 1);
      string(c, e, e.x, e.y - 22, Math.sin(t * 1.3) * 5, 0.5 * (1 - k));
      at(c, e.x, e.y, () => {
        const w = Math.sin(t * 5) * 2;
        card(c, new Path2D(`M0 -24C17 -24 20 -6 18 8L${25 + w} 25L13 19L${7 + w} 28L0 20L${-7 + w} 28L-13 19L${-25 + w} 25L-18 8C-20 -6 -17 -24 0 -24Z`));
        lacquer(c, P('M-14 9L-9 15L-4 9L0 16L4 9L9 15L14 9L12 5L-12 5Z'));
        hole(c, P('M-13 -14C-8 -21 8 -21 13 -14C13 -2 6 4 0 5C-6 4 -13 -2 -13 -14Z'), EDGE);
        c.fillStyle = INK;
        c.fill(P('M-10 -11L-2 -8L-9 -6Z'));
        c.fill(P('M10 -11L2 -8L9 -6Z'));
        c.fill(P('M-6 -1C-2 2 2 2 6 -1C3 4 -3 4 -6 -1Z'));
      }, k * k * 0.5, (1 - k * k * 0.85) * in_ || 0.01, 1 + k * 0.12);
    },
    // A street organ whose three pipes fire.
    shooter(c, e, t) {
      const cool = e.shooterCoolingTimer > 0;
      const hot = e.state === 'burst' ? 1 : e.chargeAmt;
      const y = e.floorY;
      at(c, e.x, y, () => {
        card(c, P('M-25 -8L-25 -34C-22 -46 -4 -47 2 -40L6 -8Z'));
        hole(c, P('M-20 -14L-20 -20L-3 -20L-3 -14Z'), FOLD);
        for (let i = 0; i < 4; i++) hole(c, ring(-17 + i * 4.6, -17, 1.3), EDGE);
        eye(c, -9, -33, 6, 0.8, Math.sin(e.shooterAimPitch) * 2, hot);
        for (const x of [-17, 0]) wheel(c, x, -7, 7, e.x * e.facing * 0.14);
        at(c, -27, -22, () => rod(c, { x: 0, y: 0 }, { x: -8, y: 0 }, 3), t * (cool ? 0 : 3));
      }, 0, e.facing, 1);
      for (const i of [0, 1, 2] as const) {
        const m = getShooterRailMuzzle(e.x, y, e.shooterHoverY, e.facing, e.shooterAimPitch, e.shooterBodyPitch, e.shooterRailSpread, e.shooterRailRecoil, i);
        at(c, m.x, m.y, () => {
          rod(c, { x: -30, y: 0 }, { x: -6, y: 0 }, 5);
          (cool ? brass : lacquer)(c, P('M-8 -4L0 -6L0 6L-8 4Z'));
        }, m.ang);
      }
      c.fillStyle = rgba(EDGE, 0.5);
      for (const p of e.shooterMist) {
        c.beginPath();
        c.arc(p.x, p.y, p.r, 0, TAU);
        c.fill();
      }
    },
    // A spider with the current in its belly.
    parasite(c, e, t) {
      const k = e.state === 'burst' ? 1 : e.chargeAmt;
      at(c, e.x, e.y, () => {
        for (const s of [-1, 1])
          for (let i = 0; i < 4; i++) {
            const a = -0.9 + i * 0.6 + Math.sin(t * 3 + i * 1.7 + s) * 0.07;
            const knee = { x: s * Math.cos(a) * 21, y: Math.sin(a) * 18 - 8 };
            rod(c, { x: s * 8, y: 0 }, knee, 2.6);
            rod(c, knee, { x: s * Math.cos(a) * 31, y: Math.sin(a) * 27 + 5 }, 2.6);
          }
        const s = 1 + k * 0.16 + Math.sin(t * 4) * 0.02;
        c.scale(s, s);
        card(c, ring(0, 2, 16));
        hole(c, ring(0, 4, 5 + k * 6), k > 0.05 ? RED_LIGHT : YELLOW_LIGHT);
        for (const x of [-7, -2.6, 2.6, 7]) hole(c, ring(x, -9 + Math.abs(x) * 0.25, 1.7), EDGE);
        lacquer(c, P('M-6 -13L-1 -13L-5 -24Z'));
        lacquer(c, P('M6 -13L1 -13L5 -24Z'));
      });
    },
    // A bell with an eye. Seen, she is rung for.
    alarm(c, e, t) {
      const rings = e.state === 'alarm';
      string(c, e, e.x, e.y - 20, 0, 0.6);
      at(c, e.x, e.y - 20, () => {
        c.translate(0, 20);
        at(c, 0, 12, () => {
          rod(c, { x: 0, y: -6 }, { x: 0, y: 8 }, 3);
          lacquer(c, ring(0, 11, 5.5));
        }, rings ? Math.sin(t * 26 + 1) * 0.6 : 0);
        card(c, P('M-21 14C-15 8 -17 -4 -13 -11C-9 -20 9 -20 13 -11C17 -4 15 8 21 14Z'));
        lacquer(c, P('M-23 12L23 12L23 17L-23 17Z'));
        eye(c, 0, -2, 8.5, ...looks(e), rings ? 0.7 : e.chargeAmt * 0.7);
        pin(c, 0, -19, 3);
      }, rings ? Math.sin(t * 26) * 0.32 : Math.sin(t * 2) * 0.06);
      if (rings)
        for (const s of [-1, 1]) {
          c.strokeStyle = RED_LIGHT;
          c.lineWidth = 3.5;
          for (const r of [31, 40]) {
            c.beginPath();
            c.arc(e.x, e.y, r + Math.sin(t * 26) * 2, s > 0 ? -0.5 : Math.PI - 0.5, s > 0 ? 0.5 : Math.PI + 0.5);
            c.stroke();
          }
        }
    },
    // A horseshoe that wants her.
    magnet(c, e, t) {
      const k = e.state === 'attract' ? 0.4 + e.chargeAmt * 0.6 : 0;
      const out = e.state === 'repulse' ? 1 + Math.max(0, e.timer - 0.95) : 1;
      string(c, e, e.x - 13, e.y - 20, -4, 0.5);
      string(c, e, e.x + 13, e.y - 20, 4, 0.5);
      at(c, e.x + Math.sin(t * 50) * k * 1.8, e.y, () => {
        card(c, P('M-24 12L-24 -2A24 24 0 0 1 24 -2L24 12L10 12L10 -2A10 10 0 0 0 -10 -2L-10 12Z'));
        lacquer(c, P('M-24 11L-10 11L-10 23L-24 23Z'));
        lacquer(c, P('M24 11L10 11L10 23L24 23Z'));
        for (const s of [-1, 1]) eye(c, s * 10, -13, 4.4, -s * 0.5, 0.8, k);
        if (k > 0) {
          c.strokeStyle = YELLOW_LIGHT;
          c.lineWidth = 2.4;
          c.beginPath();
          c.moveTo(-10, 17);
          for (let i = 1; i < 6; i++) c.lineTo(-10 + i * 3.4, 17 + (i % 2 ? -5 : 5) * Math.sin(t * 37 + i));
          c.lineTo(10, 17);
          c.stroke();
        }
      }, Math.sin(t * 1.7) * 0.07, out, out);
    },
    // A pike of card, jointed in four.
    manta(c, e, t) {
      const jump = e.state === 'breach';
      const ang = jump ? Math.atan2(e.vy, Math.abs(e.vx) + 60) : 0;
      const belly = e.state === 'cooling';
      at(c, e.x, e.y, () => {
        if (belly) c.scale(1, -1);
        const w = Math.sin(t * (jump ? 22 : 8));
        at(c, -20, 0, () => card(c, P('M4 -4L-20 -14L-14 0L-20 14L4 4Z'), FOLD), w * 0.35);
        card(c, P('M34 1C20 -15 -6 -17 -24 -5L-24 5C-6 15 18 15 34 1Z'));
        lacquer(c, P('M-10 -13L4 -29L11 -13Z'));
        lacquer(c, P('M35 1L14 3L18 8L21 4L24 8L27 3Z'));
        at(c, 0, 5, () => card(c, P('M0 0C-4 12 -14 16 -20 15C-16 9 -14 4 -12 0Z'), FOLD), w * 0.3);
        eye(c, 17, -5, 4.6, 0.6, -0.4, belly ? 0 : jump ? 1 : e.chargeAmt);
        for (const x of [-14, -4]) pin(c, x, 0, 2.4);
      }, ang * e.facing, e.facing, 1);
    },
    // A circular saw in a groove.
    cutter(c, e) {
      const open = e.state === 'overheat';
      at(c, e.x, e.y, () => {
        at(c, 0, 0, () => {
          lacquer(c, P(SAW));
          hole(c, ring(0, 0, 10), CARD);
        }, e.bladeAngle);
        if (open) brass(c, ring(0, 0, 9));
        const lift = open ? 9 : e.state === 'arm' ? -2 : 0;
        for (const s of [-1, 1]) at(c, s * lift, open ? -4 : 0, () => card(c, P(s < 0 ? 'M-19 24L-17 6C-14 -2 -3 -4 -1 -4L-1 24Z' : 'M19 24L17 6C14 -2 3 -4 1 -4L1 24Z')), open ? s * 0.2 : 0);
        if (!open) for (const s of [-1, 1]) eye(c, s * 7, 7, 4, e.facing * 0.7, -0.2, e.state === 'slash' ? 1 : e.chargeAmt);
      }, 0, 1, e.surface);
    },
    // An eye in a frame, and two little mirrors that serve it.
    lens(c, e, t) {
      const k = e.state === 'fire' ? 1 : e.chargeAmt;
      const open = e.state === 'overheat';
      for (const m of e.mirrors) {
        string(c, e, m.x, m.y - 8, 0, 0.35);
        at(c, m.x, m.y, () => card(c, P('M-13 -4L13 -4L13 4L-13 4Z'), '#dfe9ea', INK), m.locked ? 0 : m.rot);
      }
      string(c, e, e.x, e.y - 28, 0, 0.55);
      at(c, e.x, e.y, () => {
        at(c, 0, 0, () => {
          for (let i = 0; i < 8; i++) at(c, 0, 0, () => (i % 2 ? card(c, P('M-6 -19L6 -19L0 -33Z'), FOLD) : lacquer(c, P('M-6 -19L6 -19L0 -36Z'))), (i * TAU) / 8);
        }, Math.sin(t * 0.8) * 0.15);
        card(c, ring(0, 0, 21));
        if (open) brass(c, ring(0, 0, 13));
        else {
          const a = e.state === 'active' ? t * 0.9 : e.strikeAngle;
          eye(c, 0, 0, 14, Math.cos(a), Math.sin(a), k * 0.65);
        }
      });
    },
    // A centipede. Its head is a spearhead.
    coil(c, e, t) {
      const s = e.coilSegs;
      for (let i = s.length - 1; i > 0; i--) {
        rod(c, s[i - 1], s[i], 4);
        at(c, s[i].x, s[i].y, () => {
          const w = Math.sin(t * 13 - i) * 0.3;
          for (const v of [-1, 1]) rod(c, { x: 0, y: v * 9 }, { x: -7 + w * 12, y: v * 19 }, 2.4);
          card(c, ring(0, 0, 12.5 - i * 0.9), i % 2 ? FOLD : CARD);
          pin(c, 0, 0, 2.8);
        }, s[i].ang);
      }
      if (!s[0]) return;
      if (e.state !== 'anchored') string(c, e, s[0].x, s[0].y - 10, 0, 0.4);
      at(c, s[0].x, s[0].y, () => {
        lacquer(c, P('M34 0L8 -15L13 0L8 15Z'));
        card(c, P('M16 0C14 -14 -8 -17 -14 0C-8 17 14 14 16 0Z'));
        for (const v of [-1, 1]) eye(c, 3, v * 6.5, 3.6, 0.8, 0, e.state === 'strike' ? 1 : e.chargeAmt);
      }, e.state === 'active' ? s[0].ang : e.strikeAngle);
    },
    // The sun and the moon, holding one red thread.
    tether(c, e, t) {
      const [a, b] = e.tetherNodes;
      if (!a || !b) return;
      string(c, e, e.x, e.y, 0, 0.3);
      const n = 14;
      const sag = (1 - e.tetherTension) * 9;
      const nx = -(b.y - a.y);
      const ny = b.x - a.x;
      const len = Math.hypot(nx, ny) || 1;
      for (const [col, w] of [[INK, 8], [RED, 4.6], [RED_LIGHT, 1.6]] as const) {
        c.strokeStyle = col;
        c.lineWidth = w;
        c.beginPath();
        for (let i = 0; i <= n; i++) {
          const u = i / n;
          const o = Math.sin(u * Math.PI * 3 + t * 9) * sag * Math.sin(u * Math.PI);
          c.lineTo(a.x + (b.x - a.x) * u + (nx / len) * o, a.y + (b.y - a.y) * u + (ny / len) * o);
        }
        c.stroke();
      }
      for (const [i, p] of [a, b].entries())
        at(c, p.x, p.y, () => {
          if (i === 0) for (let j = 0; j < 8; j++) at(c, 0, 0, () => lacquer(c, P('M-5 -13L5 -13L0 -23Z')), (j * TAU) / 8 + t * 0.6);
          card(c, ring(0, 0, 14.5), i ? '#3d3f5e' : '#5a3a22');
          if (i) hole(c, P('M-3 -11A11 11 0 1 0 9 6A10 10 0 0 1 -3 -11Z'), EDGE);
          else for (const x of [-5, 5]) eye(c, x, -2, 3.4, 0, 0, e.chargeAmt);
          if (i) eye(c, 4, -4, 3, 0, 0, e.chargeAmt);
          else hole(c, P('M-6 5C-2 9 2 9 6 5C3 7 -3 7 -6 5Z'), EDGE);
        });
    },
    // A heart, and four knives that dance round it. They open: now.
    lattice(c, e, t) {
      const open = isOpen(e);
      string(c, e, e.x, e.y - 14, 0, 0.5);
      if (!open && e.latticeShards.length === 4) {
        c.strokeStyle = INK;
        c.lineWidth = 6;
        const p = new Path2D();
        e.latticeShards.forEach((s, i) => (i ? p.lineTo(s.x, s.y) : p.moveTo(s.x, s.y)));
        p.closePath();
        c.stroke(p);
        c.strokeStyle = RED;
        c.lineWidth = 2.8;
        c.stroke(p);
      }
      const beat = 1 + Math.max(0, Math.sin(t * 7)) * 0.09;
      at(c, e.x, e.y, () => (open ? brass : card)(c, P('M0 17C-22 2 -19 -15 -8 -15C-3 -15 0 -11 0 -8C0 -11 3 -15 8 -15C19 -15 22 2 0 17Z')), 0, beat, beat);
      eye(c, e.x, e.y - 2, 4.6, 0, 0, e.chargeAmt);
      for (const s of e.latticeShards) if (s.alive) at(c, s.x, s.y, () => lacquer(c, P('M-14 -5L4 -9L20 0L4 9L-14 5Z')), s.ang + (open ? 0 : Math.PI / 2));
    },
    // The trap room: everything falls into it. The red ring has one gap, edged with brass.
    horizon(c, e, t) {
      c.save();
      c.setLineDash([3, 12]);
      c.lineCap = 'round';
      c.lineDashOffset = -t * 24;
      c.strokeStyle = rgba(EDGE, 0.7);
      c.lineWidth = 3;
      c.beginPath();
      c.arc(e.x, e.y, e.horizonFieldR, 0, TAU);
      c.stroke();
      c.setLineDash([]);
      // paper dust drawn in
      for (let i = 0; i < 14; i++) {
        const u = (t * 0.5 + i * 0.37) % 1;
        const r = e.horizonFieldR * (1 - u) + 24 * u;
        const a = i * 2.4 + u * u * 2.6;
        c.fillStyle = rgba(EDGE, 0.75 * Math.sin(u * Math.PI));
        c.fillRect(e.x + Math.cos(a) * r - 2, e.y + Math.sin(a) * r - 1.4, 4, 2.8);
      }
      c.restore();
      card(c, ringAt(e.x, e.y, 22), '#0f0b12');
      at(c, e.x, e.y, () => {
        c.strokeStyle = FOLD;
        c.lineWidth = 2.4;
        c.beginPath();
        for (let i = 0; i < 40; i++) c.lineTo(Math.cos(i * 0.32) * i * 0.46, Math.sin(i * 0.32) * i * 0.46);
        c.stroke();
        eye(c, 0, 0, 6);
      }, -e.horizonInnerRot);
      const g = e.horizonGateAngle;
      const h = e.horizonGateHalfSpan;
      c.lineCap = 'butt';
      for (const [col, w] of [[INK, 12], [RED, 7.6], [RED_LIGHT, 2]] as const) {
        c.strokeStyle = col;
        c.lineWidth = w;
        c.beginPath();
        c.arc(e.x, e.y, 33, g + h, g - h + TAU);
        c.stroke();
      }
      for (const s of [-1, 1]) at(c, e.x + Math.cos(g + s * h) * 33, e.y + Math.sin(g + s * h) * 33, () => brass(c, P('M-8 -4L8 -4L8 4L-8 4Z')), g + s * h);
    },
    // An axe on a long rod. The axe cannot be hurt; the hook that holds it can.
    pendulum(c, e) {
      const b = bobOf(e);
      const h = { x: e.x, y: e.pendPivotY };
      for (const v of e.pendSweepVeil) {
        c.strokeStyle = rgba(RED, 0.35 * (v.life / v.maxLife));
        c.lineWidth = 7;
        c.beginPath();
        c.moveTo(v.ox, v.oy);
        c.lineTo(v.ix, v.iy);
        c.stroke();
      }
      rod(c, h, b, 5);
      at(c, b.x, b.y, () => {
        lacquer(c, P('M-30 -9C-22 18 22 18 30 -9C18 4 8 3 7 -9L-7 -9C-8 3 -18 4 -30 -9Z'));
        card(c, P('M-9 -16L9 -16L9 -3L-9 -3Z'), FOLD);
        eye(c, 0, -9, 4.4, Math.sign(e.pendOmega) * 0.8, 0.2);
      }, -e.pendTheta);
      at(c, h.x, h.y, () => {
        card(c, P('M-20 -8L20 -8L14 2L-14 2Z'));
        brass(c, ring(0, 9, 11));
        hole(c, ring(0, 9, 4), INK);
      });
    },
    // A thrower. The blade comes back to him, and she can send it back faster.
    glaive(c, e, t) {
      const k = e.state === 'windup' ? e.chargeAmt : 0;
      const armed = e.glaiveBoomerangs.length === 0;
      at(c, e.x, e.y + e.surface * 20, () => {
        c.translate(0, -20);
        rod(c, { x: -4, y: 6 }, { x: -9, y: 18 }, 5.5);
        rod(c, { x: 3, y: 6 }, { x: 9, y: 18 }, 5.5);
        card(c, P('M-11 9L-13 -8C-9 -16 7 -16 10 -8L9 9Z'));
        card(c, P('M-9 -13C-13 -26 -3 -33 4 -31C13 -29 14 -17 7 -12Z'), FOLD);
        lacquer(c, P('M-7 -27C-17 -36 -25 -31 -27 -25C-20 -27 -14 -23 -8 -20Z'));
        eye(c, 5, -21, 4, 0.8, e.glaiveLookY, k);
        const lift = armed ? 0.45 - k * 2.7 : 0.7;
        const hand = { x: -2 + Math.cos(lift) * 21, y: -4 + Math.sin(lift) * 21 };
        rod(c, { x: -2, y: -5 }, hand, 4.6);
        pin(c, -2, -5, 2.6);
        if (armed) blade(c, hand.x, hand.y, lift + k * 0.8 + Math.sin(t * 40) * k * 0.08, false);
      }, e.glaiveLean * e.facing * e.surface, e.facing, e.surface);
      for (const b of e.glaiveBoomerangs) {
        c.lineCap = 'round';
        b.trail.forEach((p, i) => {
          if (i % 2 || i === 0) return;
          c.fillStyle = rgba(b.isCyan ? BRASS_LIGHT : RED, 0.4 * (1 - i / b.trail.length));
          c.beginPath();
          c.arc(p.x, p.y, 11 * (1 - i / 14), 0, TAU);
          c.fill();
        });
        blade(c, b.x, b.y, b.spin, b.isCyan);
      }
    },
    // A shark under the stage.
    dredge(c, e, t) {
      const s = e.surface;
      if (e.state !== 'breach') {
        const wait = e.state === 'telegraph';
        at(c, e.x + (wait ? Math.sin(t * 50) * 2 : 0), e.floorY, () => {
          if (!wait) for (const [i, r] of [[1, 9], [2, 6], [3, 3.5]] as const) at(c, -e.facing * (16 + i * 13), 0, () => card(c, P(`M${-r} 1L0 ${-r}L${r} 1Z`), FOLD));
          lacquer(c, P('M-17 1C-9 -4 -4 -14 -3 -26C9 -19 14 -9 15 1Z'));
        }, 0, wait ? 1 : e.facing, s * (wait ? 1 - e.chargeAmt * 0.6 : 1));
        return;
      }
      at(c, e.x, e.y, () => {
        const w = Math.sin(t * 20);
        at(c, -20, 0, () => card(c, P('M4 -5L-17 -16L-11 0L-17 16L4 5Z'), FOLD), w * 0.3);
        card(c, P('M31 0C22 -17 -8 -19 -25 -5L-25 5C-8 17 22 17 31 0Z'));
        lacquer(c, P('M-9 -14L-14 -31L9 -15Z'));
        c.fillStyle = INK;
        c.fill(P('M32 0L10 2L13 9C22 10 29 6 32 0Z'));
        lacquer(c, P('M30 1L12 3L15 8L18 4L21 8L24 3.5L27 6Z'));
        eye(c, 14, -6, 4.2, 0.6, 0, 1);
        for (const x of [-4, -9]) {
          c.strokeStyle = EDGE;
          c.lineWidth = 1.8;
          c.beginPath();
          c.arc(x, 2, 8, -0.7, 0.7);
          c.stroke();
        }
      }, e.vy * s < 0 ? -s * 1.571 : s * 1.571, 1, e.facing);
    },
    // The king of the play. Behind his four plates, a brass heart.
    boss(c, e, t) {
      const open = isOpen(e);
      const gap = 3 + Math.max(0, e.shellOpen) * 1.15;
      const rage = e.overdrive ? 1 : 0;
      for (const x of [-26, 26]) string(c, e, e.x + x, e.y - 48, x * 0.3, 0.7);
      for (const p of e.bossPylonTargets) {
        string(c, e, p.x, p.y - 16, 0, 0.5);
        at(c, p.x, p.y, () => {
          card(c, P('M-15 -11L9 -9L9 9L-15 11Z'));
          lacquer(c, P('M8 -9L22 -12L22 12L8 9Z'));
          eye(c, -4, 0, 5, 1, 0, p.locked ? 1 : 0.3);
        }, p.aimAngle);
      }
      if (e.bossPylonTargets.length === 0)
        for (const s of [-1, 1]) {
          rod(c, { x: e.x + s * 30, y: e.y - 6 }, { x: e.x + s * (62 + e.pylonSpread * 10), y: e.y - 24 }, 5);
          at(c, e.x + s * (64 + e.pylonSpread * 10), e.y - 26, () => {
            card(c, ring(0, 0, 13));
            lacquer(c, P('M-7 9L7 9L0 26Z'));
            eye(c, 0, -1, 5.5, 0, 0.7, rage);
          });
        }
      at(c, e.x, e.y, () => {
        const beat = 1 + Math.max(0, Math.sin(t * 8)) * 0.07;
        at(c, 0, 4, () => (open ? brass : card)(c, P('M0 24C-31 3 -27 -21 -12 -21C-4 -21 0 -15 0 -11C0 -15 4 -21 12 -21C27 -21 31 3 0 24Z')), 0, beat, beat);
        for (const [i, a] of [-0.75, -0.25, 0.25, 0.75].entries()) {
          const d = a * Math.PI;
          at(c, Math.cos(d) * gap, Math.sin(d) * gap, () => {
            const p = P(['M0 -4L0 -45C-22 -45 -43 -26 -45 0L-5 0Z', 'M0 -4L0 -45C22 -45 43 -26 45 0L5 0Z', 'M5 0L45 0C43 24 24 44 0 50L0 5Z', 'M-5 0L-45 0C-43 24 -24 44 0 50L0 5Z'][i]);
            card(c, p, i < 2 ? CARD : FOLD);
          });
        }
        c.translate(0, -gap * 0.7);
        lacquer(c, P('M-34 -34L-40 -66L-20 -50L0 -74L20 -50L40 -66L34 -34C12 -44 -12 -44 -34 -34Z'));
        for (const x of [-22, 0, 22]) hole(c, ring(x, -47 - (x ? 0 : 4), 3.2), BULB);
        if (!open) {
          const l = Math.atan2(Math.sin(t), 1);
          for (const s of [-1, 1]) at(c, s * (17 + gap * 0.5), -14, () => eye(c, 0, 0, 10, l, 0.4, Math.max(rage, e.chargeAmt)), s * 0.25);
        }
        c.translate(0, gap * 1.4);
        lacquer(c, P('M-24 16L-16 27L-8 17L0 29L8 17L16 27L24 16L21 11L-21 11Z'));
      }, Math.sin(t * 1.4) * 0.03);
      // One candle per life.
      for (let i = 0; i < e.maxHp; i++) {
        const x = e.x + (i - (e.maxHp - 1) / 2) * 13;
        c.fillStyle = INK;
        c.fillRect(x - 4, e.y - 104, 8, 16);
        c.fillStyle = EDGE;
        c.fillRect(x - 2.6, e.y - 102, 5.2, 12.6);
        if (i < e.hp) at(c, x, e.y - 105, () => hole(c, P('M0 -9C5 -3 4 2 0 2C-4 2 -5 -3 0 -9Z'), YELLOW_LIGHT));
      }
    },
  },
};

function ringAt(x: number, y: number, r: number): Path2D {
  const p = new Path2D();
  p.arc(x, y, r, 0, TAU);
  return p;
}
const SAW = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * TAU;
  const q = (r: number, b: number) => `${(Math.cos(b) * r).toFixed(1)} ${(Math.sin(b) * r).toFixed(1)}`;
  return `${i ? 'L' : 'M'}${q(19, a)}L${q(27, a + 0.12)}L${q(19, a + 0.36)}`;
}).join('') + 'Z';
