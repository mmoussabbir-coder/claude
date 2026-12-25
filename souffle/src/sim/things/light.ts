// Light goes straight, through glass, and stops on brick and iron. Cold, she is a prism:
// the ray leaves her in the direction she holds (or last held), one of eight. Hot, it goes through her as if she were not there.
import { Cell, STEP } from '../../core/types.ts';
import { allOn, names, num, put, register } from '../kinds.ts';
import type { World } from '../world.ts';

const MAX_SEGS = 10;
const opaque = (k: Cell) => k === Cell.Brick || k === Cell.Iron || k === Cell.Embers || k === Cell.Sand;

/** How far a ray goes before something dark stops it (cells and moving solids). */
export function rayLength(w: World, x: number, y: number, dx: number, dy: number): number {
  let c = Math.floor(x), r = Math.floor(y), t = 0;
  const sc = dx > 0 ? 1 : -1, sr = dy > 0 ? 1 : -1, ex = Math.abs(dx) < 1e-9 ? Infinity : 1 / Math.abs(dx), ey = Math.abs(dy) < 1e-9 ? Infinity : 1 / Math.abs(dy);
  let tx = ex === Infinity ? Infinity : (dx > 0 ? c + 1 - x : x - c) * ex, ty = ey === Infinity ? Infinity : (dy > 0 ? r + 1 - y : y - r) * ey;
  const most = w.cols + w.rows + 8;
  let best = most;
  for (let n = 0; n < 400; n++) {
    const out = Math.min(tx, ty), k = w.inside(c, r) ? (w.cells[r * w.cols + c] as Cell) : Cell.Air;
    if (opaque(k)) { best = t; break; }
    if (k === Cell.SlopeUp || k === Cell.SlopeDown) {
      // Depth under the slanted face, on the way in and on the way out.
      const s = k === Cell.SlopeUp, a = depth(s, x + dx * t - c, y + dy * t - r), b = depth(s, x + dx * out - c, y + dy * out - r);
      if (a > 1e-6) { best = t; break; }
      if (b > 1e-6) { best = t + ((out - t) * -a) / (b - a); break; }
    }
    if (!w.inside(c, r) && t > 0.01) { best = t + 1.5; break; }
    if (Math.abs(tx - ty) < 1e-6) {
      // Exactly through a corner: two dark cells side by side close it.
      const p = w.inside(c + sc, r) && opaque(w.cells[r * w.cols + c + sc] as Cell), q = w.inside(c, r + sr) && opaque(w.cells[(r + sr) * w.cols + c] as Cell);
      t = tx;
      if (p && q) { best = t; break; }
      c += sc; r += sr; tx += ex; ty += ey;
    } else if (tx < ty) { t = tx; c += sc; tx += ex; } else { t = ty; r += sr; ty += ey; }
  }
  for (let k = 0; k < w.boxes.length; k++) {
    const b = w.boxes[k];
    if (!b.on || b.cell === Cell.Glass) continue;
    const ax = ex === Infinity ? (x > b.x && x < b.x + b.w ? -Infinity : Infinity) : Math.min((b.x - x) / dx, (b.x + b.w - x) / dx);
    const bx = ex === Infinity ? Infinity : Math.max((b.x - x) / dx, (b.x + b.w - x) / dx);
    const ay = ey === Infinity ? (y > b.y && y < b.y + b.h ? -Infinity : Infinity) : Math.min((b.y - y) / dy, (b.y + b.h - y) / dy);
    const by = ey === Infinity ? Infinity : Math.max((b.y - y) / dy, (b.y + b.h - y) / dy);
    const near = Math.max(ax, ay, 0), far = Math.min(bx, by);
    if (near < far && near < best) best = near;
  }
  return best;
}
const depth = (up: boolean, u: number, v: number) => (up ? v - (1 - u) : v - u);

/** Where along the ray it meets a disc, or a very large number. */
function meets(x: number, y: number, dx: number, dy: number, cx: number, cy: number, r: number): number {
  const along = (cx - x) * dx + (cy - y) * dy;
  if (along <= 0.02) return 1e9;
  const ox = x + dx * along - cx, oy = y + dy * along - cy;
  return ox * ox + oy * oy < r * r ? along : 1e9;
}

/** Light that went through tinted glass takes its colour. */
export function through(light: number, glass: number): number {
  const m = (s: number) => { const a = (light >> s) & 255, b = (glass >> s) & 255; return Math.round((a * (90 + b * 0.65)) / 255) << s; };
  return m(16) | m(8) | m(0);
}

const DIRS: Record<string, number> = { right: 0, down: 90, left: 180, up: -90, 'down-right': 45, 'down-left': 135, 'up-left': -135, 'up-right': -45 };
const angle = (spec: Record<string, unknown>) => ((typeof spec.dir === 'string' ? DIRS[spec.dir] ?? 0 : num(spec.dir, num(spec.angle, 0))) * Math.PI) / 180;

