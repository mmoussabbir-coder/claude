// The other side of the set (see ../faces). Nova has gone round the boards: behind them there is no more painted
// sky, there is the house. Balconies, lamps, and a public cut out of card that has been watching all along; between
// it and her, the backs of the flats, the ropes and the sandbags. Same generators, same sizes as set.ts.

import type { GameSimulation } from '../../simulation';
import { blurred, canvas, fibreOver, getDensity, hash, rng, seedOf, type Ctx } from './bake';
import { BRASS, BRASS_DARK, BRASS_LIGHT, BULB, INK, mix, rgba, type Gel } from './gels';
import { BACK_S, NEAR_S, flat, settle, strings, type SetPicture } from './set';
import { isCard } from './walls';
import { TILE_SIZE } from '../../types';

const T = TILE_SIZE;
const PINE = '#d9b483';
const KRAFT = '#b98d5f';

const backs = new Map<Gel, Gel>();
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

/* --------------------------------------------------------------- the public */

const COATS = ['#3c4a6e', '#54466c', '#2f5560', '#6b5a4c', '#454a5a', '#735468'];

/** Somebody of card, seen from the stage: lit from below by what happens there. (x, y) is the chin. */
function spectator(g: Ctx, x: number, y: number, s: number, rnd: () => number, far: number, night: string): void {
  const coat = mix(COATS[Math.floor(rnd() * COATS.length)], night, far);
  const skin = mix(['#ecd8b8', '#d9b48c', '#b98a66', '#8d6650'][Math.floor(rnd() * 4)], night, far * 0.8);
  const hair = mix(['#2a2230', '#5a3a2a', '#c9c2b8', '#8a5a34'][Math.floor(rnd() * 4)], night, far);
  const kind = Math.floor(rnd() * 7);
  const lean = (rnd() - 0.5) * 0.14;
  g.save();
  g.translate(x, y);
  g.rotate(lean);
  g.scale(s, s);
  // coat and collar
  g.fillStyle = coat;
  g.beginPath();
  g.moveTo(-31, 60);
  g.bezierCurveTo(-32, 22, -24, 12, -8, 8);
  g.lineTo(8, 8);
  g.bezierCurveTo(24, 12, 32, 22, 31, 60);
  g.fill();
  g.fillStyle = mix('#f2ead8', night, far);
  g.beginPath();
  g.moveTo(-8, 8);
  g.lineTo(8, 8);
  g.lineTo(0, 24);
  g.fill();
  // hair behind, head, hat
  g.fillStyle = hair;
  g.beginPath();
  if (kind === 1) g.arc(0, -34, 9, 0, 7);
  if (kind === 2) g.ellipse(0, -8, 20, 21, 0, 0, 7);
  g.ellipse(0, -14, 15.5, 17.5, 0, 0, 7);
  g.fill();
  g.fillStyle = skin;
  g.beginPath();
  g.ellipse(0, -9, 13, 15.5, 0, 0, 7);
  g.fill();
  if (kind === 3 || kind === 4) {
    g.fillStyle = mix('#201c28', night, far * 0.6);
    g.beginPath();
    g.roundRect(-20, -23, 40, 4.6, 2);
    if (kind === 3) g.roundRect(-13, -50, 26, 29, 3);
    else g.ellipse(0, -23, 14, 14, 0, Math.PI, 0);
    g.fill();
  }
  g.fillStyle = mix('#1b1520', night, far * 0.4);
  if (kind === 5) {
    // opera glasses, on their stick
    g.fillStyle = mix(BRASS_DARK, night, far * 0.6);
    g.fillRect(9, -9, 3, 30);
    g.fillStyle = mix(BRASS_LIGHT, night, far * 0.6);
    g.beginPath();
    g.arc(-5.6, -10, 6, 0, 7);
    g.arc(5.6, -10, 6, 0, 7);
    g.fill();
    g.fillStyle = mix('#1b1520', night, far * 0.4);
    g.beginPath();
    g.arc(-5.6, -10, 3.6, 0, 7);
    g.arc(5.6, -10, 3.6, 0, 7);
    g.fill();
  } else {
    g.beginPath();
    g.ellipse(-4.6, -9, 1.5, 2.2, 0, 0, 7);
    g.ellipse(4.6, -9, 1.5, 2.2, 0, 0, 7);
    g.fill();
    if (kind === 6) {
      // a mouth open: somebody did not expect that
      g.beginPath();
      g.ellipse(0, -1.5, 2.6, 3.4, 0, 0, 7);
      g.fill();
    }
  }
  g.restore();
}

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

