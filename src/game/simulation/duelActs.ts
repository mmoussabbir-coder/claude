// How each confrontation goes (see ./duels.ts, which holds what they share: the strikes, the falls, the count).
// Times are in seconds of the world, positions in pixels. All of it is plain data in the Duel, so that a room can be
// solved and replayed (roomSolver.ts).

import { TILE_SIZE as T } from '../types';
import type { GameSimulation, PlayerState } from '../simulation';
import { enter, heatOf, markOf, REACH, score, shown, type Duel, type DuelKind, type Mark } from './duels';

type Aim = { x: number; y: number; side: 0 | 1 | 2; near: number };
interface Act {
  /** It does all of its moves itself: no shared strikes. */
  moves: boolean;
  start(sim: GameSimulation, d: Duel, inside: readonly PlayerState[], now: number): void;
  step(sim: GameSimulation, d: Duel, inside: readonly PlayerState[], p: PlayerState, now: number, dt: number): void;
  aim(sim: GameSimulation, d: Duel): Aim | null;
}

const clamp = (x: number, a: number, b: number): number => Math.max(a, Math.min(b, x));
const pick = (n: number): number => {
  const x = Math.sin(n * 91.7 + 2.3) * 43758.5453;
  return x - Math.floor(x);
};
/** Top of the floor of the room. */
export const floorOf = (d: Duel): number => d.bottom - 2 * T;
const at = (m: Mark, side: 0 | 1 | 2 = m.side, near = 0): Aim => ({ x: m.x, y: m.y, side, near });

/** How far a point is from a segment. */
export function gapTo(x: number, y: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const u = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(x - ax - dx * u, y - ay - dy * u);
}

// --- The rabbit ----------------------------------------------------------------------------------------------------

export const HOP = 0.8;
export const HOP_UP = 4.6 * T;
const HOP_FAR = 13 * T;
/** How close to the middle of the hat it must land. */
const HAT = 1.25 * T;
const RABBIT = 62;
const WAVE = 8.2 * T;

const lapin: Act = {
  moves: true,
  start(_sim, d, _inside, now) {
    d.x = d.left + T * 12.5;
    d.y = floorOf(d);
    d.more = 0;
    enter(d, 'sit', now, 1.5);
  },
  step(sim, d, inside, p, now) {
    const heat = heatOf(d);
    const floor = floorOf(d);
    const hop = (to: number): void => {
      d.fromX = d.x;
      d.toX = clamp(to, Math.max(d.left + T * 3.4, d.x - HOP_FAR), Math.min(d.right - T * 3.4, d.x + HOP_FAR));
      enter(d, 'hop', now, HOP);
      sim.audio?.bounce();
    };
    if (d.phase === 'sit') {
      if (now >= d.until) hop(p.x);
    } else if (d.phase === 'hop') {
      const u = Math.min(1, (now - d.since) / HOP);
      d.x = d.fromX + (d.toX - d.fromX) * u;
      d.y = floor - Math.sin(Math.PI * u) * HOP_UP;
      if (u >= 1) {
        d.y = floor;
        const hat = markOf(d);
        if (hat && shown(sim, hat.side) && Math.abs(d.x - hat.x) < HAT) {
          d.x = hat.x;
          score(sim, d, hat.x, hat.y, inside, now);
          enter(d, 'in', now, 1.5);
          return;
        }
        for (const k of [-1, 1]) d.strikes.push({ type: 'wave', side: 2, t0: now, at: now, end: now + 3, x: d.x + k * 40, y: floor, vx: k * WAVE });
        sim.trauma = Math.min(1, sim.trauma + 0.45);
        sim.audio?.bossSlam();
        if (d.more > 0) {
          d.more--;
          enter(d, 'sit', now, 0.34);
        } else {
          d.more = heat > 0.6 ? 1 : 0;
          enter(d, 'sit', now, 1.35 - heat * 0.4);
        }
      }
    } else if (d.phase === 'in' && now >= d.until) {
      // Out again, with a leap to the far side of her.
      hop(p.x < (d.left + d.right) / 2 ? d.right - T * 5 : d.left + T * 5);
      d.more = 0;
    }
    if (d.phase !== 'in') for (const q of inside) if (Math.abs(q.x - d.x) < RABBIT && q.y > d.y - T * 2.5 && q.y < d.y + 10) sim.damagePlayer(true, q);
  },
  aim(_sim, d) {
    const hat = d.marks[d.hits];
    if (!hat) return null;
    if (d.phase === 'hop') return Math.abs(d.toX - hat.x) < HAT ? { x: hat.x + (hat.x < (d.left + d.right) / 2 ? 5 : -5) * T, y: hat.y, side: hat.side, near: 0 } : at(hat, 2, 2);
    return at(hat, 2, 0.5);
  },
};

