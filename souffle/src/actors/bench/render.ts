// Test copy, made by a script. Not part of the game.
// The picture. Order of a frame: matte shapes, how far each lamp reaches, their light on the shapes, the air, the glass, the film.
import { BLOCK_FS, AIR_FS, CAMERA, RAYS, MAX_LIGHTS, REACH_FS, SCENE_FS, SCENE_VS, SHADE_FS } from '../../render/shaders/scene';
import { BULK_FS, LOOK_FS, TUBE_FS, TUBE_VS } from '../../render/shaders/glass';
import { BALLS, GOUTTE_FS, GOUTTE_VS } from '../../render/shaders/goutte';
import { DOWN_FS, FILM_FS, UP_FS } from '../../render/shaders/post';
import { bind, noiseTexture, onto, program, SCREEN_VS, target, type GL, type Prog, type Target } from '../../render/gl';
import { LiveMesh, MESH_ATTRIBS, Mesh, upload, type Drawn } from '../../render/mesh';
import { fieldTexture, FINE, masses, measure, PAD } from '../../render/solids';
import { Glows, glowPass } from '../../render/glows';
import { Lamps, type Lamp } from '../../render/light';
import { TUBE_ATTRIBS, TubeBuffer, Tubes } from '../../render/tubes';
import { Fx, type FxPage } from '../../render/fx/index';
import { VIEW_H, VIEW_W } from '../../core/types.ts';

/** What a place adds to the bare room: matte shapes, glass that stands still, lamps, and the tone of the air. */
export interface Place {
  mesh: Mesh;
  glass: Tubes;
  lamps: Lamp[];
  /** Light from everywhere, above and below, and the colour of the far air. */
  sky: [number, number, number];
  ground: [number, number, number];
  mist: [number, number, number];
  exposure?: number;
  /** Where the sea meets the sky, for places with windows. */
  sea?: number;
  /** How hard it rains and blows outside, 0 to 1; the place's `live` reads it. Scenes change it. */
  storm?: { rain: number; wind: number };
  /** The furnace, 1 on a working day (tonight about 0.6): every lamp marked `fire`, and every glowing surface, follows it. */
  fire?: number;
  /** Called at each picture: what moves. */
  live?(time: number, frame: Frame): void;
}

export interface GoutteLook {
  /** x, y, z, radius. */
  balls: Float32Array; count: number;
  melt: number; heat: number; tint: [number, number, number];
  /** x, y, radius, brightness: breath, eye, eye, one more. */
  air: Float32Array;
  crack: number; pulse: number;
  /** Where the lamp she carries is, so that it doesn't light her. */
  lamp: Float32Array;
  /** The pulled thread: from x, y to x, y; thickness at its ends (0: none) and in the middle. */
  neck: Float32Array; thread: Float32Array;
}

/** What can be drawn during one picture. */
export interface Frame {
  /** Matte things that move. */
  mesh: Mesh;
  /** Glass that moves. */
  glass: Tubes;
  /** Light without a body: halos, beams, rain. */
  glow: Glows;
  lamp(l: Lamp): void;
  /** Fire, smoke, broken glass, trembling air, and iron models that move (fx/index.ts). */
  fx: FxPage;
}

export interface Camera { x: number; y: number; /** 1 is the usual distance; more is closer. */ zoom: number }

/** A shape thrown on the far wall by the furnace: a picture whose alpha is the shadow. */
export interface Shadow { image: TexImageSource | null; version: number; x: number; y: number; w: number; h: number; /** 0 sharp to 1. */ blur: number; dark: number }

export interface Film { /** Lightning, 0 to 1. */ flash?: number; fade: number; veil: [number, number, number]; exposure: number }

