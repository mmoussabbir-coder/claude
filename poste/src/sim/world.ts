// The rules, and nothing else: no picture, no sound, no clock of their own. Same keys, same journey, always.
import { T } from './tune.ts';
import { calmBoss, copyBoss, newBoss, stepBoss, type Boss, type BossKind } from './boss/index.ts';
import { BALL, FLOE, mover, where, type Mover, type Spot } from './movers.ts';

export const STEP = 1 / 120;
export interface Input { x: number; y: number; jump: boolean; dive: boolean }
export const STILL: Input = { x: 0, y: 0, jump: false, dive: false };

/** '#' ground, 's' deep snow, '%' ice (nobody dives into it), '=' plank one crosses from below, '^' brambles, 'c' crust that only a dive breaks, '.' night.
 *  'w' water: he swims there without holding anything, and holds his breath; 'i' thin ice: it gives way a moment after he stands on it, and to any dive.
 *  On the drawn map also: 'o' powder, snow that falls soon after he touched it and comes back; 'm' rotten snow, each tile melts for good once he has been in it;
 *  '<' '>' '~' wind; '{' '}' water that runs to the left, to the right.
 *  Things: M mailbox, L letter, * snowflake, Y bent branch that throws him up, O bubble of air, A lamp to light. Movers: V crow, N snowball rolling right, n left, X icicle, F floe that drifts sideways, E floe that goes up and down.
 *  Every other letter is decor. The digits belong to the chapter (src/chalk/decor). */
export type Cell = '#' | 's' | '%' | '=' | '^' | 'c' | 'w' | 'i' | '.';
/** Tiles that come and go together: crust, powder, thin ice; rotten snow goes tile by tile. */
export interface Group { kind: 'c' | 'o' | 'm' | 'i'; cells: [number, number][]; x: number; y: number }
export interface Thing { kind: 'box' | 'letter' | 'flake' | 'spring' | 'bubble' | 'lamp'; x: number; y: number; id: string }
export interface Decor { kind: string; x: number; y: number; n: number }
export interface Room { id: string; name: [string, string]; map: string[]; cols: number; rows: number; start: { x: number; y: number }; things: Thing[]; decor: Decor[];
  /** A wall of snow that comes from the left: where it starts, how fast it goes, how close it stays. */ slide?: { from: number; speed: number; leash: number };
  /** She watches from above: who shows himself too long is taken. */ watch?: boolean; /** The night train, on its own line behind: it must not leave him behind. */ train?: { from: number; speed: number; lead: number; leash: number };
  boss?: BossKind; /** Seconds he can bear the cold away from a lamp, a mailbox or the snow. */ cold?: number; /** For the picture only: how many tiles around him one can see. */ dark?: number; /** For the picture only: the hour of the day inside the chapter, 0 to 1. */ hour?: number; /** An arrow chalked by someone toward the first snowflake. */ path?: boolean; movers: Mover[]; wet: boolean; /** Wind that comes and goes: seconds blowing, seconds quiet. */ gust?: [number, number]; air: string[]; groups: Group[]; group: Int16Array; shade: { x: number; y: number }[]; floor: number }
export type More = Partial<Pick<Room, 'slide' | 'watch' | 'train' | 'boss' | 'gust' | 'cold' | 'dark' | 'hour' | 'path'>>;
export type Event = { type: 'jump' | 'kick' | 'land' | 'step' | 'lunge' | 'enter' | 'burst' | 'flick' | 'die' | 'back' | 'box' | 'letter' | 'flake' | 'bump' | 'out' | 'crack' | 'crumble' | 'grow' | 'caught' | 'late' | 'horn' | 'hit' | 'screech' | 'strike' | 'won' | 'splash' | 'melt' | 'spring' | 'air' | 'lamp' | 'crow' | 'cold' | 'drown' /** Anything of a boss's own: `id` names it, and the noise in src/sound/more. */ | 'boss'; x: number; y: number; power?: number; dx?: number; dy?: number; id?: string };
export interface Me {
  x: number; /** His feet. */ y: number; vx: number; vy: number; face: 1 | -1; ground: boolean; /** What he stands on. */ on: Cell; wall: -1 | 0 | 1;
  swim: boolean; /** Seconds left of the dive in the air. */ lunge: number; ready: boolean; alive: boolean; deadFor: number; since: number; walked: number; sat: number; /** Air left, 1 to 0. */ breath: number; /** Cold, 0 to 1. */ cold: number; /** The floe he stands on, or -1. */ raft: number;
}
export interface World { room: Room; me: Me; events: Event[]; time: number; at: { x: number; y: number }; taken: Set<string>; carrying: string[]; flakes: Map<string, number>; /** Where the slide is, when there is one. */ slide: number; sliding: boolean; done: boolean; /** Groups that are gone, and for how long. */ gone: Map<number, number>; /** Powder about to fall. */ shaky: Map<number, number>; /** How well she sees him, 0 to 1. */ seen: number; train: number; boss: Boss | null; /** Tiles laid over the map by a boss. */ put: Map<number, Cell>; /** How hard the wind blows now, 0 to 1. */ blow(): number; step(i: Input): void; cell(cx: number, cy: number): Cell; copy(): World }

