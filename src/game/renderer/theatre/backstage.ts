// The other side of the set (see ../faces). Nova has gone round the boards: behind them there is no more painted
// sky, there is the house. Balconies, lamps, and a public cut out of card that has been watching all along; between
// it and her, the backs of the flats, the ropes and the sandbags. Same generators, same sizes as set.ts.

import { letGo } from '../memory';
import type { GameSimulation } from '../../simulation';
import { blurred, canvas, fibreOver, getDensity, hash, rng, type Ctx } from './bake';
import { BRASS, BRASS_DARK, BRASS_LIGHT, BULB, INK, mix, rgba, type Gel } from './gels';
import { flat, settle, strings, type SetPicture } from './set';
import { isCard } from './walls';
import { drawSitter, sitterAt } from '../audience';
import { TILE_SIZE } from '../../types';

const T = TILE_SIZE;
const PINE = '#d9b483';
const KRAFT = '#b98d5f';

const backs = new WeakMap<Gel, Gel>();
/** The same chapter lit by what comes from the house: night blue, and raw wood where there was white card. */
export function backGel(gel: Gel): Gel {
  let b = backs.get(gel);
  if (!b) {
    b = { ...gel, skyDark: '#0b1426', skyGlow: '#d9b06a', flats: ['#7385b4', '#465680', '#263253'], shade: '#070d1b', card: '#d2a878', cardShade: '#86603f', dim: '#aeb2c8', key: gel.key };
    backs.set(gel, b);
  }
  return b;
}
export const gelBetween = (a: Gel, b: Gel, u: number): Gel =>
  u <= 0 ? a : u >= 1 ? b : { ...a, shade: mix(a.shade, b.shade, u), card: mix(a.card, b.card, u), cardShade: mix(a.cardShade, b.cardShade, u), dim: mix(a.dim, b.dim, u), skyDark: mix(a.skyDark, b.skyDark, u), skyGlow: mix(a.skyGlow, b.skyGlow, u) };

/* --------------------------------------------------------------- the house */

function lamp(g: Ctx, x: number, y: number, r: number): void {
  const gr = g.createRadialGradient(x, y, 0, x, y, r * 7);
  gr.addColorStop(0, 'rgba(255,214,140,0.62)');
  gr.addColorStop(0.3, 'rgba(255,190,110,0.2)');
  gr.addColorStop(1, 'rgba(255,170,90,0)');
  g.fillStyle = gr;
  g.fillRect(x - r * 7, y - r * 7, r * 14, r * 14);
  g.fillStyle = BULB;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
}

/**
 * The house is one picture, that repeats itself: she can walk from room to room, or climb as high as she likes, and it
 * never stops at the wall of a room. Its size, and a margin all round where it goes on (the edges of a blur are not drawn).
 */
export const HOUSE = { w: 2640, h: 1120 } as const;
export const RIGGING = { w: 3600, h: 1560 } as const;
export const MARGIN = 24;
/** Draws at x, and again wherever the picture meets itself. */
function around(size: number, x: number, reach: number, draw: (x: number) => void): void {
  for (const q of [x - size, x, x + size]) if (q > -MARGIN - reach && q < size + MARGIN + reach) draw(q);
}

