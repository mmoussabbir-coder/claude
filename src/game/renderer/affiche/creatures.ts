// The staff of the station, as the posters print them: a few flat offcuts each, pressed in black, in the chapter's
// first ink and in red, on one white sticker. The rule of the look holds: red and pointed kills, blue lets her in.

import { reaches } from '../pen';
import type { EnemyEntity } from '../../simulation';
import { getShooterRailMuzzle } from '../../enemyRendererWave2';
import { bobOf, isOpen } from '../../simulation/enemyAI/zones';
import type { Creatures } from '../creatures';
import type { Spot } from '../powers';
import { BLACK, BLUE, clamp01, inks, RED, WHITE, type Ctx } from './ink';
import { drawBullet } from './tiles';

const TAU = Math.PI * 2;
const kept = new Map<string, Path2D>();
const P = (d: string): Path2D => {
  let p = kept.get(d);
  if (!p) kept.set(d, (p = new Path2D(d)));
  return p;
};
const round = (x: number, y: number, r: number): Path2D => P(`M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`);
const block = (x: number, y: number, w: number, h: number): Path2D => P(`M${x} ${y}h${w}v${h}h${-w}Z`);

/** Each creature is pressed twice: the white sticker under all its pieces, then the inks. */
let sticker = false;
const printed =
  (draw: (c: Ctx, e: EnemyEntity, time: number) => void) =>
  (c: Ctx, e: EnemyEntity, time: number): void => {
    c.save();
    c.lineJoin = 'miter';
    c.miterLimit = 3;
    sticker = true;
    draw(c, e, time);
    sticker = false;
    draw(c, e, time);
    c.restore();
  };
function ink(c: Ctx, p: Path2D, col: string): void {
  if (sticker) {
    c.strokeStyle = WHITE;
    c.lineWidth = 8;
    c.stroke(p);
  } else {
    c.fillStyle = col;
    c.fill(p);
  }
}
/** A piece printed over another: it needs no sticker. */
function over(c: Ctx, p: Path2D, col: string): void {
  if (sticker) return;
  c.fillStyle = col;
  c.fill(p);
}
function bar(c: Ctx, pts: readonly Spot[], w: number, col: string): void {
  c.lineCap = 'butt';
  c.strokeStyle = sticker ? WHITE : col;
  c.lineWidth = w + (sticker ? 8 : 0);
  c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
  c.stroke();
}
function at(c: Ctx, x: number, y: number, f: () => void, turn = 0, sx = 1, sy = 1): void {
  c.save();
  c.translate(x, y);
  if (turn) c.rotate(turn);
  if (sx !== 1 || sy !== 1) c.scale(sx, sy);
  f();
  c.restore();
}
/** A white disc and a black one that slides in it; red once it has made up its mind. */
function eye(c: Ctx, x: number, y: number, r: number, dx: number, dy: number, hot = 0): void {
  if (sticker) return;
  over(c, round(x, y, r), WHITE);
  at(c, x + dx * r * 0.42, y + dy * r * 0.42, () => over(c, round(0, 0, Math.round(r * 5) / 10), hot > 0.05 ? RED : BLACK));
}
/** The first ink of the chapter. */
const mid = (): string => inks().a;

