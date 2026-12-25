// Modelling for a miniature set: felt, wool, card, wood, salt for snow. x right, y down, z away from the eye; play happens at z = 0.
// Vertex, 32 bytes: position (3 floats); where it is on the object, so that the fibres move with it (3 floats); normal (3 signed bytes) and fluff or glow; colour and matter.
import type { GL } from './gl';

export const M = { felt: 0, snow: 1, wood: 2, card: 3, knit: 4, glow: 5, sky: 6, bead: 7, metal: 8, leather: 9, cotton: 10 } as const;
export type Matter = keyof typeof M;
export type V3 = readonly [number, number, number];
export type P2 = readonly [number, number];
export const VERT = 32;

/** 3 x 4, by columns. */
export type Mat = readonly number[];
export const ID: Mat = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
export const mul = (a: Mat, b: Mat): Mat => {
  const o: number[] = [];
  for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) o.push(a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2] + (c === 3 ? a[9 + r] : 0));
  return o;
};
export const move = (x: number, y: number, z: number): Mat => [1, 0, 0, 0, 1, 0, 0, 0, 1, x, y, z];
export const size = (x: number, y = x, z = x): Mat => [x, 0, 0, 0, y, 0, 0, 0, z, 0, 0, 0];
export const rz = (a: number): Mat => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, -s, c, 0, 0, 0, 1, 0, 0, 0]; };
export const ry = (a: number): Mat => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 1, 0, s, 0, c, 0, 0, 0]; };
export const rx = (a: number): Mat => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, s, 0, -s, c, 0, 0, 0]; };
export const chain = (...m: Mat[]): Mat => m.reduce(mul);
export const put = (m: Mat, p: V3): V3 => [m[0] * p[0] + m[3] * p[1] + m[6] * p[2] + m[9], m[1] * p[0] + m[4] * p[1] + m[7] * p[2] + m[10], m[2] * p[0] + m[5] * p[1] + m[8] * p[2] + m[11]];

export function rng(seed: number): () => number { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
/** Smooth noise of one or two numbers, about -1 to 1. */
const hash = (x: number, y: number) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1; };
export const noise = (x: number, y = 0): number => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; };

