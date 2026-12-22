// Powers and devices on the stage (when and where: ../powers.ts). Everything is made of what the workshop has:
// bent brass wire, paper cut-outs with a dark edge, thread. Danger is the red lacquer of the spikes.

import type { Powers, Spot } from '../powers';
import { standIn } from './actor';
import type { Ctx } from './bake';
import { BRASS, BRASS_DARK, BRASS_LIGHT, BULB, INK } from './gels';

const TAU = Math.PI * 2;
const PAPER = '#f6ecd4';
const LACQUER = '#e2432f';
const LACQUER_LIGHT = '#ff8a6a';

/** Brass wire: a dark edge, the metal, a line of light on it. */
function wire(c: Ctx, path: () => void, w = 3, metal = BRASS, light = BRASS_LIGHT, dash?: number[]): void {
  c.save();
  c.lineCap = dash ? 'butt' : 'round';
  c.lineJoin = 'round';
  if (dash) c.setLineDash(dash);
  for (const [col, lw] of [[INK, w + 3], [metal, w], [light, w * 0.36]] as const) {
    if (lw <= 0.2) continue;
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.beginPath();
    path();
    c.stroke();
  }
  c.restore();
}
/** A piece of card, cut and edged. */
function card(c: Ctx, path: () => void, col = PAPER, edge = 2.6): void {
  c.save();
  c.lineJoin = 'round';
  c.beginPath();
  path();
  c.strokeStyle = INK;
  c.lineWidth = edge * 2;
  c.stroke();
  c.fillStyle = col;
  c.fill();
  c.restore();
}
/** Small card arrows threaded on a line from a to b. */
function arrows(c: Ctx, a: Spot, b: Spot, step: number, s: number, speed: number, skip: number, col: string): void {
  const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const ux = (b.x - a.x) / d;
  const uy = (b.y - a.y) / d;
  card(c, () => {
    for (let q = skip + (((speed % step) + step) % step); q < d - skip; q += step) {
      const x = a.x + ux * q;
      const y = a.y + uy * q;
      c.moveTo(x + ux * s, y + uy * s);
      c.lineTo(x - ux * s - uy * s * 0.9, y - uy * s + ux * s * 0.9);
      c.lineTo(x - ux * s * 0.4, y - uy * s * 0.4);
      c.lineTo(x - ux * s + uy * s * 0.9, y - uy * s - ux * s * 0.9);
      c.closePath();
    }
  }, col, 2);
}
function strand(c: Ctx, a: Spot, b: Spot, sag = 0, col = 'rgba(250,242,222,0.9)', w = 1.6): void {
  c.save();
  for (const [ink, lw] of [['rgba(23,21,26,0.55)', w + 2], [col, w]] as const) {
    c.strokeStyle = ink;
    c.lineWidth = lw;
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 + sag, b.x, b.y);
    c.stroke();
  }
  c.restore();
}

