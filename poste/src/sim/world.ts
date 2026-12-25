// The rules, and nothing else: no picture, no sound, no clock of their own. Same keys, same journey, always.
import { T } from './tune.ts';

export const STEP = 1 / 120;
export interface Input { x: number; y: number; jump: boolean; dive: boolean }
export const STILL: Input = { x: 0, y: 0, jump: false, dive: false };

/** '#' ground, 's' deep snow, '%' ice (nobody dives into it), '=' plank one crosses from below, '^' brambles, '.' night. */
export type Cell = '#' | 's' | '%' | '=' | '^' | '.';
export interface Thing { kind: 'box' | 'letter' | 'flake'; x: number; y: number; id: string }
export interface Decor { kind: string; x: number; y: number; n: number }
export interface Room { id: string; name: [string, string]; map: string[]; cols: number; rows: number; start: { x: number; y: number }; things: Thing[]; decor: Decor[];
  /** A wall of snow that comes from the left: where it starts, how fast it goes, how close it stays. */ slide?: { from: number; speed: number; leash: number }; dark?: number }
export type Event = { type: 'jump' | 'kick' | 'land' | 'step' | 'lunge' | 'enter' | 'burst' | 'flick' | 'die' | 'back' | 'box' | 'letter' | 'flake' | 'bump' | 'out'; x: number; y: number; power?: number; dx?: number; dy?: number; id?: string };
export interface Me {
  x: number; /** His feet. */ y: number; vx: number; vy: number; face: 1 | -1; ground: boolean; /** What he stands on. */ on: Cell; wall: -1 | 0 | 1;
  swim: boolean; /** Seconds left of the dive in the air. */ lunge: number; ready: boolean; alive: boolean; deadFor: number; since: number; walked: number; sat: number;
}
export interface World { room: Room; me: Me; events: Event[]; time: number; at: { x: number; y: number }; taken: Set<string>; carrying: string[]; flakes: Map<string, number>; /** Where the slide is, when there is one. */ slide: number; sliding: boolean; done: boolean; step(i: Input): void; cell(cx: number, cy: number): Cell; copy(): World }

/** Reads a drawn map. Letters that are not ground are things or decor, and stand on the bottom of their tile. */
export function room(id: string, name: [string, string], art: string, more: Partial<Pick<Room, 'slide' | 'dark'>> = {}): Room {
  const lines = art.replace(/^\n|\n\s*$/g, '').split('\n'), cols = Math.max(...lines.map((l) => l.length)), things: Thing[] = [], decor: Decor[] = [];
  let start = { x: 2, y: 2 }; const count: Record<string, number> = {};
  const map = lines.map((l, y) => [...l.padEnd(cols, '.')].map((c, x) => {
    if ('#s%=^.'.includes(c)) return c;
    const n = (count[c] = (count[c] ?? 0) + 1), X = x + 0.5, Y = y + 1;
    if (c === '@') start = { x: X, y: Y }; else if (c === 'M') things.push({ kind: 'box', x: X, y: Y, id: `${id}-box${n}` }); else if (c === 'L') things.push({ kind: 'letter', x: X, y: Y - 0.5, id: `${id}-letter${n}` }); else if (c === '*') things.push({ kind: 'flake', x: X, y: Y - 0.5, id: `${id}-flake${n}` });
    else decor.push({ kind: c, x: X, y: Y, n });
    return '.';
  }).join(''));
  return { id, name, map, cols, rows: map.length, start, things, decor, ...more };
}

const solid = (c: Cell) => c === '#' || c === '%';
const to = (v: number, goal: number, by: number) => (v < goal ? Math.min(goal, v + by) : Math.max(goal, v - by));