export class Mesh {
  buf = new ArrayBuffer(1 << 18); f = new Float32Array(this.buf); b = new Int8Array(this.buf); u = new Uint8Array(this.buf);
  n = 0; m: Mat = ID;
  private r = 128; private g = 128; private bl = 128; private k = 0; private e = 0; private nm: number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1];

  /** Matter, colour, and `more`: length of the fluff in tiles (felt, cotton) or light given (glow, 0 to 1). */
  mat(matter: Matter, colour: number, more = 0): this {
    this.r = (colour >> 16) & 255; this.g = (colour >> 8) & 255; this.bl = colour & 255; this.k = M[matter];
    this.e = Math.min(127, Math.round(matter === 'felt' || matter === 'cotton' ? more * 254 : more * 127));
    return this;
  }
  /** Everything added next is placed by this matrix. */
  at(m: Mat): this {
    this.m = m;
    // normals follow the inverse transpose: the cofactors
    this.nm = [m[4] * m[8] - m[5] * m[7], m[5] * m[6] - m[3] * m[8], m[3] * m[7] - m[4] * m[6], m[2] * m[7] - m[1] * m[8], m[0] * m[8] - m[2] * m[6], m[1] * m[6] - m[0] * m[7], m[1] * m[5] - m[2] * m[4], m[2] * m[3] - m[0] * m[5], m[0] * m[4] - m[1] * m[3]];
    return this;
  }
  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, qx = x, qy = y, qz = z): void {
    if ((this.n + 1) * VERT > this.buf.byteLength) { const big = new ArrayBuffer(this.buf.byteLength * 2); new Uint8Array(big).set(this.u); this.buf = big; this.f = new Float32Array(big); this.b = new Int8Array(big); this.u = new Uint8Array(big); }
    const o = this.n * 8, k = this.n * VERT, m = this.m, t = this.nm, f = this.f;
    f[o] = m[0] * x + m[3] * y + m[6] * z + m[9]; f[o + 1] = m[1] * x + m[4] * y + m[7] * z + m[10]; f[o + 2] = m[2] * x + m[5] * y + m[8] * z + m[11];
    f[o + 3] = qx; f[o + 4] = qy; f[o + 5] = qz;
    const a = t[0] * nx + t[3] * ny + t[6] * nz, b = t[1] * nx + t[4] * ny + t[7] * nz, c = t[2] * nx + t[5] * ny + t[8] * nz, l = 127 / (Math.hypot(a, b, c) || 1);
    this.b[k + 24] = a * l; this.b[k + 25] = b * l; this.b[k + 26] = c * l; this.b[k + 27] = this.e;
    this.u[k + 28] = this.r; this.u[k + 29] = this.g; this.u[k + 30] = this.bl; this.u[k + 31] = this.k;
    this.n++;
  }
  tri(a: V3, b: V3, c: V3, n?: V3): this {
    if (!n) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; }
    for (const p of [a, b, c]) this.v(p[0], p[1], p[2], n[0], n[1], n[2]);
    return this;
  }
  quad(a: V3, b: V3, c: V3, d: V3, n?: V3): this { return this.tri(a, b, c, n).tri(a, c, d, n ?? undefined); }

  /** A grid of points with soft normals. `P(u, v)` for u and v from 0 to 1; `flip` turns it inside out. */
  sheet(nu: number, nv: number, P: (u: number, v: number) => V3, flip = false, Q?: (u: number, v: number) => V3): this {
    const pts: V3[] = [], nor: V3[] = [], at = (i: number, j: number) => pts[j * (nu + 1) + i];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pts.push(P(i / nu, j / nv));
    const e = 1e-3, s = flip ? -1 : 1;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, a = P(Math.max(0, u - e), v), b = P(Math.min(1, u + e), v), c = P(u, Math.max(0, v - e)), d = P(u, Math.min(1, v + e));
      let ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2]; const vx = d[0] - c[0], vy = d[1] - c[1], vz = d[2] - c[2];
      if (Math.hypot(ux, uy, uz) < 2e-5) { const w = P(u, Math.min(0.98, Math.max(0.02, v))), w2 = P(Math.min(1, u + e * 4), Math.min(0.98, Math.max(0.02, v))); ux = w2[0] - w[0]; uy = w2[1] - w[1]; uz = w2[2] - w[2]; }
      let N: V3 = [s * (uy * vz - uz * vy), s * (uz * vx - ux * vz), s * (ux * vy - uy * vx)];
      const L = Math.hypot(N[0], N[1], N[2]); N = L > 1e-12 ? [N[0] / L, N[1] / L, N[2] / L] : [0, v < 0.5 ? -1 : 1, 0]; nor.push(N);
    }
    const one = (i: number, j: number) => { const p = at(i, j), n = nor[j * (nu + 1) + i], q = Q ? Q(i / nu, j / nv) : p; this.v(p[0], p[1], p[2], n[0], n[1], n[2], q[0], q[1], q[2]); };
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { one(i, j); one(i + 1, j); one(i + 1, j + 1); one(i, j); one(i + 1, j + 1); one(i, j + 1); }
    return this;
  }
  /** A ball, squashed and dented as hands would leave it. */
  blob(x: number, y: number, z: number, a: number, b = a, c = a, dent = 0.03, n = 16): this {
    const s = x * 3.1 + y * 1.7;
    return this.sheet(n * 2, n, (u, v) => { const t = u * Math.PI * 2, p = v * Math.PI, k = 1 + dent * noise(Math.cos(t) * Math.sin(p) * 2.2 + s, Math.cos(p) * 2.2 + Math.sin(t) * Math.sin(p) * 1.9 + z); return [x + a * k * Math.sin(p) * Math.cos(t), y - b * k * Math.cos(p), z + c * k * Math.sin(p) * Math.sin(t)]; }, true);
  }
  /** A limb along points, with its thickness, closed and round at both ends. `flat` squashes it in depth. */
  limb(pts: readonly V3[], r: (t: number) => number, sides = 14, flat = 1, knit = 0): this {
    const n = pts.length - 1, cap = 0.0001;
    const at = (t: number): V3 => { const k = Math.min(n - 1e-6, Math.max(0, t * n)), i = Math.floor(k), f = k - i, p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n, i + 2)]; const c = (a: number, b: number, d: number, e: number) => b + 0.5 * f * (d - a + f * (2 * a - 5 * b + 4 * d - e + f * (3 * (b - d) + e - a))); return [c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1]), c(p0[2], p1[2], p2[2], p3[2])]; };
    const rows = Math.max(8, n * 6);
    return this.sheet(sides, rows, (u, v) => {
      const p = at(v), a = at(Math.max(0, v - 0.02)), b = at(Math.min(1, v + 0.02)); let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
      let ux = ty, uy = -tx, uz = 0; const ul = Math.hypot(ux, uy); if (ul < 1e-3) { ux = 1; uy = 0; } else { ux /= ul; uy /= ul; }
      const wx = ty * uz - tz * uy, wy = tz * ux - tx * uz, wz = tx * uy - ty * ux, R = Math.max(cap, r(v)), c = Math.cos(u * 6.28318) * R, s = Math.sin(u * 6.28318) * R * flat;
      return [p[0] + ux * c + wx * s, p[1] + uy * c + wy * s, p[2] + uz * c + wz * s];
    }, false, knit ? (u, v) => [u * knit, v * knit * 2.2, 0] : undefined);
  }
  /** Turned around a standing axis; `line` is [radius, y]. `wave` frills the lower edge. */
  lathe(x: number, y: number, z: number, line: (v: number) => P2, sides = 28, rows = 10, wave = (_t: number, _v: number): P2 => [0, 0]): this {
    return this.sheet(sides, rows, (u, v) => { const t = u * 6.28318, [r, h] = line(v), w = wave(t, v); return [x + (r + w[0]) * Math.cos(t), y + h + w[1], z + (r + w[0]) * Math.sin(t)]; }, true);
  }
  /** A box with broken edges. */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, e = 0.03): this {
    e = Math.min(e, (x1 - x0) / 3, (y1 - y0) / 3, (z1 - z0) / 3);
    const lo = [x0, y0, z0], hi = [x1, y1, z1];
    for (let a = 0; a < 3; a++) for (const s of [0, 1]) {
      const b = (a + 1) % 3, c = (a + 2) % 3, n = [0, 0, 0]; n[a] = s ? 1 : -1;
      const p = (i: number, j: number, inn: number): V3 => { const q = [0, 0, 0]; q[a] = s ? hi[a] : lo[a]; q[b] = i ? hi[b] - e : lo[b] + e; q[c] = j ? hi[c] - e : lo[c] + e; if (inn) { q[a] += s ? -e : e; } return q as unknown as V3; };
      this.quad(p(0, 0, 0), p(1, 0, 0), p(1, 1, 0), p(0, 1, 0), n as unknown as V3);
      // the broken edges towards the two next axes
      for (const t of [0, 1]) {
        const nb = [0, 0, 0]; nb[a] = n[a]; nb[b] = t ? 1 : -1;
        const A = [0, 0, 0], B = [0, 0, 0], C = [0, 0, 0], D = [0, 0, 0];
        A[a] = B[a] = s ? hi[a] : lo[a]; A[b] = B[b] = t ? hi[b] - e : lo[b] + e; C[a] = D[a] = s ? hi[a] - e : lo[a] + e; C[b] = D[b] = t ? hi[b] : lo[b];
        A[c] = D[c] = lo[c] + e; B[c] = C[c] = hi[c] - e;
        this.quad(A as unknown as V3, B as unknown as V3, C as unknown as V3, D as unknown as V3, nb as unknown as V3);
      }
    }
    return this;
  }
  /** A sheet of card or plywood lying flat, cut along an outline seen from above ([x, z]), from height y to y + t. */
  plate(line: readonly P2[], y: number, t: number, edge?: number, top?: { matter: Matter; colour: number; fluff?: number }): this {
    const n = line.length; let cx = 0, cz = 0; for (const p of line) { cx += p[0] / n; cz += p[1] / n; }
    const keep = [this.r, this.g, this.bl, this.k, this.e];
    if (edge !== undefined) { this.r = (edge >> 16) & 255; this.g = (edge >> 8) & 255; this.bl = edge & 255; }
    const nn = line.map((_, i) => { const a = line[(i + n - 1) % n], b = line[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l] as const; });
    let area = 0; for (let i = 0; i < n; i++) { const a = line[i], b = line[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
    const s = area > 0 ? 1 : -1;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = line[i], b = line[j], p = nn[i], q = nn[j]; this.v(a[0], y, a[1], p[0] * s, 0, p[1] * s); this.v(b[0], y, b[1], q[0] * s, 0, q[1] * s); this.v(b[0], y + t, b[1], q[0] * s, 0, q[1] * s); this.v(a[0], y, a[1], p[0] * s, 0, p[1] * s); this.v(b[0], y + t, b[1], q[0] * s, 0, q[1] * s); this.v(a[0], y + t, a[1], p[0] * s, 0, p[1] * s); }
    [this.r, this.g, this.bl, this.k, this.e] = keep;
    if (top) this.mat(top.matter, top.colour, top.fluff ?? 0);
    for (let i = 0; i < n; i++) { const a = line[i], b = line[(i + 1) % n]; this.v(cx, y, cz, 0, -1, 0); this.v(a[0], y, a[1], 0, -1, 0); this.v(b[0], y, b[1], 0, -1, 0); }
    [this.r, this.g, this.bl, this.k, this.e] = keep;
    return this;
  }
}

export interface Drawn { vao: WebGLVertexArrayObject; vbo: WebGLBuffer; n: number; room: number }
export const ATTRIBS = ['pos', 'obj', 'nrm', 'col'];
export function drawn(gl: GL): Drawn {
  const vbo = gl.createBuffer()!, vao = gl.createVertexArray()!;
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, VERT, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, VERT, 12);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.BYTE, true, VERT, 24);
  gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, false, VERT, 28);
  gl.bindVertexArray(null);
  return { vao, vbo, n: 0, room: 0 };
}
export function fill(gl: GL, d: Drawn, m: Mesh, live = false): void {
  gl.bindBuffer(gl.ARRAY_BUFFER, d.vbo);
  const bytes = m.n * VERT;
  if (d.room < bytes) gl.bufferData(gl.ARRAY_BUFFER, (d.room = live ? m.buf.byteLength : bytes), live ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, m.u, 0, bytes); d.n = m.n;
}
