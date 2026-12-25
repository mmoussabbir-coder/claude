// Les Pinces, in numbers. What they mean and why: pinces.md.
import { PINCES } from './bench.ts';

export interface Grab {
  /** Seconds. */
  feel: number; find: number; take: number; hold: number; back: number;
  /** The target no longer follows her during the last part of `find`. */
  freeze: number;
  /** It aims at where she will be in so many seconds. */
  lead: number;
  /** Tiles from the target that the closed hand covers. */
  reach: number;
}

export const TONGS = {
  railY: PINCES.railY,
  railFrom: 5,
  railTo: 43,
  stroll: { speed: 2.4, click: 0.9 },
  /** How far above the target the hand waits, and how much it draws back before it goes. */
  hover: 3.2,
  drawBack: 0.8,
  heat: { goblet: 0.8, her: 0.7, pipe: 1.2, furnace: 1 },
  /** Hot: taken softly, laid on the belt. */
  carry: { seconds: 1.6, oozeOut: 0.5, layAt: { x: PINCES.belt.x + 1, y: PINCES.floorY } },
  belt: { speed: 2.2 },
  show: { gobletX: 24, delay: 0.8 },
  phases: {
    was: { feel: 0.12, find: 0.75, take: 0.2, hold: 0.9, back: 1.1, freeze: 0.2, lead: 0, reach: 1.1 },
    willBe: { feel: 0.12, find: 0.55, take: 0.18, hold: 0.9, back: 1, freeze: 0.14, lead: 0.55, reach: 1.3 },
    /** Only for her, when she is hot too near its way. */
    warmed: { feel: 0.1, find: 0.45, take: 0.18, hold: 0.7, back: 0.8, freeze: 0.12, lead: 0, reach: 1.2 },
  } satisfies Record<string, Grab>,
  surprise: {
    /** From the second bite: lamps drown, silence, it rises behind her, turns away, first lump. */
    dark: 0.4, rise: 1.4, turn: 2.6, firstLump: 3.6,
  },
  tidy: {
    round: 5.6,
    at: { furnace: [0, 1], passRight: [1.6, 2.4], belt: [3, 4], passLeft: [4.5, 5.2] },
    /** Hot and nearer than this to the empty hand: she is taken. */
    notice: 3.2,
    lumps: 9,
    furnaceFrom: 0.62, furnaceTo: 0.4,
  },
  pipe: { warmIn: 2.2, coolIn: 7, hesitate: 0.4 },
  endAfter: 2.5,
} as const;