function* house(g: Ctx, gel: Gel, W: number, H: number, rnd: () => number): Generator<void> {
  const night = gel.skyDark;
  const sky = g.createLinearGradient(0, -H / 2, 0, H / 2);
  sky.addColorStop(0, '#0a1122');
  sky.addColorStop(0.45, '#243158');
  sky.addColorStop(1, '#0c1428');
  g.fillStyle = sky;
  g.fillRect(-W / 2, -H / 2, W, H);
  yield;
  // Three balconies: the higher, the farther. Their fronts bend towards the stage at the sides of the house.
  const tiers = 3;
  for (let t = 0; t < tiers; t++) {
    const s = 0.8 + t * 0.2;
    const far = 0.3 - t * 0.12;
    const y0 = -H * 0.36 + t * H * 0.215;
    const bend = (x: number) => y0 + (t - 1.7) * 62 * (x / (W / 2)) ** 2;
    const front = 70 * s;
    // the dark of the boxes, with arches
    const step = 330 * s;
    for (let x = -W / 2 - step / 2; x < W / 2 + step; x += step) {
      const y = bend(x);
      g.fillStyle = rgba('#050914', 0.75);
      g.beginPath();
      g.moveTo(x - step * 0.45, y + 10);
      g.lineTo(x - step * 0.45, y - 70 * s);
      g.quadraticCurveTo(x - step * 0.45, y - 150 * s, x, y - 150 * s);
      g.quadraticCurveTo(x + step * 0.45, y - 150 * s, x + step * 0.45, y - 70 * s);
      g.lineTo(x + step * 0.45, y + 10);
      g.fill();
      g.strokeStyle = rgba(BRASS, 0.5 - far * 0.3);
      g.lineWidth = 4 * s;
      g.stroke();
    }
    yield;
    for (const row of [1, 0]) {
      for (let x = -W / 2 + rnd() * 40; x < W / 2; x += (50 + rnd() * 34) * s) {
        if (rnd() < 0.16) continue;
        spectator(g, x, bend(x) - (20 + row * 30 + rnd() * 9) * s, s * 0.9, rnd, far + row * 0.14, night);
      }
      yield;
    }
    const edge = (up: number) => (c: Ctx) => {
      c.moveTo(-W / 2 - 40, bend(-W / 2 - 40) + up);
      for (let x = -W / 2; x <= W / 2 + 40; x += 60) c.lineTo(x, bend(x) + up);
    };
    const board = (c: Ctx) => {
      edge(0)(c);
      for (let x = W / 2 + 40; x >= -W / 2 - 40; x -= 60) c.lineTo(x, bend(x) + front);
      c.closePath();
    };
    flat(g, board, [-W / 2, y0 - 80, W, front + 160], { face: mix(gel.flats[1], gel.flats[0], t * 0.3), low: gel.flats[2], thick: [0, 6], shadow: [0, 46, 34, 0.7], brush: 0.6 }, gel.shade);
    // gilding: two rules, and a festoon from lamp to lamp
    for (const [up, w, a] of [[5, 6 * s, 0.95], [front - 12 * s, 3 * s, 0.6]] as const) {
      g.strokeStyle = rgba(mix(BRASS, night, far * 0.5), a);
      g.lineWidth = w;
      g.beginPath();
      edge(up)(g);
      g.stroke();
    }
    g.strokeStyle = rgba(mix(BRASS, night, far * 0.6), 0.75);
    g.lineWidth = 3.4 * s;
    g.beginPath();
    for (let x = -W / 2 - step; x < W / 2 + step; x += step / 2) {
      g.moveTo(x, bend(x) + 18 * s);
      g.quadraticCurveTo(x + step / 4, bend(x + step / 4) + 62 * s, x + step / 2, bend(x + step / 2) + 18 * s);
    }
    g.stroke();
    for (let x = -W / 2 - step; x < W / 2 + step; x += step / 2) lamp(g, x, bend(x) + 14 * s, 5.4 * s);
    yield;
  }
  // The stalls: heads in rows, nearer and nearer.
  for (let row = 0; row < 3; row++) {
    const s = 1.35 + row * 0.42;
    const y = H * 0.27 + row * H * 0.1;
    for (let x = -W / 2 + rnd() * 60; x < W / 2 + 60; x += (66 + rnd() * 22) * s) {
      if (rnd() < 0.12) continue;
      spectator(g, x, y + rnd() * 12, s, rnd, 0.22 + row * 0.14, night);
    }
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

function* rigging(g: Ctx, gel: Gel, W: number, H: number, rnd: () => number): Generator<void> {
  const top = -H / 2 - 20;
  let no = 3 + Math.floor(rnd() * 20);
  for (let x = -W / 2 + 120 + rnd() * 160; x < W / 2 - 60; x += 860 + rnd() * 300) {
    const w = 190 + rnd() * 90;
    const h = 260 + rnd() * 120;
    const y = -H * 0.3 + rnd() * H * 0.2;
    backOfFlat(g, x, y, w, h, no, gel, top, rnd);
    no += 1 + Math.floor(rnd() * 4);
    yield;
    // The lines of the flies beside it: up from a weight, over a wheel, down to another.
    const rx = x + w + 90 + rnd() * 80;
    const wy = -H * 0.36 + rnd() * 50;
    pulley(g, rx, wy, 25, gel);
    pulley(g, rx + 50, wy, 25, gel);
    sandbag(g, rx - 24, wy + 190 + rnd() * 160, 0.95, gel, wy);
    sandbag(g, rx + 74, wy + 70 + rnd() * 120, 0.75, gel, wy);
    yield;
  }
  // One bar of lanterns along the whole set.
  const y = -H * 0.4;
  g.fillStyle = INK;
  g.fillRect(-W / 2, y - 7, W, 14);
  g.fillStyle = mix('#8a93a6', gel.shade, 0.3);
  g.fillRect(-W / 2, y - 5, W, 5);
  for (let x = -W / 2 + 60 + rnd() * 100; x < W / 2; x += 260 + rnd() * 190) lantern(g, x, y + 28, 0.86, gel);
}

export function* bakeBackstage(roomId: string, front: Gel, roomW: number, roomH: number, viewW: number, viewH: number): Generator<void, SetPicture> {
  const gel = backGel(front);
  const k = getDensity();
  const size = (s: number): [number, number] => [viewW + Math.max(0, roomW - viewW) * s + 260, viewH + Math.max(0, roomH - viewH) * s + 160];
  const [bw, bh] = size(BACK_S);
  const [nw, nh] = size(NEAR_S);
  const seed = seedOf(`${roomId}/back`);
  const [b, bg] = canvas(bw * k, bh * k);
  bg.scale(k, k);
  bg.translate(bw / 2, bh / 2);
  for (const _ of house(bg, gel, bw, bh, rng(seed))) {
    settle(b);
    yield;
  }
  settle(b);
  yield;
  const back = blurred(b, 1.1);
  settle(back);
  yield;
  fibreOver(back.getContext('2d')!, 0, 0, back.width, back.height, 0.6);
  settle(back);
  yield;
  const [near, ng] = canvas(nw * k, nh * k);
  ng.scale(k, k);
  ng.translate(nw / 2, nh / 2);
  for (const _ of rigging(ng, gel, nw, nh, rng(seed ^ 77))) {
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