/**
 * { kind: 'beam', x, y, dir: 'right' | ... | degrees (0 right, 90 down), color, needs }
 * data.segs: x0, y0, x1, y1, colour, five numbers for each straight piece; data.n: how many pieces. data.bent: she is in it, cold.
 */
register('beam', (t, spec, w) => {
  put(t, spec);
  const a = angle(spec), color = num(spec.color, 0xffe2b0), needs = names(spec.needs), segs = new Array<number>(MAX_SEGS * 5).fill(0);
  t.a = a;
  const ux = Math.abs(Math.cos(a)) < 1e-9 ? 0 : Math.cos(a), uy = Math.abs(Math.sin(a)) < 1e-9 ? 0 : Math.sin(a);
  Object.assign(t.data, { segs, n: 0, color, bent: false });
  return {
    after() {
      const on = allOn(w, needs), me = w.me;
      if (on !== t.on) { t.on = on; t.since = 0; }
      let n = 0, bent = false;
      if (on) {
        let x = t.x, y = t.y, dx = ux, dy = uy, light = color, last = -2;
        while (n < MAX_SEGS) {
          let far = rayLength(w, x, y, dx, dy), what = -2;
          if (me.alive && me.heat === 'cold' && last !== -1 && !bent) { const d = meets(x, y, dx, dy, me.x, me.y, 0.44); if (d < far) { far = d; what = -1; } }
          for (let k = 0; k < w.actors.length; k++) {
            const r = w.actors[k].litR;
            if (r === undefined || k === last) continue;
            const d = meets(x, y, dx, dy, w.things[k].x, w.things[k].y, r);
            if (d < far) { far = d; what = k; }
          }
          const o = n * 5;
          segs[o] = x; segs[o + 1] = y; segs[o + 2] = x + dx * far; segs[o + 3] = y + dy * far; segs[o + 4] = light;
          n++;
          if (what === -2) break;
          if (what === -1) {
            // A piece ends at her heart and the next one starts there.
            segs[o + 2] = me.x; segs[o + 3] = me.y;
            bent = true; x = me.x; y = me.y; dx = me.lookX; dy = me.lookY;
            if (me.tints.length > 0) light = through(light, me.tints[me.tints.length - 1]);
          } else {
            const q = w.actors[what], th = w.things[what];
            q.lit?.(w, light);
            if (q.bendX === undefined) break;
            segs[o + 2] = th.x; segs[o + 3] = th.y;
            x = th.x; y = th.y; dx = q.bendX; dy = q.bendY!;
          }
          last = what;
        }
      }
      t.data.n = n;
      if (bent !== t.data.bent) { t.data.bent = bent; w.emit(bent ? 'beamOn' : 'beamOff', me.x, me.y, 1, undefined, t.id); }
    },
  };
});

/** { kind: 'prism', x, y, dir } — a piece of glass that sends every ray on in one direction. */
register('prism', (t, spec) => {
  put(t, spec);
  t.a = angle(spec);
  const mem = [0];
  return {
    mem, litR: 0.4, bendX: Math.cos(t.a), bendY: Math.sin(t.a),
    lit() { mem[0] = 0.05; },
    after() { mem[0] -= STEP; const on = mem[0] > 0; if (on !== t.on) { t.on = on; t.since = 0; } },
  };
});

/**
 * { kind: 'receiver', id, x, y, hold, latch, color } — a glass eye. Light on it for 0.15 s wakes it (`on`).
 * It stays awake `hold` seconds without light (0.6 if not said), or for good with `latch`. data.fill: 0 to 1.
 */
register('receiver', (t, spec, w) => {
  put(t, spec);
  const hold = num(spec.hold, 0.6), latch = spec.latch === true;
  const mem = [0, 0, 0]; // light seen lately, fill, time in the dark
  t.data.fill = 0;
  if (typeof spec.color === 'number') t.data.color = spec.color;
  return {
    mem, litR: 0.48,
    lit() { mem[0] = 0.03; },
    reset() { if (latch && t.on) return; mem[0] = mem[1] = mem[2] = 0; t.on = false; t.data.fill = 0; },
    after() {
      mem[0] -= STEP;
      const lit = mem[0] > 0;
      mem[1] = Math.max(0, Math.min(1, mem[1] + (lit ? STEP / 0.15 : -STEP / 0.3)));
      mem[2] = lit ? 0 : mem[2] + STEP;
      t.data.fill = t.on && latch ? 1 : Math.max(mem[1], t.on && hold > 0 ? 1 - mem[2] / hold : 0);
      if (!t.on && mem[1] >= 1) { t.on = true; t.since = 0; w.emit('receiverOn', t.x, t.y, 1, undefined, t.id); }
      else if (t.on && !latch && mem[2] > hold) { t.on = false; t.since = 0; mem[1] = 0; }
    },
  };
});