/** Reads a drawn map. Letters that are not ground are things or decor, and stand on the bottom of their tile. */
export function room(id: string, name: [string, string], art: string, more: More = {}): Room {
  const lines = art.replace(/^\n|\n\s*$/g, '').split('\n'), cols = Math.max(...lines.map((l) => l.length)), things: Thing[] = [], decor: Decor[] = [];
  let start = { x: 2, y: 2 }; const count: Record<string, number> = {}, air: string[][] = [], moving: [string, number, number, number][] = [];
  const map = lines.map((l, y) => [...l.padEnd(cols, '.')].map((c, x) => {
    if ('#s%=^.comwi'.includes(c)) return c; if ('<>~{}'.includes(c)) { (air[y] ??= [])[x] = c; return '{}'.includes(c) ? 'w' : '.'; }
    const n = (count[c] = (count[c] ?? 0) + 1), X = x + 0.5, Y = y + 1;
    if (c === '@') start = { x: X, y: Y }; else if (c === 'M') things.push({ kind: 'box', x: X, y: Y, id: `${id}-box${n}` }); else if (c === 'L') things.push({ kind: 'letter', x: X, y: Y - 0.5, id: `${id}-letter${n}` }); else if (c === '*') things.push({ kind: 'flake', x: X, y: Y - 0.5, id: `${id}-flake${n}` });
    else if (c === 'Y') things.push({ kind: 'spring', x: X, y: Y, id: `${id}-spring${n}` }); else if (c === 'O') things.push({ kind: 'bubble', x: X, y: Y - 0.5, id: `${id}-bubble${n}` }); else if (c === 'A') things.push({ kind: 'lamp', x: X, y: Y, id: `${id}-lamp${n}` });
    else if ('VNnXFE'.includes(c)) { moving.push([c, X, Y, n]); return lines[y][x - 1] === 'w' || lines[y][x + 1] === 'w' ? 'w' : '.'; } else decor.push({ kind: c, x: X, y: Y, n });
    if (c === 'O' || ((c === 'L' || c === '*') && '{}w'.includes(lines[y][x - 1] ?? '#'))) return 'w';
    return '.';
  }).join(''));
  const rows = map.length, group = new Int16Array(cols * rows).fill(-1), groups: Group[] = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const k = map[y][x]; if (!'comi'.includes(k) || group[y * cols + x] >= 0) continue; const g: Group = { kind: k as Group['kind'], cells: [], x: 0, y: 0 }, q: [number, number][] = [[x, y]]; group[y * cols + x] = groups.length; while (q.length) { const [a, b] = q.pop()!; g.cells.push([a, b]); if (k !== 'm') for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = a + u, Y = b + v; if (X >= 0 && Y >= 0 && X < cols && Y < rows && map[Y][X] === k && (k !== 'i' || Math.floor(X / 3) === Math.floor(a / 3)) && group[Y * cols + X] < 0) { group[Y * cols + X] = groups.length; q.push([X, Y]); } } } for (const [a, b] of g.cells) { g.x += (a + 0.5) / g.cells.length; g.y += (b + 0.5) / g.cells.length; } groups.push(g); }
  let floor = 0; while (floor < rows && !'#s%ciw'.includes(map[floor][cols >> 1])) floor++;
  return { id, name, map, cols, rows, start, things, decor, air: map.map((_, y) => Array.from({ length: cols }, (_, x) => air[y]?.[x] ?? '.').join('')), groups, group, floor, shade: decor.filter((d) => d.kind === 'T'), movers: moving.map(([c, x, y, n], i) => mover(c, x, y, n, `${id}-${c}${i}`, map)), wet: map.some((l) => l.includes('w')), ...more };
}

const solid = (c: Cell) => c === '#' || c === '%' || c === 'c' || c === 'i';
const to = (v: number, goal: number, by: number) => (v < goal ? Math.min(goal, v + by) : Math.max(goal, v - by));

