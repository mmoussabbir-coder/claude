// Walls of the first four chapters (the zones that have a scenery of their own, see scenery.ts).
//
// A wall used to be a pile of identical bricks, as dark as what was behind it. Here a mass of rock or
// metal is one piece: lighter near its surface, dark at its heart, with drawings larger than a tile, and
// a trimmed top edge that says "you can stand here". Everything drawn over the edge of a wall is thin and
// harmless looking; what blocks Nova is exactly the bright outline.

import { TILE_SIZE as T, TileType, type ZoneId } from '../types';
import { coordHash } from './helpers';

type Ctx = CanvasRenderingContext2D;
type RGB = readonly [number, number, number];

interface Material {
  /** Colour just under the surface, and at the heart of the mass. */
  face: RGB;
  deep: RGB;
  /** Joints and cracks, and the light that catches their edge. */
  dark: string;
  light: string;
  /** The trimmed edge. */
  trim: string;
  lip: string;
  hang: string;
}

const MATERIALS: Partial<Record<ZoneId, Material>> = {
  0: { face: [64, 98, 140], deep: [24, 38, 62], dark: '#0e1a2e', light: '#86aed6', trim: '#6f9ecb', lip: '#e2f4ff', hang: '#1d3350' },
  1: { face: [82, 66, 142], deep: [34, 26, 66], dark: '#150f30', light: '#a893ee', trim: '#8f78dc', lip: '#e0d4ff', hang: '#2a2056' },
  3: { face: [96, 66, 66], deep: [42, 28, 32], dark: '#190f14', light: '#d39a78', trim: '#b9785a', lip: '#ffd9b0', hang: '#33201f' },
  4: { face: [66, 86, 136], deep: [27, 37, 68], dark: '#0f1530', light: '#93aae6', trim: '#7391d6', lip: '#dcecff', hang: '#1e2c54' },
};

export const terrainOf = (zone: ZoneId): Material | undefined => MATERIALS[zone];

const isMass = (tiles: number[][], c: number, r: number): boolean => {
  const t = tiles[r]?.[c];
  return t === undefined || t === TileType.SOLID || t === TileType.ICE || t === TileType.STICKY;
};

const REACH = 2.4;
/** Distance in tiles from a point (in tiles) to the open air, at most REACH. */
function depthAt(tiles: number[][], px: number, py: number): number {
  let best = REACH;
  const c0 = Math.floor(px);
  const r0 = Math.floor(py);
  for (let r = r0 - 2; r <= r0 + 2; r++) {
    for (let c = c0 - 2; c <= c0 + 2; c++) {
      if (isMass(tiles, c, r)) continue;
      const dx = Math.max(c - px, 0, px - c - 1);
      const dy = Math.max(r - py, 0, py - r - 1);
      const d = Math.hypot(dx, dy);
      if (d < best) best = d;
    }
  }
  return best;
}

let shade: { img: HTMLCanvasElement; g: Ctx; px: ImageData } | null = null;
const N = 6;

/** Fills a tile with the light of its mass, without any seam between tiles. */
function fillMass(ctx: Ctx, tiles: number[][], c: number, r: number, x: number, y: number, m: Material): void {
  if (!shade) {
    const img = document.createElement('canvas');
    img.width = img.height = N;
    const g = img.getContext('2d', { willReadFrequently: true })!;
    shade = { img, g, px: g.createImageData(N, N) };
  }
  const d = shade.px.data;
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const depth = depthAt(tiles, c + (i - 0.5) / 4, r + (j - 0.5) / 4) / REACH;
      const k = (1 - depth) * (1 - depth);
      const o = (j * N + i) * 4;
      for (let q = 0; q < 3; q++) d[o + q] = m.deep[q] + (m.face[q] - m.deep[q]) * k;
      d[o + 3] = 255;
    }
  }
  shade.g.putImageData(shade.px, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(shade.img, 1, 1, N - 2, N - 2, x, y, T, T);
}

