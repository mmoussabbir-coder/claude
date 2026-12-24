// Painted flats behind the playfield. Two pictures per room, baked once: the back (cloth and far flats, a little out
// of focus) and the near set piece (sharp, standing just behind the action). Each flat drops its shadow on the next.
// Coordinates: world units around the middle of the room.

import { TILE_SIZE } from '../../types';
import { letGo } from '../memory';
import { blurred, canvas, fibreOver, getDensity, hash, rng, seedOf, type Ctx } from './bake';
import { mix, rgba, type Gel } from './gels';
import { Shop } from './pieces';
import { paintPuppetHung } from './puppet';
import { sceneOf } from './scenes1';

export const BACK_S = 0.5;
export const NEAR_S = 0.8;

export interface SetPicture {
  back: HTMLCanvasElement;
  near: HTMLCanvasElement;
  bw: number;
  bh: number;
  nw: number;
  nh: number;
}

type Pt = [number, number];
const poly = (pts: Pt[]) => (g: Ctx) => {
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath();
};
const rect = (x: number, y: number, w: number, h: number) => (g: Ctx) => g.rect(x, y, w, h);

interface FlatOpts {
  face: string;
  /** Second face colour at the far end of the light gradient. */
  low?: string;
  /** Gradient direction: vertical by default. */
  grad?: [number, number, number, number];
  thick?: Pt;
  side?: string;
  shadow?: [number, number, number, number];
  edge?: number;
  brush?: number;
}

/** One cut and painted board: shadow, thickness, face, lit edge. */
export function flat(g: Ctx, path: (g: Ctx) => void, box: [number, number, number, number], o: FlatOpts, shade: string): void {
  const [x, y, w, h] = box;
  const k = getDensity();
  if (o.shadow) {
    const [dx, dy, blur, a] = o.shadow;
    g.save();
    g.shadowColor = rgba(shade, a);
    g.shadowBlur = blur * 0.28 * k;
    g.shadowOffsetX = dx * k;
    g.shadowOffsetY = dy * k;
    g.fillStyle = o.face;
    g.beginPath();
    path(g);
    g.fill('evenodd');
    g.restore();
  }
  if (o.thick) {
    const n = Math.max(Math.abs(o.thick[0]), Math.abs(o.thick[1]));
    g.fillStyle = o.side ?? mix(o.face, shade, 0.45);
    for (let i = n; i > 0; i -= 1) {
      g.save();
      g.translate((o.thick[0] * i) / n, (o.thick[1] * i) / n);
      g.beginPath();
      path(g);
      g.fill('evenodd');
      g.restore();
    }
  }
  const [gx0, gy0, gx1, gy1] = o.grad ?? [0, y, 0, y + h];
  const gr = g.createLinearGradient(gx0, gy0, gx1, gy1);
  gr.addColorStop(0, o.face);
  gr.addColorStop(1, o.low ?? mix(o.face, shade, 0.35));
  g.fillStyle = gr;
  g.beginPath();
  path(g);
  g.fill('evenodd');
  g.save();
  g.beginPath();
  path(g);
  g.clip('evenodd');
  // the wash was laid in one go, with a wide brush: it is a little denser at the foot of the board
  const b = o.brush ?? 1;
  if (b > 0) {
    const f = g.createLinearGradient(x, y, x + w * 0.35, y + h);
    f.addColorStop(0, `rgba(255,255,255,${(0.07 * b).toFixed(3)})`);
    f.addColorStop(0.5, 'rgba(255,255,255,0)');
    f.addColorStop(1, rgba(shade, 0.14 * b));
    g.fillStyle = f;
    g.fillRect(x - 20, y - 20, w + 40, h + 40);
  }
  if (o.edge) {
    g.strokeStyle = `rgba(255,250,235,${o.edge})`;
    g.lineWidth = 5;
    g.beginPath();
    path(g);
    g.stroke();
  }
  g.restore();
}

/** Two strings from the flies down to a hung piece. */
export function strings(g: Ctx, pts: Pt[], top: number, color: string, width = 1.6): void {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  for (const [x, y] of pts) {
    g.moveTo(x, y);
    g.lineTo(x, top);
  }
  g.stroke();
}

