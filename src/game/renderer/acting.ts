// What the understudy does beside what the player asks of her. She takes her landings in the knees, her loose head comes
// to rest after her body, she turns round like a page, looks at whoever speaks, sways at the edge of a drop, and finds
// something to do when nobody moves her. All of it is drawing: the rules of the game never read this.

import type { GameSimulation, PlayerState } from '../simulation';
import { TILE_SIZE as T, TileType } from '../types';
import type { Eyes } from './theatre/puppet';

export interface Acting {
  /** Her own time. */
  clock: number;
  /** Bent knees after a landing, 0 to 1. */
  dip: number;
  dipV: number;
  /** The head, on its spring (radians), and how far it jumps off its neck. */
  head: number;
  headV: number;
  pop: number;
  popV: number;
  /** Width of the cut-out while it turns round: 0 (edge on) to 1. */
  page: number;
  facing: number;
  lean: number;
  /** Arms thrown out: a fall that ends, an edge. */
  arms: number;
  nod: number;
  eyes: Eyes;
  /** Nobody has moved her for this long. */
  still: number;
  /** Small business while she waits. */
  wind: number;
  wave: number;
  scratch: number;
  tap: number;
  vx: number;
  vy: number;
  ground: boolean;
  glad: number;
  tickets: number;
}

export const newActing = (p: PlayerState): Acting => ({
  clock: 0, dip: 0, dipV: 0, head: 0, headV: 0, pop: 0, popV: 0, page: 1, facing: p.facing, lean: 0, arms: 0, nod: 0,
  eyes: { x: 0.5, y: 0, open: 1, kind: 'plain' }, still: 0, wind: 0, wave: 0, scratch: 0, tap: 0, vx: p.vx, vy: p.vy, ground: p.grounded, glad: 0, tickets: -1,
});

const near = (a: number, b: number, k: number): number => a + (b - a) * k;
const lim = (v: number, m: number): number => Math.max(-m, Math.min(m, v));

