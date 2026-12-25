// Plays the scenes written in story/scenes.ts with the same picture as the game: shots, camera, props on their tracks, sounds and lines on time.
import { VIEW_W } from './types.ts';
import { createShadow, type Pose } from './shadow.ts';
import type { Frame, GoutteLook, Place, Shadow } from '../render/index.ts';
import { BALLS } from '../render/shaders/goutte.ts';
import { valueAt, type Prop, type Scene, type SceneSound, type Shot } from '../story/scenes.ts';

export interface PropShop {
  lantern(f: Frame, x: number, y: number, z: number, light: number, swing: number): void;
  blowpipe(f: Frame, x: number, y: number, toX: number, toY: number, turn: number, glow: number): void;
  gloves(f: Frame, x: number, y: number, x2: number, y2: number, grip: number): void;
  lighthouse(f: Frame, x: number, y: number, z: number, size: number, lamp: number, beam: number, burst: number, climber: number): void;
  boat(f: Frame, x: number, y: number, z: number, light: number, roll: number): void;
  tongs(f: Frame, x: number, y: number, x2: number, y2: number, open: number, eye: number, time: number): void;
  coolpipe(f: Frame, x: number, y: number, leak: number, time: number): void;
  steam(f: Frame, x: number, y: number, amount: number, up: number, time: number): void;
}
export interface StageEvents {
  /** The room (or the made-up place) the next shot is in. Must be ready when it returns. */
  set(where: Shot['set']): void;
  sound(name: SceneSound, power: number, from: number): void;
  line(id: string): void;
  end(): void;
}

const EYE = 22;
/** The far wall, then outside. Depth 1 and more is written as it is seen; the stage finds where to put it. */
const depthOf = (d: number): number => (d < 1 ? d * 1.2 : d < 2 ? 8.3 : d < 3 ? 13 : d < 4 ? 62 : d < 5 ? 74 : 88);

