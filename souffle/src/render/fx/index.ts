// What moves, burns and drifts, besides meshes, tubes and halos. The actors write into it during a picture; the renderer calls it at six places (HOOKS.md).
// Everything is pooled: after the first pictures nothing is allocated.
import { bind, onto, program, SCREEN_VS, target, type GL, type Prog, type Target } from '../gl';
import { Mesh, MESH_ATTRIBS, upload, type Drawn } from '../mesh';
import { FLAME_FS, FLAME_VS, HAZE_FS, HAZE_VS, MIST_FS, PART_FS, PART_VS, PUFF_FS, PUFF_VS, RAY_FS, RAY_VS, SHADE_BLOCK_FS, SHADE_VS, SHARD_FS, SHARD_VS, VEIL_FS } from './shaders';
import type { Frame } from '../index';

/** Made once, drawn anywhere, as often as wanted. Model it around its own zero. */
export class Model {
  gpu: Drawn | null = null;
  owner: GL | null = null;
  readonly mesh = new Mesh();
  constructor(build: (m: Mesh) => void) { build(this.mesh); }
}

const STRIDE = 16;
/** Instances of one kind: four times four numbers each. */
class Flock {
  f = new Float32Array(64 * STRIDE);
  n = 0;
  private vbo: WebGLBuffer | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private room = 0;
  constructor(private most: number) {}
  /** Where to write the next one, or -1 when there are too many. */
  next(): number {
    if (this.n >= this.most) return -1;
    if ((this.n + 1) * STRIDE > this.f.length) { const g = new Float32Array(this.f.length * 2); g.set(this.f); this.f = g; }
    const o = this.n++ * STRIDE; this.f.fill(0, o, o + STRIDE); return o;
  }
  draw(gl: GL, mode: number, count: number): void {
    if (!this.n) return;
    if (!this.vbo) {
      this.vbo = gl.createBuffer(); this.vao = gl.createVertexArray();
      gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
      for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, STRIDE * 4, i * 16); gl.vertexAttribDivisor(i, 1); }
    }
    gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    if (this.room < this.f.byteLength) gl.bufferData(gl.ARRAY_BUFFER, (this.room = this.f.byteLength), gl.DYNAMIC_DRAW);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.f, 0, this.n * STRIDE);
    gl.drawArraysInstanced(mode, 0, count, this.n);
  }
}

const MOST_PARTS = 640, PART = 16;

/** What an actor may write into. Colours are light: they may go over 1. */
export class FxPage {
  readonly parts: (Model | null)[] = new Array<Model | null>(MOST_PARTS).fill(null);
  readonly at = new Float32Array(MOST_PARTS * PART);
  count = 0;
  readonly shades = new Flock(256); readonly flames = new Flock(48); readonly rays = new Flock(96);
  readonly shards = new Flock(260); readonly hazes = new Flock(48); readonly puffs = new Flock(260);

  begin(): void { this.count = this.shades.n = this.flames.n = this.rays.n = this.shards.n = this.hazes.n = this.puffs.n = 0; }

  /** A model at a place, turned by `a`, stretched. Then, if wanted, `.heat()`, `.lit()`, `.bow()` for that same one. */
  part(m: Model, x: number, y: number, z = 0, a = 0, sx = 1, sy = 1): this {
    if (this.count >= MOST_PARTS) return this;
    const o = this.count * PART, f = this.at;
    this.parts[this.count++] = m;
    f.fill(0, o, o + PART);
    f[o] = x; f[o + 1] = y; f[o + 2] = z; f[o + 3] = Math.cos(a); f[o + 4] = Math.sin(a); f[o + 5] = sx; f[o + 6] = sy; f[o + 11] = 1;
    return this;
  }
  /** Reddens the last part around a point of the model. */
  heat(x: number, y: number, r: number, h: number): this { const o = (this.count - 1) * PART, f = this.at; f[o + 7] = x; f[o + 8] = y; f[o + 9] = r; f[o + 10] = h; return this; }
  /** How strong the `glow` matter of the last part is. */
  lit(k: number): this { this.at[(this.count - 1) * PART + 11] = k; return this; }
  /** Bends the last part sideways: `by` at the end, over `length`, from height `start` of the model. */
  bow(by: number, length: number, start = 0, deep = 0): this { const o = (this.count - 1) * PART, f = this.at; f[o + 12] = by; f[o + 13] = length; f[o + 14] = start; f[o + 15] = deep; return this; }