export function createRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }) as GL | null;
  if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return null;
  gl.getExtension('OES_texture_float_linear');
  const blank = gl.createVertexArray()!;
  const P = {
    scene: program(gl, SCENE_VS, SCENE_FS, MESH_ATTRIBS),
    block: program(gl, SCREEN_VS, BLOCK_FS),
    blockTube: program(gl, `in vec3 pos; in vec3 dir; in vec4 shape; in vec4 tint; in vec4 more; uniform vec4 box; out vec3 c; out float s; out float r; flat out float z;
      void main(){ vec2 t=length(dir.xy)>0.001?normalize(dir.xy):vec2(0,1); vec2 p=pos.xy+vec2(-t.y,t.x)*shape.x*max(shape.y,0.03); c=tint.rgb; s=shape.x; r=shape.y; z=pos.z; gl_Position=vec4((p-box.xy)/box.zw*2.0-1.0,0,1); }`,
      `in vec3 c; in float s; in float r; flat in float z; out vec4 o; void main(){ if(abs(z)>1.4) discard; float k=1.0-s*s;
      // the middle gathers light, the edges lose it: a bright line with a dark border, as behind any bottle
      float lens=mix(0.72,1.13,smoothstep(0.0,0.75,k)); vec3 t=mix(vec3(1),c,0.62); o=vec4(min(t*lens,vec3(1.0)),1.0); }`, TUBE_ATTRIBS),
    reach: program(gl, SCREEN_VS, REACH_FS),
    shade: program(gl, SCREEN_VS, SHADE_FS),
    air: program(gl, SCREEN_VS, AIR_FS),
    tube: program(gl, TUBE_VS, TUBE_FS, TUBE_ATTRIBS),
    bulk: program(gl, SCREEN_VS, BULK_FS),
    goutte: program(gl, GOUTTE_VS, GOUTTE_FS),
    look: program(gl, SCREEN_VS, LOOK_FS),
    down: program(gl, SCREEN_VS, DOWN_FS),
    up: program(gl, SCREEN_VS, UP_FS),
    film: program(gl, SCREEN_VS, FILM_FS),
  };
  const noise = noiseTexture(gl);
  const glowing = glowPass(gl), glows = new Glows();
  const cast = gl.createTexture()!; let castSeen = -1;
  gl.bindTexture(gl.TEXTURE_2D, cast); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  const lamps = new Lamps(), fx = new Fx(gl);
  const live = new LiveMesh(gl), moving = new Tubes(), movingBuf = new TubeBuffer(gl), stillBuf = new TubeBuffer(gl);
  const BLOCK_W = 640, BLOCK_H = 448, blockBox = new Float32Array(4);
  const block = target(gl, BLOCK_W, BLOCK_H, ['rgba8']);
  const reach = target(gl, 720, RAYS * MAX_LIGHTS, ['rgba8']);
  gl.bindTexture(gl.TEXTURE_2D, reach.tex[0]);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  let W = 0, H = 0, matte!: Target, lit!: Target, glass!: Target, air!: Target, done!: Target, chain: Target[] = [], echo!: Target;
  let field: WebGLTexture | null = null, place: Place | null = null, still: Drawn | null = null, bulk: Drawn | null = null;
  let cols = 1, rows = 1;
  const fieldBox = new Float32Array(4);
  const cam = new Float32Array([14, 8, VIEW_W / 2, VIEW_H / 2]);

  function size(w: number, h: number): void {
    if (w === W && h === H) return;
    for (const t of [matte, lit, glass, air, done, echo, ...chain]) t?.free();
    W = w; H = h;
    matte = target(gl!, w, h, ['rgba8', 'rgba16f', 'rgba16f'], true, gl!.NEAREST);
    lit = target(gl!, w, h, ['rgba16f'], matte.depth);
    glass = target(gl!, w, h, ['rgba16f', 'rgba16f', 'rgba16f'], matte.depth, gl!.NEAREST);
    air = target(gl!, w >> 2, h >> 2, ['rgba16f']);
    done = target(gl!, w, h, ['rgba16f']);
    chain = [];
    for (let i = 1; i <= 6; i++) chain.push(target(gl!, Math.max(4, w >> i), Math.max(4, h >> i), ['rgba16f']));
    echo = target(gl!, w >> 2, h >> 2, ['rgba16f']); fx.size(w, h);
    gl!.bindTexture(gl!.TEXTURE_2D, echo.tex[0]);
    gl!.generateMipmap(gl!.TEXTURE_2D);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR_MIPMAP_LINEAR);
  }

  const full = () => { gl.bindVertexArray(blank); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const common = (p: Prog) => {
    p.use();
    gl.uniform4fv(p.u('cam'), cam);
    gl.uniform4fv(p.u('fieldBox'), fieldBox);
    gl.uniform1i(p.u('count'), lamps.count);
    gl.uniform4fv(p.u('lampAt'), lamps.at);
    gl.uniform4fv(p.u('lampIs'), lamps.is);
    gl.uniform1f(p.u('time'), now);
    gl.uniform2f(p.u('screen'), W, H);
    gl.uniform2f(p.u('mine'), -999, -999);
    bind(gl, 0, noise, p.u('noise'));
    if (field) bind(gl, 1, field, p.u('field'));
    bind(gl, 2, reach.tex[0], p.u('reach'));
    bind(gl, 3, echo.tex[0], p.u('echo'));
  };
  let now = 0;

  const drawMesh = (p: Prog, d: Drawn | null) => { if (d?.n) { gl.uniform3f(p.u('shift'), 0, 0, 0); gl.uniform2f(p.u('turn'), 1, 0); gl.bindVertexArray(d.vao); gl.drawArrays(gl.TRIANGLES, 0, d.n); } };
  const drop = (d: Drawn | null) => { if (d) { gl.deleteBuffer(d.vbo); gl.deleteVertexArray(d.vao); } };

  return {
    gl,
    size,
    /** A new room: its map, and the place it is in. */
    room(cells: Uint8Array, c: number, r: number, where: Place): void {
      cols = c; rows = r; place = where;
      this.cells(cells);
      drop(still); still = upload(gl, where.mesh);
      stillBuf.fill(where.glass);
    },
    /** The map has changed (a pane broke, sand melted). */
    cells(cells: Uint8Array): void {
      const f = measure(cells, cols, rows);
      field = fieldTexture(gl, f, field ?? undefined);
      fieldBox.set([-PAD, -PAD, f.w / FINE, f.h / FINE]);
      drop(bulk); bulk = upload(gl, masses(f, cells, cols, rows));
    },
    draw(time: number, camera: Camera, who: GoutteLook | null, film: Film, extra?: (f: Frame) => void, shadow?: Shadow | null): void {
      if (!place || !field) return;
      now = time;
      const fire = place.fire ?? 1;
      const aspect = W / H, hw = (VIEW_W / 2) / camera.zoom;
      cam[0] = camera.x; cam[1] = camera.y; cam[2] = hw; cam[3] = hw / aspect;
      lamps.begin();
      const frame: Frame = { fx, mesh: live.begin(), glass: moving, glow: glows, lamp: (l) => lamps.add(l, time, camera.x, camera.y, l.fire ? fire : 1) };
      moving.n = 0; glows.n = 0; fx.begin();
      for (const l of place.lamps) frame.lamp(l);
      place.live?.(time, frame);
      extra?.(frame);
      movingBuf.fill(moving);

      // 1. matte shapes
      onto(gl, matte);
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LESS);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      common(P.scene); gl.uniform2f(P.scene.u('uSky'), 1, place.sea ?? 0); gl.uniform1f(P.scene.u('uFlash'), film.flash ?? 0); gl.uniform1f(P.scene.u('uFire'), fire);
      drawMesh(P.scene, bulk); drawMesh(P.scene, still);
      gl.uniform3f(P.scene.u('shift'), 0, 0, 0); gl.uniform2f(P.scene.u('turn'), 1, 0);
      live.draw();
      fx.matte(common, (p) => { gl.uniform2f(p.u('uSky'), 1, place!.sea ?? 0); gl.uniform1f(p.u('uFlash'), film.flash ?? 0); gl.uniform1f(p.u('uFire'), 1); });
      gl.disable(gl.DEPTH_TEST); gl.depthMask(false);

      // 2. what stops or colours the light around the view, then each lamp's rays
      const bw = hw * 2 + 14; blockBox.set([camera.x - bw / 2, camera.y - (bw * BLOCK_H) / BLOCK_W / 2, bw, (bw * BLOCK_H) / BLOCK_W]);
      onto(gl, block);
      common(P.block); gl.uniform4fv(P.block.u('box'), blockBox); full();
      gl.enable(gl.BLEND); gl.blendFunc(gl.DST_COLOR, gl.ZERO);
      P.blockTube.use(); gl.uniform4fv(P.blockTube.u('box'), blockBox); stillBuf.draw(); movingBuf.draw(); fx.block(blockBox);
      gl.disable(gl.BLEND);
      onto(gl, reach);
      P.reach.use(); bind(gl, 4, block.tex[0], P.reach.u('block')); gl.uniform4fv(P.reach.u('box'), blockBox);
      gl.uniform1i(P.reach.u('count'), lamps.count); gl.uniform4fv(P.reach.u('lampAt'), lamps.at); full();

      // 3. light on the shapes, then in the air
      onto(gl, lit);
      common(P.shade);
      bind(gl, 4, matte.tex[0], P.shade.u('albedo')); bind(gl, 5, matte.tex[1], P.shade.u('shape')); bind(gl, 6, matte.tex[2], P.shade.u('own'));
      if (shadow?.image && shadow.version !== castSeen) {
        castSeen = shadow.version;
        gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, cast);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, shadow.image); gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      }
      bind(gl, 7, cast, P.shade.u('thrown'));
      gl.uniform4f(P.shade.u('castAt'), shadow?.x ?? 0, shadow?.y ?? 0, shadow?.w ?? 1, shadow?.h ?? 1); gl.uniform2f(P.shade.u('castIs'), shadow?.image ? shadow.dark : 0, shadow?.blur ?? 0);
      gl.uniform3fv(P.shade.u('sky'), place.sky as number[]); gl.uniform3fv(P.shade.u('ground'), place.ground as number[]); gl.uniform3fv(P.shade.u('mist'), place.mist as number[]);
      full();
      onto(gl, air); common(P.air); full();
      onto(gl, lit); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      P.up.use(); bind(gl, 4, air.tex[0], P.up.u('src')); gl.uniform2f(P.up.u('px'), 1 / air.w, 1 / air.h); gl.uniform1f(P.up.u('gain'), 1); full();
      fx.fire(common, matte.tex[1]);
      if (glows.n) { gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); common(glowing.prog); glowing.draw(glows); gl.disable(gl.DEPTH_TEST); }
      gl.disable(gl.BLEND);

      // 4. a small soft copy, for what the glass mirrors
      onto(gl, echo); P.down.use(); bind(gl, 4, lit.tex[0], P.down.u('src')); gl.uniform2f(P.down.u('px'), 2 / W, 2 / H); gl.uniform1f(P.down.u('first'), 1); full();
      gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, echo.tex[0]); gl.generateMipmap(gl.TEXTURE_2D);

      // 5. glass
      onto(gl, glass); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      common(P.tube); stillBuf.draw(); movingBuf.draw(); fx.glass(common);
      gl.disable(gl.DEPTH_TEST);
      common(P.bulk); full();
      if (who) {
        common(P.goutte); const g = P.goutte; gl.uniform2f(g.u('mine'), who.lamp[0], who.lamp[1]);
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        for (let i = 0; i < who.count; i++) { const o = i * 4, R = who.balls[o + 3] + 0.15; x0 = Math.min(x0, who.balls[o] - R); x1 = Math.max(x1, who.balls[o] + R); y0 = Math.min(y0, who.balls[o + 1] - R); y1 = Math.max(y1, who.balls[o + 1] + R); }
        if (who.thread[0] > 0) { x0 = Math.min(x0, who.neck[0] - 0.4); x1 = Math.max(x1, who.neck[0] + 0.4); y0 = Math.min(y0, who.neck[1] - 0.4); y1 = Math.max(y1, who.neck[1] + 0.4); }
        gl.uniform4fv(g.u('neck'), who.neck); gl.uniform2fv(g.u('thread'), who.thread);
        gl.uniform4f(g.u('around'), x0, y0, x1 - x0, y1 - y0);
        gl.uniform4fv(g.u('ball'), who.balls, 0, BALLS * 4); gl.uniform1i(g.u('balls'), who.count);
        gl.uniform1f(g.u('melt'), who.melt); gl.uniform1f(g.u('heat'), who.heat); gl.uniform3fv(g.u('tint'), who.tint as number[]);
        gl.uniform4fv(g.u('air'), who.air); gl.uniform1f(g.u('crack'), who.crack); gl.uniform1f(g.u('pulse'), who.pulse);
        gl.bindVertexArray(blank); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      gl.disable(gl.BLEND);

      // 6. the scene seen through it
      onto(gl, done); P.look.use(); gl.uniform4fv(P.look.u('cam'), cam);
      bind(gl, 4, lit.tex[0], P.look.u('scene')); bind(gl, 5, glass.tex[0], P.look.u('bend')); bind(gl, 6, glass.tex[1], P.look.u('keep')); bind(gl, 7, glass.tex[2], P.look.u('add')); bind(gl, 3, echo.tex[0], P.look.u('echo'));
      full();

      fx.veil(common, matte.tex[1], done, place.sky);

      // 7. bloom and film
      let src = done;
      P.down.use();
      chain.forEach((t, i) => { onto(gl, t); bind(gl, 4, src.tex[0], P.down.u('src')); gl.uniform2f(P.down.u('px'), 1 / src.w, 1 / src.h); gl.uniform1f(P.down.u('first'), i ? 0 : 1); full(); src = t; });
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      P.up.use();
      for (let i = chain.length - 1; i > 0; i--) { onto(gl, chain[i - 1]); bind(gl, 4, chain[i].tex[0], P.up.u('src')); gl.uniform2f(P.up.u('px'), 1 / chain[i].w, 1 / chain[i].h); gl.uniform1f(P.up.u('gain'), 0.85); full(); }
      gl.disable(gl.BLEND);
      onto(gl, null, canvas.width, canvas.height);
      const f = P.film; f.use(); bind(gl, 4, done.tex[0], f.u('scene')); bind(gl, 5, chain[0].tex[0], f.u('bloom'));
      gl.uniform2f(f.u('size'), W, H); gl.uniform1f(f.u('time'), time); gl.uniform1f(f.u('exposure'), film.exposure * (place.exposure ?? 1)); gl.uniform1f(f.u('fade'), film.fade); gl.uniform1f(f.u('bloomed'), 0.04);
      gl.uniform3f(f.u('warm'), 1.03, 1.0, 0.95); gl.uniform3f(f.u('cool'), 0.92, 0.99, 1.10); gl.uniform3fv(f.u('veil'), film.veil as number[]);
      full();
    },
    lampCount: () => lamps.count,
  };
}
export type Renderer = NonNullable<ReturnType<typeof createRenderer>>;
export { CAMERA };