export function createWorld(R: Room, at = R.start, taken: Iterable<string> = [], copying = false): World {
  const me: Me = { x: at.x, y: at.y, vx: 0, vy: 0, face: 1, ground: true, on: '#', wall: 0, swim: false, lunge: 0, ready: true, alive: true, deadFor: 0, since: 9, walked: 0, sat: 0, breath: 1, cold: 0, raft: -1 };
  // what the hand asked a moment ago, and what the body still remembers
  let h = { jump: false, dive: false, askJump: 9, askDive: 9, coyote: 9, lock: 0, lockDir: 0, cutting: false, light: 0, wallFor: 9, wallSide: 0, burstFor: 9, burstUp: false, /** 0 on the way in, then below. */ sunk: false, going: 0, /** Just out: his heels may still pass through snow. */ heels: 0, push: 0, /** Kicks in a row off the same wall: each one gives less. */ kicks: 0, kickSide: 0 };
  const flakes = new Map<string, number>();
  const gone = new Map<number, number>(), shaky = new Map<number, number>(), put = new Map<number, Cell>(), spots: Spot[] = [];
  const cell = (cx: number, cy: number): Cell => { if (cx < 0 || cx >= R.cols) return cx < 0 || (w.boss && !w.boss.won) ? '#' : '.'; if (cy < 0 || cy >= R.rows) return '.'; if (put.size) { const p = put.get(cy * R.cols + cx); if (p) return p; } const c = R.map[cy][cx]; if (c === 'c' || c === 'o' || c === 'm' || c === 'i') return gone.has(R.group[cy * R.cols + cx]) ? (c === 'i' && R.map[cy + 1]?.[cx] === 'w' ? 'w' : '.') : c === 'c' || c === 'i' ? c : 's'; return c as Cell; };
  const groupAt = (cx: number, cy: number): number => (cx < 0 || cy < 0 || cx >= R.cols || cy >= R.rows ? -1 : R.group[cy * R.cols + cx]);
  /** A dive goes through crust: everything that holds together gives way. */
  const crack = (x0: number, y0: number, x1: number, y1: number): void => { for (let cy = Math.floor(y0); cy <= Math.floor(y1); cy++) for (let cx = Math.floor(x0); cx <= Math.floor(x1); cx++) if (cell(cx, cy) === 'c' || cell(cx, cy) === 'i') { const g = groupAt(cx, cy); if (g < 0) continue; shaky.delete(g); gone.set(g, R.groups[g].kind === 'i' ? THIN.back : 1e9); say('crack', { x: R.groups[g].x, y: R.groups[g].y, id: String(g), dx: me.vx, dy: me.vy }); } };
  const blow = (): number => { if (!R.gust) return 1; const [on, off] = R.gust, t = (w.time + off * 0.5) % (on + off); return t < off ? Math.max(0, (t - off + 0.35) / 0.35) * 0.35 : Math.min(1, (t - off) / 0.25, (on + off - t) / 0.35); };
  /** Does this box touch something he cannot enter? `snow`: is snow hard now? */
  const hits = (x0: number, y0: number, x1: number, y1: number, snow: boolean): boolean => {
    for (let cy = Math.floor(y0); cy <= Math.floor(y1 - 1e-6); cy++) for (let cx = Math.floor(x0); cx <= Math.floor(x1 - 1e-6); cx++) { const c = cell(cx, cy); if (solid(c) || (snow && c === 's')) return true; } return false;
  };
  const deep = (c: Cell) => c === 's' || c === 'w', inSnow = (x: number, y: number) => deep(cell(Math.floor(x), Math.floor(y))), inWater = (x: number, y: number) => cell(Math.floor(x), Math.floor(y)) === 'w';
  const touchesSnow = (x: number, cy: number, r: number) => { for (let j = Math.floor(cy - r); j <= Math.floor(cy + r - 1e-6); j++) for (let i = Math.floor(x - r); i <= Math.floor(x + r - 1e-6); i++) if (deep(cell(i, j))) return true; return false; };
  const say = (type: Event['type'], more: Partial<Event> = {}) => { w.events.push({ type, x: me.x, y: me.y, ...more }); };

  const w: World = { room: R, me, events: [], time: 0, at: { ...at }, taken: new Set(taken), carrying: [], flakes, slide: R.slide?.from ?? -99, sliding: false, done: false, gone, shaky, seen: 0, train: R.train?.from ?? -99, boss: null, put, blow, step, cell,
    copy() { const c = createWorld(R, at, w.taken, true); Object.assign(c.me, me); Object.assign(c.at, w.at); c.time = w.time; c.carrying = [...w.carrying]; flakes.forEach((v, k) => c.flakes.set(k, v)); c.slide = w.slide; c.sliding = w.sliding; c.done = w.done; gone.forEach((v, k) => c.gone.set(k, v)); shaky.forEach((v, k) => c.shaky.set(k, v)); put.forEach((v, k) => c.put.set(k, v)); c.seen = w.seen; c.train = w.train; c.boss = copyBoss(w.boss); (c as unknown as { late(v: number): void }).late(trainAt); (c as unknown as { hand(v: typeof h): void }).hand({ ...h }); return c; } };
  const place = { cols: R.cols, rows: R.rows, floor: R.floor, room: R }; if (R.boss && !copying) w.boss = newBoss(R.boss, place);
  let trainAt = w.train; Object.defineProperty(w, 'late', { value: (v: number) => { trainAt = v; }, enumerable: false });
  Object.defineProperty(w, 'hand', { value: (v: typeof h) => { h = v; }, enumerable: false });

  function die(): void { if (!me.alive) return; me.alive = false; me.deadFor = 0; me.swim = false; w.carrying.length = 0; say('die', { dx: me.vx, dy: me.vy }); }
  function back(): void { Object.assign(me, { x: w.at.x, y: w.at.y, vx: 0, vy: 0, ground: true, wall: 0, swim: false, lunge: 0, ready: true, alive: true, since: 0, sat: 0, breath: 1, cold: 0, raft: -1 }); h = { ...h, askJump: 9, askDive: 9, lock: 0, light: 0, burstFor: 9, cutting: false, heels: 0 }; flakes.clear(); gone.clear(); shaky.clear(); put.clear(); w.seen = 0; w.train = trainAt; if (w.boss) calmBoss(w.boss, place); if (R.slide) { w.slide = Math.min(w.slide, w.at.x - 16); w.sliding = false; } say('back'); }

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
    if (Number.isNaN(y)) return; me.y = y; me.swim = false; me.ready = true; if (R.wet) h.heels = 0.14;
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
    if (me.swim || me.ground) h.kickSide = 0;
    if (me.raft >= 0) ride(); if (me.swim) swim(i); else walk(i); if (R.movers.length && !me.swim) float();
    air(); touch(); if (R.movers.length && me.alive) meet(i); slide(); after(); if (R.wet || R.cold) bear(); if (w.boss) stepBoss(w.boss, { ...place, step: STEP, time: w.time, me, held: i, cell, take: (x, y, sec = 1e9) => { const g = groupAt(Math.floor(x), Math.floor(y)); if (g >= 0 && !gone.has(g)) { shaky.delete(g); gone.set(g, sec); say(R.groups[g].kind === 'o' || R.groups[g].kind === 'm' ? 'crumble' : 'crack', { x: R.groups[g].x, y: R.groups[g].y, id: String(g) }); } }, put: (x, y, c) => { const k = Math.floor(y) * R.cols + Math.floor(x); if (c) put.set(k, c); else put.delete(k); }, quick: me.lunge > 0 || h.burstFor < 0.35, say, die, toss: (vx, vy) => { me.swim = false; me.vx = vx; me.vy = vy; me.ready = true; me.lunge = 0; me.ground = false; h.burstFor = 9; h.cutting = true; h.askJump = 9; h.light = 0.1; h.heels = 0.14; } });
  }

  function swim(i: Input): void {
    if (!h.sunk) i = { ...i, x: 0, y: 0, dive: true }; // no steering until his ears are under
    const wet = inWater(me.x, me.y - T.curl); if (wet && float0(i)) return;
    const s = Math.hypot(me.vx, me.vy) || 1; let dx = me.vx / s, dy = me.vy / s; const [ax, ay] = dir(i, dx, dy), rate = (i.dive ? T.turn : T.turnSlow) * STEP;
    let a = Math.atan2(dy, dx), d = Math.atan2(ay, ax) - a; d = Math.atan2(Math.sin(d), Math.cos(d)); a += Math.max(-rate, Math.min(rate, d));
    // straight about-turn: no wide bend, he folds on himself
    if (Math.abs(d) > 2.6) a = Math.atan2(ay, ax);
    dx = Math.cos(a); dy = Math.sin(a); const goal = i.dive ? T.swim : T.slow, v = to(s, goal, (s < goal ? 60 : 34) * STEP); me.vx = dx * v; me.vy = dy * v; if (!i.dive && Math.hypot(i.x, i.y) < 0.3) me.vy = Math.max(-T.rise, me.vy - 60 * STEP);
    if (Math.abs(me.vx) > 1) me.face = me.vx > 0 ? 1 : -1; if (wet) { const a = R.air[Math.floor(me.y - T.curl)]?.[Math.floor(me.x)]; if (a === '{' || a === '}') go((a === '}' ? 1 : -1) * CURRENT * STEP, 0, T.curl, T.curl * 2, 0, false); }
    if (i.dive && Math.hypot(me.vx, me.vy) > 9) crack(Math.min(me.x, me.x + me.vx * STEP) - T.curl - 0.05, Math.min(me.y, me.y + me.vy * STEP) - T.curl * 2 - 0.05, Math.max(me.x, me.x + me.vx * STEP) + T.curl + 0.05, Math.max(me.y, me.y + me.vy * STEP) + 0.05);
    // pushed against a crust from the inside: the dive breaks it at once, patience does too. He is never kept under it.
    let pushing = false; { const [px, py] = dir(i, 0, -1), near = (x: number, y: number) => { for (const u of [-T.curl + 0.02, T.curl - 0.02]) for (const v of [-T.curl * 2 + 0.02, -0.02]) if ('ci'.includes(cell(Math.floor(x + u), Math.floor(y + v)))) return true; return false; }, tx = me.x + px * 0.12, ty = me.y + py * 0.12; if (near(tx, ty)) { pushing = true; h.push += STEP; if (i.dive || h.push > 0.22) { crack(tx - T.curl, ty - T.curl * 2, tx + T.curl, ty); h.push = 0; } } else h.push = 0; }
    const bx = go(me.vx * STEP, 0, T.curl, T.curl * 2, 0, false), by = go(0, me.vy * STEP, T.curl, T.curl * 2, 0, false);
    if (bx) { if (Math.abs(me.vx) > 6) say('bump', { power: Math.abs(me.vx) }); me.vx = 0; if (Math.abs(me.vy) < 3 && !pushing) me.vy = (i.y || dy || -1) > 0 ? 5 : -5; } if (by) { me.vy = 0; if (pushing) me.vx = to(me.vx, 0, 60 * STEP); else if (Math.abs(me.vx) < 3) me.vx = (i.x || me.face) > 0 ? 5 : -5; }
    const c = me.y - T.curl; if (inSnow(me.x, c)) { h.sunk = true; return; }
    if (h.sunk) { if (!touchesSnow(me.x, c, 0.12)) burst(i.dive); return; }
    // on the way in: a breath is allowed to reach the snow, then the dive was nothing
    h.going += STEP; if (h.going > 0.09 && !touchesSnow(me.x, c, 0.6)) { for (const o of [0, -0.15, 0.15, -0.3, 0.3, -0.45, 0.45, -0.62, 0.62]) if (!hits(me.x - T.half, c + 0.62 + o - T.tall, me.x + T.half, c + 0.62 + o, true)) { me.swim = false; me.y = c + 0.62 + o; break; } } else if (h.going > 0.2) { h.sunk = true; }
  }

  /** In water, nothing held: he comes up and floats, ears out, until he jumps or dives. */
  function float0(i: Input): boolean {
    const cy = me.y - T.curl, top = Math.floor(cy), above = cell(Math.floor(me.x), top - 1), d = cy - top; if (above !== '.' || i.dive || d > 0.75 || !h.sunk) return false;
    me.breath = Math.min(1, me.breath + STEP / 0.35); if (h.askJump < T.memory) { me.vx = Math.sign(i.x) * T.run; me.vy = -T.jump; const y = cy + 0.62; if (hits(me.x - T.half, y - T.tall, me.x + T.half, y, true)) return false; me.swim = false; me.y = y; me.ready = true; h.heels = 0.14; h.askJump = 9; h.cutting = false; h.burstUp = false; h.coyote = 9; say('jump'); say('splash', { power: 8 }); return true; }
    if (i.y > 0.5) return false; me.vx = to(me.vx, Math.abs(i.x) > 0.3 ? Math.sign(i.x) * T.slow : 0, 60 * STEP); me.vy = to(me.vy, (top + 0.3 - cy) * 9, 90 * STEP); if (Math.abs(me.vx) > 1) me.face = me.vx > 0 ? 1 : -1;
    const a = R.air[top]?.[Math.floor(me.x)]; if (go((me.vx + (a === '}' ? CURRENT : a === '{' ? -CURRENT : 0)) * STEP, 0, T.curl, T.curl * 2, 0, false)) me.vx = 0; go(0, me.vy * STEP, T.curl, T.curl * 2, 0, false); if (!inWater(me.x, me.y - T.curl)) { if (touchesSnow(me.x, me.y - T.curl, 0.4)) return true; burst(false); } return true;
  }
  function walk(i: Input): void {
    if (R.wet && h.heels <= 0 && inWater(me.x, me.y - 0.45)) { const v = me.vy; me.swim = true; h.sunk = true; me.lunge = 0; me.ground = false; me.raft = -1; me.y = me.y - 0.45 + T.curl; me.vx *= 0.7; me.vy = Math.min(13, Math.max(3, v * 0.7)); say('splash', { power: Math.abs(v) }); return; }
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
      else if (me.wall || h.wallFor < T.grab) { const s = me.wall || h.wallSide; me.vx = -s * T.kickX; if (h.kickSide === s) h.kicks++; else { h.kickSide = s; h.kicks = 0; } me.vy = -T.kickY * Math.max(0.3, 1 - 0.26 * h.kicks); me.face = -s as 1 | -1; me.lunge = 0; h.lock = T.kickHold; h.lockDir = -s; h.askJump = 9; h.wallFor = 9; h.cutting = false; h.burstUp = false; say('kick', { dx: -s }); }
    }
    // while the button is held, snow is water
    const soft = i.dive && (me.lunge > 0 || !me.ground || h.askDive < T.memory);
    if (me.lunge > 0 || (i.dive && !me.ground && Math.abs(me.vy) > 9)) { const d = me.lunge > 0; crack(me.x + Math.min(0, me.vx * STEP) - T.half - (d ? 0.08 : 0), me.y + (d || me.vy < 0 ? Math.min(0, me.vy * STEP) - T.tall : -0.1), me.x + Math.max(0, me.vx * STEP) + T.half + (d ? 0.08 : 0), me.y + Math.max(0, me.vy * STEP) - (me.vy > 4 ? -0.05 : 0.1)); }
    const vx = me.vx, vy = me.vy, hard = !soft && h.heels <= 0, bx = go(me.vx * STEP, 0, T.half, T.tall, 0, hard); if (bx) me.vx = 0;
    if (soft && h.heels <= 0 && touchesSnow(me.x, me.y - 0.62, 0.34)) { const l = Math.hypot(vx, vy) || 1; const [ax, ay] = l > 4 ? [vx / l, vy / l] : dir(i, 0, 1); enter(ax, ay); return; }
    const was = me.ground, by = go(0, me.vy * STEP, T.half, T.tall, 0, hard); if (by) { if (vy > 0) { if (!was) { say('land', { power: vy }); h.burstUp = false; } me.ground = true; me.lunge = 0; } me.vy = 0; } else me.ground = false;
    if (soft && h.heels <= 0 && touchesSnow(me.x, me.y - 0.62, 0.62)) { const l = Math.hypot(vx, vy) || 1; const [ax, ay] = l > 4 ? [vx / l, vy / l] : dir(i, 0, 1); enter(ax, ay); return; }
    const u = under(me.x, me.y); if (me.ground && u) { me.on = u; me.ready = true; } else if (me.ground && !u) me.ground = false;
    me.wall = 0; if (!me.ground) for (const s of [-1, 1] as const) { const x = me.x + s * (T.half + 0.06); if (hits(Math.min(x, me.x), me.y - 0.95, Math.max(x, me.x), me.y - 0.25, true) && me.x > 0.6) { me.wall = s; h.wallFor = 0; h.wallSide = s; } }
    if (me.ground && Math.abs(me.vx) > 1) { const p = me.walked; me.walked += Math.abs(me.vx) * STEP; if (Math.floor(p / 1.45) !== Math.floor(me.walked / 1.45)) say('step', { power: Math.abs(me.vx) }); }
    me.sat = me.ground && Math.abs(me.vx) < 0.5 ? me.sat + STEP : 0;
  }

  /** The floe carries him. */
  function ride(): void { const m = R.movers[me.raft]; if (!m || !me.ground || !me.alive) { me.raft = -1; return; } const p = where(m, w.time, spots)[0]; if (Math.abs(me.x - p.x) > FLOE + 0.3) { me.raft = -1; return; } if (p.vx) go(p.vx * STEP, 0, T.half, T.tall, 0, true); if (hits(me.x - T.half, p.y - T.tall, me.x + T.half, p.y, true)) { me.raft = -1; return; } me.y = p.y; }
  function float(): void {
    if (me.vy < 0 || me.lunge > 0 && me.vy > 0) { if (me.vy < 0) me.raft = -1; if (me.vy < 0) return; } if (me.ground && me.raft < 0) return; const down = me.vy * STEP + 0.06; me.raft = -1;
    for (let k = 0; k < R.movers.length; k++) { const m = R.movers[k]; if (m.kind !== 'floe') continue; const p = where(m, w.time, spots)[0]; if (Math.abs(me.x - p.x) > FLOE + 0.2 || me.y < p.y - 0.05 || me.y > p.y + down + Math.abs(p.vy) * STEP + 0.05) continue; if (!me.ground && me.vy > 6) say('land', { power: me.vy }); me.y = p.y; me.vy = 0; me.ground = true; me.on = '='; me.ready = true; me.lunge = 0; me.raft = k; h.coyote = 0; h.burstUp = false; return; }
  }
  /** Crows, snowballs, icicles. A crow taken with a dive gives the dive back. */
  function meet(i: Input): void {
    const cy = me.y - (me.swim ? T.curl : 0.62); for (const m of R.movers) { if (m.kind === 'floe' || flakes.has(m.id)) continue; if (m.kind !== 'ball' && Math.abs(m.x - me.x) > 14) continue;
      for (const p of where(m, w.time, spots)) { if (m.kind === 'crow') { if (Math.hypot(p.x - me.x, p.y - cy) > 0.85) continue; if (me.lunge > 0 || h.burstFor < 0.35 || me.swim) { flakes.set(m.id, 2.6); me.lunge = 0; me.swim = false; me.vy = -(i.jump || i.dive ? 16.5 : 13); me.vx *= 0.8; me.ready = true; h.cutting = true; h.kickSide = 0; say('crow', { id: m.id, x: p.x, y: p.y }); return; } return die(); }
        if (m.kind === 'ball') { if (me.swim) continue; if (Math.hypot(p.x - me.x, p.y - cy) < BALL + 0.36) return die(); } else if (p.vy > 0 || p.k > 0.98) { if (!me.swim && Math.abs(p.x - me.x) < 0.52 && p.y + 0.95 > cy - 0.5 && p.y < cy + 0.5) return die(); } } }
  }
  /** Breath under the water, warmth on the mountain. */
  function bear(): void {
    if (!me.alive) return;
    if (R.wet) { const head = Math.floor(me.y - T.curl * 2 - 0.25); if (me.swim && inWater(me.x, me.y - T.curl) && cell(Math.floor(me.x), head) !== '.') { me.breath -= STEP / BREATH; if (me.breath <= 0) { say('drown'); return die(); } } else me.breath = Math.min(1, me.breath + STEP / 0.35); }
    if (R.cold) { const warm = Math.hypot(w.at.x - me.x, w.at.y - me.y) < 2.6 || R.things.some((t) => t.kind === 'lamp' && flakes.has(t.id) && Math.hypot(t.x - me.x, t.y - me.y) < 3.2); me.cold = Math.max(0, me.cold + STEP * (warm ? -2 : me.swim ? -0.12 : 1 / R.cold)); if (me.cold >= 1) { say('cold'); die(); } }
  }
  /** What the wind does to him. Under the snow there is none. */
  function air(): void {
    if (me.swim) return; const y = Math.floor(me.y - 0.62), x = Math.floor(me.x), c = R.air[y]?.[x]; if (!c || !'<>~'.includes(c)) return; const p = blow(); if (p <= 0 || me.lunge > 0) return;
    if (c === '~') { me.vy = Math.max(-11.5, me.vy - (T.gravity + (me.vy > 0 ? 70 : 26)) * STEP * p); if (me.vy < -1) me.ground = false; me.ready = true; h.kickSide = 0; } else { const s = c === '>' ? 1 : -1; me.vx += s * (me.ground ? 44 : 50) * STEP * p; const most = me.ground ? 13.5 : 19; if (Math.abs(me.vx) > most && Math.sign(me.vx) === s) me.vx = s * most; }
  }
  const POWDER = { hold: 0.55, inside: 0.85, back: 2.6 }, THIN = { hold: 0.5, back: 3 }, ROTTEN = 0.3, CURRENT = 6.5, BREATH = 5.5; let boxX = at.x;
  /** What he touched falls, what fell comes back; and she who watches. */
  function after(): void {
    if (R.groups.length) {
      shaky.forEach((v, k) => { if (v <= STEP) { shaky.delete(k); const g = R.groups[k]; gone.set(k, g.kind === 'm' ? 1e9 : g.kind === 'i' ? THIN.back : POWDER.back); say(g.kind === 'm' ? 'melt' : g.kind === 'i' ? 'crack' : 'crumble', { x: g.x, y: g.y, id: String(k) }); } else shaky.set(k, v - STEP); });
      gone.forEach((v, k) => { if (v > 1e8) return; if (v <= STEP) { const g = R.groups[k]; if (g.cells.some(([a, b]) => Math.abs(a + 0.5 - me.x) < 0.9 && Math.abs(b + 0.5 - me.y + 0.6) < 1.2)) { gone.set(k, 0.2); return; } gone.delete(k); say('grow', { x: g.x, y: g.y, id: String(k) }); } else gone.set(k, v - STEP); });
      const up = me.swim ? T.curl * 2 : T.tall; for (let cy = Math.floor(me.y - up - 0.08); cy <= Math.floor(me.y + 0.08); cy++) for (let cx = Math.floor(me.x - T.half - 0.08); cx <= Math.floor(me.x + T.half + 0.08); cx++) { const g = groupAt(cx, cy); if (g < 0 || gone.has(g) || shaky.has(g)) continue; const k = R.groups[g].kind; if (k === 'o') shaky.set(g, me.swim ? POWDER.inside : POWDER.hold); else if (k === 'm') shaky.set(g, ROTTEN); else if (k === 'i' && me.ground && cy === Math.floor(me.y + 0.05)) shaky.set(g, THIN.hold); }
    }
    if (R.watch) { if (hidden() || Math.abs(me.x - w.at.x) < 2.4 || me.since < 0.4) w.seen = Math.max(0, w.seen - STEP / 0.45); else { w.seen += STEP / 1.55; if (w.seen >= 1) { say('caught'); die(); } } }
    if (R.train) { const go = Math.abs(me.x - w.at.x) > 1.2 || w.train > trainAt; if (go) w.train = Math.max(w.train + R.train.speed * STEP, me.x - R.train.leash); if (w.train > me.x + R.train.lead) { say('late'); die(); } }
  }
  /** Under the snow, a roof, a plank or a great fir. */
  function hidden(): boolean {
    if (me.swim) return true; for (const s of R.shade) if (Math.abs(me.x - s.x) < 1.7 && me.y < s.y + 0.6 && me.y > s.y - 3) return true;
    const x = Math.floor(me.x); for (let y = Math.floor(me.y - 0.9); y >= 0; y--) if (cell(x, y) !== '.' && cell(x, y) !== '^') return true; return false;
  }

  function touch(): void {
    const top = me.swim ? me.y - T.curl * 2 : me.y - T.tall, half = me.swim ? T.curl : T.half, m = T.spikes;
    for (let cy = Math.floor(top + 0.1); cy <= Math.floor(me.y - 0.02); cy++) for (let cx = Math.floor(me.x - half + m); cx <= Math.floor(me.x + half - m); cx++) if (cell(cx, cy) === '^') { // brambles are a little smaller than their tile, on the open side
      const open = (a: number, b: number) => !solid(cell(cx + a, cy + b)); if (open(0, -1) && !open(0, 1) && me.y < cy + 0.35) continue; if (open(0, 1) && !open(0, -1) && top > cy + 0.65) continue; return die(); }
    if (me.y > R.rows + 1.6) return die();
    if (me.x > R.cols - 0.2 && !w.done && (!w.boss || w.boss.won)) { w.done = true; w.carrying.forEach((id) => w.taken.add(id)); say('out'); return; }
    for (const t of R.things) {
      const d = Math.hypot(t.x - me.x, (t.kind === 'box' ? t.y - 0.6 : t.y) - (me.y - 0.62));
      if (t.kind === 'box') { if (d < 1.1 && (w.at.x !== t.x || w.at.y !== t.y)) { w.at = { x: t.x, y: t.y }; say('box', { id: t.id, x: t.x, y: t.y }); } }
      else if (t.kind === 'letter') { if (d < 0.95 && !w.taken.has(t.id) && !w.carrying.includes(t.id)) { w.carrying.push(t.id); say('letter', { id: t.id, x: t.x, y: t.y }); } }
      else if (t.kind === 'spring') { if (!me.swim && me.vy > 0 && !me.ground && Math.abs(t.x - me.x) < 0.95 && me.y > t.y - 1.05 && me.y < t.y - 0.2) { me.vy = -(h.jump || h.dive ? 25.5 : 21); me.lunge = 0; me.ready = true; me.ground = false; h.cutting = true; h.burstUp = false; h.kickSide = 0; h.coyote = 9; say('spring', { id: t.id, x: t.x, y: t.y }); } }
      else if (t.kind === 'bubble') { if (d < 0.9 && !flakes.has(t.id) && me.breath < 0.98) { me.breath = 1; flakes.set(t.id, 2); say('air', { id: t.id, x: t.x, y: t.y }); } }
      else if (t.kind === 'lamp') { if (!flakes.has(t.id) && Math.hypot(t.x - me.x, t.y - 1.4 - (me.y - 0.62)) < 1.3) { flakes.set(t.id, 1e9); say('lamp', { id: t.id, x: t.x, y: t.y }); } }
      else if (d < 0.95 && !flakes.has(t.id) && (!me.ready || me.swim)) { flakes.set(t.id, 2.4); me.ready = true; h.kickSide = 0; say('flake', { id: t.id, x: t.x, y: t.y }); }
    }
    if (R.train && w.at.x !== boxX) { boxX = w.at.x; trainAt = Math.min(w.train, w.at.x - 3); }
    // a letter is his once he has set foot on the ground
    if (me.ground && me.sat > 0.12 && w.carrying.length) { w.carrying.forEach((id) => w.taken.add(id)); w.carrying.length = 0; }
  }
  function slide(): void {
    if (!R.slide) return; if (!w.sliding) { if (Math.abs(me.x - w.at.x) > 1.2 || me.swim) w.sliding = true; else return; }
    w.slide = Math.max(w.slide + R.slide.speed * STEP, me.x - R.slide.leash); if (w.slide > me.x - 0.2) die();
  }
  return w;
}