  /** Iron in her plane stops the light: a thick line. `dark` 1 lets nothing through. */
  shade(ax: number, ay: number, bx: number, by: number, r: number, dark = 1): void { const o = this.shades.next(); if (o >= 0) { const f = this.shades.f; f[o] = ax; f[o + 1] = ay; f[o + 2] = bx; f[o + 3] = by; f[o + 4] = r; f[o + 5] = dark; } }
  shadeBox(x0: number, y0: number, x1: number, y1: number, dark = 1): void { const o = this.shades.next(); if (o >= 0) { const f = this.shades.f; f[o] = x0; f[o + 1] = y0; f[o + 2] = x1; f[o + 3] = y1; f[o + 5] = dark; f[o + 6] = 1; } }

  /** Fire on a bed of coals `w` wide on each side of x, `h` high. `power` 0 to 1.3; `wind` leans it. */
  flame(x: number, y: number, z: number, w: number, h: number, power = 1, seed = 0, wind = 0, tongues = 7, r = 1, g = 1, b = 1): void {
    if (power <= 0.01) return;
    const o = this.flames.next(); if (o < 0) return; const f = this.flames.f;
    f[o] = x; f[o + 1] = y; f[o + 2] = z; f[o + 3] = seed; f[o + 4] = w; f[o + 5] = h; f[o + 6] = power; f[o + 7] = wind; f[o + 8] = r; f[o + 9] = g; f[o + 10] = b; f[o + 11] = tongues;
  }
  /** A ray one can play with: the same strength from end to end, dust inside. `split`: how far its colours have come apart. */
  ray(x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, r: number, g: number, b: number, power = 1, split = 0, z = 0): void {
    const o = this.rays.next(); if (o < 0) return; const f = this.rays.f;
    f[o] = x0; f[o + 1] = y0; f[o + 2] = x1; f[o + 3] = y1; f[o + 4] = r; f[o + 5] = g; f[o + 6] = b; f[o + 7] = power; f[o + 8] = w0; f[o + 9] = w1; f[o + 11] = split; f[o + 12] = z;
  }
  /** A flat piece of broken glass. `left`: how much of it is still there. */
  shard(x: number, y: number, z: number, size: number, tip: number, turn: number, seed: number, left: number, r: number, g: number, b: number, heat = 0): void {
    const o = this.shards.next(); if (o < 0) return; const f = this.shards.f;
    f[o] = x; f[o + 1] = y; f[o + 2] = z; f[o + 3] = size; f[o + 4] = tip; f[o + 5] = turn; f[o + 6] = seed; f[o + 7] = left; f[o + 8] = r; f[o + 9] = g; f[o + 10] = b; f[o + 11] = heat;
  }
  /** Trembling air: half width, half height, strength 0 to 1. */
  haze(x: number, y: number, z: number, hw: number, hh: number, power = 0.5, seed = 0): void {
    const o = this.hazes.next(); if (o < 0) return; const f = this.hazes.f;
    f[o] = x; f[o + 1] = y; f[o + 2] = z; f[o + 3] = power; f[o + 4] = hw; f[o + 5] = hh; f[o + 6] = seed;
  }
  /** A ripple in the air, of radius r. */
  ring(x: number, y: number, r: number, w: number, power: number, cr: number, cg: number, cb: number): void {
    const o = this.hazes.next(); if (o < 0) return; const f = this.hazes.f;
    f[o] = x; f[o + 1] = y; f[o + 2] = -0.6; f[o + 3] = power; f[o + 4] = f[o + 5] = r + w * 2; f[o + 7] = 1; f[o + 8] = cr; f[o + 9] = cg; f[o + 10] = cb; f[o + 11] = w;
  }
  /** Smoke (`white` 0) or steam (1). `glow`: lit from inside by embers. */
  puff(x: number, y: number, z: number, r: number, density: number, white: number, seed: number, turn = 0, stretch = 1, glow = 0): void {
    if (density < 0.004) return;
    const o = this.puffs.next(); if (o < 0) return; const f = this.puffs.f;
    f[o] = x; f[o + 1] = y; f[o + 2] = z; f[o + 3] = r; f[o + 4] = density; f[o + 5] = white; f[o + 6] = seed; f[o + 7] = glow; f[o + 8] = turn; f[o + 9] = stretch;
  }
}

const nowhere = new FxPage();
/** The page of this picture. (Without the hooks in the renderer, one writes into the void: nothing breaks.) */
export function fxOf(f: Frame): FxPage { const p = (f as Frame & { fx?: FxPage }).fx; if (p) return p; nowhere.begin(); return nowhere; }

type Common = (p: Prog) => void;

