// What the effects are made of: strings, pegs, cloth and tin for the theatre; paper, blades, stamps and type metal
// for the posters; nibs, ink, breath and rope for the notebook. `base` is the pitch a sound was computed at.

import type { Recipe } from './bank';
import * as d from './dsp';

export interface Matter extends Recipe {
  base?: number;
  takes: number;
}

const m = (make: (sr: number, r: d.Rand) => Float32Array, more: Partial<Matter> = {}): Matter => ({ takes: 3, make: (sr, _f, _s, r) => make(sr, r), ...more });
const tuned = (base: number, make: (sr: number, f: number, r: d.Rand) => Float32Array, more: Partial<Matter> = {}): Matter => ({ takes: 2, base, make: (sr, _f, _s, r) => make(sr, base, r), ...more });

/** Sounds one after the other in one gesture: [sound, level, seconds]. */
function together(sr: number, sec: number, list: ReadonlyArray<readonly [Float32Array, number, number]>): Float32Array {
  const x = new Float32Array(Math.floor(sr * sec));
  for (const [y, g, at] of list) for (let i = 0, o = Math.floor(at * sr); i < y.length && o + i < x.length; i++) x[o + i] += y[i] * g;
  return d.finish(x, sr);
}

export const MATTER: Readonly<Record<string, Matter>> = {
  // ── Theatre ──
  /** A wooden foot on the boards. */
  clog: m((sr, r) => together(sr, 0.12, [[d.wood(sr, 235, r, 0.055, 0.5), 1, 0], [d.wood(sr, 540, r, 0.03, 0.3), 0.4, 0.006]]), { takes: 5 }),
  peg: m((sr, r) => d.wood(sr, 410, r, 0.06, 0.5)),
  tock: tuned(720, (sr, f, r) => d.wood(sr, f, r, 0.055, 0.4)),
  boards: m((sr, r) => d.thud(sr, r, 78, 0.26, 0.55, 520)),
  weight: m((sr, r) => together(sr, 0.5, [[d.thud(sr, r, 52, 0.42, 0.6, 380), 1, 0], [d.tin(sr, 330, r, 0.2), 0.2, 0.01]])),
  silk: m((sr, r) => d.whoosh(sr, r, 0.17, 900, 2100, 1.1, 0.35, 0.35)),
  cloth: m((sr, r) => d.whoosh(sr, r, 0.3, 420, 1500, 0.9, 0.3, 0.6)),
  curtain: m((sr, r) => d.whoosh(sr, r, 0.85, 300, 900, 0.8, 0.45, 0.6), { rate: 0.5, takes: 2 }),
  gut: tuned(196, (sr, f, r) => d.pizz(sr, f, r)),
  string: tuned(330, (sr, f, r) => d.twang(sr, f, 0.6, r, 3000)),
  /** A string that breaks: a crack, and what is left of it curls away. */
  snapped: m((sr, r) => together(sr, 0.34, [[d.wood(sr, 1500, r, 0.02, 1), 0.8, 0], [d.twang(sr, 520 + r() * 160, 0.3, r, 4200), 0.8, 0.002], [d.whoosh(sr, r, 0.16, 1200, 3000, 2, 0.2, 0.1), 0.35, 0.01]]), { takes: 5 }),
  chime: tuned(1174.7, (sr, f, r) => d.bell(sr, f, r, 0.9)),
  tine: tuned(1046.5, (sr, f, r) => d.musicBox(sr, f, r)),
  toy: tuned(587.3, (sr, f, r) => d.toyPiano(sr, f, r)),
  plate: m((sr, r) => d.tin(sr, 720, r, 0.22)),
  thunder: m((sr, r) => { const x = d.tin(sr, 96, r, 0.75); return d.filter(x, sr, 'low', 1500, 0.6); }, { takes: 2 }),
  cogs: m((sr, r) => d.ratchet(sr, r, 0.24, 22, 34, 1350)),
  cogsDown: m((sr, r) => d.ratchet(sr, r, 0.6, 30, 7, 1150), { takes: 2 }),
  creak: m((sr, r) => d.creak(sr, r, 0.42, 60, 92, 520)),
  pulleyUp: m((sr, r) => d.creak(sr, r, 0.26, 88, 210, 640)),
  pulleyDown: m((sr, r) => d.creak(sr, r, 0.26, 210, 80, 560)),
  reed: tuned(233, (sr, f, r) => d.reedOrgan(sr, f, 0.7, r), { rate: 0.5 }),
  /** Puppet limbs going down in a heap. */
  heap: m((sr, r) => together(sr, 0.5, [0, 0.055, 0.1, 0.19, 0.27, 0.31].map((at, i) => [d.wood(sr, [310, 520, 240, 660, 410, 280][i] * (0.9 + r() * 0.2), r, 0.05, 0.5), 1 - i * 0.12, at] as const)), { takes: 3 }),
  /** The jaws of a trap: danger, dry and pointed. */
  jaws: m((sr, r) => together(sr, 0.2, [[d.tin(sr, 980, r, 0.12), 0.8, 0], [d.wood(sr, 260, r, 0.06, 0.8), 0.9, 0.012]])),

  // ── Posters ──
  sole: m((sr, r) => together(sr, 0.1, [[d.paper(sr, r, { sec: 0.05, d0: 500, d1: 200, f0: 1500, f1: 900, hiss: 0.6, top: 0.15 }), 0.8, 0], [d.thud(sr, r, 130, 0.06, 0.4, 700), 0.7, 0]]), { takes: 5 }),
  snip: m((sr, r) => together(sr, 0.12, [[d.whoosh(sr, r, 0.075, 1900, 3600, 1.8, 0.7, 0.1), 0.7, 0], [d.wood(sr, 1850, r, 0.018, 0.9), 0.9, 0.062]])),
  zip: m((sr, r) => d.whoosh(sr, r, 0.2, 800, 3300, 1.7, 0.4, 0.3)),
  sheet: m((sr, r) => d.paper(sr, r, { sec: 0.26, d0: 220, d1: 120, f0: 1100, f1: 1900, hiss: 0.5, top: 0.3, flap: 0.5 })),
  slapped: m((sr, r) => together(sr, 0.18, [[d.thud(sr, r, 150, 0.1, 0.9, 1500), 1, 0], [d.paper(sr, r, { sec: 0.12, d0: 300, d1: 80, f0: 1700, f1: 1100, hiss: 0.4, top: 0.1 }), 0.5, 0.005]])),
  rip: m((sr, r) => d.paper(sr, r, { sec: 0.4, d0: 420, d1: 900, f0: 1500, f1: 2500, hiss: 0.3, top: 0.65 })),
  /** A big sheet torn from top to bottom: slow, fast, slow. */
  tear: m((sr, r) => d.paper(sr, r, { sec: 0.66, d0: 260, d1: 1000, f0: 1050, f1: 2300, hiss: 0.45, top: 0.6, flap: 0.12 }), { takes: 1 }),
  crumple: m((sr, r) => d.paper(sr, r, { sec: 0.42, d0: 130, d1: 45, f0: 1500, f1: 800, hiss: 0.1, top: 0.2, flap: 0.3 })),
  stamp: m((sr, r) => together(sr, 0.22, [[d.thud(sr, r, 112, 0.16, 0.7, 1100), 1, 0], [d.wood(sr, 300, r, 0.05, 0.4), 0.4, 0.004]])),
  press: m((sr, r) => d.press(sr, r, 52)),
  lever: m((sr, r) => together(sr, 0.2, [[d.tin(sr, 460, r, 0.13), 0.6, 0], [d.wood(sr, 240, r, 0.06, 0.6), 0.9, 0.03]])),
  staple: m((sr, r) => together(sr, 0.12, [[d.wood(sr, 900, r, 0.022, 1), 1, 0], [d.wood(sr, 380, r, 0.05, 0.4), 0.7, 0.022]])),
  punch: m((sr, r) => together(sr, 0.14, [[d.wood(sr, 1250, r, 0.02, 0.8), 0.7, 0], [d.drop(sr, 330, r, 0.09, 0.9), 0.9, 0.012]])),
  ink: m((sr, r) => d.whoosh(sr, r, 0.32, 1300, 2300, 0.9, 0.5, 0.8)),
  inkBack: m((sr, r) => d.whoosh(sr, r, 0.32, 2300, 1000, 0.9, 0.5, 0.8)),
  blade: m((sr, r) => together(sr, 0.3, [[d.whoosh(sr, r, 0.18, 1500, 3800, 2.2, 0.75, 0.1), 0.8, 0], [d.tin(sr, 1150, r, 0.12), 0.45, 0.14], [d.thud(sr, r, 110, 0.1, 0.5, 700), 0.8, 0.15]])),
  type: tuned(1318.5, (sr, f, r) => d.finish(add2(d.bell(sr, f, r, 0.42), d.wood(sr, 620, r, 0.03, 0.8)), sr)),
  horn: tuned(392, (sr, f, r) => d.mutedBrass(sr, f, 0.42, r, 0.6, true)),
  key: tuned(392, (sr, f, r) => d.clav(sr, f, r)),
  buzz: tuned(330, (sr, f, r) => d.combPaper(sr, f, 0.7, r), { rate: 0.5 }),
  bass: tuned(82.4, (sr, f, r) => d.slapBass(sr, f, r)),
  board: m((sr, r) => { const x = d.creak(sr, r, 0.2, 120, 240, 300); return x; }),
  bundle: m((sr, r) => d.thud(sr, r, 66, 0.34, 0.9, 800)),

  // ── Notebook ──
  tip: m((sr, r) => together(sr, 0.09, [[d.nib(sr, r, 0.05, 2100, 2900, 260), 0.7, 0], [d.wood(sr, 290, r, 0.035, 0.3), 0.8, 0]]), { takes: 5 }),
  desk: m((sr, r) => d.thud(sr, r, 96, 0.2, 0.35, 420)),
  stroke: m((sr, r) => d.nib(sr, r, 0.17, 1900, 3200, 200), { takes: 4 }),
  strokeDown: m((sr, r) => d.nib(sr, r, 0.2, 3000, 1500, 170), { takes: 3 }),
  slash: m((sr, r) => together(sr, 0.36, [[d.nib(sr, r, 0.3, 1500, 3600, 120), 1, 0], [d.wood(sr, 210, r, 0.06, 0.5), 0.6, 0]])),
  scribble: m((sr, r) => together(sr, 0.4, [0, 0.09, 0.17, 0.26].map((at, i) => [d.nib(sr, r, 0.12, i % 2 ? 2900 : 2000, i % 2 ? 1900 : 3000, 200), 1 - i * 0.12, at] as const))),
  drop: tuned(660, (sr, f, r) => d.drop(sr, f, r), { takes: 3 }),
  blot: m((sr, r) => together(sr, 0.32, [[d.drop(sr, 190, r, 0.24, 0.35), 1, 0], [d.thud(sr, r, 74, 0.2, 0.7, 500), 0.8, 0], [d.drop(sr, 520, r, 0.1), 0.35, 0.09], [d.drop(sr, 760, r, 0.08), 0.25, 0.15]])),
  leaf: m((sr, r) => d.paper(sr, r, { sec: 0.24, d0: 120, d1: 220, f0: 1000, f1: 2000, hiss: 0.55, top: 0.5, flap: 0.18 })),
  page: m((sr, r) => d.paper(sr, r, { sec: 0.62, d0: 90, d1: 260, f0: 850, f1: 1900, hiss: 0.5, top: 0.55, flap: 0.3 })),
  inhale: m((sr, r) => d.breath(sr, 0.36, r, 620, 1250, 0.7), { rate: 0.5 }),
  exhale: m((sr, r) => d.breath(sr, 0.5, r, 980, 480, 0.18), { rate: 0.5 }),
  sigh: m((sr, r) => d.breath(sr, 1.1, r, 820, 380, 0.25), { rate: 0.5 }),
  piano: tuned(329.6, (sr, f, r) => d.feltPiano(sr, f, r, 0.45)),
  pianoHigh: tuned(784, (sr, f, r) => d.feltPiano(sr, f, r, 0.6)),
  pianoLow: tuned(82.4, (sr, f, r) => d.feltPiano(sr, f, r, 0.8), { takes: 1 }),
  bow: tuned(220, (sr, f, r) => d.bowed(sr, f, 1.1, r), { rate: 0.5 }),
  rope: m((sr, r) => d.creak(sr, r, 0.36, 70, 120, 360)),
  taut: tuned(147, (sr, f, r) => d.twang(sr, f, 0.7, r, 1900)),
  glass: tuned(1568, (sr, f, r) => d.finish(add2(d.bell(sr, f, r, 0.5), d.drop(sr, 900, r, 0.05)), sr)),
  cork: m((sr, r) => d.drop(sr, 300, r, 0.09, 1.4)),
  match: m((sr, r) => d.whoosh(sr, r, 0.42, 1700, 2600, 0.7, 0.14, 0.7)),
};

