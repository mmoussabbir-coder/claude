// Modelling: the matte things of the scenery, as real shapes in depth. x right, y down, z away from the eye; she lives at z = 0.
// Vertex: position (3 floats), normal (3 signed bytes) and glow (1 byte), colour (3 bytes) and matter (1 byte): 20 bytes.
import type { GL } from './gl';

/** What a surface is made of: the shader (shaders/scene.ts) gives each its grain, its wear and its shine. */
export const M = { brick: 0, stone: 1, iron: 2, wood: 3, plaster: 4, glow: 5, sky: 6, leather: 7, sand: 8, copper: 9, soot: 10, coal: 11, limewash: 12 } as const;
export type Matter = keyof typeof M;

export type V3 = readonly [number, number, number];
export type P2 = readonly [number, number];

export const VERT = 20;

export class Mesh {
  buf = new ArrayBuffer(1 << 16);
  f = new Float32Array(this.buf);
  b = new Int8Array(this.buf);
  u = new Uint8Array(this.buf);
  /** Vertices so far; three make a face. */
  n = 0;
  private r = 120; private g = 110; private bl = 100; private m = 0; private e = 0;

  /** Colour, matter and glow (0 to 1) of what is added next. */
  mat(matter: Matter, colour: number, glow = 0): this {
    this.r = (colour >> 16) & 255; this.g = (colour >> 8) & 255; this.bl = colour & 255;
    this.m = M[matter]; this.e = Math.round(glow * 127);
    return this;
  }

  v(x: number, y: number, z: number, nx: number, ny: number, nz: number): void {
    if ((this.n + 1) * VERT > this.buf.byteLength) {
      const bigger = new ArrayBuffer(this.buf.byteLength * 2);
      new Uint8Array(bigger).set(this.u);
      this.buf = bigger; this.f = new Float32Array(bigger); this.b = new Int8Array(bigger); this.u = new Uint8Array(bigger);
    }
    const o = this.n * 5, k = this.n * VERT;
    this.f[o] = x; this.f[o + 1] = y; this.f[o + 2] = z;
    this.b[k + 12] = nx * 127; this.b[k + 13] = ny * 127; this.b[k + 14] = nz * 127; this.b[k + 15] = this.e;
    this.u[k + 16] = this.r; this.u[k + 17] = this.g; this.u[k + 18] = this.bl; this.u[k + 19] = this.m;
    this.n++;
  }

