// Léon, last postman of the valley. A body with weight: every joint has somewhere it wants to be, and takes a little time to get there.
import { curve, limb, noise, oval, type Pt } from '../chalk/hand.ts';
import { ink, type Colour, type Look, type Pen } from '../chalk/pen.ts';
import { C } from '../chalk/things.ts';

const DRY = [ink('#d9a06a'), ink('#ffd9a8'), ink('#8f5f40'), ink('#bd8a60')]; let [FUR, FURE, BACK, BACKE] = DRY;
const PALE = ink('#fff0da'), PINK = ink('#ff9a8c'), PINKE = ink('#ffc2b8'), CAP = ink('#3f6bd0'), CAPE = ink('#9cc0ff'), BAG = ink('#b8682f'), BAGE = ink('#f0a868'), NIGHT = ink('#0c0e16'), GOLD = ink('#ffd95a');
export type Act = 'stand' | 'run' | 'rise' | 'fall' | 'wall' | 'swim' | 'lunge' | 'sit' | 'read' | 'wave';
export interface Body { x: number; y: number; vx: number; vy: number; face: 1 | -1; act: Act; walked: number; still: number; /** In water: 1 under it, 2 with his head out. */ water?: 0 | 1 | 2; /** How wet his fur still is, how cold he is: 0 to 1. */ wet?: number; cold?: number }
/** Everything a pose is made of. Angles in radians, 0 upright, forward positive. */
interface Pose { lean: number; hipX: number; hipY: number; nod: number; f0x: number; f0y: number; f0a: number; f1x: number; f1y: number; f1a: number; h0x: number; h0y: number; h1x: number; h1y: number; turn: number; ear: number; round: number }
const REST: Pose = { lean: 0.04, hipX: -0.03, hipY: -0.47, nod: 0, f0x: -0.10, f0y: 0, f0a: 0, f1x: 0.11, f1y: 0, f1a: 0, h0x: -0.10, h0y: 0.33, h1x: 0.12, h1y: 0.33, turn: 0, ear: 0, round: 0 };
const KEYS = Object.keys(REST) as (keyof Pose)[];

export class Hare {
  private damp = 0;
  private p: Pose = { ...REST }; private t = 0; private sq = 0; private sv = 0; private ear = [0, 0, 0, 0]; private ev = [0, 0, 0, 0]; private rope: [number, number, number, number][][] = [[], []];
  private blink = 2; private look = 0; private lookGoal = 0; private lastVx = 0; private lastVy = 0; private flip = 1; b: Body = { x: 0, y: 0, vx: 0, vy: 0, face: 1, act: 'stand', walked: 0, still: 0 };
  /** 1 whole, 0 only dust: how much of him the chalk has drawn. */ whole = 1; /** A letter held in his paw. */ letter = false; mood: 'calm' | 'worry' | 'glad' | 'sad' = 'calm';

  /** Landing, bursting: the body is pressed or pulled, then settles. */
  push(v: number): void { this.sv += v; }
  snap(): void { this.rope = [[], []]; this.ear.fill(0); this.ev.fill(0); this.sq = this.sv = 0; this.p = this.goal(); this.flip = this.b.face; }