function batten(g: Ctx, x: number, y: number, w: number, gel: Gel, top: number): void {
  strings(g, [[x + w * 0.12, y], [x + w * 0.5, y], [x + w * 0.88, y]], top, rgba(gel.shade, 0.8), 2);
  flat(g, rect(x, y, w, 11), [x, y, w, 11], { face: mix(gel.flats[1], '#ffffff', 0.25), thick: [0, 5], shadow: [22, 40, 16, 0.5], brush: 0 }, gel.shade);
}

function cloth(g: Ctx, gel: Gel, W: number, H: number, gx: number, gy: number, r: number): void {
  g.fillStyle = gel.skyDark;
  g.fillRect(-W / 2, -H / 2, W, H);
  const gr = g.createRadialGradient(gx, gy, 0, gx, gy, r);
  gr.addColorStop(0, gel.skyGlow);
  gr.addColorStop(0.35, mix(gel.skyGlow, gel.skyDark, 0.42));
  gr.addColorStop(1, rgba(gel.skyDark, 0));
  g.fillStyle = gr;
  g.fillRect(-W / 2, -H / 2, W, H);
}

/* --------------------------------------------------------------- 1. the shaft */

/** Nested openings cut with a knife, one in front of the other, down to the light. */
function* shaftBack(g: Ctx, gel: Gel, W: number, H: number, rnd: () => number): Generator<void> {
  const gx = (rnd() - 0.5) * 420;
  const gy = -40 + (rnd() - 0.5) * 120;
  cloth(g, gel, W, H, gx, gy, 760);
  yield;
  const layers = 4;
  for (let i = 0; i < layers; i++) {
    const t = i / (layers - 1);
    const rx = 170 + t * 640;
    const ry = 200 + t * 330;
    const cx = gx * (1 - t * 0.8);
    const cy = gy * (1 - t);
    const n = 11;
    const pts: Pt[] = [];
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + 0.2 + (rnd() - 0.5) * 0.34;
      const m = 0.8 + rnd() * 0.42;
      // tall facets: a crevasse, not a cave
      pts.push([cx + Math.cos(a) * rx * m, cy + Math.sin(a) * ry * (m + 0.1)]);
    }
    const face = i < 2 ? mix(gel.flats[0], gel.flats[1], t * 1.4) : mix(gel.flats[1], gel.flats[2], (t - 0.5) * 1.8);
    const path = (c: Ctx) => {
      c.rect(-W / 2 - 60, -H / 2 - 60, W + 120, H + 120);
      poly(pts)(c);
    };
    flat(g, path, [-W / 2, -H / 2, W, H], { face: mix(face, '#ffffff', 0.1), low: mix(face, gel.shade, 0.3), thick: [-7, -9], side: mix(gel.skyGlow, face, 0.35), shadow: [26, 40, 46, 0.75], brush: 1.4 }, gel.shade);
    yield;
  }
}

function* shaftNear(g: Ctx, gel: Gel, W: number, H: number, rnd: () => number): Generator<void> {
  const top = -H / 2;
  const col = mix(gel.flats[1], '#ffffff', 0.12);
  // hung blades of card, in one group off centre: a cluster and a lone one
  const side = rnd() < 0.5 ? -1 : 1;
  const blade = (x: number, y: number, w: number, h: number, lean: number) => {
    const pts: Pt[] = [[x, y], [x + w, y + 14 * lean], [x + w * 0.86, y + h * 0.55], [x + w * 0.42 + lean * 20, y + h], [x + w * 0.1, y + h * 0.6]];
    strings(g, [[x + w * 0.2, y + 4], [x + w * 0.8, y + 12 * lean + 4]], top, rgba(gel.shade, 0.75), 2);
    flat(g, poly(pts), [x, y, w, h], { face: col, low: mix(gel.flats[2], gel.shade, 0.1), grad: [x, y, x + w, y + h * 0.7], thick: [side * -6, 5], side: mix(col, '#ffffff', 0.4), shadow: [44, 64, 30, 0.62] }, gel.shade);
  };
  blade(side * 420 - 90, -300, 190, 360, 1);
  yield;
  blade(side * 620 - 60, -360, 150, 300, -1);
  yield;
  blade(-side * 640 - 60, -340, 130, 420, 1);
  yield;
  batten(g, side * 520 - 230, -318, 460, gel, top);
  yield;
  // the broken stair of the first shaft, standing at the back
  const sx = -side * 330;
  const y0 = H / 2 - 200;
  const st: Pt[] = [];
  const steps = 6;
  for (let i = 0; i < steps; i++) {
    st.push([sx + side * i * 62, y0 - i * 56 + 0]);
    st.push([sx + side * (i + 1) * 62, y0 - i * 56]);
  }
  st.push([sx + side * steps * 62, H / 2 + 20], [sx, H / 2 + 20]);
  flat(g, poly(st), [Math.min(sx, sx + side * steps * 62), y0 - steps * 56, steps * 62, 600], { face: mix(gel.flats[1], '#ffffff', 0.05), low: gel.flats[2], thick: [side * 8, -8], side: mix(gel.flats[0], '#ffffff', 0.35), shadow: [40, 10, 34, 0.55] }, gel.shade);
  yield;
}