export function act(a: Acting, sim: GameSimulation, p: PlayerState, dt: number): void {
  if (dt <= 0) return;
  a.clock += dt;
  const g = p.gravDir;
  const down = p.vy * g;
  const slow = (r: number): number => 1 - Math.exp(-dt * r);

  // Landing: the harder she comes down, the deeper she goes.
  if (p.grounded && !a.ground) {
    const hit = Math.min(1, Math.max(0, a.vy * g) / 780);
    a.dipV += 5 + hit * 11;
    a.headV += 3 + hit * 9;
    a.popV -= 20 + hit * 60;
  }
  // Leaving the ground pulls the head down into the shoulders, then it is thrown up.
  if (!p.grounded && a.ground && down < -120) {
    a.popV -= 34;
    a.headV -= 4;
    a.dip = 0;
    a.dipV = 0;
  }
  a.ground = p.grounded;
  a.dipV += (-a.dip * 330 - a.dipV * 26) * dt;
  a.dip = Math.max(-0.12, Math.min(1, a.dip + a.dipV * dt));
  if (!p.grounded) a.dip *= 1 - slow(18);

  // The head follows late: it is only set on a rod.
  const ax = lim((p.vx - a.vx) / dt, 9000) * p.facing;
  const ay = lim((p.vy - a.vy) * g / dt, 9000);
  a.vx = p.vx;
  a.vy = p.vy;
  a.headV += (-a.head * 150 - a.headV * 11 - ax * 0.011) * dt;
  a.head = lim(a.head + a.headV * dt, 0.42);
  a.popV += (-a.pop * 240 - a.popV * 15 - ay * 0.02) * dt;
  a.pop = lim(a.pop + a.popV * dt, 3.2);

  // Round she goes, like a page.
  if (p.facing !== a.facing) {
    a.facing = p.facing;
    a.page = 0.3;
    a.headV -= 2.4;
  }
  a.page += (1 - a.page) * slow(17);

  // What she does with herself.
  const quiet = p.grounded && Math.abs(p.vx) < 12 && p.dashTimer <= 0 && !p.pushingCrate && !p.grappleActive;
  a.still = quiet ? a.still + dt : 0;
  const s = a.still;
  // One thing after another, with rests in between: winds herself up, taps her foot, scratches the top of her shade.
  const turn = s > 4 ? (s - 4) % 15 : -1;
  a.wind = turn >= 0 && turn < 1.9 ? turn : 0;
  a.tap = turn > 5 && turn < 7.6 ? Math.max(0, Math.sin((turn - 5) * 13)) : 0;
  a.scratch = near(a.scratch, turn > 10.4 && turn < 12 ? 1 + 0.12 * Math.sin(a.clock * 26) : 0, slow(12));

  // The edge of a drop: she sways, arms out.
  let edge = 0;
  if (quiet) {
    const row = Math.floor((p.y + g * 40) / T);
    const open = (x: number): boolean => {
      const v = sim.tiles[row]?.[Math.floor(x / T)];
      return v === undefined || v === TileType.AIR || v === TileType.SPIKE;
    };
    if (open(p.x + 13) !== open(p.x - 13)) edge = (open(p.x + 13) ? 1 : -1) * p.facing;
  }
  a.arms = near(a.arms, edge ? 0.75 + 0.25 * Math.sin(a.clock * 15) : p.grounded ? Math.max(0, a.dip) * 0.4 : 0, slow(12));
  a.lean = near(a.lean, edge ? edge * (0.1 + 0.09 * Math.sin(a.clock * 7.5)) : 0, slow(10));

  // A ticket, a card: she is pleased with herself.
  const got = sim.collectibles.reduce((n, q) => n + (q.collected ? 1 : 0), 0);
  if (a.tickets >= 0 && got > a.tickets) a.glad = 1.1;
  a.tickets = got;
  a.glad = Math.max(0, a.glad - dt);

  // Where she looks.
  let x = 0.55;
  let y = 0;
  let kind: Eyes['kind'] = 'plain';
  let nod = 0;
  const v = sim.voiceAt;
  if (p.dashTimer > 0) {
    kind = 'slit';
    x = 1;
  } else if (p.hitFlash > 0) kind = 'out';
  else if (!p.grounded) {
    y = lim(down / 520, 1);
    if (down > 620) kind = 'wide';
  } else if (a.glad > 0) kind = 'joy';
  else if (edge) {
    kind = 'wide';
    x = edge;
    y = 0.9;
  } else if (quiet && v) {
    // Somebody is speaking to her.
    const d = Math.hypot(v.x - p.x, v.y - p.y) || 1;
    x = ((v.x - p.x) / d) * p.facing;
    y = (v.y + 40 - p.y) / d;
    nod = lim(y * 0.32, 0.4) + Math.sin(a.clock * 3) * 0.03;
  } else if (quiet) {
    const w = Math.floor(a.clock / 2.3);
    const r = Math.sin(w * 91.7) * 43758.5;
    const q = r - Math.floor(r);
    x = q < 0.4 ? 0.6 : q < 0.7 ? -0.7 : 0.1;
    y = q > 0.85 ? -0.8 : q < 0.12 ? 0.6 : 0;
    if (a.wind) [x, y] = [-0.9, 0.3];
  } else y = 0.1;
  const blink = (a.clock * 0.29 + p.playerIndex * 0.21) % 1 > 0.965 || a.page < 0.6;
  const e = a.eyes;
  const k = slow(16);
  a.eyes = { x: near(e.x, x, k), y: near(e.y, y, k), open: blink ? 0.1 : near(Math.max(0.3, e.open), 1, slow(30)), kind };
  a.nod = near(a.nod, nod, slow(8));
  const hello = v && quiet && sim.talking !== null && sim.talking !== 'anselme' && sim.talking !== 'nova' && Math.hypot(v.x - p.x, v.y - p.y) < 420;
  if (hello && a.wave === 0 && a.still > 0.2 && a.still < 0.6) a.wave = 0.01;
  if (a.wave > 0) a.wave = quiet && a.still < 1.7 ? near(a.wave, 1, slow(12)) : a.wave < 0.02 ? 0 : near(a.wave, 0, slow(12));
}
