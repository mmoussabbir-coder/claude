// Turns the rules into a drawing: what stands, what moves, what the chalk leaves behind.
import type { Chalk, Sheet, View } from '../chalk/index.ts';
import { curve, limb, noise, oval, rng, type Pt } from '../chalk/hand.ts';
import { ink, PAPER, Pen, type Colour } from '../chalk/pen.ts';
import { drawGround } from '../chalk/ground.ts';
import { drawFar, drawSky, type Sun } from '../chalk/sky.ts';
import { C, fence, fir, flake, house, lantern, letter, mailbox, sign } from '../chalk/things.ts';
import { Hare, type Act } from '../hare/hare.ts';
import type { Event, Room, World } from '../sim/world.ts';

interface Bit { x: number; y: number; vx: number; vy: number; r: number; life: number; age: number; c: Colour; fall: number; a: number; long: number; home?: [number, number] }
interface Track { x: number; y: number; a: number; t: number }
const HIS = [ink('#d9a06a'), ink('#ffd9a8'), ink('#ff3f35'), ink('#ff3f35'), ink('#4a78d8'), ink('#fff0da')];
export type Glow = [number, number, number, Colour, number];

export function createShow(chalk: Chalk) {
  const hare = new Hare(), sky = new Pen(), pen = new Pen(), sun: Sun = { x: 7.2, y: -3.1, r: 1.35 }; let bits: Bit[] = [], tracks: Track[] = [], sheets: Sheet[] = [], play: Sheet | null = null, glows: Glow[] = [], boxT = new Map<string, number>(), got = new Map<string, { t: number; x: number; y: number }>();
  let beat = -1, skyBeat = -1, r = rng(5), born = 1, under = 0, tick = 1 / 60, room: Room | null = null; const trail: Pt[] = [];

  const bit = (x: number, y: number, vx: number, vy: number, rr: number, life: number, c: Colour, fall = 22, long = 0) => { if (bits.length > 460) bits.shift(); bits.push({ x, y, vx, vy, r: rr, life, age: 0, c, fall, a: r() * 6, long }); };
  function spray(x: number, y: number, dx: number, dy: number, n: number, v: number, wide: number, size: number, c = [C.white, C.snow, C.snowBlue]): void { const a = Math.atan2(dy, dx); for (let i = 0; i < n; i++) { const b = a + (r() - 0.5) * wide * (0.4 + r()), s = v * (0.25 + 0.9 * r()); bit(x + (r() - 0.5) * 0.7, y + (r() - 0.5) * 0.25, Math.cos(b) * s, Math.sin(b) * s, size * (0.4 + r() * r() * 1.5), 0.45 + r() * 0.65, c[Math.floor(r() * c.length)], 24 + r() * 14); } }

  function load(R: Room): void {
    for (const s of sheets) s.free(); play?.free(); sheets = drawFar(chalk, R.id.charCodeAt(0) * 3 + Number(R.id.split('-')[1] ?? 1), R.cols, R.rows - 4.6);
    room = R; bits = []; tracks = []; glows = []; boxT = new Map(); got = new Map(); const p = new Pen(), floorOf = (x: number, y: number) => { let j = Math.floor(y - 0.5); while (j < R.rows - 1 && '.^'.includes(R.map[j][Math.floor(x)] ?? '#')) j++; return j; };
    for (const d of R.decor) {
      const y = floorOf(d.x, d.y), s = d.x * 13 + d.n; if (d.kind === 'T') fir(p, d.x, y, 5.6 + ((d.n * 7) % 5) * 0.55, s); else if (d.kind === 't') fir(p, d.x, y, 2.3 + ((d.n * 5) % 4) * 0.35, s); else if (d.kind === 'g') fir(p, d.x, y, 2.6, s, 0, true);
      else if (d.kind === 'l') { lantern(p, d.x, y); glows.push([d.x, y - 2.95, 3.6, [1, 0.6, 0.2], 0.62]); } else if (d.kind === 'p') sign(p, d.x, y); else if (d.kind === 'q') sign(p, d.x, y, -1); else if (d.kind === 'f') fence(p, d.x, y, 5, d.n);
      else if (d.kind === 'H') { house(p, d.x, y, 2.45, { smoke: true, seed: d.n }); glows.push([d.x + 1.15, y - 1.3, 2.2, [1, 0.6, 0.2], 0.3], [d.x, y - 3.2, 1.7, [1, 0.6, 0.2], 0.26]); } else if (d.kind === 'h') { house(p, d.x, y, 1.55, { smoke: d.n % 2 === 1, seed: d.n + 5, tint: C.brown, tintEdge: C.brownEdge, door: false }); glows.push([d.x, y - 0.8, 2, [1, 0.6, 0.2], 0.3]); }
    }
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
      case 'flake': for (let i = 0; i < 18; i++) { const a = i * 0.349; bit(e.x, e.y, Math.cos(a) * 6.5, Math.sin(a) * 6.5, 0.05, 0.36, i % 2 ? C.ice : C.iceEdge, 0, 0.4); } break;
    }
  }
  const on = (e: Event): Colour[] => { const c = room?.map[Math.floor(e.y + 0.2)]?.[Math.floor(e.x)]; return c === 's' ? [C.white, C.snow, C.snowBlue] : c === '%' ? [C.ice, C.iceEdge] : [C.stone, C.earthEdge]; };

  function act(w: World, input: { x: number }): Act { const m = w.me; if (m.swim) return 'swim'; if (m.lunge > 0) return 'lunge'; if (m.ground) return Math.abs(m.vx) > 0.8 ? 'run' : 'stand'; if (m.wall && m.vy > 0.5 && Math.sign(input.x) === m.wall) return 'wall'; return m.vy < 1.5 ? 'rise' : 'fall'; }

  return {
    hare, event, load, sun,
    /** True once everything in sight is on the paper. */ ready: (n: number) => chalk.prepare(n),
    snap(w: World): void { Object.assign(hare.b, { x: w.me.x, y: w.me.y, vx: 0, vy: 0, face: w.me.face, act: 'stand' }); hare.whole = 1; born = 1; hare.snap(); tracks = []; under = 0; },
    step(w: World, x: number, y: number, input: { x: number }, dt: number, pose?: Act): void {
      tick = dt; const m = w.me, b = hare.b; b.x = x; b.y = y; b.vx = m.vx; b.vy = m.vy; b.face = m.face; b.act = pose ?? act(w, input); if (b.act === 'wall') b.face = m.wall as 1 | -1; b.walked = m.walked; hare.step(dt); born = Math.min(1, born + dt * 3.4); if (m.alive) hare.whole = born; hare.mood = w.room.slide && w.sliding ? 'worry' : 'calm';
      under += ((m.swim ? 1 : 0) - under) * (1 - Math.exp(-dt * 9)); for (const t of tracks) t.t += dt; while (tracks.length && tracks[0].t > 2.6) tracks.shift();
      if (m.swim && m.alive) { const cy = y - 0.33, l = tracks[tracks.length - 1]; if (!l || Math.hypot(l.x - x, l.y - cy) > 0.22) { tracks.push({ x, y: cy, a: Math.atan2(m.vy, m.vx), t: 0 }); if (w.cell(Math.floor(x), Math.floor(cy)) === 's' && r() < 0.6) spray(x - m.vx * 0.02, cy - m.vy * 0.02, -m.vx, -m.vy, 2, 3, 1.6, 0.07); } }
      for (const q of bits) { q.age += dt; if (q.home) { const k = q.age / q.life; q.x += (q.home[0] - q.x) * Math.min(1, k * k * 0.5 + dt * 5); q.y += (q.home[1] - q.y) * Math.min(1, k * k * 0.5 + dt * 5); continue; } q.vy += q.fall * dt; const d = Math.exp(-dt * (q.fall ? 1.4 : 5)); q.vx *= d; q.vy *= d; q.x += q.vx * dt; q.y += q.vy * dt; } bits = bits.filter((q) => q.age < q.life);
      boxT.forEach((v, k) => boxT.set(k, v + dt)); got.forEach((v) => { v.t += dt; });
    },
    get under() { return under; },
    draw(w: World, cam: View, t: number, calm: boolean): void {
      const b = Math.floor(t * 8), half = chalk.wide / 2; chalk.begin(cam);
      const sb = Math.floor(t * (calm ? 4 : 10)); if (sb !== skyBeat) { skyBeat = sb; drawSky(sky, sb / (calm ? 4 : 10), sun, half); chalk.heaven(sky, sb % 97); } else chalk.heaven(null, 0);
      chalk.glow(sun.x, sun.y, 8.5, [1, 0.42, 0.18], 0.26, 0); for (const s of sheets) chalk.draw(s); if (play) chalk.draw(play); pen.clear(); beat = b;
      // where he swam, the finger has wiped the chalk away; it comes back slowly
      for (const k of [0, 1]) for (let i = 1; i < tracks.length; i++) { const a = tracks[i - 1], q = tracks[i]; if (Math.hypot(a.x - q.x, a.y - q.y) > 1 || w.cell(Math.floor(q.x), Math.floor(q.y)) !== 's') continue; const f = Math.max(0, 1 - q.t / 2.6), h = (0.70 * f ** 0.6 + 0.06 * noise(i * 0.7, 3)) * (k ? 1 : 1.32); if (h < 0.08) continue; pen.seg(a.x, a.y, q.x, q.y, h, k ? PAPER : C.snowDeep, (k ? 0.97 : 0.8) * Math.min(1, f * 3), i); } pen.lift();
      for (const d of w.room.things) {
        if (Math.abs(d.x - cam.x) > half + 2) continue;
        if (d.kind === 'box') { const lit = w.at.x === d.x && w.at.y === d.y; mailbox(pen, d.x, d.y, lit ? Math.min(1, (boxT.get(d.id) ?? 1) * 5) : 0, boxT.get(d.id) ?? 9); }
        else if (d.kind === 'flake') { const gone = w.flakes.get(d.id); flake(pen, d.x, d.y + 0.08 * Math.sin(t * 2 + d.x), t * 0.5, gone === undefined ? 1.05 : gone < 0.3 ? 1.05 * (1 - gone / 0.3) : 0.3); }
        else { const g = got.get(d.id); if (w.taken.has(d.id) && !g) continue; if (!g || !w.carrying.includes(d.id) && !w.taken.has(d.id)) { if (g) got.delete(d.id); letter(pen, d.x, d.y + 0.12 * Math.sin(t * 2.4), 0.16 * Math.sin(t * 1.7)); continue; }
          // it follows him, then slips into the bag
          if (w.taken.has(d.id)) { const k = 1 - Math.exp(-13 * tick); g.x += (hare.b.x - g.x) * k; g.y += (hare.b.y - 0.5 - g.y) * k; const s = Math.hypot(g.x - hare.b.x, g.y - hare.b.y + 0.5); if (s < 0.2) { got.delete(d.id); for (let i = 0; i < 10; i++) { const a = i * 0.63; bit(g.x, g.y, Math.cos(a) * 4, Math.sin(a) * 4, 0.05, 0.35, C.paper, 0, 0.3); } continue; } } else { const k = 1 - Math.exp(-6.5 * tick); g.x += (hare.b.x - hare.b.face * 1.0 - g.x) * k; g.y += (hare.b.y - 1.6 + 0.1 * Math.sin(t * 4) - g.y) * k; } letter(pen, g.x, g.y, 0.2 * Math.sin(t * 5), 0.72); }
      }
      hare.draw(pen, b);
      if (w.me.alive) { const s = w.me; if (s.swim) { /* a little snow passes in front of him */ for (let i = 0; i < 5; i++) { const a = noise(i * 7.1, b * 0.5) * 3, d = 0.25 + 0.3 * Math.abs(noise(i, b)); pen.stroke(s.x + Math.cos(a) * d, s.y - 0.33 + Math.sin(a) * d, Math.atan2(s.vy, s.vx), 0.12, 0.07, i % 2 ? C.white : C.snowBlue, 0.8); } pen.lift(); } }
      for (const q of bits) { const f = 1 - q.age / q.life, s = q.r * (q.home ? 1 : Math.min(1, f * 1.6)); if (q.long) pen.stroke(q.x, q.y, Math.atan2(q.vy, q.vx), q.long * f * 0.5, s * 1.5, q.c, 0.9 * f); else pen.stroke(q.x, q.y, q.a, s * 0.7, s * 2, q.c, 0.95); } pen.lift();
      if (w.room.slide) avalanche(w, t, cam, half);
      // it snows, slowly, everywhere
      const H = 9; for (let i = 0; i < 120; i++) { const v = 0.55 + (i % 7) * 0.16, near = 0.55 + (i % 5) * 0.14, X = ((((i * 7.31 - t * 0.55 * v + 0.5 * Math.sin(t * 0.7 + i) - cam.x * near) % (half * 2 + 2)) + (half * 2 + 2) * 2) % (half * 2 + 2)) - half - 1, Y = ((((i * 3.77 + t * v - cam.y * near) % (H * 2)) + H * 4) % (H * 2)) - H; pen.stroke(cam.x + X, cam.y + Y, i, 0.01, 0.05 + 0.05 * near * (i % 3 === 0 ? 1 : 0.6), C.white, 0.5 + 0.3 * near); }
      chalk.now(pen, 1, b, 0.014);
      for (const [x, y, rr, c, p] of glows) chalk.glow(x, y, rr, c, p * (0.94 + 0.06 * noise(t * 5, x)));
      if (!calm && w.me.alive) chalk.glow(hare.b.x, hare.b.y - 0.7, 2.4, [1, 0.8, 0.55], 0.10);
    },
    free(): void { for (const s of sheets) s.free(); play?.free(); }, trail,
  };
  /** The slope comes down: a white wall that rolls over itself. */
  function avalanche(w: World, t: number, cam: View, half: number): void {
    const X = w.slide, L = cam.x - half - 2; if (X < L - 1.5) return; const top = cam.y - 9, low = cam.y + 9, f = (y: number) => X - 0.8 + 0.55 * Math.sin(y * 0.9 + t * 7) + 0.7 * noise(y * 0.8 + t * 5, t * 1.3) - Math.max(0, (cam.y + 1 - y)) * 0.22, edge: Pt[] = []; for (let y = top; y <= low; y += 0.4) edge.push([f(y), y]);
    const roll = Math.floor(t * 12);
    pen.shape([[L, top], ...edge, [L, low]], { fill: C.snowBlue, much: 1, rub: 0.16, step: 0.3, seed: roll % 5, dir: (x, y) => 1.25 + 0.9 * Math.sin(x * 0.5 - t * 6) + 0.8 * noise(x * 0.35 + t * 3, y * 0.35), light: (x, y) => 0.55 + 0.75 * noise(x * 0.5 + t * 4, y * 0.5 - t * 2) - Math.max(0, X - x) * 0.045 });
    // rollers, each one a curl of strokes that turns as it falls
    for (let i = 0; i < 22; i++) {
      const lane = i % 3, k = (i * 0.618 + t * (0.55 + lane * 0.22)) % 1, y = top + 1 + k * 17, s = (0.7 + 0.8 * Math.abs(Math.sin(i * 2.3))) * (lane === 2 ? 1.3 : 1), x = f(y) - 0.15 - lane * 1.25 + 0.3 * Math.sin(i + t * 6), a0 = t * (7 - lane) + i;
      pen.shape(curve(oval(x, y, s, s * 0.94, a0, 8).map(([u, v], j): Pt => [u + 0.2 * noise(j * 3, i + roll), v + 0.16 * noise(j * 3 + 9, i + roll)]), true, 4), { fill: lane === 1 ? C.snow : C.white, much: 1.25, rub: 0.10, step: 0.15, seed: i + (roll % 3), dir: (a, b) => Math.atan2(b - y, a - x) + 1.95, light: (a, b) => { const d = Math.hypot(a - x, b - y) / s, g = Math.atan2(b - y, a - x) - a0; return 0.52 + 0.55 * Math.sin(g + d * 5.5) + 0.25 * (a - x) / s; }, edge: C.white, edgeWidth: 0.09, edgeLight: lane === 2 ? 0.7 : 1 });
    }
    for (let i = 0; i < 26; i++) { const k = (i * 0.37 + t * 1.9) % 1, y = cam.y + 7 * noise(i * 3.3, Math.floor(i * 0.37 + t * 1.9)); pen.stroke(f(y) + k * 2.6, y - k * 1.4, i, 0.03, 0.18 * (1 - k), C.white, 0.95); } pen.lift(); void limb;
  }
}
export type Show = ReturnType<typeof createShow>;
