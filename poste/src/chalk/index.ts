// Chalk on black paper. Strokes are laid by the graphics card; the paper's tooth decides where they hold. What stands still is drawn once and kept in
// sheets; what moves is drawn again for every picture. The hand trembles a few times a second, never sixty.
import { bind, onto, program, target, type GL, type Target } from './gl.ts';
import { rng } from './hand.ts';
import { PAPER, Pen, WORDS, type Colour, type Op } from './pen.ts';

export interface View { x: number; y: number }
export interface Sheet { x0: number; y0: number; x1: number; y1: number; /** 1 moves with the play, 0 is as far as the sky. */ near: number; dim: number; tiles: Tile[]; pen: Pen | null; left: number; free(): void }
interface Tile { x: number; y: number; tex: Target | null; done: boolean }
export interface Post { /** 0 black, 1 full. */ fade: number; /** Cold wash when he is under the snow. */ under: number; flash: number; /** The night closes around a place of the room. */ close?: number; at?: View; /** During talk the picture comes nearer to a place. */ zoom?: number; to?: View }

const TILE = 1024, PAINT_VS = `layout(location=0) in vec2 p; uniform vec4 V; void main(){ gl_Position=vec4((p-V.xy)*V.zw,0.,1.); }`;
const PAINT_FS = `uniform vec4 C; layout(location=0) out vec4 a; layout(location=1) out vec4 b; void main(){ a=vec4(C.rgb*C.a,C.a); b=vec4(1.); }`;
const STROKE_VS = `layout(location=0) in vec2 at; layout(location=1) in vec2 half_; layout(location=2) in vec2 ws; layout(location=3) in vec4 col; uniform vec4 V; uniform vec2 boil; out vec2 q; out vec4 c; flat out vec3 k;
void main(){ float l=max(length(half_),1e-4), w=ws.x; vec2 d=half_/l, n=vec2(-d.y,d.x); vec2 s=vec2((gl_VertexID&1)==0?-1.:1.,(gl_VertexID&2)==0?-1.:1.);
 float h=fract(sin(ws.y*12.9898+boil.x*78.233)*43758.5453), g=fract(h*57.31); vec2 o=(vec2(h,g)-.5)*boil.y; float m=w*1.25+.004;
 q=vec2(s.x*(l+m),s.y*m); c=col; k=vec3(l,w,ws.y); gl_Position=vec4((at+o+d*q.x+n*q.y-V.xy)*V.zw,0.,1.); }`;
const STROKE_FS = `in vec2 q; in vec4 c; flat in vec3 k; layout(location=0) out vec4 a; layout(location=1) out vec4 b;
void main(){ float x=abs(q.x)-k.x; float d=length(vec2(max(x,0.),q.y))-k.y; float e=fwidth(q.y)*.75+k.y*.12; float v=clamp(.5-d/(2.*e),0.,1.);
 // a stick of chalk drags: a few dry lines along the stroke
 float r=sin((q.y/k.y)*5.3+k.z*17.)*.5+.5; float t=c.a*v*(.80+.20*r); if(t<.004) discard; a=vec4(c.rgb*t,t); b=vec4(t); }`;
const QUAD_VS = `uniform vec4 R; uniform vec4 V; out vec2 uv; out vec2 w; void main(){ vec2 s=vec2(float(gl_VertexID&1),float((gl_VertexID>>1)&1)); uv=vec2(s.x,1.-s.y); w=mix(R.xy,R.zw,s); gl_Position=vec4((w-V.xy)*V.zw,0.,1.); }`;
/** The tooth of the paper: how much chalk a grain needs before it takes. */
const RESOLVE_FS = `in vec2 uv; in vec2 w; uniform sampler2D S,M,G; uniform vec3 P; uniform vec2 shift; uniform float dim; out vec4 o;
void main(){ vec4 s=texture(S,uv); float m=texture(M,uv).r; float t=texture(G,w*.0725+shift).r*.62+texture(G,w*.0246+shift.yx).g*.38;
 float k=s.a>0.?clamp((s.a*1.18-t*.92)*3.2+.16,0.,1.)*smoothstep(0.,.05,s.a):0.; vec3 c=s.rgb/max(s.a,1e-3)*(.90+.20*t)*dim; float h=max(m,k); o=vec4(P*(h-k)+c*k,h); }`;
