// Turns the rules into a drawing: what stands, what moves, what the chalk leaves behind.
import type { Chalk, Sheet, View } from '../chalk/index.ts';
import { curve, limb, noise, oval, rng, type Pt } from '../chalk/hand.ts';
import { ink, PAPER, Pen, type Colour } from '../chalk/pen.ts';
import { drawGround, trace } from '../chalk/ground.ts';
import { drawFar, drawSky, themeOf, THEMES, viaduct, type Theme } from '../chalk/sky.ts';
import { C, fence, fir, flake, house, lantern, letter, mailbox, postSign, sign, station, suitcase } from '../chalk/things.ts';
import { eyes, owl, plough, train } from '../cast/big.ts';
import { PEOPLE, type Stage, type Who } from '../cast/people.ts';
import { Hare, type Act } from '../hare/hare.ts';
import type { Event, Group, Room, World } from '../sim/world.ts';

interface Bit { x: number; y: number; vx: number; vy: number; r: number; life: number; age: number; c: Colour; fall: number; a: number; long: number; home?: [number, number] }
interface Track { x: number; y: number; a: number; t: number }
const HIS = [ink('#d9a06a'), ink('#ffd9a8'), ink('#ff3f35'), ink('#ff3f35'), ink('#4a78d8'), ink('#fff0da')];
export interface Actor { who: Who; x: number; y: number; face: 1 | -1; does?: Stage['does'] }
export type Glow = [number, number, number, Colour, number];

