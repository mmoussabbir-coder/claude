// Glass: everything blown or pulled. One shape does it all: a line in space with a thickness that changes along it.
// The shader knows it is round, so four numbers per point give a perfect surface, front and back.
import type { GL } from './gl';
import type { V3 } from './mesh';

/** Position 3, direction 3, side 1, radius 1, slope 1, wall 1 (floats), colour 4 bytes, heat-ribs-frost-swirl 4 bytes. */
const FLOATS = 12;
const BYTES = FLOATS * 4;

export interface GlassLook {
  /** Colour of the light that goes through a good thickness of it. */
  tint: number;
  /** 0: a full rod. Otherwise the thickness of the wall, as a part of the radius. */
  wall?: number;
  /** 0 to 1: glows. */
  heat?: number;
  /** Optic ribs along the piece, as from a dip mould: how many (0 none). */
  ribs?: number;
  /** 0 clear to 1 sandblasted. */
  frost?: number;
  /** A thread of white or colour turning around, 0 to 1. */
  swirl?: number;
}

export class Tubes {
  buf = new ArrayBuffer(1 << 16);
  f = new Float32Array(this.buf);
  u = new Uint8Array(this.buf);
  n = 0;

  private put(p: V3, t: V3, side: number, r: number, slope: number, wall: number, look: GlassLook): void {
    if ((this.n + 1) * BYTES > this.buf.byteLength) {
      const bigger = new ArrayBuffer(this.buf.byteLength * 2);
      new Uint8Array(bigger).set(this.u);
      this.buf = bigger; this.f = new Float32Array(bigger); this.u = new Uint8Array(bigger);
    }
    const o = this.n * FLOATS, k = this.n * BYTES;
    this.f[o] = p[0]; this.f[o + 1] = p[1]; this.f[o + 2] = p[2];
    this.f[o + 3] = t[0]; this.f[o + 4] = t[1]; this.f[o + 5] = t[2];
    this.f[o + 6] = side; this.f[o + 7] = r; this.f[o + 8] = slope; this.f[o + 9] = wall;
    this.u[k + 40] = (look.tint >> 16) & 255; this.u[k + 41] = (look.tint >> 8) & 255; this.u[k + 42] = look.tint & 255; this.u[k + 43] = 255;
    this.u[k + 44] = (look.heat ?? 0) * 255; this.u[k + 45] = look.ribs ?? 0; this.u[k + 46] = (look.frost ?? 0) * 255; this.u[k + 47] = (look.swirl ?? 0) * 255;
    this.n++;
  }

  /** `r` gives the radius from 0 (first point) to 1 (last). Let it end at 0 for a closed, round end. */
  tube(pts: readonly V3[], r: (t: number) => number, look: GlassLook): this {
    const n = pts.length;
    const wall = look.wall ?? 0;
    let pp: V3 | null = null, pt: V3 = [0, 1, 0], pr = 0, ps = 0;
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], p = pts[i];
      const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1;
      const t: V3 = [dx / l, dy / l, dz / l];
      const ra = r(Math.max(0, i - 1) / (n - 1)), rb = r(Math.min(n - 1, i + 1) / (n - 1)), R = Math.max(0.0005, r(i / (n - 1)));
      const slope = Math.max(-6, Math.min(6, (rb - ra) / l));
      if (pp) {
        this.put(pp, pt, -1, pr, ps, wall, look); this.put(pp, pt, 1, pr, ps, wall, look); this.put(p, t, 1, R, slope, wall, look);
        this.put(pp, pt, -1, pr, ps, wall, look); this.put(p, t, 1, R, slope, wall, look); this.put(p, t, -1, R, slope, wall, look);
      }
      pp = p; pt = t; pr = R; ps = slope;
    }
    return this;
  }

  /** A blown piece standing on (x, y), `h` high, from its foot up: `line` is a list of [height 0..1, radius]. Smoothed between the points. */
  blown(x: number, y: number, z: number, h: number, line: readonly (readonly [number, number])[], look: GlassLook, tilt = 0, steps = 40): this {
    const pts: V3[] = [];
    for (let i = 0; i <= steps; i++) {
      // closer points near both ends, where the shape turns fastest
      const t = 0.5 - 0.5 * Math.cos((i / steps) * Math.PI), d = t * h;
      pts.push([x + Math.sin(tilt) * d, y - Math.cos(tilt) * d, z]);
    }
    const at = profile(line);
    return this.tube(pts, (i) => at(0.5 - 0.5 * Math.cos(i * Math.PI)), look);
  }
}

/** A smooth line through given heights and radii (Catmull-Rom, never negative). */
export function profile(line: readonly (readonly [number, number])[]): (t: number) => number {
  return (t) => {
    let i = 0;
    while (i < line.length - 2 && t > line[i + 1][0]) i++;
    const p0 = line[Math.max(0, i - 1)], p1 = line[i], p2 = line[i + 1], p3 = line[Math.min(line.length - 1, i + 2)];
    const span = p2[0] - p1[0] || 1, k = Math.max(0, Math.min(1, (t - p1[0]) / span));
    const m1 = ((p2[1] - p0[1]) / (p2[0] - p0[0] || 1)) * span, m2 = ((p3[1] - p1[1]) / (p3[0] - p1[0] || 1)) * span;
    const k2 = k * k, k3 = k2 * k;
    return Math.max(0, (2 * k3 - 3 * k2 + 1) * p1[1] + (k3 - 2 * k2 + k) * m1 + (-2 * k3 + 3 * k2) * p2[1] + (k3 - k2) * m2);
  };
}

export const TUBE_ATTRIBS = ['pos', 'dir', 'shape', 'tint', 'more'];

export class TubeBuffer {
  private vbo: WebGLBuffer;
  private vao: WebGLVertexArrayObject;
  private room = 0;
  n = 0;
  constructor(private gl: GL) {
    this.vbo = gl.createBuffer()!;
    this.vao = gl.createVertexArray()!;
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    const at = (i: number, n: number, type: number, norm: boolean, o: number) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, type, norm, BYTES, o); };
    at(0, 3, gl.FLOAT, false, 0); at(1, 3, gl.FLOAT, false, 12); at(2, 4, gl.FLOAT, false, 24);
    at(3, 4, gl.UNSIGNED_BYTE, true, 40); at(4, 4, gl.UNSIGNED_BYTE, true, 44);
    gl.bindVertexArray(null);
  }
  fill(t: Tubes): void {
    const { gl } = this;
    this.n = t.n;
    if (!t.n) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    if (this.room < t.buf.byteLength) gl.bufferData(gl.ARRAY_BUFFER, (this.room = t.buf.byteLength), gl.DYNAMIC_DRAW);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, t.u, 0, t.n * BYTES);
  }
  draw(): void {
    if (!this.n) return;
    this.gl.bindVertexArray(this.vao);
    this.gl.drawArrays(this.gl.TRIANGLES, 0, this.n);
  }
  free(): void { this.gl.deleteBuffer(this.vbo); this.gl.deleteVertexArray(this.vao); }
}
