// Everything in a room that is not a cell: how to add a new one.
//
// A kind is a function: it gets the thing as the picture will see it, what the level designer wrote, and the room.
// It returns what the thing does. One file per kind (or family) in `things/`, one `register` line each, one import in `things/all.ts`.
//
//   register('bell', (t, spec, w) => {
//     put(t, spec);                                  // place it
//     const mem = [0];                               // private numbers go HERE: the prover copies and restores them
//     return { mem, step(w) { ... }, reset() { mem[0] = 0; } };
//   });
//
// Rules: no `new`, no array, no closure made inside step/after. Anything that changes lives in `t` (its fields and `t.data`), in `mem`, or in a Box.
import type { Thing, ThingSpec } from '../core/types.ts';
import type { World } from './world.ts';

export interface Actor {
  /** Before she moves: carts, wind, doors, bosses. */
  step?(w: World): void;
  /** After she moved: touching, light. */
  after?(w: World): void;
  /** She died and comes back: as it was at the start. */
  reset?(w: World): void;
  /** Private numbers. */
  mem?: number[];
  /** The aim helps the player reach it: how close is close enough, and whether it is wanted now. */
  wanted?: number;
  wants?(w: World): boolean;
  /** While it holds her (Mode.Hang, me.hangsOn = its index) it moves her itself, with w.moveX and w.moveY. Firm: a jump does not free her, only the thing decides. */
  firm?: boolean;
  /** Light meets it. Called with the light's colour. */
  lit?(w: World, color: number): void;
  /** Radius of the round part that catches light: the ray stops there. */
  litR?: number;
  /** A fixed prism sends the ray on in this direction. */
  bendX?: number; bendY?: number;
}
export type Kind = (t: Thing, spec: ThingSpec, w: World, index: number) => Actor;

const kinds = new Map<string, Kind>();
export function register(kind: string, make: Kind): void { kinds.set(kind, make); }
export function knownKinds(): string[] { return [...kinds.keys()]; }

/** A kind nobody registered is only something to look at. */
export function makeActor(t: Thing, spec: ThingSpec, w: World, index: number): Actor {
  return kinds.get(spec.kind)?.(t, spec, w, index) ?? (put(t, spec), {});
}

/** Whole numbers name a cell: the middle of it. */
export function put(t: Thing, spec: ThingSpec): void {
  t.x = Number.isInteger(spec.x) && Number.isInteger(spec.y) ? spec.x + 0.5 : spec.x;
  t.y = Number.isInteger(spec.x) && Number.isInteger(spec.y) ? spec.y + 0.5 : spec.y;
}
export const num = (v: unknown, or: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : or);
/** One name or a list of names. */
export const names = (v: unknown): string[] => (typeof v === 'string' ? [v] : Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
/** All of them lit (an empty list counts as lit). */
export function allOn(w: World, ids: readonly string[]): boolean {
  for (let k = 0; k < ids.length; k++) if (!w.signal(ids[k])) return false;
  return true;
}
/** Is her body within r of the point? */
export function near(w: World, x: number, y: number, r: number): boolean {
  const me = w.me, dx = Math.max(0, Math.abs(me.x - x) - me.hw), dy = Math.max(0, Math.abs(me.y - y) - me.hh);
  return dx * dx + dy * dy < r * r;
}
