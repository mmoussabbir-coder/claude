// The door of the simulation. Everything the rest of the game needs comes from here.
import type { RoomSpec, Sim } from '../core/types.ts';
import './things/all.ts';
import { World } from './world.ts';

export { T } from './tuning.ts';
export { World, Mode, type Box, type GoutteMore } from './world.ts';
export { register, knownKinds, type Actor, type Kind } from './kinds.ts';

export interface Coming {
  /** The room she comes from: she keeps her speed, her heat and her colours. */
  from?: Sim;
  /** Names of the things already collected here on an earlier visit. */
  taken?: readonly string[];
}

/** A room, ready to be played. What comes back is a `Sim` with a little more to look at (see GoutteMore). */
export function createSim(room: RoomSpec, at?: { x: number; y: number }, coming: Coming = {}): World {
  const w = new World(room, at);
  for (const t of w.things) if (coming.taken?.includes(t.id)) { t.on = true; t.since = 99; }
  const from = coming.from as World | undefined;
  if (from) {
    const a = w.me, b = from.me;
    a.tints.push(...b.tints);
    a.vx = b.vx; a.vy = b.vy; a.facing = b.facing; a.lookX = b.lookX; a.lookY = b.lookY;
    if (b.alive) { a.heat = b.heat; a.warmth = b.warmth; }
    w.soft = a.heat === 'hot';
    // The key she still holds must not count as pressed again.
    w.p.wasJump = from.input.jump; w.p.wasTurn = from.input.turn;
    w.p.rising = a.vy < 0;
  }
  return w;
}
