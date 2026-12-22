// Powers and devices, printed (when and where: ../powers.ts). Flat offcuts with a white trap, never a glow nor a
// half-tone: blue gives her something, red kills, black only says how things are held.

import type { Powers, Spot } from '../powers';
import { BLACK, BLUE, inks, noticeFont, RED, WHITE, type Ctx } from './ink';
import { drawNova, STAND } from './nova';
import { ropeLine } from './things';
import { drawBullet, drawSlam } from './tiles';

const TAU = Math.PI * 2;

/** One piece cut out of paper, with its white edge. */
function cut(c: Ctx, ink: string, draw: () => void, trap = 3.5, edge = WHITE): void {
  c.save();
  c.lineJoin = 'miter';
  c.miterLimit = 3;
  c.beginPath();
  draw();
  c.strokeStyle = edge;
  c.lineWidth = trap * 2;
  c.stroke();
  c.fillStyle = ink;
  c.fill();
  c.restore();
}
/** A ring sector, closed. */
function sector(c: Ctx, x: number, y: number, r0: number, r1: number, a0: number, a1: number): void {
  c.moveTo(x + Math.cos(a0) * r1, y + Math.sin(a0) * r1);
  c.arc(x, y, r1, a0, a1);
  c.arc(x, y, r0, a1, a0, true);
  c.closePath();
}
/** A band ring in one ink between two white hairlines. */
function band(c: Ctx, x: number, y: number, r: number, w: number, ink: string, trap = 3): void {
  c.save();
  for (const [col, lw] of [[WHITE, w + trap * 2], [ink, w]] as const) {
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.beginPath();
    c.arc(x, y, Math.max(1, r), 0, TAU);
    c.stroke();
  }
  c.restore();
}
/** Arrow heads, all alike, moved along from a to b. */
function heads(c: Ctx, a: Spot, b: Spot, step: number, s: number, speed: number, skip: number): void {
  const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const ux = (b.x - a.x) / d;
  const uy = (b.y - a.y) / d;
  for (let q = skip + (((speed % step) + step) % step); q < d - skip; q += step) {
    const x = a.x + ux * q;
    const y = a.y + uy * q;
    c.moveTo(x + ux * s * 1.1, y + uy * s * 1.1);
    c.lineTo(x - ux * s - uy * s * 0.9, y - uy * s + ux * s * 0.9);
    c.lineTo(x - ux * s * 0.3, y - uy * s * 0.3);
    c.lineTo(x - ux * s + uy * s * 0.9, y - uy * s - ux * s * 0.9);
    c.closePath();
  }
}
/** Square stitches from a to b. */
function stitches(c: Ctx, a: Spot, b: Spot, step: number, s: number, speed: number, skip: number): void {
  const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const ux = ((b.x - a.x) / d) * s;
  const uy = ((b.y - a.y) / d) * s;
  for (let q = skip + (((speed % step) + step) % step); q < d - skip; q += step) {
    const x = a.x + (ux / s) * q;
    const y = a.y + (uy / s) * q;
    c.moveTo(x + ux - uy * 0.5, y + uy + ux * 0.5);
    c.lineTo(x + ux + uy * 0.5, y + uy - ux * 0.5);
    c.lineTo(x - ux + uy * 0.5, y - uy - ux * 0.5);
    c.lineTo(x - ux - uy * 0.5, y - uy + ux * 0.5);
    c.closePath();
  }
}