/* ----------------------------------------------------------- 2. the tall screens */

function* screensBack(g: Ctx, gel: Gel, W: number, H: number, rnd: () => number): Generator<void> {
  cloth(g, gel, W, H, (rnd() - 0.5) * 500, 120, 900);
  yield;
  for (let l = 0; l < 2; l++) {
    const face = l === 0 ? gel.flats[0] : mix(gel.flats[1], gel.flats[0], 0.2);
    let x = -W / 2 - rnd() * 200;
    while (x < W / 2) {
      const w = (l === 0 ? 110 : 170) + rnd() * 120;
      const y = -H / 2 + (l === 0 ? 150 : 60) + rnd() * 160;
      // a folding screen: one leaf in the light, one in shadow
      flat(g, rect(x, y, w, H), [x, y, w, H], { face: mix(face, '#ffffff', 0.12), low: mix(face, gel.shade, 0.42), shadow: [34, 18, 40, 0.6] }, gel.shade);
      yield;
      const w2 = w * 0.42;
      flat(g, poly([[x + w, y], [x + w + w2, y + 26], [x + w + w2, H], [x + w, H]]), [x + w, y, w2, H], { face: mix(face, gel.shade, 0.4), low: mix(face, gel.shade, 0.7) }, gel.shade);
      yield;
      x += w + w2 + (l === 0 ? 120 : 330) + rnd() * 260;
    }
  }
}

function* screensNear(g: Ctx, gel: Gel, W: number, H: number, rnd: () => number): Generator<void> {
  // the earlier ones, hung on their rail in the wing
  const top = -H / 2;
  const side = rnd() < 0.5 ? -1 : 1;
  const x0 = side * 520 - 200;
  batten(g, x0 - 20, -330, 440, gel, top);
  yield;
  for (let i = 0; i < 4; i++) {
    const x = x0 + 40 + i * 106;
    const y = -140 + (i % 2) * 18;
    paintPuppetHung(g, x, y, -330, 1.9, mix(gel.flats[2], gel.shade, 0.25), mix(gel.flats[1], gel.flats[0], 0.3), gel.shade, i);
    yield;
  }
}

/* --------------------------------------------------------------- 3. the furnace */

function* furnaceBack(g: Ctx, gel: Gel, W: number, H: number, rnd: () => number): Generator<void> {
  cloth(g, gel, W, H, 0, H * 0.42, 1000);
  yield;
  // chimneys against the glow
  for (let i = 0; i < 7; i++) {
    const w = 70 + rnd() * 90;
    const x = -W / 2 + (i / 7) * W + rnd() * 80;
    const y = -H / 2 + 60 + rnd() * 260;
    flat(g, poly([[x + 12, y], [x + w - 12, y], [x + w, H], [x, H]]), [x, y, w, H], { face: mix(gel.flats[1], gel.flats[2], 0.4), low: mix(gel.flats[0], gel.skyGlow, 0.25), shadow: [24, -20, 34, 0.5] }, gel.shade);
    yield;
  }
}

