// From the room's cells to what is seen and what stops the light: a map of distances to the nearest solid, and masses with real thickness.
import { Cell } from '../core/types.ts';
import { params, type GL } from './gl';
import { Mesh, type Matter } from './mesh';

/** Points per tile, and tiles added all around so that the masses go on past the edge of the picture. */
export const FINE = 6;
export const PAD = 12;
/** Front and back of the masses, in depth. She stands at 0. */
export const FRONT = -0.75;
export const BACK = 2.6;

export interface Field {
  w: number; h: number;
  /** Signed distances in tiles, positive outside: matte solids, then glass, then water. */
  solid: Float32Array; glass: Float32Array; water: Float32Array;
}

const MATTE = new Set<number>([Cell.Brick, Cell.Iron, Cell.Embers, Cell.Sand, Cell.SlopeUp, Cell.SlopeDown]);
const CLEAR = new Set<number>([Cell.Glass, Cell.Fused]);

/** Exact distance to the nearest true point (Felzenszwalb and Huttenlocher), in points. */
function distance(inside: Uint8Array, w: number, h: number): Float32Array {
  const INF = 1e12, out = new Float64Array(w * h), n = Math.max(w, h);
  const f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  const line = (len: number) => {
    let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < len; q++) {
      let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) { k--; s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
      k++; v[k] = q; z[k] = s; z[k + 1] = INF;
    }
    k = 0;
    for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) * (q - v[k]) + f[v[k]]; }
  };
  for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) f[y] = inside[y * w + x] ? 0 : INF; line(h); for (let y = 0; y < h; y++) out[y * w + x] = d[y]; }
  for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) f[x] = out[y * w + x]; line(w); for (let x = 0; x < w; x++) out[y * w + x] = d[x]; }
  return Float32Array.from(out, (q) => Math.sqrt(Math.min(q, 1e6)));
}

export const cellAt = (cells: Uint8Array, cols: number, rows: number, x: number, y: number): number =>
  cells[Math.max(0, Math.min(rows - 1, y)) * cols + Math.max(0, Math.min(cols - 1, x))];

export function measure(cells: Uint8Array, cols: number, rows: number): Field {
  const w = (cols + PAD * 2) * FINE, h = (rows + PAD * 2) * FINE;
  const sets = [new Uint8Array(w * h), new Uint8Array(w * h), new Uint8Array(w * h)];
  for (let j = 0; j < h; j++) {
    const y = (j + 0.5) / FINE - PAD, cy = Math.floor(y), fy = y - cy;
    for (let i = 0; i < w; i++) {
      const x = (i + 0.5) / FINE - PAD, cx = Math.floor(x), fx = x - cx;
      const c = cellAt(cells, cols, rows, cx, cy);
      if (MATTE.has(c)) {
        if (c === Cell.SlopeUp ? fy > 1 - fx : c === Cell.SlopeDown ? fy > fx : true) sets[0][j * w + i] = 1;
      } else if (CLEAR.has(c)) sets[1][j * w + i] = 1;
      else if (c === Cell.PaneV) { if (Math.abs(fx - 0.5) < 0.17) sets[1][j * w + i] = 1; }
      else if (c === Cell.PaneH) { if (Math.abs(fy - 0.5) < 0.17) sets[1][j * w + i] = 1; }
      else if (c === Cell.Water) sets[2][j * w + i] = 1;
    }
  }
  const signed = sets.map((s) => {
    const out = distance(s, w, h), inn = distance(s.map((v) => 1 - v), w, h);
    return Float32Array.from(out, (d, k) => Math.max(-8, Math.min(8, (d > 0 ? d - 0.5 : 0.5 - inn[k]) / FINE)));
  });
  return { w, h, solid: soften(signed[0], w, h), glass: soften(signed[1], w, h), water: signed[2] };
}

/** A light blur: corners get the roundness of worn stone. */
function soften(a: Float32Array, w: number, h: number): Float32Array {
  const b = new Float32Array(a.length);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const l = i ? i - 1 : 0, r = i < w - 1 ? i + 1 : i, u = j ? j - 1 : 0, d = j < h - 1 ? j + 1 : j;
    b[j * w + i] = (a[j * w + i] * 4 + (a[j * w + l] + a[j * w + r] + a[u * w + i] + a[d * w + i]) * 2 + a[u * w + l] + a[u * w + r] + a[d * w + l] + a[d * w + r]) / 16;
  }
  return b;
}