// --- Falot ---------------------------------------------------------------------------------------------------------

const falot: Act = {
  moves: false,
  start() {},
  step(sim, d, inside, _p, now) {
    const m = markOf(d);
    if (!m || !shown(sim, m.side)) return;
    for (const s of d.strikes) {
      if (s.type !== 'jet' || now < s.at || (s.side !== 2 && s.side !== sim.worldSide)) continue;
      const len = REACH * Math.min(1, (now - s.at) / 0.16);
      if (gapTo(m.x, m.y + 10, s.x, s.y, s.x + Math.cos(s.angle) * len, s.y + Math.sin(s.angle) * len) > 40) continue;
      sim.audio?.tubeSnap();
      score(sim, d, m.x, m.y, inside, now);
      return;
    }
  },
  aim(sim, d) {
    const m = d.marks[d.hits];
    if (!m) return null;
    const jet = d.strikes.find((s) => s.type === 'jet' && s.end > sim.worldTime);
    if (!jet || jet.type !== 'jet') return at(m, 2, 0.4);
    const on = gapTo(m.x, m.y + 10, jet.x, jet.y, jet.x + Math.cos(jet.angle) * REACH, jet.y + Math.sin(jet.angle) * REACH) < 46;
    return on ? at(m, m.side, 5) : at(m, 2, 2);
  },
};

// --- The sewing machine --------------------------------------------------------------------------------------------

/** Where the eye of the needle is once it is stuck, above the floor. */
export const EYE = 2.7 * T;
const NEEDLE = 26;
const THREAD = 26;

/** The thread, from the reel to the eye of the needle. */
export const threadOf = (d: Duel): readonly [number, number, number, number] | null => {
  const m = d.marks[d.hits];
  return m && d.phase === 'stuck' ? [m.x, m.y, d.x, floorOf(d) - EYE] : null;
};

