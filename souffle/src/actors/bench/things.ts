// A workbench: one room with every object in it. things.html?room=a&x=14&y=8&zoom=1 ; window.go(seconds, input) plays, window.view(x, y, zoom) draws one picture.
import { createRenderer } from './render.ts';
import { createSim } from '../../sim/index.ts';
import { meltingHall } from '../../render/places/melting.ts';
import { createThings } from '../things.ts';
import { createEffects } from '../effects.ts';
import { createBody } from '../goutte.ts';
import type { Input, RoomSpec } from '../../core/types.ts';
import { ROOMS_B } from './rooms.ts';

const q = new URLSearchParams(location.search), num = (k: string, d: number) => Number(q.get(k) ?? d);
const cv = document.getElementById('c') as HTMLCanvasElement, w = num('w', 1280), h = num('h', 720);
cv.width = w; cv.height = h;
const r = createRenderer(cv)!; r.size(w, h);
const spec: RoomSpec = ROOMS_B[q.get('room') ?? 'a'];
const at = q.has('sx') ? { x: num('sx', 3), y: num('sy', 3) } : undefined;
const world = createSim(spec, at), cols = world.cols, rows = world.rows;
const place = meltingHall(cols, rows);
if (q.has('dark')) { place.lamps = []; place.sky = [0.05, 0.075, 0.12]; }
r.room(world.cells, cols, rows, place);
const things = createThings(), body = createBody(); things.room(world);
let fx: { event(e: unknown, w: unknown): void; draw(...a: unknown[]): void } | null = null;
let time = num('t', 3), seen = world.cellsVersion, n = [0, 0, 0];
const draw = (dt: number, x: number, y: number, zoom: number) => {
  if (world.cellsVersion !== seen) { seen = world.cellsVersion; r.cells(world.cells); }
  r.draw(time, { x, y, zoom }, q.has('noher') || body.hidden ? null : body.look, { fade: 1, veil: [0, 0, 0], exposure: num('ex', 1) }, (f) => {
    things.draw(world, f, time, dt); fx?.draw(world, f, time, dt);
    const h = body.warmth; if (!q.has('noher') && !body.hidden) f.lamp({ x: body.x, y: body.y, z: -0.2, colour: [0.6 + 0.4 * h, 0.85 - 0.43 * h, 1 - 0.88 * h], power: 1.5 + 3.8 * h, reach: 7 + 3 * h, haze: 0.7 });
    const p = (f as unknown as { fx: { parts: ({ mesh: { n: number } } | null)[]; count: number; flames: { n: number } } }).fx; let v = 0; for (let i = 0; i < p.count; i++) v += p.parts[i]!.mesh.n;
    n = [f.mesh.n, f.glass.n, v, p.count];
  });
};
const tick = (dt: number, input: Partial<Input>) => {
  const i = { x: 0, y: 0, jump: false, turn: false, ...input }; time += dt; for (let k = 0; k < Math.round(dt * 120); k++) world.step(i);
  body.step(world, 0, dt); for (const e of world.events) { body.event(e); things.event(e, world); fx?.event(e, world); } world.events.length = 0;
};
const boot = async () => { if (q.has('fx')) { fx = createEffects() as never; } Object.assign(window, { world, ready: true,
  go(s: number, input: Partial<Input> = {}, x = 14, y = 8, zoom = 1) { for (let k = 0; k < Math.round(s * 60); k++) { tick(1 / 60, input); if (fx || q.has('live')) draw(1 / 60, x, y, zoom); } return [world.me.x, world.me.y, world.me.heat, world.me.alive]; },
  view(x: number, y: number, zoom: number) { draw(1 / 60, x, y, zoom); return n; } }); };
void boot();
