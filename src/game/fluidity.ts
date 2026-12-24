// How fine the picture of the game is. Every look is drawn once in large pictures the size of the screen's pixels: on
// a very sharp screen, or without a real graphics card, there are too many of them to copy sixty times a second.
// Left on "auto", the game watches its own pace and draws with fewer pixels when it cannot keep up.

export type ImageQuality = 'auto' | 'fine' | 'light';

/** Pixels drawn for one pixel of the full picture, along one side. */
export const FINENESS = [1, 0.8, 0.64] as const;

/** Tallest picture drawn on "auto": a 4K screen shows it enlarged one time and a half, which cannot be told in play. */
const TALLEST = 1440;

/** Pixels of the canvas per CSS pixel. */
export function densityFor(quality: ImageQuality, level: number, cssHeight: number, deviceRatio: number): number {
  const full = Math.min(deviceRatio || 1, 1.5);
  if (quality === 'fine') return full;
  const base = Math.min(full, TALLEST / Math.max(1, cssHeight));
  return base * FINENESS[quality === 'light' ? FINENESS.length - 1 : level];
}

/** Frames looked at together. */
const WINDOW = 80;
/** Under 48 images a second, on the whole of a window, she no longer moves smoothly. */
const SLOW_MS = 20.8;
/** Or when so many images come one beat late: the average is good, and yet she jerks. */
const LATE_MS = 24;
const LATE = 0.12;
/** Slower than this, one step would not be enough: two are made at once. */
const VERY_SLOW_MS = 28;

/** The level found for this computer is kept, so that it is looked for once and not at every game. */
const KEY = 'gravity_protocol_fineness_v1';
const FORGET_MS = 14 * 24 * 3600 * 1000;

export function rememberedLevel(): number {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { level?: number; at?: number } | null;
    return o && Date.now() - (o.at ?? 0) < FORGET_MS && FINENESS[o.level ?? -1] ? o.level! : 0;
  } catch {
    return 0;
  }
}

export function rememberLevel(level: number): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ level, at: Date.now() }));
  } catch {
    // Not kept: it will be found again.
  }
}

export class Fluidity {
  /** `level`: index in FINENESS. */
  constructor(public level = 0) {}
  private times: number[] = [];
  private slowInARow = 0;
  private skip = 60;
  /** Pace before the last change, to know whether it was of any use. */
  private before = 0;
  private lateBefore = 0;
  private from = 0;
  private givenUp = false;

  /** One more image was shown `ms` after the one before. Returns the level to go to, if it is not the right one. */
  note(ms: number): number | null {
    if (this.givenUp || !(ms > 0) || ms > 250) return null;
    if (this.skip > 0) {
      this.skip--;
      return null;
    }
    this.times.push(ms);
    if (this.times.length < WINDOW) return null;
    // The few longest ones are single hitches (a room loaded, another program): fewer pixels would not remove them.
    const sorted = this.times.sort((a, b) => a - b).slice(0, WINDOW - 4);
    const pace = sorted.reduce((a, b) => a + b, 0) / sorted.length;
    const late = sorted.filter((t) => t > LATE_MS).length / sorted.length;
    this.times = [];
    if (this.before > 0) {
      const helped = pace < this.before * 0.93 || late < this.lateBefore * 0.6;
      this.before = 0;
      if (!helped) {
        // Something else sets the pace (a battery saver, a 30 Hz screen): the full picture is given back for good.
        this.givenUp = true;
        return this.from;
      }
    }
    this.slowInARow = pace > SLOW_MS || late > LATE ? this.slowInARow + 1 : 0;
    if (this.slowInARow < 3 || this.level >= FINENESS.length - 1) return null;
    this.before = pace;
    this.lateBefore = late;
    this.slowInARow = 0;
    this.from = this.level;
    return Math.min(FINENESS.length - 1, this.level + (pace > VERY_SLOW_MS ? 2 : 1));
  }

  /** The change was made: the first images after it are spent drawing everything again. */
  moved(level: number): void {
    this.level = level;
    this.times = [];
    this.skip = 90;
  }
}
