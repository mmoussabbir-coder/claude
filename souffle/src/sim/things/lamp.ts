// A lamp on its chain. Hot, she holds it, swings with left and right, and leaves with the speed she made.
import { Mode } from '../world.ts';
import { near, num, put, register } from '../kinds.ts';
import { STEP } from '../../core/types.ts';

const G = 34, PUMP = 13, REST = 0.16, MAX = 1.4, BELOW = 0.5;

/**
 * { kind: 'lamp', x, y, len } — x, y: where the chain is fixed; len: chain, in tiles; a: angle at the start (radians).
 * The thing's x, y is the lamp itself, its angle in `a`, the fixed point in data.topX, data.topY.
 */
register('lamp', (t, spec, w, index) => {
  put(t, spec);
  const topX = t.x, topY = t.y, len = Math.max(1, num(spec.len, 3)), a0 = num(spec.a, 0);
  t.data.topX = topX; t.data.topY = topY; t.data.len = len;
  const mem = [0]; // turning speed
  const place = () => { t.x = topX + Math.sin(t.a) * len; t.y = topY + Math.cos(t.a) * len; };
  t.a = a0; t.on = true; place();
  return {
    mem, wanted: 0.8, wants: () => w.p.hangCool <= 0,
    reset() { t.a = a0; mem[0] = 0; place(); },
    step() {
      const me = w.me, p = w.p, held = p.mode === Mode.Hang && me.hangsOn === index;
      const L = held ? len + BELOW : len, ix = Math.abs(w.input.x) < 0.3 ? 0 : w.input.x;
      let av = mem[0];
      // Pushing helps in the direction of the swing, and starts one from rest.
      const push = held ? (ix * av >= -0.2 ? ix * PUMP : ix * PUMP * 0.5) : 0;
      av += ((-G * Math.sin(t.a) + push * Math.cos(t.a)) / L - av * (held ? REST : 0.5)) * STEP;
      t.a += av * STEP;
      if (t.a > MAX) { t.a = MAX; av = Math.min(0, av); } else if (t.a < -MAX) { t.a = -MAX; av = Math.max(0, av); }
      if (held) {
        const x = topX + Math.sin(t.a) * L, y = topY + Math.cos(t.a) * L;
        let dx = x - me.x, dy = y - me.y;
        const d = Math.hypot(dx, dy), most = 0.2 + Math.abs(av) * L * STEP;
        if (d > most) { dx *= most / d; dy *= most / d; }
        me.vx = me.vy = 0;
        const hitX = Math.abs(dx) > 1e-6 && w.moveX(dx, 0, 0), hitY = Math.abs(dy) > 1e-6 && w.moveY(dy);
        if ((hitX || hitY) && d < 0.6) { // against a wall: the lamp stops with her
          t.a -= av * STEP; av *= -0.2;
        }
        me.vx = Math.cos(t.a) * av * L; me.vy = -Math.sin(t.a) * av * L;
      }
      mem[0] = av;
      place();
    },
    after() {
      const me = w.me, p = w.p;
      if (!me.alive || me.heat !== 'hot' || p.hangCool > 0 || p.mode !== Mode.Free || me.grounded || !near(w, t.x, t.y, 0.42)) return;
      const L = len + BELOW;
      mem[0] = (me.vx * Math.cos(t.a) - me.vy * Math.sin(t.a)) / L;
      p.mode = Mode.Hang; me.hangsOn = index; me.flung = false; p.slingT = 0; p.rising = false; p.buffer = 0;
      t.since = 0;
      w.emit('cling', t.x, t.y, Math.hypot(me.vx, me.vy) / 23, undefined, t.id);
    },
  };
});
