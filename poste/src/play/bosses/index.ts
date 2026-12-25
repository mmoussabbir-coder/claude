// How each adversary is drawn during the fight. One file each. The drawings used elsewhere too (cards, scenes) live in src/cast.
import type { Chalk } from '../../chalk/index.ts';
import type { Colour, Pen } from '../../chalk/pen.ts';
import type { Who } from '../../cast/people.ts';
import type { Boss, BossKind } from '../../sim/boss/index.ts';
import type { Event, World } from '../../sim/world.ts';
import { bear } from './bear.ts';
import { fox } from './fox.ts';
import { owl } from './owl.ts';
import { pike } from './pike.ts';
import { plough } from './plough.ts';
import { rousse } from './rousse.ts';
import { slope } from './slope.ts';
import { train } from './train.ts';

export interface Stagehand { /** Seconds since the game began. */ t: number; /** Changes eight times a second: the trembling of the hand. */ boil: number; cam: { x: number; y: number }; /** Half of what is seen, in tiles. */ half: number; /** Where Léon is drawn. */ hare: { x: number; y: number; face: 1 | -1 }; /** This one is speaking, in a scene. */ talk: boolean;
  /** One crumb of chalk that flies: place, speed, size, life, colour, fall, and length for a streak. */ bit(x: number, y: number, vx: number, vy: number, r: number, life: number, c: Colour, fall?: number, long?: number): void;
  spray(x: number, y: number, dx: number, dy: number, n: number, speed: number, wide: number, size: number, c?: Colour[]): void }
export interface Look { /** Who it is when it talks. */ who?: Who; /** Behind mailboxes and letters. */ behind?(pen: Pen, w: World, b: Boss, h: Stagehand): void; draw(pen: Pen, w: World, b: Boss, h: Stagehand): void; /** In front of Léon. */ front?(pen: Pen, w: World, b: Boss, h: Stagehand): void; /** Light, added after the chalk. */ glow?(chalk: Chalk, w: World, b: Boss, h: Stagehand): void; /** Crumbs for its own events; true when nothing else must be thrown. */ event?(e: Event, h: Stagehand): boolean | void }
export const BOSSES: Record<BossKind, Look> = { fox, plough, owl, train, bear, pike, slope, rousse };
