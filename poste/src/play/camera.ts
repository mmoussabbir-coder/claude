// The eye. Ahead of where he goes, calm when he is calm, never past the edge of the room.
import { VIEW_H } from '../chalk/index.ts';
import type { World } from '../sim/world.ts';
export function createCamera() {
  let vx = 0, vy = 0, ahead = 0, floor = 0, shake = 0, seed = 0; const cam = { x: 0, y: 0 }, out = { x: 0, y: 0 };
  const ease = (a: number, b: number, v: number, time: number, dt: number): [number, number] => { const w = 2 / time, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), d = a - b, t = (v + w * d) * dt; return [b + (d + t) * e, (v - w * t) * e]; };
  const inside = (v: number, size: number, view: number) => (size <= view ? size / 2 : Math.max(view / 2, Math.min(size - view / 2, v)));
  /** Rooms are drawn standing on their floor: extra height goes to the sky. */
  const up = (v: number, rows: number) => (rows <= VIEW_H ? rows - VIEW_H / 2 : inside(v, rows, VIEW_H));
  return { cam, out, hit(p: number) { shake = Math.min(1, shake + p); },
    cut(w: World, wide: number) { ahead = w.me.face * 1.6; floor = w.me.y; cam.x = inside(w.me.x + ahead, w.room.cols, wide); cam.y = up(floor - 1.6, w.room.rows); vx = vy = shake = 0; out.x = cam.x; out.y = cam.y; },
    step(w: World, x: number, y: number, wide: number, dt: number, shaking: boolean) {
      const m = w.me; ahead += (Math.max(-4.6, Math.min(4.6, m.vx * 0.27)) + m.face * 0.9 - ahead) * Math.min(1, dt * 2.4);
      if (m.ground || m.wall) floor = y; else if (y > floor + 1.4) floor = y - 1.4 + Math.max(0, m.vy) * 0.10; else if (y < floor - 3.4) floor = y + 3.4;
      if (m.alive) { [cam.x, vx] = ease(cam.x, inside(x + ahead + (w.room.slide ? 1.5 : 0), w.room.cols, wide), vx, 0.24, dt); [cam.y, vy] = ease(cam.y, up(floor - 1.6, w.room.rows), vy, Math.abs(m.vy) > 14 ? 0.17 : 0.32, dt); }
      shake = Math.max(0, shake - dt * 2.4); seed += dt * 34; const s = shaking ? shake * shake * 0.32 : 0; out.x = cam.x + Math.sin(seed) * s; out.y = cam.y + Math.sin(seed * 1.31 + 2) * s;
    } };
}