  private goal(): Pose {
    const b = this.b, t = this.t, v = Math.abs(b.vx), q: Pose = { ...REST };
    if (b.act === 'run') {
      const k = Math.min(1, v / 9), a = (b.walked / 2.75) * 6.28318, A = 0.46 * k, down = 0.335;
      // the foot on the ground stays where it is while the body goes over it; the other one swings forward in the air
      const foot = (o: number): [number, number, number] => { const u = (((b.walked / 2.75 + o) % 1) + 1) % 1; if (u < down) { const w = u / down; return [A * (1 - 2 * w) - 0.05, 0, w < 0.25 ? -0.3 * k * (1 - w * 4) : w > 0.6 ? 0.9 * k * (w - 0.6) : 0]; } const w = (u - down) / (1 - down); return [-A * Math.cos(w * 3.14159) - 0.05, -0.34 * k * Math.sin(w * 3.14159) ** 0.8, k * (1.0 * (1 - w) ** 1.5 - 0.3 * w)]; };
      const F0 = foot(0), F1 = foot(0.5), near = F0[0] + 0.05; q.lean = 0.12 + 0.30 * k; q.hipX = -0.06; q.hipY = -0.47 - 0.055 * Math.abs(Math.sin(a)) * k + 0.03 * k; [q.f0x, q.f0y, q.f0a] = F0; [q.f1x, q.f1y, q.f1a] = F1; q.h0x = -0.65 * near; q.h0y = 0.22 + 0.22 * near; q.h1x = 0.65 * near; q.h1y = 0.22 - 0.22 * near; q.nod = -0.16 * k + 0.05 * Math.sin(a * 2); q.ear = -0.95 * k + 0.12 * Math.sin(a * 2);
    } else if (b.act === 'rise') { const k = Math.min(1, v / 9); Object.assign(q, { lean: 0.18 + 0.5 * k, hipY: -0.56, hipX: -0.10 * k, f0x: -0.36 - 0.22 * k, f0y: -0.05 - 0.16 * k, f0a: 1.15, f1x: 0.02 - 0.30 * k, f1y: -0.02 - 0.05 * k, f1a: 0.95, h0x: 0.34, h0y: -0.02, h1x: 0.42, h1y: 0.06, nod: -0.22 - 0.25 * k, ear: -0.85 - 0.25 * k }); }
    else if (b.act === 'fall') { const k = Math.min(1, v / 9); Object.assign(q, { lean: 0.05 + 0.18 * k, hipY: -0.54, f0x: -0.24, f0y: -0.17, f0a: 0.3, f1x: 0.24, f1y: -0.14, f1a: -0.25, h0x: -0.30, h0y: -0.12, h1x: 0.36, h1y: -0.14, nod: 0.14, ear: 0.55 }); }
    else if (b.act === 'wall') Object.assign(q, { lean: -0.10, hipX: 0.02, hipY: -0.50, f0x: 0.22, f0y: -0.10, f0a: -1.2, f1x: 0.24, f1y: -0.34, f1a: -1.2, h0x: 0.26, h0y: -0.12, h1x: 0.27, h1y: 0.10, nod: -0.2, ear: 0.3 });
    else if (b.act === 'swim' && b.water === 2) { const a = t * 7.5, s = Math.sin(a), c = Math.cos(a), k = Math.min(1, v / 6); Object.assign(q, { lean: 0.30 + 0.5 * k, hipX: -0.10 - 0.12 * k, hipY: -0.44, f0x: -0.20 - 0.2 * k + 0.16 * s, f0y: 0.02 + 0.06 * c, f0a: 0.9, f1x: -0.12 - 0.2 * k - 0.16 * s, f1y: 0.02 - 0.06 * c, f1a: 0.9, h0x: 0.27 + 0.10 * c, h0y: 0.06 + 0.07 * s, h1x: 0.27 - 0.10 * c, h1y: 0.06 - 0.07 * s, nod: -0.28 - 0.42 * k + 0.04 * Math.sin(t * 2.1), ear: -0.75 + 0.05 * s }); }
    // under water he pulls himself along like a frog: arms and legs gather, then one long stroke and he glides
    else if (b.act === 'swim' && b.water) { const a = (t * (1.1 + 0.05 * Math.min(16, Math.hypot(b.vx, b.vy)))) % 1, g = a < 0.42 ? 0.5 - 0.5 * Math.cos((a / 0.42) * 3.14159) : 0.5 + 0.5 * Math.cos(((a - 0.42) / 0.58) * 3.14159), l = Math.atan2(b.vy, Math.abs(b.vx) < 0.01 ? 0.01 : Math.abs(b.vx)); Object.assign(q, { lean: 1.30 - 0.10 * g, hipX: -0.24, hipY: -0.60, f0x: -0.86 + 0.44 * g, f0y: -0.62 + 0.30 * g, f0a: 1.5 - 0.7 * g, f1x: -0.84 + 0.40 * g, f1y: -0.54 - 0.12 * g, f1a: 1.5 + 0.4 * g, h0x: 0.44 - 0.56 * g, h0y: -0.12 + 0.36 * g, h1x: 0.48 - 0.50 * g, h1y: -0.10 - 0.20 * g, nod: -1.12, turn: l, ear: -1.5 + 0.16 * Math.sin(t * 5) }); }
    else if (b.act === 'swim' || b.act === 'lunge') { const k = b.act === 'swim' ? Math.sin(t * 21) : 0, l = Math.atan2(b.vy, Math.abs(b.vx) < 0.01 ? 0.01 : Math.abs(b.vx)); Object.assign(q, { lean: 1.35, hipX: -0.24, hipY: -0.60, f0x: -0.80, f0y: -0.60 + 0.15 * k, f0a: 1.5, f1x: -0.76, f1y: -0.54 - 0.15 * k, f1a: 1.5, h0x: 0.42, h0y: -0.22, h1x: 0.46, h1y: -0.10, nod: -1.22, turn: l, ear: -1.35 }); }
    else if (b.act === 'sit') Object.assign(q, { lean: 0.16, hipY: -0.17, hipX: -0.12, f0x: 0.30, f0y: 0, f1x: 0.40, f1y: 0, f0a: -0.5, f1a: -0.5, h0x: 0.16, h0y: 0.28, h1x: 0.22, h1y: 0.30, nod: 0.10, ear: -0.25 });
    else { const s = Math.sin(t * 2.1); q.hipY += 0.010 * s; q.nod = 0.03 * s + 0.10 * this.look; q.ear = -0.05 + 0.03 * s; q.h0y += 0.008 * s; if (b.act === 'read') Object.assign(q, { h0x: 0.24, h0y: 0.10, h1x: 0.29, h1y: 0.12, nod: 0.26 }); if (b.act === 'wave') Object.assign(q, { h1x: 0.26 + 0.09 * Math.sin(t * 13), h1y: -0.40, nod: -0.1 }); }
    // wet ears hang; cold makes him small
    const wet = b.water ? 0 : b.wet ?? 0, cold = b.act === 'stand' || b.act === 'run' ? Math.max(0, ((b.cold ?? 0) - 0.3) / 0.7) : 0; if (wet && (b.act === 'stand' || b.act === 'run' || b.act === 'fall')) q.ear += (-1.75 - q.ear) * 0.75 * wet;
    if (cold) { const j = 0.022 * cold * Math.sin(t * 62); q.lean += 0.16 * cold + j; q.hipX += j; q.hipY += 0.05 * cold; q.nod += 0.10 * cold - j * 2; q.ear -= 0.55 * cold; if (b.act === 'stand') { q.h0x += (0.17 - q.h0x) * cold; q.h0y += (0.13 - q.h0y) * cold; q.h1x += (0.10 - q.h1x) * cold; q.h1y += (0.19 - q.h1y) * cold; } }
    return q;
  }