const STAR = (n: number, r0: number, r1: number): Path2D =>
  P(Array.from({ length: n * 2 }, (_, i) => {
    const a = (i / (n * 2)) * TAU;
    const r = i % 2 ? r0 : r1;
    return `${i ? 'L' : 'M'}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
  }).join('') + 'Z');

const dome = (r: number): Path2D => P(`M${-r} 0A${r} ${r} 0 0 1 ${r} 0Z`);

function trace(c: Ctx, pts: readonly Spot[]): void {
  c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
}
function boomerang(c: Ctx, col: string): void {
  ink(c, P('M20 -14L-8 -14L-16 -6L-16 20L-7 20L-4 1L20 -4Z'), col);
}

export const AFFICHE_CREATURES: Creatures = {
  // A dashed red band; solid once the aim is set.
  path(c, pts, k, locked, time) {
    c.save();
    c.lineJoin = 'round';
    for (const [col, w] of [[WHITE, 13], [RED, 7]] as const) {
      c.strokeStyle = col;
      c.lineWidth = w * (0.55 + 0.45 * k);
      c.setLineDash(locked ? [30, 6] : [14, 14]);
      c.lineDashOffset = -time * (locked ? 200 : 60);
      trace(c, pts);
      c.stroke();
    }
    c.restore();
  },
  // Hazard tape on the floor and arrows that come down on it.
  spot(c, x, y, up, k) {
    at(c, x, y, () => {
      c.fillStyle = WHITE;
      c.fillRect(-32, -11, 64, 11);
      c.save();
      c.beginPath();
      c.rect(-29, -8, 58, 8);
      c.clip();
      for (let i = -3; i < 4; i++) {
        c.fillStyle = i % 2 ? BLACK : RED;
        c.fill(P(`M${i * 14 - 4} 0h14l8 -8h-14Z`));
      }
      c.restore();
      for (const i of [0, 1]) {
        c.globalAlpha = clamp01(k * 2 - i * 0.7);
        const p = P(`M-15 ${-42 - i * 17}L0 ${-27 - i * 17}L15 ${-42 - i * 17}L15 ${-31 - i * 17}L0 ${-16 - i * 17}L-15 ${-31 - i * 17}Z`);
        c.strokeStyle = WHITE;
        c.lineWidth = 6;
        c.stroke(p);
        c.fillStyle = RED;
        c.fill(p);
      }
    }, 0, 1, up);
  },
  circle(c, x, y, r, k) {
    c.save();
    c.fillStyle = RED;
    if (k > 1) {
      c.globalAlpha = 2 - k;
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fill();
    } else {
      // A clock hand sweeps the circle red: full, it goes off.
      c.strokeStyle = WHITE;
      c.lineWidth = 11;
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.stroke();
      c.strokeStyle = RED;
      c.lineWidth = 5;
      c.stroke();
      c.beginPath();
      c.moveTo(x, y);
      c.arc(x, y, r - 5, -Math.PI / 2, -Math.PI / 2 + TAU * k);
      c.globalAlpha = 0.4;
      c.fill();
    }
    c.restore();
  },
  beam(c, pts, time) {
    c.save();
    c.lineJoin = 'miter';
    for (const [col, w] of [[WHITE, 32], [RED, 23], [WHITE, 5]] as const) {
      c.strokeStyle = col;
      c.lineWidth = w;
      if (w === 5) {
        c.setLineDash([26, 18]);
        c.lineDashOffset = -time * 900;
      }
      trace(c, pts);
      c.stroke();
    }
    c.restore();
  },
  sight(c, x, y, ang, half, len, k) {
    c.save();
    c.globalAlpha = k > 0 ? 0.55 : 0.4;
    c.fillStyle = k > 0 ? RED : inks().w;
    c.beginPath();
    c.moveTo(x, y);
    c.arc(x, y, len, ang - half, ang + half);
    c.fill();
    c.restore();
  },
  shot: (c, x, y, vx, vy, r) => drawBullet(c, x, y, vx, vy, r + 2),
  body: {
    // A tow tractor with a ploughshare.
    sentinel: printed((c, e, t) => {
      const k = e.state === 'charge' ? 1 : e.chargeAmt;
      at(c, e.x - e.facing * e.chargeAmt * 7 + Math.sin(t * 60) * e.chargeAmt * 1.5, e.y + 18, () => {
        ink(c, P('M-26 -6L-26 -22L-12 -22L-12 -36L8 -36L16 -6Z'), BLACK);
        ink(c, P('M14 -30L38 -2L12 -2Z'), RED);
        over(c, block(-26, -14, 40, 4), mid());
        if (e.state === 'tired') over(c, block(-7, -29, 14, 3), WHITE);
        else eye(c, -1, -27, 6, 0.9, 0.2, k);
        for (const x of [-16, 6]) {
          ink(c, round(x, -7, 8), BLACK);
          over(c, round(x, -7, 3), WHITE);
        }
        const puff = e.state === 'tired' ? (t * 1.4) % 1 : -1;
        if (puff >= 0) at(c, -21 - puff * 12, -28 - puff * 18, () => ink(c, round(0, 0, 5), mid()));
      }, -0.14 * e.chargeAmt * e.facing, e.facing);
    }),
    // A lamp under a propeller; its nose is a nail.
    drone: printed((c, e, t) => {
      const hot = e.state === 'telegraph' ? e.chargeAmt : 0;
      at(c, e.x, e.y - e.recoil * 5, () => {
        const w = 9 + Math.abs(Math.sin(t * 21)) * 20;
        ink(c, blockAt(-w, -23.5, w * 2, 5), BLACK);
        ink(c, block(-2.5, -20, 5, 8), BLACK);
        ink(c, dome(20), BLACK);
        ink(c, P('M-20 2H20V8H-20Z'), mid());
        ink(c, P('M-9 9H9L0 28Z'), RED);
        eye(c, 0, -7, 7.5, Math.sin(t * 1.1) * 0.6, 0.7, hot);
      }, Math.sin(t * 1.7) * 0.07);
    }),
    // The press gun: a square housing, a barrel, its red teeth.
    turret: printed((c, e) => {
      const load = e.state === 'telegraph' ? clamp01(e.chargeAmt) : 0;
      at(c, e.x, e.y, () => ink(c, block(-24, 12, 48, 12), BLACK), [Math.PI, Math.PI / 2, 0, -Math.PI / 2][e.rotation & 3]);
      at(c, e.x, e.y, () => {
        c.translate(-e.recoil * 8, 0);
        ink(c, block(0, -9, 31, 18), RED);
        ink(c, block(27, -12, 9 + Math.round(load * 6), 24), BLACK);
      }, e.aimAngle);
      at(c, e.x, e.y, () => {
        ink(c, round(0, 0, 19), BLACK);
        eye(c, 0, 0, 10, Math.cos(e.aimAngle), Math.sin(e.aimAngle), load);
      });
    }),
    // A spring under a hat full of teeth.
    jumper: printed((c, e, t) => {
      const air = e.state === 'air';
      at(c, e.x, e.y + 22, () => {
        const h = air ? 21 : 15;
        ink(c, block(-15, -5, 30, 5), BLACK);
        bar(c, [{ x: -11, y: -5 }, { x: 11, y: -5 - h * 0.33 }, { x: -11, y: -5 - h * 0.66 }, { x: 11, y: -5 - h }], 5, BLACK);
        c.translate(0, -h - 3);
        ink(c, P('M-22 0L-15 9L-7.5 0L0 9L7.5 0L15 9L22 0V-5H-22Z'), RED);
        at(c, 0, -4, () => ink(c, dome(22), BLACK));
        for (const s of [-1, 1]) eye(c, s * 8, -13, 6, e.facing * 0.7, air && e.vy < 0 ? -0.7 : 0.3, e.chargeAmt);
      }, Math.sin(t * 40) * e.chargeAmt * 0.04, e.scaleX, e.scaleY);
    }),
    // A guard behind a door. Blue is painted on his back.
    shield: printed((c, e) => {
      at(c, e.x, e.y + 27, () => {
        const step = Math.round(Math.sin(e.x * 0.16) * 6);
        ink(c, block(-9 + step, -14, 8, 14), BLACK);
        ink(c, block(1 - step, -14, 8, 14), BLACK);
        ink(c, block(-14, -38, 24, 26), BLACK);
        ink(c, block(-21, -38, 8, 26), BLUE);
        ink(c, round(-2, -45, 10), BLACK);
        over(c, block(-1, -48, 10, 4), WHITE);
        c.translate(e.blockFlash > 0 ? -5 : 0, 0);
        ink(c, P('M17 -58H25L33 -46V-12L25 0H17Z'), RED);
        for (const y of [-49, -31, -13]) over(c, round(23, y, 2.5), WHITE);
      }, 0, e.facing * Math.max(0.12, 1 - e.chargeAmt * 0.9), 1);
    }),
    // Two half plates: they close, and open again elsewhere.
    blinker: printed((c, e, t) => {
      const k = e.state === 'telegraph' ? e.chargeAmt : 0;
      const come = clamp01((0.7 - e.vulnTimer) / 0.18);
      const s = Math.max(0.02, (1 - k * k * 0.9) * (e.vulnTimer > 0 ? come : 1));
      at(c, e.x, e.y, () => {
        at(c, 0, 0, () => ink(c, STAR(8, 15, 26), RED), t * 0.8 + k * 3);
        for (const u of [0, 1]) at(c, 0, 0, () => { c.translate(0, -1.5); ink(c, dome(17), u ? mid() : BLACK); }, u * Math.PI + 0.5);
        eye(c, 0, 0, 7.5, Math.cos(t), Math.sin(t), k);
      }, 0, s, s);
    }),
    // A cart, a dial, three barrels.
    shooter: printed((c, e) => {
      const cool = e.shooterCoolingTimer > 0;
      const hot = e.state === 'burst' ? 1 : e.chargeAmt;
      for (const i of [0, 1, 2] as const) {
        const m = getShooterRailMuzzle(e.x, e.floorY, e.shooterHoverY, e.facing, e.shooterAimPitch, e.shooterBodyPitch, e.shooterRailSpread, e.shooterRailRecoil, i);
        at(c, m.x, m.y, () => {
          ink(c, block(-34, -2.5, 28, 5), BLACK);
          ink(c, block(-8, -4, 9, 8), cool ? BLUE : RED);
        }, m.ang);
      }
      at(c, e.x, e.floorY, () => {
        ink(c, P('M-28 -10L-20 -30H2L14 -10Z'), BLACK);
        ink(c, round(-7, -33, 13), BLACK);
        eye(c, -7, -33, 8, 0.9, Math.sin(e.shooterAimPitch), hot);
        for (const x of [-18, 4]) {
          ink(c, round(x, -8, 8), BLACK);
          over(c, round(x, -8, 3.5), mid());
        }
      }, 0, e.facing);
    }),
    // A button mine: it swells, it goes off.
    parasite: printed((c, e, t) => {
      const k = e.state === 'burst' ? 1 : e.chargeAmt;
      at(c, e.x, e.y, () => {
        const s = 1 + k * 0.16 + Math.sin(t * 4) * 0.03;
        at(c, 0, 0, () => ink(c, STAR(10, 17, 27), RED), t * 0.5 * (1 + k * 3), s, s);
        ink(c, round(0, 0, 17), BLACK);
        over(c, round(0, 0, 11), WHITE);
        at(c, 0, 0, () => over(c, round(0, 0, 10), k > 0 ? RED : mid()), 0, 0.35 + k * 0.65, 0.35 + k * 0.65);
      });
    }),
    // A loudspeaker with an eye.
    alarm: printed((c, e, t) => {
      const on = e.state === 'alarm';
      at(c, e.x, e.y, () => {
        at(c, 0, -20, () => ink(c, P('M-12 0H12L5 -9H-5Z'), RED), on ? Math.sin(t * 40) * 0.25 : 0);
        for (const s of [-1, 1]) {
          at(c, s * 17, 0, () => ink(c, P('M0 -6L13 -14V14L0 6Z'), BLACK), 0, s);
          if (on) for (const r of [36, 45]) {
            c.strokeStyle = sticker ? WHITE : RED;
            c.lineWidth = sticker ? 11 : 5;
            c.beginPath();
            c.arc(0, 0, r + ((t * 30) % 5), s > 0 ? -0.45 : Math.PI - 0.45, s > 0 ? 0.45 : Math.PI + 0.45);
            c.stroke();
          }
        }
        ink(c, round(0, 0, 21), on ? RED : BLACK);
        eye(c, 0, 0, 13, Math.cos(e.aimAngle), Math.sin(e.aimAngle), on ? 1 : e.chargeAmt);
      });
    }),
    // A horseshoe. What else.
    magnet: printed((c, e, t) => {
      const k = e.state === 'attract' ? 0.3 + e.chargeAmt * 0.7 : 0;
      at(c, e.x + Math.sin(t * 50) * k * 2, e.y, () => {
        ink(c, P('M-25 10V-1A25 25 0 0 1 25 -1V10H10V-1A10 10 0 0 0 -10 -1V10Z'), BLACK);
        ink(c, block(-25, 10, 15, 13), RED);
        ink(c, block(10, 10, 15, 13), RED);
        for (const s of [-1, 1]) eye(c, s * 11, -13, 5, -s * 0.6, 0.7, k);
        if (k > 0) for (const i of [0, 1, 2]) at(c, 0, 44 - ((t * 34 + i * 11) % 33), () => ink(c, block(-8, -1.5, 16, 3), RED), 0, 1.4 - i * 0.3);
      }, Math.sin(t * 1.7) * 0.05);
    }),
    // A fish out of three offcuts.
    manta: printed((c, e, t) => {
      const jump = e.state === 'breach';
      const cool = e.state === 'cooling';
      at(c, e.x, e.y, () => {
        if (cool) c.scale(1, -1);
        at(c, -19, 0, () => ink(c, P('M2 0L-18 -14V14Z'), mid()), Math.sin(t * (jump ? 22 : 8)) * 0.35);
        ink(c, P('M36 0C22 -20 -8 -20 -23 0C-8 20 22 20 36 0Z'), BLACK);
        ink(c, P('M-8 -13L8 -31L14 -13Z'), RED);
        over(c, P('M37 0L15 1L20 8Z'), RED);
        over(c, P('M-3 -9A12 12 0 0 1 -3 9L-7 9A14 14 0 0 0 -7 -9Z'), mid());
        eye(c, 14, -5, 5.5, 0.7, -0.2, jump ? 1 : e.chargeAmt);
      }, (jump ? Math.atan2(e.vy, Math.abs(e.vx) + 60) : 0) * e.facing, e.facing);
    }),
    // A saw blade in its guard.
    cutter: printed((c, e) => {
      const open = e.state === 'overheat';
      at(c, e.x, e.y, () => {
        at(c, 0, 0, () => {
          ink(c, STAR(10, 18, 27), RED);
          over(c, round(0, 0, 12), WHITE);
        }, e.bladeAngle);
        over(c, round(0, 0, 7), open ? BLUE : BLACK);
        c.translate(0, open ? 5 : 0);
        ink(c, P('M-24 24V8H24V24Z'), BLACK);
        over(c, block(-24, 18, 48, 3), mid());
        for (const s of [-1, 1]) if (!open) eye(c, s * 8, 13, 4, e.facing * 0.7, 0, e.state === 'slash' ? 1 : e.chargeAmt);
        else over(c, block(s * 8 - 4, 12, 8, 2), WHITE);
      }, 0, 1, e.surface);
    }),
    // A big eye in a square, two mirrors at its service.
    lens: printed((c, e, t) => {
      const k = e.state === 'fire' ? 1 : e.chargeAmt;
      for (const m of e.mirrors) at(c, m.x, m.y, () => { ink(c, block(-14, -4, 28, 8), BLACK); over(c, block(-14, -4, 28, 3), WHITE); }, m.locked ? 0 : m.rot);
      at(c, e.x, e.y, () => {
        at(c, 0, 0, () => ink(c, STAR(4, 21, 36), RED), Math.PI / 4 + t * 0.4 * (1 - k));
        ink(c, round(0, 0, 23), BLACK);
        if (e.state === 'overheat') {
          over(c, round(0, 0, 16), WHITE);
          over(c, round(0, 0, 12), BLUE);
        } else {
          const a = e.state === 'active' ? t * 0.9 : e.strikeAngle;
          eye(c, 0, 0, 16, Math.cos(a), Math.sin(a), k);
        }
      });
    }),
    // Beads on a wire behind an arrow head.
    coil: printed((c, e) => {
      const s = e.coilSegs;
      if (!s[0]) return;
      bar(c, s, 5, BLACK);
      for (let i = s.length - 1; i > 0; i--) at(c, s[i].x, s[i].y, () => ink(c, round(0, 0, 13 - i), i % 2 ? mid() : BLACK));
      at(c, s[0].x, s[0].y, () => {
        ink(c, P('M36 0L6 -18V18Z'), RED);
        ink(c, round(0, 0, 14), BLACK);
        eye(c, 1, 0, 7, 0.8, 0, e.state === 'strike' ? 1 : e.chargeAmt);
      }, e.state === 'active' ? s[0].ang : e.strikeAngle);
    }),
    // Two plugs and the live cable between them.
    tether: printed((c, e, t) => {
      const [a, b] = e.tetherNodes;
      if (!a || !b) return;
      const n = 10;
      const h = 4 + (1 - e.tetherTension) * 5;
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const nx = -(b.y - a.y) / len;
      const ny = (b.x - a.x) / len;
      const pts = Array.from({ length: n + 1 }, (_, i) => {
        const o = i === 0 || i === n ? 0 : (i + Math.floor(t * 12)) % 2 ? h : -h;
        return { x: a.x + ((b.x - a.x) * i) / n + nx * o, y: a.y + ((b.y - a.y) * i) / n + ny * o };
      });
      bar(c, pts, 6, RED);
      for (const [p, s] of [[a, 1], [b, -1]] as const)
        at(c, p.x, p.y, () => {
          ink(c, round(0, 0, 15), BLACK);
          eye(c, 0, 0, 8, ((b.x - a.x) / len) * s, ((b.y - a.y) / len) * s, e.chargeAmt);
        });
    }),
    // Four red wedges closed round a disc. Apart, the disc is blue.
    lattice: printed((c, e, t) => {
      const open = isOpen(e);
      if (!open && e.latticeShards.length === 4) bar(c, [...e.latticeShards, e.latticeShards[0], e.latticeShards[1]], 4, RED);
      const s = 1 + Math.max(0, Math.sin(t * 7)) * 0.07;
      at(c, e.x, e.y, () => {
        ink(c, round(0, 0, 16), open ? BLUE : BLACK);
        eye(c, 0, 0, 8, 0, 0, e.chargeAmt);
      }, 0, s, s);
      for (const q of e.latticeShards) if (q.alive) at(c, q.x, q.y, () => ink(c, P('M-13 -9L20 0L-13 9Z'), RED), q.ang + (open ? 0 : Math.PI / 2));
    }),
    // Rings that fall into a hole. The fence has one gate, with blue posts.
    horizon(c, e, t) {
      c.save();
      const plain = c.globalAlpha;
      for (let i = 0; i < 3; i++) {
        const u = (t * 0.45 + i / 3) % 1;
        c.globalAlpha = plain * 0.55 * Math.sin(u * Math.PI);
        c.strokeStyle = BLACK;
        c.lineWidth = 2 + u * 5;
        c.beginPath();
        c.arc(e.x, e.y, e.horizonFieldR * (1 - u) + 36 * u, 0, TAU);
        c.stroke();
      }
      c.globalAlpha = plain;
      c.setLineDash([10, 10]);
      for (const [col, w] of [[WHITE, 8], [BLACK, 3.5]] as const) {
        c.strokeStyle = col;
        c.lineWidth = w;
        c.beginPath();
        c.arc(e.x, e.y, e.horizonFieldR, 0, TAU);
        c.stroke();
      }
      c.setLineDash([]);
      const g = e.horizonGateAngle;
      const h = e.horizonGateHalfSpan;
      for (const [col, w] of [[WHITE, 17], [RED, 9]] as const) {
        c.strokeStyle = col;
        c.lineWidth = w;
        c.beginPath();
        c.arc(e.x, e.y, 34, g + h, g - h + TAU);
        c.stroke();
      }
      c.restore();
      printed((q) => {
        at(q, e.x, e.y, () => {
          ink(q, round(0, 0, 22), BLACK);
          eye(q, 0, 0, 10, Math.cos(g), Math.sin(g));
        });
        for (const s of [-1, 1]) at(q, e.x + Math.cos(g + s * h) * 34, e.y + Math.sin(g + s * h) * 34, () => ink(q, block(-9, -4, 18, 8), BLUE), g + s * h);
      })(c, e, t);
    },
    // A clock weight sharpened into a blade; the nut that holds it is blue.
    pendulum: printed((c, e) => {
      const b = bobOf(e);
      bar(c, [{ x: e.x, y: e.pendPivotY }, b], 7, BLACK);
      at(c, b.x, b.y, () => {
        ink(c, P('M-32 -8A32 32 0 0 0 32 -8Z'), RED);
        ink(c, round(0, -7, 12), BLACK);
        eye(c, 0, -7, 7, Math.sign(e.pendOmega) * 0.8, 0.3);
      }, -e.pendTheta);
      at(c, e.x, e.pendPivotY, () => {
        ink(c, block(-18, -8, 36, 8), BLACK);
        ink(c, P('M-13 8L-6.5 -4H6.5L13 8L6.5 20H-6.5Z'), BLUE);
        over(c, round(0, 8, 5), WHITE);
      });
    }),
    // A pitcher. What he throws comes back.
    glaive: printed((c, e, t) => {
      const k = e.state === 'windup' ? e.chargeAmt : 0;
      const armed = e.glaiveBoomerangs.length === 0;
      at(c, e.x, e.y + e.surface * 20, () => {
        ink(c, P('M-14 0L-5 -20H5L14 0H6L0 -10L-6 0Z'), BLACK);
        ink(c, P('M-12 -14L-8 -34H8L12 -14Z'), mid());
        ink(c, round(1, -41, 11), BLACK);
        eye(c, 4, -41, 6, 0.8, e.glaiveLookY, k);
        const lift = armed ? 0.3 - k * 2.6 : 0.6;
        const hand = { x: Math.cos(lift) * 24, y: -27 + Math.sin(lift) * 24 };
        bar(c, [{ x: 0, y: -28 }, hand], 7, BLACK);
        if (armed) at(c, hand.x, hand.y, () => boomerang(c, RED), lift + k + Math.sin(t * 40) * k * 0.08);
      }, e.glaiveLean * e.facing * e.surface, e.facing, e.surface);
      for (const b of e.glaiveBoomerangs) at(c, b.x, b.y, () => boomerang(c, b.isCyan ? BLUE : RED), b.spin);
    }),
    // A fin above the line, a jaw below.
    dredge: printed((c, e, t) => {
      const s = e.surface;
      if (e.state !== 'breach') {
        const wait = e.state === 'telegraph';
        at(c, e.x + (wait ? Math.sin(t * 50) * 2 : 0), e.floorY, () => {
          ink(c, P('M-18 0L4 -28L16 0Z'), RED);
          if (!wait) for (const i of [1, 2, 3]) ink(c, block(-20 - i * 13, -4, 8, 4), BLACK);
        }, 0, wait ? 1 : e.facing, s * (wait ? 1 - e.chargeAmt * 0.6 : 1));
        return;
      }
      const bite = 0.18 + Math.abs(Math.sin(t * 12)) * 0.25;
      at(c, e.x, e.y, () => {
        ink(c, P('M-20 0L-38 -15V15Z'), mid());
        ink(c, P('M-10 -14L-6 -32L10 -14Z'), RED);
        ink(c, P('M-26 0A24 18 0 0 1 14 -16V16A24 18 0 0 1 -26 0Z'), BLACK);
        for (const v of [-1, 1]) at(c, 4, 0, () => {
          ink(c, P('M0 0H32A32 17 0 0 0 4 -17Z'), BLACK);
          over(c, P('M10 0L14 -6L18 0L22 -6L26 0L30 -5L32 0Z'), RED);
        }, -v * bite, 1, v);
        eye(c, 5, -8, 5, 0.7, 0, 1);
      }, e.vy * s < 0 ? (-s * Math.PI) / 2 : (s * Math.PI) / 2, 1, e.facing);
    }),
    // The great press: four plates round a blue heart, a crown of teeth.
    boss: printed((c, e, t) => {
      const open = isOpen(e);
      const gap = 2 + Math.max(0, e.shellOpen) * 1.2;
      for (const p of e.bossPylonTargets)
        at(c, p.x, p.y, () => {
          ink(c, block(-15, -11, 24, 22), BLACK);
          ink(c, block(8, -13, 14, 26), RED);
          eye(c, -4, 0, 6, 0.9, 0, p.locked ? 1 : 0);
        }, p.aimAngle);
      if (e.bossPylonTargets.length === 0)
        for (const s of [-1, 1]) {
          const x = e.x + s * (66 + e.pylonSpread * 10);
          bar(c, [{ x: e.x + s * 30, y: e.y - 8 }, { x, y: e.y - 26 }], 6, BLACK);
          at(c, x, e.y - 26, () => {
            ink(c, block(-13, -13, 26, 26), BLACK);
            ink(c, P('M-9 13H9L0 32Z'), RED);
            eye(c, 0, 0, 7, 0, 0.7, e.overdrive ? 1 : 0);
          });
        }
      at(c, e.x, e.y, () => {
        const beat = 1 + Math.max(0, Math.sin(t * 8)) * 0.08;
        at(c, 0, 0, () => ink(c, round(0, 0, 25), open ? BLUE : BLACK), 0, beat, beat);
        for (const i of [0, 1, 2, 3])
          at(c, 0, 0, () => {
            c.translate(gap, gap);
            ink(c, P('M3 3H46A46 46 0 0 1 3 46Z'), i > 1 ? BLACK : mid());
          }, (i * Math.PI) / 2 + Math.PI / 4);
        ink(c, P(`M-42 ${-40 - gap}V${-68 - gap}L-28 ${-54 - gap}L-14 ${-72 - gap}L0 ${-54 - gap}L14 ${-72 - gap}L28 ${-54 - gap}L42 ${-68 - gap}V${-40 - gap}Z`), RED);
        if (open) over(c, round(0, 0, 10), WHITE);
        else {
          const hot = Math.max(e.overdrive ? 1 : 0, e.chargeAmt);
          for (const s of [-1, 1]) at(c, s * 19, -20 - gap * 0.5, () => { over(c, round(0, 0, 14), BLACK); eye(c, 0, 0, 11, Math.sin(t) * 0.7, 0.5, hot); });
          over(c, P('M-24 16H24L18 27L12 16L6 27L0 16L-6 27L-12 16L-18 27Z'), WHITE);
        }
      });
      for (let i = 0; i < e.maxHp; i++) ink(c, blockAt(e.x + (i - (e.maxHp - 1) / 2) * 17 - 6, e.y - 104, 12, 12), i < e.hp ? RED : BLACK);
    }),
  },
};

function blockAt(x: number, y: number, w: number, h: number): Path2D {
  const p = new Path2D();
  p.rect(x, y, w, h);
  reaches(p, x, y, w, h);
  return p;
}