function* house(g: Ctx, gel: Gel): Generator<void> {
  const { w: W, h: H } = HOUSE;
  const night = gel.skyDark;
  const TIERS = 4;
  const tall = H / TIERS;
  const s = 1.02;
  const step = 330;
  const front = 72;
  const x0 = -MARGIN;
  const wide = W + MARGIN * 2;
  // One sheet for the whole house, fine enough for the nearest row.
  const px = Math.min(1.1, 0.36 * 1.2 * getDensity());
  for (let n = -1; n <= TIERS; n++) {
    const t = (n + TIERS) % TIERS;
    const y = n * tall + tall * 0.68;
    const rnd = rng(911 + t * 57);
    const dark = g.createLinearGradient(0, y - tall + front, 0, y + 10);
    dark.addColorStop(0, '#0a1122');
    dark.addColorStop(0.7, '#243158');
    dark.addColorStop(1, '#1a2444');
    g.fillStyle = dark;
    g.fillRect(x0, y - tall + front - 4, wide, tall + 14);
    // the dark of the boxes, with arches
    for (let x = step / 2; x < W; x += step) around(W, x, step, (q) => {
      g.fillStyle = rgba('#050914', 0.75);
      g.beginPath();
      g.moveTo(q - step * 0.45, y + 10);
      g.lineTo(q - step * 0.45, y - 78);
      g.quadraticCurveTo(q - step * 0.45, y - 164, q, y - 164);
      g.quadraticCurveTo(q + step * 0.45, y - 164, q + step * 0.45, y - 78);
      g.lineTo(q + step * 0.45, y + 10);
      g.fill();
      g.strokeStyle = rgba(BRASS, 0.42);
      g.lineWidth = 4;
      g.stroke();
    });
    yield;
    let seat = t * 11 + 3;
    for (const row of [1, 0]) {
      for (let x = 20 + rnd() * 30; x < W - 24; x += (52 + rnd() * 34) * s) {
        if (rnd() < 0.16) continue;
        const o = { px, lean: (rnd() - 0.5) * 0.12, flip: rnd() < 0.5, dark: 0.04 + row * 0.14, night };
        const up = (20 + row * 32 + rnd() * 9) * s;
        const who = sitterAt(t * 3 + row, seat++);
        around(W, x, 90, (q) => drawSitter(g, who, q, y - up, s, o));
        // Each new face is painted the first time it is seen: a few per step.
        if (seat % 4 === 0) yield;
      }
      yield;
    }
    flat(g, (c) => c.rect(x0 - 40, y, wide + 80, front), [x0 - 40, y, wide + 80, front], { face: mix(gel.flats[1], gel.flats[0], 0.3), low: gel.flats[2], thick: [0, 6], shadow: [0, 46, 34, 0.7], brush: 0.6 }, gel.shade);
    // gilding: two rules, and a festoon from lamp to lamp
    for (const [up, w, a] of [[5, 6, 0.95], [front - 12, 3, 0.6]] as const) {
      g.fillStyle = rgba(mix(BRASS, night, 0.08), a);
      g.fillRect(x0, y + up - w / 2, wide, w);
    }
    g.strokeStyle = rgba(mix(BRASS, night, 0.1), 0.75);
    g.lineWidth = 3.4;
    g.beginPath();
    for (let x = -step; x < W + step; x += step / 2) {
      g.moveTo(x, y + 18);
      g.quadraticCurveTo(x + step / 4, y + 62, x + step / 2, y + 18);
    }
    g.stroke();
    for (let x = -step; x < W + step; x += step / 2) lamp(g, x, y + 14, 5.4);
    yield;
  }
}

/* --------------------------------------------------------- what hangs behind the flats */