const SHEET_FS = `in vec2 uv; uniform sampler2D S; uniform float a; out vec4 o; void main(){ o=texture(S,uv)*a; }`;
const GLOW_FS = `in vec2 uv; in vec2 w; uniform sampler2D G; uniform vec4 C; out vec4 o; void main(){ float d=length(uv-.5)*2.; float v=max(0.,1.-d); v*=v; float t=texture(G,w*.0725).r*.6+texture(G,w*.0246).g*.4; o=vec4(C.rgb*C.a*v*mix(1.,1.7*smoothstep(.15,.85,1.-t),.7),0.); }`;
const BLUR_FS = `in vec2 uv; uniform sampler2D S; uniform vec2 d; out vec4 o; void main(){ vec3 c=texture(S,uv).rgb*.227; c+=(texture(S,uv+d*1.385).rgb+texture(S,uv-d*1.385).rgb)*.316; c+=(texture(S,uv+d*3.231).rgb+texture(S,uv-d*3.231).rgb)*.0703; o=vec4(c,1.); }`;
const SCREEN = `out vec2 uv; void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); uv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;
const LAST_FS = `in vec2 uv; uniform sampler2D S,B,G; uniform vec4 V; uniform vec4 F; uniform vec2 cam; uniform vec3 Z; out vec4 o;
void main(){ vec2 z=Z.xy+(uv-Z.xy)*Z.z; vec3 c=texture(S,z).rgb; vec3 b=texture(B,z).rgb; vec2 w=vec2((uv.x-.5)*V.x,(.5-uv.y)*V.y)+cam; float g=texture(G,w*.0725).r, l=texture(G,w*.0060).g, n=texture(G,w*.19).r;
 // dust of chalk around what is bright; the paper is never quite even
 c+=b*.24+vec3(.018,.020,.030)*(g*.55+n*.45)*1.1+vec3(.010,.012,.020)*l; c=mix(c,c*vec3(.62,.82,1.12)+vec3(.0,.012,.035),F.y*.55); vec2 q=(uv-.5)*vec2(1.,.82); c*=1.-dot(q,q)*.62; c+=F.z*vec3(.9,.95,1.); { vec2 k=(uv-V.zw)*vec2(V.x/V.y,1.); c*=1.-F.w*.86*smoothstep(.10,.52-.22*F.w,length(k)); }
 float f=F.x; float e=l*.55+g*.45; c*=smoothstep(e*.75,e*.75+.25,f*1.02); o=vec4(c,1.); }`;

export const VIEW_H = 14.4;
export function createChalk(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }) as GL | null; if (!gl) throw new Error('no webgl2');
  const paint = program(gl, PAINT_VS, PAINT_FS), brush = program(gl, STROKE_VS, STROKE_FS), resolve = program(gl, QUAD_VS, RESOLVE_FS), show = program(gl, QUAD_VS, SHEET_FS), glowing = program(gl, QUAD_VS, GLOW_FS), blur = program(gl, SCREEN, BLUR_FS), last = program(gl, SCREEN, LAST_FS);
  const none = gl.createVertexArray()!, pv = gl.createVertexArray()!, sv = gl.createVertexArray()!, pb = gl.createBuffer()!, sb = gl.createBuffer()!;
  gl.bindVertexArray(pv); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(sv); gl.bindBuffer(gl.ARRAY_BUFFER, sb); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); }
  const from = (n: number) => { const s = WORDS * 4, o = n * s; gl.vertexAttribPointer(0, 2, gl.FLOAT, false, s, o); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, s, o + 8); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, s, o + 16); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, s, o + 24); };
  const grain = gl.createTexture()!; { const N = 512, d = new Uint8Array(N * N * 2), r = rng(17); for (let i = 0; i < d.length; i++) d[i] = r() * 255; gl.bindTexture(gl.TEXTURE_2D, grain); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, N, N, 0, gl.RG, gl.UNSIGNED_BYTE, d); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }

  let W = 0, H = 0, U = 60, scene!: Target, live!: Target, b1!: Target, b2!: Target, sky!: Target; const bench = target(gl, TILE, TILE, ['rgba8', 'rgba8'], true);
  const sheets = new Set<Sheet>(); let cam: View = { x: 0, y: 0 };

  function size(w: number, h: number): void {
    if (w === W && h === H) return; for (const t of [scene, live, b1, b2, sky]) t?.free(); W = w; H = h; const u = U; U = h / VIEW_H;
    scene = target(gl!, w, h, ['rgba8']); live = target(gl!, w, h, ['rgba8', 'rgba8'], true); sky = target(gl!, w, h, ['rgba8']); b1 = target(gl!, Math.max(1, w >> 2), Math.max(1, h >> 2), ['rgba8']); b2 = target(gl!, b1.w, b1.h, ['rgba8']); if (u !== U) for (const s of sheets) cut(s);
  }

  /** Lays a drawing into two pictures: the chalk, and what it hides. */
  function lay(pen: Pen, t: Target, x0: number, y0: number, x1: number, y1: number, boil: number, shake: number): void {
    onto(gl!, t); gl!.disable(gl!.BLEND); gl!.disable(gl!.DEPTH_TEST); gl!.clearColor(0, 0, 0, 0); gl!.clearStencil(0); gl!.stencilMask(255); gl!.colorMask(true, true, true, true); gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.STENCIL_BUFFER_BIT); if (!pen.ops.length) return;
    const V = [(x0 + x1) / 2, (y0 + y1) / 2, 2 / (x1 - x0), -2 / (y1 - y0)] as const;
    gl!.bindBuffer(gl!.ARRAY_BUFFER, pb); gl!.bufferData(gl!.ARRAY_BUFFER, pen.points.subarray(0, pen.np * 2), gl!.STREAM_DRAW); gl!.bindBuffer(gl!.ARRAY_BUFFER, sb); gl!.bufferData(gl!.ARRAY_BUFFER, pen.strokes.subarray(0, pen.ns * WORDS), gl!.STREAM_DRAW);
    paint.use(); gl!.uniform4f(paint.u('V'), ...V); brush.use(); gl!.uniform4f(brush.u('V'), ...V); gl!.uniform2f(brush.u('boil'), boil, shake); gl!.blendFunc(gl!.ONE, gl!.ONE_MINUS_SRC_ALPHA);
    const strokes = (a: number, b: number) => { if (b <= a) return; brush.use(); gl!.bindVertexArray(sv); gl!.bindBuffer(gl!.ARRAY_BUFFER, sb); from(a); gl!.enable(gl!.BLEND); gl!.drawArraysInstanced(gl!.TRIANGLE_STRIP, 0, 4, b - a); };
    for (const o of pen.ops) {
      if (o.x1 < x0 || o.x0 > x1 || o.y1 < y0 || o.y0 > y1) continue; if (o.fans.length) shape(o, strokes); else { strokes(o.s0, o.e1); }
    }
    gl!.disable(gl!.STENCIL_TEST); gl!.disable(gl!.BLEND); gl!.bindVertexArray(none);
  }
  function shape(o: Op, strokes: (a: number, b: number) => void): void {
    const g = gl!; paint.use(); g.bindVertexArray(pv); g.enable(g.STENCIL_TEST); g.colorMask(false, false, false, false); g.disable(g.BLEND);
    g.stencilFunc(g.ALWAYS, 0, 255); g.stencilOpSeparate(g.FRONT, g.KEEP, g.KEEP, g.INCR_WRAP); g.stencilOpSeparate(g.BACK, g.KEEP, g.KEEP, g.DECR_WRAP); for (const [a, n] of o.fans) g.drawArrays(g.TRIANGLE_FAN, a, n);
    g.colorMask(true, true, true, true); g.stencilFunc(g.NOTEQUAL, 0, 255); g.stencilOp(g.KEEP, g.KEEP, g.KEEP); if (!o.sheer) { g.uniform4f(paint.u('C'), o.rub[0], o.rub[1], o.rub[2], o.rub[3]); g.drawArrays(g.TRIANGLE_FAN, o.quad, 4); }
    strokes(o.s0, o.s1);
    paint.use(); g.bindVertexArray(pv); g.disable(g.BLEND); g.colorMask(false, false, false, false); g.stencilFunc(g.ALWAYS, 0, 255); g.stencilOp(g.ZERO, g.ZERO, g.ZERO); g.drawArrays(g.TRIANGLE_FAN, o.quad, 4); g.colorMask(true, true, true, true); g.disable(g.STENCIL_TEST);
    strokes(o.s1, o.e1);
  }
  function settle(from: Target, to: Target, x0: number, y0: number, x1: number, y1: number, dim: number, shift: [number, number], mix: boolean): void {
    const g = gl!; onto(g, to); if (mix) { g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); } else g.disable(g.BLEND); resolve.use(); g.bindVertexArray(none); bind(g, 0, from.tex[0], resolve.u('S')); bind(g, 1, from.tex[1], resolve.u('M')); bind(g, 2, grain, resolve.u('G'));
    g.uniform4f(resolve.u('R'), x0, y0, x1, y1); g.uniform4f(resolve.u('V'), (x0 + x1) / 2, (y0 + y1) / 2, 2 / (x1 - x0), -2 / (y1 - y0)); g.uniform3f(resolve.u('P'), ...PAPER); g.uniform2f(resolve.u('shift'), ...shift); g.uniform1f(resolve.u('dim'), dim); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); g.disable(g.BLEND);
  }

  function cut(s: Sheet): void { for (const t of s.tiles) t.tex?.free(); s.tiles = []; const d = TILE / U; for (let y = s.y0; y < s.y1; y += d) for (let x = s.x0; x < s.x1; x += d) s.tiles.push({ x, y, tex: null, done: false }); s.left = s.tiles.length; }
  function bake(s: Sheet, t: Tile): void {
    const d = TILE / U, pen = s.pen; t.done = true; s.left--; if (!pen || !pen.ops.some((o) => o.x1 > t.x && o.x0 < t.x + d && o.y1 > t.y && o.y0 < t.y + d)) return;
    lay(pen, bench, t.x, t.y, t.x + d, t.y + d, 0, 0); t.tex = target(gl!, TILE, TILE, ['rgba8']); settle(bench, t.tex, t.x, t.y, t.x + d, t.y + d, s.dim, [0, 0], false);
  }
  const win = (near: number): [number, number, number, number] => { const w = W / U / 2, h = VIEW_H / 2, x = cam.x * near, y = cam.y * near; return [x - w, y - h, x + w, y + h]; };

  return {
    gl, size, get wide() { return W / U; }, get unit() { return U; },
    sheet(pen: Pen, box: [number, number, number, number], near: number, dim = 1): Sheet { const s: Sheet = { x0: box[0], y0: box[1], x1: box[2], y1: box[3], near, dim, tiles: [], pen, left: 0, free: () => { for (const t of s.tiles) t.tex?.free(); sheets.delete(s); } }; cut(s); sheets.add(s); return s; },
    /** Draws a few missing tiles, those in sight first. True when nothing is missing. */
    prepare(most: number): boolean { for (const s of sheets) { if (!s.left) continue; for (const t of s.tiles) if (!t.done) { bake(s, t); if (--most <= 0) return false; } } return true; },
    begin(v: View): void { cam = { ...v }; onto(gl, scene); gl.disable(gl.BLEND); gl.clearColor(...PAPER, 1); gl.clear(gl.COLOR_BUFFER_BIT); },
    draw(s: Sheet, alpha = 1): void {
      const d = TILE / U, [x0, y0, x1, y1] = win(s.near); onto(gl, scene); show.use(); gl.bindVertexArray(none); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1f(show.u('a'), alpha);
      // whole points of the screen, so that a still picture stays sharp
      const X = Math.round(((x0 + x1) / 2) * U) / U + (W % 2) * 0.5 / U, Y = Math.round(((y0 + y1) / 2) * U) / U + (H % 2) * 0.5 / U; gl.uniform4f(show.u('V'), X, Y, (2 * U) / W, (-2 * U) / H);
      for (const t of s.tiles) { if (t.x > x1 + 1 || t.x + d < x0 - 1 || t.y > y1 + 1 || t.y + d < y0 - 1) continue; if (!t.done) bake(s, t), onto(gl, scene), show.use(), gl.bindVertexArray(none), gl.enable(gl.BLEND), gl.uniform1f(show.u('a'), alpha), gl.uniform4f(show.u('V'), X, Y, (2 * U) / W, (-2 * U) / H); if (!t.tex) continue; bind(gl, 0, t.tex.tex[0], show.u('S')); gl.uniform4f(show.u('R'), t.x, t.y, t.x + d, t.y + d); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      gl.disable(gl.BLEND);
    },
    /** What moves, drawn now. */
    now(pen: Pen, near = 1, boil = 0, shake = 0.012): void { const [x0, y0, x1, y1] = win(near); lay(pen, live, x0, y0, x1, y1, boil, shake); settle(live, scene, x0, y0, x1, y1, 1, [0, 0], true); },
    /** The sky is redrawn a few times a second and kept in between. */
    heaven(pen: Pen | null, boil: number): void { const w = W / U / 2, h = VIEW_H / 2; if (pen) { lay(pen, live, -w, -h, w, h, boil, 0.03); settle(live, sky, -w, -h, w, h, 1, [boil * 0.37, boil * 0.61], false); } onto(gl, scene); show.use(); gl.bindVertexArray(none); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1f(show.u('a'), 1); bind(gl, 0, sky.tex[0], show.u('S')); gl.uniform4f(show.u('R'), -w, -h, w, h); gl.uniform4f(show.u('V'), 0, 0, 1 / w, -1 / h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND); },
    glow(x: number, y: number, r: number, c: Colour, power: number, near = 1): void { const [x0, y0, x1, y1] = win(near); if (x + r < x0 || x - r > x1 || y + r < y0 || y - r > y1) return; onto(gl, scene); glowing.use(); gl.bindVertexArray(none); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); bind(gl, 0, grain, glowing.u('G')); gl.uniform4f(glowing.u('C'), ...c, power); gl.uniform4f(glowing.u('R'), x - r, y - r, x + r, y + r); gl.uniform4f(glowing.u('V'), (x0 + x1) / 2, (y0 + y1) / 2, 2 / (x1 - x0), -2 / (y1 - y0)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND); },
    end(p: Post): void {
      gl.bindVertexArray(none); blur.use(); onto(gl, b1); bind(gl, 0, scene.tex[0], blur.u('S')); gl.uniform2f(blur.u('d'), 1.2 / W, 1.2 / H); gl.drawArrays(gl.TRIANGLES, 0, 3);
      for (const k of [1, 2.4]) { onto(gl, b2); bind(gl, 0, b1.tex[0], blur.u('S')); gl.uniform2f(blur.u('d'), k / b1.w, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); onto(gl, b1); bind(gl, 0, b2.tex[0], blur.u('S')); gl.uniform2f(blur.u('d'), 0, k / b1.h); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      onto(gl, null, canvas.width, canvas.height); last.use(); bind(gl, 0, scene.tex[0], last.u('S')); bind(gl, 1, b1.tex[0], last.u('B')); bind(gl, 2, grain, last.u('G')); gl.uniform4f(last.u('V'), W / U, VIEW_H, 0.5 + ((p.at?.x ?? cam.x) - cam.x) * U / W, 0.5 - ((p.at?.y ?? cam.y) - cam.y) / VIEW_H); gl.uniform4f(last.u('F'), p.fade, p.under, p.flash, p.close ?? 0); gl.uniform2f(last.u('cam'), cam.x, cam.y); { const z = 1 / (p.zoom ?? 1), t = p.to ?? cam; gl.uniform3f(last.u('Z'), ((t.x - cam.x) * U / W) / (1 - z || 1) + 0.5, 0.5 - ((t.y - cam.y) / VIEW_H) / (1 - z || 1), z); } gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
export type Chalk = ReturnType<typeof createChalk>;
