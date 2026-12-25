// Light without a body: halos, beams, rain, sparks. Soft quads added to the lit scene, hidden by what stands in front of them, seen through the glass.
import { program, type GL, type Prog } from './gl';
import { CAMERA } from './shaders/scene';

const FLOATS = 12;
export const GLOW = { /** round halo */ disc: 0, /** thin line, soft at both ends */ streak: 1, /** widens from its first end and fades */ beam: 2 } as const;

const VS = `in vec3 pos; in vec2 at; in vec3 tone; in vec2 more; out vec2 q; out vec3 c; flat out int kind; out float k; ${CAMERA}
void main(){ q=at; c=tone; kind=int(more.x+0.5); k=more.y; gl_Position=project(pos); }`;
const FS = `in vec2 q; in vec3 c; flat in int kind; in float k; out vec4 o; uniform sampler2D noise; uniform float time;
void main(){ float a;
  if(kind==0){ float d=length(q); a=max(0.0,1.0-d); a=a*a*(0.35+0.65*a*a)+k*smoothstep(0.16,0.0,d); }
  else if(kind==1){ a=(1.0-q.y*q.y); a*=a; a*=smoothstep(0.0,0.25,q.x)*smoothstep(1.0,0.55,q.x); }
  else { float w=1.0-abs(q.y); a=smoothstep(0.0,0.9,w)*w*pow(1.0-q.x,1.4); a*=0.75+0.5*texture(noise,vec2(q.x*0.35-time*0.006,q.y*0.09)).a; }
  o=vec4(c*a,1.0); }`;

export class Glows {
  f = new Float32Array(FLOATS * 6 * 256);
  n = 0;
  private put(x: number, y: number, z: number, u: number, v: number, r: number, g: number, b: number, kind: number, k: number): void {
    if ((this.n + 1) * FLOATS > this.f.length) { const more = new Float32Array(this.f.length * 2); more.set(this.f); this.f = more; }
    const o = this.n++ * FLOATS, f = this.f;
    f[o] = x; f[o + 1] = y; f[o + 2] = z; f[o + 3] = u; f[o + 4] = v; f[o + 5] = r; f[o + 6] = g; f[o + 7] = b; f[o + 8] = kind; f[o + 9] = k;
  }
  /** A halo; `core` adds a small bright heart. */
  disc(x: number, y: number, z: number, R: number, r: number, g: number, b: number, core = 0): void {
    const p = (u: number, v: number) => this.put(x + u * R, y + v * R, z, u, v, r, g, b, GLOW.disc, core);
    p(-1, -1); p(1, -1); p(1, 1); p(-1, -1); p(1, 1); p(-1, 1);
  }
  /** From a to b: `wa` and `wb` are the half widths at each end. */
  line(kind: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, wa: number, wb: number, r: number, g: number, b: number): void {
    const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    const p = (e: number, s: number) => { const w = (e ? wb : wa) * s; this.put((e ? bx : ax) + nx * w, (e ? by : ay) + ny * w, e ? bz : az, e, s, r, g, b, kind, 0); };
    p(0, -1); p(1, -1); p(1, 1); p(0, -1); p(1, 1); p(0, 1);
  }
}

export function glowPass(gl: GL) {
  const prog: Prog = program(gl, VS, FS, ['pos', 'at', 'tone', 'more']);
  const vbo = gl.createBuffer()!, vao = gl.createVertexArray()!;
  let room = 0;
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  [[3, 0], [2, 12], [3, 20], [2, 32]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, FLOATS * 4, o); });
  gl.bindVertexArray(null);
  return {
    prog,
    /** The program is in use and its common uniforms are set. */
    draw(g: Glows): void {
      if (!g.n) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      if (room < g.f.byteLength) gl.bufferData(gl.ARRAY_BUFFER, (room = g.f.byteLength), gl.DYNAMIC_DRAW);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, g.f, 0, g.n * FLOATS);
      gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES, 0, g.n);
    },
  };
}