/** The back of a flat: canvas on a frame of pine, a cross rail, one brace, its number. */
function backOfFlat(g: Ctx, x: number, y: number, w: number, h: number, no: number, gel: Gel, top: number, rnd: () => number): void {
  strings(g, [[x + w * 0.14, y], [x + w * 0.86, y]], top, rgba('#c9ad7c', 0.8), 3);
  flat(g, (c) => c.rect(x, y, w, h), [x, y, w, h], { face: mix(KRAFT, gel.shade, 0.56), low: mix(KRAFT, gel.shade, 0.76), thick: [6, 5], shadow: [46, 60, 30, 0.6], brush: 1.4 }, gel.shade);
  const b = 24;
  const wood = (px: number, py: number, pw: number, ph: number) =>
    flat(g, (c) => c.rect(px, py, pw, ph), [px, py, pw, ph], { face: mix(PINE, gel.shade, 0.42), low: mix(PINE, gel.shade, 0.6), thick: [2, 3], shadow: [8, 10, 8, 0.5], brush: 0.4 }, gel.shade);
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.save();
  const up = rnd() < 0.5;
  const a = Math.atan2(h * 0.5, w);
  g.translate(x + w / 2, y + h * (up ? 0.25 : 0.75));
  g.rotate(up ? -a : a);
  wood(-w, -b * 0.4, w * 2, b * 0.8);
  g.restore();
  g.restore();
  wood(x, y + h / 2 - b / 2, w, b);
  wood(x, y, b, h);
  wood(x + w - b, y, b, h);
  wood(x, y, w, b);
  wood(x, y + h - b, w, b);
  // painted the wrong way round for whoever stands on the floor
  g.save();
  g.translate(x + w * 0.5, y + h * (up ? 0.76 : 0.27));
  g.rotate(Math.PI - 0.05);
  g.fillStyle = rgba(INK, 0.55);
  g.font = `900 ${Math.round(w * 0.3)}px "Arial Black", Impact, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(String(no), 0, 0);
  g.restore();
}

function sandbag(g: Ctx, x: number, y: number, s: number, gel: Gel, top: number): void {
  strings(g, [[x, y]], top, mix('#c9ad7c', gel.shade, 0.25), 4 * s);
  const bag = (c: Ctx) => {
    c.moveTo(x - 8 * s, y);
    c.bezierCurveTo(x - 44 * s, y + 24 * s, x - 40 * s, y + 92 * s, x - 22 * s, y + 98 * s);
    c.lineTo(x + 22 * s, y + 98 * s);
    c.bezierCurveTo(x + 40 * s, y + 92 * s, x + 44 * s, y + 24 * s, x + 8 * s, y);
    c.closePath();
  };
  flat(g, bag, [x - 40 * s, y, 80 * s, 98 * s], { face: mix('#a08a68', gel.shade, 0.3), low: mix('#5e4c38', gel.shade, 0.4), grad: [x - 40 * s, 0, x + 40 * s, 0], shadow: [30, 40, 20, 0.5] }, gel.shade);
  g.fillStyle = mix('#e2c896', gel.shade, 0.2);
  g.fillRect(x - 11 * s, y - 3 * s, 22 * s, 8 * s);
}

function pulley(g: Ctx, x: number, y: number, r: number, gel: Gel): void {
  for (const [q, col] of [[r + 4, INK], [r, mix(BRASS, gel.shade, 0.2)], [r * 0.7, mix(BRASS_DARK, gel.shade, 0.2)], [r * 0.24, BRASS_LIGHT]] as const) {
    g.fillStyle = col;
    g.beginPath();
    g.arc(x, y, q, 0, 7);
    g.fill();
  }
}

/** A lantern on its bar, seen from behind: it lights the other side. */
function lantern(g: Ctx, x: number, y: number, s: number, gel: Gel): void {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.fillStyle = INK;
  g.fillRect(-3, -34, 6, 36);
  const c = mix('#39404f', gel.shade, 0.15);
  flat(g, (k) => k.roundRect(-34, 0, 68, 74, 16), [-34, 0, 68, 74], { face: mix(c, '#ffffff', 0.16), low: c, thick: [4, 3], shadow: [18, 26, 16, 0.5] }, gel.shade);
  g.fillStyle = rgba('#ffcf86', 0.9);
  for (let i = 0; i < 4; i++) g.fillRect(-20, 16 + i * 12, 40, 4);
  g.fillStyle = rgba(BRASS, 0.8);
  g.fillRect(-38, 30, 6, 14);
  g.fillRect(32, 30, 6, 14);
  g.restore();
}

function* rigging(g: Ctx, gel: Gel): Generator<void> {
  const { w: W, h: H } = RIGGING;
  const ROWS = 2;
  const tall = H / ROWS;
  for (let n = -1; n <= ROWS; n++) {
    const row = (n + ROWS) % ROWS;
    const top = n * tall + 40;
    let no = 7 + row * 16;
    for (let i = 0; i < 3; i++) {
      const seed = 401 + row * 31 + i * 7;
      const x = i * 1200 + 90 + row * 600 + rng(seed)() * 160;
      around(W, x % W, 700, (q) => {
        const rnd = rng(seed + 1);
        const w = 190 + rnd() * 90;
        const h = 260 + rnd() * 110;
        backOfFlat(g, q, top + 110 + rnd() * 110, w, h, no, gel, top, rnd);
        // The lines of the flies beside it: up from a weight, over a wheel, down to another.
        const rx = q + w + 90 + rnd() * 80;
        const wy = top + 34;
        pulley(g, rx, wy, 25, gel);
        pulley(g, rx + 50, wy, 25, gel);
        sandbag(g, rx - 24, wy + 200 + rnd() * 170, 0.95, gel, wy);
        sandbag(g, rx + 74, wy + 70 + rnd() * 120, 0.75, gel, wy);
      });
      no += 3 + i;
      yield;
    }
    // One bar of lanterns along the whole set.
    g.fillStyle = INK;
    g.fillRect(-MARGIN, top - 7, W + MARGIN * 2, 14);
    g.fillStyle = mix('#8a93a6', gel.shade, 0.3);
    g.fillRect(-MARGIN, top - 5, W + MARGIN * 2, 5);
    const rnd = rng(77 + row);
    for (let x = 60 + rnd() * 100; x < W - 120; x += 280 + rnd() * 190) around(W, x, 60, (q) => lantern(g, q, top + 28, 0.86, gel));
    yield;
  }
}

/** The house and the rigging, the same behind every room. */
export function* bakeBackstage(_room: string, front: Gel): Generator<void, SetPicture> {
  const gel = backGel(front);
  const k = getDensity();
  const [bw, bh] = [HOUSE.w + MARGIN * 2, HOUSE.h + MARGIN * 2];
  const [nw, nh] = [RIGGING.w + MARGIN * 2, RIGGING.h + MARGIN * 2];
  const [b, bg] = canvas(bw * k, bh * k);
  bg.scale(k, k);
  bg.translate(MARGIN, MARGIN);
  for (const _ of house(bg, gel)) {
    settle(b);
    yield;
  }
  settle(b);
  yield;
  const back = blurred(b, 1.1);
  settle(back);
  if (back !== b) letGo(b);
  yield;
  fibreOver(back.getContext('2d')!, 0, 0, back.width, back.height, 0.6);
  settle(back);
  yield;
  const [near, ng] = canvas(nw * k, nh * k);
  ng.scale(k, k);
  ng.translate(MARGIN, MARGIN);
  for (const _ of rigging(ng, gel)) {
    settle(near);
    yield;
  }
  settle(near);
  return { back, near, bw, bh, nw, nh };
}

/* ------------------------------------------------------------ the backs of the walls */

const PANEL_W = 4;
const PANEL_H = 3;

/** The walls from behind: brown board nailed on a frame of pine. The edges that hold her keep their white line. */
export function paintBack(g: Ctx, sim: GameSimulation, gel: Gel, c0: number, r0: number, c1: number, r1: number): void {
  const at = (c: number, r: number) => sim.tiles[r]?.[c];
  const card = (c: number, r: number) => isCard(at(c, r));
  const inside = (c: number, r: number) => card(c, r) && at(c, r) !== undefined;
  const cells = (): void => {
    g.beginPath();
    for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) if (inside(c, r)) g.rect(c * T, r * T, T + 0.5, T + 0.5);
  };
  g.save();
  g.translate(-c0 * T, -r0 * T);
  g.save();
  cells();
  g.clip();
  for (let pr = Math.floor(r0 / PANEL_H); pr * PANEL_H < r1; pr++) {
    for (let pc = Math.floor((c0 - 2) / PANEL_W); pc * PANEL_W - 2 < c1; pc++) {
      // Panels are laid like bricks, so that no joint runs through the whole wall.
      const x = (pc * PANEL_W + (pr % 2 ? 2 : 0) - 2) * T;
      const y = pr * PANEL_H * T;
      const w = PANEL_W * T;
      const h = PANEL_H * T;
      const v = hash(pc, pr, 31);
      const board = mix(gel.cardShade, gel.card, 0.25 + v * 0.3);
      g.fillStyle = board;
      g.fillRect(x, y, w, h);
      const b = 17;
      const wood = mix('#e6c696', gel.card, v * 0.5);
      const plank = (px: number, py: number, pw: number, ph: number) => {
        g.fillStyle = 'rgba(30,18,10,0.34)';
        g.fillRect(px + 3, py + 5, pw, ph);
        g.fillStyle = wood;
        g.fillRect(px, py, pw, ph);
        g.fillStyle = 'rgba(255,248,228,0.5)';
        g.fillRect(px, py, pw, 2);
        g.fillStyle = 'rgba(60,34,16,0.3)';
        g.fillRect(px, py + ph - 2, pw, 2);
      };
      if (v < 0.62) {
        g.save();
        g.beginPath();
        g.rect(x, y, w, h);
        g.clip();
        g.translate(x + w / 2, y + h / 2);
        g.rotate((v < 0.31 ? 1 : -1) * Math.atan2(h, w));
        plank(-w, -b * 0.42, w * 2, b * 0.84);
        g.restore();
      } else plank(x + w / 2 - b / 2, y, b, h);
      plank(x, y, w, b * 0.8);
      plank(x, y + h - b * 0.8, w, b * 0.8);
      plank(x, y, b * 0.8, h);
      plank(x + w - b * 0.8, y, b * 0.8, h);
      // nails, and what the carpenter wrote
      g.fillStyle = 'rgba(40,24,14,0.7)';
      for (const [nx, ny] of [[7, 7], [w - 8, 7], [7, h - 8], [w - 8, h - 8]]) {
        g.beginPath();
        g.arc(x + nx, y + ny, 2.2, 0, 7);
        g.fill();
      }
      const q = hash(pc, pr, 37);
      if (q < 0.34) {
        g.save();
        g.translate(x + w * 0.3, y + h * (v < 0.31 ? 0.74 : 0.3));
        g.rotate(Math.PI + (q - 0.17) * 0.4);
        g.fillStyle = 'rgba(44,28,20,0.6)';
        g.font = '700 25px "La Belle Aurore", "Segoe Print", cursive';
        g.textAlign = 'center';
        g.fillText(q < 0.09 ? `n° ${3 + Math.floor(v * 40)}` : q < 0.17 ? 'dos' : q < 0.25 ? '↑ haut' : 'ne pas peindre', 0, 0);
        g.restore();
      }
    }
  }
  fibreOver(g, c0 * T, r0 * T, (c1 - c0) * T, (r1 - r0) * T, 1);
  g.restore();
  for (let r = r0; r < r1; r++) {
    for (let c = c0; c < c1; c++) {
      if (!inside(c, r)) continue;
      const x = c * T;
      const y = r * T;
      if (!card(c, r + 1)) {
        g.fillStyle = '#fff6df';
        g.fillRect(x, y + T - 5, T, 5);
      }
      if (!card(c, r - 1)) {
        g.fillStyle = 'rgba(255,240,208,0.85)';
        g.fillRect(x, y, T, 3.4);
      }
      g.fillStyle = 'rgba(255,240,208,0.7)';
      if (!card(c - 1, r)) g.fillRect(x, y, 2.6, T);
      if (!card(c + 1, r)) g.fillRect(x + T - 2.6, y, 2.6, T);
    }
  }
  g.restore();
}