  step(dt: number): void {
    const b = this.b; this.t += dt; const g = this.goal(), quick = b.act === 'run' ? 34 : b.act === 'swim' || b.act === 'lunge' ? 30 : b.act === 'stand' || b.act === 'sit' ? 15 : 24, k = 1 - Math.exp(-quick * dt); for (const n of KEYS) this.p[n] += (g[n] - this.p[n]) * k;
    this.flip += (b.face - this.flip) * (1 - Math.exp(-30 * dt));
    // squash and stretch: a spring
    for (let i = 0; i < 2; i++) { const h = dt / 2; this.sv += (-this.sq * 520 - this.sv * 26) * h; this.sq += this.sv * h; } this.sq = Math.max(-0.3, Math.min(0.34, this.sq));
    // ears are dragged by speed, and shaken by every change of it
    const ax = (b.vx - this.lastVx) * b.face, ay = b.vy - this.lastVy; this.lastVx = b.vx; this.lastVy = b.vy;
    for (let i = 0; i < 4; i++) { const tip = i % 2, goal = tip ? this.ear[i - 1] * 0.55 : 0, stiff = tip ? 120 : 210, damp = tip ? 9 : 13; this.ev[i] += ((goal - this.ear[i]) * stiff - this.ev[i] * damp) * dt - ax * (tip ? 0.55 : 0.35) * (i < 2 ? 1 : 0.85) + ay * (tip ? 0.30 : 0.18) * (i < 2 ? 1 : 0.9); this.ear[i] = Math.max(-1.2, Math.min(1.2, this.ear[i] + this.ev[i] * dt)); }
    this.blink -= dt; if (this.blink < -0.12) this.blink = 1.4 + 3.4 * Math.abs(noise(this.t * 3, 7)); if (b.act === 'stand') { if (Math.abs(noise(Math.floor(this.t * 0.6), 4)) > 0.5) this.lookGoal = noise(Math.floor(this.t * 0.6), 9) * 2; else this.lookGoal = 0; } else this.lookGoal = 0; this.look += (this.lookGoal - this.look) * (1 - Math.exp(-7 * dt));
    this.scarf(dt);
  }
  private place(): (u: number, v: number) => Pt { const p = this.p, b = this.b, s = Math.sin(p.turn), c = Math.cos(p.turn), sx = this.flip * (1 - this.sq * 0.62), sy = 1 + this.sq, low = b.act === 'swim' ? 0.33 : 0.62; return (u, v) => { const y = v + 0.62, X = u * c - y * s, Y = u * s + y * c; return [b.x + X * sx, b.y + (b.act === 'swim' ? -low : 0) + (b.act === 'swim' ? Y * sy : (Y - 0.62) * sy)]; }; }
  private joints() { const p = this.p, s = Math.sin(p.lean), c = Math.cos(p.lean), hip: Pt = [p.hipX, p.hipY], chest: Pt = [hip[0] + s * 0.36, hip[1] - c * 0.36], head: Pt = [chest[0] + Math.sin(p.lean * 0.8) * 0.33 + 0.035, chest[1] - Math.cos(p.lean * 0.8) * 0.33]; return { hip, chest, head, tilt: p.lean * 0.9 + p.nod }; }

