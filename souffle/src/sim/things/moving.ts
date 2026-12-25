// What moves by itself: air, belts, carts, doors.
import { Cell, STEP } from '../../core/types.ts';
import { Mode, type Box, type World } from '../world.ts';
import { allOn, names, num, register } from '../kinds.ts';

/** On and off by itself: `period` seconds in all, blowing for the share `duty` of it. */
function beat(w: World, period: number, duty: number, phase: number): boolean {
  if (period <= 0) return true;
  const t = (w.time / period + phase) % 1;
  return t < duty;
}

/**
 * { kind: 'draught', x, y, w, h, dir: 'up' | 'down' | 'left' | 'right', speed, period, duty, phase, needs }
 * x, y: top left corner. Hot, she swells and is carried at `speed`. Cold, she is too heavy to notice.
 */
register('draught', (t, spec, w) => {
  const W = num(spec.w, 1), H = num(spec.h, 1), speed = num(spec.speed, 7), needs = names(spec.needs);
  const period = num(spec.period, 0), duty = num(spec.duty, 0.5), phase = num(spec.phase, 0);
  const dx = spec.dir === 'left' ? -1 : spec.dir === 'right' ? 1 : 0, dy = dx !== 0 ? 0 : spec.dir === 'down' ? 1 : -1;
  Object.assign(t.data, { w: W, h: H, dx, dy, speed, power: 0 });
  return {
    step() {
      const on = beat(w, period, duty, phase) && allOn(w, needs);
      if (on !== t.on) { t.on = on; t.since = 0; }
      const power = Math.max(0, Math.min(1, (t.data.power as number) + (on ? 5 : -5) * STEP));
      t.data.power = power;
      const me = w.me, p = w.p;
      if (power > 0.15 && me.x > t.x && me.x < t.x + W && me.y + me.hh > t.y && me.y - me.hh < t.y + H) {
        p.wind = 1;
        // Near the top of a rising column it lets go little by little: she bobs there instead of bouncing.
        const fade = dy < 0 ? Math.min(1, Math.max(0, (me.y - t.y) / 0.8)) : 1;
        p.windX += dx * speed * power; p.windY += dy * speed * power * fade;
      }
    },
  };
});

/** { kind: 'conveyor', x, y, w, speed, needs } — the row of cells x..x+w, y moves its top (and its underside the other way). Hot she goes with it, cold it slips under her. */
register('conveyor', (t, spec, w) => {
  const W = num(spec.w, 1), speed = num(spec.speed, 3), needs = names(spec.needs);
  Object.assign(t.data, { w: W, speed });
  return {
    step() {
      const on = allOn(w, needs);
      if (on !== t.on) { t.on = on; t.since = 0; }
      if (!on) return;
      const me = w.me, p = w.p;
      if (me.x + me.hw < t.x || me.x - me.hw > t.x + W) return;
      if (me.grounded && p.groundBox < 0 && me.slope === 0 && Math.abs(me.y + me.hh - t.y) < 0.1) p.belt = speed;
      else if (p.mode === Mode.Cling && me.cling === 'up' && Math.abs(me.y - me.hh - t.y - 1) < 0.1) { me.vx = 0; w.moveX(-speed * STEP, 0, 0); }
    },
  };
});

const MATTER: Record<string, Cell> = { brick: Cell.Brick, glass: Cell.Glass, iron: Cell.Iron };

/**
 * { kind: 'cart' (or 'platform'), x, y, w, h, path: [[x, y], ...], speed, wait, loop, needs, ride, matter: 'iron' | 'brick' | 'glass' }
 * x, y: top left corner at the start; path: the corners it goes to next, in tiles. Without `loop` it comes back the way it went.
 * `ride`: it only goes on while she is on it, and returns when she leaves.
 */