function add2(a: Float32Array, b: Float32Array): Float32Array {
  for (let i = 0; i < b.length && i < a.length; i++) a[i] += b[i] * 0.45;
  return a;
}

/** Held sounds of each look: seamless loops whose level follows the game. */
export type LoopName = 'wind' | 'thruster' | 'dream' | 'current' | 'drone' | 'sentinel';
type Bands = ReadonlyArray<readonly [number, number, number]>;
const loop = (sec: number, bands: Bands, turns: number, depth: number, rate: 0.5 | 1 = 0.5): Recipe => ({ rate, make: (sr, _f, _s, r) => d.airLoop(sr, r, sec, bands, turns, depth) });

export const LOOPS: Readonly<Record<'theatre' | 'affiche' | 'encre', Readonly<Record<LoopName, Recipe>>>> = {
  theatre: {
    // The wind machine: a drum of slats turned against a canvas.
    wind: loop(4, [[420, 1, 1], [900, 1.4, 0.7], [1700, 1.6, 0.25]], 9, 0.36),
    thruster: loop(3, [[260, 1.2, 1], [780, 2, 0.5]], 21, 0.4),
    // A curtain with somebody running behind it.
    dream: loop(3, [[360, 1.4, 1], [1100, 1.6, 0.6]], 24, 0.62),
    // Theatre thunder: a sheet of iron shaken by its corner.
    current: loop(3, [[180, 3, 1], [410, 5, 0.7], [1240, 6, 0.4]], 39, 0.5),
    drone: loop(2, [[240, 5, 1], [610, 6, 0.5]], 30, 0.7),
    sentinel: loop(3, [[92, 4, 1], [230, 4, 0.5]], 9, 0.7),
  },
  affiche: {
    // A fan in the drying racks, and the sheets that flap.
    wind: loop(4, [[560, 1, 1], [1500, 1.2, 0.6]], 44, 0.34),
    thruster: loop(3, [[340, 1.4, 1], [1100, 1.4, 0.5]], 45, 0.6),
    dream: loop(3, [[700, 1.4, 1], [1900, 1.6, 0.6]], 36, 0.7),
    current: loop(3, [[150, 6, 1], [300, 6, 0.8], [1500, 4, 0.35]], 60, 0.6),
    drone: loop(2, [[330, 4, 1], [990, 5, 0.6]], 44, 0.75),
    sentinel: loop(3, [[80, 4, 1], [320, 3, 0.4]], 6, 0.8),
  },
  encre: {
    // Somebody blows on the page to dry it.
    wind: loop(6, [[480, 1.3, 1], [1250, 1.6, 0.45]], 2, 0.42),
    thruster: loop(4, [[420, 1.4, 1], [1050, 2, 0.35]], 3, 0.5),
    dream: loop(3, [[620, 1.8, 1], [1500, 2, 0.6]], 12, 0.6),
    current: loop(3, [[2100, 1.6, 0.8], [700, 2, 0.8]], 33, 0.8),
    drone: loop(2, [[1300, 2, 0.8], [420, 3, 0.7]], 26, 0.85),
    sentinel: loop(4, [[110, 5, 1], [260, 4, 0.5]], 7, 0.8),
  },
};