  private scarf(dt: number): void {
    const P = this.place(), j = this.joints(), a = P(j.chest[0] - 0.10, j.chest[1] - 0.12), b = this.b, n = Math.max(1, Math.round(dt / 0.008)), h = Math.min(0.012, dt / n), seg = 0.135;
    this.rope.forEach((r, z) => {
      const len = z ? 6 : 8; if (r.length !== len) { r.length = 0; for (let i = 0; i < len; i++) r.push([a[0] - b.face * i * seg * 0.7, a[1] + i * seg * 0.6, 0, 0]); for (const q of r) { q[2] = q[0]; q[3] = q[1]; } }
      if (Math.hypot(r[0][0] - a[0], r[0][1] - a[1]) > 3) { const dx = a[0] - r[0][0], dy = a[1] - r[0][1]; for (const q of r) { q[0] += dx; q[1] += dy; q[2] += dx; q[3] += dy; } }
      for (let m = 0; m < n; m++) {
        r[0][0] = a[0]; r[0][1] = a[1] + z * 0.03; const wind = -b.vx * 1.6 - b.face * 1.1, gust = 9 * noise(this.t * 2.6 + z * 5, z);
        for (let i = 1; i < len; i++) { const q = r[i], vx = (q[0] - q[2]) * 0.955, vy = (q[1] - q[3]) * 0.955; q[2] = q[0]; q[3] = q[1]; const f = Math.sin(this.t * 11 - i * 0.95 + z) * Math.min(13, 1.5 + Math.abs(b.vx) * 1.5); q[0] += vx + (wind + gust * 0.4) * h * h * 4; q[1] += vy + ((b.act === 'swim' ? 0 : 15) + f + gust * 0.5 - b.vy * 0.55) * h * h * 1.7; }
        for (let e = 0; e < 5; e++) for (let i = 1; i < len; i++) { const p = r[i - 1], q = r[i], dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1e-4, k = (d - seg) / d; if (i > 1) { p[0] += dx * k * 0.5; p[1] += dy * k * 0.5; q[0] -= dx * k * 0.5; q[1] -= dy * k * 0.5; } else { q[0] -= dx * k; q[1] -= dy * k; } }
        if (b.act === 'stand' || b.act === 'run' || b.act === 'sit') for (const q of r) if (q[1] > b.y - 0.03) { q[1] = b.y - 0.03; q[2] += (q[0] - q[2]) * 0.4; }
      }
    });
  }

