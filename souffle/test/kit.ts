// Small tools for the tests: draw a room, press keys, look at what happened.
import type { Input, RoomSpec, ThingSpec } from '../src/core/types.ts';
import { createSim, type World } from '../src/sim/index.ts';

export function room(map: string[], things: ThingSpec[] = [], more: Partial<RoomSpec> = {}): RoomSpec {
  let start = { x: 1, y: 1 };
  map.forEach((row, y) => { const x = row.indexOf('S'); if (x >= 0) start = { x, y }; });
  return { id: 'test', name: ['', ''], chapter: 1, map: map.map((r) => r.replace('S', '.')), things, start, exits: [], place: '', ...more };
}
export const press = (x = 0, y = 0, jump = false, turn = false): Input => ({ x, y, jump, turn });
export function go(s: World, i: Input, seconds: number, each?: (s: World) => void): void {
  for (let k = Math.round(seconds * 120); k > 0; k--) { s.step(i); each?.(s); }
}
export function until(s: World, i: Input, done: (s: World) => boolean, most = 5): boolean {
  for (let k = Math.round(most * 120); k > 0; k--) { s.step(i); if (done(s)) return true; }
  return false;
}
/** Tap the hot/cold button while holding something else. */
export function turn(s: World, i: Input = press()): void { s.step({ ...i, turn: true }); s.step({ ...i, turn: false }); }
export function start(map: string[], things: ThingSpec[] = [], more: Partial<RoomSpec> = {}, cold = false): World {
  const s = createSim(room(map, things, more));
  go(s, press(), 0.3);
  if (cold) { turn(s); go(s, press(), 0.1); }
  return s;
}
export const happened = (s: World, type: string): number => s.events.filter((e) => e.type === type).length;
export const inside = (s: World): boolean => { const m = s.me; return !s.free(m.x, m.y, m.hw - 2e-4, m.hh - 2e-4); };

export function dice(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