function* furnaceNear(g: Ctx, gel: Gel, _W: number, H: number, rnd: () => number): Generator<void> {
  const side = rnd() < 0.5 ? -1 : 1;
  const cx = side * 200;
  const cy = 40;
  const R = 300;
  // the mouth: a ring of card around a disc of light, and the grate
  const ring = (c: Ctx) => {
    c.arc(cx, cy, R, 0, 7);
    c.moveTo(cx + R * 0.68, cy);
    c.arc(cx, cy, R * 0.68, 0, 7);
  };
  const gr = g.createRadialGradient(cx, cy + 90, 10, cx, cy, R * 0.72);
  gr.addColorStop(0, '#fff0c4');
  gr.addColorStop(0.4, mix(gel.skyGlow, '#ffffff', 0.2));
  gr.addColorStop(1, mix(gel.skyGlow, gel.flats[0], 0.7));
  g.fillStyle = gr;
  g.beginPath();
  g.arc(cx, cy, R * 0.7, 0, 7);
  g.fill();
  for (let i = -2; i <= 2; i++) {
    flat(g, rect(cx + i * 74 - 9, cy - R * 0.72, 18, R * 1.44), [cx + i * 74 - 9, cy - R, 18, R * 2], { face: gel.flats[2], low: mix(gel.flats[1], gel.skyGlow, 0.3), brush: 0 }, gel.shade);
    yield;
  }
  flat(g, ring, [cx - R, cy - R, R * 2, R * 2], { face: mix(gel.flats[2], gel.flats[1], 0.35), low: mix(gel.flats[0], gel.skyGlow, 0.15), thick: [0, -10], side: mix(gel.flats[2], gel.shade, 0.4), shadow: [30, -46, 34, 0.7] }, gel.shade);
  yield;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.fillStyle = mix(gel.flats[0], '#ffffff', 0.15);
    g.beginPath();
    g.arc(cx + Math.cos(a) * R * 0.84, cy + Math.sin(a) * R * 0.84, 7, 0, 7);
    g.fill();
  }
  for (const s of [-1, 1]) {
    flat(g, poly([[cx + s * 150, cy + R * 0.86], [cx + s * 210, cy + R * 0.7], [cx + s * 260, H / 2 + 20], [cx + s * 190, H / 2 + 20]]), [cx - 260, cy, 520, 500], { face: gel.flats[2], low: mix(gel.flats[1], gel.skyGlow, 0.3), thick: [0, -6] }, gel.shade);
    yield;
  }
}

/* ---------------------------------------------------------------- 4. the painted sky */

function* skyBack(g: Ctx, gel: Gel, W: number, H: number, rnd: () => number): Generator<void> {
  g.fillStyle = gel.skyDark;
  g.fillRect(-W / 2, -H / 2, W, H);
  // the cloth, hung from its batten, too small for the stage: the sky has an edge
  const x0 = -640;
  const x1 = 640;
  const y0 = -330;
  const y1 = 300;
  strings(g, [[x0 + 60, y0], [-210, y0], [210, y0], [x1 - 60, y0]], -H / 2, rgba('#c9c4b8', 0.35), 2);
  const hem = (c: Ctx) => {
    c.moveTo(x0, y0);
    c.lineTo(x1, y0);
    c.lineTo(x1 - 6, y1 - 20);
    for (let i = 0; i <= 8; i++) {
      const x = x1 - 6 - ((x1 - x0 - 12) * i) / 8;
      c.quadraticCurveTo(x + 70, y1 + (i % 2 ? 26 : 6), x, y1 + (i % 2 ? 4 : 18));
    }
    c.closePath();
  };
  flat(g, hem, [x0, y0, x1 - x0, y1 - y0], { face: mix(gel.skyDark, gel.skyGlow, 0.55), low: gel.skyGlow, shadow: [40, 60, 60, 0.9], brush: 3.2 }, '#05060c');
  yield;
  // the folds the cloth took when it was rolled
  g.save();
  g.beginPath();
  hem(g);
  g.clip();
  for (let i = 0; i < 6; i++) {
    const x = x0 + 120 + i * 210 + rnd() * 50;
    const f = g.createLinearGradient(x - 50, 0, x + 50, 0);
    f.addColorStop(0, 'rgba(0,0,0,0)');
    f.addColorStop(0.45, 'rgba(0,0,0,0.22)');
    f.addColorStop(0.55, 'rgba(255,255,255,0.10)');
    f.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = f;
    g.fillRect(x - 50, y0, 100, y1 - y0 + 40);
  }
  // the stars: holes, with a lamp behind each
  for (let i = 0; i < 46; i++) {
    const x = x0 + 40 + rnd() * (x1 - x0 - 80);
    const y = y0 + 40 + rnd() * (y1 - y0 - 120);
    const s = rnd() < 0.16 ? 7 : 2.4 + rnd() * 2;
    const h = g.createRadialGradient(x, y, 0, x, y, s * 7);
    h.addColorStop(0, 'rgba(255,232,180,0.55)');
    h.addColorStop(1, 'rgba(255,232,180,0)');
    g.fillStyle = h;
    g.fillRect(x - s * 7, y - s * 7, s * 14, s * 14);
    g.fillStyle = '#fff6dc';
    g.beginPath();
    g.arc(x, y, s, 0, 7);
    g.fill();
  }
  g.restore();
  flat(g, rect(x0 - 40, y0 - 14, x1 - x0 + 80, 18), [x0, y0 - 14, x1 - x0, 18], { face: '#8d8778', low: '#4d4a44', brush: 0 }, '#05060c');
  yield;
}