const cart = (kind: string) => register(kind, (t, spec, w, index) => {
  const W = num(spec.w, 3), H = num(spec.h, 0.5), top = num(spec.speed, 3), wait = num(spec.wait, 0.4), loop = spec.loop === true, ride = spec.ride === true;
  const needs = names(spec.needs);
  const px = [t.x], py = [t.y];
  if (Array.isArray(spec.path)) for (const q of spec.path as unknown[]) if (Array.isArray(q)) { px.push(num(q[0], t.x)); py.push(num(q[1], t.y)); }
  if (loop) { px.push(t.x); py.push(t.y); }
  const box = w.addBox(index, t.x, t.y, W, H, MATTER[String(spec.matter ?? 'iron')] ?? Cell.Iron), k = w.boxes.length - 1;
  Object.assign(t.data, { w: W, h: H, path: px.flatMap((x, i) => [x, py[i]]) });
  const mem = [0, 0, 1, wait, 0]; // leg, how far along it, direction, waiting, speed
  const home = [t.x, t.y];
  return {
    mem,
    reset() { mem[0] = 0; mem[1] = 0; mem[2] = 1; mem[3] = wait; mem[4] = 0; box.x = t.x = t.px = home[0]; box.y = t.y = t.py = home[1]; box.vx = box.vy = 0; },
    step() {
      const legs = px.length - 1;
      box.vx = box.vy = 0;
      if (legs < 1 || !allOn(w, needs)) { t.on = false; mem[4] = 0; return; }
      t.on = true;
      const p = w.p, on = (w.me.grounded && p.groundBox === k) || p.clingBox === k;
      if (ride) mem[2] = on ? 1 : -1;
      if (mem[3] > 0 && !ride) { mem[3] -= STEP; return; }
      const leg = mem[0], ax = px[leg], ay = py[leg], bx = px[leg + 1], by = py[leg + 1], len = Math.hypot(bx - ax, by - ay) || 1;
      const left = mem[2] > 0 ? len - mem[1] : mem[1];
      if (left <= 1e-6) {
        const next = leg + mem[2];
        if (next >= 0 && next < legs) { mem[0] = next; mem[1] = mem[2] > 0 ? 0 : Math.hypot(px[next + 1] - px[next], py[next + 1] - py[next]); }
        else if (ride) { mem[4] = 0; return; }
        else if (loop) { mem[0] = 0; mem[1] = 0; }
        else mem[2] = -mem[2];
        mem[3] = wait; mem[4] = 0; t.since = 0;
        return;
      }
      // Iron has weight: it starts and stops slowly.
      const v = Math.min(top, mem[4] + 14 * STEP, Math.sqrt(2 * 14 * left) + 0.05);
      const go = Math.min(left, v * STEP), s = (mem[1] + mem[2] * go) / len;
      const nx = ax + (bx - ax) * s, ny = ay + (by - ay) * s;
      if (w.moveBox(box, nx - box.x, ny - box.y)) { mem[1] += mem[2] * go; mem[4] = v; t.x = box.x; t.y = box.y; } else mem[4] = 0;
    },
  };
});
cart('cart'); cart('platform');

/**
 * { kind: 'door', x, y, w, h, needs: 'id' | [ids], slide: 'up' | 'down' | 'left' | 'right', invert, glass }
 * Opens while everything it needs is lit. It never closes on her.
 */
register('door', (t, spec, w, index) => {
  const W = num(spec.w, 1), H = num(spec.h, 3), needs = names(spec.needs), invert = spec.invert === true, slide = String(spec.slide ?? 'up');
  const x = t.x, y = t.y;
  const box: Box = w.addBox(index, x, y, W, H, spec.glass === true ? Cell.Glass : Cell.Iron);
  Object.assign(t.data, { w: W, h: H, open: 0, slide });
  const shape = (open: number) => {
    const s = 1 - open;
    box.w = slide === 'left' || slide === 'right' ? W * s : W; box.h = slide === 'up' || slide === 'down' ? H * s : H;
    box.x = slide === 'right' ? x + W - box.w : x; box.y = slide === 'down' ? y + H - box.h : y;
    box.on = open < 0.985;
  };
  const wants = () => needs.length > 0 && allOn(w, needs) !== invert;
  return {
    reset() { t.data.open = 0; t.on = false; shape(0); },
    step() {
      const go = wants(), was = t.data.open as number;
      if (go !== t.on) { t.on = go; t.since = 0; }
      const open = Math.max(0, Math.min(1, was + (go ? 2.4 : -2.4) * STEP));
      if (open === was) return;
      const me = w.me, before = w.free(me.x, me.y, me.hw, me.hh);
      shape(open);
      if (open < was && before && !w.free(me.x, me.y, me.hw, me.hh)) { shape(was); return; }
      t.data.open = open;
    },
  };
});