const CRUST = ink('#a9bfd2'), CRUSTE = ink('#eaf4ff');
const bounds = (g: Group): [number, number, number, number] => { let a = 999, b = 999, c = -1, d = -1; for (const [x, y] of g.cells) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x + 1); d = Math.max(d, y + 1); } return [a, b, c, d]; };
export function createShow(chalk: Chalk) {
  const outlines = new WeakMap<Group, Pt[][]>(); let windRun = 0;
  const hare = new Hare(), sky = new Pen(), pen = new Pen(), behind = new Pen(); let T: Theme = THEMES[0], line: Sheet | null = null, swoop = 9, swoopAt: Pt = [0, 0], grown = new Map<string, number>();
  /** Who else is here, and who is speaking. */ const cast: { list: Actor[]; speaks: Who | null; bags: Pt[]; /** 0 no train, 1 rolling, 2 at the platform. */ train: 0 | 1 | 2; /** The lamps, 1 lit. */ lamps: number } = { list: [], speaks: null, bags: [], train: 0, lamps: 1 };
  let bits: Bit[] = [], tracks: Track[] = [], sheets: Sheet[] = [], play: Sheet | null = null, glows: Glow[] = [], boxT = new Map<string, number>(), got = new Map<string, { t: number; x: number; y: number }>();
  let beat = -1, skyBeat = -1, r = rng(5), born = 1, under = 0, tick = 1 / 60, room: Room | null = null; const trail: Pt[] = [];

  const bit = (x: number, y: number, vx: number, vy: number, rr: number, life: number, c: Colour, fall = 22, long = 0) => { if (bits.length > 460) bits.shift(); bits.push({ x, y, vx, vy, r: rr, life, age: 0, c, fall, a: r() * 6, long }); };
  function spray(x: number, y: number, dx: number, dy: number, n: number, v: number, wide: number, size: number, c = [C.white, C.snow, C.snowBlue]): void { const a = Math.atan2(dy, dx); for (let i = 0; i < n; i++) { const b = a + (r() - 0.5) * wide * (0.4 + r()), s = v * (0.25 + 0.9 * r()); bit(x + (r() - 0.5) * 0.7, y + (r() - 0.5) * 0.25, Math.cos(b) * s, Math.sin(b) * s, size * (0.4 + r() * r() * 1.5), 0.45 + r() * 0.65, c[Math.floor(r() * c.length)], 24 + r() * 14); } }

  const deck = (R: Room): number => (R.train ? 7.2 : 10.62);
  function load(R: Room, look?: Theme): void {
    for (const s of sheets) s.free(); play?.free(); line?.free(); line = null; T = look ?? themeOf(R.id); skyBeat = -1; swoop = 9; grown = new Map(); cast.list = []; cast.bags = []; cast.speaks = null; cast.train = 0; cast.lamps = 1; sheets = drawFar(chalk, R.id.charCodeAt(0) * 3 + Number(R.id.split('-')[1] ?? 1), R.cols, R.rows - 4.6, T);
    if (R.train || R.id === '4-6') { const v = new Pen(), y = deck(R); if (R.train) viaduct(v, -18, R.cols + 18, y, R.rows + 6); else v.shape([[-18, y - 0.12], [R.cols + 18, y - 0.12], [R.cols + 18, y + 0.2], [-18, y + 0.2]], { fill: C.snow, much: 0.9, step: 0.1, edge: C.white, edgeWidth: 0.05 }); line = chalk.sheet(v, [-18, y - 2, R.cols + 18, R.rows + 6], 1, 0.5); }
    room = R; bits = []; tracks = []; glows = []; boxT = new Map(); got = new Map(); const p = new Pen(), floorOf = (x: number, y: number) => { let j = Math.floor(y - 0.5); while (j < R.rows - 1 && '.^'.includes(R.map[j][Math.floor(x)] ?? '#')) j++; return j; };
    for (const d of R.decor) {
      const y = floorOf(d.x, d.y), s = d.x * 13 + d.n; if (d.kind === 'T') fir(p, d.x, y, 5.6 + ((d.n * 7) % 5) * 0.55, s); else if (d.kind === 't') fir(p, d.x, y, 2.3 + ((d.n * 5) % 4) * 0.35, s); else if (d.kind === 'g') fir(p, d.x, y, 2.6, s, 0, true);
      else if (d.kind === 'l') { lantern(p, d.x, y); glows.push([d.x, y - 2.95, 3.6, [1, 0.6, 0.2], 0.62]); } else if (d.kind === 'p') sign(p, d.x, y); else if (d.kind === 'q') sign(p, d.x, y, -1); else if (d.kind === 'f') fence(p, d.x, y, 5, d.n);
      else if (d.kind === 'H') { house(p, d.x, y, 2.45, { smoke: true, seed: d.n }); if (R.id === '1-1') postSign(p, d.x + 2.5, y - 2.0); glows.push([d.x + 1.15, y - 1.3, 2.2, [1, 0.6, 0.2], 0.3], [d.x, y - 3.2, 1.7, [1, 0.6, 0.2], 0.26]); } else if (d.kind === 'h') { house(p, d.x, y, 1.55, { smoke: d.n % 2 === 1, seed: d.n + 5, tint: C.brown, tintEdge: C.brownEdge, door: false }); glows.push([d.x, y - 0.8, 2, [1, 0.6, 0.2], 0.3]); }
      else if (d.kind === 'S') { station(p, d.x, y, 8); for (const u of [-3.4, -2.05, 2.05, 3.4]) glows.push([d.x + u, y - 1.5, 1.6, [1, 0.6, 0.2], 0.26]); glows.push([d.x, y - 3.95, 1.5, [1, 0.8, 0.5], 0.3]); }
    }
    // the first snowflake: someone has chalked the way
    if (R.id === '1-5') { const f = R.things.find((q) => q.kind === 'flake')!, w: Pt[] = curve([[f.x - 6.4, 10.0], [f.x - 4.6, 7.9], [f.x - 2.6, 7.35], [f.x - 0.9, f.y - 0.05]], false, 5), e: Pt[] = curve([[f.x + 0.9, f.y - 0.05], [f.x + 3.4, f.y + 0.05], [f.x + 5.6, 8.7], [f.x + 7.3, 10.2]], false, 5); for (const l of [w, e]) { for (let i = 0; i + 1 < l.length; i += 2) p.seg(l[i][0], l[i][1], l[i + 1][0], l[i + 1][1], 0.1, C.iceEdge, 0.95, i); const [a, b] = [l[l.length - 2], l[l.length - 1]], g = Math.atan2(b[1] - a[1], b[0] - a[0]); for (const o of [2.55, -2.55]) p.seg(b[0], b[1], b[0] + Math.cos(g + o) * 0.36, b[1] + Math.sin(g + o) * 0.42, 0.1, C.iceEdge, 0.95, o); } p.lift(); }
    drawGround(p, R); play = chalk.sheet(p, [-16, Math.min(-2, R.rows - 18), R.cols + 16, R.rows + 6], 1);
  }
  function event(e: Event): void {
    const b = hare.b; switch (e.type) {
      case 'jump': hare.push(5.2); spray(e.x, e.y, 0, -1, 5, 2.6, 2.6, 0.06, on(e)); break;
      case 'kick': hare.push(4); spray(e.x - (e.dx ?? 1) * 0.35, e.y - 0.4, e.dx ?? 1, -0.4, 7, 4, 1.6, 0.06, on(e)); break;
      case 'land': { const p = Math.min(1, (e.power ?? 8) / 20); hare.push(-9 * p); for (const s of [-1, 1]) spray(e.x + s * 0.2, e.y - 0.05, s, -0.35, Math.round(3 + 8 * p), 3 + 4 * p, 0.7, 0.075, on(e)); break; }
      case 'step': spray(e.x - b.face * 0.2, e.y - 0.04, -b.face, -0.8, 3, 2.2, 1, 0.05, on(e)); break;
      case 'lunge': hare.push(3); for (let i = 0; i < 7; i++) bit(e.x + (r() - 0.5) * 0.5, e.y - 0.62 + (r() - 0.5) * 0.7, -(e.dx ?? 0) * 3, -(e.dy ?? 0) * 3, 0.045, 0.28, C.white, 0, 0.5 + r() * 0.5); break;
      case 'enter': spray(e.x, e.y - 0.1, -(e.dx ?? 0) * 0.5, -1, 26, 7.5, 1.9, 0.13); break;
      case 'burst': { const p = e.power ?? 1; hare.push(7.5 * p); spray(e.x, e.y - 0.4, e.dx ?? 0, e.dy ?? -1, Math.round(46 * p), 12.5 * p, 1.15, 0.17); spray(e.x, e.y - 0.3, 0, -1, Math.round(16 * p), 6, 2.9, 0.12); break; }
      case 'flick': for (let i = 0; i < 12; i++) { const a = i * 0.524; bit(e.x + Math.cos(a) * 0.3, e.y - 0.6 + Math.sin(a) * 0.3, Math.cos(a) * 7, Math.sin(a) * 7, 0.05, 0.3, C.lampEdge, 0, 0.5); } break;
      case 'bump': spray(e.x, e.y - 0.3, 0, -1, 6, 3, 3, 0.06, [C.stone, C.earthEdge]); break;
      case 'die': { for (let i = 0; i < 95; i++) { const a = r() * 6.28, v = 1.5 + 9 * r() * r(); bit(e.x + (r() - 0.5) * 0.6, e.y - 0.7 + (r() - 0.5) * 1.1, Math.cos(a) * v + (e.dx ?? 0) * 0.12, Math.sin(a) * v - 1.5, 0.045 + 0.07 * r(), 0.5 + r() * 0.5, HIS[Math.floor(r() * HIS.length)], 7); } hare.whole = 0; break; }
      case 'back': born = 0; for (let i = 0; i < 40; i++) { const a = r() * 6.28, d = 0.9 + r() * 1.3; bits.push({ x: e.x + Math.cos(a) * d, y: e.y - 0.7 + Math.sin(a) * d, vx: 0, vy: 0, r: 0.05 + 0.05 * r(), life: 0.3, age: 0, c: HIS[Math.floor(r() * HIS.length)], fall: 0, a: 0, long: 0, home: [e.x + (r() - 0.5) * 0.4, e.y - 0.6 + (r() - 0.5) * 1.1] }); } break;
      case 'box': boxT.set(e.id!, 0); for (let i = 0; i < 14; i++) { const a = -3.0 + r() * 2.9; bit(e.x, e.y - 1.2, Math.cos(a) * 5, Math.sin(a) * 6, 0.05, 0.5, r() < 0.5 ? C.box : C.boxEdge, 14); } break;
      case 'letter': got.set(e.id!, { t: 0, x: e.x, y: e.y }); break;
      case 'crack': { const g = room!.groups[Number(e.id)]; for (const [a, c] of g.cells) for (let i = 0; i < 7; i++) bit(a + r(), c + r(), (r() - 0.5) * 7 + (e.dx ?? 0) * 0.2, -3 - r() * 7 + Math.max(0, -(e.dy ?? 0)) * -0.3, 0.07 + r() * 0.10, 0.5 + r() * 0.5, i % 3 ? CRUST : C.white, 30); break; }
      case 'crumble': { const g = room!.groups[Number(e.id)]; for (const [a, c] of g.cells) for (let i = 0; i < 5; i++) bit(a + r(), c + r(), (r() - 0.5) * 2.4, r() * 2, 0.06 + r() * 0.09, 0.6 + r() * 0.6, i % 2 ? C.white : C.snow, 13); break; }
      case 'grow': grown.set(e.id!, 0); break;
      case 'caught': swoop = 0; swoopAt = [e.x, e.y - 0.8]; break;
      case 'hit': for (let i = 0; i < 40; i++) { const a = r() * 6.28, v = 3 + 9 * r(); bit(e.x + (room?.boss === 'plough' ? 0 : (r() - 0.5)), e.y - (room?.boss === 'plough' ? 5.2 : 0.4), Math.cos(a) * v, Math.sin(a) * v - 2, 0.06 + r() * 0.06, 0.6 + r() * 0.5, room?.boss === 'plough' ? (i % 2 ? C.box : C.boxEdge) : i % 2 ? C.stoneEdge : C.paper, 9, i % 3 ? 0 : 0.6); } break;
      case 'strike': spray(e.x, e.y - 0.1, 0, -1, e.power ? 44 : 16, e.power ? 11 : 6, 2.4, 0.15); break;
      case 'flake': for (let i = 0; i < 18; i++) { const a = i * 0.349; bit(e.x, e.y, Math.cos(a) * 6.5, Math.sin(a) * 6.5, 0.05, 0.36, i % 2 ? C.ice : C.iceEdge, 0, 0.4); } break;
    }
  }
  const on = (e: Event): Colour[] => { const c = room?.map[Math.floor(e.y + 0.2)]?.[Math.floor(e.x)]; return c === 's' ? [C.white, C.snow, C.snowBlue] : c === '%' ? [C.ice, C.iceEdge] : [C.stone, C.earthEdge]; };

  function act(w: World, input: { x: number }): Act { const m = w.me; if (m.swim) return 'swim'; if (m.lunge > 0) return 'lunge'; if (m.ground) return Math.abs(m.vx) > 0.8 ? 'run' : 'stand'; if (m.wall && m.vy > 0.5 && Math.sign(input.x) === m.wall) return 'wall'; return m.vy < 1.5 ? 'rise' : 'fall'; }

  return {
    hare, event, load, cast, get theme() { return T; },
    /** True once everything in sight is on the paper. */ ready: (n: number) => chalk.prepare(n),
    snap(w: World): void { Object.assign(hare.b, { x: w.me.x, y: w.me.y, vx: 0, vy: 0, face: w.me.face, act: 'stand' }); hare.whole = 1; born = 1; hare.snap(); tracks = []; under = 0; },
    step(w: World, x: number, y: number, input: { x: number }, dt: number, pose?: Act, mood?: Hare['mood']): void {
      tick = dt; const m = w.me, b = hare.b; b.x = x; b.y = y; b.vx = m.vx; b.vy = m.vy; b.face = m.face; b.act = pose ?? act(w, input); if (b.act === 'wall') b.face = m.wall as 1 | -1; b.walked = m.walked; hare.step(dt); born = Math.min(1, born + dt * 3.4); if (m.alive) hare.whole = born; hare.mood = (w.room.slide && w.sliding) || w.seen > 0.45 || (w.boss && !w.boss.won) ? 'worry' : mood ?? 'calm';
      under += ((m.swim ? 1 : 0) - under) * (1 - Math.exp(-dt * 9)); for (const t of tracks) t.t += dt; while (tracks.length && tracks[0].t > 2.6) tracks.shift(); swoop += dt; grown.forEach((v, k) => { if (v > 0.5) grown.delete(k); else grown.set(k, v + dt); });
      if (m.swim && m.alive) { const cy = y - 0.33, l = tracks[tracks.length - 1]; if (!l || Math.hypot(l.x - x, l.y - cy) > 0.22) { tracks.push({ x, y: cy, a: Math.atan2(m.vy, m.vx), t: 0 }); if (w.cell(Math.floor(x), Math.floor(cy)) === 's' && r() < 0.6) spray(x - m.vx * 0.02, cy - m.vy * 0.02, -m.vx, -m.vy, 2, 3, 1.6, 0.07); } }
      for (const q of bits) { q.age += dt; if (q.home) { const k = q.age / q.life; q.x += (q.home[0] - q.x) * Math.min(1, k * k * 0.5 + dt * 5); q.y += (q.home[1] - q.y) * Math.min(1, k * k * 0.5 + dt * 5); continue; } q.vy += q.fall * dt; const d = Math.exp(-dt * (q.fall ? 1.4 : 5)); q.vx *= d; q.vy *= d; q.x += q.vx * dt; q.y += q.vy * dt; } bits = bits.filter((q) => q.age < q.life);
      boxT.forEach((v, k) => boxT.set(k, v + dt)); got.forEach((v) => { v.t += dt; });
    },
    get under() { return under; },
    draw(w: World, cam: View, t: number, calm: boolean): void {
      const b = Math.floor(t * 8), half = chalk.wide / 2; chalk.begin(cam);
      const sb = Math.floor(t * (calm ? 4 : 10)); if (sb !== skyBeat) { skyBeat = sb; drawSky(sky, sb / (calm ? 4 : 10), T, half); chalk.heaven(sky, sb % 97); } else chalk.heaven(null, 0);
      if (T.sun.r) chalk.glow(T.sun.x, T.sun.y, 8.5, T.glow, T.power, 0); else for (const k of [-6, 1, 7]) chalk.glow(k + Math.sin(t * 0.12 + k), -2.6, 7, T.glow, T.power, 0); for (const s of sheets) chalk.draw(s);
      if (line) { chalk.draw(line); behind.clear(); const X = w.train; if (w.room.train || cast.train) { train(behind, X, deck(w.room) - 0.1, t, cam.x - half, cam.x + half, cast.train === 2); chalk.now(behind, 1, b, 0.012); chalk.glow(X - 0.4, deck(w.room) - 1.9, 3.4, [1, 0.72, 0.35], 0.5); for (let i = 0; i < 6; i++) chalk.glow(X - 10.3 - i * 6.3, deck(w.room) - 1.7, 3.2, [1, 0.62, 0.25], 0.18); } } if (play) chalk.draw(play); pen.clear(); beat = b;
      // where he swam, the finger has wiped the chalk away; it comes back slowly
      for (const k of [0, 1]) for (let i = 1; i < tracks.length; i++) { const a = tracks[i - 1], q = tracks[i]; if (Math.hypot(a.x - q.x, a.y - q.y) > 1 || w.cell(Math.floor(q.x), Math.floor(q.y)) !== 's') continue; const f = Math.max(0, 1 - q.t / 2.6), h = (0.70 * f ** 0.6 + 0.06 * noise(i * 0.7, 3)) * (k ? 1 : 1.32); if (h < 0.08) continue; pen.seg(a.x, a.y, q.x, q.y, h, k ? PAPER : C.snowDeep, (k ? 0.97 : 0.8) * Math.min(1, f * 3), i); } pen.lift();
      winds(w, t, cam, half); for (let i = 0; i < w.room.groups.length; i++) group(w, i, w.room.groups[i], t, cam, half);
      if (cast.lamps < 1) for (const d of w.room.decor) if (d.kind === 'H') { const y = 11, W = 2.45, h = W * 0.95; for (const [X, Y, a, c] of [[d.x + W * 0.47, y - h * 0.55, W * 0.18, W * 0.17], [d.x, y - h - W * 0.342, W * 0.125, W * 0.14]]) pen.shape([[X - a, Y - c], [X + a, Y - c], [X + a, Y + c], [X - a, Y + c]], { fill: ink('#0c0e16'), much: 0, rub: 1 - cast.lamps, edge: C.wallEdge, edgeWidth: 0.05, edgeLight: 1 - cast.lamps }); }
      for (const [x, y] of cast.bags) suitcase(pen, x, y);
      if (w.room.watch && !cast.list.length) { const e = w.seen, ex = cam.x + 1.2 * Math.sin(t * 0.23), ey = cam.y - 5.35 + 0.12 * Math.sin(t * 0.9), dx = hare.b.x - ex, dy = hare.b.y - ey, l = Math.hypot(dx, dy) || 1; eyes(pen, ex, ey, 0.10 + 0.9 * Math.min(1, e * 1.5), [dx / l, dy / l], t, e); }
      if (w.boss?.kind === 'plough') plough(pen, w.boss, w.room.floor, t, b);
      if (w.boss && !w.boss.hits) lesson(w, t);
      for (const a of cast.list) PEOPLE[a.who]?.(pen, { x: a.x, y: a.y, face: a.face, does: a.does, t: t + a.x, boil: b, talk: cast.speaks === a.who });
      for (const d of w.room.things) {
        if (Math.abs(d.x - cam.x) > half + 2) continue;
        if (d.kind === 'box') { const lit = w.at.x === d.x && w.at.y === d.y; mailbox(pen, d.x, d.y, lit ? Math.min(1, (boxT.get(d.id) ?? 1) * 5) : 0, boxT.get(d.id) ?? 9); }
        else if (d.kind === 'flake') { const gone = w.flakes.get(d.id); flake(pen, d.x, d.y + 0.08 * Math.sin(t * 2 + d.x), t * 0.5, gone === undefined ? 1.05 : gone < 0.3 ? 1.05 * (1 - gone / 0.3) : 0.3); }
        else { const g = got.get(d.id); if (w.taken.has(d.id) && !g) continue; if (!g || !w.carrying.includes(d.id) && !w.taken.has(d.id)) { if (g) got.delete(d.id); letter(pen, d.x, d.y + 0.12 * Math.sin(t * 2.4), 0.16 * Math.sin(t * 1.7)); continue; }
          // it follows him, then slips into the bag
          if (w.taken.has(d.id)) { const k = 1 - Math.exp(-13 * tick); g.x += (hare.b.x - g.x) * k; g.y += (hare.b.y - 0.5 - g.y) * k; const s = Math.hypot(g.x - hare.b.x, g.y - hare.b.y + 0.5); if (s < 0.2) { got.delete(d.id); for (let i = 0; i < 10; i++) { const a = i * 0.63; bit(g.x, g.y, Math.cos(a) * 4, Math.sin(a) * 4, 0.05, 0.35, C.paper, 0, 0.3); } continue; } } else { const k = 1 - Math.exp(-6.5 * tick); g.x += (hare.b.x - hare.b.face * 1.0 - g.x) * k; g.y += (hare.b.y - 1.6 + 0.1 * Math.sin(t * 4) - g.y) * k; } letter(pen, g.x, g.y, 0.2 * Math.sin(t * 5), 0.72); }
      }
      if (w.boss?.kind === 'owl') hortense(w, t, b); hare.draw(pen, b);
      if (w.me.alive) { const s = w.me; if (s.swim) { /* a little snow passes in front of him */ for (let i = 0; i < 5; i++) { const a = noise(i * 7.1, b * 0.5) * 3, d = 0.25 + 0.3 * Math.abs(noise(i, b)); pen.stroke(s.x + Math.cos(a) * d, s.y - 0.33 + Math.sin(a) * d, Math.atan2(s.vy, s.vx), 0.12, 0.07, i % 2 ? C.white : C.snowBlue, 0.8); } pen.lift(); } }
      for (const q of bits) { const f = 1 - q.age / q.life, s = q.r * (q.home ? 1 : Math.min(1, f * 1.6)); if (q.long) pen.stroke(q.x, q.y, Math.atan2(q.vy, q.vx), q.long * f * 0.5, s * 1.5, q.c, 0.9 * f); else pen.stroke(q.x, q.y, q.a, s * 0.7, s * 2, q.c, 0.95); } pen.lift();
      if (w.room.slide) avalanche(w, t, cam, half);
      if (swoop < 0.75) { const k = swoop / 0.75, a = (k - 0.42) * 2.4; owl(pen, { x: swoopAt[0] + a * 11, y: swoopAt[1] - 0.5 - a * a * 6.5, t, boil: b, wing: 1, beat: -0.4 + 0.9 * Math.sin(k * 6), look: [0.7, 0.7], eye: 1, angry: true, turn: 0.45, size: 1.7 }); }
      // it snows, slowly, everywhere
      const H = 9; for (let i = 0; i < 120 * T.snowfall; i++) { const v = 0.55 + (i % 7) * 0.16, near = 0.55 + (i % 5) * 0.14, X = ((((i * 7.31 - t * 0.55 * v + 0.5 * Math.sin(t * 0.7 + i) - cam.x * near) % (half * 2 + 2)) + (half * 2 + 2) * 2) % (half * 2 + 2)) - half - 1, Y = ((((i * 3.77 + t * v - cam.y * near) % (H * 2)) + H * 4) % (H * 2)) - H; pen.stroke(cam.x + X, cam.y + Y, i, 0.01, 0.05 + 0.05 * near * (i % 3 === 0 ? 1 : 0.6), C.white, 0.5 + 0.3 * near); }
      chalk.now(pen, 1, b, 0.014);
      for (const [x, y, rr, c, p] of glows) chalk.glow(x, y, rr, c, p * cast.lamps * (0.94 + 0.06 * noise(t * 5, x)));
      if (w.boss?.kind === 'plough' && !w.boss.won) { const q = w.boss, F = w.room.floor; if (q.state === 'wait') chalk.glow(q.dir < 0 ? w.room.cols + 0.5 : -0.5, F - 1.2, 3 + 3.5 * Math.max(0, Math.min(1, q.t)), [1, 0.75, 0.35], 0.75); else { chalk.glow(q.x + q.dir * 2.2, F - 1.2, 2, [1, 0.8, 0.4], 0.8); chalk.glow(q.x + q.dir * 5.8, F - 0.9, 4.6, [1, 0.72, 0.32], 0.42); chalk.glow(q.x - q.dir * 0.2, F - 2.6, 1.8, [1, 0.6, 0.2], 0.4); } chalk.glow(q.x - q.dir * 2.4, F - 5.2, 1.9, [1, 0.8, 0.25], 0.5 + 0.12 * Math.sin(t * 6)); }
      if (w.room.watch && w.seen > 0.05) for (const s of [-1, 1]) chalk.glow(cam.x + 1.2 * Math.sin(t * 0.23) + s * 0.95, cam.y - 5.35, 2.2, w.seen > 0.6 ? [1, 0.4, 0.15] : [1, 0.75, 0.2], 0.7 * w.seen);
      if (!calm && w.me.alive) chalk.glow(hare.b.x, hare.b.y - 0.7, 2.4, [1, 0.8, 0.55], 0.10);
    },
    /** Between two chapters: the letter alone on the black, with one more postmark. */
    card(n: number, k: number, t: number): void {
      chalk.begin({ x: 0, y: 0 }); pen.clear(); const b = Math.floor(t * 8), z = 4.4 + 0.12 * Math.min(1, k * 0.4), a = -0.05 + 0.008 * Math.sin(t), P = (u: number, v: number): Pt => [u * z * Math.cos(a) - v * z * Math.sin(a), -1.5 + u * z * Math.sin(a) + v * z * Math.cos(a)], seed = 1 + (b % 3), grow = Math.min(1, k * 1.6);
      pen.shape([P(-1, -0.62), P(1, -0.62), P(1, 0.62), P(-1, 0.62)], { fill: C.paper, much: 1.3 * grow, rub: 0.62 * grow, step: 0.13, edge: C.white, edgeWidth: 0.09, edgeLight: grow, seed, light: (x, y) => 0.75 + 0.12 * noise(x, y) }); pen.line(curve([P(-0.98, -0.6), P(-0.45, -0.18), P(0, 0.12), P(0.45, -0.18), P(0.98, -0.6)], false, 6), 0.07, C.wood, 0.55 * grow, 4); pen.lift();
      for (let i = 0; i < 2; i++) pen.line(Array.from({ length: 24 }, (_, j): Pt => P(-0.78 + j * 0.027 * (i ? 0.7 : 1), 0.30 + i * 0.14 + 0.025 * noise(j * 0.9, i + 3))), 0.055, C.rock, 0.8 * grow, i); pen.lift(); pen.shape(curve(oval(...P(0, 0.13), 0.5, 0.46, 0, 11).map(([x, y], i): Pt => [x + 0.05 * noise(i * 2, 1), y + 0.05 * noise(i * 2, 5)]), true, 4), { fill: C.red, much: 2 * grow, rub: 0.85 * grow, step: 0.08, edge: C.redEdge, edgeWidth: 0.05 });
      // one stamp a chapter; the new one lands
      for (let i = 0; i < n; i++) { const now = i === n - 1, f = now ? Math.max(0, Math.min(1, (k - 0.75) / 0.16)) : 1; if (f <= 0) continue; const [cx, cy] = P([0.72, 0.36, -0.62, -0.28][i], [-0.34, -0.40, -0.30, -0.42][i]), q = 0.62 * (now ? 2.2 - 1.2 * f : 1), th = THEMES[i], tilt = [0.2, -0.3, 0.12, -0.15][i]; for (const o of [q, q * 0.76]) { const c = oval(cx, cy, o, o, 0, 30); pen.line([...c, c[0]], 0.055, th.cold, 0.95 * f, i + o); } pen.lift(); const S = (u: number, v: number): Pt => [cx + (u * Math.cos(tilt) - v * Math.sin(tilt)) * q, cy + (u * Math.sin(tilt) + v * Math.cos(tilt)) * q];
        if (i === 0) for (const d of [-0.18, 0.02, 0.22]) pen.line([S(-0.45, d + 0.1), S(-0.15, d - 0.12), S(0.15, d + 0.1), S(0.45, d - 0.12)], 0.06, th.cold, 0.95 * f, d * 9); else if (i === 1) { pen.line([S(-0.4, 0.3), S(-0.12, -0.1), S(0.1, 0.05), S(0.35, -0.35)], 0.08, th.cold, 0.95 * f, 3); } else if (i === 2) { pen.line([S(0, -0.5), S(-0.32, 0.25), S(0.32, 0.25), S(0, -0.5)], 0.06, th.cold, 0.95 * f, 3); pen.line([S(0, 0.25), S(0, 0.48)], 0.08, th.cold, 0.95 * f, 4); } else for (const d of [-0.36, -0.12, 0.12, 0.36]) pen.line([S(d, -0.1), S(d, 0.25)], 0.09, th.cold, 0.95 * f, d * 9); pen.lift(); }
      chalk.now(pen, 1, b, 0.014); chalk.glow(0, -1.5, 9, [1, 0.8, 0.55], 0.10);
    },
    free(): void { for (const s of sheets) s.free(); play?.free(); line?.free(); }, trail,
  };
  /** Crust and powder: they come and go, so they are drawn with what moves. */
  function group(w: World, id: number, g: Group, t: number, cam: View, half: number): void {
    if (Math.abs(g.x - cam.x) > half + 8 || !g.cells.some(([a]) => Math.abs(a + 0.5 - cam.x) < half + 1)) return; const gone = w.gone.get(id), shake = w.shaky.get(id), born_ = grown.get(String(id)), k = String(id);
    let L = outlines.get(g); if (!L) { L = trace((x, y) => g.cells.some(([a, c]) => a === x && c === y), ...bounds(g)).map((l): Pt[] => { let o: Pt[] = l.flatMap(([x, y], i): Pt[] => { const n = l[(i + 1) % l.length]; return [[x, y], [(x + n[0]) / 2, (y + n[1]) / 2]]; }); if (g.kind === 'o') { for (let q = 0; q < 2; q++) { const n = o.length; o = o.map((_, i): Pt => { let x = 0, y = 0; for (let j = -1; j <= 1; j++) { const e = o[(i + j + n) % n]; x += e[0]; y += e[1]; } return [x / 3, y / 3]; }); } o = o.map(([x, y], i): Pt => { const d = Math.hypot(x - g.x, y - g.y) || 1, b = 0.10 * Math.abs(Math.sin(i * 1.57)); return [x + ((x - g.x) / d) * b, y + ((y - g.y) / d) * b]; }); } else o = o.map(([x, y], i): Pt => [x + 0.03 * noise(i, id), y + 0.03 * noise(i + 9, id)]); return o; }); outlines.set(g, L); }
    if (gone !== undefined) { if (g.kind === 'c') return; const f = gone < 0.6 ? 1 - gone / 0.6 : 0; for (const l of L) for (let i = 0; i < l.length; i += 2) pen.stroke(l[i][0], l[i][1], i, 0.05, 0.045 + 0.04 * f, C.snowBlue, 0.38 + 0.5 * f); pen.lift(); return; }
    const j = shake === undefined ? 0 : 0.05 + 0.05 * (1 - shake / 0.85), dx = j * Math.sin(t * 61 + id), dy = j * Math.sin(t * 53 + id * 2), z = born_ === undefined ? 1 : 0.75 + 0.25 * Math.min(1, born_ / 0.25), at = L.map((l) => l.map(([x, y]): Pt => [g.x + (x - g.x) * z + dx, g.y + (y - g.y) * z + dy]));
    if (g.kind === 'c') { pen.shape(at, { fill: CRUST, much: 0.9, rub: 0.55, step: 0.13, edge: CRUSTE, edgeWidth: 0.08, edgeLight: 1, halo: 0.05, seed: id + 2, dir: () => 0.75, light: (x, y) => 0.42 + 0.4 * Math.max(0, Math.sin((x + y) * 2.6)) }); for (const [a, c] of g.cells) { if ((a * 7 + c * 3) % 2) continue; pen.line([[a + 0.12, c + 0.25], [a + 0.42, c + 0.48], [a + 0.36, c + 0.72], [a + 0.75, c + 0.86]], 0.035, C.rockDark, 0.8, a); pen.line([[a + 0.42, c + 0.48], [a + 0.8, c + 0.30]], 0.03, C.rockDark, 0.7, a + 3); } pen.lift(); }
    else { pen.shape(at, { fill: C.snow, much: 0.85, rub: 0.22, step: 0.13, edge: C.white, edgeWidth: 0.07, halo: 0.05, seed: id + 5, dir: (x, y) => 2.2 * noise(x * 0.9, y * 0.9 + id), light: (x, y) => 0.5 + 0.45 * noise(x * 1.7, y * 1.7) - (y - g.y) * 0.16 }); for (let i = 0; i < g.cells.length; i++) { const [a, c] = g.cells[i]; pen.stroke(a + 0.5 + 0.4 * noise(i * 3, id) + dx * 3, c + 0.5 + 0.4 * noise(i * 5, id + 3), i, 0.02, 0.09, C.snowBlue, 0.9); if (shake !== undefined) { const q = (t * 2.4 + i * 0.37) % 1; pen.stroke(a + 0.5 + 0.45 * noise(i * 7, 2), g.y + 1.2 + q * 1.8, i, 0.02, 0.09 * (1 - q), C.white, 0.9); } } pen.lift(); }
    void k;
  }
  /** Wind is only seen by what it carries. */
  function winds(w: World, t: number, cam: View, half: number): void {
    const R = w.room, p = w.blow(); if (!R.air.some((l) => /[<>~]/.test(l))) return; const run = (windRun += (0.12 + p) * tick * 11);
    for (let y = 0; y < R.rows; y++) for (let x = Math.max(0, Math.floor(cam.x - half - 1)); x < Math.min(R.cols, cam.x + half + 1); x++) { const c = R.air[y][x]; if (c === '.') continue; for (let k = 0; k < 2; k++) { const s = (x * 7.13 + y * 3.71 + k * 0.53) % 1, u = (run * (0.8 + 0.4 * s) * 0.35 + s * 9 + x * 0.21 + y * 0.77) % 1, f = Math.sin(u * 3.14) * (0.28 + 0.62 * p); if (s > 0.62 && k) continue;
      if (c === '~') { const Y = y + 1 - u * 1.4, X = x + s + 0.12 * Math.sin(Y * 2 + t * 3); pen.line([[X, Y + 0.38 + 0.5 * p], [X + 0.07 * Math.sin(Y * 3 + t * 4), Y], [X + 0.12 * Math.sin(Y * 3 + t * 4 + 1), Y - 0.4 - 0.4 * p]], 0.045, C.white, f, x); } else { const d = c === '>' ? 1 : -1, X = d > 0 ? x + u * 1.4 : x + 1 - u * 1.4, Y = y + s + 0.10 * Math.sin(X * 1.3 + t * 2); pen.line([[X - d * (0.35 + 0.75 * p), Y + 0.05], [X, Y], [X + d * (0.35 + 0.5 * p), Y - 0.06 + (s > 0.4 ? 0 : 0.10)]], 0.045, C.white, f, y); } } } pen.lift();
  }
  /** As long as no blow has landed, the way is chalked: under the blade and up to the bell; or straight at her, once she is stuck. */
  function lesson(w: World, t: number): void {
    const q = w.boss!, F = w.room.floor, d = q.dir, on = 0.8 + 0.2 * Math.sin(t * 6), tip = (a: Pt, b: Pt, s: number) => { const g = Math.atan2(b[1] - a[1], b[0] - a[0]); for (const o of [2.55, -2.55]) pen.seg(b[0], b[1], b[0] + Math.cos(g + o) * s, b[1] + Math.sin(g + o) * s, 0.12, C.boxEdge, on); };
    if (q.kind === 'plough') {
      if (q.state === 'dazed') return; const bx = q.x - d * 2.4, by = F - 5.2, l: Pt[] = curve([[q.x + d * 6.2, F + 0.7], [q.x + d * 3.6, F + 1.7], [q.x + d * 0.4, F + 2.1], [q.x - d * 2.6, F + 1.5], [q.x - d * 3.7, F - 0.6], [q.x - d * 3.6, F - 2.6], [bx - d * 0.5, by + 1.5]], false, 6), m = Math.floor(t * 9) % 3;
      for (let i = 0; i + 1 < l.length; i++) if ((i + 3 - m) % 3) pen.seg(l[i][0], l[i][1], l[i + 1][0], l[i + 1][1], 0.13, C.boxEdge, on, i); tip(l[l.length - 2], l[l.length - 1], 0.55);
      const o = oval(bx, by - 0.1, 1.0 + 0.08 * Math.sin(t * 6), 1.0 + 0.08 * Math.sin(t * 6), 0, 22); pen.line([...o, o[0]], 0.09, C.boxEdge, on, 2); pen.lift();
    } else if (q.state === 'stuck') { for (const s of [-1, 1]) { const a: Pt = [q.x + s * 3.0, F + 1.7], b: Pt = [q.x + s * 1.35, F + 0.75]; pen.seg(a[0], a[1], b[0], b[1], 0.13, C.boxEdge, on); tip(a, b, 0.5); } pen.lift(); }
  }
  function hortense(w: World, t: number, boil: number): void {
    const q = w.boss!, dx = hare.b.x - q.x, dy = hare.b.y - 0.6 - q.y, l = Math.hypot(dx, dy) || 1, F = w.room.floor, talk = cast.speaks === 'hortense', base = { x: q.x, y: q.y, t, boil, look: [dx / l, dy / l] as Pt, talk };
    if (q.won) { const land = Math.abs(q.y - (F - 1.36)) < 0.25; owl(pen, { ...base, wing: land ? 0 : 0.9, beat: Math.sin(t * 13), eye: 0.75 + (Math.sin(t * 0.8) > 0.93 ? -0.7 : 0), angry: false, turn: 0 }); return; }
    const mark = q.state === 'mark', true_ = w.me.swim && q.feint <= 0;
    if (mark && q.t > 0.05) { const n = 9, k = Math.min(1, q.t / 0.3); for (let i = 1; i < n; i++) { const u = i / n; if (u > k) break; pen.stroke(q.x + (q.tx - q.x) * u, q.y + (q.ty - q.y) * u, Math.atan2(q.ty - q.y, q.tx - q.x), 0.16, 0.07, C.thorn, 0.9); } const o = oval(q.tx, Math.min(q.ty, F), 0.85 - 0.25 * k, 0.24, 0, 18); pen.line([...o, o[0]], 0.07, C.thorn, 0.95, 2); pen.lift(); }
    if (q.state === 'dive') { const a = Math.atan2(q.ty - q.fy, q.tx - q.fx); for (const o of [-0.45, 0, 0.45]) pen.seg(q.x - Math.cos(a) * 1.2 - Math.sin(a) * o, q.y - Math.sin(a) * 1.2 + Math.cos(a) * o, q.x - Math.cos(a) * 3.4 - Math.sin(a) * o, q.y - Math.sin(a) * 3.4 + Math.cos(a) * o, 0.07, C.white, 0.7); pen.lift(); owl(pen, { ...base, wing: 0.45, beat: 1, eye: 1, angry: true, turn: Math.max(-1.2, Math.min(1.2, (a - 1.5708) * -1 + (q.tx > q.fx ? 0.6 : -0.6))) }); return; }
    if (q.state === 'stuck') { owl(pen, { ...base, y: q.y - 0.75 + 0.05 * Math.sin(t * 30), wing: 0.55, beat: 0.8 * Math.sin(t * 27), eye: 0.15, angry: false, turn: 3.05 + 0.10 * Math.sin(t * 21) }); for (let i = 0; i < 9; i++) pen.stroke(q.x + (i - 4) * 0.24, F - 0.05 - 0.12 * Math.sin(i * 0.8), 0.1, 0.18, 0.2, C.white, 1); pen.lift(); return; }
    owl(pen, { ...base, x: q.x + (mark ? 0.04 * Math.sin(t * 60) : 0), wing: 1, beat: mark ? 1 : q.state === 'skim' ? 0.1 : Math.sin(t * (q.state === 'rise' ? 15 : 8)), eye: mark ? (true_ ? 0.55 : 0.9) : 1, angry: mark || q.hits > 0, turn: q.state === 'skim' ? q.dir * 0.35 : 0 });
  }
  /** The slope comes down: a white wall that rolls over itself. */
  function avalanche(w: World, t: number, cam: View, half: number): void {
    const X = w.slide, L = cam.x - half - 2; if (X < L - 1.5) return; const top = cam.y - 9, low = cam.y + 9, f = (y: number) => X - 0.8 + 0.55 * Math.sin(y * 0.9 + t * 7) + 0.7 * noise(y * 0.8 + t * 5, t * 1.3) - Math.max(0, (cam.y + 1 - y)) * 0.22, edge: Pt[] = []; for (let y = top; y <= low; y += 0.4) edge.push([f(y), y]);
    const roll = Math.floor(t * 12);
    pen.shape([[L, top], ...edge, [L, low]], { fill: C.snowBlue, much: 1, rub: 0.16, step: 0.3, seed: roll % 5, dir: (x, y) => 1.25 + 0.9 * Math.sin(x * 0.5 - t * 6) + 0.8 * noise(x * 0.35 + t * 3, y * 0.35), light: (x, y) => 0.55 + 0.75 * noise(x * 0.5 + t * 4, y * 0.5 - t * 2) - Math.max(0, X - x) * 0.045 });
    // rollers, each one a curl of strokes that turns as it falls
    for (let i = 0; i < 22; i++) {
      const lane = i % 3, k = (i * 0.618 + t * (0.55 + lane * 0.22)) % 1, y = top + 1 + k * 17, s = (0.7 + 0.8 * Math.abs(Math.sin(i * 2.3))) * (lane === 2 ? 1.3 : 1), x = f(y) - 0.15 - lane * 1.25 + 0.3 * Math.sin(i + t * 6), a0 = t * (7 - lane) + i;
      pen.shape(curve(oval(x, y, s, s * 0.94, a0, 8).map(([u, v], j): Pt => [u + 0.2 * noise(j * 3, i + roll), v + 0.16 * noise(j * 3 + 9, i + roll)]), true, 4), { fill: lane === 1 ? C.snow : C.white, much: 1.25, rub: 0.10, step: 0.15, seed: i + (roll % 3), dir: (a, b) => Math.atan2(b - y, a - x) + 1.95, light: (a, b) => { const d = Math.hypot(a - x, b - y) / s, g = Math.atan2(b - y, a - x) - a0; return d < 0.34 ? -1 : 0.52 + 0.55 * Math.sin(g + d * 5.5) + 0.25 * (a - x) / s; }, edge: C.white, edgeWidth: 0.09, edgeLight: lane === 2 ? 0.7 : 1 });
    }
    for (let i = 0; i < 26; i++) { const k = (i * 0.37 + t * 1.9) % 1, y = cam.y + 7 * noise(i * 3.3, Math.floor(i * 0.37 + t * 1.9)); pen.stroke(f(y) + k * 2.6, y - k * 1.4, i, 0.03, 0.18 * (1 - k), C.white, 0.95); } pen.lift(); void limb;
  }
}
export type Show = ReturnType<typeof createShow>;