export class Fx extends FxPage {
  private P;
  private blank: WebGLVertexArrayObject;
  private fog!: Target; private mist!: Target;
  constructor(private gl: GL) {
    super();
    this.blank = gl.createVertexArray()!;
    this.P = {
      part: program(gl, PART_VS, PART_FS, MESH_ATTRIBS), shade: program(gl, SHADE_VS, SHADE_BLOCK_FS), flame: program(gl, FLAME_VS, FLAME_FS), ray: program(gl, RAY_VS, RAY_FS),
      shard: program(gl, SHARD_VS, SHARD_FS), haze: program(gl, HAZE_VS, HAZE_FS), puff: program(gl, PUFF_VS, PUFF_FS), mist: program(gl, SCREEN_VS, MIST_FS), veil: program(gl, SCREEN_VS, VEIL_FS),
    };
  }
  size(w: number, h: number): void {
    this.fog?.free(); this.mist?.free();
    this.fog = target(this.gl, w >> 2, h >> 2, ['rgba16f']); this.mist = target(this.gl, w >> 2, h >> 2, ['rgba16f']);
  }

  /** 1. With the matte shapes, depth on. `prepare` sets what the scene program of the room needs. */
  matte(common: Common, prepare: Common): void {
    if (!this.count) return;
    const { gl } = this, p = this.P.part, f = this.at; common(p); prepare(p);
    const shift = p.u('shift'), turn = p.u('turn'), hot = p.u('hot'), lit = p.u('lit'), bow = p.u('bow');
    for (let i = 0; i < this.count; i++) {
      const m = this.parts[i]!, o = i * PART;
      if (m.owner !== gl) { m.gpu = upload(gl, m.mesh); m.owner = gl; }
      gl.uniform3f(shift, f[o], f[o + 1], f[o + 2]); gl.uniform4f(turn, f[o + 3], f[o + 4], f[o + 5], f[o + 6]);
      gl.uniform4f(hot, f[o + 7], f[o + 8], f[o + 9], f[o + 10]); gl.uniform1f(lit, f[o + 11]); gl.uniform4f(bow, f[o + 12], f[o + 13], f[o + 14], f[o + 15]);
      gl.bindVertexArray(m.gpu!.vao); gl.drawArrays(gl.TRIANGLES, 0, m.gpu!.n);
    }
  }
  /** 2. Into the map of what the light meets, while it multiplies. */
  block(box: Float32Array): void {
    if (!this.shades.n) return;
    const { gl } = this, p = this.P.shade; p.use(); gl.uniform4fv(p.u('box'), box); this.shades.draw(gl, gl.TRIANGLE_STRIP, 4);
  }
  /** 3. Light added to the lit scene, before the glass, while it adds. `shape`: normals and depth of the matte shapes. */
  fire(common: Common, shape: WebGLTexture): void {
    const { gl, P } = this;
    if (this.rays.n) { common(P.ray); bind(gl, 4, shape, P.ray.u('shape')); this.rays.draw(gl, gl.TRIANGLE_STRIP, 4); }
    if (this.flames.n) { common(P.flame); bind(gl, 4, shape, P.flame.u('shape')); this.flames.draw(gl, gl.TRIANGLE_STRIP, 4); }
  }
  /** 4. With the glass: broken pieces, trembling air. */
  glass(common: Common): void {
    const { gl } = this;
    if (this.shards.n) { common(this.P.shard); this.shards.draw(gl, gl.TRIANGLE_FAN, 7); }
    if (this.hazes.n) { common(this.P.haze); this.hazes.draw(gl, gl.TRIANGLE_STRIP, 4); }
  }
  /** 5. Smoke, over the finished picture (`done`). */
  veil(common: Common, shape: WebGLTexture, done: Target, sky: readonly number[]): void {
    if (!this.puffs.n) return;
    const { gl, P, fog, mist } = this;
    onto(gl, fog); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    common(P.puff); bind(gl, 4, shape, P.puff.u('shape')); this.puffs.draw(gl, gl.TRIANGLE_STRIP, 4); gl.disable(gl.BLEND);
    onto(gl, mist); common(P.mist); bind(gl, 4, fog.tex[0], P.mist.u('fog')); gl.uniform2f(P.mist.u('px'), 1 / fog.w, 1 / fog.h); gl.uniform3fv(P.mist.u('sky'), sky as number[]);
    gl.bindVertexArray(this.blank); gl.drawArrays(gl.TRIANGLES, 0, 3);
    onto(gl, done); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    common(P.veil); bind(gl, 4, mist.tex[0], P.veil.u('mist')); gl.uniform2f(P.veil.u('px'), 1 / mist.w, 1 / mist.h);
    gl.bindVertexArray(this.blank); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND);
  }
}