  draw(pen: Pen, boil: number): void {
    if (this.whole <= 0.01) return; const damp = this.b.water ? 1 : this.b.wet ?? 0; if (Math.abs(damp - this.damp) > 0.08 || (damp === 0) !== (this.damp === 0)) { this.damp = damp; const d = (c: Colour, k: number): Colour => [c[0] * (1 - 0.30 * k * damp), c[1] * (1 - 0.22 * k * damp), c[2] * (1 - 0.05 * k * damp)]; [FUR, FURE, BACK, BACKE] = DRY.map((c, i) => d(c, i % 2 ? 0.45 : 1)) as Colour[]; }
    const P = this.place(), p = this.p, b = this.b, { hip, chest, head, tilt } = this.joints(), W = this.whole, M = (q: readonly Pt[]): Pt[] => q.map(([u, v]) => P(u, v)), seed = 1 + (boil % 4), dirOf = (a: Pt, c: Pt) => { const m = P(...a), n = P(...c), d = Math.atan2(n[1] - m[1], n[0] - m[0]); return () => d; };
    const put = (q: Pt[], fill: Colour, edge: Colour, o: Partial<Look> = {}) => pen.shape(q, { fill, edge, much: 1.45 * W, rub: 0.5 * W, step: 0.05, edgeWidth: 0.034, edgeLight: 0.95 * W, light: () => 0.72, seed, halo: 0.045, ...o });
    const leg = (fx: number, fy: number, fa: number, near: boolean) => {
      const h: Pt = [hip[0] + (near ? 0.03 : -0.02), hip[1] + 0.02], an: Pt = [fx - 0.10 * Math.cos(fa), fy - 0.085 + 0.10 * Math.sin(-fa)], dx = an[0] - h[0], dy = an[1] - h[1], d = Math.min(0.545, Math.hypot(dx, dy) || 0.01), l = 0.28, bend = Math.sqrt(Math.max(0, l * l - (d * d) / 4)), ux = dx / (Math.hypot(dx, dy) || 1), uy = dy / (Math.hypot(dx, dy) || 1), kn: Pt = [h[0] + ux * d * 0.5 + uy * bend * 0.9, h[1] + uy * d * 0.5 - ux * bend * 0.9], end: Pt = [h[0] + ux * d, h[1] + uy * d];
      put(M(limb([h, kn, end], (t) => 0.165 * (1 - t) ** 1.2 + 0.058, 5)), near ? FUR : BACK, near ? FURE : BACKE, { dir: dirOf(h, end), light: () => (near ? 0.75 : 0.5) });
      const toe: Pt = [end[0] + Math.cos(fa) * 0.27, end[1] + 0.035 + Math.sin(fa) * 0.27], heel: Pt = [end[0] - Math.cos(fa) * 0.07, end[1] + 0.03 - Math.sin(fa) * 0.07]; put(M(limb([heel, [(heel[0] + toe[0]) / 2, (heel[1] + toe[1]) / 2 - 0.012], toe], (t) => 0.056 + 0.012 * Math.sin(t * 3.14), 4)), near ? PALE : BACKE, near ? PALE : BACKE, { dir: dirOf(heel, toe), step: 0.045, light: () => (near ? 0.8 : 0.45) });
    };
    const arm = (hx: number, hy: number, near: boolean) => { const s: Pt = [chest[0] + (near ? 0.0 : 0.07), chest[1] + 0.0], e: Pt = [s[0] + hx, s[1] + hy], m: Pt = [(s[0] + e[0]) / 2 - 0.09 * (hy > 0 ? 1 : -0.4), (s[1] + e[1]) / 2 + 0.065]; put(M(limb([s, m, e], (t) => 0.088 - 0.028 * t, 5)), near ? FUR : BACK, near ? FURE : BACKE, { dir: dirOf(s, e), light: () => (near ? 0.75 : 0.5) }); put(M(oval(e[0], e[1], 0.066, 0.06)), near ? PALE : BACKE, near ? PALE : BACKE, { step: 0.04, halo: 0 }); return e; };
    const ct = Math.cos(tilt), st = Math.sin(tilt), hd = (u: number, v: number): Pt => [head[0] + u * ct - v * st, head[1] + u * st + v * ct], HM = (q: readonly Pt[]): Pt[] => q.map(([u, v]) => P(...hd(u, v)));
    const ear = (i: 0 | 1, near: boolean) => {
      const a = -0.18 + p.ear + this.ear[i * 2] + (near ? -0.14 : 0.16) + (b.act === 'stand' && !near ? 0.10 * Math.sin(this.t * 1.3) : 0), c = a + this.ear[i * 2 + 1] * 0.9 + (near ? -0.10 : 0.05), r: Pt = [near ? -0.07 : 0.015, -0.17], m: Pt = [r[0] + Math.sin(a) * 0.33, r[1] - Math.cos(a) * 0.33], e: Pt = [m[0] + Math.sin(c) * 0.33, m[1] - Math.cos(c) * 0.33];
      put(HM(limb([r, m, e], (t) => 0.035 + 0.075 * Math.sin(3.14 * Math.min(1, t * 0.93 + 0.08)), 5)), near ? FUR : BACK, near ? FURE : BACKE, { dir: dirOf(hd(...r), hd(...e)), light: () => (near ? 0.75 : 0.5) }); if (near) put(HM(limb([[r[0] + (m[0] - r[0]) * 0.35, r[1] + (m[1] - r[1]) * 0.35], m, [m[0] + (e[0] - m[0]) * 0.72, m[1] + (e[1] - m[1]) * 0.72]], (t) => 0.012 + 0.036 * Math.sin(3.14 * Math.min(1, t + 0.05)), 4)), PINK, PINKE, { step: 0.035, edgeWidth: 0.012, halo: 0 });
    };
    const tail = (z: 0 | 1) => { const r = this.rope[z]; if (r.length < 3) return; const q = r.map((s): Pt => [s[0], s[1]]); put(limb(q, (t) => 0.05 + 0.035 * t, 3), z ? C.redDark : C.red, z ? C.red : C.redEdge, { step: 0.05, much: (z ? 1.6 : 2.2) * W, rub: (z ? 0.55 : 0.8) * W, light: (x, y) => 0.7 + 0.2 * Math.sin((x + y) * 9), dir: () => 1.4 }); if (!z) { const n = q.length - 1, a = q[n], c = q[n - 1], d = Math.atan2(a[1] - c[1], a[0] - c[0]); for (const o of [-0.6, 0, 0.6]) pen.seg(a[0] + Math.cos(d + 1.57) * 0.08 * o, a[1] + Math.sin(d + 1.57) * 0.08 * o, a[0] + Math.cos(d + o * 0.5) * 0.2, a[1] + Math.sin(d + o * 0.5) * 0.2, 0.034, C.red, 0.95 * W); pen.lift(); } };

    // far side first
    ear(1, false); tail(1); arm(p.h1x, p.h1y, false); leg(p.f1x, p.f1y, p.f1a, false);
    const s = Math.sin(p.lean), c = Math.cos(p.lean), T = (u: number, v: number): Pt => [hip[0] + u * c - v * s, hip[1] + u * s + v * c]; // the trunk's own frame: v up is negative
    put(M(curve([T(-0.18, 0.02), T(-0.29, 0.0), T(-0.32, 0.09), T(-0.25, 0.16), T(-0.15, 0.12)], true, 4)), PALE, PALE, { step: 0.045, light: () => 0.8 });
    put(M(curve([T(0.02, -0.47), T(-0.13, -0.36), T(-0.21, -0.14), T(-0.20, 0.08), T(-0.06, 0.17), T(0.11, 0.15), T(0.19, 0.0), T(0.18, -0.20), T(0.13, -0.40)], true, 5)), FUR, FURE, { dir: dirOf(hip, chest), light: () => 0.7 });
    put(M(curve([T(0.09, -0.38), T(0.05, -0.18), T(0.07, 0.05), T(0.13, 0.12), T(0.19, -0.01), T(0.18, -0.20), T(0.14, -0.38)], true, 4)), PALE, PALE, { step: 0.04, edgeWidth: 0.018, halo: 0, light: () => 0.85 });
    leg(p.f0x, p.f0y, p.f0a, true);
    // strap, letter, bag
    pen.line(M([T(0.12, -0.38), T(0.0, -0.22), T(-0.13, -0.04)]), 0.05, BAG, 0.95 * W, 5, false, 0.2); pen.lift();
    const sway = this.ear[0] * 0.25 - p.lean * 0.5, bg = (u: number, v: number): Pt => { const a = p.lean + sway, x = -0.13, y = -0.05; return T(x + u * Math.cos(a - p.lean) - v * Math.sin(a - p.lean), y + u * Math.sin(a - p.lean) + v * Math.cos(a - p.lean)); };
    put(M([bg(-0.09, -0.09), bg(0.13, -0.07), bg(0.12, 0.08), bg(-0.10, 0.06)]), PALE, PALE, { step: 0.04, edgeWidth: 0.02, halo: 0 }); put(M(oval(...bg(0.03, -0.04), 0.026)), C.red, C.red, { step: 0.03, edgeWidth: 0.008, halo: 0, rub: W });
    put(M(curve([bg(-0.16, 0.0), bg(0.17, 0.0), bg(0.16, 0.19), bg(-0.15, 0.19)], true, 4)), BAG, BAGE, { step: 0.045, edgeWidth: 0.028 }); pen.line(M([bg(-0.15, 0.07), bg(0.0, 0.12), bg(0.16, 0.07)]), 0.02, BAGE, 0.9 * W, 2); pen.lift(); put(M(oval(...bg(0.0, 0.12), 0.022)), GOLD, GOLD, { step: 0.03, edgeWidth: 0.006, halo: 0, rub: W });
    tail(0); const paw = arm(p.h0x, p.h0y, true);
    if (this.letter) { const a = -0.2, L = (u: number, v: number): Pt => [paw[0] + 0.07 + u * Math.cos(a) - v * Math.sin(a), paw[1] - 0.05 + u * Math.sin(a) + v * Math.cos(a)]; put(M([L(-0.15, -0.10), L(0.15, -0.10), L(0.15, 0.10), L(-0.15, 0.10)]), PALE, C.white, { rub: 0.9 * W, edgeWidth: 0.02 }); put(M(oval(...L(0, 0.0), 0.032)), C.red, C.red, { step: 0.03, edgeWidth: 0.01, halo: 0, rub: W }); }
    // the scarf's turn round the neck, then the head over it
    const nk: Pt = [(chest[0] + head[0]) / 2 - 0.015, (chest[1] + head[1]) / 2 + 0.035], nt = p.lean * 0.9; put(M(curve([[-0.17, -0.02], [-0.10, -0.10], [0.10, -0.09], [0.19, -0.0], [0.13, 0.10], [-0.10, 0.10]].map(([u, v]): Pt => [nk[0] + u * Math.cos(nt) - v * Math.sin(nt), nk[1] + u * Math.sin(nt) + v * Math.cos(nt)]), true, 5)), C.red, C.redEdge, { much: 2.2 * W, rub: 0.8 * W, dir: () => 0.3 });
    put(HM(curve([[-0.21, 0.02], [-0.17, -0.16], [0.0, -0.225], [0.15, -0.17], [0.235, -0.045], [0.315, 0.045], [0.285, 0.135], [0.13, 0.19], [-0.08, 0.175]], true, 6)), FUR, FURE, { dir: dirOf(hd(-0.2, 0), hd(0.2, 0.05)), light: () => 0.78 });
    put(HM(curve([[0.10, 0.055], [0.22, 0.015], [0.315, 0.05], [0.285, 0.13], [0.14, 0.182], [0.0, 0.17], [0.02, 0.10]], true, 5)), PALE, PALE, { step: 0.04, edgeWidth: 0.018, halo: 0, light: () => 0.9 });
    pen.line(HM([[0.285, 0.085], [0.235, 0.12], [0.17, this.mood === 'sad' ? 0.13 : 0.112]]), 0.016, BACK, 0.9 * W, 3); for (const k of [0.0, 0.035]) pen.line(HM([[0.20, 0.075 + k], [0.41, 0.075 + k * 3.4 + 0.02 * Math.sin(this.t * 3)]]), 0.010, PALE, 0.65 * W, 8); pen.lift();
    put(HM(oval(0.313, 0.035, 0.032, 0.025)), PINK, PINKE, { step: 0.03, edgeWidth: 0.012, halo: 0, rub: W });
    if (b.water === 1) put(HM(oval(0.175, 0.095, 0.085, 0.07, 0.1, 12)), PALE, PALE, { step: 0.04, edgeWidth: 0.018, halo: 0, light: () => 0.95 });
    const lx = 0.018 * this.look, shut = this.blink < 0 ? 0.12 : 1, big = this.mood === 'worry' ? 1.12 : 1; put(HM(oval(0.115 + lx, -0.035, 0.062, 0.078 * shut * big + 0.004, 0.1, 14)), PALE, PALE, { step: 0.03, edgeWidth: 0.010, halo: 0, rub: W }); put(HM(oval(0.130 + lx * 1.8, -0.030, 0.045, 0.062 * shut * big + 0.003, 0.1, 14)), NIGHT, NIGHT, { much: 0, rub: W, edgeWidth: 0.006, halo: 0 }); if (shut === 1) put(HM(oval(0.146 + lx * 1.8, -0.058, 0.017, 0.017, 0, 8)), C.white, C.white, { much: 0, rub: W, edgeWidth: 0.004, halo: 0 });
    if (this.mood !== 'calm') { const u = this.mood === 'glad' ? 0.015 : -0.03; pen.line(HM([[0.05, -0.135 + u], [0.17, -0.145 - u]]), 0.022, BACK, 0.95 * W, 5); pen.lift(); }
    ear(0, true);
    put(HM(curve([[-0.185, -0.135], [-0.20, -0.255], [-0.09, -0.32], [0.10, -0.305], [0.155, -0.195], [0.16, -0.135], [0.0, -0.115]], true, 4)), CAP, CAPE, { much: 1.5 * W, step: 0.045, edgeWidth: 0.028, light: () => 0.75 }); pen.line(HM([[-0.185, -0.165], [0.0, -0.150], [0.16, -0.170]]), 0.026, GOLD, 0.85 * W, 6, false, 0.2); pen.lift();
    put(HM(curve([[0.08, -0.145], [0.17, -0.165], [0.30, -0.105], [0.285, -0.085], [0.15, -0.105]], true, 4)), CAP, CAPE, { much: 0.9 * W, step: 0.04, edgeWidth: 0.024, halo: 0 }); put(HM(oval(0.085, -0.225, 0.034, 0.038, 0, 10)), GOLD, C.lampEdge, { step: 0.03, edgeWidth: 0.010, halo: 0, rub: W });
  }
}
