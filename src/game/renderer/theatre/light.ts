// The lamps. Two of them make every picture: the house light, wide and tinted, hung on the side gravity comes from,
// and Nova's own bulb. Both throw the shadow of the set on its back cloth; both maps are small and stretched, which
// is what keeps their edges soft.

import type { GameSimulation } from '../../simulation';
import { TILE_SIZE, TileType } from '../../types';
import { canvas, type Ctx } from './bake';
import { GELS, mix, rgba, type Gel } from './gels';
import { isCard, isGlass } from './walls';

const T = TILE_SIZE;
const MASK = 8;

/** A window of the level around the camera: the silhouette of the set, and how deep each cell is inside the board. */
interface Win {
  key: string;
  c0: number;
  r0: number;
  cols: number;
  rows: number;
  mask: HTMLCanvasElement;
  deep: HTMLCanvasElement;
}
let win: Win | null = null;
export function clearLight(): void {
  win = null;
}

function getWindow(sim: GameSimulation, camX: number, camY: number, viewW: number, viewH: number): Win {
  const step = 8;
  const c0 = Math.floor(camX / T / step) * step - step;
  const r0 = Math.floor(camY / T / step) * step - step;
  const cols = Math.ceil(viewW / T / step) * step + step * 3;
  const rows = Math.ceil(viewH / T / step) * step + step * 3;
  const key = `${sim.level.id}|${c0}|${r0}|${cols}|${rows}`;
  if (win && win.key === key) return win;
  const at = (c: number, r: number) => sim.tiles[r]?.[c];
  const [mask, m] = canvas(cols * MASK, rows * MASK);
  const dist = new Float32Array(cols * rows).fill(12);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const t = at(c0 + c, r0 + r);
      if (isCard(t)) {
        m.globalAlpha = 1;
        m.fillRect(c * MASK, r * MASK, MASK, MASK);
      } else {
        dist[r * cols + c] = 0;
        if (isGlass(t)) {
          m.globalAlpha = 0.3;
          m.fillRect(c * MASK, r * MASK, MASK, MASK);
        } else if (t === TileType.CRACK || t === TileType.WIND) {
          m.globalAlpha = 1;
          m.fillRect(c * MASK, r * MASK, MASK, MASK);
        }
      }
    }
  }
  const relax = (i: number, j: number, d: number) => {
    if (dist[j] + d < dist[i]) dist[i] = dist[j] + d;
  };
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (c > 0) relax(i, i - 1, 1);
      if (r > 0) relax(i, i - cols, 1);
      if (c > 0 && r > 0) relax(i, i - cols - 1, 1.4);
      if (c < cols - 1 && r > 0) relax(i, i - cols + 1, 1.4);
    }
  for (let r = rows - 1; r >= 0; r--)
    for (let c = cols - 1; c >= 0; c--) {
      const i = r * cols + c;
      if (c < cols - 1) relax(i, i + 1, 1);
      if (r < rows - 1) relax(i, i + cols, 1);
      if (c < cols - 1 && r < rows - 1) relax(i, i + cols + 1, 1.4);
      if (c > 0 && r < rows - 1) relax(i, i + cols - 1, 1.4);
    }
  const [small, s] = canvas(cols, rows);
  const img = s.createImageData(cols, rows);
  for (let i = 0; i < dist.length; i++) {
    const d = dist[i];
    const u = Math.min(1, Math.max(0, (d - 1.5) / 7));
    const v = 1 - 0.72 * u * u * (3 - 2 * u);
    img.data[i * 4 + 3] = (1 - v) * 255;
  }
  s.putImageData(img, 0, 0);
  const [deep, d] = canvas(cols * 4, rows * 4);
  d.imageSmoothingQuality = 'high';
  d.drawImage(small, 0, 0, deep.width, deep.height);
  win = { key, c0, r0, cols, rows, mask, deep };
  return win;
}

export interface Lamp {
  x: number;
  y: number;
  r: number;
  color: string;
  power: number;
}

export interface LightState {
  /** 1: the house light hangs above; -1: it has swung below. */
  up: number;
  /** Nova's bulb: 0 out, 1 lit. */
  bulb: number;
  /** House lights: 1 normal, 0 blackout. */
  house: number;
  /** The follow spot: somebody aims it by hand, a little late. World position, radius and strength. */
  spot: { x: number; y: number; r: number; on: number };
  /** One more for each player who stands away from the first. */
  more?: ReadonlyArray<{ x: number; y: number; r: number; on: number }>;
}

const [clothCv, cloth] = typeof document === 'undefined' ? ([null, null] as unknown as [HTMLCanvasElement, Ctx]) : canvas(4, 4);
const [bulbCv, bulbCtx] = typeof document === 'undefined' ? ([null, null] as unknown as [HTMLCanvasElement, Ctx]) : canvas(4, 4);
const [spotCv, spotCtx] = typeof document === 'undefined' ? ([null, null] as unknown as [HTMLCanvasElement, Ctx]) : canvas(4, 4);
const [poolCv, pool] = typeof document === 'undefined' ? ([null, null] as unknown as [HTMLCanvasElement, Ctx]) : canvas(4, 4);

