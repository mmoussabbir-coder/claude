// Those who stand in his way. None of them is wicked, none of them is hurt. One file each; this one only hands them the room.
import type { Cell, Event, Me, Room } from '../world.ts';
import { bear } from './bear.ts';
import { fox } from './fox.ts';
import { owl } from './owl.ts';
import { pike } from './pike.ts';
import { plough } from './plough.ts';
import { rousse } from './rousse.ts';
import { slope } from './slope.ts';
import { train } from './train.ts';

export type BossKind = 'fox' | 'plough' | 'owl' | 'train' | 'bear' | 'pike' | 'slope' | 'rousse';
/** Everything a boss remembers must be here, in numbers: the world is copied thousands of times by the solver. */
export interface Boss { kind: BossKind; /** Blows given: they stay after a fall, and choose the phase. */ hits: number; need: number; state: string; /** Seconds in this state. */ t: number; x: number; y: number; vx: number; vy: number; dir: 1 | -1; tx: number; ty: number; fx: number; fy: number; n: number; feint: number; won: boolean; /** Loose things flying about, as the boss likes to pack them. */ sparks: number[]; /** Anything else, by name. */ m: Record<string, number> }
export interface Place { cols: number; rows: number; /** Row of the ground in the middle of the room. */ floor: number; room: Room }
export interface Hands extends Place {
  step: number; time: number; me: Me; /** He is lunging or has just burst out: his touch counts. */ quick: boolean; /** What he holds down now. */ held: { x: number; y: number; jump: boolean; dive: boolean };
  /** What is there now, with everything that is gone or put. */ cell(x: number, y: number): Cell;
  /** Takes away the crust, powder, thin ice... that holds together at this place, for so many seconds (1e9: until he falls). */ take(x: number, y: number, seconds?: number): void;
  /** Lays a tile over the map, or removes it (null). Whoever puts it also draws it. */ put(x: number, y: number, c: Cell | null): void;
  say(type: Event['type'], more?: Partial<Event>): void; die(): void; /** Throws him: out of the snow, dive given back. */ toss(vx: number, vy: number): void }
export interface Rules { /** How it begins, and begins again after a fall. */ fresh(p: Place, hits: number): Partial<Boss>; step(b: Boss, h: Hands): void; /** After it is won: it may still move, to take its place for the talk. */ after?(b: Boss, h: Hands): void }

const RULES: Record<BossKind, Rules> = { fox, plough, owl, train, bear, pike, slope, rousse };
const blank = (kind: BossKind): Boss => ({ kind, hits: 0, need: 3, state: 'wait', t: 0, x: 0, y: 0, vx: 0, vy: 0, dir: -1, tx: 0, ty: 0, fx: 0, fy: 0, n: 0, feint: 0, won: false, sparks: [], m: {} });
export const newBoss = (kind: BossKind, p: Place, hits = 0): Boss => { const b = blank(kind); return Object.assign(b, RULES[kind].fresh(p, hits), { hits }); };
export const copyBoss = (b: Boss | null): Boss | null => (b ? { ...b, sparks: [...b.sparks], m: { ...b.m } } : null);
/** After a fall the blows already given still count. */
export function calmBoss(b: Boss, p: Place): void { if (b.won) return; const dir = b.dir; Object.assign(b, newBoss(b.kind, p, b.hits)); if (b.kind === 'plough') { b.dir = dir; b.x = dir < 0 ? p.cols + 8 : -8; } }
export function stepBoss(b: Boss, h: Hands): void { b.t += h.step; if (b.won) RULES[b.kind].after?.(b, h); else RULES[b.kind].step(b, h); }
