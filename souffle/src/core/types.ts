// What the parts of the game say to each other. The simulation writes, the picture and the sound only read.
// One unit is one tile. x to the right, y down. Time in seconds. The simulation runs at a fixed 120 steps a second.

export const STEP = 1 / 120;
export const VIEW_W = 28;
export const VIEW_H = 15.75;

export type Heat = 'hot' | 'cold';
export type Side = 'left' | 'right' | 'up' | 'down';

/** Characters of a room's map: see DESIGN.md, part 3. '.' is air. */
export enum Cell {
  Air = 0,
  Brick = 1,
  Glass = 2,
  Iron = 3,
  Grate = 4,
  /** Thin, standing. */
  PaneV = 5,
  /** Thin, lying. */
  PaneH = 6,
  Water = 7,
  Embers = 8,
  Sand = 9,
  /** Sand that she melted: solid. */
  Fused = 10,
  /** Rises to the right. */
  SlopeUp = 11,
  /** Falls to the right. */
  SlopeDown = 12,
}

export interface ThingSpec {
  id?: string;
  kind: string;
  x: number;
  y: number;
  /** Whatever the kind needs: size, path, period, colour, target id... */
  [more: string]: unknown;
}

export interface RoomSpec {
  id: string;
  /** French, English. */
  name: [string, string];
  chapter: number;
  /** Rows of characters, all of one length. */
  map: string[];
  things: ThingSpec[];
  /** Where she enters when there is no brazier yet. */
  start: { x: number; y: number };
  /** Openings in the border: which room comes after which. */
  exits: { side: Side; from: number; to: number; room: string; at: { x: number; y: number } }[];
  /** For the picture: which place this is ("melting hall", "tool wall"...). */
  place: string;
}

export interface Input {
  /** -1 to 1. */
  x: number;
  y: number;
  jump: boolean;
  /** Hot / cold. */
  turn: boolean;
}

export interface GoutteState {
  x: number; y: number; vx: number; vy: number;
  /** Position one step before, to draw between two steps. */
  px: number; py: number;
  /** Half width and half height of what collides. */
  hw: number; hh: number;
  heat: Heat;
  /** 0 cold to 1 hot, blended: for the picture and the sound. */
  warmth: number;
  facing: 1 | -1;
  grounded: boolean;
  /** The surface she holds, when hot. */
  cling: Side | null;
  /** Where the held end is, and how far she is pulled (0 to 1), while stretching. */
  anchor: { x: number; y: number } | null;
  pull: number;
  inWater: boolean;
  alive: boolean;
  /** Seconds since her last death, birth or change of state. */
  sinceDeath: number;
  sinceTurn: number;
  /** Colours picked up: 0xRRGGBB, last one shows. */
  tints: number[];
}

/** A thing in the room, as it is now. `data` belongs to its kind. */
export interface Thing {
  id: string;
  kind: string;
  x: number; y: number; px: number; py: number;
  /** Angle in radians, when it turns. */
  a: number;
  on: boolean;
  /** Seconds since `on` or the main phase last changed. */
  since: number;
  data: Record<string, number | string | boolean | number[]>;
}

/** What just happened: read by the sound and by the picture, then thrown away. `power` runs 0 to 1. */
export interface GameEvent {
  type:
    | 'jump' | 'land' | 'splat' | 'cling' | 'stretch' | 'sling' | 'turnHot' | 'turnCold' | 'slide' | 'skip' | 'splash'
    | 'paneBreak' | 'ooze' | 'shatter' | 'shock' | 'reborn' | 'brazier' | 'gather' | 'breath' | 'beamOn' | 'beamOff' | 'receiverOn'
    | 'fuse' | 'exit' | 'boss';
  x: number; y: number;
  power: number;
  /** Cell touched, name of the boss's moment, id of the thing. */
  cell?: Cell;
  what?: string;
}

export interface Sim {
  readonly room: RoomSpec;
  readonly cols: number;
  readonly rows: number;
  /** Row after row. Changes when a pane breaks or sand melts: `cellsVersion` goes up. */
  readonly cells: Uint8Array;
  cellsVersion: number;
  readonly me: GoutteState;
  readonly things: Thing[];
  /** Filled by `step`, emptied by whoever runs the loop, once a picture. */
  readonly events: GameEvent[];
  time: number;
  /** Set when she leaves: the loop then opens the next room. */
  leaving: { room: string; at: { x: number; y: number } } | null;
  step(input: Input): void;
}

export interface Settings {
  lang: 'fr' | 'en';
  music: number;
  effects: number;
  shake: boolean;
  /** Fewer flashes. */
  calm: boolean;
}
