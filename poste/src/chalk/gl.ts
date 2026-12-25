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
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH24_STENCIL8, w, h);
  }
  const d = own ?? (depth === true ? null : depth);
  if (d) gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, d);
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