/** Drawings larger than a tile: each tile paints its own part of the block of `bw`×`bh` tiles it belongs to. */
function block(ctx: Ctx, c: number, r: number, x: number, y: number, bw: number, bh: number, paint: (rnd: () => number, w: number, h: number) => void): void {
  const bc = Math.floor(c / bw);
  const br = Math.floor((r + (bc % 2 ? bh >> 1 : 0)) / bh);
  const top = br * bh - (bc % 2 ? bh >> 1 : 0);
  let s = (coordHash(bc, br) % 2147483646) + 1;
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  ctx.save();
  ctx.translate(x - (c - bc * bw) * T, y - (r - top) * T);
  paint(rnd, bw * T, bh * T);
  ctx.restore();
}

function rock(ctx: Ctx, m: Material, rnd: () => number, w: number, h: number): void {
  for (let i = 0; i < 3; i++) {
    let px = rnd() * w;
    let py = rnd() * h * 0.3 + (i * h) / 3;
    const pts: Array<[number, number]> = [[px, py]];
    for (let k = 0; k < 4; k++) pts.push([(px += (rnd() - 0.4) * 90), (py += 14 + rnd() * 50)]);
    for (const [col, off] of [[m.dark, 0], [m.light, 2.2]] as const) {
      ctx.strokeStyle = col;
      ctx.lineWidth = off ? 1.2 : 2.6;
      ctx.globalAlpha *= off ? 0.45 : 1;
      ctx.beginPath();
      pts.forEach(([a, b], k) => (k ? ctx.lineTo(a + off, b + off * 0.4) : ctx.moveTo(a + off, b + off * 0.4)));
      ctx.stroke();
      if (off) ctx.globalAlpha /= 0.45;
    }
  }
  // Facets that catch the light.
  ctx.fillStyle = m.light;
  const a = ctx.globalAlpha;
  for (let i = 0; i < 4; i++) {
    const px = rnd() * w * 0.8;
    const py = rnd() * h * 0.8;
    const s = 22 + rnd() * 46;
    ctx.globalAlpha = a * (0.07 + rnd() * 0.1);
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + s, py + s * 0.24);
    ctx.lineTo(px + s * 0.7, py + s * 0.9);
    ctx.lineTo(px + s * 0.1, py + s * 0.62);
    ctx.fill();
  }
  ctx.globalAlpha = a;
}

function plates(ctx: Ctx, m: Material, rnd: () => number, w: number, h: number, style: 'lab' | 'forge' | 'hull'): void {
  const a = ctx.globalAlpha;
  const line = (x0: number, y0: number, x1: number, y1: number) => {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  };
  ctx.strokeStyle = m.dark;
  ctx.lineWidth = 3;
  ctx.strokeRect(0, 0, w, h);
  const cut = Math.round((0.3 + rnd() * 0.4) * w);
  line(cut, 0, cut, h);
  ctx.strokeStyle = m.light;
  ctx.lineWidth = 1;
  ctx.globalAlpha = a * 0.4;
  line(2, 2.5, w - 2, 2.5);
  line(2.5, 2, 2.5, h - 2);
  line(cut + 2.5, 2, cut + 2.5, h - 2);
  ctx.globalAlpha = a;
  const pick = rnd();
  if (style === 'forge') {
    ctx.fillStyle = m.light;
    ctx.globalAlpha = a * 0.5;
    for (let x = 14; x < w; x += 32) for (const y of [11, h - 11]) ctx.fillRect(x - 2, y - 2, 4, 4);
    ctx.globalAlpha = a;
    if (pick < 0.45) {
      // A joint still warm.
      ctx.strokeStyle = '#ffab5e';
      ctx.lineWidth = 2.4;
      ctx.globalAlpha = a * 0.75;
      line(cut, h * 0.18, cut, h * 0.82);
      ctx.globalAlpha = a * 0.22;
      ctx.lineWidth = 9;
      line(cut, h * 0.18, cut, h * 0.82);
    } else if (pick < 0.8) {
      ctx.strokeStyle = m.dark;
      ctx.lineWidth = 5;
      line(12, 20, cut - 10, h - 20);
      line(cut - 10, 20, 12, h - 20);
    }
  } else {
    // A grille, a hatch or a lit window.
    const x0 = pick < 0.5 ? 18 : cut + 16;
    const pw = Math.min(84, (pick < 0.5 ? cut : w - cut) - 34);
    if (pw > 34) {
      if (rnd() < (style === 'hull' ? 0.42 : 0.22)) {
        ctx.fillStyle = m.dark;
        ctx.beginPath();
        ctx.roundRect(x0 - 4, h * 0.36 - 4, pw + 8, 30, 9);
        ctx.fill();
        ctx.fillStyle = style === 'hull' ? '#a9f0dc' : '#ffdca8';
        // Somebody forgot to turn some of them off.
        for (let x = x0; x + 12 <= x0 + pw; x += 19) {
          ctx.globalAlpha = a * (rnd() < 0.55 ? 0.75 : 0.16);
          ctx.fillRect(x, h * 0.36, 12, 22);
        }
      } else {
        ctx.fillStyle = m.dark;
        ctx.globalAlpha = a * 0.8;
        for (let y = 0; y < 5; y++) ctx.fillRect(x0, h * 0.32 + y * 11, pw, 5);
      }
    }
  }
  ctx.globalAlpha = a;
}

