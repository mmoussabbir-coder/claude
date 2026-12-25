// To look at a place without playing: /src/render/places/preview.html?room=c1-01, then window.shot({x, y, zoom, gx, gy, hot, t, flash}). Not in the built game.
import { createRenderer, type GoutteLook } from '../index';
import { createSim } from '../../sim/index.ts';
import type { RoomSpec } from '../../core/types.ts';
import { ROOMS } from '../../levels/index.ts';
import { TRIAL } from '../../core/trial.ts';
import { placeFor } from './index';

const q = new URLSearchParams(location.search);
const W = Number(q.get('w') ?? 1280), H = Number(q.get('h') ?? 720);
const canvas = document.getElementById('c') as HTMLCanvasElement;
canvas.width = W; canvas.height = H;
const r = createRenderer(canvas)!;
r.size(W, H);
interface Shot { room?: string; x: number; y: number; zoom?: number; gx?: number; gy?: number; hot?: number; t?: number; flash?: number }
const bare = (place: string): RoomSpec => ({ id: 'set-' + place, name: ['', ''], chapter: 1, place, start: { x: 0, y: 0 }, map: ['..'], things: [], exits: [] });
let now = '', info = '';
const shot = (s: Shot): string => {
  const id = s.room ?? q.get('room') ?? '', room = [...ROOMS, TRIAL, bare('chimney'), bare('roof')].find((o) => o.id === id) ?? TRIAL;
  if (room.id !== now) {
    const w = createSim(room), t0 = performance.now(), p = placeFor(room), ms = performance.now() - t0;
    r.room(w.cells, w.cols, w.rows, p); now = room.id;
    info = `${room.id} ${room.place} ${w.cols}x${w.rows}: mesh ${p.mesh.n} glass ${p.glass.n} lamps ${p.lamps.length} build ${ms.toFixed(0)} ms`;
  }
  const hot = s.hot ?? 1, gx = s.gx ?? -99, gy = s.gy ?? 0, b = new Float32Array(48);
  let n = 0;
  const set = (x: number, y: number, z: number, R: number) => b.set([gx + x, gy + y, z, R], n++ * 4);
  if (hot) { set(0, 0.12, 0, 0.36); set(-0.22, 0.28, 0, 0.26); set(0.24, 0.28, 0, 0.27); set(0.03, -0.2, 0, 0.24); set(0.06, -0.42, 0, 0.12); } else { set(0, 0.06, 0, 0.42); set(0, -0.12, 0, 0.36); set(0, -0.44, 0, 0.12); }
  const who: GoutteLook = { balls: b, count: n, melt: hot ? 0.22 : 0.14, heat: hot, tint: [0.72, 0.93, 0.95], lamp: new Float32Array([gx, gy]), crack: 0, pulse: 0.2, air: new Float32Array([gx - 0.06, gy + 0.18, 0.2, 1, gx + 0.08, gy - 0.06, 0.085, 1, gx + 0.27, gy - 0.05, 0.075, 1, 0, 0, 0, 0]), neck: new Float32Array(4), thread: new Float32Array(2) };
  let count = 0;
  for (const dt of [0, 0.1]) r.draw((s.t ?? 3) + dt, { x: s.x, y: s.y, zoom: s.zoom ?? 1 }, s.gx === undefined ? null : who, { fade: 1, veil: [0, 0, 0], exposure: 1, flash: s.flash ?? 0 }, (f) => {
    if (s.gx !== undefined) f.lamp({ x: gx, y: gy, z: -0.2, colour: hot ? [1, 0.42, 0.12] : [0.6, 0.85, 1], power: hot ? 5.3 : 1.5, reach: hot ? 10 : 7, haze: 0.7 });
    count = f.mesh.n + f.glass.n + f.glow.n;
  });
  return `${info}, in view ${r.lampCount()} lamps, moving ${count}`;
};
Object.assign(window, { shot, ready: true });
