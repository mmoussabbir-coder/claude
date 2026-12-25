// The eye that follows her: a little ahead of where she goes, still when she is still, never past the edge of the room.
import { VIEW_H, VIEW_W } from './types.ts';
import type { World } from '../sim/index.ts';

export function createCamera() {
  let vx = 0, vy = 0, ahead = 0, floor = 0, shake = 0, seed = 0;
  const cam = { x: 0, y: 0, zoom: 1 };
  /** Follows without overshoot; the speed is kept between pictures. */
  const ease = (from: number, to: number, v: number, time: number, dt: number): [number, number] => {
    const w = 2 / time, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), d = from - to, t = (v + w * d) * dt;
    return [to + (d + t) * e, (v - w * t) * e];
  };
  const inside = (v: number, size: number, view: number) => (size <= view ? size / 2 : Math.max(view / 2, Math.min(size - view / 2, v)));
  return {
    cam,
    out: { x: 0, y: 0, zoom: 1 },
    hit(power: number) { shake = Math.min(1, shake + power); },
    cut(w: World) { ahead = w.me.facing * 1.4; floor = w.me.y; cam.x = inside(w.me.x + ahead, w.cols, VIEW_W); cam.y = inside(w.me.y - 1, w.rows, VIEW_H); vx = vy = 0; },
    step(w: World, alpha: number, dt: number, shaking: boolean) {
      const me = w.me, x = me.px + (me.x - me.px) * alpha, y = me.py + (me.y - me.py) * alpha;
      const want = Math.max(-4.2, Math.min(4.2, me.vx * 0.24)) + me.facing * 0.9;
      ahead += (want - ahead) * Math.min(1, dt * 2.2);
      // the height only changes when she lands somewhere else, holds on, or leaves the middle
      if (me.grounded || me.cling) floor = y; else if (y > floor + 1.2) floor = y - 1.2 + Math.max(0, me.vy) * 0.12; else if (y < floor - 3.6) floor = y + 3.6;
      const vw = VIEW_W / cam.zoom, vh = VIEW_H / cam.zoom;
      [cam.x, vx] = ease(cam.x, inside(x + ahead, w.cols, vw), vx, 0.26, dt);
      [cam.y, vy] = ease(cam.y, inside(floor - 1.0, w.rows, vh), vy, me.vy > 14 ? 0.16 : 0.32, dt);
      shake = Math.max(0, shake - dt * 2.6); seed += dt * 38;
      const s = shaking ? shake * shake * 0.35 : 0;
      this.out.x = cam.x + Math.sin(seed) * s; this.out.y = cam.y + Math.sin(seed * 1.31 + 2) * s; this.out.zoom = cam.zoom;
    },
  };
}
