// What a look must know how to do to be worked in, and not only played: see board.ts, which keeps the sheets.

import type { GameStyle } from '../../style';
import type { GameSimulation } from '../../simulation';
import type { GravityRenderer } from '../../renderer';
import type { LevelData } from '../../types';

export type Ctx = CanvasRenderingContext2D;

/** The room on the table. `sim` is built from it and never stepped: it only tells what stands where. */
export interface StudioRoom {
  level: LevelData;
  sim: GameSimulation;
  /** Place of the room in its world, from 1. */
  sheet: number;
}

/** Part of the world in view, in world pixels. */
export interface StudioView {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** What the tools are drawn with over a room, so that they read on its paper as well as on its walls. */
export interface ToolInks {
  /** Laid under every line of the tools. */
  halo: string;
  /** Light and dark hairlines of the grid, side by side: one of the two shows on any ground. */
  gridLight: string;
  gridDark: string;
  /** Tint of a cell under the cursor or in a rectangle. */
  tint: string;
  /** Colour of the tools themselves. */
  line: string;
  /** The table around the room. */
  table: string;
}

/** Steps with pauses, so that a long drawing is spread over several frames. */
export type Bake = Generator<void, HTMLCanvasElement>;

export interface StudioLook {
  /** What the colours of a block depend on in its room. */
  suit(level: LevelData): string;
  /** Everything the decor depends on, blocks excepted: a decor that jumped at each block would be unbearable. */
  decorKey(room: StudioRoom): string;
  /** The decor alone, `d` pixels per world pixel. */
  decor(room: StudioRoom, d: number): Bake;
  /** Colour shown until the decor is there. */
  paper(room: StudioRoom): string;
  /** What a cell is for the walls: 0 when it takes no part in them. Only a change of this number repaints them. */
  wallCode(tile: number, rotation: number): number;
  /** Paints the walls of the cells [c0, c1[ x [r0, r1[. `g` is in room pixels, cleared and clipped to those cells. */
  walls(g: Ctx, room: StudioRoom, c0: number, r0: number, c1: number, r1: number): void;
  /** How many cells away a changed cell still changes the walls. */
  reach: number;
  /** When this changes, all the walls are painted again (a number set in the widest wall, for instance). */
  wallsKey?(room: StudioRoom): string;
  /** The walls in their full detail, made once the hand has stopped. */
  finish?(room: StudioRoom, d: number): Bake;
  /** Blocks, objects, enemies. `ctx` is in world pixels, `d` device pixels per world pixel. */
  things(r: GravityRenderer, ctx: Ctx, room: StudioRoom, view: StudioView, d: number): void;
  /** Nova where she starts. */
  nova(r: GravityRenderer, ctx: Ctx, room: StudioRoom, view: StudioView, d: number): void;
  inks(room: StudioRoom): ToolInks;
}

export type LookName = Exclude<GameStyle, 'neon'>;

export function sheetOfPaper(w: number, h: number, d: number): [HTMLCanvasElement, Ctx] {
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.ceil(w * d));
  cv.height = Math.max(1, Math.ceil(h * d));
  const c = cv.getContext('2d')!;
  c.scale(d, d);
  return [cv, c];
}