const machine: Act = {
  moves: true,
  start(_sim, d, _inside, now) {
    d.x = (d.left + d.right) / 2;
    d.y = d.top + T * 2.6;
    enter(d, 'track', now, 1.6);
  },
  step(sim, d, inside, p, now, dt) {
    const heat = heatOf(d);
    const floor = floorOf(d);
    if (d.phase === 'track') {
      const to = clamp(p.x + p.vx * 0.1, d.left + T * 2, d.right - T * 2.6);
      const v = (6.5 + heat * 3) * T * dt;
      d.x += clamp(to - d.x, -v, v);
      if (now >= d.until) {
        d.more = heat < 0.3 ? 0 : heat < 0.7 ? 1 : 2;
        enter(d, 'aim', now, 0.6 - heat * 0.12);
        sim.audio?.cutterArm();
      }
    } else if (d.phase === 'aim') {
      if (now < d.until) return;
      enter(d, 'stab', now, 0.16);
      sim.audio?.bossSlam();
      sim.trauma = Math.min(1, sim.trauma + 0.34);
      d.strikes.push({ type: 'stitch', side: 2, t0: now, at: now + 0.2, end: now + 4.2, x: d.x, y: floor });
    } else if (d.phase === 'stab') {
      for (const q of inside) if (Math.abs(q.x - d.x) < NEEDLE + 10 && q.y > d.top) sim.damagePlayer(true, q);
      if (now < d.until) return;
      if (d.more > 0) enter(d, 'lift', now, 0.18);
      else {
        enter(d, 'stuck', now, 1.75 - heat * 0.35);
        sim.audio?.coilTension();
      }
    } else if (d.phase === 'lift') {
      if (now < d.until) return;
      d.more--;
      d.x = clamp(p.x + p.vx * 0.16, d.left + T * 2, d.right - T * 2.6);
      enter(d, 'aim', now, 0.42);
    } else if (d.phase === 'stuck') {
      const m = markOf(d);
      const thread = threadOf(d);
      if (m && thread && shown(sim, m.side)) {
        const q = inside.find((o) => o.dashTimer > 0 && gapTo(o.x, o.y, ...thread) < THREAD);
        if (q) {
          sim.audio?.tetherCut();
          score(sim, d, q.x, q.y, inside, now);
          enter(d, 'hurt', now, 1.3);
          return;
        }
      }
      if (now >= d.until) enter(d, 'track', now, 1.5 - heat * 0.5);
    } else if (now >= d.until) enter(d, 'track', now, 1.3 - heat * 0.4);
  },
  aim(_sim, d) {
    const m = d.marks[d.hits];
    if (!m) return null;
    const mid = (d.left + d.right) / 2;
    const floor = floorOf(d);
    if (d.phase === 'aim' || d.phase === 'stab') return { x: d.x + (d.x < m.x ? 3 : -3) * T, y: floor - 30, side: 2, near: 0.6 };
    const thread = threadOf(d);
    if (thread) {
      const k = 0.26;
      return { x: thread[2] + (thread[0] - thread[2]) * k, y: thread[3] + (thread[1] - thread[3]) * k, side: m.side, near: 0 };
    }
    return { x: mid, y: floor - 30, side: 2, near: 4 };
  },
};

// --- The winches ---------------------------------------------------------------------------------------------------

/** It starts at this length at least, and takes in this much a second. */
const STRING = 13 * T;
const TAKES = 0.62 * T;
const DRUM = 44;

/** The string, from the winch to whoever is caught. */
export function stringOf(sim: GameSimulation, d: Duel): readonly [number, number, number, number] | null {
  const m = markOf(d);
  const p = sim.players[d.who] ?? sim.player;
  return m && d.phase === 'pull' ? [m.x, m.y, p.x, p.y] : null;
}

