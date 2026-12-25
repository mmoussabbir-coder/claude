// The few WebGL2 tools everything else in this folder stands on.

export type GL = WebGL2RenderingContext;

export interface Prog {
  use(): void;
  /** Where a uniform is; null when the shader doesn't use it (WebGL then ignores the call). */
  u(name: string): WebGLUniformLocation | null;
  readonly id: WebGLProgram;
}

export function program(gl: GL, vs: string, fs: string, attribs: string[] = []): Prog {
  const shader = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, '#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2D;\n' + src);
    gl.compileShader(s);
    return s;
  };
  const v = shader(gl.VERTEX_SHADER, vs);
  const f = shader(gl.FRAGMENT_SHADER, fs);
  const id = gl.createProgram()!;
  gl.attachShader(id, v);
  gl.attachShader(id, f);
  attribs.forEach((a, i) => gl.bindAttribLocation(id, i, a));
  gl.linkProgram(id);
  if (!gl.getProgramParameter(id, gl.LINK_STATUS) && !gl.isContextLost()) {
    throw new Error(`shader: ${gl.getShaderInfoLog(v) ?? ''} ${gl.getShaderInfoLog(f) ?? ''} ${gl.getProgramInfoLog(id) ?? ''}`);
  }
  gl.deleteShader(v);
  gl.deleteShader(f);
  const places = new Map<string, WebGLUniformLocation | null>();
  return {
    id,
    use: () => gl.useProgram(id),
    u: (name) => {
      let at = places.get(name);
      if (at === undefined) places.set(name, (at = gl.getUniformLocation(id, name)));
      return at;
    },
  };
}

export const SCREEN_VS = `out vec2 uv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2); uv=p; gl_Position=vec4(p*2.0-1.0,0.0,1.0); }`;

export type Kind = 'rgba8' | 'rgba16f' | 'r11f';

export interface Target {
  fbo: WebGLFramebuffer;
  tex: WebGLTexture[];
  w: number;
  h: number;
  depth: WebGLRenderbuffer | null;
  free(): void;
}

export function target(gl: GL, w: number, h: number, kinds: Kind[], depth: WebGLRenderbuffer | true | null = null, filter: number = gl.LINEAR): Target {
  const fbo = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  const tex = kinds.map((k, i) => {
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    if (k === 'rgba8') gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    else if (k === 'r11f') gl.texImage2D(gl.TEXTURE_2D, 0, gl.R11F_G11F_B10F, w, h, 0, gl.RGB, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    params(gl, filter, gl.CLAMP_TO_EDGE);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0);
    return t;
  });
  let own: WebGLRenderbuffer | null = null;
  if (depth === true) {
    own = gl.createRenderbuffer()!;
    gl.bindRenderbuffer(gl.RENDERBUFFER, own);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
  }
  const d = own ?? (depth === true ? null : depth);
  if (d) gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
  gl.drawBuffers(kinds.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
  return {
    fbo, tex, w, h, depth: d,
    free: () => {
      gl.deleteFramebuffer(fbo);
      for (const t of tex) gl.deleteTexture(t);
      if (own) gl.deleteRenderbuffer(own);
    },
  };
}

export function params(gl: GL, filter: number, wrap: number): void {
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter === gl.NEAREST ? gl.NEAREST : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
}

export function bind(gl: GL, unit: number, tex: WebGLTexture, at: WebGLUniformLocation | null): void {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.uniform1i(at, unit);
}

export function onto(gl: GL, t: Target | null, w = 0, h = 0): void {
  gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fbo : null);
  gl.viewport(0, 0, t ? t.w : w, t ? t.h : h);
}

/** Four independent, seamless clouds of noise, 512 x 512: every rough matter is cut out of it. */
export function noiseTexture(gl: GL): WebGLTexture {
  const N = 512;
  const out = new Uint8Array(N * N * 4);
  let seed = 7;
  const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let c = 0; c < 4; c++) {
    const sum = new Float32Array(N * N);
    // r: slow stains, g: grain, b: fine speckle, a: long clouds
    const octaves = [[8, 16, 32, 64, 128], [32, 64, 128, 256], [128, 256, 512], [4, 8, 16, 32]][c];
    let amp = 1;
    for (const f of octaves) {
      const grid = new Float32Array(f * f);
      for (let i = 0; i < grid.length; i++) grid[i] = rnd() * 2 - 1;
      const s = N / f;
      for (let y = 0; y < N; y++) {
        const gy = y / s, y0 = Math.floor(gy), ty = gy - y0, sy = ty * ty * (3 - 2 * ty);
        const r0 = (y0 % f) * f, r1 = ((y0 + 1) % f) * f;
        for (let x = 0; x < N; x++) {
          const gx = x / s, x0 = Math.floor(gx), tx = gx - x0, sx = tx * tx * (3 - 2 * tx);
          const a = grid[r0 + (x0 % f)], b = grid[r0 + ((x0 + 1) % f)], d = grid[r1 + (x0 % f)], e = grid[r1 + ((x0 + 1) % f)];
          sum[y * N + x] += amp * (a + (b - a) * sx + (d + (e - d) * sx - a - (b - a) * sx) * sy);
        }
      }
      amp *= 0.55;
    }
    let lo = 1e9, hi = -1e9;
    for (const v of sum) { if (v < lo) lo = v; if (v > hi) hi = v; }
    for (let i = 0; i < sum.length; i++) out[i * 4 + c] = ((sum[i] - lo) / (hi - lo)) * 255;
  }
  const t = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, out);
  gl.generateMipmap(gl.TEXTURE_2D);
  params(gl, gl.LINEAR_MIPMAP_LINEAR, gl.REPEAT);
  return t;
}