function* skyNear(g: Ctx, gel: Gel, _W: number, H: number, rnd: () => number): Generator<void> {
  const top = -H / 2;
  const side = rnd() < 0.5 ? -1 : 1;
  // a moon of card on one wire
  const x = side * 430;
  const y = -130;
  strings(g, [[x, y - 118]], top, rgba('#d8d2c4', 0.5), 2);
  flat(g, (c) => c.arc(x, y, 118, 0, 7), [x - 118, y - 118, 236, 236], { face: '#f0ece0', low: '#8b8f98', grad: [x - 90, y - 90, x + 90, y + 100], thick: [6, 6], side: '#54565f', shadow: [60, 80, 40, 0.9], brush: 2 }, '#05060c');
  yield;
  for (const [dx, dy, r] of [[-40, -28, 26], [34, 22, 34], [-22, 52, 15], [52, -46, 13]] as const) {
    g.fillStyle = 'rgba(60,64,78,0.35)';
    g.beginPath();
    g.arc(x + dx, y + dy, r, 0, 7);
    g.fill();
    g.fillStyle = 'rgba(250,246,234,0.6)';
    g.beginPath();
    g.arc(x + dx + 3, y + dy + 3, r - 2, 0, 7);
    g.fill();
  }
  void gel;
}

/* ------------------------------------------------------------------ 12. the flies */

function* fliesBack(g: Ctx, gel: Gel, W: number, H: number, rnd: () => number): Generator<void> {
  cloth(g, gel, W, H, (rnd() - 0.5) * 300, H * 0.3, 1100);
  yield;
  // rows of flown cloths seen edge on, and the ropes that hold them
  for (let l = 0; l < 3; l++) {
    const face = gel.flats[l];
    for (let i = 0; i < 3; i++) {
      const w = 260 + rnd() * 300;
      const x = -W / 2 + rnd() * (W - w);
      const y1 = -H / 2 + 120 + l * 70 + rnd() * 160;
      flat(g, rect(x, -H, w, H + y1), [x, y1 - 300, w, 300], { face: mix(face, gel.shade, 0.35), low: mix(face, '#ffffff', 0.08), shadow: [30, 34, 40, 0.5] }, gel.shade);
      yield;
    }
  }
}

function* fliesNear(g: Ctx, gel: Gel, _W: number, H: number, rnd: () => number): Generator<void> {
  const top = -H / 2;
  // the ship: a cut-out, hung on six ropes, that never left
  const x = (rnd() - 0.5) * 200;
  const y = -40;
  const hull: Pt[] = [[x - 430, y - 60], [x - 330, y - 74], [x + 300, y - 74], [x + 450, y - 118], [x + 380, y + 40], [x + 270, y + 96], [x - 300, y + 96], [x - 390, y + 30]];
  const ropeTops: Pt[] = [[x - 380, y - 66], [x - 220, y - 74], [x - 60, y - 74], [x + 100, y - 74], [x + 260, y - 74], [x + 410, y - 106]];
  strings(g, ropeTops, top, rgba(gel.shade, 0.75), 3.4);
  strings(g, ropeTops, top, rgba('#f0dcc0', 0.5), 1.4);
  const deck: Pt[] = [[x - 200, y - 74], [x - 190, y - 150], [x + 20, y - 150], [x + 40, y - 190], [x + 130, y - 190], [x + 150, y - 74]];
  flat(g, poly(deck), [x - 200, y - 190, 350, 120], { face: gel.flats[1], low: mix(gel.flats[1], gel.shade, 0.3), thick: [6, -5], side: mix(gel.flats[0], '#ffffff', 0.2), shadow: [50, 70, 34, 0.45] }, gel.shade);
  yield;
  flat(g, poly(hull), [x - 430, y - 118, 880, 214], { face: mix(gel.flats[0], gel.flats[1], 0.5), low: gel.flats[2], thick: [7, -6], side: mix(gel.flats[0], '#ffffff', 0.3), shadow: [56, 90, 40, 0.5], brush: 1.6 }, gel.shade);
  yield;
  g.fillStyle = rgba(gel.skyGlow, 0.95);
  for (let i = 0; i < 9; i++) {
    if (i === 4) continue;
    g.beginPath();
    g.arc(x - 250 + i * 62, y - 14, 11, 0, 7);
    g.fill();
  }
}

