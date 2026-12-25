// Draws the miniature: shadow of the key light, the set, its fluff, the lens, the film.
import { bind, noiseTexture, onto, params, program, target, type GL, type Prog, type Target } from './gl';
import { ATTRIBS, drawn, fill, Mesh, type Drawn } from './mesh';
import * as Sh from './shaders';

export type RGB = [number, number, number];
export interface Lamp { x: number; y: number; z: number; colour: RGB; power: number; reach: number }
export interface Light {
  /** Towards the key light. */ sun: RGB; sunIs: RGB; sky: RGB; side: RGB; bounce: RGB;
  mist: RGB; mistHigh: RGB; mistNear: number; mistFar: number; top: RGB; mid: RGB; low: RGB; disc: [number, number, number, number];
}
export interface View { x: number; y: number; w: number; /** Depth kept sharp around play, and how open the lens is. */ sharp: number; open: number; lift: number; /** How soft the far things get. */ far: number }
export const EYE = 26;

export function createRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }) as GL | null;
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) throw new Error('no WebGL2');
  gl.getExtension('OES_texture_float_linear');
  const P = {
    set: program(gl, Sh.VS, Sh.FS, ATTRIBS), sun: program(gl, Sh.SUN_VS, Sh.SUN_FS, ATTRIBS), ao: program(gl, Sh.SCREEN, Sh.AO_FS), mix: program(gl, Sh.SCREEN, Sh.MIX_FS), lens: program(gl, Sh.SCREEN, Sh.LENS_FS),
    down: program(gl, Sh.SCREEN, Sh.DOWN_FS), up: program(gl, Sh.SCREEN, Sh.UP_FS), last: program(gl, Sh.SCREEN, Sh.LAST_FS), flake: program(gl, Sh.FLAKE_VS, Sh.FLAKE_FS, ['at', 'is']),
  };
  const noise = noiseTexture(gl), blank = gl.createVertexArray()!, SH = 2048, SHELLS = 9;
  const shade = gl.createTexture()!, shadeFbo = gl.createFramebuffer()!, cmp = gl.createSampler()!, raw = gl.createSampler()!;
  gl.bindTexture(gl.TEXTURE_2D, shade); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SH, SH);
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadeFbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shade, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
  for (const [s, f] of [[cmp, gl.LINEAR], [raw, gl.NEAREST]] as const) { gl.samplerParameteri(s, gl.TEXTURE_MIN_FILTER, f); gl.samplerParameteri(s, gl.TEXTURE_MAG_FILTER, f); gl.samplerParameteri(s, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.samplerParameteri(s, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
  gl.samplerParameteri(cmp, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.samplerParameteri(cmp, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);

  let W = 0, H = 0, many: { fbo: WebGLFramebuffer; c: WebGLRenderbuffer; d: WebGLRenderbuffer } | null = null, flat!: Target, deep!: WebGLTexture, ao!: Target, mixed!: Target, half!: Target, soft!: Target, chain: Target[] = [], ups: Target[] = [];
  function size(w: number, h: number): void {
    if (w === W && h === H) return;
    W = w; H = h; canvas.width = w; canvas.height = h; const g = gl!;
    for (const t of [flat, ao, mixed, half, soft, ...chain, ...ups]) t?.free();
    if (many) { g.deleteFramebuffer(many.fbo); g.deleteRenderbuffer(many.c); g.deleteRenderbuffer(many.d); g.deleteTexture(deep); }
    many = { fbo: g.createFramebuffer()!, c: g.createRenderbuffer()!, d: g.createRenderbuffer()! };
    g.bindFramebuffer(g.FRAMEBUFFER, many.fbo);
    g.bindRenderbuffer(g.RENDERBUFFER, many.c); g.renderbufferStorageMultisample(g.RENDERBUFFER, 4, g.RGBA16F, w, h); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.RENDERBUFFER, many.c);
    g.bindRenderbuffer(g.RENDERBUFFER, many.d); g.renderbufferStorageMultisample(g.RENDERBUFFER, 4, g.DEPTH_COMPONENT24, w, h); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, many.d);
    flat = target(g, w, h, ['rgba16f']);
    deep = g.createTexture()!; g.bindTexture(g.TEXTURE_2D, deep); g.texStorage2D(g.TEXTURE_2D, 1, g.DEPTH_COMPONENT24, w, h); params(g, g.NEAREST, g.CLAMP_TO_EDGE);
    g.bindFramebuffer(g.FRAMEBUFFER, flat.fbo); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, deep, 0);
    ao = target(g, w >> 1, h >> 1, ['rgba8']); mixed = target(g, w, h, ['rgba16f']); half = target(g, w >> 1, h >> 1, ['rgba16f']); soft = target(g, w >> 1, h >> 1, ['rgba16f']);
    chain = []; ups = []; for (let i = 2; i < 7; i++) { chain.push(target(g, Math.max(2, w >> i), Math.max(2, h >> i), ['rgba16f'])); if (i < 6) ups.push(target(g, Math.max(2, w >> i), Math.max(2, h >> i), ['rgba16f'])); }
  }

  const still = drawn(gl), live = drawn(gl), moving = new Mesh();
  const flakes = gl.createBuffer()!, flakeVao = gl.createVertexArray()!;
  gl.bindVertexArray(flakeVao); gl.bindBuffer(gl.ARRAY_BUFFER, flakes);
  for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1); }
  gl.bindVertexArray(null);
  const full = () => { gl.bindVertexArray(blank); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const lampAt = new Float32Array(64), lampIs = new Float32Array(48), cam = new Float32Array(4), eye = new Float32Array(3);

  return {
    gl, size, moving,
    set(m: Mesh): void { fill(gl, still, m); },
    draw(time: number, v: View, light: Light, lamps: Lamp[], air: Float32Array, wind: number, fade = 1): void {
      cam[0] = v.x; cam[1] = v.y; cam[2] = v.w / 2; cam[3] = (v.w / 2) * (H / W); eye[0] = v.x; eye[1] = v.y - v.lift; eye[2] = -EYE * (v.w / 28);
      fill(gl, live, moving, true);
      const things: Drawn[] = [still, live];
      const common = (p: Prog) => { p.use(); gl.uniform4fv(p.u('cam'), cam); gl.uniform3fv(p.u('eye'), eye); gl.uniform1f(p.u('time'), time); };
      const sun = sunMatrix(light.sun, v);
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL);
      gl.bindFramebuffer(gl.FRAMEBUFFER, shadeFbo); gl.viewport(0, 0, SH, SH); gl.clear(gl.DEPTH_BUFFER_BIT);
      P.sun.use(); gl.uniformMatrix4fv(P.sun.u('sun'), false, sun); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
      for (const d of things) if (d.n) { gl.bindVertexArray(d.vao); gl.drawArrays(gl.TRIANGLES, 0, d.n); }
      gl.disable(gl.POLYGON_OFFSET_FILL);

      gl.bindFramebuffer(gl.FRAMEBUFFER, many!.fbo); gl.viewport(0, 0, W, H); gl.clearColor(light.mid[0], light.mid[1], light.mid[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const S = P.set; common(S); gl.uniformMatrix4fv(S.u('sun'), false, sun); bind(gl, 0, noise, S.u('noise'));
      bind(gl, 1, shade, S.u('shade')); gl.bindSampler(1, cmp); bind(gl, 2, shade, S.u('shadeRaw')); gl.bindSampler(2, raw);
      const l = Math.hypot(...light.sun); gl.uniform3f(S.u('sunDir'), light.sun[0] / l, light.sun[1] / l, light.sun[2] / l);
      const c3 = (n: string, c: readonly number[]) => gl.uniform3f(S.u(n), c[0], c[1], c[2]);
      c3('sunIs', light.sunIs); c3('skyIs', light.sky); c3('sideIs', light.side); c3('bounceIs', light.bounce); c3('mist', light.mist); c3('mistHigh', light.mistHigh); gl.uniform1f(S.u('mistNear'), light.mistNear); gl.uniform1f(S.u('mistFar'), light.mistFar);
      c3('skyTop', light.top); c3('skyMid', light.mid); c3('skyLow', light.low); gl.uniform4f(S.u('disc'), ...light.disc);
      const near = lamps.length > 16 ? [...lamps].sort((a, b) => Math.abs(a.x - v.x) - Math.abs(b.x - v.x)).slice(0, 16) : lamps;
      near.forEach((q, i) => { lampAt.set([q.x, q.y, q.z, q.reach], i * 4); lampIs.set(q.colour.map((c) => c * q.power), i * 3); });
      gl.uniform1i(S.u('count'), near.length); gl.uniform4fv(S.u('lampAt'), lampAt); gl.uniform3fv(S.u('lampIs'), lampIs); gl.uniform2f(S.u('wind'), wind, 0);
      for (let k = 0; k <= SHELLS; k++) { gl.uniform1f(S.u('shell'), k / SHELLS); if (k === 1) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); for (const d of things) if (d.n) { gl.bindVertexArray(d.vao); gl.drawArrays(gl.TRIANGLES, 0, d.n); } }
      gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.bindSampler(1, null); gl.bindSampler(2, null);
      if (air.length) {
        common(P.flake); bind(gl, 0, noise, P.flake.u('noise')); gl.bindBuffer(gl.ARRAY_BUFFER, flakes); gl.bufferData(gl.ARRAY_BUFFER, air, gl.DYNAMIC_DRAW);
        gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(flakeVao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, air.length / 8); gl.disable(gl.BLEND);
      }
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, many!.fbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, flat.fbo);
      gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);

      gl.disable(gl.DEPTH_TEST);
      onto(gl, ao); common(P.ao); bind(gl, 0, deep, P.ao.u('deep')); full();
      onto(gl, mixed); common(P.mix); bind(gl, 0, flat.tex[0], P.mix.u('img')); bind(gl, 1, ao.tex[0], P.mix.u('ao')); bind(gl, 2, deep, P.mix.u('deep')); gl.uniform2f(P.mix.u('px'), 2 / W, 2 / H); gl.uniform2f(P.mix.u('focus'), v.sharp, v.far); full();
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, mixed.fbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, half.fbo); gl.blitFramebuffer(0, 0, W, H, 0, 0, W >> 1, H >> 1, gl.COLOR_BUFFER_BIT, gl.LINEAR);
      onto(gl, soft); P.lens.use(); bind(gl, 0, half.tex[0], P.lens.u('img')); gl.uniform2f(P.lens.u('px'), H / W, 1); gl.uniform1f(P.lens.u('open'), v.open); full();
      let from: Target = soft;
      P.down.use(); chain.forEach((t, i) => { onto(gl, t); bind(gl, 0, from.tex[0], P.down.u('img')); gl.uniform2f(P.down.u('px'), 1 / from.w, 1 / from.h); gl.uniform1f(P.down.u('first'), i ? 0 : 1); full(); from = t; });
      P.up.use(); for (let i = ups.length - 1; i >= 0; i--) { const t = chain[i]; onto(gl, t); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); bind(gl, 0, from.tex[0], P.up.u('img')); gl.uniform2f(P.up.u('px'), 0.5 / from.w, 0.5 / from.h); full(); gl.disable(gl.BLEND); from = t; }
      onto(gl, null, W, H); P.last.use(); bind(gl, 0, mixed.tex[0], P.last.u('img')); bind(gl, 1, soft.tex[0], P.last.u('soft')); bind(gl, 2, chain[0].tex[0], P.last.u('glow')); bind(gl, 3, noise, P.last.u('noise')); gl.uniform1f(P.last.u('time'), time); gl.uniform1f(P.last.u('fade'), fade); full();
    },
  };
}
export type Renderer = ReturnType<typeof createRenderer>;

/** The key light sees what the lens sees, and a little more. */
function sunMatrix(d: RGB, v: View): Float32Array {
  const l = Math.hypot(...d), z = d.map((c) => c / l); let x = [z[2], 0, -z[0]]; const xl = Math.hypot(...x); x = x.map((c) => c / xl);
  const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], R = v.w * 0.82, D = 70, c = [v.x, v.y + 1, 5];
  // whole texels only, so that shadows don't swim when the lens travels
  const t = (2 * R) / 2048, dot = (a: number[]) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2], sx = Math.round(dot(x) / t) * t, sy = Math.round(dot(y) / t) * t, sz = dot(z);
  return new Float32Array([x[0] / R, y[0] / R, -z[0] / D, 0, x[1] / R, y[1] / R, -z[1] / D, 0, x[2] / R, y[2] / R, -z[2] / D, 0, -sx / R, -sy / R, sz / D, 1]);
}