export function createStage(shop: PropShop, on: StageEvents) {
  const shadowOf = createShadow();
  const look: GoutteLook = { balls: new Float32Array(BALLS * 4), count: 7, melt: 0.2, heat: 1, tint: [0.72, 0.93, 0.95], air: new Float32Array(16), crack: 0, pulse: 0, lamp: new Float32Array(2), neck: new Float32Array(4), thread: new Float32Array(2) };
  const cam = { x: 0, y: 0, zoom: 1 };
  let scene: Scene | null = null, at = 0, t = 0, whole = 0, saidTo = 0, heardTo = 0, hasDrop = false, shadow: Shadow | null = null, fade = 1, blink = 2.2;
  let shake = 0, ambient = 0;

  const val = (p: Prop, name: string, or = 0): number => { const k = p.tracks?.[name]; return k ? valueAt(k, t) : ((p.data[name] as number | undefined) ?? or); };

  function enter(i: number): void {
    at = i; t = 0; saidTo = heardTo = 0;
    const s = scene!.shots[i], before = scene!.shots[i - 1];
    if (!before || JSON.stringify(before.set) !== JSON.stringify(s.set)) on.set(s.set);
  }

  /** Where something far must stand to be seen at (x, y) of the wall `zw`, from where the camera is now. */
  const X = (x: number, z: number, zw: number) => cam.x + ((x - cam.x) * (EYE + z)) / (EYE + zw);
  const Y = (y: number, z: number, zw: number) => cam.y + ((y - cam.y) * (EYE + z)) / (EYE + zw);

  function drop(p: Prop, pipe: Prop | undefined): void {
    hasDrop = true;
    const x = val(p, 'x'), y = val(p, 'y'), sx = val(p, 'stretchX', 1), sy = val(p, 'stretchY', 1), swell = val(p, 'swell', 1), eyes = val(p, 'eyes'), warm = val(p, 'warmth', 1), neck = val(p, 'neck'), tr = val(p, 'tremble');
    const shiver = tr * Math.sin(whole * 70) * 0.025, big = 0.86 + 0.14 * swell, a = 0.43 * sx * big, b = 0.45 * sy * big, R = Math.min(a, b), ex = a - R, ey = b - R;
    const B = look.balls, put = (i: number, u: number, v: number, r: number) => { B[i * 4] = x + u + shiver; B[i * 4 + 1] = y + v; B[i * 4 + 2] = 0; B[i * 4 + 3] = r; };
    const breathing = 1 + 0.012 * Math.sin(whole * 1.9);
    put(0, 0, 0, R * breathing); put(1, ex, ey, R * 0.98); put(2, -ex, -ey, R * (sy > 1.15 ? 0.8 : 0.98)); put(3, ex * 0.5, ey * 0.5, R); put(4, -ex * 0.5, -ey * 0.5, R * 0.95);
    // free of the pipe she gets back the soft point on her head
    const own = neck > 0.01 || pipe ? 0 : 1; put(5, 0, -b * (0.72 + 0.14 * own), R * (0.35 + 0.1 * own)); put(6, 0, -b * (0.9 + 0.32 * own), 0.05 + 0.07 * own);
    look.heat = warm; look.melt = 0.2 - 0.07 * (1 - warm); look.pulse = 0; look.tint[0] = 0.72; look.tint[1] = 0.93; look.tint[2] = 0.95;
    look.thread[0] = 0;
    if (pipe && neck > 0.01) { look.neck[0] = val(pipe, 'toX'); look.neck[1] = val(pipe, 'toY'); look.neck[2] = x; look.neck[3] = y; look.thread[0] = 0.13; look.thread[1] = 0.12 / (1 + neck * 2.6); }
    // the breath, then two bubbles that leave it
    const lx = val(p, 'lookX'), ly = val(p, 'lookY'), A = look.air, turning = pipe ? val(pipe, 'turn') : 0;
    A[0] = x - lx * 0.09 + Math.sin(turning) * 0.02; A[1] = y + 0.09 * eyes - ly * 0.04; A[2] = 0.25 * Math.max(0.02, swell) - 0.085 * eyes * swell; A[3] = swell > 0.01 ? 1 : 0;
    blink -= 0; const lid = Math.sin(Math.max(0, Math.min(1, (whole % 3.7) / 0.16)) * Math.PI) * 0.9 * (eyes >= 1 ? 1 : 0), er = 0.076 * eyes * (1 - lid), gap = 0.108 * eyes;
    const fx = A[0] + (x + lx * 0.13 - A[0]) * eyes, fy = A[1] + (y - 0.13 + ly * 0.12 - A[1]) * eyes;
    A[4] = fx - gap; A[5] = fy; A[6] = er; A[7] = 1; A[8] = fx + gap; A[9] = fy; A[10] = er; A[11] = 1;
    look.lamp[0] = x; look.lamp[1] = y;
  }

  return {
    cam,
    look: () => (hasDrop ? look : null),
    shadow: () => shadow,
    get playing() { return scene !== null; },
    get fade() { return fade; },
    get shake() { return shake; },
    get ambient() { return ambient; },
    flash: 0,
    start(s: Scene): void { scene = s; whole = 0; enter(0); this.step(0); },
    stop(): void { if (!scene) return; scene = null; shadow = null; on.end(); },
    step(dt: number): void {
      if (!scene) return;
      t += dt; whole += dt;
      let s = scene.shots[at];
      while (t >= s.seconds) {
        const rest = t - s.seconds;
        if (at + 1 >= scene.shots.length) { t = s.seconds; scene = null; shadow = null; on.end(); return; }
        enter(at + 1); t = rest; s = scene.shots[at];
      }
      for (const x of s.sounds) if (x.at >= heardTo && x.at < t + 1e-6) on.sound(x.name, x.power, (x.from ?? 0) / 14);
      for (const x of s.lines) if (x.at >= saidTo && x.at < t + 1e-6) on.line(x.id);
      heardTo = saidTo = t + 1e-6;
      cam.x = valueAt(s.camera.x, t); cam.y = valueAt(s.camera.y, t); cam.zoom = VIEW_W / valueAt(s.camera.w, t);
      shake = s.camera.shake ? valueAt(s.camera.shake, t) : 0; ambient = valueAt(s.ambient, t);
      const last = at + 1 >= scene.shots.length ? !scene.next.seamless : scene.shots[at + 1].enter === 'black';
      const into = s.enter === 'black' ? Math.min(1, t / 1.2) : s.enter === 'dissolve' ? Math.min(1, t / 0.4) : 1;
      fade = Math.min(into, last ? Math.max(0, (s.seconds - t) / 0.8) : 1);
    },
    /** The props of this instant. The place gets its fire and its weather from here too. */
    draw(f: Frame, place: Place): void {
      hasDrop = false; shadow = null; this.flash = 0;
      const s = scene?.shots[at];
      if (!s) return;
      const pipe = s.props.find((p) => p.make === 'pipe');
      for (const p of s.props) {
        const z = depthOf(p.depth), x = val(p, 'x'), y = val(p, 'y');
        const zw = s.set === 'roof' ? 0 : 8.3, fx = p.depth >= 2 ? X(x, z, zw) : x, fy = p.depth >= 2 ? Y(y, z, zw) : y, k = p.depth >= 2 ? (EYE + z) / (EYE + zw) : 1;
        switch (p.make) {
          case 'goutte': drop(p, pipe); break;
          case 'pipe': shop.blowpipe(f, x, y, val(p, 'toX'), val(p, 'toY'), val(p, 'turn'), val(p, 'glow')); break;
          case 'gloves': shop.gloves(f, x, y, val(p, 'x2'), val(p, 'y2'), val(p, 'grip')); break;
          case 'shadow': shadow = shadowOf(p.data.pose as Pose, val(p, 'lean'), x, y, val(p, 'size'), val(p, 'blur')); break;
          case 'lantern': shop.lantern(f, fx, fy, z, val(p, 'light'), val(p, 'swing')); break;
          case 'furnace': place.fire = val(p, 'fire', 1); break;
          case 'window': place.storm = { rain: val(p, 'rain'), wind: val(p, 'wind') }; break;
          case 'sky': this.flash = val(p, 'flash'); place.storm = { rain: val(p, 'rain'), wind: 0.7 }; break;
          case 'lighthouse': shop.lighthouse(f, fx, fy, z, val(p, 'size') * k, val(p, 'lamp'), val(p, 'beam'), val(p, 'burst'), val(p, 'climber', -1)); break;
          case 'boat': shop.boat(f, fx, fy, z, val(p, 'light'), val(p, 'roll')); break;
          case 'tongs': shop.tongs(f, x, y, val(p, 'x2'), val(p, 'y2'), val(p, 'open'), val(p, 'eye'), whole); break;
          case 'coolpipe': shop.coolpipe(f, x, y, val(p, 'leak'), whole); break;
          case 'steam': shop.steam(f, x, y, val(p, 'amount'), val(p, 'up'), whole); break;
          default: break; // chimney and roof are places
        }
      }
      if (hasDrop) { const h = look.heat; f.lamp({ x: look.lamp[0], y: look.lamp[1], z: -0.2, colour: [0.6 + 0.4 * h, 0.85 - 0.43 * h, 1 - 0.88 * h], power: 1.5 + 4 * h, reach: 7 + 4 * h, haze: s.set === 'dark' ? 0.22 : 0.4 }); }
    },
  };
}