/* -------------------------------------------------------- others: plain columns */

function* columnsBack(g: Ctx, gel: Gel, W: number, H: number, rnd: () => number): Generator<void> {
  cloth(g, gel, W, H, (rnd() - 0.5) * 400, 0, 900);
  yield;
  for (let l = 0; l < 2; l++) {
    const n = l === 0 ? 9 : 5;
    for (let i = 0; i < n; i++) {
      const w = l === 0 ? 60 : 110;
      const x = -W / 2 + ((i + 0.5) / n) * W + (rnd() - 0.5) * 40 - w / 2;
      const face = l === 0 ? gel.flats[0] : gel.flats[1];
      flat(g, rect(x, -H, w, H * 2), [x, -H / 2, w, H], { face: mix(face, '#ffffff', 0.18), low: mix(face, gel.shade, 0.5), grad: [x, 0, x + w, 0], shadow: [40, 10, 34, 0.55] }, gel.shade);
      yield;
    }
  }
}

const BACKS = { shaft: shaftBack, screens: screensBack, furnace: furnaceBack, sky: skyBack, flies: fliesBack, columns: columnsBack };
const NEARS = { shaft: shaftNear, screens: screensNear, furnace: furnaceNear, sky: skyNear, flies: fliesNear, columns: null };

// Not a tiny canvas: browsers may keep those in main memory, where a copy brings the picture back from the graphics card.
const [tick, tickCtx] = typeof document === 'undefined' ? ([null, null] as unknown as [HTMLCanvasElement, Ctx]) : canvas(256, 256);
/** Makes the browser really paint what was recorded so far, so that the cost falls in this step and not later. */
export const settle = (cv: HTMLCanvasElement): void => {
  tickCtx.drawImage(cv, 0, 0, 1, 1, 0, 0, 1, 1);
  void tick;
};

/** Paints the two pictures of a room, one board per step: a room is prepared over many frames, ahead of the camera. */
export function* bakeSet(roomId: string, gel: Gel, roomW: number, roomH: number, viewW: number, viewH: number): Generator<void, SetPicture> {
  const k = getDensity();
  const size = (s: number): [number, number] => [viewW + Math.max(0, roomW - viewW) * s + 260, viewH + Math.max(0, roomH - viewH) * s + 160];
  const [bw, bh] = size(BACK_S);
  const seed = seedOf(roomId);
  // A room of the first chapter has a set of its own; the others are made of the boards of their chapter.
  const scene = sceneOf(roomId);
  const nearS = scene?.depth ?? NEAR_S;
  const [nw, nh] = size(nearS);
  const row = (r: number, s: number): number => (r * TILE_SIZE - roomH / 2) * s;
  const [b, bg] = canvas(bw * k, bh * k);
  bg.scale(k, k);
  bg.translate(bw / 2, bh / 2);
  for (const _ of scene ? scene.back(new Shop(bg, gel, bw, bh, row(scene.floor, BACK_S), row(scene.top, BACK_S), 0.22, seed, 1.2)) : BACKS[gel.motif](bg, gel, bw, bh, rng(seed))) {
    settle(b);
    yield;
  }
  settle(b);
  yield;
  const back = blurred(b, 1.1);
  settle(back);
  if (back !== b) letGo(b);
  yield;
  fibreOver(back.getContext('2d')!, 0, 0, back.width, back.height, 0.7);
  settle(back);
  yield;
  const [near, ng] = canvas(nw * k, nh * k);
  ng.scale(k, k);
  ng.translate(nw / 2, nh / 2);
  for (const _ of scene ? scene.near(new Shop(ng, gel, nw, nh, row(scene.floor, nearS), row(scene.top, nearS), 0.06, seed ^ 77)) : NEARS[gel.motif]?.(ng, gel, nw, nh, rng(seed ^ 77)) ?? []) {
    settle(near);
    yield;
  }
  settle(near);
  return { back, near, bw, bh, nw, nh };
}