  quad(a: V3, b: V3, c: V3, d: V3, n?: V3): this {
    if (!n) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
      let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      const l = Math.hypot(x, y, z) || 1;
      x /= l; y /= l; z /= l;
      n = [x, y, z];
    }
    for (const p of [a, b, c, a, c, d]) this.v(p[0], p[1], p[2], n[0], n[1], n[2]);
    return this;
  }

  /** A box; `t` turns it in the plane of the picture around its middle. The edges are broken by `bevel`, as on anything that has been used. */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, t = 0, bevel = 0.04): this {
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, c = Math.cos(t), s = Math.sin(t);
    const e = Math.min(bevel, (x1 - x0) / 3, (y1 - y0) / 3, (z1 - z0) / 3);
    const P = (x: number, y: number, z: number): V3 => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c, z];
    const N = (x: number, y: number, z: number): V3 => { const l = Math.hypot(x, y, z); return [(x * c - y * s) / l, (x * s + y * c) / l, z / l]; };
    this.quad(P(x0 + e, y0 + e, z0), P(x1 - e, y0 + e, z0), P(x1 - e, y1 - e, z0), P(x0 + e, y1 - e, z0), N(0, 0, -1));
    for (const [ax, ay, bx, by, nx, ny] of [[x0, y0, x1, y0, 0, -1], [x1, y0, x1, y1, 1, 0], [x1, y1, x0, y1, 0, 1], [x0, y1, x0, y0, -1, 0]] as const) {
      const dx = Math.sign(bx - ax) * e, dy = Math.sign(by - ay) * e;
      this.quad(P(ax + dx - nx * e, ay + dy - ny * e, z0), P(bx - dx - nx * e, by - dy - ny * e, z0), P(bx - dx, by - dy, z0 + e), P(ax + dx, ay + dy, z0 + e), N(nx, ny, -1));
      this.quad(P(ax + dx, ay + dy, z0 + e), P(bx - dx, by - dy, z0 + e), P(bx - dx, by - dy, z1), P(ax + dx, ay + dy, z1), N(nx, ny, 0));
      this.quad(P(bx - dx, by - dy, z0 + e), P(bx - dx, by - dy, z1), P(bx + ny * 0 - nx * e * 0 + (dx ? 0 : -nx * e), by + (dy ? 0 : -ny * e), z1), P(bx + (dx ? 0 : -nx * e), by + (dy ? 0 : -ny * e), z0 + e), N(nx + Math.sign(dx), ny + Math.sign(dy), 0));
    }
    return this;
  }

  /** A tube of any thickness along a line of points: pipes, chains, ropes, legs. `r` may change along it. */
  tube(pts: readonly V3[], r: number | ((t: number) => number), sides = 10): this {
    const at = (i: number) => (typeof r === 'number' ? r : r(i / (pts.length - 1)));
    let pa: V3[] | null = null, pn: V3[] | null = null;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], p = pts[i], R = at(i);
      let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2];
      const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
      // one direction across, the other from it
      let ux = ty, uy = -tx, uz = 0; const ul = Math.hypot(ux, uy);
      if (ul < 1e-3) { ux = 1; uy = 0; } else { ux /= ul; uy /= ul; }
      const wx = ty * uz - tz * uy, wy = tz * ux - tx * uz, wz = tx * uy - ty * ux;
      const ring: V3[] = [], norm: V3[] = [];
      for (let k = 0; k <= sides; k++) {
        const g = (k / sides) * Math.PI * 2, c = Math.cos(g), s = Math.sin(g);
        const n: V3 = [ux * c + wx * s, uy * c + wy * s, uz * c + wz * s];
        norm.push(n); ring.push([p[0] + n[0] * R, p[1] + n[1] * R, p[2] + n[2] * R]);
      }
      if (pa && pn) for (let k = 0; k < sides; k++) {
        const put = (v: V3, n: V3) => this.v(v[0], v[1], v[2], n[0], n[1], n[2]);
        put(pa[k], pn[k]); put(pa[k + 1], pn[k + 1]); put(ring[k + 1], norm[k + 1]);
        put(pa[k], pn[k]); put(ring[k + 1], norm[k + 1]); put(ring[k], norm[k]);
      }
      pa = ring; pn = norm;
    }
    return this;
  }

  /** Turned on a lathe around an axis standing at (x, z): `line` gives [radius, y] from top to bottom. */
  lathe(x: number, y: number, z: number, line: readonly P2[], sides = 20, tilt = 0): this {
    const c0 = Math.cos(tilt), s0 = Math.sin(tilt);
    // slope of each piece; where two pieces meet at less than a corner, they share one normal so that the curve shows no facet
    const slope = line.slice(1).map(([r1, y1], i) => { const [r0, y0] = line[i], l = Math.hypot(r1 - r0, y1 - y0) || 1; return [(y1 - y0) / l, -(r1 - r0) / l] as const; });
    const at = (i: number, other: number): readonly [number, number] => {
      const p = slope[i], q = slope[other];
      if (!q || p[0] * q[0] + p[1] * q[1] < 0.72) return p;
      const x = p[0] + q[0], yy = p[1] + q[1], l = Math.hypot(x, yy); return [x / l, yy / l];
    };
    for (let i = 0; i + 1 < line.length; i++) {
      const [r0, y0] = line[i], [r1, y1] = line[i + 1], n0 = at(i, i - 1), n1 = at(i, i + 1);
      for (let k = 0; k < sides; k++) {
        const a = (k / sides) * Math.PI * 2, b = ((k + 1) / sides) * Math.PI * 2;
        const put = (r: number, yy: number, g: number, n: readonly [number, number]) => {
          const px = Math.cos(g) * r, nx = Math.cos(g) * n[0], ny = n[1];
          this.v(x + px * c0 - yy * s0, y + px * s0 + yy * c0, z + Math.sin(g) * r, nx * c0 - ny * s0, nx * s0 + ny * c0, Math.sin(g) * n[0]);
        };
        put(r0, y0, a, n0); put(r0, y0, b, n0); put(r1, y1, b, n1); put(r0, y0, a, n0); put(r1, y1, b, n1); put(r1, y1, a, n1);
      }
    }
    return this;
  }

  /** A flat outline pushed into depth: arches, brackets, gears. The outline turns clockwise as seen, `fan` around its middle. */
  slab(line: readonly P2[], z0: number, z1: number, closed = true): this {
    let cx = 0, cy = 0;
    for (const p of line) { cx += p[0] / line.length; cy += p[1] / line.length; }
    const n = line.length;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = line[i], b = line[(i + 1) % n];
      if (closed) for (const p of [[cx, cy], a, b] as const) this.v(p[0], p[1], z0, 0, 0, -1);
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      this.quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], [(b[1] - a[1]) / l, -(b[0] - a[0]) / l, 0]);
    }
    return this;
  }

  /** A band between two lines of the same length: the face of an arch or of a hood, with its inner edge going into depth. */
  band(outer: readonly P2[], inner: readonly P2[], z0: number, z1: number): this {
    for (let i = 0; i + 1 < outer.length; i++) {
      const a = outer[i], b = outer[i + 1], c = inner[i + 1], d = inner[i];
      this.quad([a[0], a[1], z0], [b[0], b[1], z0], [c[0], c[1], z0], [d[0], d[1], z0], [0, 0, -1]);
      const l = Math.hypot(c[0] - d[0], c[1] - d[1]) || 1;
      this.quad([d[0], d[1], z0], [c[0], c[1], z0], [c[0], c[1], z1], [d[0], d[1], z1], [-(c[1] - d[1]) / l, (c[0] - d[0]) / l, 0]);
      const m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      this.quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], [(b[1] - a[1]) / m, -(b[0] - a[0]) / m, 0]);
    }
    return this;
  }
}