/** A solid cell. `sides` tells which neighbours are walls. */
export function drawTerrainSolid(
  ctx: Ctx,
  tiles: number[][],
  c: number,
  r: number,
  x: number,
  y: number,
  zone: ZoneId,
  sides: { n: boolean; e: boolean; s: boolean; w: boolean }
): void {
  const m = MATERIALS[zone]!;
  const { n, e, s, w } = sides;
  fillMass(ctx, tiles, c, r, x, y, m);

  const depth = depthAt(tiles, c + 0.5, r + 0.5) / REACH;
  ctx.save();
  ctx.globalAlpha = 0.8 - depth * 0.3;
  if (zone === 0) block(ctx, c, r, x, y, 4, 4, (rnd, bw, bh) => rock(ctx, m, rnd, bw, bh));
  else if (zone === 1) block(ctx, c, r, x, y, 4, 2, (rnd, bw, bh) => plates(ctx, m, rnd, bw, bh, 'lab'));
  else if (zone === 3) block(ctx, c, r, x, y, 3, 2, (rnd, bw, bh) => plates(ctx, m, rnd, bw, bh, 'forge'));
  else block(ctx, c, r, x, y, 5, 2, (rnd, bw, bh) => plates(ctx, m, rnd, bw, bh, 'hull'));
  ctx.restore();

  const h = coordHash(c, r);
  if (!e || !w) {
    ctx.fillStyle = m.trim;
    if (!w) ctx.fillRect(x, y, 4, T);
    if (!e) ctx.fillRect(x + T - 4, y, 4, T);
  }
  if (!s) {
    ctx.fillStyle = m.dark;
    ctx.fillRect(x, y + T - 9, T, 5);
    ctx.fillStyle = m.trim;
    ctx.fillRect(x, y + T - 4, T, 4);
  }
  if (n) return;
  if (zone === 0) {
    // Frost: a white crust running down the rock.
    ctx.fillStyle = '#a9d2f2';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + T, y);
    const at = (k: number) => 9 + (coordHash(c * 4 + k, r) % 9);
    ctx.lineTo(x + T, y + at(4));
    for (let k = 3; k >= 0; k--) ctx.quadraticCurveTo(x + (k + 0.5) * 16, y + at(k) + 9 * ((k + h) % 2), x + k * 16, y + at(k));
    ctx.fill();
  } else {
    ctx.fillStyle = m.trim;
    ctx.fillRect(x, y, T, 11);
    ctx.fillStyle = m.dark;
    ctx.fillRect(x, y + 11, T, 3);
    if (zone === 1) {
      ctx.fillStyle = c % 3 === 0 ? '#ffe3b4' : m.dark;
      ctx.globalAlpha = c % 3 === 0 ? 0.85 : 0.35;
      ctx.fillRect(x + 18, y + 5, 28, 3);
    } else if (zone === 3) {
      ctx.fillStyle = m.dark;
      ctx.globalAlpha = 0.6;
      for (const k of [10, 32, 54]) ctx.fillRect(x + k - 2, y + 5, 4, 4);
    } else {
      ctx.fillStyle = c % 4 === 0 ? '#a9f0dc' : m.dark;
      ctx.globalAlpha = c % 4 === 0 ? 0.9 : 0.35;
      ctx.fillRect(x + 8, y + 5, c % 4 === 0 ? 10 : 48, 3);
    }
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = m.lip;
  ctx.fillRect(x, y, T, 3);
}