export function fieldTexture(gl: GL, f: Field, old?: WebGLTexture): WebGLTexture {
  const t = old ?? gl.createTexture()!;
  const px = new Float32Array(f.w * f.h * 4);
  for (let i = 0; i < f.solid.length; i++) { px[i * 4] = f.solid[i]; px[i * 4 + 1] = f.glass[i]; px[i * 4 + 2] = f.water[i]; px[i * 4 + 3] = 1; }
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, f.w, f.h, 0, gl.RGBA, gl.FLOAT, px);
  params(gl, gl.LINEAR, gl.CLAMP_TO_EDGE);
  return t;
}

const SKIN: Record<number, [Matter, number]> = {
  [Cell.Brick]: ['brick', 0x7a4a36], [Cell.SlopeUp]: ['brick', 0x7a4a36], [Cell.SlopeDown]: ['brick', 0x7a4a36],
  [Cell.Iron]: ['iron', 0x5a6068], [Cell.Embers]: ['coal', 0x2a1c18], [Cell.Sand]: ['sand', 0xb89a70],
};

/** The masses, cut along the line where the distance is zero: a front face, and edges going into depth. */
export function masses(f: Field, cells: Uint8Array, cols: number, rows: number, m = new Mesh()): Mesh {
  const S = 2, w = Math.floor(f.w / S) - 1, h = Math.floor(f.h / S) - 1;
  const val = (i: number, j: number) => {
    const a = f.solid[j * S * f.w + i * S];
    // stone is never straight: a small wander of the edge, larger than a joint, smaller than a foot
    const x = i * 0.61, y = j * 0.57;
    return Math.abs(a) > 0.8 ? a : a + (Math.sin(x * 0.7 + Math.sin(y * 0.9) * 1.7) + Math.sin(y * 0.8 + x * 0.33)) * 0.018;
  };
  const pos = (k: number) => (k * S + 0.5) / FINE - PAD;
  let seen: [Matter, number] = SKIN[Cell.Brick];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const a = val(i, j), b = val(i + 1, j), c = val(i + 1, j + 1), d = val(i, j + 1);
    if (a > 0 && b > 0 && c > 0 && d > 0) continue;
    const x0 = pos(i), x1 = pos(i + 1), y0 = pos(j), y1 = pos(j + 1);
    const cell = cellAt(cells, cols, rows, Math.floor((x0 + x1) / 2), Math.floor((y0 + y1) / 2));
    seen = SKIN[cell] ?? near(cells, cols, rows, (x0 + x1) / 2, (y0 + y1) / 2) ?? seen;
    m.mat(seen[0], seen[1]);
    if (a <= 0 && b <= 0 && c <= 0 && d <= 0) {
      // deep inside, one face for the lot is enough, but the mesh is small: keep it simple
      m.quad([x0, y0, FRONT], [x1, y0, FRONT], [x1, y1, FRONT], [x0, y1, FRONT], [0, 0, -1]);
      continue;
    }
    const P = [[x0, y0, a], [x1, y0, b], [x1, y1, c], [x0, y1, d]] as const;
    const poly: [number, number][] = [];
    const cuts: [number, number][] = [];
    for (let k = 0; k < 4; k++) {
      const p = P[k], q = P[(k + 1) % 4];
      if (p[2] <= 0) poly.push([p[0], p[1]]);
      if (p[2] <= 0 !== q[2] <= 0) {
        const t = p[2] / (p[2] - q[2]), at: [number, number] = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
        poly.push(at); cuts.push(at);
      }
    }
    for (let k = 1; k + 1 < poly.length; k++) for (const p of [poly[0], poly[k], poly[k + 1]]) m.v(p[0], p[1], FRONT, 0, 0, -1);
    if (cuts.length >= 2) {
      const [s, e] = cuts, gx = b + c - a - d, gy = c + d - a - b, l = Math.hypot(gx, gy) || 1;
      m.quad([s[0], s[1], FRONT], [e[0], e[1], FRONT], [e[0], e[1], BACK], [s[0], s[1], BACK], [gx / l, gy / l, 0]);
    }
  }
  return m;
}

function near(cells: Uint8Array, cols: number, rows: number, x: number, y: number): [Matter, number] | null {
  for (const [dx, dy] of [[0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35], [0.35, 0.35], [-0.35, 0.35], [0.35, -0.35], [-0.35, -0.35]]) {
    const s = SKIN[cellAt(cells, cols, rows, Math.floor(x + dx), Math.floor(y + dy))];
    if (s) return s;
  }
  return null;
}