export interface Drawn { vao: WebGLVertexArrayObject; vbo: WebGLBuffer; n: number }

export const MESH_ATTRIBS = ['pos', 'nrm', 'col'];

export function meshVao(gl: GL, vbo: WebGLBuffer): WebGLVertexArrayObject {
  const vao = gl.createVertexArray()!;
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, VERT, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, VERT, 12);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, false, VERT, 16);
  gl.bindVertexArray(null);
  return vao;
}

export function upload(gl: GL, m: Mesh): Drawn {
  const vbo = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(m.buf, 0, m.n * VERT), gl.STATIC_DRAW);
  return { vao: meshVao(gl, vbo), vbo, n: m.n };
}

/** A mesh filled again at every picture: what moves. */
export class LiveMesh {
  mesh = new Mesh();
  private vbo: WebGLBuffer;
  private vao: WebGLVertexArrayObject;
  private room = 0;
  constructor(private gl: GL) {
    this.vbo = gl.createBuffer()!;
    this.vao = meshVao(gl, this.vbo);
  }
  begin(): Mesh { this.mesh.n = 0; return this.mesh; }
  draw(): void {
    const { gl, mesh } = this;
    if (!mesh.n) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    if (this.room < mesh.buf.byteLength) gl.bufferData(gl.ARRAY_BUFFER, (this.room = mesh.buf.byteLength), gl.DYNAMIC_DRAW);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, mesh.u, 0, mesh.n * VERT);
    gl.bindVertexArray(this.vao);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.n);
  }
}