function fit(cv: HTMLCanvasElement, w: number, h: number): void {
  if (cv.width !== w || cv.height !== h) {
    cv.width = w;
    cv.height = h;
  }
}

/** Where the house light throws a shadow: down when it hangs above, up once it has swung under the stage. */
export function throwOf(up: number): [number, number] {
  const a = (up * Math.PI) / 2;
  return [58 + 30 * Math.cos(a), 78 * Math.sin(a)];
}

/** Light on the back cloth and the flats: everything in front of them leaves its shadow there. */
export function lightCloth(
  ctx: Ctx,
  sim: GameSimulation,
  gel: Gel,
  st: LightState,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  nx: number,
  ny: number,
  solids: Array<[number, number, number, number]>,
): void {
  const w = getWindow(sim, camX, camY, viewW, viewH);
  const cw = Math.round(viewW / 3);
  const ch = Math.round(viewH / 3);
  const k = cw / viewW;
  fit(clothCv, cw, ch);
  fit(bulbCv, cw, ch);
  const g = cloth;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
  // The cloth is lit from its foot, on the side things fall to.
  const foot = 0.5 + 0.5 * st.up * gel.key;
  const grad = g.createLinearGradient(0, 0, 0, ch);
  const lo = mix(gel.shade, '#ffffff', 0.34 * st.house);
  const hi = mix(gel.shade, '#ffffff', 0.86 * st.house);
  grad.addColorStop(0, mix(hi, lo, foot));
  grad.addColorStop(0.5, mix(gel.shade, '#ffffff', 0.6 * st.house));
  grad.addColorStop(1, mix(lo, hi, foot));
  g.fillStyle = grad;
  g.fillRect(0, 0, cw, ch);

  const stamp = (c: Ctx, sx: number, ox: number, oy: number, fx: number, fy: number) => {
    // world -> scaled about (fx, fy), then moved by (ox, oy)
    const X = (x: number) => (fx + (x - fx) * sx + ox - camX) * k;
    const Y = (y: number) => (fy + (y - fy) * sx + oy - camY) * k;
    c.drawImage(w.mask, X(w.c0 * T), Y(w.r0 * T), w.cols * T * sx * k, w.rows * T * sx * k);
    for (const s of solids) c.fillRect(X(s[0]), Y(s[1]), s[2] * sx * k, s[3] * sx * k);
  };
  const vpx = camX + viewW / 2;
  const vpy = camY + viewH / 2;
  // House light: its shadow swings with it. A cut shadow, with one softer lip.
  const [dx, dy] = throwOf(st.up);
  g.fillStyle = '#000';
  g.globalAlpha = 0.3 * st.house;
  stamp(g, 0.95, dx, dy, vpx, vpy);
  g.globalAlpha = 0.12 * st.house;
  stamp(g, 0.95, dx * 1.22, dy * 1.12, vpx, vpy);
  g.globalAlpha = 1;

  const b = bulbCtx;
  const layer = () => {
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.globalCompositeOperation = 'source-over';
    b.globalAlpha = 1;
    b.clearRect(0, 0, cw, ch);
    b.fillStyle = '#000';
  };
  // The follow spot: a disc with an edge. It lands on the cloth behind her, shifted like every shadow.
  if (st.spot.on > 0.02) {
    layer();
    // Where two discs overlap the brighter one counts: light through one gel, not a hole in the scene.
    b.globalCompositeOperation = 'lighten';
    for (const spot of [st.spot, ...(st.more ?? [])]) {
      const sx = (spot.x + dx - camX) * k;
      const sy = (spot.y + dy - camY) * k;
      const R = spot.r * k;
      if (sx + R < 0 || sy + R < 0 || sx - R > cw || sy - R > ch) continue;
      const rg = b.createRadialGradient(sx, sy, 0, sx, sy, R);
      rg.addColorStop(0, `rgba(255,238,204,${(0.62 * spot.on).toFixed(3)})`);
      rg.addColorStop(0.9, `rgba(255,226,180,${(0.5 * spot.on).toFixed(3)})`);
      rg.addColorStop(0.965, `rgba(255,232,206,${(0.6 * spot.on).toFixed(3)})`);
      rg.addColorStop(1, 'rgba(255,226,200,0)');
      b.fillStyle = rg;
      b.fillRect(sx - R, sy - R, R * 2, R * 2);
    }
    b.globalCompositeOperation = 'destination-out';
    b.fillStyle = '#000';
    b.globalAlpha = 0.86;
    stamp(b, 0.95, dx, dy, vpx, vpy);
    g.globalCompositeOperation = 'lighter';
    g.drawImage(bulbCv, 0, 0);
    g.globalCompositeOperation = 'source-over';
  }

  // Nova's bulb: a small warm pool, with the shadows of the set thrown outwards from her.
  if (st.bulb > 0.02) {
    layer();
    const lx = (nx - camX) * k;
    const ly = (ny - camY) * k;
    const R = 560 * k;
    const rg = b.createRadialGradient(lx, ly, 0, lx, ly, R);
    rg.addColorStop(0, `rgba(255,206,136,${(0.6 * st.bulb).toFixed(3)})`);
    rg.addColorStop(0.25, `rgba(255,186,110,${(0.34 * st.bulb).toFixed(3)})`);
    rg.addColorStop(1, 'rgba(220,130,70,0)');
    b.fillStyle = rg;
    b.fillRect(0, 0, cw, ch);
    b.globalCompositeOperation = 'destination-out';
    b.fillStyle = '#000';
    b.globalAlpha = 0.8;
    stamp(b, 1.14, 0, 0, nx, ny);
    b.globalAlpha = 1;
    g.globalCompositeOperation = 'lighter';
    g.drawImage(bulbCv, 0, 0);
    g.globalCompositeOperation = 'source-over';
  }
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(clothCv, 0, 0, viewW, viewH);
  ctx.restore();
}