const treuil: Act = {
  moves: true,
  start(_sim, d, _inside, now) {
    enter(d, 'throw', now, 0.9);
  },
  step(sim, d, inside, p, now, dt) {
    const heat = heatOf(d);
    const m = markOf(d);
    if (!m) return;
    d.x = m.x;
    d.y = m.y;
    // The scissors sleep until the string has been pulling for a while.
    if (d.phase !== 'pull' || now < d.since + 1.5) for (const k of sim.critters) if (k.kind === 'ciseaux' && k.state === 'home') k.t = 0;
    if (d.phase !== 'pull') {
      if (now < d.until) return;
      d.who = Math.max(0, sim.players.indexOf(p));
      d.len = Math.max(STRING, Math.hypot(p.x - m.x, p.y - m.y));
      enter(d, 'pull', now, 99);
      d.next = now + 2;
      sim.audio?.glaiveThrow();
      return;
    }
    const q = sim.players[d.who];
    if (!q || !inside.includes(q)) return enter(d, 'throw', now, 0.8);
    d.len = Math.max(T * 0.4, d.len - TAKES * (1 + heat * 0.45) * dt);
    const dx = m.x - q.x;
    const dy = m.y - q.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist > d.len) {
      // The string is taut: no further, and along with it as it shortens.
      const [ux, uy] = [dx / dist, dy / dist];
      const go = Math.min(dist - d.len, 720 * dt);
      const nx = q.x + ux * go;
      const free = (x: number, y: number): boolean => ![-15, 15].some((ox) => [-18, 18].some((oy) => sim.isTileSolid(Math.floor((x + ox) / T), Math.floor((y + oy) / T))));
      if (free(nx, q.y)) q.x = nx;
      if (uy < 0 && free(q.x, q.y + uy * go)) q.y += uy * go;
      const out = -(q.vx * ux + q.vy * Math.min(0, uy));
      if (out > 0) q.vx += ux * out;
    }
    if (dist < DRUM) return void sim.damagePlayer(true, q);
    // The scissors on the far side run at whatever pulls. What runs through the string cuts it.
    for (const k of sim.critters) {
      if (k.kind !== 'ciseaux') continue;
      if (k.state === 'home' && k.t > 1.7 - heat * 0.6 && now > d.since + 1.8 && Math.abs(k.hx - m.x) > T * 12) {
        Object.assign(k, { state: 'warn', t: 0, facing: m.x < k.x ? -1 : 1 });
        sim.audio?.cutterArm();
      }
      if (k.state !== 'act' || !shown(sim, k.side) || gapTo(k.x, k.y, m.x, m.y, q.x, q.y) > 30 || Math.hypot(k.x - q.x, k.y - q.y) < 30) continue;
      sim.audio?.tetherCut();
      score(sim, d, k.x, k.y, inside, now);
      enter(d, 'throw', now, 1.5);
      return;
    }
    if (now >= d.next && heat > 0.3) {
      d.strikes.push({ type: 'bucket', side: 2, t0: now, at: now + 0.75, end: now + 2.4, x: q.x + clamp(q.vx * 0.2, -T, T), y: d.top + T * 2, vy: 0 });
      d.next = now + 3.1 - heat * 0.9;
    }
  },
  aim(_sim, d) {
    const m = d.marks[d.hits];
    if (!m) return null;
    return { x: (d.left + d.right) / 2, y: m.y, side: 2, near: 3 };
  },
};

// --- The Bill Poster -----------------------------------------------------------------------------------------------

export const BILL_W = 2.5 * T;
export const BILL_H = 3 * T;
export const PASTE = 0.9;
export const SLIDE = 1.15;

/** Three new bills, never where the last one was found, and he is behind one of them. */
function paste(d: Duel, now: number): void {
  const n = d.count++;
  const all = d.marks.map((_, i) => i).sort((a, b) => pick(a + n * 3.1 + d.t0) - pick(b + n * 3.1 + d.t0));
  d.up = all.filter((i) => i !== d.at).slice(0, 3);
  d.at = d.up[Math.floor(pick(n * 5.7 + d.t0 * 1.3) * 3)] ?? 0;
  d.going = -1;
  d.more = heatOf(d) >= 0.5 ? (heatOf(d) >= 1 ? 2 : 1) : 0;
  enter(d, 'paste', now, PASTE);
}

/** Where he is, along the wall, while he slips from a bill to another under the paper. */
export function hidden(d: Duel, now: number): { x: number; y: number } {
  const a = d.marks[d.at];
  const b = d.marks[d.going];
  if (!a) return { x: d.x, y: d.y };
  if (!b) return { x: a.x, y: a.y };
  const u = clamp((now - d.since) / SLIDE, 0, 1);
  const e = u * u * (3 - 2 * u);
  return { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e };
}