export const THEATRE_POWERS: Powers = {
  // A cut-out of her in card, hung by one thread.
  figure(c, x, y, facing, grav, time) {
    strand(c, { x, y: y - grav * 34 }, { x: x + 4, y: y - grav * 130 });
    c.save();
    c.translate(x, y);
    c.rotate(Math.sin(time * 1.6 + x) * 0.04);
    c.scale(facing, grav);
    standIn(c, INK, 1.09);
    standIn(c, PAPER, 1);
    c.restore();
  },
  clock(c, x, y, left, last, time) {
    card(c, () => c.arc(x, y, 14.5, 0, TAU), BRASS);
    c.fillStyle = last && Math.floor(time * 8) % 2 ? LACQUER : PAPER;
    c.beginPath();
    c.arc(x, y, 11.5, 0, TAU);
    c.fill();
    c.fillStyle = INK;
    c.beginPath();
    c.moveTo(x, y);
    c.arc(x, y, 11.5, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - left));
    c.fill();
  },
  key(c, x, y, label) {
    c.save();
    c.font = '22px "League Gothic", sans-serif';
    const w = Math.max(24, c.measureText(label).width + 16);
    c.fillStyle = INK;
    c.fillRect(x - w / 2 - 2, y - 14, w + 4, 28);
    c.fillStyle = '#efe5cf';
    c.fillRect(x - w / 2, y - 12, w, 24);
    c.fillStyle = INK;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(label, x, y + 1);
    c.restore();
  },
  invite(c, x, y, up, time) {
    // A sand glass on its stand.
    const cy = y + up * (10 + Math.sin(time * 3.2 + x) * 2);
    card(c, () => {
      c.moveTo(x - 8, cy - 11);
      c.lineTo(x + 8, cy - 11);
      c.lineTo(x + 1.6, cy);
      c.lineTo(x + 8, cy + 11);
      c.lineTo(x - 8, cy + 11);
      c.lineTo(x - 1.6, cy);
      c.closePath();
    }, PAPER, 2);
    c.fillStyle = BRASS;
    c.beginPath();
    c.moveTo(x - 7, cy + 11);
    c.lineTo(x + 7, cy + 11);
    c.lineTo(x, cy + 4);
    c.fill();
    for (const s of [-1, 1]) wire(c, () => {
      c.moveTo(x - 10, cy + s * 13);
      c.lineTo(x + 10, cy + s * 13);
    }, 3);
  },
  pair(c, a, b, held, time) {
    const mx = (a.x + b.x) / 2;
    const path = (up: number) => () => {
      c.moveTo(a.x, a.y);
      c.quadraticCurveTo(mx, Math.min(a.y, b.y) + up, b.x, b.y);
    };
    // Slack string until both are down, then a taut brass rod.
    if (held) wire(c, path(0), 4, BRASS, BULB);
    else strand(c, a, b, 30 + Math.sin(time * 2) * 4, PAPER, 2.4);
    for (const s of [a, b]) card(c, () => c.arc(s.x, s.y, 7, 0, TAU), held ? BULB : BRASS_DARK, 2.4);
  },
  track(c, x, y, r, a0, a1, at) {
    wire(c, () => c.arc(x, y, r, a0, a1), 2.4, BRASS_DARK, BRASS);
    wire(c, () => {
      c.moveTo(x, y);
      c.lineTo(at.x, at.y);
    }, 4.5);
    card(c, () => c.arc(x, y, 11, 0, TAU), BRASS);
    c.fillStyle = INK;
    c.beginPath();
    c.arc(x, y, 3.4, 0, TAU);
    c.fill();
  },
  slow(c, x, y, left) {
    // A brass dial round her; the pins fall in one after the other, and the hand shows where it is.
    wire(c, () => c.arc(x, y, 60, 0, TAU), 2.2, BRASS_DARK, BRASS);
    const at = -Math.PI / 2 + TAU * (1 - left);
    wire(c, () => {
      for (let i = 0; i < 12; i++) {
        const u = i / 12;
        if (u < 1 - left - 0.001) continue;
        const a = -Math.PI / 2 + u * TAU;
        c.moveTo(x + Math.cos(a) * 56, y + Math.sin(a) * 56);
        c.lineTo(x + Math.cos(a) * 67, y + Math.sin(a) * 67);
      }
    }, 4, BRASS_LIGHT, BULB);
    const [u, v] = [Math.cos(at), Math.sin(at)];
    card(c, () => {
      c.moveTo(x + u * 56, y + v * 56);
      c.lineTo(x + u * 73 - v * 7, y + v * 73 + u * 7);
      c.lineTo(x + u * 73 + v * 7, y + v * 73 - u * 7);
      c.closePath();
    }, BULB, 2);
  },
  slowed: (c, x, y, r, time) => wire(c, () => {
    const a = time * 0.5;
    for (let i = 0; i < 3; i++) {
      c.moveTo(x + Math.cos(a + i * 2.094) * r, y + Math.sin(a + i * 2.094) * r);
      c.arc(x, y, r, a + i * 2.094, a + i * 2.094 + 1.2);
    }
  }, 2.6),
  frozen(c, x, y, r) {
    // Icicles of tracing paper pinned round it.
    card(c, () => {
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU + 0.2;
        const l = 10 + ((i * 7) % 4) * 3;
        c.moveTo(x + Math.cos(a - 0.15) * r, y + Math.sin(a - 0.15) * r);
        c.lineTo(x + Math.cos(a) * (r + l), y + Math.sin(a) * (r + l));
        c.lineTo(x + Math.cos(a + 0.15) * r, y + Math.sin(a + 0.15) * r);
        c.lineTo(x + Math.cos(a) * (r - 5), y + Math.sin(a) * (r - 5));
        c.closePath();
      }
    }, '#e4eef0', 1.6);
  },
  spotted: (c, x, y, r, k) => wire(c, () => {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.39;
      const r0 = r + k * 18;
      c.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
      c.lineTo(x + Math.cos(a) * (r0 + 13 * (1 - k * 0.6)), y + Math.sin(a) * (r0 + 13 * (1 - k * 0.6)));
    }
  }, 4 * (1 - k * 0.6), LACQUER, LACQUER_LIGHT),
  told(c, x, y, time) {
    c.save();
    c.translate(x, y - 14);
    c.rotate(Math.sin(time * 9) * 0.12);
    strand(c, { x: 0, y: 0 }, { x: 0, y: -70 });
    card(c, () => c.roundRect(-9, 0, 18, 27, 3), LACQUER, 2.4);
    c.fillStyle = PAPER;
    c.font = '25px "League Gothic", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('!', 0, 14.5);
    c.restore();
  },
  relay(c, a, b, time) {
    strand(c, a, b, 0, LACQUER, 2.2);
    const k = (time * 1.8) % 1;
    card(c, () => c.arc(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, 5.5, 0, TAU), LACQUER, 2);
  },
  drag(c, a, b, strength, time) {
    strand(c, a, b, 0, LACQUER, 1.6 + strength * 1.6);
    arrows(c, a, b, 36, 7 + strength * 4, time * 190, 32, LACQUER);
  },
  sling(c, pts, ink) {
    // A paper streamer behind her.
    c.save();
    c.lineCap = 'round';
    for (const [col, more] of [[INK, 4], [ink ?? PAPER, 0]] as const) {
      c.strokeStyle = col;
      for (let i = 0; i < pts.length - 1; i++) {
        c.lineWidth = Math.max(1, 11 * (1 - i / (pts.length - 1))) + more;
        c.beginPath();
        c.moveTo(pts[i].x, pts[i].y);
        c.lineTo(pts[i + 1].x, pts[i + 1].y);
        c.stroke();
      }
    }
    c.restore();
  },
  shot(c, x, y, vx, vy, r) {
    // A lacquered dart.
    c.save();
    c.translate(x, y);
    c.rotate(Math.atan2(vy, vx));
    card(c, () => {
      c.moveTo(r * 1.7, 0);
      c.lineTo(-r * 0.4, -r);
      c.lineTo(-r * 3, -r * 0.5);
      c.lineTo(-r * 2.3, 0);
      c.lineTo(-r * 3, r * 0.5);
      c.lineTo(-r * 0.4, r);
      c.closePath();
    }, LACQUER, 2);
    c.fillStyle = LACQUER_LIGHT;
    c.beginPath();
    c.moveTo(r * 1.4, 0);
    c.lineTo(-r * 0.4, -r * 0.7);
    c.lineTo(-r * 2.6, -r * 0.3);
    c.fill();
    c.restore();
  },
  bolt(c, b) {
    c.save();
    c.translate(b.x, b.y);
    c.rotate(Math.atan2(b.vy, b.vx));
    wire(c, () => {
      c.moveTo(-34, 0);
      c.lineTo(6, 0);
    }, 3);
    card(c, () => {
      c.moveTo(18, 0);
      c.lineTo(2, -7);
      c.lineTo(5, 0);
      c.lineTo(2, 7);
      c.closePath();
    }, BULB, 2);
    c.restore();
  },
  wave(c, w) {
    if (w.floorOnly) {
      // The painted wave of every theatre, pushed along the boards. In lacquer.
      const d = w.dirX ?? 1;
      const p = (x: number, y: number): [number, number] => [w.x + d * x, w.y + y];
      card(c, () => {
        c.moveTo(...p(-34, 3));
        c.quadraticCurveTo(...p(-14, -8), ...p(-12, -26));
        c.quadraticCurveTo(...p(-6, -46), ...p(14, -40));
        c.quadraticCurveTo(...p(26, -36), ...p(22, -24));
        c.quadraticCurveTo(...p(14, -32), ...p(6, -26));
        c.quadraticCurveTo(...p(0, -14), ...p(14, 3));
        c.closePath();
      }, LACQUER, 2.6);
      c.strokeStyle = LACQUER_LIGHT;
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(...p(-22, -2));
      c.quadraticCurveTo(...p(-6, -10), ...p(-5, -24));
      c.quadraticCurveTo(...p(0, -36), ...p(13, -34));
      c.stroke();
      return;
    }
    // Hoops thrown open: they push. Red only if they cut.
    const k = Math.min(1, w.alpha);
    wire(c, () => c.arc(w.x, w.y, w.r, 0, TAU), 2 + 4 * k, w.lethal ? LACQUER : BRASS, w.lethal ? LACQUER_LIGHT : BRASS_LIGHT);
    if (w.r > 26) wire(c, () => c.arc(w.x, w.y, w.r - 13, 0, TAU), 1.6 * k, w.lethal ? LACQUER : BRASS_DARK, w.lethal ? LACQUER_LIGHT : BRASS);
  },
  thread: (c, a, b) => strand(c, a, b, 10),
  lock(c, x, y, k) {
    const t = Math.max(0, (k - 0.58) / 0.42);
    if (t < 1) wire(c, () => c.arc(x, y, 25 + t * 13, 0, TAU), 3.4 * (1 - t * 0.7), BRASS_LIGHT, BULB);
  },
  cold(c, x, y, r, flash) {
    // A hoop of frosted paper points, dropped round her and taken away.
    c.save();
    c.globalAlpha *= Math.min(1, flash * 2);
    wire(c, () => c.arc(x, y, r, 0, TAU), 3, '#e4eef0', '#ffffff');
    card(c, () => {
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * TAU;
        const l = 14 + ((i * 5) % 6) * 5;
        c.moveTo(x + Math.cos(a - 0.03) * r, y + Math.sin(a - 0.03) * r);
        c.lineTo(x + Math.cos(a) * (r - l), y + Math.sin(a) * (r - l));
        c.lineTo(x + Math.cos(a + 0.03) * r, y + Math.sin(a + 0.03) * r);
        c.closePath();
      }
    }, '#e4eef0', 1.6);
    c.restore();
  },
  thaw(c, x, y, left) {
    const n = Math.max(1, Math.ceil(left * 6));
    strand(c, { x, y: y - 6 }, { x, y: y - 80 });
    wire(c, () => {
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (i / 6) * TAU;
        const [u, v] = [Math.cos(a), Math.sin(a)];
        c.moveTo(x, y);
        c.lineTo(x + u * 15, y + v * 15);
        c.moveTo(x + u * 13 - v * 4.5, y + v * 13 + u * 4.5);
        c.lineTo(x + u * 8.5, y + v * 8.5);
        c.lineTo(x + u * 13 + v * 4.5, y + v * 13 - u * 4.5);
      }
    }, 2.6, Math.floor(left * 12) % 2 ? '#a9c3c8' : '#e4eef0', '#ffffff');
  },
  grind(c, x, y, grav, time) {
    const f = Math.floor(time * 16);
    wire(c, () => {
      for (let i = 0; i < 6; i++) {
        const a = Math.PI * (0.06 + (i / 5) * 0.88);
        const l = 10 + ((i * 3 + f * 2) % 4) * 6;
        const [u, v] = [Math.cos(a), grav * Math.sin(a) * 0.7];
        c.moveTo(x + u * 14, y + v * 6);
        c.lineTo(x + u * (14 + l), y + v * (6 + l));
      }
    }, 2.8, BRASS_LIGHT, BULB);
  },
  pogo(c, x, y, grav, k, ink) {
    c.save();
    c.translate(x, y - grav * 14);
    c.scale(1, grav);
    const r = 32 + k * 12;
    const w = 13 * (1 - k * 0.8);
    card(c, () => {
      c.arc(0, 0, r, 0.1 * Math.PI, 0.9 * Math.PI);
      c.quadraticCurveTo(0, r * 1.18 - w, Math.cos(0.1 * Math.PI) * r, Math.sin(0.1 * Math.PI) * r);
      c.closePath();
    }, ink ?? BULB, 2.4);
    c.restore();
  },
  slam(c, x, y, grav, time) {
    // Her strings let go: she drops like a sandbag.
    for (const i of [-1, 0, 1]) strand(c, { x: x + i * 12, y: y - grav * (i ? 34 : 42) }, { x: x + i * 14 + Math.sin(time * 40 + i) * 5, y: y - grav * (130 + (i ? 0 : 40)) }, 0, PAPER, 2.4);
    card(c, () => {
      c.moveTo(x - 22, y + grav * 32);
      c.lineTo(x + 22, y + grav * 32);
      c.lineTo(x, y + grav * 48);
      c.closePath();
    }, BRASS_LIGHT, 2.4);
  },
  slide(c, x, y, grav, time) {
    const f = Math.floor(time * 14);
    c.save();
    c.strokeStyle = 'rgba(255,248,230,0.85)';
    c.lineWidth = 2.2;
    c.beginPath();
    for (let i = 0; i < 3; i++) {
      const o = ((f * 5 + i * 7) % 5) - 2;
      c.moveTo(x + o, y - grav * (4 + i * 13));
      c.lineTo(x + o, y - grav * (13 + i * 13));
    }
    c.stroke();
    c.restore();
  },
  magnet(c, x, y, pull, to, time) {
    if (to) {
      strand(c, { x, y }, to, 0, PAPER, 1.6);
      const from = { x, y };
      arrows(c, pull ? to : from, pull ? from : to, 36, 8, time * 130, 36, BRASS_LIGHT);
      return;
    }
    const u = (time * 1.6) % 1;
    const r = pull ? 74 - u * 20 : 54 + u * 20;
    const s = Math.min(1, u * 5, (1 - u) * 4) * 9;
    card(c, () => {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.39;
        const f = pull ? -1 : 1;
        const [cx, cy, p, q] = [x + Math.cos(a) * r, y + Math.sin(a) * r, Math.cos(a) * f, Math.sin(a) * f];
        c.moveTo(cx + p * s, cy + q * s);
        c.lineTo(cx - p * s - q * s, cy - q * s + p * s);
        c.lineTo(cx - p * s * 0.3, cy - q * s * 0.3);
        c.lineTo(cx - p * s + q * s, cy - q * s - p * s);
        c.closePath();
      }
    }, BRASS_LIGHT, 2);
  },
  rope(c, a, b) {
    wire(c, () => {
      c.moveTo(a.x, a.y);
      c.lineTo(b.x, b.y);
    }, 4.4, '#b8955f', '#f0d9ac');
  },
  arrive(c, x, y, left) {
    // Let down from the flies: four taut threads and the hoop she stood in, going back up.
    for (const i of [-1.5, -0.5, 0.5, 1.5]) strand(c, { x: x + i * 13, y: y + 24 - (1 - left) * 220 }, { x: x + i * 7, y: y - 420 }, 0, PAPER, 1.6);
    wire(c, () => c.ellipse(x, y + 24 - (1 - left) * 220, 26, 7, 0, 0, TAU), 3);
  },
  splash(c, x, y, r, left) {
    // Paper drops flicked up on wires.
    card(c, () => {
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI * (0.14 + (i / 5) * 0.72);
        const q = r * (0.7 + (i % 2) * 0.4);
        const s = (4.5 + (i % 3) * 1.4) * left;
        const [cx, cy] = [x + Math.cos(a) * q, y + Math.sin(a) * q * 0.9];
        c.moveTo(cx + s, cy);
        c.arc(cx, cy, s, 0, Math.PI);
        c.lineTo(cx, cy - s * 2.2);
        c.closePath();
      }
    }, PAPER, 1.8 * left);
  },
  link(c, a, b, k) {
    strand(c, a, b, 14 * (1 - k), PAPER, 2);
    card(c, () => c.arc(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, 6.5, 0, TAU), BULB, 2);
  },
  warp(c, x, y, into, k) {
    const r = into ? 46 * (1 - k) + 5 : 9 + k * 46;
    wire(c, () => c.arc(x, y, r, 0, TAU), 4 * (1 - k * 0.6), BRASS_LIGHT, BULB);
    wire(c, () => c.arc(x, y, r * 0.6, 0, TAU), 2.4 * (1 - k * 0.6));
  },
  current(c, p, time) {
    // The filament of her bulb, running along the wire.
    const s = p.teslaSurf;
    if (!s) return;
    const f = Math.floor(time * 14);
    c.save();
    c.translate(p.x, p.y);
    c.rotate(Math.atan2(s.dirY, s.dirX));
    wire(c, () => {
      c.moveTo(-70, 0);
      for (let i = 1; i < 9; i++) c.lineTo(-70 + i * 8, ((i + f) % 2 ? 1 : -1) * (2 + i));
      c.lineTo(0, 0);
    }, 3, BULB, '#ffffff');
    card(c, () => c.arc(4, 0, 12, 0, TAU), BULB, 2.6);
    wire(c, () => {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + f * 0.7;
        c.moveTo(4 + Math.cos(a) * 20, Math.sin(a) * 20);
        c.lineTo(4 + Math.cos(a) * 28, Math.sin(a) * 28);
      }
    }, 2.2, BRASS_LIGHT, BULB);
    c.restore();
  },
  hurt(c, w, h, dx, _dy, k) {
    // A flat of red lacquer slides in from the wings, on the side it came from.
    const l = 92 * k;
    const x = dx < 0 ? 0 : w;
    const s = dx < 0 ? 1 : -1;
    card(c, () => {
      c.moveTo(x - s * 12, -12);
      c.lineTo(x + s * l, -12);
      for (let i = 0; i < 4; i++) c.quadraticCurveTo(x + s * l * 0.15, (h * (i + 0.5)) / 4, x + s * l, (h * (i + 1)) / 4 + (i === 3 ? 12 : 0));
      c.lineTo(x - s * 12, h + 12);
      c.closePath();
    }, LACQUER, 3);
  },
};
