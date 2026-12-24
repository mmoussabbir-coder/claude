// What the walls of a set are made of: boards, brick, a clipped hedge, wallpaper… Each room of the first chapter has its
// own (scenes1.ts); the others keep the plain card of walls.ts. Only the faces change: what holds and what stops is the
// same everywhere, and its upper edge is always the brightest line.

import type { GameSimulation } from '../../simulation';
import { TILE_SIZE, type ZoneId } from '../../types';
import { hash, type Ctx } from './bake';
import { GELS, mix, rgba, type Gel } from './gels';
import { sceneOf, type Finish } from './scenes1';

const T = TILE_SIZE;

export const gelOfRoom = (id: string, zone: ZoneId): Gel => sceneOf(id)?.gel ?? GELS[zone];

/** The room a cell belongs to, or null between two rooms. */
export function roomAt(sim: GameSimulation, c: number, r: number): { id: string; zone: ZoneId } | null {
  const regs = sim.continuousRegions;
  if (!regs?.length) return { id: sim.level.id, zone: sim.level.zone };
  let near: (typeof regs)[number] | null = null;
  for (const g of regs) {
    if (c < g.localCol0 || c >= g.localCol0 + g.cols) continue;
    if (r >= g.localRow0 && r < g.localRow0 + g.rows) return g;
    // Above and below a room the wall goes on as it began.
    near = g;
  }
  return near;
}
export function gelAt(sim: GameSimulation, c: number, r: number): Gel {
  const g = roomAt(sim, c, r);
  return g ? gelOfRoom(g.id, g.zone) : GELS[sim.getZoneAtCell(c, r)];
}
export const finishAt = (sim: GameSimulation, c: number, r: number): Finish | null => {
  const g = roomAt(sim, c, r);
  return g ? (sceneOf(g.id)?.finish ?? null) : null;
};

const COLOUR: Record<Finish, readonly [string, string]> = {
  boards: ['#d8ab7c', '#c08e62'],
  hedge: ['#9fc587', '#7fae78'],
  brick: ['#dd9c7c', '#c98468'],
  stone: ['#e2d0b0', '#cdb898'],
  bark: ['#c79f7a', '#ad8562'],
  paper: ['#e8b694', '#d79a80'],
  panel: ['#cf9c70', '#b98458'],
  iron: ['#a9a4a8', '#8d888e'],
  tiles: ['#b9a6c4', '#a08cb0'],
  hull: ['#d6b388', '#bf9a70'],
  tent: ['#efe0bc', '#d8c090'],
};
const DARK = '#1c1220';