export const AFFICHE_POWERS: Powers = {
  // Only her blue plate was printed.
  figure: (c, x, y, facing, grav) => drawNova(c, { ...STAND, gx: 0 }, x, y, facing, grav, { flat: BLUE }),
  clock(c, x, y, left, last, time) {
    const ink = last && Math.floor(time * 8) % 2 ? WHITE : BLACK;
    cut(c, ink, () => c.arc(x, y, 15, 0, TAU), 3, ink === WHITE ? BLACK : WHITE);
    c.fillStyle = ink === WHITE ? BLACK : WHITE;
    c.beginPath();
    c.moveTo(x, y);
    c.arc(x, y, 11, -Math.PI / 2 + TAU * (1 - left), Math.PI * 1.5);
    c.fill();
  },
  key(c, x, y, label) {
    c.font = noticeFont(14);
    const w = Math.max(24, c.measureText(label).width + 16);
    c.fillStyle = WHITE;
    c.fillRect(x - w / 2 - 3, y - 14, w + 6, 28);
    c.fillStyle = BLACK;
    c.fillRect(x - w / 2, y - 11, w, 22);
    c.fillStyle = WHITE;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(label, x, y + 1);
  },
  invite(c, x, y, up, time) {
    const cy = y + up * (8 + Math.sin(time * 3.2 + x) * 3);
    cut(c, BLUE, () => {
      c.moveTo(x - 11, cy - 13);
      c.lineTo(x + 11, cy - 13);
      c.lineTo(x + 2, cy);
      c.lineTo(x + 11, cy + 13);
      c.lineTo(x - 11, cy + 13);
      c.lineTo(x - 2, cy);
      c.closePath();
    });
  },
  pair(c, a, b, held, time) {
    const k = inks();
    const mx = (a.x + b.x) / 2;
    const my = Math.min(a.y, b.y) - 40;
    c.save();
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.quadraticCurveTo(mx, my, b.x, b.y);
    c.strokeStyle = WHITE;
    c.lineWidth = 9;
    c.stroke();
    if (!held) {
      c.setLineDash([12, 9]);
      c.lineDashOffset = -Math.floor(time * 4) * 5;
    }
    c.strokeStyle = held ? BLUE : k.key;
    c.lineWidth = held ? 5 : 4;
    c.stroke();
    c.restore();
    for (const s of [a, b]) cut(c, held ? BLUE : BLACK, () => {
      c.arc(s.x, s.y, 10, 0, TAU);
      c.arc(s.x, s.y, held ? 0.1 : 4.5, 0, TAU, true);
    }, 3);
  },
  track(c, x, y, r, a0, a1, at) {
    const k = inks();
    c.save();
    c.strokeStyle = k.key;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(x, y, r, a0, a1);
    c.stroke();
    // The arm is a flat bar drilled at both ends.
    c.strokeStyle = k.key;
    c.lineWidth = 9;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(at.x, at.y);
    c.stroke();
    c.fillStyle = k.key;
    c.beginPath();
    c.arc(x, y, 15, 0, TAU);
    c.arc(x, y, 5.5, 0, TAU, true);
    c.fill();
    c.restore();
  },
  slow(c, x, y, left) {
    // A dial of twelve blocks; the spent ones are holes.
    const n = 12;
    for (const on of [false, true]) cut(c, on ? BLUE : BLACK, () => {
      for (let i = 0; i < n; i++) {
        if (i / n >= 1 - left - 0.001 !== on) continue;
        const a = -Math.PI / 2 + (i / n) * TAU;
        sector(c, x, y, on ? 56 : 60, on ? 67 : 63, a + 0.09, a + TAU / n - 0.09);
      }
    }, on ? 3 : 1.5);
  },
  slowed(c, x, y, r, time) {
    const a = Math.floor(time * 3) * 0.26;
    cut(c, BLUE, () => {
      for (let i = 0; i < 4; i++) sector(c, x, y, r - 3, r + 4, a + i * 1.571, a + i * 1.571 + 0.75);
    }, 2.5);
  },
  frozen(c, x, y, r) {
    c.save();
    c.strokeStyle = WHITE;
    c.lineWidth = 7;
    c.lineJoin = 'miter';
    c.beginPath();
    for (let i = 0; i < 6; i++) c.lineTo(x + Math.cos((i * Math.PI) / 3) * (r + 3), y + Math.sin((i * Math.PI) / 3) * (r + 3));
    c.closePath();
    c.stroke();
    c.restore();
  },
  spotted(c, x, y, r, k) {
    // A crown of red teeth that opens.
    cut(c, RED, () => {
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU;
        const r0 = r + k * 18;
        const l = 15 * (1 - k * 0.7);
        const w = 0.16;
        c.moveTo(x + Math.cos(a - w) * r0, y + Math.sin(a - w) * r0);
        c.lineTo(x + Math.cos(a) * (r0 + l), y + Math.sin(a) * (r0 + l));
        c.lineTo(x + Math.cos(a + w) * r0, y + Math.sin(a + w) * r0);
        c.closePath();
      }
    }, 2.5);
  },
  told(c, x, y) {
    cut(c, RED, () => {
      c.moveTo(x - 12, y - 14);
      c.lineTo(x + 12, y - 14);
      c.lineTo(x + 12, y + 8);
      c.lineTo(x, y + 17);
      c.lineTo(x - 12, y + 8);
      c.closePath();
    }, 3);
    c.fillStyle = WHITE;
    c.font = noticeFont(20);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('!', x, y - 1);
  },
  relay: (c, a, b, time) => cut(c, RED, () => stitches(c, a, b, 26, 7, Math.floor(time * 12) * 9, 26), 2.5),
  drag(c, a, b, strength, time) {
    cut(c, RED, () => heads(c, a, b, 34, 8 + strength * 5, time * 190, 32), 2.5);
  },
  sling(c, pts, ink) {
    const n = pts.length - 1;
    const side = (s: number, i: number): [number, number] => {
      const p = pts[i];
      const q = pts[Math.min(n, i + 1)];
      const o = pts[Math.max(0, i - 1)];
      const d = Math.hypot(o.x - q.x, o.y - q.y) || 1;
      const w = 9 * (1 - i / n) * s;
      return [p.x + ((o.y - q.y) / d) * w, p.y - ((o.x - q.x) / d) * w];
    };
    cut(c, ink ?? BLUE, () => {
      for (let i = 0; i <= n; i++) c.lineTo(...side(1, i));
      for (let i = n; i >= 0; i--) c.lineTo(...side(-1, i));
      c.closePath();
    });
  },
  shot: drawBullet,
  bolt(c, b) {
    c.save();
    c.translate(b.x, b.y);
    c.rotate(Math.atan2(b.vy, b.vx));
    cut(c, BLUE, () => {
      c.moveTo(16, 0);
      c.lineTo(3, -8);
      c.lineTo(3, -3.5);
      c.lineTo(-18, -3.5);
      c.lineTo(-18, 3.5);
      c.lineTo(3, 3.5);
      c.lineTo(3, 8);
      c.closePath();
    }, 3);
    for (const [q, r] of [[-28, 3.4], [-38, 2.4]] as const) cut(c, BLUE, () => c.arc(q, 0, r, 0, TAU), 2.5);
    c.restore();
  },
  wave(c, w) {
    if (w.floorOnly) {
      // A saw blade half sunk in the floor.
      const d = w.dirX ?? 1;
      cut(c, RED, () => {
        c.moveTo(w.x - d * 34, w.y + 2);
        for (let i = 0; i <= 8; i++) {
          const a = Math.PI - (i / 8) * Math.PI;
          const r = i % 2 ? 40 : 28;
          c.lineTo(w.x + d * (Math.cos(a) * r * 0.8 - 6), w.y - Math.sin(a) * r);
        }
        c.lineTo(w.x + d * 18, w.y + 2);
        c.closePath();
      }, 3);
      return;
    }
    band(c, w.x, w.y, w.r, 3 + 7 * Math.min(1, w.alpha), w.lethal ? RED : BLACK);
  },
  thread(c, a, b) {
    cut(c, BLUE, () => stitches(c, a, b, 15, 3.6, 0, 20), 2.5);
  },
  lock(c, x, y, k) {
    const t = Math.max(0, (k - 0.58) / 0.42);
    if (t < 1) band(c, x, y, 25 + t * 15, 6 * (1 - t * 0.7), BLUE);
  },
  // The whole reach is drawn as long as the cold lasts (see drawCold): the press itself needs no more.
  cold: () => undefined,
  thaw(c, x, y, left) {
    const n = Math.max(1, Math.ceil(left * 6));
    cut(c, Math.floor(left * 12) % 2 ? BLACK : BLUE, () => {
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (i / 6) * TAU;
        const [u, v] = [Math.cos(a), Math.sin(a)];
        c.moveTo(x + u * 3 - v * 2.6, y + v * 3 + u * 2.6);
        c.lineTo(x + u * 16 - v * 2.6, y + v * 16 + u * 2.6);
        c.lineTo(x + u * 16 + v * 2.6, y + v * 16 - u * 2.6);
        c.lineTo(x + u * 3 + v * 2.6, y + v * 3 - u * 2.6);
        c.closePath();
      }
    }, 3);
  },
  grind(c, x, y, grav, time) {
    const f = Math.floor(time * 16);
    cut(c, BLUE, () => {
      for (let i = 0; i < 6; i++) {
        const a = Math.PI * (0.06 + (i / 5) * 0.88);
        const l = 12 + ((i * 3 + f * 2) % 4) * 6;
        const [u, v] = [Math.cos(a), grav * Math.sin(a) * 0.7];
        c.moveTo(x + u * 14 - v * 3.4, y + v * 6 + u * 3.4);
        c.lineTo(x + u * (16 + l), y + v * (8 + l));
        c.lineTo(x + u * 14 + v * 3.4, y + v * 6 - u * 3.4);
        c.closePath();
      }
    }, 2.5);
  },
  pogo(c, x, y, grav, k, ink) {
    c.save();
    c.translate(x, y - grav * 14);
    c.scale(1, grav);
    const r = 32 + k * 12;
    const w = 13 * (1 - k * 0.8);
    cut(c, ink ?? BLUE, () => {
      // A crescent: a disc with another, higher disc cut out of it.
      c.arc(0, 0, r, 0.1 * Math.PI, 0.9 * Math.PI);
      c.quadraticCurveTo(0, r * 1.18 - w, Math.cos(0.1 * Math.PI) * r, Math.sin(0.1 * Math.PI) * r);
      c.closePath();
    }, 3);
    c.restore();
  },
  slam(c, x, y, grav) {
    drawSlam(c, x, y, grav);
    cut(c, BLUE, () => {
      c.moveTo(x - 24, y + grav * 30);
      c.lineTo(x + 24, y + grav * 30);
      c.lineTo(x, y + grav * 46);
      c.closePath();
    }, 3);
  },
  slide(c, x, y, grav, time) {
    const f = Math.floor(time * 12) % 3;
    cut(c, inks().key, () => {
      for (let i = 0; i < 3; i++) c.rect(x - 2.5, y - grav * (2 + ((i + f / 3) * 15)) - 4.5, 5, 9);
    }, 1.5);
  },
  magnet(c, x, y, pull, to, time) {
    if (to) {
      cut(c, BLUE, () => (pull ? heads(c, to, { x, y }, 32, 9, time * 130, 36) : heads(c, { x, y }, to, 32, 9, time * 130, 36)));
      return;
    }
    const u = (time * 1.6) % 1;
    const r = pull ? 74 - u * 20 : 54 + u * 20;
    const s = Math.min(1, u * 5, (1 - u) * 4) * 10;
    cut(c, BLUE, () => {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.39;
        const f = pull ? -1 : 1;
        const [cx, cy, u1, v1] = [x + Math.cos(a) * r, y + Math.sin(a) * r, Math.cos(a) * f, Math.sin(a) * f];
        c.moveTo(cx + u1 * s * 1.1, cy + v1 * s * 1.1);
        c.lineTo(cx - u1 * s - v1 * s * 0.9, cy - v1 * s + u1 * s * 0.9);
        c.lineTo(cx - u1 * s * 0.3, cy - v1 * s * 0.3);
        c.lineTo(cx - u1 * s + v1 * s * 0.9, cy - v1 * s - u1 * s * 0.9);
        c.closePath();
      }
    }, 3);
  },
  rope: (c, a, b) => ropeLine(c, [[a.x, a.y], [b.x, b.y]], 8, WHITE, BLACK),
  arrive(c, x, y, left) {
    // The bars of a press coming down on her place.
    const w = 34 * left;
    cut(c, BLUE, () => {
      c.rect(x - w / 2, y - 300, w, 256);
      c.rect(x - 36, y + 25, 72 * left, 5);
      c.rect(x + 36 - 72 * left, y + 25, 72 * left, 5);
    }, 3 * left);
  },
  splash(c, x, y, r, left) {
    const n = 7;
    cut(c, WHITE, () => {
      for (let i = 0; i < n; i++) {
        const a = -Math.PI * (0.12 + (i / (n - 1)) * 0.76);
        const q = r * (0.75 + (i % 2) * 0.35);
        const s = (5 + (i % 3) * 1.6) * left;
        c.moveTo(x + Math.cos(a) * q + s, y + Math.sin(a) * q * 0.9);
        c.arc(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.9, s, 0, TAU);
      }
    }, 2 * left, inks().key);
  },
  link(c, a, b, k) {
    const at = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
    cut(c, BLACK, () => stitches(c, a, at, 17, 4, 0, 12), 2.5);
    cut(c, BLUE, () => c.arc(at.x, at.y, 8, 0, TAU), 3);
  },
  warp(c, x, y, into, k) {
    const r = into ? 46 * (1 - k) + 4 : 8 + k * 46;
    band(c, x, y, r, 8 * (1 - k * 0.7), BLUE);
    if (r > 20) band(c, x, y, r * 0.55, 5 * (1 - k * 0.7), BLACK, 2);
  },
  current(c, p, time) {
    // A blue bolt, bent another way ten times a second.
    const s = p.teslaSurf;
    if (!s) return;
    const f = Math.floor(time * 12);
    c.save();
    c.translate(p.x, p.y);
    c.rotate(Math.atan2(s.dirY, s.dirX));
    const o = f % 2 ? 1 : -1;
    cut(c, BLUE, () => {
      c.moveTo(30, 0);
      c.lineTo(4, -17 * o);
      c.lineTo(8, -4 * o);
      c.lineTo(-30, -11 * o);
      c.lineTo(-24, -1 * o);
      c.lineTo(-74, 0);
      c.lineTo(-18, 13 * o);
      c.lineTo(-20, 4 * o);
      c.lineTo(8, 14 * o);
      c.closePath();
    }, 4);
    c.fillStyle = WHITE;
    c.beginPath();
    c.arc(4, -1, 5.5, 0, TAU);
    c.fill();
    c.restore();
  },
  hurt(c, w, h, dx, _dy, k) {
    // The teeth that kill, along the edge it came from.
    const n = 9;
    const l = 78 * k;
    const x = dx < 0 ? 0 : w;
    const s = dx < 0 ? 1 : -1;
    cut(c, RED, () => {
      c.moveTo(x - s * 10, -10);
      for (let i = 0; i < n; i++) {
        c.lineTo(x + s * 8 * k, (h * i) / n);
        c.lineTo(x + s * l, (h * (i + 0.5)) / n);
      }
      c.lineTo(x + s * 8 * k, h);
      c.lineTo(x - s * 10, h + 10);
      c.closePath();
    }, 5 * k);
  },
};