const colleur: Act = {
  moves: false,
  start(sim, d, _inside, now) {
    d.at = -1;
    paste(d, now);
    sim.audio?.switchBlock(false);
  },
  step(sim, d, inside, _p, now) {
    const him = hidden(d, now);
    d.x = him.x;
    d.y = him.y;
    if (d.phase === 'paste') {
      if (now >= d.until) enter(d, 'hide', now, d.more ? 2.7 : 9);
      return;
    }
    if (d.phase === 'slide') {
      if (now < d.until) return;
      d.at = d.going;
      d.going = -1;
      return enter(d, 'hide', now, d.more ? 2.1 : 6);
    }
    if (now >= d.until) {
      const others = d.up.filter((i) => i !== d.at);
      if (!d.more || !others.length) return paste(d, now);
      d.more--;
      d.going = others[Math.floor(pick(now * 3.3) * others.length)];
      sim.audio?.lensAlign();
      return enter(d, 'slide', now, SLIDE);
    }
    if (sim.worldSide !== 0) return;
    for (const q of inside) {
      if (q.dashTimer <= 0) continue;
      const i = d.up.find((k) => Math.abs(q.x - d.marks[k].x) < BILL_W / 2 + 8 && Math.abs(q.y - d.marks[k].y) < BILL_H / 2 + 8);
      if (i === undefined) continue;
      const m = d.marks[i];
      if (i === d.at) {
        score(sim, d, m.x, m.y, inside, now);
        if (!d.beaten) paste(d, now);
        return;
      }
      // The wrong one: it was full of paste, and the next bill comes down at once.
      d.up = d.up.filter((k) => k !== i);
      sim.audio?.crumbleFall();
      sim.spawnParticles(m.x, m.y, 22, '#ffffff', 260, 0.6, 5, 0);
      d.next = now;
      return;
    }
  },
  aim(sim, d) {
    const m = d.marks[d.phase === 'slide' ? d.going : d.at];
    return m ? at(m, d.phase === 'hide' && sim.worldTime > d.since + 0.2 ? 0 : 2, 0) : null;
  },
};

// --- The cat -------------------------------------------------------------------------------------------------------

export const CAT_LEAP = 1.15;
/** Time to stop, once its eyes are open. */
const GRACE = 0.28;

const chat: Act = {
  moves: true,
  start(_sim, d, _inside, now) {
    const m = d.marks[d.hits];
    d.x = m?.x ?? d.x;
    d.y = m?.y ?? d.y;
    enter(d, 'away', now, 2.4);
  },
  step(sim, d, inside, _p, now) {
    const heat = heatOf(d);
    const m = markOf(d);
    if (!m) return;
    if (d.phase === 'leap') {
      const u = clamp((now - d.since) / CAT_LEAP, 0, 1);
      d.x = d.fromX + (d.toX - d.fromX) * u;
      d.y = d.fromY + (d.toY - d.fromY) * u - Math.sin(Math.PI * u) * T * 3;
      if (u >= 1) enter(d, 'away', now, 1.8);
      return;
    }
    if (d.phase === 'pounce') {
      const q = sim.players[d.who];
      if (now >= d.until && q) sim.damagePlayer(true, q);
      return;
    }
    if (d.phase === 'look' && now > d.since + GRACE) {
      const q = inside.find((o) => Math.abs(o.vx) > 60 || !o.grounded || o.dashTimer > 0);
      if (q) {
        d.who = Math.max(0, sim.players.indexOf(q));
        d.toX = q.x;
        d.toY = q.y;
        sim.audio?.cutterSlash();
        return enter(d, 'pounce', now, 0.14);
      }
    }
    if (inside.some((q) => Math.hypot(q.x - m.x, q.y - m.y) < 58)) {
      d.fromX = m.x;
      d.fromY = m.y;
      score(sim, d, m.x, m.y, inside, now);
      const next = d.marks[d.hits];
      if (!next) return;
      d.toX = next.x;
      d.toY = next.y;
      return enter(d, 'leap', now, CAT_LEAP);
    }
    if (now < d.until) return;
    const r = pick(d.count++ * 2.9 + d.hits * 1.7 + d.t0);
    if (d.phase === 'away') {
      enter(d, 'prick', now, 0.55 - heat * 0.13);
      sim.audio?.alarmPing();
    } else if (d.phase === 'prick') {
      enter(d, 'look', now, 0.95 + r * 0.6);
      sim.audio?.lensAlign();
    } else enter(d, 'away', now, 2.1 - heat * 0.6 + r * 0.9);
  },
  aim(_sim, d) {
    const m = d.marks[d.hits];
    return m ? at(m, 2, 0) : null;
  },
};

export const ACTS: Partial<Record<DuelKind, Act>> = { lapin, falot, machine, treuil, colleur, chat };
