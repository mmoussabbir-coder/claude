// How Goutte's body follows what the rules say. Soft balls on springs: the rules move a box, the springs give it flesh.
// Hot, they lag, run and drip. Cold, they lock into a drop that leans and rings. Inside, the breath and the eyes come last of all.
import type { GameEvent, Side } from '../core/types.ts';
import type { GoutteLook } from '../render/index.ts';
import { BALLS } from '../render/shaders/goutte.ts';
import type { World } from '../sim/index.ts';

const N = 8;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

export interface Body {
  look: GoutteLook;
  /** Middle of the drawn body: the lamp she carries is there. */
  x: number; y: number;
  warmth: number;
  hidden: boolean;
  event(e: GameEvent): void;
  step(w: World, alpha: number, dt: number): void;
  snap(): void;
}

export function createBody(): Body {
  const look: GoutteLook = {
    balls: new Float32Array(BALLS * 4), count: N, melt: 0.2, heat: 1, tint: [0.72, 0.93, 0.95], air: new Float32Array(16), crack: 0, pulse: 0, lamp: new Float32Array(2), neck: new Float32Array(4), thread: new Float32Array(2),
  };
  const px = new Float32Array(N), py = new Float32Array(N), vx = new Float32Array(N), vy = new Float32Array(N), r = new Float32Array(N);
  const tx = new Float32Array(N), ty = new Float32Array(N), tr = new Float32Array(N);
  // the breath, then each eye: place and speed
  const ax = new Float32Array(3), ay = new Float32Array(3), avx = new Float32Array(3), avy = new Float32Array(3);
  let fresh = true, time = 0, blink = 2, shut = 0, squash = 0, squashV = 0, roll = 0, lookX = 1, lookY = 0, shiver = 0, pulse = 0, down: Side = 'down';

  const set = (i: number, x: number, y: number, R: number) => { tx[i] = x; ty[i] = y; tr[i] = R; };

  const body: Body = {
    look, x: 0, y: 0, warmth: 1, hidden: false,
    snap() { fresh = true; },
    event(e) {
      if (e.type === 'land') { squashV -= 5 + e.power * 7; pulse = Math.max(pulse, e.power * 0.5); }
      else if (e.type === 'splat') { squashV -= 9 + e.power * 14; pulse = Math.max(pulse, 0.6); }
      else if (e.type === 'jump') squashV += 7;
      else if (e.type === 'sling') { squashV += 5; pulse = 1; }
      else if (e.type === 'cling') squashV -= 6;
      else if (e.type === 'turnCold') { shiver = 1; pulse = 0.7; }
      else if (e.type === 'turnHot') { squashV += 5; pulse = 0.9; }
      else if (e.type === 'gather' || e.type === 'breath') pulse = 1.3;
      else if (e.type === 'reborn') { fresh = true; pulse = 1.2; squash = -0.5; }
      else if (e.type === 'paneBreak') shiver = 0.7;
    },
    step(w, alpha, dt) {
      const me = w.me, hot = me.warmth;
      dt = Math.min(dt, 0.05); time += dt;
      const x = lerp(me.px, me.x, alpha), y = lerp(me.py, me.y, alpha) + me.settle, hh = me.hh, hw = me.hw;
      body.hidden = !me.alive;
      const speed = Math.hypot(me.vx, me.vy);
      down = me.cling ?? 'down';

      // --- where each ball would like to be
      squashV += (-squash * 260 - squashV * (hot > 0.5 ? 13 : 24)) * dt; squash = clamp(squash + squashV * dt, -0.62, 0.5);
      const foot = y + hh, breathe = Math.sin(time * 1.9) * 0.012;
      if (me.anchor && me.pull > 0.02) {
        // pulled like glass on a pipe: a foot stuck to the wall, a neck that thins, the rest of her at the end
        const dx = x - me.anchor.x, dy = y - me.anchor.y, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
        set(0, x, y, 0.40 - me.pull * 0.07); set(1, x - ux * 0.16, y - uy * 0.16, 0.33 - me.pull * 0.08);
        // the foot spreads on the wall, the shoulders draw the neck out of her
        const qx = -uy, qy = ux;
        set(2, x - ux * 0.36, y - uy * 0.36, 0.22 - me.pull * 0.06); set(3, x - ux * 0.52, y - uy * 0.52, 0.13);
        set(4, me.anchor.x + ux * 0.04, me.anchor.y + uy * 0.04, 0.25); set(5, me.anchor.x + ux * 0.18, me.anchor.y + uy * 0.18, 0.15);
        set(6, me.anchor.x + qx * 0.24, me.anchor.y + qy * 0.24, 0.12); set(7, me.anchor.x - qx * 0.24, me.anchor.y - qy * 0.24, 0.12);
      } else if (hot > 0.5 && me.cling) {
        // spread on the surface, the weight hanging lower than the hold
        const sx = me.cling === 'left' ? -1 : me.cling === 'right' ? 1 : 0, sy = me.cling === 'up' ? -1 : me.cling === 'down' ? 1 : 0;
        const wx = x + sx * hw, wy = y + sy * hh, ox = -sx, oy = -sy, qx = -sy, qy = sx, drip = sx ? 0.10 : 0;
        const flat = 1 + squash * 0.6;
        set(0, wx + ox * 0.30 * flat, wy + oy * 0.34 * flat + drip, 0.34); set(1, wx + ox * 0.20, wy + oy * 0.2 + drip * 2.4, 0.27);
        set(2, wx + ox * 0.10 + qx * 0.34, wy + oy * 0.10 + qy * 0.34, 0.17); set(3, wx + ox * 0.10 - qx * 0.34, wy + oy * 0.10 - qy * 0.34, 0.17);
        set(4, wx + ox * 0.05 + qx * 0.5, wy + oy * 0.05 + qy * 0.5, 0.09); set(5, wx + ox * 0.05 - qx * 0.52, wy + oy * 0.05 - qy * 0.52, 0.09);
        set(6, wx + ox * 0.40, wy + oy * 0.44 + 0.12 + (sy < 0 ? 0.1 : 0), 0.19); set(7, wx + ox * 0.42, wy + oy * 0.5 + 0.3, 0.07);
      } else if (hot > 0.5) {
        const air = !me.grounded, k = clamp(speed / 22, 0, 1), ux = speed > 0.5 ? me.vx / speed : 0, uy = speed > 0.5 ? me.vy / speed : 1;
        if (air) {
          // a long drop, head first, tail behind
          const len = 0.10 + 0.52 * k + squash * 0.3, big = 0.40 - 0.05 * k + me.puff * 0.13;
          set(0, x + ux * len * 0.35, y + uy * len * 0.35, big); set(1, x - ux * len * 0.15, y - uy * len * 0.15, big * 0.86);
          for (let i = 2; i < N; i++) { const q = (i - 1) / (N - 2); set(i, x - ux * len * (0.15 + 1.35 * q), y - uy * len * (0.15 + 1.35 * q), big * lerp(0.7, 0.13, q)); }
        } else {
          // standing: a gather that would like to be a puddle, a soft point on top that trails behind
          const s = squash, wide = 1 - s * 0.75, tall = me.squashed ? 0.62 : 1 + s, run = clamp(me.vx / 7.4, -1, 1), wave = Math.sin(time * 9) * 0.045 * Math.abs(run);
          set(0, x, foot - 0.36 * tall, 0.355); set(1, x - 0.23 * wide, foot - 0.2 * tall, 0.235); set(2, x + 0.23 * wide, foot - 0.2 * tall, 0.235);
          set(3, x - 0.42 * wide - run * 0.03, foot - 0.09, 0.105); set(4, x + 0.42 * wide - run * 0.03, foot - 0.09, 0.105);
          set(5, x - run * 0.07, foot - (0.66 + breathe) * tall + wave, 0.245); set(6, x - run * 0.17, foot - (0.88 + breathe) * tall + wave, 0.135); set(7, x - run * 0.27, foot - (1.04 + breathe) * tall + wave, 0.058);
        }
      } else {
        // cold: one clear drop, its point leaning away from where it goes, rolling a little with the ground
        const lean = clamp(-me.vx * 0.055, -0.95, 0.95) + me.slope * 0.55;
        roll += (lean - roll) * Math.min(1, dt * 14);
        const s = squash * 0.25, ux = Math.sin(roll), uy = -Math.cos(roll), cy = foot - 0.40 * (1 + s), low = me.grounded || me.inWater ? 0 : 0.04;
        set(0, x, cy + low, 0.405); set(1, x + ux * 0.15, cy + uy * 0.15, 0.33);
        for (let i = 2; i < N; i++) { const q = (i - 1) / (N - 2); set(i, x + ux * (0.15 + 0.40 * q), cy + uy * (0.15 + 0.40 * q), lerp(0.33, 0.035, Math.pow(q, 0.8))); }
      }

      // --- springs
      const bvx = me.vx, bvy = me.vy;
      for (let i = 0; i < N; i++) {
        if (fresh) { px[i] = tx[i]; py[i] = ty[i]; r[i] = tr[i]; vx[i] = bvx; vy[i] = bvy; continue; }
        const far = i / (N - 1), k = hot > 0.5 ? lerp(1500, 300, far) : 5200, c = hot > 0.5 ? lerp(46, 17, far) : 130;
        // two half steps keep the stiff ones quiet
        for (let h = 0; h < 2; h++) {
          const d = dt / 2;
          vx[i] += ((tx[i] - px[i]) * k - (vx[i] - bvx) * c) * d; vy[i] += ((ty[i] - py[i]) * k - (vy[i] - bvy) * c) * d;
          px[i] += vx[i] * d; py[i] += vy[i] * d;
        }
        // never far from where the rules put her: what one sees is what is touched
        const ex = px[i] - tx[i], ey = py[i] - ty[i], e = Math.hypot(ex, ey), max = 0.06 + 0.26 * far * hot;
        if (e > max) { px[i] = tx[i] + (ex / e) * max; py[i] = ty[i] + (ey / e) * max; }
        r[i] += (tr[i] - r[i]) * Math.min(1, dt * 22);
      }
      shiver = Math.max(0, shiver - dt * 5);
      const sh = shiver * Math.sin(time * 95) * 0.012;
      for (let i = 0; i < N; i++) { const o = i * 4; look.balls[o] = px[i] + sh; look.balls[o + 1] = py[i]; look.balls[o + 2] = 0; look.balls[o + 3] = r[i] * (1 + 0.02 * pulse); }

      if (me.anchor && me.pull > 0.02) { look.neck[0] = me.anchor.x; look.neck[1] = me.anchor.y; look.neck[2] = px[0]; look.neck[3] = py[0]; look.thread[0] = 0.15; look.thread[1] = 0.125 - 0.075 * me.pull; } else look.thread[0] = 0;

      // --- inside: she looks where she goes, or where she pulls
      const wantX = me.anchor ? me.lookX : speed > 1 ? clamp(me.vx / 7, -1, 1) : me.facing * 0.55 + Math.sin(time * 0.37) * 0.22, wantY = me.anchor ? me.lookY : clamp(me.vy / 14, -0.8, 0.8) + (speed < 1 ? Math.sin(time * 0.53 + 2) * 0.16 : 0);
      lookX += (wantX - lookX) * Math.min(1, dt * 11); lookY += (wantY - lookY) * Math.min(1, dt * 11);
      blink -= dt; if (blink < 0) { shut = 1; blink = 1.8 + ((time * 7.13) % 1) * 3.6; }
      shut = Math.max(0, shut - dt * 7.5);
      const hx = px[0], hy = py[0], up = hot > 0.5 && me.grounded && !me.anchor ? -0.17 * (me.squashed ? 0.2 : 1 + squash) : -0.05, fear = Math.max(me.danger, 0);
      const gap = 0.108 - Math.abs(lookX) * 0.012;
      const goal = [hx - lookX * 0.09, hy + 0.10 - lookY * 0.05, hx + lookX * 0.13 - gap, hy + up + lookY * 0.12, hx + lookX * 0.13 + gap, hy + up + lookY * 0.12];
      for (let i = 0; i < 3; i++) {
        const gx = goal[i * 2], gy = goal[i * 2 + 1];
        if (fresh) { ax[i] = gx; ay[i] = gy; avx[i] = bvx; avy[i] = bvy; continue; }
        const k = i ? 900 : 190, c = i ? 42 : 15;
        for (let h = 0; h < 2; h++) { const d = dt / 2; avx[i] += ((gx - ax[i]) * k - (avx[i] - bvx) * c) * d; avy[i] += ((gy - ay[i]) * k - (avy[i] - bvy) * c) * d; ax[i] += avx[i] * d; ay[i] += avy[i] * d; }
        const ex = ax[i] - gx, ey = ay[i] - gy, e = Math.hypot(ex, ey), max = i ? 0.07 : 0.12; if (e > max) { ax[i] = gx + (ex / e) * max; ay[i] = gy + (ey / e) * max; }
      }
      pulse = Math.max(0, pulse - dt * 2.2);
      const lid = 1 - Math.sin(Math.min(1, shut) * Math.PI) * 0.92, eye = 0.074 * lid * (1 + fear * 0.32);
      look.air[0] = ax[0]; look.air[1] = ay[0]; look.air[2] = 0.165 * (1 + 0.06 * Math.sin(time * 1.9) + pulse * 0.14); look.air[3] = 1;
      look.air[4] = ax[1]; look.air[5] = ay[1]; look.air[6] = eye * (1 - lookX * 0.1); look.air[7] = 1;
      look.air[8] = ax[2]; look.air[9] = ay[2]; look.air[10] = eye * (1 + lookX * 0.1); look.air[11] = 1;
      fresh = false;

      look.heat = hot; look.melt = lerp(0.12, me.anchor ? 0.13 : 0.2, hot); look.pulse = pulse; look.crack = hot < 0.5 ? clamp(fear, 0, 1) : 0;
      const t = me.tints.length ? me.tints[me.tints.length - 1] : 0xb8edf2;
      look.tint[0] = ((t >> 16) & 255) / 255; look.tint[1] = ((t >> 8) & 255) / 255; look.tint[2] = (t & 255) / 255;
      body.x = look.lamp[0] = px[0]; body.y = look.lamp[1] = py[0]; body.warmth = hot;
    },
  };
  return body;
}