/** Paints a finish over the squares already clipped, between two corners given in cells. */
export function paintFinish(g: Ctx, kind: Finish, c0: number, r0: number, c1: number, r1: number): void {
  const [light, deep] = COLOUR[kind];
  const X0 = c0 * T;
  const Y0 = r0 * T;
  const X1 = c1 * T;
  const Y1 = r1 * T;
  const box = (x: number, y: number, w: number, h: number, c: string): void => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  const tone = (v: number): string => mix(light, deep, v);
  const line = (x0: number, y0: number, x1: number, y1: number, w: number, a: number, bend = 0): void => {
    g.strokeStyle = rgba(DARK, a);
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x0, y0);
    g.quadraticCurveTo((x0 + x1) / 2 + (y1 !== y0 ? bend : 0), (y0 + y1) / 2 + (x1 !== x0 ? bend : 0), x1, y1);
    g.stroke();
  };
  const lit = 'rgba(255,248,228,0.4)';
  g.lineCap = 'round';
  if (kind === 'boards' || kind === 'hull' || kind === 'bark') {
    // Boards: upright under the stage, lying along a hull. Each has its own tone, its grain, its nails.
    const flat = kind === 'hull';
    const wide = flat ? 32 : kind === 'bark' ? 64 : 128 / 3;
    const long = flat ? T * 5 : T * 4;
    const across = flat ? [Y0, Y1] : [X0, X1];
    const along = flat ? [X0, X1] : [Y0, Y1];
    for (let i = Math.floor(across[0] / wide); i * wide < across[1]; i++) {
      const off = hash(i, 3, 41) * long;
      for (let k = Math.floor((along[0] - off) / long) - 1; k * long + off < along[1]; k++) {
        const v = hash(i, k, 43);
        const a = i * wide;
        const b = k * long + off;
        if (flat) box(b, a, long, wide + 0.5, tone(v));
        else box(a, b, wide + 0.5, long, tone(v));
        for (let q = 0; q < 3; q++) {
          const s = a + wide * (0.22 + q * 0.27 + hash(i, k, 50 + q) * 0.1);
          const e = (hash(i, k, 60 + q) - 0.5) * 12;
          const f0 = b + long * hash(i, k, 70 + q) * 0.4;
          const f1 = b + long * (0.6 + hash(i, k, 80 + q) * 0.36);
          if (flat) line(f0, s, f1, s, 1.6, 0.16, e * 0.5);
          else line(s, f0, s, f1, kind === 'bark' ? 3.4 : 1.6, kind === 'bark' ? 0.24 : 0.16, e);
        }
        if (v > 0.74) {
          // A knot
          const kx = a + wide * 0.5;
          const ky = b + long * (0.3 + v * 0.3);
          g.strokeStyle = rgba(DARK, 0.3);
          g.lineWidth = 1.8;
          for (const r of [3, 7]) {
            g.beginPath();
            g.ellipse(flat ? ky : kx, flat ? kx : ky, flat ? r * 1.7 : r, flat ? r : r * 1.7, 0, 0, 7);
            g.stroke();
          }
        }
        if (flat) {
          box(b, a, 2.4, wide, rgba(DARK, 0.5));
          box(b + 2.4, a, 1.6, wide, lit);
        } else {
          box(a, b, wide, 2.4, rgba(DARK, 0.5));
          box(a, b + 2.4, wide, 1.6, lit);
        }
        g.fillStyle = rgba(DARK, 0.62);
        for (const [u, w] of [[0.24, 12], [0.76, 12], [0.24, long - 11], [0.76, long - 11]]) {
          g.beginPath();
          g.arc(flat ? b + w : a + wide * u, flat ? a + wide * u : b + w, 2.1, 0, 7);
          g.fill();
        }
      }
      if (flat) {
        box(X0, i * wide - 1.2, X1 - X0, 2.4, rgba(DARK, 0.42));
        box(X0, i * wide + 1.2, X1 - X0, 1.4, lit);
      } else {
        box(i * wide - 1.2, Y0, 2.4, Y1 - Y0, rgba(DARK, kind === 'bark' ? 0.3 : 0.42));
        box(i * wide + 1.2, Y0, 1.4, Y1 - Y0, lit);
      }
    }
    return;
  }
  if (kind === 'brick' || kind === 'stone') {
    const h = kind === 'brick' ? T / 3 : T;
    const w = kind === 'brick' ? T * 0.75 : T * 2;
    box(X0, Y0, X1 - X0, Y1 - Y0, mix(light, '#fff4dc', 0.55));
    for (let r = Math.floor(Y0 / h); r * h < Y1; r++) {
      const off = r % 2 ? w / 2 : 0;
      for (let k = Math.floor((X0 - off) / w); k * w + off < X1; k++) {
        const v = hash(k, r, 47);
        // Here and there the plaster still covers the bricks.
        if (kind === 'brick' && hash(Math.floor(k / 4), Math.floor(r / 5), 48) < 0.34 && hash(k, r, 49) < 0.86) continue;
        const x = k * w + off + 1.6 + (v - 0.5) * 1.6;
        const y = r * h + 1.6 + (hash(k, r, 51) - 0.5) * 1.4;
        g.fillStyle = tone(v);
        g.beginPath();
        g.roundRect(x, y, w - 3.4, h - 3.2, kind === 'brick' ? 2.5 : 6);
        g.fill();
        box(x + 2, y, w - 8, 1.6, lit);
        box(x + 2, y + h - 5.4, w - 8, 2.2, rgba(DARK, 0.26));
        if (kind === 'stone') {
          for (let q = 0; q < 3; q++) line(x + 12 + hash(k, r, 90 + q) * (w - 60), y + 14 + q * 15, x + 30 + hash(k, r, 90 + q) * (w - 60), y + 13 + q * 15, 1.8, 0.2, 3);
          if (v > 0.8) line(x + w * 0.3, y, x + w * 0.42, y + h * 0.6, 1.8, 0.32, 7);
        }
      }
    }
    return;
  }
  if (kind === 'hedge') {
    box(X0, Y0, X1 - X0, Y1 - Y0, mix(deep, DARK, 0.12));
    const s = 21.34;
    for (let r = Math.floor(Y0 / s) - 1; r * s < Y1 + s; r++) {
      for (let k = Math.floor(X0 / s) - 1; k * s < X1 + s; k++) {
        const v = hash(k, r, 53);
        const x = k * s + (r % 2 ? s / 2 : 0) + (hash(k, r, 54) - 0.5) * 9;
        const y = r * s + (hash(k, r, 55) - 0.5) * 9;
        g.save();
        g.translate(x, y);
        g.rotate((v - 0.5) * 2.4 - 0.7);
        for (const q of [-1, 1]) {
          g.save();
          g.rotate(q * 0.55);
          g.fillStyle = rgba(DARK, 0.22);
          g.beginPath();
          g.ellipse(9, 2.4, 10.5, 5, 0, 0, 7);
          g.fill();
          g.fillStyle = mix(light, v < 0.5 ? '#eef2b4' : deep, v < 0.5 ? 0.34 - v * 0.5 : v * 0.8);
          g.beginPath();
          g.moveTo(-1, 0);
          g.quadraticCurveTo(8, -6.4, 19, 0);
          g.quadraticCurveTo(8, 6.4, -1, 0);
          g.fill();
          g.strokeStyle = rgba(DARK, 0.24);
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(1, 0);
          g.lineTo(15, 0);
          g.stroke();
          g.restore();
        }
        g.restore();
      }
    }
    return;
  }
  if (kind === 'paper') {
    for (let k = Math.floor(X0 / 32); k * 32 < X1; k++) {
      box(k * 32, Y0, 32.5, Y1 - Y0, k % 2 ? tone(0.1) : tone(0.72));
      box(k * 32, Y0, 2, Y1 - Y0, 'rgba(255,240,206,0.34)');
      if (k % 2) for (let r = Math.floor(Y0 / 64); r * 64 < Y1; r++) {
        const x = k * 32 + 17;
        const y = r * 64 + (k % 4 === 1 ? 16 : 48);
        g.fillStyle = rgba('#b0584e', 0.55);
        g.beginPath();
        g.moveTo(x, y - 13);
        g.quadraticCurveTo(x + 12, y - 2, x, y + 13);
        g.quadraticCurveTo(x - 12, y - 2, x, y - 13);
        g.fill();
        line(x, y - 6, x, y + 18, 1.6, 0.3, 2);
      }
    }
    return;
  }
  if (kind === 'tent') {
    // Canvas in wide stripes, sewn; it never hangs quite straight.
    for (let k = Math.floor(X0 / 64); k * 64 < X1; k++) {
      const x = k * 64;
      const red = k & 1;
      const f = g.createLinearGradient(x, 0, x + 64, 0);
      f.addColorStop(0, red ? '#a84238' : tone(0.9));
      f.addColorStop(0.42, red ? '#cf5e4c' : mix(light, '#ffffff', 0.25));
      f.addColorStop(1, red ? '#9c3a34' : tone(1));
      g.fillStyle = f;
      g.fillRect(x, Y0, 64.5, Y1 - Y0);
      box(x - 1.4, Y0, 2.8, Y1 - Y0, rgba(DARK, 0.4));
      for (let y = Math.floor(Y0 / 16) * 16; y < Y1; y += 16) box(x + 4, y + 3, 1.8, 8, 'rgba(255,248,228,0.5)');
      for (let r = Math.floor(Y0 / 192); r * 192 < Y1; r++) line(x + 22 + hash(k, r, 63) * 20, r * 192 + 20, x + 22 + hash(k, r, 64) * 20, r * 192 + 150, 2, 0.13, (hash(k, r, 65) - 0.5) * 16);
    }
    return;
  }
  if (kind === 'panel') {
    const w = 128;
    for (let r = Math.floor(Y0 / w); r * w < Y1; r++) for (let k = Math.floor(X0 / w); k * w < X1; k++) {
      const x = k * w;
      const y = r * w;
      const v = hash(k, r, 57);
      box(x, y, w + 0.5, w + 0.5, tone(0.2 + v * 0.3));
      box(x, y, 2.4, w, rgba(DARK, 0.44));
      box(x, y, w, 2.4, rgba(DARK, 0.44));
      box(x + 2.4, y + 2.4, w - 2.4, 1.8, lit);
      // A raised field in a moulded frame
      box(x + 18, y + 18, w - 36, w - 36, rgba(DARK, 0.36));
      box(x + 21, y + 21, w - 40, w - 40, 'rgba(255,248,228,0.42)');
      box(x + 23, y + 23, w - 44, w - 44, tone(0.36 + v * 0.4));
      box(x + 34, y + 34, w - 68, w - 68, tone(v * 0.3));
      box(x + 34, y + w - 36, w - 68, 2.4, rgba(DARK, 0.34));
      box(x + 34, y + 34, w - 68, 2, lit);
      for (let q = 0; q < 3; q++) line(x + 42 + q * 18, y + 42, x + 44 + q * 18, y + w - 44, 1.4, 0.13, (v - 0.5) * 12);
    }
    return;
  }
  if (kind === 'iron') {
    for (let k = Math.floor(X0 / 32); k * 32 < X1; k++) {
      const x = k * 32;
      const f = g.createLinearGradient(x, 0, x + 32, 0);
      f.addColorStop(0, tone(1.0));
      f.addColorStop(0.34, mix(light, '#ffffff', 0.2));
      f.addColorStop(0.7, tone(0.8));
      f.addColorStop(1, mix(deep, DARK, 0.3));
      g.fillStyle = f;
      g.fillRect(x, Y0, 32.5, Y1 - Y0);
    }
    for (let r = Math.floor(Y0 / 256); r * 256 < Y1; r++) {
      const y = r * 256;
      box(X0, y, X1 - X0, 26, tone(0.9));
      box(X0, y, X1 - X0, 2, lit);
      box(X0, y + 24, X1 - X0, 3, rgba(DARK, 0.5));
      for (let k = Math.floor(X0 / 32); k * 32 < X1; k++) {
        g.fillStyle = rgba(DARK, 0.45);
        g.beginPath();
        g.arc(k * 32 + 17, y + 14.4, 4.4, 0, 7);
        g.fill();
        g.fillStyle = mix(light, '#ffffff', 0.3);
        g.beginPath();
        g.arc(k * 32 + 16, y + 13, 3.8, 0, 7);
        g.fill();
      }
      for (let k = Math.floor(X0 / 96); k * 96 < X1; k++) if (hash(k, r, 59) < 0.4) {
        // Rust runs from a rivet.
        const f = g.createLinearGradient(0, y + 26, 0, y + 150);
        f.addColorStop(0, 'rgba(176,92,52,0.42)');
        f.addColorStop(1, 'rgba(176,92,52,0)');
        g.fillStyle = f;
        g.fillRect(k * 96 + 11, y + 26, 11, 124);
      }
    }
    return;
  }
  // Tiles: rows of scales, laid from the gutter up.
  box(X0, Y0, X1 - X0, Y1 - Y0, mix(deep, DARK, 0.3));
  for (let r = Math.floor(Y1 / 21.34) + 1; r * 21.34 > Y0 - 40; r--) {
    for (let k = Math.floor(X0 / 32) - 1; k * 32 < X1 + 32; k++) {
      const x = k * 32 + (r % 2 ? 16 : 0);
      const y = r * 21.34 - 12;
      const v = hash(k, r, 61);
      g.fillStyle = rgba(DARK, 0.4);
      g.beginPath();
      g.roundRect(x + 0.4, y, 31.2, 34, [0, 0, 14, 14]);
      g.fill();
      g.fillStyle = v > 0.93 ? '#d69a86' : tone(v);
      g.beginPath();
      g.roundRect(x + 1.4, y - 2, 29.2, 33, [0, 0, 13, 13]);
      g.fill();
      box(x + 6, y + 27, 20, 1.6, 'rgba(255,248,240,0.26)');
    }
  }
}