/** Ice: one slab from top to bottom, not a stack of cubes. */
export function drawIce(ctx: Ctx, c: number, r: number, x: number, y: number, sides: { n: boolean; e: boolean; s: boolean; w: boolean }): void {
  const g = ctx.createLinearGradient(x, y, x + T, y);
  g.addColorStop(0, sides.w ? '#2f8fbe' : '#7fe0f8');
  g.addColorStop(0.35, '#3aa0cc');
  g.addColorStop(1, sides.e ? '#2f8fbe' : '#5cc4e8');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, T, T);
  block(ctx, c, r, x, y, 2, 4, (rnd, w, h) => {
    ctx.fillStyle = '#dffbff';
    ctx.strokeStyle = '#e6fdff';
    for (let i = 0; i < 6; i++) {
      const px = rnd() * w;
      const py = rnd() * h;
      const l = 26 + rnd() * 60;
      ctx.globalAlpha = 0.1 + rnd() * 0.12;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + l * 0.5, py - l);
      ctx.lineTo(px + l * 0.5 + 14, py - l);
      ctx.lineTo(px + 18, py);
      ctx.fill();
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + l * 0.34, py - l * 0.7);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  });
  ctx.fillStyle = '#b9f4ff';
  if (!sides.w) ctx.fillRect(x, y, 4, T);
  if (!sides.e) ctx.fillRect(x + T - 4, y, 4, T);
  if (!sides.s) ctx.fillRect(x, y + T - 4, T, 4);
  if (!sides.n) {
    ctx.fillStyle = '#eefdff';
    ctx.fillRect(x, y, T, 6);
  }
}

/** What hangs from a ceiling or lies on a floor, in the open cell next to it. */
export function drawTerrainDressing(ctx: Ctx, c: number, r: number, x: number, y: number, zone: ZoneId, solidAbove: boolean, solidBelow: boolean): void {
  const m = MATERIALS[zone]!;
  const h = coordHash(c * 3 + 1, r * 5 + 2);
  ctx.save();
  if (solidAbove && h % 5 < 2) {
    // A loop of cable, or a few loose ends.
    ctx.strokeStyle = m.hang;
    ctx.lineWidth = 3;
    ctx.beginPath();
    if (h % 5 === 0) {
      ctx.moveTo(x + 6, y - 2);
      ctx.quadraticCurveTo(x + 32, y + 26 + (h % 17), x + 58, y - 2);
    } else {
      for (let k = 0; k < 3; k++) {
        const px = x + 12 + k * 17 + (h >> k) % 7;
        ctx.moveTo(px, y - 2);
        ctx.quadraticCurveTo(px + 3, y + 8, px + ((h >> (k + 3)) % 7) - 3, y + 12 + ((h >> (k + 1)) % 20));
      }
    }
    ctx.stroke();
  }
  if (solidBelow && (h >> 4) % 6 === 0) {
    const by = y + T;
    ctx.fillStyle = m.hang;
    if (zone === 0) {
      for (const [dx, s] of [[14, 9], [27, 13], [44, 7]] as const) {
        ctx.beginPath();
        ctx.ellipse(x + dx + (h % 5), by, s, s * 0.7, 0, Math.PI, 0);
        ctx.fill();
      }
    } else {
      // A pipe elbow or a box, no taller than a boot.
      ctx.fillRect(x + 12, by - 11, 30, 11);
      ctx.fillRect(x + 16, by - 15, 9, 5);
      ctx.fillStyle = m.trim;
      ctx.fillRect(x + 12, by - 11, 30, 2);
    }
  }
  ctx.restore();
}