/** Light on everything: the wings stay in shadow, the lamp's pool is the only place at full value. */
export function lightPool(ctx: Ctx, sim: GameSimulation, gel: Gel, st: LightState, camX: number, camY: number, viewW: number, viewH: number, lamps: Lamp[]): void {
  const w = getWindow(sim, camX, camY, viewW, viewH);
  const cw = Math.round(viewW / 4);
  const ch = Math.round(viewH / 4);
  const k = cw / viewW;
  fit(poolCv, cw, ch);
  const g = pool;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
  // the house light comes from one side of the stage: the boards on that side are the pale ones
  const near = mix('#0a0a10', mix(gel.dim, '#ffffff', 0.22), st.house);
  const far = mix('#0a0a10', mix(gel.dim, gel.shade, 0.3), st.house);
  const u = 0.5 + 0.5 * st.up * gel.key;
  const hl = g.createLinearGradient(0, 0, cw * 0.25, ch);
  hl.addColorStop(0, mix(far, near, u));
  hl.addColorStop(1, mix(near, far, u));
  g.fillStyle = hl;
  g.fillRect(0, 0, cw, ch);
  // far inside the boards the light fades into the colour of the shadows
  fit(spotCv, cw, ch);
  const q = spotCtx;
  q.globalCompositeOperation = 'source-over';
  q.fillStyle = mix('#06060a', mix(gel.shade, gel.dim, 0.3), st.house);
  q.fillRect(0, 0, cw, ch);
  q.globalCompositeOperation = 'destination-in';
  q.drawImage(w.deep, (w.c0 * T - camX) * k, (w.r0 * T - camY) * k, w.cols * T * k, w.rows * T * k);
  g.drawImage(spotCv, 0, 0);
  g.globalCompositeOperation = 'lighter';
  for (const l of lamps) {
    if (l.power < 0.01) continue;
    const x = (l.x - camX) * k;
    const y = (l.y - camY) * k;
    const r = l.r * k;
    if (x + r < 0 || y + r < 0 || x - r > cw || y - r > ch) continue;
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, rgba(l.color, Math.min(1, l.power)));
    rg.addColorStop(0.35, rgba(l.color, Math.min(1, l.power) * 0.5));
    rg.addColorStop(1, rgba(l.color, 0));
    g.fillStyle = rg;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // The same spot on the front boards: brighter, and exactly around her.
  if (st.spot.on > 0.02) {
    fit(spotCv, cw, ch);
    const b = spotCtx;
    b.globalCompositeOperation = 'source-over';
    b.clearRect(0, 0, cw, ch);
    b.fillStyle = `rgba(255,232,196,${(0.42 * st.spot.on).toFixed(3)})`;
    b.beginPath();
    for (const spot of [st.spot, ...(st.more ?? [])]) {
      b.moveTo((spot.x + spot.r * 0.94 - camX) * k, (spot.y - camY) * k);
      b.arc((spot.x - camX) * k, (spot.y - camY) * k, spot.r * 0.94 * k, 0, 7);
    }
    b.fill();
    b.globalCompositeOperation = 'destination-in';
    b.drawImage(w.mask, (w.c0 * T - camX) * k, (w.r0 * T - camY) * k, w.cols * T * k, w.rows * T * k);
    g.drawImage(spotCv, 0, 0);
  }
  g.globalCompositeOperation = 'source-over';
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(poolCv, 0, 0, viewW, viewH);
  ctx.restore();
}
export const gelOf = (zone: keyof typeof GELS): Gel => GELS[zone];