export function createWorld(R: Room, at = R.start, taken: Iterable<string> = []): World {
  const me: Me = { x: at.x, y: at.y, vx: 0, vy: 0, face: 1, ground: true, on: '#', wall: 0, swim: false, lunge: 0, ready: true, alive: true, deadFor: 0, since: 9, walked: 0, sat: 0 };
  // what the hand asked a moment ago, and what the body still remembers
  let h = { jump: false, dive: false, askJump: 9, askDive: 9, coyote: 9, lock: 0, lockDir: 0, cutting: false, light: 0, wallFor: 9, wallSide: 0, burstFor: 9, burstUp: false, /** 0 on the way in, then below. */ sunk: false, going: 0, /** Just out: his heels may still pass through snow. */ heels: 0 };
  const flakes = new Map<string, number>();
  const cell = (cx: number, cy: number): Cell => (cx < 0 || cx >= R.cols ? (cx < 0 ? '#' : '.') : cy < 0 || cy >= R.rows ? '.' : (R.map[cy][cx] as Cell));
  /** Does this box touch something he cannot enter? `snow`: is snow hard now? */
  const hits = (x0: number, y0: number, x1: number, y1: number, snow: boolean): boolean => {
    for (let cy = Math.floor(y0); cy <= Math.floor(y1 - 1e-6); cy++) for (let cx = Math.floor(x0); cx <= Math.floor(x1 - 1e-6); cx++) { const c = cell(cx, cy); if (solid(c) || (snow && c === 's')) return true; } return false;
  };
  const inSnow = (x: number, y: number) => cell(Math.floor(x), Math.floor(y)) === 's';
  const touchesSnow = (x: number, cy: number, r: number) => { for (let j = Math.floor(cy - r); j <= Math.floor(cy + r - 1e-6); j++) for (let i = Math.floor(x - r); i <= Math.floor(x + r - 1e-6); i++) if (cell(i, j) === 's') return true; return false; };
  const say = (type: Event['type'], more: Partial<Event> = {}) => { w.events.push({ type, x: me.x, y: me.y, ...more }); };

  const w: World = { room: R, me, events: [], time: 0, at: { ...at }, taken: new Set(taken), carrying: [], flakes, slide: R.slide?.from ?? -99, sliding: false, done: false, step, cell,
    copy() { const c = createWorld(R, at, w.taken); Object.assign(c.me, me); Object.assign(c.at, w.at); c.time = w.time; c.carrying = [...w.carrying]; flakes.forEach((v, k) => c.flakes.set(k, v)); c.slide = w.slide; c.sliding = w.sliding; c.done = w.done; (c as unknown as { hand(v: typeof h): void }).hand({ ...h }); return c; } };
  Object.defineProperty(w, 'hand', { value: (v: typeof h) => { h = v; }, enumerable: false });

  function die(): void { if (!me.alive) return; me.alive = false; me.deadFor = 0; me.swim = false; w.carrying.length = 0; say('die', { dx: me.vx, dy: me.vy }); }
  function back(): void { Object.assign(me, { x: w.at.x, y: w.at.y, vx: 0, vy: 0, ground: true, wall: 0, swim: false, lunge: 0, ready: true, alive: true, since: 0, sat: 0 }); h = { ...h, askJump: 9, askDive: 9, lock: 0, light: 0, burstFor: 9, cutting: false, heels: 0 }; flakes.clear(); if (R.slide) { w.slide = Math.min(w.slide, w.at.x - 16); w.sliding = false; } say('back'); }

  /** Moves along one axis, stops at what is hard. True when it hit. */
  function go(dx: number, dy: number, half: number, up: number, down: number, snow: boolean): boolean {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 0.2));
    for (let i = 0; i < n; i++) {
      const x = me.x + dx / n, y = me.y + dy / n;
      if (!hits(x - half, y - up, x + half, y - down, snow)) {
        // a plank holds who comes from above, unless he dives through
        if (dy > 0 && !me.swim && me.lunge <= 0 && plank(x, me.y, y)) { me.y = Math.floor(y); return true; }
        me.x = x; me.y = y; continue;
      }
      if (dy < 0) for (const s of [0.12, -0.12, 0.24, -0.24, 0.34, -0.34]) if (!hits(x + s - half, y - up, x + s + half, y - down, snow) && !hits(x + s - half, me.y - up, x + s + half, me.y - down, snow)) { me.x += s; me.y = y; return false; } // a corner is brushed, not hit
      if (dx && dy === 0) { // a small step is climbed
        for (const s of [0.1, 0.2, 0.3]) if ((h.burstFor < 0.3 || me.lunge > 0 || me.swim) && !hits(x - half, me.y - s - up, x + half, me.y - s - down, snow)) { me.x = x; me.y -= s; return false; }
        me.x = dx > 0 ? Math.floor(x + half + 1e-6) - half - 1e-5 : Math.ceil(x - half - 1e-6) + half + 1e-5; if (hits(me.x - half, y - up, me.x + half, y - down, snow)) me.x = x - dx / n;
      } else { me.y = dy > 0 ? Math.floor(y - down + 1e-6) + down : Math.ceil(y - up - 1e-6) + up + 1e-5; if (hits(x - half, me.y - up, x + half, me.y - down, snow)) me.y = y - dy / n; }
      return true;
    }
    return false;
  }
  const plank = (x: number, from: number, y: number): boolean => { const r = Math.floor(y + 1e-6); if (from > r + 1e-4 || y < r) return false; for (let c = Math.floor(x - T.half); c <= Math.floor(x + T.half - 1e-6); c++) if (cell(c, r) === '=') return true; return false; };
  const under = (x: number, y: number): Cell | null => { let best: Cell | null = null; for (let c = Math.floor(x - T.half + 0.02); c <= Math.floor(x + T.half - 0.02); c++) { const k = cell(c, Math.floor(y + 0.03)); if (solid(k) || k === 's' || (k === '=' && Math.abs(y - Math.round(y)) < 0.02)) { best = k; if (c === Math.floor(x)) return k; } } return best; };

  function dir(i: Input, fx: number, fy: number): [number, number] { const l = Math.hypot(i.x, i.y); return l > 0.3 ? [i.x / l, i.y / l] : [fx, fy]; }
  function enter(dx: number, dy: number): void { const c = me.y - 0.62; me.swim = true; h.sunk = false; h.going = 0; me.lunge = 0; me.ground = false; me.y = c + T.curl; const s = Math.max(T.enter, Math.hypot(me.vx, me.vy) * 0.85); me.vx = dx * s; me.vy = dy * s; h.askDive = 9; say('enter', { dx, dy, power: s }); }

  function burst(held: boolean): void {
    const s = Math.hypot(me.vx, me.vy) || 1, dx = me.vx / s, dy = me.vy / s, quick = held || s > T.slow * 1.3;
    // back to his full height, wherever there is room for it
    const c = me.y - T.curl; let y = NaN; find: for (const hard of [true, false]) for (const o of [0, -0.15, 0.15, -0.3, 0.3, -0.45, 0.45, -0.62, 0.62, -0.75, 0.75]) if (!hits(me.x - T.half, c + 0.62 + o - T.tall, me.x + T.half, c + 0.62 + o, hard)) { y = c + 0.62 + o; if (!hard) h.heels = 0.14; break find; }
    if (Number.isNaN(y)) return; me.y = y; me.swim = false; me.ready = true;
    if (quick) { const up = Math.max(0, -dy); me.vx = dx * T.burstSide; me.vy = dy < 0 ? -T.burst * up ** 0.75 : dy * T.burstSide; if (Math.abs(dy) < 0.35) me.vy = Math.min(me.vy, -7.5); h.light = T.burstLight * up; h.burstUp = dy < -0.4; }
    else { me.vy = Math.min(me.vy, -9); h.burstUp = false; }
    h.burstFor = 0; h.cutting = true; if (h.askJump < T.flickWindow) flick(); say('burst', { dx, dy, power: quick ? 1 : 0.4 });
  }
  /** Jump at the very moment he comes out: a little more of everything. */
  function flick(): void { if (h.burstFor > T.flickWindow) return; me.vx *= T.flick; me.vy = me.vy < 0 ? me.vy * T.flick : -12; h.askJump = 9; h.burstFor = 9; say('flick'); }

  function step(i: Input): void {
    w.time += STEP; me.since += STEP; flakes.forEach((v, k) => { if (v <= STEP) { flakes.delete(k); } else flakes.set(k, v - STEP); });
    if (!me.alive) { me.deadFor += STEP; if (me.deadFor >= T.dead) back(); h.jump = i.jump; h.dive = i.dive; return; }
    h.askJump = i.jump && !h.jump ? 0 : h.askJump + STEP; h.askDive = i.dive && !h.dive ? 0 : h.askDive + STEP; h.jump = i.jump; h.dive = i.dive;
    h.coyote = me.ground ? 0 : h.coyote + STEP; h.lock = Math.max(0, h.lock - STEP); h.light = Math.max(0, h.light - STEP); h.burstFor += STEP; h.wallFor += STEP;
    if (me.swim) swim(i); else walk(i);
    touch(); slide();
  }

  function swim(i: Input): void {
    if (!h.sunk) i = { ...i, x: 0, y: 0, dive: true }; // no steering until his ears are under
    const s = Math.hypot(me.vx, me.vy) || 1; let dx = me.vx / s, dy = me.vy / s; const [ax, ay] = dir(i, dx, dy), rate = (i.dive ? T.turn : T.turnSlow) * STEP;
    let a = Math.atan2(dy, dx), d = Math.atan2(ay, ax) - a; d = Math.atan2(Math.sin(d), Math.cos(d)); a += Math.max(-rate, Math.min(rate, d));
    // straight about-turn: no wide bend, he folds on himself
    if (Math.abs(d) > 2.6) a = Math.atan2(ay, ax);
    dx = Math.cos(a); dy = Math.sin(a); const goal = i.dive ? T.swim : T.slow, v = to(s, goal, (s < goal ? 60 : 34) * STEP); me.vx = dx * v; me.vy = dy * v; if (!i.dive && Math.hypot(i.x, i.y) < 0.3) me.vy = Math.max(-T.rise, me.vy - 60 * STEP);
    if (Math.abs(me.vx) > 1) me.face = me.vx > 0 ? 1 : -1;
    const bx = go(me.vx * STEP, 0, T.curl, T.curl * 2, 0, false), by = go(0, me.vy * STEP, T.curl, T.curl * 2, 0, false);
    if (bx) { if (Math.abs(me.vx) > 6) say('bump', { power: Math.abs(me.vx) }); me.vx = 0; if (Math.abs(me.vy) < 3) me.vy = (i.y || dy || -1) > 0 ? 5 : -5; } if (by) { me.vy = 0; if (Math.abs(me.vx) < 3) me.vx = (i.x || me.face) > 0 ? 5 : -5; }
    const c = me.y - T.curl; if (inSnow(me.x, c)) { h.sunk = true; return; }
    if (h.sunk) { if (!touchesSnow(me.x, c, 0.12)) burst(i.dive); return; }
    // on the way in: a breath is allowed to reach the snow, then the dive was nothing
    h.going += STEP; if (h.going > 0.09 && !touchesSnow(me.x, c, 0.6)) { for (const o of [0, -0.15, 0.15, -0.3, 0.3, -0.45, 0.45, -0.62, 0.62]) if (!hits(me.x - T.half, c + 0.62 + o - T.tall, me.x + T.half, c + 0.62 + o, true)) { me.swim = false; me.y = c + 0.62 + o; break; } } else if (h.going > 0.2) { h.sunk = true; }
  }

  function walk(i: Input): void {
    // caught in the snow without having asked: he is under it, and it lets him up
    h.heels = Math.max(0, h.heels - STEP); if (h.heels <= 0 && !(i.dive && !me.ground) && hits(me.x - T.half + 0.02, me.y - T.tall + 0.02, me.x + T.half - 0.02, me.y - 0.02, true)) { me.swim = true; h.sunk = true; me.lunge = 0; me.ground = false; me.y = me.y - 0.62 + T.curl; return; }
    // the dive in the air, or straight into the snow under his feet
    if (h.askDive < T.memory && me.ground && me.on === 's') { const [dx, dy] = dir(i, me.face * 0.75, 0.66); if (dy >= -0.2) { enter(dy > 0.9 ? dx : dx || me.face * 0.7, Math.max(0.5, dy)); return; } }
    if (h.askDive < T.memory && me.ready && !me.ground && h.burstFor > 0.06) { let [dx, dy] = dir(i, me.face, 0.0); if (dy < 0) { dy = 0; dx = Math.sign(dx) || me.face; } const l = Math.hypot(dx, dy) || 1; me.vx = (dx / l) * T.lunge; me.vy = (dy / l) * T.lunge; me.lunge = T.lungeTime; me.ready = false; h.askDive = 9; h.lock = 0; if (dx) me.face = dx > 0 ? 1 : -1; say('lunge', { dx: dx / l, dy: dy / l }); }
    if (me.lunge > 0) { me.lunge -= STEP; if (me.lunge <= 0) { me.vx *= T.lungeAfter; me.vy *= T.lungeAfter; } }
    else {
      const want = h.lock > 0 ? h.lockDir : Math.abs(i.x) > 0.3 ? Math.sign(i.x) : 0, fast = Math.abs(me.vx) > T.run && Math.sign(me.vx) === want;
      const rate = me.ground ? (want && !fast ? T.accel : fast ? 26 : T.brake) : fast ? 9 : want ? T.airAccel : T.airBrake; if (h.lock <= 0) me.vx = to(me.vx, want * T.run, rate * STEP * (me.ground && me.on === '%' ? 0.22 : 1)); if (want) me.face = want as 1 | -1;
      let g: number = T.gravity; if (h.light > 0) g *= 0.35; else if (Math.abs(me.vy) < T.hang && (i.jump || h.burstUp)) g *= T.light;
      const sliding = me.wall && me.vy > 0 && Math.sign(i.x) === me.wall; me.vy = Math.min(sliding ? Math.max(T.slide, me.vy - 80 * STEP) : T.fall, me.vy + g * STEP);
      if (!i.jump && h.cutting === false && me.vy < -4) { me.vy *= T.cut; h.cutting = true; }
    }
    if (h.askJump < T.memory) {
      if (h.burstFor < T.flickWindow) flick();
      else if (h.coyote < T.coyote) { me.vy = -T.jump; me.ground = false; me.lunge = 0; h.coyote = 9; h.askJump = 9; h.cutting = false; h.burstUp = false; say('jump'); }
      else if (me.wall || h.wallFor < T.grab) { const s = me.wall || h.wallSide; me.vx = -s * T.kickX; me.vy = -T.kickY; me.face = -s as 1 | -1; me.lunge = 0; h.lock = T.kickHold; h.lockDir = -s; h.askJump = 9; h.wallFor = 9; h.cutting = false; h.burstUp = false; say('kick', { dx: -s }); }
    }
    // while the button is held, snow is water
    const soft = i.dive && (me.lunge > 0 || !me.ground || h.askDive < T.memory);
    const vx = me.vx, vy = me.vy, hard = !soft && h.heels <= 0, bx = go(me.vx * STEP, 0, T.half, T.tall, 0, hard); if (bx) me.vx = 0;
    if (soft && h.heels <= 0 && touchesSnow(me.x, me.y - 0.62, 0.34)) { const l = Math.hypot(vx, vy) || 1; const [ax, ay] = l > 4 ? [vx / l, vy / l] : dir(i, 0, 1); enter(ax, ay); return; }
    const was = me.ground, by = go(0, me.vy * STEP, T.half, T.tall, 0, hard); if (by) { if (vy > 0) { if (!was) { say('land', { power: vy }); h.burstUp = false; } me.ground = true; me.lunge = 0; } me.vy = 0; } else me.ground = false;
    if (soft && h.heels <= 0 && touchesSnow(me.x, me.y - 0.62, 0.62)) { const l = Math.hypot(vx, vy) || 1; const [ax, ay] = l > 4 ? [vx / l, vy / l] : dir(i, 0, 1); enter(ax, ay); return; }
    const u = under(me.x, me.y); if (me.ground && u) { me.on = u; me.ready = true; } else if (me.ground && !u) me.ground = false;
    me.wall = 0; if (!me.ground) for (const s of [-1, 1] as const) { const x = me.x + s * (T.half + 0.06); if (hits(Math.min(x, me.x), me.y - 0.95, Math.max(x, me.x), me.y - 0.25, true) && me.x > 0.6) { me.wall = s; h.wallFor = 0; h.wallSide = s; } }
    if (me.ground && Math.abs(me.vx) > 1) { const p = me.walked; me.walked += Math.abs(me.vx) * STEP; if (Math.floor(p / 1.45) !== Math.floor(me.walked / 1.45)) say('step', { power: Math.abs(me.vx) }); }
    me.sat = me.ground && Math.abs(me.vx) < 0.5 ? me.sat + STEP : 0;
  }

  function touch(): void {
    const top = me.swim ? me.y - T.curl * 2 : me.y - T.tall, half = me.swim ? T.curl : T.half, m = T.spikes;
    for (let cy = Math.floor(top + 0.1); cy <= Math.floor(me.y - 0.02); cy++) for (let cx = Math.floor(me.x - half + m); cx <= Math.floor(me.x + half - m); cx++) if (cell(cx, cy) === '^') { // brambles are a little smaller than their tile, on the open side
      const open = (a: number, b: number) => !solid(cell(cx + a, cy + b)); if (open(0, -1) && !open(0, 1) && me.y < cy + 0.35) continue; if (open(0, 1) && !open(0, -1) && top > cy + 0.65) continue; return die(); }
    if (me.y > R.rows + 1.6) return die();
    if (me.x > R.cols - 0.2 && !w.done) { w.done = true; w.carrying.forEach((id) => w.taken.add(id)); say('out'); return; }
    for (const t of R.things) {
      const d = Math.hypot(t.x - me.x, (t.kind === 'box' ? t.y - 0.6 : t.y) - (me.y - 0.62));
      if (t.kind === 'box') { if (d < 1.1 && (w.at.x !== t.x || w.at.y !== t.y)) { w.at = { x: t.x, y: t.y }; say('box', { id: t.id, x: t.x, y: t.y }); } }
      else if (t.kind === 'letter') { if (d < 0.95 && !w.taken.has(t.id) && !w.carrying.includes(t.id)) { w.carrying.push(t.id); say('letter', { id: t.id, x: t.x, y: t.y }); } }
      else if (d < 0.95 && !flakes.has(t.id) && (!me.ready || me.swim)) { flakes.set(t.id, 2.4); me.ready = true; say('flake', { id: t.id, x: t.x, y: t.y }); }
    }
    // a letter is his once he has set foot on the ground
    if (me.ground && me.sat > 0.12 && w.carrying.length) { w.carrying.forEach((id) => w.taken.add(id)); w.carrying.length = 0; }
  }
  function slide(): void {
    if (!R.slide) return; if (!w.sliding) { if (Math.abs(me.x - w.at.x) > 1.2 || me.swim) w.sliding = true; else return; }
    w.slide = Math.max(w.slide + R.slide.speed * STEP, me.x - R.slide.leash); if (w.slide > me.x - 0.2) die();
  }
  return w;
}
