// What a set of its own is made of, and what the painters of the chapters share (scenes1.ts, scenes2.ts).

import type { Ctx } from './bake';
import { mix, type Gel } from './gels';
import type { Shop } from './pieces';

/** What the walls of the room are made of. */
export type Finish = 'boards' | 'hedge' | 'brick' | 'stone' | 'bark' | 'paper' | 'panel' | 'iron' | 'tiles' | 'hull' | 'tent';

export interface Live { g: Ctx; t: number; floor: number; top: number; W: number; H: number; gel: Gel; /** The middle of what is on the screen, in the picture. */ mid: number; /** −1 to 1: where a pendulum in step with the blocks of the room is. */ beat: number }
export interface SetScene {
  gel: Gel;
  finish: Finish;
  /** Row of the floor the set stands on, and of the ceiling. */
  floor: number;
  top: number;
  /** 1: the near picture stands right behind the walls, and is painted at the size of the room. */
  depth?: 1;
  back: (s: Shop) => Generator<void>;
  near: (s: Shop) => Generator<void>;
  /** Drawn over the near picture each frame, in its own coordinates. */
  live?: (l: Live) => void;
}

export const G = (skyDark: string, skyGlow: string, shade: string, card: string, cardShade: string, dim: string): Gel => ({ motif: 'shaft', skyDark, skyGlow, flats: [mix(skyGlow, skyDark, 0.4), mix(skyGlow, skyDark, 0.62), mix(skyGlow, skyDark, 0.8)], shade, card, cardShade, dim, glass: '#cdeaf4', key: 1 });

/** Spots `n` things over the width, each a little off its place. */
export function* spread(s: Shop, n: number, put: (x: number, i: number) => void, jitter = 0.5): Generator<void> {
  for (let i = 0; i < n; i++) {
    put(-s.W / 2 + ((i + 0.5 + (s.rnd() - 0.5) * jitter) / n) * s.W, i);
    yield;
  }
}
export const ground = (s: Shop, c: string): void => void s.rect(c, -s.W / 2 - 20, s.floor, s.W + 40, s.H, { shade: 0, flat: true });
